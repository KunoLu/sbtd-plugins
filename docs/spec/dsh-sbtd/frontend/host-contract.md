# dsh-sbtd Host Contract

> The Cordis plugin surface `@deepseek-ai/dsh` consumes, covering `>=0.2.0-rc.2 <0.4.0-0` (`0.2.x` and `0.3.0-rc.1`).

---

## Plugin Exports (`src/index.ts`)

```ts
export const name = "dsh-sbtd";
export const inject = ["tools", "systemPrompt", "commands"] as const;

export function apply(ctx: PluginHost): void {
  // Registers Chinese sbtd section, 9 sbtd_* tools, pre-execute/pre-step hooks, and /sbtd command.
}
```

Rules:

1. **`name` equals the directory name (`dsh-sbtd`)** — keep this invariant.
2. **`inject` declares service dependencies (`["tools", "systemPrompt", "commands"] as const`)** rather than reaching into host properties ad hoc; optional host bags (`cwd`, `workflowMode`, `validateHost`, etc.) are read safely via `src/host-context.ts` so real Cordis contexts never throw on uninjected keys.
3. **No `@deepseek-ai/dsh` type imports in `src/`.** Local structural host interfaces keep the plugin decoupled across minor host releases.
4. **Registered surfaces compatible across `0.2.x` and `0.3.0-rc.1`**:
   - `ctx.systemPrompt.section({ name: "sbtd", order: 50, text })`
   - `ctx.tools.register(definition)` for all 9 `sbtd_*` tools (no `type` arrays in `output.schema`; no retired Graft `ctx.tools.schemas` / `ctx.tools.execute` MCP bridge)
   - `ctx.commands.register(definition)` for `/sbtd`
   - `ctx.on("tools/pre-execute", ...)` and `ctx.on("agent/pre-step", ...)` (V4 `source.kind = "dsh-sbtd"`, legacy `"plugin:dsh-sbtd"` recognized on read, `startsRequestSeries` preserved)

## Host Runtime Wiring in Tests & Smoke (`0.2.x` vs `0.3.0-rc.1`)

- `0.2.0-rc.2` / `0.2.1-rc.2`: `dsh-tools` provides native registration/lookup directly; runtime packages resolve from `@deepseek-ai/dsh`.
- `0.2.2-rc.3+` (0.2 line): `ctx.tools.setExecutor` requires `@deepseek-ai/dsh-tool-executor-native` (resolved via `@deepseek-ai/dsh-sdk-minimal`).
- `0.3.0-rc.1`: `ToolsService` replaces `setExecutor` with `ctx.tools.setRoot`, requiring `@deepseek-ai/dsh-tool-registry-native`; `@deepseek-ai/dsh-system-prompt`, `@deepseek-ai/dsh-tools`, `@deepseek-ai/dsh-commands`, and `@deepseek-ai/dsh-tool-registry-native` resolve through `@deepseek-ai/dsh-base` (and `@deepseek-ai/dsh-sdk-minimal`).
- Both `test/fu4-host-schema.test.mjs` and `.github/workflows/scripts/dsh-host-register-smoke.mjs` resolve host modules across these layouts and mount the matching native registry/executor plugin automatically.

## Bundle Patch (`cordis.patch.yml`)

```yaml
- insert:
    - id: sbtd
      name: "@kunolu/dsh-sbtd"
```

- Referenced via `package.json` → `"dsh": { "bundle": { "patch": "./cordis.patch.yml" } }`.
- Patch `name` is the installed npm package name `"@kunolu/dsh-sbtd"`; plugin export `name` stays `"dsh-sbtd"`.
- Only `insert { id, name }` is assumed supported.

## Compatibility Range Consistency

- `peerDependencies["@deepseek-ai/dsh"]` and `engines.dsh` must stay identical: `">=0.2.0-rc.2 <0.4.0-0"`.
- `dsh@0.2.0-rc.2` checks `peerDependencies`; `dsh@0.2.1-rc.2+` and `dsh@0.3.0-rc.1` evaluate `engines.dsh` via `evaluatePluginCompatibility` (verified against `0.3.0-rc.1` `@deepseek-ai/dsh-app-boot`).
- Keep `cordis.patch.yml`, `package.json`, `.github/workflows/dsh-host-compat.yml`, `.github/workflows/scripts/dsh-host-register-smoke.mjs`, and `test/fu4-host-schema.test.mjs` updated together.
