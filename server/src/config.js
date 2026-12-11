/**
 * Configuration. Values come from process.env (Node: server/.env via dotenv, see index.js)
 * or, on Cloudflare Workers, from the Worker's variables and secrets (see worker.js).
 */
export const config = {};

/** Fill `config` from a key/value source (process.env or the Worker env). */
export function loadConfig(source = {}) {
  const env = (k, d) => (source[k] !== undefined && source[k] !== '' && typeof source[k] !== 'object' ? String(source[k]) : d);
  Object.assign(config, {
    port: Number(env('PORT', 4000)),
    clientOrigin: env('CLIENT_ORIGIN', 'http://localhost:5173'),
    jwtSecret: env('JWT_SECRET', 'dev-secret-change-me'),
    jwtExpiresIn: env('JWT_EXPIRES_IN', '7d'),
    bcryptRounds: Math.min(Math.max(Number(env('BCRYPT_ROUNDS', 12)) || 12, 8), 14),
    db: {
      client: env('DB_CLIENT', 'better-sqlite3'),
      file: env('DB_FILE', './data/archflow.db'),
      host: env('DB_HOST', 'localhost'),
      port: Number(env('DB_PORT', env('DB_CLIENT', 'pg') === 'mysql2' ? 3306 : 5432)),
      user: env('DB_USER', 'archflow'),
      password: env('DB_PASSWORD', 'archflow'),
      database: env('DB_NAME', 'archflow'),
    },
    ai: {
      provider: env('AI_PROVIDER', 'none').toLowerCase(),
      maxTokens: Number(env('AI_MAX_TOKENS', 4000)),
      anthropic: { key: env('ANTHROPIC_API_KEY', ''), model: env('ANTHROPIC_MODEL', 'claude-sonnet-5-5') },
      openai: {
        key: env('OPENAI_API_KEY', ''),
        baseUrl: env('OPENAI_BASE_URL', 'https://api.openai.com/v1'),
        model: env('OPENAI_MODEL', 'gpt-4o-mini'),
      },
      ollama: { baseUrl: env('OLLAMA_BASE_URL', 'http://localhost:11434'), model: env('OLLAMA_MODEL', 'llama3.1') },
    },
  });
  return config;
}

// Node: load from process.env straight away (dotenv has already run when imported from an entry point
// that imports 'dotenv/config' first). Workers call loadConfig(env) again in worker.js.
loadConfig(typeof process !== 'undefined' ? process.env : {});
