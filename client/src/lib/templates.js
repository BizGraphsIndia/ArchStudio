import { makeNode, makeEdge, DEFAULT_SETTINGS } from './store.js';
import { DIAGRAM_TYPES } from '../catalog/catalog.js';

function builder(type) {
  const nodes = []; const edges = []; const ids = {};
  const settings = { ...DEFAULT_SETTINGS, edgePath: DIAGRAM_TYPES[type].edgePath };
  return {
    n(key, elType, x, y, label, extra = {}) {
      const node = makeNode(elType, { x, y }, { ...extra, data: { label, ...(extra.data || {}) } });
      // size element cards to fit their label (12px text + icon + padding)
      if (node.type === 'tech') node.width = Math.min(230, Math.max(150, Math.round(label.length * 6.6 + 62)));
      if (extra.w) node.width = extra.w;
      if (extra.h) node.height = extra.h;
      delete node.w; delete node.h;
      ids[key] = node.id; nodes.push(node); return node;
    },
    e(a, b, label = '', props = {}, opts = {}) {
      const edge = makeEdge({ source: ids[a], target: ids[b], sourceHandle: opts.sh || 'r', targetHandle: opts.th || 'l' }, type, settings);
      edge.data.label = label;
      edge.data.props = { ...edge.data.props, ...props };
      if (opts.description) edge.data.description = opts.description;
      if (opts.style) edge.data.style = { ...edge.data.style, ...opts.style };
      edges.push(edge); return edge;
    },
    done(meta) { return { meta: { type, ...meta }, settings, nodes, edges }; },
  };
}

export const TEMPLATES = [
  {
    id: 'blank-dataflow', name: 'Blank data flow', type: 'dataflow', blank: true,
    description: 'Empty canvas set up for data lineage.',
  },
  {
    id: 'blank-controlflow', name: 'Blank control flow', type: 'controlflow', blank: true,
    description: 'Empty canvas set up for process and orchestration flows.',
  },
  {
    id: 'blank-architecture', name: 'Blank architecture', type: 'architecture', blank: true,
    description: 'Empty canvas set up for system landscapes.',
  },
  {
    id: 'blank-mindmap', name: 'Blank mind map', type: 'mindmap', blank: true,
    description: 'Empty canvas with a central topic.',
    build() {
      const b = builder('mindmap');
      b.n('root', 'mind_root', 300, 240, 'Central topic');
      return b.done({ name: 'New mind map' });
    },
  },
  {
    id: 's4-bw4-sac', name: 'S/4HANA → BW/4HANA → SAC', type: 'dataflow',
    description: 'Classic finance data flow: CDS extraction via ODP into an LSA++ layered BW/4HANA and SAC live reporting.',
    build() {
      const b = builder('dataflow');
      b.n('g1', 'group', 0, 0, 'S/4HANA (source)', { w: 330, h: 340, data: { props: { boundaryType: 'Landscape' }, style: { stroke: '#0057b8' } } });
      b.n('g2', 'group', 420, 0, 'BW/4HANA', { w: 1230, h: 340, data: { props: { boundaryType: 'Landscape' }, style: { stroke: '#2563eb' } } });
      b.n('g3', 'group', 1710, 0, 'SAP Analytics Cloud', { w: 320, h: 340, data: { props: { boundaryType: 'Landscape' }, style: { stroke: '#0891b2' } } });
      b.n('acd', 's4_acdoca', 40, 70, 'Universal Journal', { data: { description: 'ACDOCA line items for all ledgers.' } });
      b.n('cds', 's4_cds', 40, 200, 'I_GLAccountLineItemRawData', { data: { props: { vdmLayer: 'Extraction', extractionEnabled: true, deltaMethod: 'CDC (change data capture)' } } });
      b.n('ds', 'bw4_datasource', 470, 200, 'GL line items DS', { data: { props: { odpContext: 'ODP_CDS' } } });
      b.n('a1', 'bw4_adso', 770, 200, 'ZFI_GL_ACQ', { data: { description: 'Acquisition layer, 1:1 copy.', props: { adsoType: 'Staging (inbound only)', layer: 'Open ODS / Acquisition' } } });
      b.n('a2', 'bw4_adso', 1070, 200, 'ZFI_GL_HRM', { data: { description: 'Harmonised GL with derivations.', props: { adsoType: 'Standard (activate data)', layer: 'Harmonisation / Propagation' } } });
      b.n('hcpr', 'bw4_compositeprovider', 1070, 70, 'ZFI_GL_CP', { data: { props: { operation: 'Union' } } });
      b.n('q', 'bw4_query', 1370, 70, 'ZFI_GL_Q001 P&L', {});
      b.n('pc', 'bw4_processchain', 1370, 230, 'ZPC_FI_DAILY', { data: { props: { schedule: 'Daily 02:00' } } });
      b.n('live', 'sac_live', 1750, 70, 'Live connection BW4', { data: { props: { target: 'BW/4HANA', auth: 'SAML SSO' } } });
      b.n('story', 'sac_story', 1750, 200, 'Finance P&L Dashboard', {});
      b.e('acd', 'cds', '', { protocol: 'Other' }, { sh: 'b', th: 't' });
      b.e('cds', 'ds', 'Delta via ODP', { transferMode: 'Delta', protocol: 'ODP', frequency: 'Daily' }, { description: 'CDC-based delta extraction of GL line items.' });
      b.e('ds', 'a1', 'DTP', { transferMode: 'Delta' });
      b.e('a1', 'a2', 'TRF + DTP', { transferMode: 'Delta', transformation: 'Derive profit centre hierarchy, map local to group accounts.' });
      b.e('a2', 'hcpr', '', {}, { sh: 't', th: 'b' });
      b.e('hcpr', 'q', '');
      b.e('q', 'live', '', { transferMode: 'Live (no replication)', protocol: 'Live connection' });
      b.e('live', 'story', '', {}, { sh: 'b', th: 't' });
      b.e('pc', 'a2', 'orchestrates', { flowType: 'Control flow' }, { sh: 'l', th: 'r', style: { line: 'dashed', color: '#94a3b8', markerEnd: 'arrow' } });
      return b.done({ name: 'Finance GL – S/4HANA to SAC', description: 'Daily delta of GL line items from S/4HANA into BW/4HANA, reported live in SAC.' });
    },
  },
  {
    id: 'bdc-lakehouse', name: 'Business Data Cloud lakehouse', type: 'architecture',
    description: 'S/4HANA data products in SAP BDC, shared with SAP Databricks for ML and consumed in SAC.',
    build() {
      const b = builder('architecture');
      b.n('g', 'group', 280, 0, 'SAP Business Data Cloud', { w: 640, h: 380, data: { props: { boundaryType: 'Landscape' }, style: { stroke: '#0d9488' } } });
      b.n('s4', 's4_system', 0, 150, 'S/4HANA Cloud Private', { data: { props: { deployment: 'RISE with SAP (Private Cloud)' } } });
      b.n('dp', 'bdc_dataproduct', 320, 60, 'Sales & Finance data products', { data: { props: { dpType: 'SAP-managed', sharing: true } } });
      b.n('sp', 'bdc_space', 320, 200, 'Datasphere – FIN space', {});
      b.n('am', 'bdc_analyticmodel', 620, 200, 'Margin analytic model', {});
      b.n('dbx', 'bdc_databricks', 620, 60, 'SAP Databricks', {});
      b.n('cat', 'bdc_catalog', 470, 310, 'Catalog & lineage', {});
      b.n('sac', 'sac_story', 1000, 200, 'Margin dashboard', {});
      b.n('ml', 'ai_mlmodel', 1000, 60, 'Churn prediction model', { data: { props: { algorithm: 'Gradient boosting' } } });
      b.e('s4', 'dp', 'Data product provisioning', { transferMode: 'Delta', protocol: 'Replication Flow' });
      b.e('dp', 'sp', '', { transferMode: 'Delta' }, { sh: 'b', th: 't' });
      b.e('dp', 'dbx', 'Zero-copy share', { protocol: 'Delta Sharing' });
      b.e('sp', 'am', '');
      b.e('am', 'sac', 'Live', { transferMode: 'Live (no replication)', protocol: 'Live connection' });
      b.e('dbx', 'ml', 'Train & score', {});
      b.e('ml', 'sp', 'Scores written back', { transferMode: 'Batch', protocol: 'Delta Sharing' }, { sh: 'b', th: 'r', style: { line: 'dashed' } });
      return b.done({ name: 'BDC lakehouse architecture', description: 'Target architecture using SAP Business Data Cloud data products with Datasphere and SAP Databricks.' });
    },
  },
  {
    id: 'btp-rag', name: 'GenAI on SAP BTP (RAG)', type: 'architecture',
    description: 'A Joule / CAP chat app grounded on SAP documents with HANA Cloud vector engine and Gen AI Hub.',
    build() {
      const b = builder('architecture');
      b.n('g', 'group', 240, 0, 'BTP subaccount (EU10)', { w: 900, h: 420, data: { props: { boundaryType: 'BTP subaccount' }, style: { stroke: '#0369a1' } } });
      b.n('user', 'oth_user', 0, 170, 'Business user', {});
      b.n('wz', 'btp_workzone', 280, 170, 'Work Zone launchpad', {});
      b.n('cap', 'btp_cap', 560, 170, 'Chat service (CAP)', { data: { props: { language: 'Node.js' } } });
      b.n('ias', 'btp_identity', 280, 50, 'IAS / XSUAA', {});
      b.n('aic', 'btp_aicore', 860, 50, 'Gen AI Hub', {});
      b.n('llm', 'ai_llm', 1240, 50, 'Foundation model', { data: { props: { hosting: 'Hyperscaler managed' } } });
      b.n('rag', 'ai_rag', 560, 320, 'Retrieval pipeline', { data: { props: { topK: 5 } } });
      b.n('hc', 'btp_hanacloud', 860, 320, 'HANA Cloud vector store', { data: { props: { vectorEngine: true } } });
      b.n('guard', 'ai_guardrails', 860, 180, 'Content filter & PII masking', {});
      b.n('s4', 's4_system', 1240, 320, 'S/4HANA', {});
      b.e('user', 'wz', '', { protocol: 'HTTPS' });
      b.e('wz', 'cap', '', { protocol: 'OData' });
      b.e('wz', 'ias', 'SSO', { flowType: 'Authentication' }, { sh: 't', th: 'b', style: { line: 'dashed' } });
      b.e('cap', 'rag', 'question', {}, { sh: 'b', th: 't' });
      b.e('rag', 'hc', 'similarity search', {});
      b.e('cap', 'guard', '', {});
      b.e('guard', 'aic', '', {}, { sh: 't', th: 'b' });
      b.e('aic', 'llm', 'prompt + context', { protocol: 'HTTPS' });
      b.e('s4', 'hc', 'Document embeddings', { transferMode: 'Batch' }, { sh: 'l', th: 'r' });
      return b.done({ name: 'GenAI assistant on BTP', description: 'Retrieval-augmented assistant for SAP business users.' });
    },
  },
  {
    id: 'planning-cycle', name: 'Planning cycle (SAC / BPC)', type: 'controlflow',
    description: 'Monthly forecast process with actuals load, data actions, approval and publish.',
    build() {
      const b = builder('controlflow');
      b.n('s', 'flow_start', 0, 120, 'Month-end close done');
      b.n('load', 'flow_process', 200, 120, 'Load actuals', { data: { props: { system: 'BW/4HANA process chain' } } });
      b.n('copy', 'sac_dataaction', 420, 127, 'Copy actuals to forecast', {});
      b.n('input', 'flow_manual', 700, 120, 'Planners enter forecast', { data: { props: { responsible: 'Cost centre owners', duration: '5 days' } } });
      b.n('dec', 'flow_decision', 940, 95, 'Approved?');
      b.n('pub', 'sac_multiaction', 1160, 127, 'Publish & allocate', {});
      b.n('e', 'flow_end', 1420, 120, 'Forecast locked');
      b.n('rework', 'flow_process', 920, 300, 'Rework with controller');
      b.e('s', 'load', '');
      b.e('load', 'copy', '');
      b.e('copy', 'input', '');
      b.e('input', 'dec', '');
      b.e('dec', 'pub', 'Yes', { condition: 'Yes' });
      b.e('pub', 'e', '');
      b.e('dec', 'rework', 'No', { condition: 'No' }, { sh: 'b', th: 't' });
      b.e('rework', 'input', '', {}, { sh: 'l', th: 'b' });
      return b.done({ name: 'Monthly forecast process', description: 'Rolling forecast cycle executed every month after close.' });
    },
  },
  {
    id: 'multicloud', name: 'Multi-cloud data platform', type: 'architecture',
    description: 'SAP sources landing in AWS, Azure and Google Cloud analytics services.',
    build() {
      const b = builder('architecture');
      b.n('aws', 'group', 300, 0, 'AWS eu-central-1', { w: 520, h: 150, data: { props: { boundaryType: 'Cloud account / subscription' }, style: { stroke: '#e8840c' } } });
      b.n('az', 'group', 300, 180, 'Azure West Europe', { w: 520, h: 150, data: { props: { boundaryType: 'Cloud account / subscription' }, style: { stroke: '#0078d4' } } });
      b.n('gcp', 'group', 300, 360, 'Google Cloud europe-west3', { w: 520, h: 150, data: { props: { boundaryType: 'Cloud account / subscription' }, style: { stroke: '#d93025' } } });
      b.n('s4', 's4_system', 0, 230, 'S/4HANA', {});
      b.n('s3', 'aws_s3', 330, 50, 'Raw zone', {});
      b.n('glue', 'aws_glue', 580, 50, 'Curate', {});
      b.n('adf', 'az_datafactory', 330, 230, 'Ingest pipelines', {});
      b.n('fab', 'az_fabric', 580, 230, 'Lakehouse', {});
      b.n('bq', 'gcp_bigquery', 330, 410, 'Analytics DWH', {});
      b.n('vx', 'gcp_vertex', 580, 410, 'Forecast models', {});
      b.n('pbi', 'az_powerbi', 900, 230, 'Executive reporting', {});
      b.e('s4', 's3', 'Replication Flow', { protocol: 'Replication Flow' }, { sh: 't', th: 'l' });
      b.e('s4', 'adf', 'ODP / OData', { protocol: 'ODP' });
      b.e('s4', 'bq', 'Replication Flow', { protocol: 'Replication Flow' }, { sh: 'b', th: 'l' });
      b.e('s3', 'glue', ''); b.e('adf', 'fab', ''); b.e('bq', 'vx', '');
      b.e('fab', 'pbi', '');
      return b.done({ name: 'Multi-cloud data platform', description: 'Landing SAP data in three hyperscalers for different analytical purposes.' });
    },
  },
  {
    id: 'mind-modernization', name: 'Mind map: BW modernisation', type: 'mindmap',
    description: 'Brainstorm the options and workstreams for a BW 7.x modernisation.',
    build() {
      const b = builder('mindmap');
      b.n('r', 'mind_root', 420, 260, 'BW 7.5 modernisation');
      const topics = [
        ['t1', 'Target platform', 60, 100, ['BW/4HANA 2023', 'Datasphere / BDC', 'Hybrid']],
        ['t2', 'Data model', 60, 380, ['LSA++ redesign', 'CDS-based extraction', 'Data products']],
        ['t3', 'Reporting', 760, 100, ['SAC stories', 'Analysis for Office', 'Retire BEx']],
        ['t4', 'Planning', 760, 380, ['BPC → SAC planning', 'PaPM allocations']],
      ];
      topics.forEach(([k, label, x, y, subs], i) => {
        b.n(k, 'mind_topic', x + (x < 400 ? 160 : 0), y, label, { data: { style: { fill: ['#fde68a', '#bfdbfe', '#bbf7d0', '#fbcfe8'][i] } } });
        const left = x < 400;
        b.e('r', k, '', {}, { sh: left ? 'l' : 'r', th: left ? 'r' : 'l' });
        subs.forEach((s, j) => {
          const sk = `${k}_${j}`;
          b.n(sk, 'mind_subtopic', left ? x - 140 : x + 230, y - 50 + j * 50, s);
          b.e(k, sk, '', {}, { sh: left ? 'l' : 'r', th: left ? 'r' : 'l' });
        });
      });
      return b.done({ name: 'BW modernisation – options', description: 'Initial brainstorming of modernisation scope.' });
    },
  },
];
