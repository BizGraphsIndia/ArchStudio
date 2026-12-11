import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { requireAuth } from '../middleware/auth.js';
import { logEvent } from './stats.js';

const router = Router();
router.use(requireAuth);
router.use(rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }));

const SYSTEM_BASE = `You are ArchFlow Assistant, an expert solution architect embedded in a diagramming tool used by SAP and cloud consultants.
You know SAP BW (7.x), SAP BW/4HANA, SAP S/4HANA (CDS views, ODP, SLT), SAP Profitability and Performance Management (PaPM), SAP Business Planning and Consolidation (BPC), SAP Analytics Cloud (SAC), SAP Business Data Cloud (BDC, Datasphere, Databricks), SAP BTP services (Integration Suite, CAP, HANA Cloud, AI Core), and AWS, Microsoft Azure, Google Cloud, plus AI/ML and GenAI architectures.
Be precise and practical. Prefer clear structure with headings, bullet points and tables in Markdown.
When a diagram is provided, ground your answer in it and refer to elements by their labels. If something is missing or risky in the design, say so constructively.`;

function aiStatus() {
  const p = config.ai.provider;
  if (p === 'anthropic') return { provider: p, model: config.ai.anthropic.model, configured: !!config.ai.anthropic.key };
  if (p === 'openai') return { provider: p, model: config.ai.openai.model, configured: !!config.ai.openai.key || !config.ai.openai.baseUrl.includes('api.openai.com') };
  if (p === 'ollama') return { provider: p, model: config.ai.ollama.model, configured: true };
  return { provider: 'none', model: null, configured: false };
}

async function callLLM(system, messages) {
  const p = config.ai.provider;
  const maxTokens = config.ai.maxTokens;

  if (p === 'anthropic') {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': config.ai.anthropic.key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({ model: config.ai.anthropic.model, max_tokens: maxTokens, system, messages }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j?.error?.message || `Anthropic API error ${r.status}`);
    return j.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n');
  }

  if (p === 'openai') {
    const r = await fetch(`${config.ai.openai.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(config.ai.openai.key ? { authorization: `Bearer ${config.ai.openai.key}` } : {}),
      },
      body: JSON.stringify({
        model: config.ai.openai.model,
        max_tokens: maxTokens,
        messages: [{ role: 'system', content: system }, ...messages],
      }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j?.error?.message || `OpenAI API error ${r.status}`);
    return j.choices?.[0]?.message?.content || '';
  }

  if (p === 'ollama') {
    const r = await fetch(`${config.ai.ollama.baseUrl.replace(/\/$/, '')}/api/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: config.ai.ollama.model,
        stream: false,
        messages: [{ role: 'system', content: system }, ...messages],
      }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j?.error || `Ollama error ${r.status}`);
    return j.message?.content || '';
  }

  const err = new Error('AI is not configured. Set AI_PROVIDER and the matching API key in server/.env');
  err.status = 503;
  throw err;
}

function diagramContext(diagram) {
  if (!diagram) return '';
  const json = JSON.stringify(diagram);
  // keep prompts bounded
  return `\n\n<diagram>\n${json.length > 60000 ? json.slice(0, 60000) + '…(truncated)' : json}\n</diagram>`;
}

router.get('/status', (req, res) => res.json(aiStatus()));

router.post('/chat', async (req, res, next) => {
  try {
    const { messages = [], diagram = null, page = null } = req.body || {};
    const clean = messages
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-20)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));
    if (!clean.length || clean[clean.length - 1].role !== 'user') return res.status(400).json({ error: 'No question provided' });
    // Anthropic requires the first message to be from the user
    while (clean.length && clean[0].role !== 'user') clean.shift();

    let system = SYSTEM_BASE;
    if (page) system += `\nThe user is currently on the "${String(page).slice(0, 40)}" page of the app.`;
    if (diagram) system += `\nThe user's currently open diagram (summarised as JSON) is below.${diagramContext(diagram)}`;

    const reply = await callLLM(system, clean);
    await logEvent(req.userId, 'chat_message', { diagramType: diagram?.type || null });
    res.json({ reply });
  } catch (e) { next(e); }
});

router.post('/document', async (req, res, next) => {
  try {
    const { diagram, audience = 'technical', sections = [], extraInstructions = '' } = req.body || {};
    if (!diagram) return res.status(400).json({ error: 'No diagram supplied' });

    const wanted = sections.length
      ? sections.join(', ')
      : 'Executive summary, Scope & objectives, Architecture overview, Component catalogue (table), Data/control flow description (step by step, following the arrows), Interfaces & integration details (table built from the arrow properties), Security & governance considerations, Non-functional requirements, Risks & open points, Recommendations';

    const prompt = `Write professional solution design documentation in Markdown for the diagram below.
Audience: ${audience}.
Include these sections: ${wanted}.
Use the element properties and arrow (connection) properties/descriptions wherever available. Do not invent system names that are not in the diagram; when you infer something, mark it as "(assumption)".
${extraInstructions ? `Additional instructions from the user: ${String(extraInstructions).slice(0, 2000)}` : ''}
${diagramContext(diagram)}`;

    const markdown = await callLLM(SYSTEM_BASE, [{ role: 'user', content: prompt }]);
    await logEvent(req.userId, 'ai_doc_generated', {
      diagramType: diagram.type || null,
      elementCount: Array.isArray(diagram.elements) ? diagram.elements.length : null,
    });
    res.json({ markdown });
  } catch (e) { next(e); }
});

export default router;
