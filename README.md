# QBO Sync (Node)

This project provides tools to mirror QuickBooks Online invoices into a MSSQL "Source of Truth" to power recommendation engines.

Getting started

1. Copy `.env.example` to `.env` and fill in credentials.
2. Install dependencies:

   npm install

3. Run locally in dev mode:

   npm run dev -- history  # run history loader
   npm run dev -- delta    # run delta sync

Files of interest

- `src/config.ts` - environment configuration
- `src/db.ts` - MSSQL helper and connection pool
- `src/auth.ts` - OAuth2 helpers (refresh token logic)
- `src/historyLoad.ts` - history loader script
- `src/deltaSync.ts` - delta sync (CDC) script

Deployment

- A `Dockerfile` is included for building a container.
- Note: The Dockerfile uses a multi-stage build: the **builder** stage installs dev dependencies (so `tsc` is available) and builds the TypeScript output, and the **runtime** stage installs only production dependencies and copies the compiled `dist/` from the builder. This avoids the `npm run build` exit code 127 when dev deps (like `typescript`) are not available in the image.
- If TypeScript build fails with errors like `Could not find a declaration file for module 'mssql'`, add the `@types/mssql` dev dependency and re-run `npm install` locally, then rebuild the Docker image.
- It's still best practice to commit a `package-lock.json` for reproducible builds; if you don't have one, the Dockerfile will still work because the builder runs `npm install`.
- Use Windows Task Scheduler or cron to run `delta` every 15 minutes (example below).

Migrations

- Run migrations to create tables and seed `SystemConfig`:

  npm run migrate

- To set the initial RefreshToken after performing the OAuth web flow, run (do not commit the token):

  ts-node src/admin/setRefreshToken.ts "<refresh_token_here>"

Task Scheduler example (Windows)

1. Open Task Scheduler -> Create Basic Task
2. Action: Start a program
3. Program/script: C:\\Program Files\\nodejs\\node.exe
4. Add arguments: "%USERPROFILE%\\path\\to\\repo\\node_modules\\ts-node\\dist\\bin.js src/index.ts delta"
5. Trigger: Daily, repeat task every 15 minutes for a duration of 1 day (or set as needed)

Next steps

- Implement full parsing and DB writes for invoices and lines (history loader & delta already have working skeletons).
- Add tests with mocked QBO responses and CI to run them.
