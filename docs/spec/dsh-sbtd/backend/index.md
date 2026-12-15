# dsh-sbtd Backend Guidelines

> Conventions for `@kunolu/dsh-sbtd` (`packages/dsh-sbtd/`): the DSH host adapter.
> Manuals aligned to `KunoLu/640-skills v2.3.0` (`29c001ada4f97d0bdc90dbbc6824543b325efd49`), Graft backend retired, host range `>=0.2.0-rc.2 <0.4.0-0` (dev pin `@deepseek-ai/dsh@0.3.0-rc.2`).

---

## Current State (`0.2.0-rc.5` candidate)

Per `packages/dsh-sbtd/README.md`: the DSH SBTD adapter registers a short Chinese `sbtd` section,
in-process session state, nine tools on `apply()` (`sbtd_plan`, `sbtd_review`, `sbtd_clarify`,
`sbtd_spec`, `sbtd_tickets`, `sbtd_validate`, `sbtd_bdd`, `sbtd_e2e`, `sbtd_lessons`), hooks,
read-only `manuals/`, and one human command `/sbtd` via `ctx.commands.register` (bare `/sbtd`,
`/sbtd plan`, `/sbtd maestro`).
Supported host range: `>=0.2.0-rc.2 <0.4.0-0` (`peerDependencies["@deepseek-ai/dsh"]` and `engines.dsh` stay equal). Development host pin: `@deepseek-ai/dsh@0.3.0-rc.2`.
`apply()` does not write `AGENTS.md`, task files, or user disk.

Source files:

- `src/index.ts` — `name = "dsh-sbtd"`, `inject = ["tools", "systemPrompt", "commands"] as const`, `apply(ctx)` (registers section + nine `sbtd_*` tools + hooks + human `/sbtd` command)
- `src/host-context.ts` — safe host-bag and `cwd` readers for Cordis contexts without importing `@deepseek-ai/dsh` types
- `src/commands/sbtd.ts` — human `/sbtd` command handler (`parseSbtdArgv`, `runSbtdCommand`, `registerCommand`); `rawInput` accepts only empty / `plan` / `maestro`
- `src/section.ts` — static neutral Chinese section text (`name: "sbtd"`, `order: 50`); describes mode-gated enforcement, mandatory post-docs-grill DDD, and `v2.2.0` source/LSP/contract structural evidence (no Graft)
- `src/state.ts` — module-level `Map` keyed by caller `sessionId`; `serialize()` / `restore()` copy optional `clarifyMode`, `clarifyStatus`, `clarifyCompleteTaskId`, `plan`, `validate`, and `maestro`
- `src/backends/sbtd-task.ts` — read-only active-task and `workflow_mode` resolution (tool param / host injection → active `task.md` → `default`, with branch-mismatch fallback and note)
- `src/backends/maestro.ts` — Maestro local prerequisite preflight (never silently installs dependencies)
- `src/tools/plan.ts` — `sbtd_plan` builds/updates Book Gate Plan with matching-set trigger identity and docs-Complete Forced Docs DDD stickiness via `mergeGate`
- `src/tools/review.ts` — `sbtd_review` records one Book Gate (`legacy`, `refactor`, `ddd`, `ddia`, `release`) with legacy-before-refactor ordering
- `src/tools/clarify.ts` — `sbtd_clarify` interview adapter (`docs` / `generic`); docs Complete adds `完整执行 grill-with-docs` and requires DDD review in every mode
- `src/tools/spec.ts`, `src/tools/tickets.ts`, `src/tools/task-artifact.ts` — draft-only outputs; never write task files under `.sbtd/**`, `ai/tasks/**`, or `.trellis/**`
- `src/tools/validate.ts` — `sbtd_validate` pre/post verification aligned to `640-skills v2.2.0` (Graft backend and MCP bridge retired; reports `structuralEvidence` grounded in source / LSP / contract with optional `ast-grep` / `rg`, runs project test discovery/execution on `post`, observes `AbortSignal`, and forbids model-supplied trust handles)
- `src/tools/bdd.ts` — `sbtd_bdd` Gherkin feature discovery and generation
- `src/tools/e2e.ts` — `sbtd_e2e` Web/Mobile E2E test generation and execution within host-provided trust boundaries
- `src/tools/lessons.ts` — `sbtd_lessons` record/match/read durable lessons (lessons v2). Write enum has five kinds: `bug-fix`, `rollback`, `tool-misjudge`, `validation-fail`, `structural-mismatch` (retired `graft-mismatch` is refused on record and kept read-only compatible for match/read of historical records). Identity comes from `<cwd>/.sbtd/developer` (`name=<name>`, `^[a-z0-9]+$`; read-only main-worktree probe for linked worktrees). Record chain: existing `docs/lessons/index.md` layered store → existing `docs/spec/lessons.md` short entry (never created) → legacy flat `docs/lessons.md` or `.trellis/lessons` returns `migration-skip` (still readable) → otherwise creates `docs/lessons/` layered
- `src/hooks.ts` — `ctx.on("tools/pre-execute")` and `ctx.on("agent/pre-step")`; emits V4 source kind `"dsh-sbtd"`, recognizes legacy `"plugin:dsh-sbtd"`, preserves `startsRequestSeries`
- `scripts/sync-manuals.sh` + `manuals/**` — read-only `KunoLu/640-skills` `v2.3.0` (`29c001ada4f97d0bdc90dbbc6824543b325efd49`) 12-skill whitelist (`SKILL.md` + each skill's `references/` only); `MANIFEST.json` stores per-file `sourcePath`, `sha256`, and `sourceRevision`

Do not import `@deepseek-ai/dsh` types in `src/`. Use local structural host types only.

## Guidelines Index

| Guide | Description |
|-------|-------------|
| [Directory Structure](./directory-structure.md) | Layout and the DSH host boundary |
| [Quality Guidelines](./quality-guidelines.md) | Inherited toolchain conventions and verification |

## Pre-Development Checklist

- [ ] Confirm host range `>=0.2.0-rc.2 <0.4.0-0` (`peerDependencies` and `engines.dsh` identical) and dev pin `@deepseek-ai/dsh@0.3.0-rc.2`.
- [ ] Check the DSH host contract first: `cordis.patch.yml` + `package.json#dsh.bundle.patch` + `name` / `inject` / `apply` exports in `src/index.ts`.
- [ ] Do not reintroduce retired Trellis, GitNexus, or Graft backends or MCP bridges.
- [ ] Tests use `node:test` against `dist/` after `tsc`, with BDD scenarios under `features/`.

## Quality Check

- [ ] `pnpm --filter @kunolu/dsh-sbtd lint`, `typecheck`, `build`, and `test` pass.
- [ ] `pnpm exec biome check .` passes from the repository root.
- [ ] `manuals/MANIFEST.json` matches `sync-manuals.sh` (`v2.3.0` / `29c001ada4f97d0bdc90dbbc6824543b325efd49`) byte-for-byte.
- [ ] `apply()` does not write `AGENTS.md`, task records, or user disk.

---

**Language**: Spec documentation is written in **English**.
