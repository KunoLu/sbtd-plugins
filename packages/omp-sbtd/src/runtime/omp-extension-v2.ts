// Slice 4 (08-20-omp-plugin-compatibility-decoupling): the single versioned
// omp-extension-v2 Host capability/event inventory, the capability probe, and
// the adapter-edge payload validator. `src/runtime/index.ts` remains the
// public Host seam and re-exports this surface; Slice 5's real Host Event
// integration suite must reuse the same inventory instead of declaring a
// parallel one.
//
// Trace: packages/omp-sbtd/features/sbtd-control-bootstrap.feature
//   Rule: Host Contract 决定 /sbtd 注册的完整性与降级边界
//   Rule: 宿主事件不被伪造解释且跨边界不复用
//
// The event schemas mirror the pinned @oh-my-pi/pi-coding-agent 19.1.0 public
// event types (extensibility/shared-events.ts, extensibility/extensions/
// types.ts), including before_agent_start reason (prompt/revive), optional
// parentToolCallId on tool_call/tool_result, optional credential metadata keys
// on credential_disabled, required session_branch reason (branch/fork/btw) and
// session_switch reason (new/resume/fork). Handoff compacts the same session;
// it is not a switch reason. Every schema is `.strict()` with a required `type` literal
// matching the event name: an unknown event name, a missing/wrong
// discriminator, a missing required field, or an unknown key is malformed and
// never reaches a handler. Fields that are optional in the OMP public types
// stay optional; no extra required fields are invented. Zod is the runtime
// source of truth; reason codes are stable and carry no profile, token,
// transcript, or payload content.
import type {
  BeforeAgentStartEvent,
  CredentialDisabledEvent,
  SessionBranchEvent,
  SessionCompactEvent,
  SessionCompactingEvent,
  SessionStartEvent,
  SessionStopEvent,
  SessionSwitchEvent,
  SessionTreeEvent,
  ToolApprovalResolvedEvent,
  ToolCallEvent,
  ToolResultEvent,
  TurnEndEvent,
  TurnStartEvent,
} from "@oh-my-pi/pi-coding-agent";
import { z } from "zod";

/**
 * The versioned omp-extension-v2 Host inventory. Required capabilities and
 * events are fail-closed; optional capability loss degrades only the named
 * feature. `requiredEvents` is the single source of truth for the required
 * event inventory consumed by the registration tests in `test/runtime.test.ts`.
 */
export const ompExtensionV2Inventory = {
  version: "omp-extension-v2",
  requiredCapabilities: ["registerCommand", "on", "zod"],
  optionalCapabilities: ["registerTool"],
  requiredEvents: [
    "session_start",
    "session_switch",
    "session_branch",
    "session_tree",
    "before_agent_start",
    "session.compacting",
    "session_compact",
    "tool_call",
    "tool_approval_resolved",
    "tool_result",
    "turn_start",
    "turn_end",
    "session_stop",
  ],
  optionalEvents: ["credential_disabled"],
} as const;

export type OmpExtensionV2RequiredCapability =
  (typeof ompExtensionV2Inventory.requiredCapabilities)[number];
export type OmpExtensionV2OptionalCapability =
  (typeof ompExtensionV2Inventory.optionalCapabilities)[number];
export type OmpExtensionV2RequiredEvent =
  (typeof ompExtensionV2Inventory.requiredEvents)[number];
export type OmpExtensionV2OptionalEvent =
  (typeof ompExtensionV2Inventory.optionalEvents)[number];

export type OmpExtensionV2ProbeStatus =
  | "passed"
  | "failed"
  | "passed-with-diagnostics";

export interface OmpExtensionV2CapabilityAssessment {
  readonly status: OmpExtensionV2ProbeStatus;
  readonly missingRequired: readonly string[];
  readonly missingOptional: readonly string[];
  readonly disabledFeatures: readonly string[];
  readonly reasonCodes: readonly string[];
}

/**
 * Features degraded by each optional capability loss. The workflow tool is
 * the only currently declared optional-capability-dependent feature.
 */
const optionalCapabilityFeatures: Readonly<
  Record<OmpExtensionV2OptionalCapability, readonly string[]>
> = {
  registerTool: ["sbtd_workflow tool registration"],
};

function hostRecord(host: unknown): Readonly<Record<string, unknown>> {
  if (typeof host !== "object" && typeof host !== "function") return {};
  if (host === null) return {};
  return host as Record<string, unknown>;
}

function hasCapability(
  host: Readonly<Record<string, unknown>>,
  capability:
    | OmpExtensionV2RequiredCapability
    | OmpExtensionV2OptionalCapability,
): boolean {
  const value = host[capability];
  // `zod` is the injected schema-builder namespace; capabilities that carry
  // host behavior (`registerCommand`, `on`, `registerTool`) must be callable.
  if (capability === "zod")
    return (
      (typeof value === "object" && value !== null) ||
      typeof value === "function"
    );
  return typeof value === "function";
}

/**
 * Assess a Host surface against the omp-extension-v2 inventory. Event
 * availability is contract-bound to the `on` subscription capability: without
 * `on`, every required event is undeliverable and is reported missing; with
 * `on`, an omp-extension-v2 Host is contracted to emit the required events.
 */
export function probeOmpExtensionV2Capabilities(
  host: unknown,
): OmpExtensionV2CapabilityAssessment {
  const record = hostRecord(host);
  const missingRequired: string[] = [];
  const missingOptional: string[] = [];
  const disabledFeatures: string[] = [];
  const reasonCodes: string[] = [];
  for (const capability of ompExtensionV2Inventory.requiredCapabilities) {
    if (hasCapability(record, capability)) continue;
    missingRequired.push(capability);
    reasonCodes.push(`missing-required-capability:${capability}`);
  }
  if (typeof record.on !== "function") {
    for (const event of ompExtensionV2Inventory.requiredEvents) {
      missingRequired.push(event);
      reasonCodes.push(`missing-required-event:${event}`);
    }
  }
  for (const capability of ompExtensionV2Inventory.optionalCapabilities) {
    if (hasCapability(record, capability)) continue;
    missingOptional.push(capability);
    reasonCodes.push(`missing-optional-capability:${capability}`);
    disabledFeatures.push(...optionalCapabilityFeatures[capability]);
  }
  const status: OmpExtensionV2ProbeStatus =
    missingRequired.length > 0
      ? "failed"
      : missingOptional.length > 0
        ? "passed-with-diagnostics"
        : "passed";
  return {
    status,
    missingRequired,
    missingOptional,
    disabledFeatures,
    reasonCodes,
  };
}

/** Payload types for each omp-extension-v2 event the Plugin subscribes to. */
export interface OmpExtensionV2EventPayloadMap {
  readonly session_start: SessionStartEvent;
  readonly session_switch: SessionSwitchEvent;
  readonly session_branch: SessionBranchEvent;
  readonly session_tree: SessionTreeEvent;
  readonly before_agent_start: BeforeAgentStartEvent;
  readonly "session.compacting": SessionCompactingEvent;
  readonly session_compact: SessionCompactEvent;
  readonly tool_call: ToolCallEvent;
  readonly tool_approval_resolved: ToolApprovalResolvedEvent;
  readonly tool_result: ToolResultEvent;
  readonly turn_start: TurnStartEvent;
  readonly turn_end: TurnEndEvent;
  readonly session_stop: SessionStopEvent;
  readonly credential_disabled: CredentialDisabledEvent;
}

export type OmpExtensionV2EventName = keyof OmpExtensionV2EventPayloadMap;

const sessionSwitchReasons = ["new", "resume", "fork"] as const;

/**
 * Adapter-edge schemas for the pinned omp-extension-v2 event shapes. Complex
 * nested values the Plugin never inspects structurally (messages, tool input,
 * signals) are validated for presence, not deep content; deep validation of
 * Host-owned structures is the Slice 5 Host Event suite's job.
 */
const ompExtensionV2EventSchemas: Readonly<
  Record<OmpExtensionV2EventName, z.ZodType<unknown>>
> = {
  session_start: z.object({ type: z.literal("session_start") }).strict(),
  session_switch: z
    .object({
      type: z.literal("session_switch"),
      reason: z.enum(sessionSwitchReasons),
      previousSessionFile: z.string().optional(),
    })
    .strict(),
  session_branch: z
    .object({
      type: z.literal("session_branch"),
      reason: z.enum(["branch", "fork", "btw"]),
      previousSessionFile: z.string().optional(),
    })
    .strict(),
  session_tree: z
    .object({
      type: z.literal("session_tree"),
      newLeafId: z.string().nullable(),
      oldLeafId: z.string().nullable(),
      summaryEntry: z.unknown().optional(),
      fromExtension: z.boolean().optional(),
    })
    .strict(),
  before_agent_start: z
    .object({
      type: z.literal("before_agent_start"),
      reason: z.enum(["prompt", "revive"]),
      prompt: z.string(),
      images: z.array(z.unknown()).optional(),
      systemPrompt: z.array(z.string()),
    })
    .strict(),
  "session.compacting": z
    .object({
      type: z.literal("session.compacting"),
      sessionId: z.string(),
      messages: z.array(z.unknown()),
    })
    .strict(),
  session_compact: z
    .object({
      type: z.literal("session_compact"),
      fromExtension: z.boolean(),
      // Host-owned nested metadata is not interpreted by the runtime. The
      // evidence observer projects it; handoff method is required by its gate,
      // not by ordinary/extension compaction delivery.
      compactionEntry: z
        .object({
          type: z.literal("compaction"),
          id: z.string().min(1),
          parentId: z.string().nullable(),
          timestamp: z.string(),
          summary: z.string(),
          firstKeptEntryId: z.string(),
          tokensBefore: z.number(),
          method: z.string().optional(),
        })
        .passthrough(),
    })
    .strict(),
  tool_call: z
    .object({
      type: z.literal("tool_call"),
      toolCallId: z.string(),
      parentToolCallId: z.string().optional(),
      toolName: z.string(),
      input: z.record(z.string(), z.unknown()),
    })
    .strict(),
  tool_approval_resolved: z
    .object({
      type: z.literal("tool_approval_resolved"),
      sessionId: z.string(),
      approvalId: z.string().min(1).optional(),
      toolCallId: z.string(),
      toolName: z.string(),
      approved: z.boolean(),
      reason: z.string().optional(),
      by: z.string().min(1).optional(),
    })
    .strict(),
  tool_result: z
    .object({
      type: z.literal("tool_result"),
      toolCallId: z.string(),
      parentToolCallId: z.string().optional(),
      toolName: z.string(),
      input: z.record(z.string(), z.unknown()),
      content: z.array(z.unknown()),
      isError: z.boolean(),
      details: z.unknown(),
    })
    .strict(),
  turn_start: z
    .object({
      type: z.literal("turn_start"),
      turnIndex: z.number(),
      timestamp: z.number(),
    })
    .strict(),
  turn_end: z
    .object({
      type: z.literal("turn_end"),
      turnIndex: z.number(),
      message: z.unknown(),
      toolResults: z.array(z.unknown()),
    })
    .strict(),
  session_stop: z
    .object({
      type: z.literal("session_stop"),
      messages: z.array(z.unknown()),
      turn_id: z.number(),
      last_assistant_message: z.unknown().optional(),
      session_id: z.string(),
      session_file: z.string().optional(),
      stop_hook_active: z.boolean(),
      signal: z.unknown(),
    })
    .strict(),
  // Never schema-parse `disabledCause`: that field is sensitive Host text.
  // Projection is in `projectCredentialDisabled` and reads only type/provider.
  credential_disabled: z.never(),
};

/**
 * Keys the pinned 19.1.0 Host types declare as required but whose schema type
 * is `z.unknown()` — which accepts `undefined`, so the schema alone cannot
 * require the key's *presence* (tool_result.details may hold `undefined`,
 * but the key itself must exist on the payload). `validateOmpExtensionV2Event`
 * enforces own-property presence for exactly these keys.
 */
const requiredPresentKeys: Partial<
  Record<OmpExtensionV2EventName, readonly string[]>
> = {
  tool_result: ["details"],
  turn_end: ["message"],
  session_stop: ["signal"],
};

/**
 * Fail-closed rejection of a malformed or unknown Host event. Reason codes
 * are stable identifiers only; payload content is never echoed into the
 * message or the code.
 */
export class OmpExtensionV2EventRejection extends Error {
  readonly eventName: string;
  readonly reasonCode: string;
  constructor(eventName: string, reasonCode: string) {
    super(
      `${ompExtensionV2Inventory.version} rejected event "${eventName}": ${reasonCode}`,
    );
    this.name = "OmpExtensionV2EventRejection";
    this.eventName = eventName;
    this.reasonCode = reasonCode;
  }
}

function payloadReasonCode(error: z.ZodError): string {
  const issue = error.issues[0];
  if (issue === undefined) return "invalid-event-payload";
  return `invalid-event-payload:${issue.code}`;
}

function ownDataString(payload: object, key: string): string | undefined {
  if (!Object.hasOwn(payload, key)) return undefined;
  const desc = Object.getOwnPropertyDescriptor(payload, key);
  if (desc === undefined || !("value" in desc)) return undefined;
  return typeof desc.value === "string" ? desc.value : undefined;
}

function hasValidOptionalOwnString(payload: object, key: string): boolean {
  if (!Object.hasOwn(payload, key)) return true;
  const desc = Object.getOwnPropertyDescriptor(payload, key);
  if (desc === undefined || !("value" in desc)) return false;
  return desc.value === undefined || typeof desc.value === "string";
}

function hasValidOptionalOwnNumber(payload: object, key: string): boolean {
  if (!Object.hasOwn(payload, key)) return true;
  const desc = Object.getOwnPropertyDescriptor(payload, key);
  if (desc === undefined || !("value" in desc)) return false;
  return (
    desc.value === undefined ||
    (typeof desc.value === "number" && Number.isFinite(desc.value))
  );
}

function projectCredentialDisabled(payload: unknown): {
  readonly type: "credential_disabled";
  readonly provider: string;
} {
  try {
    if (
      typeof payload !== "object" ||
      payload === null ||
      Array.isArray(payload)
    )
      throw new OmpExtensionV2EventRejection(
        "credential_disabled",
        "invalid-event-payload:invalid_type",
      );
    const allowed = new Set([
      "type",
      "provider",
      "disabledCause",
      "credentialId",
      "email",
      "accountId",
      "orgId",
      "orgName",
    ]);
    for (const key of Reflect.ownKeys(payload)) {
      if (typeof key !== "string" || !allowed.has(key))
        throw new OmpExtensionV2EventRejection(
          "credential_disabled",
          "invalid-event-payload:unrecognized_keys",
        );
    }
    const type = ownDataString(payload, "type");
    if (type !== "credential_disabled")
      throw new OmpExtensionV2EventRejection(
        "credential_disabled",
        Object.hasOwn(payload, "type")
          ? "invalid-event-payload:invalid_value"
          : "invalid-event-payload:missing-key:type",
      );
    const provider = ownDataString(payload, "provider");
    if (provider === undefined || provider.length === 0)
      throw new OmpExtensionV2EventRejection(
        "credential_disabled",
        "invalid-event-payload:missing-key:provider",
      );
    if (!Object.hasOwn(payload, "disabledCause"))
      throw new OmpExtensionV2EventRejection(
        "credential_disabled",
        "invalid-event-payload:missing-key:disabledCause",
      );
    if (
      !hasValidOptionalOwnNumber(payload, "credentialId") ||
      !hasValidOptionalOwnString(payload, "email") ||
      !hasValidOptionalOwnString(payload, "accountId") ||
      !hasValidOptionalOwnString(payload, "orgId") ||
      !hasValidOptionalOwnString(payload, "orgName")
    )
      throw new OmpExtensionV2EventRejection(
        "credential_disabled",
        "invalid-event-payload:invalid_type",
      );
    return { type: "credential_disabled", provider };
  } catch (error) {
    if (error instanceof OmpExtensionV2EventRejection) throw error;
    throw new OmpExtensionV2EventRejection(
      "credential_disabled",
      "invalid-event-payload:parse-exception",
    );
  }
}

/**
 * Validate one Host event payload at the adapter edge. A malformed payload or
 * an unknown event name throws `OmpExtensionV2EventRejection`; the value never
 * reaches a handler and is never interpreted as an approval or a completion.
 */
export function validateOmpExtensionV2Event<K extends OmpExtensionV2EventName>(
  name: K,
  payload: unknown,
): OmpExtensionV2EventPayloadMap[K];
export function validateOmpExtensionV2Event(
  name: string,
  payload: unknown,
): unknown;
export function validateOmpExtensionV2Event(
  name: string,
  payload: unknown,
): unknown {
  if (name === "credential_disabled") return projectCredentialDisabled(payload);
  const schema = (
    ompExtensionV2EventSchemas as Readonly<Record<string, z.ZodType<unknown>>>
  )[name];
  if (schema === undefined)
    throw new OmpExtensionV2EventRejection(name, "unknown-event");
  for (const key of requiredPresentKeys[name as OmpExtensionV2EventName] ?? [])
    if (
      typeof payload !== "object" ||
      payload === null ||
      !Object.hasOwn(payload, key)
    )
      throw new OmpExtensionV2EventRejection(
        name,
        `invalid-event-payload:missing-key:${key}`,
      );
  let parsed: z.ZodSafeParseResult<unknown>;
  try {
    parsed = schema.safeParse(payload);
  } catch {
    throw new OmpExtensionV2EventRejection(
      name,
      "invalid-event-payload:parse-exception",
    );
  }
  if (!parsed.success)
    throw new OmpExtensionV2EventRejection(
      name,
      payloadReasonCode(parsed.error),
    );
  // The typed overload bridges the validated structural shape to the pinned
  // omp-extension-v2 Host type; zod cannot express nominal Host members
  // (AgentMessage, ImageContent, AbortSignal).
  return parsed.data;
}
