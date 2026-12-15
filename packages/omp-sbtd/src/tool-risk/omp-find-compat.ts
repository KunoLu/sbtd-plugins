import { realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { posix as posixPath, win32 as win32Path } from "node:path";
import { fileURLToPath } from "node:url";

export type OmpToolTier = "read" | "write" | "exec";

export interface OmpPathResolutionOptions {
  readonly platform?: NodeJS.Platform | undefined;
  readonly env?: NodeJS.ProcessEnv | undefined;
  readonly home?: string | undefined;
}

export type FindSearchScopeResolution =
  | {
      readonly ok: true;
      readonly display: string;
      readonly resolvedTarget: string;
    }
  | {
      readonly ok: false;
      readonly reason: string;
    };

export type OmpToolApprovalDecision =
  | OmpToolTier
  | {
      readonly tier: OmpToolTier;
      readonly policy?: "allow" | "deny" | "prompt";
      readonly reason?: string;
      readonly override?: boolean;
    };

export interface NativeFindApprovalDelegates {
  readonly source: "host-native" | "compat-fallback";
  readonly approval: (
    args: unknown,
    context?: unknown,
  ) => OmpToolApprovalDecision;
  readonly approvalCacheTargets: (
    args: unknown,
  ) => readonly string[] | undefined;
}

const UNICODE_SPACES = /[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g;
const APPROVAL_TREE_SEARCH_PREFIX = "tree\0";
const APPROVAL_ROOT_DELIMITERS = /[;,\s]+/;

// Exact built-in scheme set registered by OMP 19.1.0 InternalUrlRouter constructor.
const KNOWN_OMP_INTERNAL_SCHEMES: ReadonlySet<string> = new Set([
  "skill",
  "rule",
  "memory",
  "out",
  "agent",
  "history",
  "local",
  "proc",
  "cfg",
  "ssh",
  "security",
  "vault",
  "issue",
  "pr",
  "mr",
  "mcp",
  "omp",
  "help",
  "attachment",
  "conflict",
]);
// Schemes declaring `singleSlashAlias: true` in OMP 19.1.0.
const SINGLE_SLASH_ALIAS_SCHEMES: ReadonlySet<string> = new Set(["local"]);
// Built-in scheme readTier overrides in OMP 19.1.0 (default is "read").
const HIGH_READ_TIER_SCHEMES: Readonly<Record<string, OmpToolTier>> = {
  ssh: "exec",
};

const SINGLE_SLASH_ALIAS_RE = /^([a-z][a-z0-9+.-]*):\/(?!\/)/i;
const PREFIXED_URL_SEGMENT_RE = /[\\/]([a-z][a-z0-9+.-]*):\/\/(?=[^/]|$)/gi;
const URL_PREFIX_RE = /^(?![a-z]:[\\/])[a-z][a-z0-9+.-]*:/i;
const SCHEME_URL_RE = /^([a-z][a-z0-9+.-]*):\/\//i;
const WINDOWS_DRIVE_PATH_RE = /^([A-Za-z]):[\\/](.*)$/;
const WINDOWS_DRIVE_RELATIVE_RE = /^[A-Za-z]:(?![\\/])/;
const WINDOWS_DRIVE_EXTENDED_PREFIX = /^\\\\[?]\\([A-Za-z]:[\\/].*)$/;
const WINDOWS_UNC_EXTENDED_PREFIX = /^\\\\[?]\\UNC[\\/]([^\\/]+)[\\/](.+)$/i;
const WINDOWS_DRIVE_EXTENDED_FORWARD_PREFIX = /^\/\/[?]\/([A-Za-z]:\/.*)$/;
const WINDOWS_UNC_EXTENDED_FORWARD_PREFIX = /^\/\/[?]\/UNC\/([^/]+)\/(.+)$/i;
const WINDOWS_DRIVE_NT_PREFIX = /^\\\\[?][?]\\([A-Za-z]:[\\/].*)$/;
const WINDOWS_UNC_NT_PREFIX = /^\\\\[?][?]\\UNC[\\/]([^\\/]+)[\\/](.+)$/i;
const WINDOWS_UNRESOLVED_DEVICE_PREFIX = /^(?:\\\\[?.][?]?\\|\/\/[?.]\/)/;

function stripOuterDoubleQuotes(value: string): string {
  return value.startsWith('"') && value.endsWith('"') && value.length > 1
    ? value.slice(1, -1)
    : value;
}

export function normalizeFindPathInput(value: string): string {
  return stripOuterDoubleQuotes(value.trim());
}

function isAsciiDriveLetter(value: string): boolean {
  if (value.length !== 1) return false;
  const code = value.charCodeAt(0);
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

/**
 * Mirrors `@oh-my-pi/pi-utils` `isWsl(platform, env)`.
 */
export function isOmpWsl(
  platform: NodeJS.Platform = process.platform,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return (
    platform === "linux" && Boolean(env.WSL_DISTRO_NAME || env.WSL_INTEROP)
  );
}

/**
 * Mirrors `@oh-my-pi/pi-utils` `windowsPathToWslMount(filePath)`.
 */
export function windowsPathToWslMount(filePath: string): string | undefined {
  const normalized = win32Path.normalize(filePath.trim());
  const match = WINDOWS_DRIVE_PATH_RE.exec(normalized);
  if (!match) return undefined;
  const [, drive, rest] = match;
  if (drive === undefined || rest === undefined) return undefined;
  const segments = rest.split("\\").filter(Boolean);
  return posixPath.join("/mnt", drive.toLowerCase(), ...segments);
}

/**
 * Mirrors `@oh-my-pi/pi-coding-agent` `windowsDriveAliasPath(filePath)`.
 */
function windowsDriveAliasPath(filePath: string): string | undefined {
  if (!filePath.startsWith("/")) return undefined;
  const parts = filePath.split("/");
  if (parts[0] !== "") return undefined;

  let drive: string | undefined;
  let tailStart = 2;
  if (parts.length >= 2 && isAsciiDriveLetter(parts[1] ?? "")) {
    drive = parts[1]?.toUpperCase();
  } else if (
    parts.length >= 3 &&
    (parts[1] ?? "").toLowerCase() === "mnt" &&
    isAsciiDriveLetter(parts[2] ?? "")
  ) {
    drive = parts[2]?.toUpperCase();
    tailStart = 3;
  }
  if (!drive) return undefined;

  const tail = parts.slice(tailStart).filter(Boolean).join("\\");
  return tail ? `${drive}:\\${tail}` : `${drive}:\\`;
}

/**
 * Mirrors `@oh-my-pi/pi-coding-agent` `normalizeWindowsDriveAliasPath`.
 */
export function normalizeWindowsDriveAliasPath(
  filePath: string,
  platform: NodeJS.Platform = process.platform,
  env: NodeJS.ProcessEnv = process.env,
): string {
  if (platform === "win32") return windowsDriveAliasPath(filePath) ?? filePath;
  if (isOmpWsl(platform, env))
    return windowsPathToWslMount(filePath) ?? filePath;
  return filePath;
}

/**
 * Mirrors `@oh-my-pi/pi-utils` `stripWindowsExtendedLengthPathPrefix`.
 */
function stripWindowsExtendedLengthPathPrefix(
  filePath: string,
  platform: NodeJS.Platform = process.platform,
): string {
  if (platform !== "win32") return filePath;

  const uncMatch =
    WINDOWS_UNC_EXTENDED_PREFIX.exec(filePath) ??
    WINDOWS_UNC_NT_PREFIX.exec(filePath);
  if (uncMatch) return `\\\\${uncMatch[1]}\\${uncMatch[2]}`;

  const driveMatch =
    WINDOWS_DRIVE_EXTENDED_PREFIX.exec(filePath) ??
    WINDOWS_DRIVE_NT_PREFIX.exec(filePath);
  if (driveMatch && driveMatch[1] !== undefined) return driveMatch[1];

  const forwardUncMatch = WINDOWS_UNC_EXTENDED_FORWARD_PREFIX.exec(filePath);
  if (forwardUncMatch) return `//${forwardUncMatch[1]}/${forwardUncMatch[2]}`;

  const forwardDriveMatch =
    WINDOWS_DRIVE_EXTENDED_FORWARD_PREFIX.exec(filePath);
  if (forwardDriveMatch && forwardDriveMatch[1] !== undefined)
    return forwardDriveMatch[1];

  return filePath;
}

/**
 * Mirrors OMP 19.1.0 `InternalUrlRouter.normalize(input)` for built-in schemes.
 */
export function normalizeOmpInternalUrl(input: string): string {
  if (!URL_PREFIX_RE.test(input)) {
    for (const segment of input.matchAll(PREFIXED_URL_SEGMENT_RE)) {
      const scheme = segment[1]?.toLowerCase();
      if (
        scheme !== undefined &&
        SINGLE_SLASH_ALIAS_SCHEMES.has(scheme) &&
        segment.index !== undefined
      ) {
        return input.slice(segment.index + 1);
      }
    }
  }
  const match = SINGLE_SLASH_ALIAS_RE.exec(input);
  if (
    match &&
    match[1] !== undefined &&
    SINGLE_SLASH_ALIAS_SCHEMES.has(match[1].toLowerCase())
  ) {
    return `${match[1]}://${input.slice(match[0].length)}`;
  }
  return input;
}

export function isKnownOmpInternalUrl(input: string): boolean {
  const normalized = normalizeOmpInternalUrl(input);
  const match = SCHEME_URL_RE.exec(normalized);
  if (!match || match[1] === undefined) return false;
  return KNOWN_OMP_INTERNAL_SCHEMES.has(match[1].toLowerCase());
}

function expandTildeForPlatform(
  filePath: string,
  home: string,
  pathApi: typeof posixPath | typeof win32Path,
): string {
  if (filePath === "~") return home;
  if (filePath.startsWith("~/") || filePath.startsWith("~\\")) {
    return home + filePath.slice(1);
  }
  if (filePath.startsWith("~")) {
    return pathApi.join(home, filePath.slice(1));
  }
  return filePath;
}

function expandOmpPathStrict(
  filePath: string,
  platform: NodeJS.Platform,
  home: string,
  pathApi: typeof posixPath | typeof win32Path,
):
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly reason: string } {
  const deColoned = /^:(?=[/\\~]|\.\.?[/\\]|[A-Za-z]:)/.test(filePath)
    ? filePath.slice(1)
    : filePath;
  let normalized = deColoned;
  if (normalized.startsWith("@")) {
    const withoutAt = normalized.slice(1);
    if (
      withoutAt.startsWith("/") ||
      withoutAt === "~" ||
      withoutAt.startsWith("~/") ||
      win32Path.isAbsolute(withoutAt) ||
      isKnownOmpInternalUrl(withoutAt)
    ) {
      normalized = withoutAt;
    }
  }
  normalized = normalized.replace(UNICODE_SPACES, " ");
  if (normalized.toLowerCase().startsWith("file://")) {
    try {
      normalized = fileURLToPath(normalized, {
        windows: platform === "win32",
      });
    } catch {
      return {
        ok: false,
        reason:
          "malformed or non-local file:// URL cannot be resolved consistently with host",
      };
    }
  }
  const stripped = stripWindowsExtendedLengthPathPrefix(normalized, platform);
  if (platform === "win32" && WINDOWS_UNRESOLVED_DEVICE_PREFIX.test(stripped)) {
    return {
      ok: false,
      reason:
        "Windows device/volume namespace path cannot be resolved to a consistent scope",
    };
  }
  return {
    ok: true,
    value: expandTildeForPlatform(stripped, home, pathApi),
  };
}

/**
 * Resolves a native `find` search scope using OMP 19.1.0's exact resolution
 * rules (including outer-quote stripping, leading `:`/`@` normalization,
 * `file://` URLs, Windows extended-length prefixes, `~` expansion, bare root
 * `/` workspace alias, and Windows/WSL drive-alias translation).
 *
 * Returns `{ ok: false, reason }` (fail-closed) whenever a path expression
 * cannot be resolved equivalently to the host's actual target scope.
 */
export function resolveOmpFindSearchScope(
  rawInput: Record<string, unknown>,
  cwd: string | undefined,
  options?: OmpPathResolutionOptions,
): FindSearchScopeResolution {
  const platform = options?.platform ?? process.platform;
  const env = options?.env ?? process.env;
  const home = options?.home ?? homedir();
  const pathApi = platform === "win32" ? win32Path : posixPath;

  if (rawInput.path !== undefined && typeof rawInput.path !== "string") {
    return { ok: false, reason: "find `path` argument must be a string" };
  }
  const rawPath = rawInput.path;
  if (rawPath?.includes("\0") || cwd?.includes("\0")) {
    return { ok: false, reason: "find path or cwd contains a NUL byte" };
  }
  const resolvedCwd =
    typeof cwd === "string" && cwd.trim().length > 0
      ? pathApi.resolve(cwd)
      : undefined;

  const normalizedInput =
    rawPath === undefined ? "" : normalizeFindPathInput(rawPath);
  if (normalizedInput.length === 0) {
    if (resolvedCwd === undefined) {
      return {
        ok: false,
        reason: "workspace cwd is unspecified for omitted find path",
      };
    }
    return {
      ok: true,
      resolvedTarget: resolvedCwd,
      display: `${resolvedCwd} (entire workspace — path omitted)`,
    };
  }

  if (/^https?:\/\//i.test(normalizedInput)) {
    return {
      ok: false,
      reason: "find does not search http(s) URLs",
    };
  }

  const normalizedUrl = normalizeOmpInternalUrl(normalizedInput);
  if (isKnownOmpInternalUrl(normalizedUrl)) {
    return {
      ok: true,
      resolvedTarget: normalizedUrl,
      display:
        normalizedUrl === rawPath?.trim()
          ? normalizedUrl
          : `${normalizedUrl} (from ${JSON.stringify(rawPath)})`,
    };
  }

  const schemeMatch = SCHEME_URL_RE.exec(normalizedInput);
  if (schemeMatch !== null && schemeMatch[1]?.toLowerCase() !== "file") {
    return {
      ok: false,
      reason: `unrecognized URL scheme "${schemeMatch[1]}://" cannot be resolved consistently with host`,
    };
  }

  const expandedResult = expandOmpPathStrict(
    normalizedInput,
    platform,
    home,
    pathApi,
  );
  if (!expandedResult.ok) return expandedResult;

  if (
    isOmpWsl(platform, env) &&
    WINDOWS_UNRESOLVED_DEVICE_PREFIX.test(expandedResult.value)
  ) {
    return {
      ok: false,
      reason:
        "Windows extended-length/device prefix under WSL cannot be resolved to a consistent scope",
    };
  }

  const driveAliased = normalizeWindowsDriveAliasPath(
    expandedResult.value,
    platform,
    env,
  );
  if (isKnownOmpInternalUrl(driveAliased)) {
    return {
      ok: false,
      reason:
        "prefixed internal URL expression is rejected by host filesystem resolution",
    };
  }

  if (/^\/+$/.test(driveAliased)) {
    if (resolvedCwd === undefined) {
      return {
        ok: false,
        reason: "workspace cwd is unspecified for root alias find path",
      };
    }
    return {
      ok: true,
      resolvedTarget: resolvedCwd,
      display: `${resolvedCwd} (entire workspace — root alias from ${JSON.stringify(rawPath)})`,
    };
  }

  if (
    (platform === "win32" || isOmpWsl(platform, env)) &&
    WINDOWS_DRIVE_RELATIVE_RE.test(driveAliased)
  ) {
    return {
      ok: false,
      reason:
        "Windows drive-relative path without separator depends on implicit per-drive cwd",
    };
  }

  if (platform === "win32") {
    // On Windows, OMP 19.1.0 `resolveDirectory` (`path-utils.ts:337-342`)
    // returns drive-less root-relative paths (`\foo`, `/foo`) verbatim because
    // `path.win32.isAbsolute` is true, leaving the OS to resolve them against
    // the process current drive rather than session `cwd`'s drive
    // (`internal-urls/url-filesystem.ts:408-418,795-797`). Fail closed and
    // require an explicit fully-qualified path (e.g. `D:\foo`) or a complete
    // ordinary UNC path (`\\server\share\...`).
    if (/^[\\/]/.test(driveAliased)) {
      const hasUncPrefix = /^[\\/]{2}(?![\\/])/.test(driveAliased);
      if (!hasUncPrefix) {
        return {
          ok: false,
          reason:
            "Windows drive-less root-relative path resolves against the process current drive rather than session cwd; pass an explicit fully-qualified path (e.g. D:\\path)",
        };
      }
      const winNormalized = win32Path.normalize(driveAliased);
      if (WINDOWS_UNRESOLVED_DEVICE_PREFIX.test(winNormalized)) {
        return {
          ok: false,
          reason:
            "Windows device/volume namespace path cannot be resolved to a consistent scope",
        };
      }
      const uncMatch = /^\\\\([^\\]+)\\([^\\]+)/.exec(winNormalized);
      if (
        uncMatch === null ||
        uncMatch[1] === "." ||
        uncMatch[1] === ".." ||
        uncMatch[2] === "." ||
        uncMatch[2] === ".."
      ) {
        return {
          ok: false,
          reason:
            "Windows UNC path must specify both server and share (e.g. \\\\server\\share\\path)",
        };
      }
    }
  }

  let resolvedTarget: string;
  if (pathApi.isAbsolute(driveAliased)) {
    resolvedTarget = pathApi.resolve(driveAliased);
  } else {
    if (resolvedCwd === undefined) {
      return {
        ok: false,
        reason: "workspace cwd is unspecified for relative find path",
      };
    }
    resolvedTarget = pathApi.resolve(resolvedCwd, driveAliased);
  }

  return {
    ok: true,
    resolvedTarget,
    display:
      resolvedTarget === rawPath?.trim()
        ? resolvedTarget
        : `${resolvedTarget} (from ${JSON.stringify(rawPath)})`,
  };
}

function toPathListCompat(raw: string): string[] {
  const trimmed = raw.trim();
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const items = parsed.filter(
          (entry): entry is string => typeof entry === "string",
        );
        if (items.length > 0) return items;
      }
    } catch {
      // Fall through to raw single-string path list.
    }
  }
  return [raw];
}

const TIER_RANK: Readonly<Record<OmpToolTier, number>> = {
  read: 0,
  write: 1,
  exec: 2,
};

/**
 * Fallback mirror of OMP 19.1.0 `searchPathTier(args)` when host `pi.pi.FindTool`
 * is unavailable (e.g. unit test mocks).
 */
export function fallbackSearchPathTier(args: unknown): OmpToolTier {
  const raw =
    typeof args === "object" && args !== null && !Array.isArray(args)
      ? ((args as Record<string, unknown>).path ??
        (args as Record<string, unknown>).paths)
      : undefined;
  const entries =
    typeof raw === "string"
      ? toPathListCompat(raw)
      : Array.isArray(raw)
        ? raw.filter((entry): entry is string => typeof entry === "string")
        : [];
  const lower = entries.join("\n").toLowerCase();
  let tier: OmpToolTier = "read";
  for (const [scheme, schemeTier] of Object.entries(HIGH_READ_TIER_SCHEMES)) {
    if (TIER_RANK[schemeTier] <= TIER_RANK[tier]) continue;
    if (lower.includes(`${scheme}://`)) tier = schemeTier;
  }
  return tier;
}

function isReadableWebUrlCompat(input: string): boolean {
  return /^(?:https?:\/\/|www\.)/i.test(input);
}

function isApprovalPublicUrlCompat(url: string): boolean {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    try {
      host = new URL(`https://${url}`).hostname.toLowerCase();
    } catch {
      return false;
    }
  }
  if (host.startsWith("[") && host.endsWith("]")) host = host.slice(1, -1);
  host = host.replace(/\.+$/, "");
  if (host.length === 0) return false;
  if (
    !host.includes(".") ||
    host.endsWith(".local") ||
    host.endsWith(".localhost") ||
    host.endsWith(".internal")
  ) {
    return false;
  }
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (v4) {
    const a = Number(v4[1]);
    const b = Number(v4[2]);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 192 && b === 168) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 169 && b === 254) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    return true;
  }
  if (host.includes(":")) {
    return !(
      host === "::1" ||
      host.startsWith("fe80:") ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("::ffff:")
    );
  }
  return true;
}

function resolveEquivalentPathCompat(
  target: string,
  platform: NodeJS.Platform,
): string {
  const pathApi = platform === "win32" ? win32Path : posixPath;
  const resolved = pathApi.resolve(target);
  if (platform !== process.platform) return resolved;
  try {
    return realpathSync(resolved);
  } catch {
    // Walk up to deepest existing ancestor, matching OMP resolveEquivalentPath({ throughMissing: true }).
  }
  const missing: string[] = [];
  let current = resolved;
  for (;;) {
    const parent = pathApi.dirname(current);
    if (parent === current) return resolved;
    missing.unshift(pathApi.basename(current));
    current = parent;
    try {
      return pathApi.join(realpathSync(current), ...missing);
    } catch {
      // Continue walking up.
    }
  }
}

function approvalCacheKeyForPathCompat(
  target: string,
  platform: NodeJS.Platform,
): string {
  const resolved = resolveEquivalentPathCompat(target, platform);
  return platform === "win32" ? resolved.toLowerCase() : resolved;
}

function approvalDirectoryKeyCompat(
  directory: string,
  platform: NodeJS.Platform,
): string {
  const pathApi = platform === "win32" ? win32Path : posixPath;
  const key = approvalCacheKeyForPathCompat(directory, platform);
  return key.endsWith(pathApi.sep) ? key : `${key}${pathApi.sep}`;
}

/**
 * Fallback mirror of OMP 19.1.0 `FindTool.approvalCacheTargets` ->
 * `searchApprovalCacheTargets(root ? [root] : [], cwd, entry => entry)`.
 */
export function fallbackFindApprovalCacheTargets(
  args: unknown,
  cwd: string,
  options?: OmpPathResolutionOptions,
): readonly string[] | undefined {
  const platform = options?.platform ?? process.platform;
  const root =
    typeof args === "object" && args !== null && !Array.isArray(args)
      ? (args as { readonly path?: unknown }).path
      : undefined;
  const roots = typeof root === "string" && root.length > 0 ? [root] : ["."];
  const keys = new Set<string>();
  for (const rawRoot of roots) {
    const normalizedRoot = normalizeFindPathInput(rawRoot);
    if (normalizedRoot.length === 0) continue;
    const parts = normalizedRoot
      .split(APPROVAL_ROOT_DELIMITERS)
      .filter((part) => part.length > 0);
    const candidates =
      parts.length <= 1 ? [normalizedRoot] : [normalizedRoot, ...parts];
    for (const candidate of candidates) {
      const base = normalizeFindPathInput(candidate);
      if (base.length === 0) continue;
      if (isReadableWebUrlCompat(base)) {
        if (!isApprovalPublicUrlCompat(base)) keys.add(base.trim());
        continue;
      }
      const normalizedInternal = normalizeOmpInternalUrl(base);
      if (isKnownOmpInternalUrl(normalizedInternal)) {
        keys.add(normalizedInternal);
        continue;
      }
      const resolved = resolveOmpFindSearchScope({ path: base }, cwd, options);
      if (!resolved.ok) continue;
      try {
        const stats = statSync(resolved.resolvedTarget);
        if (!stats.isDirectory()) {
          keys.add(
            approvalCacheKeyForPathCompat(resolved.resolvedTarget, platform),
          );
        } else {
          const dirKey = approvalDirectoryKeyCompat(
            resolved.resolvedTarget,
            platform,
          );
          keys.add(`${APPROVAL_TREE_SEARCH_PREFIX}${dirKey}`);
        }
      } catch {
        // Missing targets contribute no cache key, matching OMP searchRootApprovalKey.
      }
    }
  }
  return keys.size > 0 ? [...keys] : undefined;
}

/**
 * Builds the `approval` and `approvalCacheTargets` delegates for our `find`
 * wrapper by delegating directly to the host's native `FindTool` class exposed
 * via `pi.pi.FindTool` whenever available (preserving OMP 19.1.0's live
 * `searchPathTier`, `InternalUrlRouter.instance()`, `always-ask-cached` keys,
 * and `restrictedFolders` recursive tree semantics), with a faithful OMP 19.1.0
 * compatibility fallback when running in mock hosts without `pi.pi.FindTool`.
 */
export function createNativeFindApprovalDelegates(
  pi: unknown,
  getCwd: () => string,
): NativeFindApprovalDelegates {
  try {
    const hostApi = (
      pi as
        | {
            readonly pi?: {
              readonly FindTool?: new (session: {
                readonly cwd: string;
              }) => {
                readonly approval?: unknown;
                readonly approvalCacheTargets?: unknown;
              };
            };
          }
        | undefined
    )?.pi;
    if (typeof hostApi?.FindTool === "function") {
      const sessionProxy = {
        get cwd(): string {
          return getCwd();
        },
      };
      const nativeFind = new hostApi.FindTool(sessionProxy);
      const nativeApproval = nativeFind.approval;
      const nativeCacheTargets = nativeFind.approvalCacheTargets;
      if (
        (typeof nativeApproval === "function" ||
          typeof nativeApproval === "string" ||
          (typeof nativeApproval === "object" && nativeApproval !== null)) &&
        typeof nativeCacheTargets === "function"
      ) {
        return {
          source: "host-native",
          approval:
            typeof nativeApproval === "function"
              ? (args: unknown, context?: unknown) =>
                  (
                    nativeApproval as (
                      toolArgs: unknown,
                      toolContext?: unknown,
                    ) => OmpToolApprovalDecision
                  )(args, context)
              : () => nativeApproval as OmpToolApprovalDecision,
          approvalCacheTargets: (args: unknown) =>
            (
              nativeCacheTargets as (
                toolArgs: unknown,
              ) => readonly string[] | undefined
            ).call(nativeFind, args),
        };
      }
    }
  } catch {
    // Fall back to exact OMP 19.1.0 compatibility implementation.
  }
  return {
    source: "compat-fallback",
    approval: fallbackSearchPathTier,
    approvalCacheTargets: (args: unknown) =>
      fallbackFindApprovalCacheTargets(args, getCwd()),
  };
}
