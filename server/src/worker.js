// Cloudflare Workers entry point: the same Express API, backed by a D1 database.
// Static files (the React app in client/dist) are served by Workers static assets;
// only /api/* requests reach this code (see run_worker_first in wrangler.jsonc).
import { env } from 'cloudflare:workers';
import { httpServerHandler } from 'cloudflare:node';
import { loadConfig } from './config.js';
import { setRepo } from './db/repo.js';
import { d1Repo } from './db/repo-d1.js';
import { createApp, finishApp } from './app.js';

loadConfig(env);
setRepo(d1Repo(env.DB));

const app = finishApp(createApp());
app.listen(3000);
export default httpServerHandler({ port: 3000 });
