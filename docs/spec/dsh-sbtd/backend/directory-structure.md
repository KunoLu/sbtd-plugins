# dsh-sbtd Directory Structure

> Real layout of `packages/dsh-sbtd/` for the `0.2.0-rc.5` candidate (`640-skills v2.3.0`, Graft retired, `@deepseek-ai/dsh` `>=0.2.0-rc.2 <0.4.0-0`).

---

## Layout

```
packages/dsh-sbtd/
├── CHANGELOG.md            # English changelog (newest first; included in npm files)
├── CHANGELOG.zh.md         # Chinese changelog mirror (included in npm files)
├── cordis.patch.yml        # Bundle patch: insert { id: sbtd, name: "@kunolu/dsh-sbtd" }
├── LICENSE                 # Apache-2.0
├── package.json
├── README.md               # English default README (tag-bound language switcher)
├── README.zh.md            # Chinese mirror README (tag-bound language switcher)
├── tsconfig.json
├── features/               # Gherkin BDD scenarios mirroring runtime contracts
├── manuals/                # Read-only 640-skills v2.3.0 SKILL.md + references/ + MANIFEST.json
├── scripts/
│   └── sync-manuals.sh     # Pinned to 640-skills 2.3.0 / 29c001ada4f97d0bdc90dbbc6824543b325efd49
├── src/
│   ├── index.ts            # name / inject / apply; registers section, 9 tools, hooks, /sbtd
│   ├── host-context.ts     # Safe Cordis host-bag / cwd helpers
│   ├── hooks.ts            # tools/pre-execute and agent/pre-step (V4 source kind dsh-sbtd)
│   ├── section.ts          # Static Chinese sbtd section, order 50 (no Graft)
│   ├── state.ts            # In-process Map session state + serialize/restore
│   ├── backends/
│   │   ├── maestro.ts      # Maestro local prerequisite preflight
│   │   └── sbtd-task.ts    # Read-only active-task & workflow_mode resolver
│   ├── commands/
│   │   └── sbtd.ts         # Human /sbtd command (/sbtd, /sbtd plan, /sbtd maestro)
│   └── tools/
│       ├── bdd.ts          # sbtd_bdd
│       ├── clarify.ts      # sbtd_clarify
│       ├── e2e.ts          # sbtd_e2e
│       ├── lessons.ts      # sbtd_lessons (structural-mismatch; read-only graft-mismatch compat)
│       ├── plan.ts         # sbtd_plan
│       ├── review.ts       # sbtd_review
│       ├── spec.ts         # sbtd_spec (draft-only)
│       ├── task-artifact.ts# Shared draft formatter (never writes task files)
│       ├── tickets.ts      # sbtd_tickets (draft-only)
│       └── validate.ts     # sbtd_validate (v2.2.0 structural evidence + project tests; no Graft)
└── test/
    ├── fixtures/
    ├── fu4-host-schema.test.mjs
    ├── t0-stub.test.mjs
    ├── t1-section.test.mjs
    ├── t1-state.test.mjs
    ├── t2-plan.test.mjs
    ├── t3-hooks.test.mjs
    ├── t4-manuals.test.mjs
    ├── t4-sync-exit.test.mjs
    ├── t5-review.test.mjs
    ├── t6-clarify.test.mjs
    ├── t7-sbtd-task.test.mjs
    ├── t8-spec-tickets.test.mjs
    ├── t10-validate.test.mjs
    ├── t11-bdd.test.mjs
    ├── t12-maestro.test.mjs
    ├── t13-e2e.test.mjs
    ├── t14-lessons.test.mjs
    └── t15-sbtd-command.test.mjs
```

There is no `skills/`, no committed `dist/`, no `src/backends/graft.ts`, and no `test/t9-graft.test.mjs`. `apply()` does not write `AGENTS.md` or user disk.

## The DSH Host Boundary

1. **Plugin exports** in `src/index.ts`: `name = "dsh-sbtd"`, `inject = ["tools", "systemPrompt", "commands"] as const`, `apply(ctx)` registers section, all nine tools, hooks, and `/sbtd`.
2. **`cordis.patch.yml`**:

   ```yaml
   - insert:
       - id: sbtd
         name: "@kunolu/dsh-sbtd"
   ```

   Plugin export `name` stays `dsh-sbtd` (directory name). Patch `name` is the installed npm package `"@kunolu/dsh-sbtd"`.
3. **`package.json#dsh.bundle.patch`** → `"./cordis.patch.yml"`.

Do not claim `cordis.patch.yml` operations beyond `insert { id, name }` without host-side contract verification.

## Package Facts

- `"type": "module"`, `"main": "./dist/index.js"`, `"types": "./dist/index.d.ts"` — tests import `dist/` after `tsc`.
- `"private": false`, `"keywords"` includes `"dsh-plugin"`, `"files"` ships `dist/`, `cordis.patch.yml`, `manuals/`, `CHANGELOG.md`, `CHANGELOG.zh.md`.
- `peerDependencies["@deepseek-ai/dsh"]` and `engines.dsh` both declare `>=0.2.0-rc.2 <0.4.0-0`.
- `devDependencies["@deepseek-ai/dsh"]` is pinned to `0.3.0-rc.2`.
- Version `0.2.0-rc.5` (unpublished repository candidate until separately approved for publication).
