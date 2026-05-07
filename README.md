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

## Status

Phase 1 (foundation) — no runtime behaviour yet.
