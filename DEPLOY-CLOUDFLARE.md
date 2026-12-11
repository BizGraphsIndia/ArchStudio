# Deploying ArchFlow Studio to Cloudflare

On Cloudflare the whole app runs as **one Worker**:

* the React app (`client/dist`) is served as static assets,
* `/api/*` runs the same Express API (`server/src/worker.js`),
* users, profiles and usage statistics live in a **D1** database called `archflow`.

Diagrams are still saved only on each user's PC; nothing about that changes.

> **Plan:** use the **Workers Paid** plan ($5/month). Sign-in hashes passwords with bcrypt,
> which needs more CPU time per request than the Free plan's 10 ms allows.

## One-time setup

Run these in the project folder on your PC (Node 22+). `npx wrangler login` opens the browser
once to connect Wrangler to your Cloudflare account.

```bash
npm install
npx wrangler login

# 1. Create the database and copy the database_id it prints
npx wrangler d1 create archflow
```

2. Open `wrangler.jsonc` and replace `PASTE-YOUR-D1-DATABASE-ID-HERE` with that id.
   Check that `"name"` matches your Worker's name in the Cloudflare dashboard.

```bash
# 3. Create the tables in the Cloudflare database
npm run cf:migrate

# 4. Set the login-token secret (paste a long random string when asked)
npx wrangler secret put JWT_SECRET

# 5. Create the administrator account (asks for name and password)
npm run cf:create-admin -- admin@bizgraphsindia.com
```

6. Commit and push `wrangler.jsonc`, `package.json`, `package-lock.json` and the new files.
   Cloudflare's build runs `npm run build` and `npx wrangler deploy` as before.

To generate a random secret for step 4:
`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## AI provider (optional)

In the Cloudflare dashboard → your Worker → **Settings → Variables and Secrets**:

| Name | Type | Value |
|---|---|---|
| `AI_PROVIDER` | Text | `anthropic` or `openai` |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` | Secret | your key |
| `ANTHROPIC_MODEL` / `OPENAI_MODEL`, `OPENAI_BASE_URL` | Text | optional |

Or from the command line: `npx wrangler secret put ANTHROPIC_API_KEY`.
Ollama on your own PC cannot be reached from Cloudflare.

## Testing on your PC first (optional)

```bash
echo JWT_SECRET=local-test-secret > .dev.vars
npm run cf:migrate:local
npm run cf:create-admin -- admin@bizgraphsindia.com --local
npm run cf:dev            # http://localhost:8787
```

## Later changes to the database

Add a new numbered file to `server/migrations/` (for example `0002_add_column.sql`) and run
`npm run cf:migrate`. Applied migrations are never run twice.

## Backups

`npx wrangler d1 export archflow --remote --output archflow-backup.sql`

## Notes

* The local setup is unchanged: `start-archflow.bat` / `npm run dev` still use the SQLite file in `server/data/`.
  The local and Cloudflare databases are separate; accounts are not copied between them.
* The in-memory rate limiter is used only by the Node server. On Cloudflare, add a
  Rate Limiting rule for `/api/auth/*` in the dashboard (Security → WAF) if you want one.
* `BCRYPT_ROUNDS` (default 12) can be set as a variable to tune password-hashing cost.
