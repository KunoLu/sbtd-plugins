# dsh-sbtd Quality Guidelines

> Conventions are **inherited** from the monorepo root unless this package demonstrates a local pattern.

---

## Inherited Toolchain (from the monorepo root)

- **TypeScript**: `tsconfig.json` extends `../../tsconfig.base.json` — ES2024, NodeNext, `strict`,
  `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`. Only
  `outDir` / `rootDir` / `include` are package-local.
- **Biome**: root `lint` is `biome check .`; the package script is `biome check src`. Space indent,
  double quotes, semicolons, `as const` for the `inject` tuple.
- **Orchestration**: root `pnpm -r build|typecheck|test` runs this package's scripts.

Package scripts:

```
build:      tsc -p tsconfig.json
typecheck:  tsc -p tsconfig.json --noEmit
lint:       biome check src
test:       tsc -p tsconfig.json && node --test test/*.test.mjs
```

Tests import `dist/` after `tsc`. They are not a no-op.

## Observed Local Style

- Local structural host context types (`SectionHost`, `ToolsHost`, `HooksHost`, `CommandsHost`); do not import `@deepseek-ai/dsh` types in `src/`.
- Model tool schemas forbid trust-handle keys (`cwd`, `mcp`, `runRefresh`, `serverName`, `toolNames`, etc.) and reject extra properties (`additionalProperties: false`); output schemas avoid JSON Schema `type` arrays so DSH host registration accepts them.
- `apply(ctx)` only registers section, tools, hooks, and `/sbtd`. It does not write `AGENTS.md`, task records, or user files.
- Session state is a module-level `Map` keyed by caller `sessionId`, with defensive cloning in `serialize()` / `restore()`.
- Structural evidence follows `640-skills v2.2.0` (source / LSP / contract, with optional local `ast-grep` / `rg`; empty results or exit 0 never prove no impact; no retired Graft backend).
- Do not edit files under `manuals/` by hand; always sync via `scripts/sync-manuals.sh` against the pinned `640-skills` commit.

## What This Package Must NOT Claim

- Do not report live `dsh plugin add` or `dsh web` approval UI checks as passing unless actually executed.
- Do not claim an unpublished candidate RC is published; `test/t0-stub.test.mjs` enforces accurate preparation status in `README.md` / `README.zh.md`.
- Do not claim plugin telemetry absence implies zero network access for external project tests, Playwright, or Maestro.

## Verification

```bash
pnpm --filter @kunolu/dsh-sbtd lint
pnpm --filter @kunolu/dsh-sbtd typecheck
pnpm --filter @kunolu/dsh-sbtd build
pnpm --filter @kunolu/dsh-sbtd test
pnpm exec biome check .
```
