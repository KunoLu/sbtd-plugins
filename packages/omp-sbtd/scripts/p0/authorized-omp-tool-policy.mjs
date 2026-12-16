import { existsSync } from "node:fs";

// Loaded only by the authorized harness. OMP's --tools allowlist narrows
// built-ins, but does not turn off tools registered by an explicit extension.
export default function enforceHarnessToolPolicy(pi) {
  const allowed = new Set(
    JSON.parse(process.env.OMP_HARNESS_TOOL_NAMES ?? "[]"),
  );
  const gate = process.env.OMP_HARNESS_MODEL_GATE;
  const executionAllowed = () => gate !== undefined && existsSync(gate);
  pi.on("session_start", async () => {
    await pi.setActiveTools([]);
  });
  pi.on("before_agent_start", (_event, ctx) => {
    if (!executionAllowed()) ctx.abort();
  });
  pi.on("tool_call", (event) => {
    if (!executionAllowed() || !allowed.has(event.toolName))
      return {
        block: true,
        reason: "Tool is outside the authorized harness policy.",
      };
  });
}
