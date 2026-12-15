import { createHash, randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { z } from "zod";
import {
  applyCertifiedLeftoverCleanup,
  inventoryPackagedSkills,
} from "../skills/index.js";
import type {
  ApplyResult,
  FileAdapter,
  OnboardPlan,
  OnboardRecovery,
  OnboardService,
} from "./index.js";
import {
  type CanonicalOnboardProcess,
  type CanonicalOnboardRuntime,
  CanonicalOnboardRuntimeError,
  isVerifiedPreflightTokenForRuntime,
  REDACTED_RETAINED_PATH,
  sanitizeExternalRetainedPath,
  type TempWorkspacePathOptions,
  type VerifiedPreflightToken,
} from "./python-runtime.js";

function collectSanitizedTransactionResiduals(
  transaction: {
    readonly status: string;
    readonly rollbackPath: string | null;
    readonly retainedPaths?: readonly string[] | undefined;
    readonly retained_evidence_id?: string | undefined;
  },
  allowedRoot: string,
  tempOptions?: TempWorkspacePathOptions,
): {
  readonly residuals: string[];
  readonly hasRedacted: boolean;
  readonly retainedEvidenceId: string | undefined;
} {
  const rawPaths = [
    ...(transaction.rollbackPath !== null ? [transaction.rollbackPath] : []),
    ...(transaction.retainedPaths ?? []),
  ];
  const seen = new Set<string>();
  const sanitized: string[] = [];
  let hasRedacted = false;
  for (const path of rawPaths) {
    const safe = sanitizeExternalRetainedPath(path, allowedRoot, tempOptions);
    if (safe === REDACTED_RETAINED_PATH) hasRedacted = true;
    if (!seen.has(safe)) {
      seen.add(safe);
      sanitized.push(safe);
    }
  }
  return {
    residuals: sanitized,
    hasRedacted,
    retainedEvidenceId: transaction.retained_evidence_id,
  };
}

const sha256 = (value: string): string =>
  createHash("sha256").update(value).digest("hex");

const sha256Schema = z.string().regex(/^[0-9a-f]{64}$/);

/* ------------------------------------------------------------------------- */
/* Approval classes                                                           */
/* ------------------------------------------------------------------------- */

export const approvalClassSchema = z.enum(["managed-files", "mcp-config"]);
export type OnboardApprovalClass = z.infer<typeof approvalClassSchema>;

export const onboardApprovalSetSchema = z
  .object({
    "managed-files": z.boolean(),
    "mcp-config": z.boolean(),
  })
  .strict();
export type OnboardApprovalSet = z.infer<typeof onboardApprovalSetSchema>;

export const emptyApprovalSet = (): OnboardApprovalSet => ({
  "managed-files": false,
  "mcp-config": false,
});

/* ------------------------------------------------------------------------- */
/* Plan schema (V2)                                                           */
/* ------------------------------------------------------------------------- */

const cliToolNameSchema = z.enum(["omp"]);

const cliToolPlanSchema = z
  .object({
    name: cliToolNameSchema,
    state: z.enum(["verified", "missing", "unknown", "out-of-scope"]),
    version: z.string().min(1).nullable(),
    action: z.enum(["verify", "none"]),
  })
  .strict();
export type OnboardCliToolPlan = z.infer<typeof cliToolPlanSchema>;

export const builtinMcpServerIds = ["chrome-devtools", "playwright"] as const;
export type BuiltinMcpServerId = (typeof builtinMcpServerIds)[number];

const builtinMcpServers: Readonly<
  Record<BuiltinMcpServerId, { command: string; args: readonly string[] }>
> = {
  "chrome-devtools": { command: "npx", args: ["chrome-devtools-mcp@latest"] },
  playwright: { command: "npx", args: ["@playwright/mcp@latest"] },
};

const secretBearingPattern =
  /(api[_-]?key|token|secret|password|passwd|credential)/i;

export const customMcpEntrySchema = z
  .object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
    command: z.string().regex(/^[a-z0-9._-]+$/i),
    args: z
      .array(
        z
          .string()
          .min(1)
          .max(512)
          .refine((value) => !value.includes("\0")),
      )
      .max(16),
  })
  .strict()
  .refine(
    (entry) =>
      !secretBearingPattern.test(entry.command) &&
      entry.args.every((value) => !secretBearingPattern.test(value)),
    { message: "MCP entries must not carry secret-bearing values." },
  );
export type CustomMcpEntry = z.infer<typeof customMcpEntrySchema>;

const mcpEntryPlanSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
    command: z.string().min(1),
    args: z.array(z.string()),
    action: z.enum(["merge", "unchanged", "blocked"]),
    reason: z.string().min(1).optional(),
  })
  .strict();
export type OnboardMcpEntryPlan = z.infer<typeof mcpEntryPlanSchema>;

const compositeIdentitySchema = z
  .object({
    sourceId: z.string().min(1),
    sourceRevision: z.string().regex(/^[0-9a-f]{40}$/),
    transformVersion: z.string().min(1),
    kitRevision: z.string().min(1),
    projectionSha256: sha256Schema,
    pluginVersion: z.string().min(1),
    stableSet: z.string().min(1),
    canonicalRuntimeSha256: sha256Schema.nullable(),
  })
  .strict();
export type CompositeOnboardIdentity = z.infer<typeof compositeIdentitySchema>;

export const compositeOnboardPlanSchema = z
  .object({
    schemaVersion: z.literal(2),
    operationId: z.string().min(1),
    createdAt: z.string().datetime(),
    expiresAt: z.string().datetime(),
    digest: sha256Schema,
    identity: compositeIdentitySchema,
    context: z
      .object({
        scope: z.enum(["all", "projects"]),
        projectRoot: z.string().min(1),
        agentDirectory: z.string().min(1),
        onboardProfileId: z.string().min(1),
        route: z.string().min(1),
      })
      .strict(),
    agents: z.unknown(),
    skills: z
      .object({
        action: z.enum(["replace-from-embedded-stable", "out-of-scope"]),
        targetDir: z.string().min(1),
        stableSet: z.string().min(1),
        source: z.literal("embedded-stable"),
        network: z.literal(false),
      })
      .strict(),
    certifiedSkills: z
      .object({
        names: z.array(z.string().min(1)),
        packagedCount: z.number().int().nonnegative(),
        packagedDigest: sha256Schema,
        invalidSkills: z.array(z.string().min(1)),
      })
      .strict(),
    cliTools: z.array(cliToolPlanSchema),
    mcpConfigPath: z.string().min(1),
    mcpEntries: z.array(mcpEntryPlanSchema),
    approvalClasses: z.array(approvalClassSchema),
    readSet: sha256Schema,
  })
  .strict();
export type CompositeOnboardPlan = z.infer<typeof compositeOnboardPlanSchema>;

export interface CompositeOnboardRequest {
  readonly mcpSelections?:
    | readonly (BuiltinMcpServerId | CustomMcpEntry)[]
    | undefined;
}

/* ------------------------------------------------------------------------- */
/* Results                                                                    */
/* ------------------------------------------------------------------------- */

export type CompositeParticipantStatus =
  | "applied"
  | "skipped-not-approved"
  | "not-required"
  | "blocked"
  | "failed";

export interface CompositeParticipantResult {
  readonly status: CompositeParticipantStatus;
  readonly detail: string;
}

export interface CompositeApplyResult {
  readonly kind: "cancelled" | "stale" | "blocked" | "applied" | "partial";
  readonly message: string;
  readonly reloadRequired: boolean;
  readonly operationId: string;
  readonly planDigest: string;
  readonly participants: Readonly<Record<string, CompositeParticipantResult>>;
  readonly residuals: readonly string[];
  readonly operationRecordPath?: string | undefined;
  readonly retainedEvidenceId?: string | undefined;
  readonly hasRedactedResiduals?: boolean | undefined;
}

/* ------------------------------------------------------------------------- */
/* Persistence                                                                */
/* ------------------------------------------------------------------------- */

const compositeOperationRecordSchema = z
  .object({
    schemaVersion: z.literal(1),
    operationId: z.string().min(1),
    planDigest: sha256Schema,
    completedAt: z.string().datetime(),
    scope: z.enum(["all", "projects"]),
    projectRoot: z.string().min(1),
    participants: z.record(
      z.string(),
      z.object({ status: z.string().min(1), detail: z.string() }).strict(),
    ),
    residuals: z.array(z.string().min(1)),
  })
  .strict();
type CompositeOperationRecord = z.infer<typeof compositeOperationRecordSchema>;

/* ------------------------------------------------------------------------- */
/* Process safety                                                             */
/* ------------------------------------------------------------------------- */

export type OnboardProcess = CanonicalOnboardProcess;

export function sanitizeProcessOutput(text: string, limit = 4000): string {
  return text
    .replace(/[^\n\r\t -~]/g, "")
    .replace(
      /((?:api[_-]?key|token|secret|password|passwd|credential)\s*[:=]\s*)\S+/gi,
      "$1[redacted]",
    )
    .slice(0, limit);
}

/* ------------------------------------------------------------------------- */
/* Service                                                                    */
/* ------------------------------------------------------------------------- */

export interface CompositeOnboardInputs {
  readonly agents: OnboardService;
  readonly scope: "all" | "projects";
  readonly projectRoot: string;
  readonly agentDirectory: string;
  readonly globalSkillsDirectory: string;
  readonly kitBundledSkillsRoot: string;
  readonly mcpConfigPath: string;
  readonly identity: CompositeOnboardIdentity;
  readonly onboardProfileId: string;
  readonly route: string;
  readonly runtime: CanonicalOnboardRuntime | undefined;
  readonly process: OnboardProcess;
  readonly files: FileAdapter;
  readonly now: () => string;
  readonly operationId?: (() => string) | undefined;
}

export interface CompositeOnboardService {
  plan(request: CompositeOnboardRequest): Promise<CompositeOnboardPlan>;
  apply(
    plan: CompositeOnboardPlan,
    approvals: OnboardApprovalSet,
  ): Promise<CompositeApplyResult>;
  inspectRecovery(): Promise<OnboardRecovery>;
  recover(): Promise<ApplyResult>;
}

export function createCompositeOnboardService(
  inputs: CompositeOnboardInputs,
): CompositeOnboardService {
  const projectRoot = resolve(inputs.projectRoot);
  const agentDirectory = resolve(inputs.agentDirectory);
  const globalSkillsDirectory = resolve(inputs.globalSkillsDirectory);
  const mcpConfigPath = resolve(inputs.mcpConfigPath);
  const compositeRoot = resolve(agentDirectory, "kpi/composite");

  const operationPath = (planDigest: string) =>
    resolve(compositeRoot, `${planDigest}.json`);

  async function probeOmpCli(): Promise<OnboardCliToolPlan> {
    if (inputs.runtime === undefined)
      return {
        name: "omp",
        state: "unknown",
        version: null,
        action: "verify",
      };
    try {
      const result = await inputs.runtime.run({
        kind: "check-omp-cli",
        cwd: projectRoot,
      });
      if ("mode" in result && result.mode === "check-agent-cli")
        return {
          name: "omp",
          state: result.installed ? "verified" : "missing",
          version: result.version,
          action: "verify",
        };
      return {
        name: "omp",
        state: "unknown",
        version: null,
        action: "verify",
      };
    } catch {
      return {
        name: "omp",
        state: "unknown",
        version: null,
        action: "verify",
      };
    }
  }

  function resolveMcpSelections(
    request: CompositeOnboardRequest,
  ): readonly CustomMcpEntry[] {
    const selections = request.mcpSelections ?? [];
    return selections.map((selection) => {
      if (typeof selection !== "string")
        return customMcpEntrySchema.parse(selection);
      const builtin = builtinMcpServers[selection as BuiltinMcpServerId];
      if (builtin === undefined)
        throw new Error(`Unsupported OMP MCP server selection: ${selection}`);
      return {
        id: selection,
        command: builtin.command,
        args: [...builtin.args],
      };
    });
  }

  async function buildPlan(
    request: CompositeOnboardRequest,
    operationId: string,
  ): Promise<CompositeOnboardPlan> {
    const agentsPlan = await inputs.agents.plan();

    const scopeAll = inputs.scope === "all";
    const ompTool = await probeOmpCli();
    const cliTools: OnboardCliToolPlan[] = [ompTool];

    const selectedMcp = scopeAll ? resolveMcpSelections(request) : [];
    const mcpText = await inputs.files.readText(mcpConfigPath);
    let mcpBase: Record<string, unknown> | undefined;
    let mcpMalformed = false;
    if (mcpText !== undefined) {
      try {
        const parsed: unknown = JSON.parse(mcpText);
        const candidate = parsed as Record<string, unknown>;
        if (
          typeof parsed === "object" &&
          parsed !== null &&
          !Array.isArray(parsed) &&
          (candidate.mcpServers === undefined ||
            (typeof candidate.mcpServers === "object" &&
              candidate.mcpServers !== null &&
              !Array.isArray(candidate.mcpServers)))
        )
          mcpBase = candidate;
        else mcpMalformed = true;
      } catch {
        mcpMalformed = true;
      }
    }
    const existingServers =
      mcpBase?.mcpServers === undefined
        ? {}
        : (mcpBase.mcpServers as Record<string, unknown>);
    const mcpEntries: OnboardMcpEntryPlan[] = selectedMcp.map((entry) => {
      if (mcpMalformed)
        return {
          ...entry,
          action: "blocked" as const,
          reason:
            "Existing user-level MCP configuration is malformed; repair it before merging.",
        };
      const existing = existingServers[entry.id];
      const desired = { command: entry.command, args: entry.args };
      if (
        existing !== undefined &&
        JSON.stringify(existing) === JSON.stringify(desired)
      )
        return { ...entry, action: "unchanged" as const };
      return { ...entry, action: "merge" as const };
    });

    const skills = {
      action: scopeAll
        ? ("replace-from-embedded-stable" as const)
        : ("out-of-scope" as const),
      targetDir: globalSkillsDirectory,
      stableSet: inputs.identity.stableSet,
      source: "embedded-stable" as const,
      network: false as const,
    };
    const packaged = await inventoryPackagedSkills();
    const certifiedSkills = {
      names: [...packaged.names],
      packagedCount: packaged.packagedCount,
      packagedDigest: packaged.packagedDigest,
      invalidSkills: [...packaged.invalidSkills],
    };

    const approvalClasses: OnboardApprovalClass[] = ["managed-files"];
    if (mcpEntries.some((entry) => entry.action === "merge"))
      approvalClasses.push("mcp-config");
    const context = {
      scope: inputs.scope,
      projectRoot,
      agentDirectory,
      onboardProfileId: inputs.onboardProfileId,
      route: inputs.route,
    };
    const readSet = sha256(
      JSON.stringify([
        agentsPlan.digest,
        cliTools.map((tool) => [tool.name, tool.state, tool.version]),
        sha256(mcpText ?? ""),
        context,
        certifiedSkills,
      ]),
    );

    const createdAt = inputs.now();
    const expiresAt = new Date(
      new Date(createdAt).getTime() + 15 * 60_000,
    ).toISOString();
    const identity = inputs.identity;
    const digest = sha256(
      JSON.stringify({
        identity,
        context,
        agentsDigest: agentsPlan.digest,
        skills,
        certifiedSkills,
        cliTools,
        mcpConfigPath,
        mcpEntries,
        approvalClasses,
        readSet,
      }),
    );

    return {
      schemaVersion: 2,
      operationId,
      createdAt,
      expiresAt,
      digest,
      identity,
      context,
      agents: agentsPlan,
      skills,
      certifiedSkills,
      cliTools,
      mcpConfigPath,
      mcpEntries,
      approvalClasses,
      readSet,
    };
  }

  function planRequestFrom(
    plan: CompositeOnboardPlan,
  ): CompositeOnboardRequest {
    return {
      mcpSelections: plan.mcpEntries.map((entry) => ({
        id: entry.id,
        command: entry.command,
        args: entry.args,
      })),
    };
  }

  async function mergeMcpConfig(
    entries: readonly OnboardMcpEntryPlan[],
  ): Promise<CompositeParticipantResult> {
    const selected = entries.filter((entry) => entry.action === "merge");
    if (selected.length === 0)
      return {
        status: "not-required",
        detail: "No MCP entry required a merge.",
      };
    const prior = await inputs.files.readText(mcpConfigPath);
    let base: Record<string, unknown> = {};
    if (prior !== undefined) {
      try {
        const parsed: unknown = JSON.parse(prior);
        if (
          typeof parsed !== "object" ||
          parsed === null ||
          Array.isArray(parsed)
        )
          return {
            status: "blocked",
            detail:
              "Existing user-level MCP configuration is malformed; no entries were changed.",
          };
        base = parsed as Record<string, unknown>;
      } catch {
        return {
          status: "blocked",
          detail:
            "Existing user-level MCP configuration is malformed; no entries were changed.",
        };
      }
    }
    const existingServers =
      typeof base.mcpServers === "object" &&
      base.mcpServers !== null &&
      !Array.isArray(base.mcpServers)
        ? (base.mcpServers as Record<string, unknown>)
        : {};
    const nextServers: Record<string, unknown> = { ...existingServers };
    for (const entry of selected)
      nextServers[entry.id] = { command: entry.command, args: entry.args };
    const next = JSON.stringify({ ...base, mcpServers: nextServers }, null, 2);
    try {
      await inputs.files.writeAtomic(mcpConfigPath, next);
      const verify = await inputs.files.readText(mcpConfigPath);
      const parsed: unknown = JSON.parse(verify as string);
      const servers = (parsed as Record<string, unknown>).mcpServers as
        | Record<string, unknown>
        | undefined;
      const verified = selected.every(
        (entry) =>
          JSON.stringify(servers?.[entry.id]) ===
          JSON.stringify({ command: entry.command, args: entry.args }),
      );
      if (!verified) throw new Error("MCP merge verification failed");
      return {
        status: "applied",
        detail: `Merged ${selected.length} user-level MCP entr${
          selected.length === 1 ? "y" : "ies"
        }; Reload or a new Session is required before callability.`,
      };
    } catch {
      try {
        if (prior === undefined) await inputs.files.remove(mcpConfigPath);
        else await inputs.files.writeAtomic(mcpConfigPath, prior);
      } catch {
        return {
          status: "failed",
          detail: `MCP merge failed and rollback could not restore ${mcpConfigPath}; repair it manually.`,
        };
      }
      return {
        status: "failed",
        detail:
          "MCP merge failed verification; the previous user-level configuration was restored.",
      };
    }
  }

  async function persistOperationRecord(
    record: CompositeOperationRecord,
  ): Promise<void> {
    await inputs.files.makeDirectory(compositeRoot);
    await inputs.files.writeAtomic(
      operationPath(record.planDigest),
      JSON.stringify(record),
    );
  }

  return {
    plan: (request) =>
      buildPlan(request, inputs.operationId?.() ?? randomUUID()),

    async apply(plan, approvals) {
      const parsedApprovals = onboardApprovalSetSchema.safeParse(approvals);
      const parsedPlan = compositeOnboardPlanSchema.safeParse(plan);
      if (!parsedPlan.success || !parsedApprovals.success)
        return {
          kind: "blocked",
          message:
            "Composite Onboard Plan or approvals are invalid; create a new plan before applying.",
          reloadRequired: false,
          operationId: String(
            (plan as { operationId?: unknown } | undefined)?.operationId ?? "",
          ),
          planDigest: String(
            (plan as { digest?: unknown } | undefined)?.digest ?? "",
          ),
          participants: {},
          residuals: [],
        };
      const acceptedPlan = parsedPlan.data;
      const acceptedApprovals = parsedApprovals.data;
      const base = {
        operationId: acceptedPlan.operationId,
        planDigest: acceptedPlan.digest,
      };
      if (Date.parse(acceptedPlan.expiresAt) <= Date.parse(inputs.now()))
        return {
          ...base,
          kind: "stale",
          message: "Plan expired; create a new plan before applying.",
          reloadRequired: false,
          participants: {},
          residuals: [],
        };
      if (Object.values(acceptedApprovals).every((approved) => !approved))
        return {
          ...base,
          kind: "cancelled",
          message:
            "Composite Onboard Apply was cancelled; no files, tools, or MCP configuration changed.",
          reloadRequired: false,
          participants: {},
          residuals: [],
        };

      let fresh: CompositeOnboardPlan;
      try {
        fresh = await buildPlan(
          planRequestFrom(acceptedPlan),
          acceptedPlan.operationId,
        );
      } catch {
        return {
          ...base,
          kind: "blocked",
          message:
            "Current Onboard inputs are unsafe or invalid; create a new plan before applying.",
          reloadRequired: false,
          participants: {},
          residuals: [],
        };
      }
      if (
        fresh.digest !== acceptedPlan.digest ||
        fresh.readSet !== acceptedPlan.readSet ||
        JSON.stringify(fresh.certifiedSkills) !==
          JSON.stringify(acceptedPlan.certifiedSkills)
      )
        return {
          ...base,
          kind: "stale",
          message:
            "Plan read-set changed before Apply; no participant ran. Create a new plan.",
          reloadRequired: false,
          participants: {},
          residuals: [],
        };

      // Pre-write fail-closed gate: for global Apply when managed-files is
      // approved, verify BOTH canonical Python runtime availability AND a
      // single isolated dependency preflight returning a valid single-use
      // token bound to this exact runtime instance and projectRoot BEFORE any
      // write to AGENTS, global Skill leftovers, MCP config, or composite
      // operation records.
      let verifiedPreflightToken: VerifiedPreflightToken | undefined;
      let tempWorkspaceOptions: TempWorkspacePathOptions = { cwd: projectRoot };
      if (
        acceptedPlan.skills.action === "replace-from-embedded-stable" &&
        acceptedApprovals["managed-files"]
      ) {
        if (inputs.runtime === undefined) {
          return {
            ...base,
            kind: "blocked",
            message:
              "Composite Onboard blocked before write (RUNTIME_UNAVAILABLE); the verified canonical Python Onboard runtime is unavailable. No AGENTS target, global Skill, MCP configuration, or operation record was modified.",
            reloadRequired: false,
            participants: {
              skills: {
                status: "blocked",
                detail:
                  "The verified canonical Python Onboard runtime is unavailable before write (RUNTIME_UNAVAILABLE); no AGENTS target, global Skill, MCP configuration, or operation record was modified.",
              },
            },
            residuals: [],
          };
        }
        if (typeof inputs.runtime.preflightDependencies !== "function") {
          return {
            ...base,
            kind: "blocked",
            message:
              "Composite Onboard blocked before write (PREFLIGHT_UNAVAILABLE); the canonical Python Onboard runtime does not implement isolated dependency preflight. No AGENTS target, global Skill, MCP configuration, or operation record was modified.",
            reloadRequired: false,
            participants: {
              skills: {
                status: "blocked",
                detail:
                  "Canonical Skills installation blocked before write (PREFLIGHT_UNAVAILABLE); runtime adapter is missing required preflightDependencies().",
              },
            },
            residuals: [],
          };
        }
        let preflightOk = false;
        let missingPackages: readonly string[] = [];
        let candidateToken: VerifiedPreflightToken | undefined;
        let probedPythonTempDir: string | undefined;
        try {
          const preflight =
            await inputs.runtime.preflightDependencies(projectRoot);
          preflightOk = preflight.ok === true;
          missingPackages = Array.isArray(preflight.missingPackages)
            ? preflight.missingPackages
            : [];
          if (preflightOk) {
            candidateToken = preflight.preflightToken;
            probedPythonTempDir = preflight.pythonTempDir;
          }
        } catch {
          preflightOk = false;
          missingPackages = [];
        }
        if (!preflightOk) {
          const missingDetail =
            missingPackages.length > 0
              ? ` (${missingPackages.join(", ")})`
              : "";
          return {
            ...base,
            kind: "blocked",
            message: `Composite Onboard blocked before write (MISSING_DEPENDENCIES${missingDetail}); no AGENTS target, global Skill, MCP configuration, or operation record was modified.`,
            reloadRequired: false,
            participants: {
              skills: {
                status: "blocked",
                detail: `Canonical Skills installation blocked before write (MISSING_DEPENDENCIES${missingDetail}); install required Python dependencies manually and rerun Onboard.`,
              },
            },
            residuals: [],
          };
        }
        if (
          !isVerifiedPreflightTokenForRuntime(
            inputs.runtime,
            candidateToken,
            projectRoot,
          )
        ) {
          return {
            ...base,
            kind: "blocked",
            message:
              "Composite Onboard blocked before write (PREFLIGHT_TOKEN_INVALID); dependency preflight did not return a valid single-use token bound to this runtime instance and workspace cwd. No AGENTS target, global Skill, MCP configuration, or operation record was modified.",
            reloadRequired: false,
            participants: {
              skills: {
                status: "blocked",
                detail:
                  "Canonical Skills installation blocked before write (PREFLIGHT_TOKEN_INVALID); preflight token was missing, forged, or bound to a different runtime or cwd.",
              },
            },
            residuals: [],
          };
        }
        verifiedPreflightToken = candidateToken;
        tempWorkspaceOptions = {
          cwd: projectRoot,
          ...(probedPythonTempDir === undefined
            ? {}
            : { pythonTempDir: probedPythonTempDir }),
        };
      }

      const participants: Record<string, CompositeParticipantResult> = {};
      const residuals: string[] = [];
      let reloadRequired = false;
      let haltDownstreamWrites = false;
      let retainedEvidenceId: string | undefined;
      let hasRedactedResiduals = false;

      // Participant 1: AGENTS Managed Blocks (TypeScript-owned).
      if (acceptedApprovals["managed-files"]) {
        const agentsResult = await inputs.agents.apply(
          acceptedPlan.agents as OnboardPlan,
          true,
        );
        participants.agents = {
          status:
            agentsResult.kind === "applied"
              ? "applied"
              : agentsResult.kind === "cancelled"
                ? "not-required"
                : agentsResult.kind === "blocked"
                  ? "blocked"
                  : "failed",
          detail: agentsResult.message,
        };
        reloadRequired ||= agentsResult.reloadRequired;
        residuals.push(...agentsResult.residuals);
      } else
        participants.agents = {
          status: "skipped-not-approved",
          detail: "AGENTS Managed Blocks were not approved; no target changed.",
        };

      if (acceptedPlan.skills.action === "out-of-scope")
        participants.certifiedCleanup = {
          status: "not-required",
          detail:
            "Project-only Onboard never inspects global certified leftovers.",
        };
      else if (!acceptedApprovals["managed-files"])
        participants.certifiedCleanup = {
          status: "skipped-not-approved",
          detail: "Certified leftover cleanup was not approved.",
        };
      else {
        const planned = acceptedPlan.certifiedSkills;
        if (planned.packagedCount === 0 || planned.invalidSkills.length > 0)
          participants.certifiedCleanup = {
            status: "blocked",
            detail:
              "Certified leftover cleanup requires a valid packaged portable set before any global leftover is moved.",
          };
        else {
          const cleanup = await applyCertifiedLeftoverCleanup({
            globalSkillsDirectory,
            kitBundledSkillsRoot: inputs.kitBundledSkillsRoot,
            backupRoot: resolve(
              agentDirectory,
              "kpi/certified-cleanup",
              acceptedPlan.digest,
            ),
            packagedNames: planned.names,
            files: inputs.files,
          });
          participants.certifiedCleanup = {
            status: cleanup.status,
            detail: cleanup.detail,
          };
          if (cleanup.rollbackPath !== null)
            residuals.push(cleanup.rollbackPath);
        }
      }

      // Participant 2: retained Skills via the canonical runtime command.
      if (acceptedPlan.skills.action === "out-of-scope")
        participants.skills = {
          status: "not-required",
          detail:
            "Project-only Onboard never inspects or modifies global Skills.",
        };
      else if (!acceptedApprovals["managed-files"])
        participants.skills = {
          status: "skipped-not-approved",
          detail: "Skills installation was not approved; no Skill changed.",
        };
      else if (inputs.runtime === undefined)
        participants.skills = {
          status: "blocked",
          detail:
            "The verified canonical Onboard runtime is unavailable; no Skill changed.",
        };
      else {
        try {
          const result = await inputs.runtime.run(
            {
              kind: "install-stable-external-skills",
              cwd: projectRoot,
              globalSkillsDirectory,
            },
            verifiedPreflightToken === undefined
              ? undefined
              : { preflightToken: verifiedPreflightToken },
          );
          if ("mode" in result && result.mode === "install-external-skills") {
            const failed = result.results.filter(
              (entry) => "status" in entry && entry.status === "failed",
            );
            const committedEntries = result.results.filter(
              (entry) =>
                "phase" in entry &&
                entry.phase === "commit" &&
                (entry.status === "installed" || entry.status === "replaced"),
            );
            const tx = result.transaction;
            const {
              residuals: retainedResiduals,
              hasRedacted,
              retainedEvidenceId: txRetainedEvidenceId,
            } = collectSanitizedTransactionResiduals(
              tx,
              globalSkillsDirectory,
              tempWorkspaceOptions,
            );
            if (hasRedacted) hasRedactedResiduals = true;
            if (txRetainedEvidenceId !== undefined)
              retainedEvidenceId = txRetainedEvidenceId;
            const privateRecoveryNote =
              txRetainedEvidenceId !== undefined
                ? ` Private recovery evidence: retained_evidence_id=${txRetainedEvidenceId} (inspect local private recovery store).`
                : hasRedacted
                  ? " Private recovery path(s) withheld; inspect local private recovery store."
                  : "";
            const retainedSummary = `${
              retainedResiduals.length > 0
                ? ` Retained path(s): ${retainedResiduals.join(", ")}.`
                : ""
            }${privateRecoveryNote}`;
            if (tx.status === "committed" && failed.length === 0) {
              participants.skills = {
                status: "applied",
                detail: `Replaced ${result.results.length} selected external Skill target(s) from the embedded stable set ${inputs.identity.stableSet}; rollback path: ${tx.rollbackPath === null ? "none" : sanitizeExternalRetainedPath(tx.rollbackPath, globalSkillsDirectory, tempWorkspaceOptions)}.`,
              };
              reloadRequired = true;
            } else if (tx.status === "committed-cleanup-incomplete") {
              participants.skills = {
                status: "failed",
                detail: `Skills transaction ended as committed-cleanup-incomplete: ${committedEntries.length} selected external Skill target(s) were committed from ${inputs.identity.stableSet}, but temporary cleanup did not finish; inspect and remove retained paths manually.${retainedSummary}`,
              };
              reloadRequired = true;
              residuals.push(...retainedResiduals);
            } else if (tx.status === "rollback-failed") {
              participants.skills = {
                status: "failed",
                detail: `Skills transaction ended as rollback-failed: commit failed and automatic rollback encountered ${tx.rollbackErrors.length} error(s); targets may be partially modified and require manual recovery.${retainedSummary}`,
              };
              reloadRequired = true;
              residuals.push(...retainedResiduals);
            } else if (tx.status === "outcome-unknown") {
              participants.skills = {
                status: "failed",
                detail: `Skills transaction ended as outcome-unknown: commit/rollback state could not be confirmed; inspect Skill targets and retained artifacts before retrying.${retainedSummary}`,
              };
              reloadRequired = true;
              residuals.push(...retainedResiduals);
            } else if (
              tx.status === "rolled-back" ||
              tx.status === "rolled-back-cleanup-incomplete"
            ) {
              participants.skills = {
                status: "failed",
                detail: `Skills transaction ended as ${tx.status}; prior targets were restored where possible.${retainedSummary}`,
              };
              residuals.push(...retainedResiduals);
            } else {
              participants.skills = {
                status: "failed",
                detail: `Skills transaction ended as ${tx.status}; no target is reported installed.${retainedSummary}`,
              };
              residuals.push(...retainedResiduals);
            }
          } else
            participants.skills = {
              status: "failed",
              detail: "Canonical runtime returned an unexpected result.",
            };
        } catch (error) {
          haltDownstreamWrites = true;
          if (
            error instanceof CanonicalOnboardRuntimeError &&
            error.code === "MISSING_DEPENDENCIES"
          ) {
            const missingDetail =
              error.missingPackages.length > 0
                ? ` (${error.missingPackages.join(", ")})`
                : "";
            participants.skills = {
              status: "blocked",
              detail: `Canonical Skills installation blocked before write (MISSING_DEPENDENCIES${missingDetail}); install required Python dependencies manually and rerun Onboard.`,
            };
          } else {
            participants.skills = {
              status: "failed",
              detail:
                error instanceof CanonicalOnboardRuntimeError
                  ? `Canonical Skills installation failed (${error.code}); no target is reported installed.`
                  : "Canonical Skills installation failed; no target is reported installed.",
            };
          }
        }
      }

      // Participant 3: OMP CLI read-only verification.
      for (const tool of acceptedPlan.cliTools) {
        participants[`cli:${tool.name}`] = {
          status: "not-required",
          detail:
            "The active OMP host was verified only; it is never reinstalled by Onboard.",
        };
      }

      // Participant 4: selected user-level MCP merge.
      if (acceptedPlan.mcpEntries.length === 0)
        participants.mcp = {
          status: "not-required",
          detail: "No MCP server was selected.",
        };
      else if (!acceptedApprovals["mcp-config"])
        participants.mcp = {
          status: "skipped-not-approved",
          detail: "MCP configuration was not approved; no entry changed.",
        };
      else if (haltDownstreamWrites)
        participants.mcp = {
          status: "blocked",
          detail:
            "MCP configuration merge was halted because canonical Skills runtime/preflight failed; no MCP entry changed.",
        };
      else {
        const mcpResult = await mergeMcpConfig(acceptedPlan.mcpEntries);
        participants.mcp = mcpResult;
        reloadRequired ||= mcpResult.status === "applied";
      }

      const statuses = Object.values(participants).map(
        (participant) => participant.status,
      );
      const failed = statuses.some(
        (status) => status === "failed" || status === "blocked",
      );
      const skipped = statuses.some(
        (status) => status === "skipped-not-approved",
      );
      const kind = failed || skipped ? "partial" : "applied";
      const messageParts = Object.entries(participants).map(
        ([name, participant]) => `${name}: ${participant.status}`,
      );
      const message = `Composite Onboard ${kind} (${messageParts.join(", ")}).${
        reloadRequired
          ? " Reload OMP or start a new Session before callability is reported."
          : ""
      }`;

      let operationRecordPath: string | undefined;
      if (!haltDownstreamWrites) {
        try {
          await persistOperationRecord(
            compositeOperationRecordSchema.parse({
              schemaVersion: 1,
              operationId: acceptedPlan.operationId,
              planDigest: acceptedPlan.digest,
              completedAt: inputs.now(),
              scope: acceptedPlan.context.scope,
              projectRoot,
              participants: Object.fromEntries(
                Object.entries(participants).map(([name, participant]) => [
                  name,
                  { status: participant.status, detail: participant.detail },
                ]),
              ),
              residuals: [...residuals],
            }),
          );
          operationRecordPath = operationPath(acceptedPlan.digest);
        } catch {
          residuals.push(compositeRoot);
        }
      }

      return {
        ...base,
        kind,
        message,
        reloadRequired,
        participants,
        residuals,
        ...(operationRecordPath === undefined ? {} : { operationRecordPath }),
        ...(retainedEvidenceId === undefined ? {} : { retainedEvidenceId }),
        ...(hasRedactedResiduals ? { hasRedactedResiduals: true } : {}),
      };
    },

    inspectRecovery: () => inputs.agents.inspectRecovery(),
    recover: () => inputs.agents.recover(),
  };
}
