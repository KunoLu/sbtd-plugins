# dsh-sbtd Frontend Guidelines

> Reshaped layer: this package has **no UI**. "Frontend" here means the **host-facing contract
> surface**: the Cordis plugin exports, bundle patch, compatibility range, and host smoke harness
> consumed by `@deepseek-ai/dsh`. Everything else about the package lives in [../backend/](../backend/index.md).

---

## Overview

The host-facing surface of `@kunolu/dsh-sbtd`:

| Surface | File |
|---|---|
| Plugin contract exports (`name`, `inject`, `apply`) | `packages/dsh-sbtd/src/index.ts` |
| Bundle patch (`insert { id: sbtd, name: "@kunolu/dsh-sbtd" }`) | `packages/dsh-sbtd/cordis.patch.yml` |
| Patch locator and host range (`peerDependencies`, `engines.dsh`, `dsh.bundle.patch`) | `packages/dsh-sbtd/package.json` |
| Shared packed-tarball registration smoke | `.github/workflows/scripts/dsh-host-register-smoke.mjs` |
| Pinned dev-host schema and pre-step test | `packages/dsh-sbtd/test/fu4-host-schema.test.mjs` |

Supported host range: `>=0.2.0-rc.2 <0.4.0-0` (REQUIRED host-compat matrix: `0.2.0-rc.2`, `0.2.1-rc.2`, `0.3.0-rc.1`, `0.3.0-rc.2`, `0.3.0-rc.4`, `0.3.0-rc.5`; dev pin: `@deepseek-ai/dsh@0.3.0-rc.2`).

## Guidelines Index

| Guide | Description |
|-------|-------------|
| [Host Contract](./host-contract.md) | Cordis plugin shape, patch rules, and host wiring for the REQUIRED matrix |

---

## Pre-Development Checklist

- [ ] Keep `src/index.ts` (`name`, `inject`, `apply`), `cordis.patch.yml`, `package.json#dsh.bundle.patch`, `peerDependencies["@deepseek-ai/dsh"]`, and `engines.dsh` aligned.
- [ ] Keep `output.schema` free of JSON Schema `type` arrays so DSH `ToolRuntime` accepts registration across supported hosts.
- [ ] Keep pre-step notices on V4 source kind `"dsh-sbtd"` (recognizing legacy `"plugin:dsh-sbtd"`) and preserve `startsRequestSeries`.

## Quality Check

- [ ] `pnpm --filter @kunolu/dsh-sbtd lint`, `typecheck`, `build`, and `test` pass (including `fu4-host-schema.test.mjs`).
- [ ] Packed tarball contains `package/dist/index.js` and passes `.github/workflows/scripts/dsh-host-register-smoke.mjs` against every REQUIRED host.

---

**Language**: Spec documentation is written in **English**.
