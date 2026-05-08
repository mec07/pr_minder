# pr_minder

Babysitter for your open GitHub PRs. Detects failing CI, classifies failures, reruns flakies, attempts surgical fixes for lint/simple bugs by spawning a Claude session, and notifies on new PR comments.

See `docs/planning/2026-05-07-design-spec.md` for the full design and `docs/planning/2026-05-07-roadmap.md` for the phase plan.

## Development

```bash
bun install
bun run lint        # biome check
bun run lint:fix    # biome check --write (safe fixes only)
bun run typecheck   # tsc --noEmit
bun run test        # vitest run
bun run check       # lint + typecheck + test
```

TypeScript imports of types must use `import type` syntax — `verbatimModuleSyntax` is enabled in `tsconfig.json`.

## Setup

PRMinder reads two config files at runtime:

| Purpose | Template (in repo) | Where to save it |
|---------|--------------------|------------------|
| DB credentials + connection string | `.env.example` | `.env` in the repo root **and** `~/.config/pr-minder/.env` (must be identical — the runtime copy is what installed tools read) |
| Application config (repos to watch, defaults, polling) | `config.example.json` | `~/.config/pr-minder/config.json` |

Pattern mirrors [pai_email](../pai_email): in-repo `.env` for local dev (loaded by scripts that already `cd` into the repo), and a copy at `~/.config/pr-minder/.env` for tools that run from elsewhere.

### 1. Environment file

```bash
# In the repo root
cp .env.example .env

# And mirror it to the runtime config location
mkdir -p ~/.config/pr-minder
cp .env ~/.config/pr-minder/.env
```

Edit **both** copies so they match. At minimum change `DB_PASSWORD` and update `PR_MINDER_DATABASE_URL` to embed the same password. Both files are gitignored.

### 2. Application config

```bash
cp config.example.json ~/.config/pr-minder/config.json
```

Edit `~/.config/pr-minder/config.json` with the repos you want PRMinder to watch, your default auto-fix flags, and your polling interval. The schema is enforced at runtime by `src/lib/config.ts` — see `tests/fixtures/config-full.json` for a fully populated example.

### 3. Database

PRMinder persists run history and dedup state in Postgres. Phase 1 only ships the schema and a `connectionStringFromEnv()` helper — no driver is wired up yet, so the DB is not exercised at runtime until Phase 2. Set it up now so future phases land cleanly.

```bash
# Source the env so the steps below can use it
set -a; source .env; set +a

# Install Postgres if needed (macOS):
#   brew install postgresql@16 && brew services start postgresql@16

# Create the role and database (idempotent — re-running is safe with the existence guards)
psql postgres -c "SELECT 1 FROM pg_roles WHERE rolname='$DB_USERNAME'" -tA | grep -q 1 \
  || psql postgres -c "CREATE USER $DB_USERNAME WITH PASSWORD '$DB_PASSWORD';"

psql postgres -c "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" -tA | grep -q 1 \
  || psql postgres -c "CREATE DATABASE $DB_NAME OWNER $DB_USERNAME;"

psql postgres -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USERNAME;"

# Apply the schema. A `bun db:migrate` runner lands in Phase 2; until then run the SQL directly:
psql "$PR_MINDER_DATABASE_URL" -f migrations/001_init.up.sql
```

To roll back: `psql "$PR_MINDER_DATABASE_URL" -f migrations/001_init.down.sql`.

## Status

Phase 1 (foundation) — no runtime behaviour yet.
