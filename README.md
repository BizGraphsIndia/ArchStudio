# ArchFlow Studio

A web app for designing **data flows, control flows, mind maps and architecture diagrams** across
SAP BW, BW/4HANA, S/4HANA, PaPM, BPC, SAP Analytics Cloud, SAP Business Data Cloud, SAP BTP,
AWS, Azure, Google Cloud, AI/ML services and other platforms.

## What's included

| Area | What it does |
|---|---|
| **Diagram Designer** | Grid canvas (5–100 px, dots / lines / crosses, snap on or off), 184 elements, drag & drop, connect, undo/redo, duplicate, align/distribute, containers that move their contents, mind-map children with the `Tab` key |
| **Properties pane (right)** | Click any **element or arrow**: label, description, platform-specific properties (e.g. aDSO type, ODP context, BTP destination auth), unlimited custom properties, style. Arrows have connection type, transfer mode, protocol, frequency, volume, condition, sequence, transformation logic, security and error handling, plus path, line, arrowheads, colour, width and animation |
| **Element icons** | Original ArchFlow icons: a coloured tile, a symbol and a short code (aDSO, HCPR, CPI, S3…). They are **not** vendor logos, which are trademarked |
| **Local-only files** | Diagrams are saved as `.archflow.json` **on your PC**. In Chrome or Edge, *Save* writes back to the same file and recent files reopen from the Dashboard. Exports: PNG, SVG, JSON, and documentation as Markdown, HTML or PDF (via Print). Nothing is uploaded |
| **AI documentation** | An offline structured document (component tables, interface table, flow walkthrough, automatic checks) **or** AI-written documentation with a choice of audience and sections |
| **AI Assistant** | A chat bubble on every page (including login). It can include the open diagram as context. Conversations can be saved to your PC |
| **Accounts** | Register and log in (bcrypt passwords, JWT), a profile with avatar colour, password change and account deletion, and preferences (theme, default grid and type) |
| **Usage statistics** | Stored in a local SQLite file (or PostgreSQL / MySQL): sign-ins, diagrams created, opened, saved and exported, AI usage, most-used elements, an activity chart and a recent-activity table. Only counters are stored, **never diagram content** |
| **Templates** | S/4HANA → BW/4HANA → SAC, BDC lakehouse, GenAI on BTP (RAG), planning cycle, multi-cloud platform, BW modernisation mind map |

## Requirements

* **Node.js 22 or newer** (LTS recommended) – https://nodejs.org
* That's it. **No Docker and no database server needed**: by default the users, profiles and usage
  statistics live in a single SQLite file on your PC (`server/data/archflow.db`, via *better-sqlite3*).
* Optional: PostgreSQL or MySQL, if you prefer a database server (see below).
* Optional: an AI provider. This can be an Anthropic API key, an OpenAI or OpenAI-compatible endpoint, or **Ollama**, which runs the model locally so nothing leaves your PC.

## Setup

### Windows: double-click
Double-click **`start-archflow.bat`**. The first time, it installs everything, creates `server\.env`
with a random login secret, and creates the database file. It then opens http://localhost:5173.
Use the same file to start the app afterwards.

### Any OS: command line
```bash
npm run install:all                        # install dependencies (root, server, client)
copy server\.env.example server\.env       # Windows   (macOS/Linux: cp server/.env.example server/.env)
npm run db:setup                           # creates the SQLite database file + a random JWT_SECRET
npm run dev                                # API on :4000, web app on :5173
```
Open **http://localhost:5173**, create an account and start designing.

> **If `npm install` fails on better-sqlite3:** it ships ready-made binaries for current Node LTS
> versions on Windows, macOS and Linux. If your Node version is very new or very old, npm tries to compile it
> and needs the *"Desktop development with C++"* workload from Visual Studio Build Tools. The simplest fix is
> to install the current **Node LTS** and run `npm run install:all` again.

### Administrator account
An administrator account is created automatically the first time the server starts:

* **Email:** `admin@bizgraphsindia.com`
* **Password:** the one you chose.

It comes from `server/data/seed-admin.json`, which holds only a bcrypt hash of the password. The server
deletes that file once the account exists. If the email was already registered, that user is promoted to administrator.
**Change this password after your first sign-in** (My Profile → Change password).

Administrators see **User Administration** in the sidebar. From there they can list all users and their activity,
make other users administrators, reset passwords and delete accounts. There is always at least one administrator.

To create another administrator from the command line, or to recover access if the password is lost:
```bash
npm run create-admin -- someone@company.com
```

### Backing up or moving your account data
Copy `server/data/archflow.db` (stop the app first). Your diagrams are separate `.archflow.json` files wherever you saved them.

### Optional: PostgreSQL or MySQL instead of SQLite
Install PostgreSQL or MySQL normally (for example with the Windows installer from postgresql.org or mysql.com). Then, in `server/.env`:
```
DB_CLIENT=pg          # or mysql2 for MySQL / MariaDB
DB_HOST=localhost
DB_PORT=5432          # 3306 for MySQL
DB_USER=archflow
DB_PASSWORD=choose-a-password
DB_NAME=archflow
```
Run `npm run db:setup`. It asks for the administrator login (`postgres` or `root`) and creates the
ArchFlow user, database and tables. It is safe to run again. Plain SQL is also in `server/sql/` if your DBA prefers to create them.

### Configuring the AI
| Provider | `server/.env` |
|---|---|
| Anthropic (Claude) | `AI_PROVIDER=anthropic`, `ANTHROPIC_API_KEY=...`, optional `ANTHROPIC_MODEL` |
| OpenAI / compatible | `AI_PROVIDER=openai`, `OPENAI_API_KEY=...`, optional `OPENAI_BASE_URL`, `OPENAI_MODEL` |
| Ollama (local) | `AI_PROVIDER=ollama`, `OLLAMA_MODEL=llama3.1` (run `ollama pull llama3.1` first) |
| none | AI disabled. The structured offline documentation still works |

When you use an AI feature, a summary of the open diagram (labels, descriptions and properties) is sent to the provider you configured. Nothing is stored there by ArchFlow.

### Deploying to Cloudflare
The app can run on Cloudflare Workers with a D1 database. See **[DEPLOY-CLOUDFLARE.md](DEPLOY-CLOUDFLARE.md)**.

### Production build (single server)
```bash
npm run build      # builds client/dist
npm start          # API + built web app on http://localhost:4000
```

## Project structure

```
server/                 Express API (Node, ESM)
  src/index.js          app + static hosting of client/dist
  src/db/knex.js        DB connection (SQLite, PostgreSQL or MySQL) + automatic schema
  src/db/setup.js       one-time setup (npm run db:setup)
  data/archflow.db      SQLite database (created on first run)
  src/routes/auth.js    register / login / me
  src/routes/profile.js profile, password, delete account
  src/routes/stats.js   usage events + summaries
  src/routes/ai.js      chat + documentation (Anthropic / OpenAI / Ollama)
client/                 React + Vite + React Flow
  src/catalog/          element catalogue (types, icons, property schemas)
  src/components/       nodes, arrows, palette, properties pane, chatbot, sidebar
  src/pages/            dashboard, editor, templates, library, docs, stats, profile, settings, help
  src/lib/              state store, local file I/O, doc generator, templates, API client
```

### Adding your own elements
Add a row to a category in `client/src/catalog/catalog.js`:
```js
['bw4_myobject', 'My Object', 'MYO', 'Database', 'What it is.', [f('myProp', 'My property', 'select', ['A', 'B'])]],
```
The fields are: type id, label, icon code, icon symbol (any [lucide](https://lucide.dev/icons) name, also added in `catalog/icons.js`), description, and extra properties.
