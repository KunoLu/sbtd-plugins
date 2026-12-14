import { type Dirent, constants as fsConstants } from "node:fs";
import { access, lstat, open, readdir } from "node:fs/promises";
import { delimiter, extname, join, resolve } from "node:path";
import { parseDocument } from "yaml";

const SCAN_SKIP_DIRS = new Set([
  ".git",
  ".gitnexus",
  ".sbtd",
  ".trail",
  ".venv",
  "__pycache__",
  "build",
  "dist",
  "node_modules",
  "venv",
  "vendor",
]);

const SCAN_ENTRY_CAP = 5000;
const MAX_CONFIG_FILE_BYTES = 256 * 1024;
const MAX_YAML_ALIAS_COUNT = 50;

interface LanguageClause {
  readonly markers?: readonly string[];
  readonly extensions?: readonly string[];
}

interface BuiltInServerSpec {
  readonly command: string;
  readonly install: string;
}

interface CustomServerSpec {
  readonly name: string;
  readonly command: string;
  readonly install: string;
}

interface LanguageSpec {
  readonly language: "python" | "rust" | "typescript" | "go" | "julia";
  readonly display: string;
  readonly clauses: readonly LanguageClause[];
  readonly extensions: readonly string[];
  readonly servers: readonly BuiltInServerSpec[];
  readonly customServer?: CustomServerSpec;
  readonly notes: readonly string[];
}

const LANGUAGE_SPECS: readonly LanguageSpec[] = [
  {
    language: "python",
    display: "Python",
    clauses: [{ markers: ["pyproject.toml"] }, { extensions: [".py"] }],
    extensions: [".py", ".pyi"],
    servers: [
      {
        command: "pyright",
        install: "npm install -g pyright",
      },
    ],
    notes: [
      "A Git repository without pyproject.toml needs the global ~/.omp/agent/lsp.yml to add .git to pyright's rootMarkers, or omp does not treat it as a Python project root.",
    ],
  },
  {
    language: "rust",
    display: "Rust",
    clauses: [{ markers: ["Cargo.toml"], extensions: [".rs"] }],
    extensions: [".rs"],
    servers: [
      {
        command: "rust-analyzer",
        install: "rustup component add rust-analyzer",
      },
    ],
    notes: [],
  },
  {
    language: "typescript",
    display: "TypeScript",
    clauses: [
      { markers: ["package.json", "tsconfig.json"], extensions: [".ts"] },
    ],
    extensions: [".ts", ".tsx"],
    servers: [
      {
        command: "typescript-language-server",
        install: "npm install -g typescript-language-server typescript",
      },
    ],
    notes: [],
  },
  {
    language: "go",
    display: "Go",
    clauses: [{ markers: ["go.mod"], extensions: [".go"] }],
    extensions: [".go"],
    servers: [
      {
        command: "gopls",
        install: "go install golang.org/x/tools/gopls@latest",
      },
    ],
    notes: [],
  },
  {
    language: "julia",
    display: "Julia",
    clauses: [{ extensions: [".jl"] }],
    extensions: [".jl"],
    servers: [],
    customServer: {
      name: "julia-languageserver",
      command: "julia",
      install: "julia -e 'import Pkg; Pkg.add(\"LanguageServer\")'",
    },
    notes: [
      "omp has no built-in Julia server; a custom entry in the global ~/.omp/agent/lsp.yml is required.",
    ],
  },
];

export type AstGrepConfigStatus =
  | "enabled"
  | "disabled"
  | "not-configured"
  | "unreadable";

export interface LanguageServerAvailability {
  readonly command: string;
  readonly install: string;
  readonly available: boolean;
  readonly path: string | null;
}

export interface DetectedLanguageTooling {
  readonly language: LanguageSpec["language"];
  readonly display: string;
  readonly markers: readonly string[];
  readonly extensions: readonly string[];
  readonly builtIn: boolean;
  readonly ready: boolean;
  readonly status: "ready" | "missing-server" | "custom-lsp-required";
  readonly servers: readonly LanguageServerAvailability[];
  readonly customConfigured?: boolean;
  readonly customServer?: CustomServerSpec;
  readonly recommendations: readonly string[];
  readonly notes: readonly string[];
}

export interface LanguageToolingDoctorSummary {
  readonly mode: "read-only";
  readonly projectRoot: string;
  readonly agentDirectory: string;
  readonly upstreamDefaultAgentDirectory: string;
  readonly upstreamDefaultDiffers: boolean;
  readonly configPath: string;
  readonly lspConfigPath: string;
  readonly astGrep: {
    readonly status: AstGrepConfigStatus;
    readonly path: string;
  };
  readonly lspConfigStatus: "present" | "absent" | "unreadable";
  readonly detectedLanguages: readonly DetectedLanguageTooling[];
  readonly recommendations: readonly string[];
}

export interface InspectLanguageToolingInputs {
  readonly projectRoot: string;
  readonly homedir: string;
  readonly agentDirectory?: string;
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly resolveBinary?: (
    command: string,
    pathEnv: string | undefined,
  ) => Promise<string | null>;
}

async function isRegularFile(path: string): Promise<boolean> {
  try {
    const info = await lstat(path);
    return info.isFile() && !info.isSymbolicLink();
  } catch {
    return false;
  }
}

async function scanExtensions(
  root: string,
  wanted: ReadonlySet<string>,
): Promise<Set<string>> {
  const found = new Set<string>();
  let visited = 0;
  const stack: string[] = [root];
  while (
    stack.length > 0 &&
    visited < SCAN_ENTRY_CAP &&
    found.size < wanted.size
  ) {
    const directory = stack.pop() as string;
    let entries: Dirent[];
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      visited += 1;
      if (visited > SCAN_ENTRY_CAP) break;
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        if (!SCAN_SKIP_DIRS.has(entry.name)) {
          stack.push(join(directory, entry.name));
        }
      } else if (entry.isFile()) {
        const suffix = extname(entry.name);
        if (wanted.has(suffix)) found.add(suffix);
      }
    }
  }
  return found;
}

async function defaultResolveBinary(
  command: string,
  pathEnv: string | undefined,
): Promise<string | null> {
  if (!pathEnv) return null;
  const dirs = pathEnv.split(delimiter).filter((dir) => dir.length > 0);
  for (const dir of dirs) {
    const candidate = join(dir, command);
    try {
      await access(candidate, fsConstants.X_OK);
      const info = await lstat(candidate).catch(() => undefined);
      if (info && !info.isDirectory()) return candidate;
    } catch {
      // Not executable here; try next PATH entry.
    }
  }
  return null;
}

type BoundedConfigReadResult =
  | { readonly kind: "ok"; readonly content: string }
  | { readonly kind: "absent" }
  | { readonly kind: "unreadable" };

/**
 * Strictly read-only, bounded, non-symlink, non-blocking regular file reader
 * for `<activeAgentDir>/{config.yml,lsp.yml}`. On POSIX platforms it opens
 * directly with `O_RDONLY | O_NOFOLLOW | O_NONBLOCK` and verifies `fstat`
 * regular-file type + 256 KiB size so a symlink or TOCTOU swap to a FIFO never
 * follows links or hangs the event loop. On platforms without `O_NOFOLLOW`/
 * `O_NONBLOCK` it retains a pre-open `lstat` guard plus `fstat`. Never leaks
 * file contents into diagnostics.
 */
async function readBoundedRegularConfigFile(
  filePath: string,
): Promise<BoundedConfigReadResult> {
  const hasPosixNoFollow = typeof fsConstants.O_NOFOLLOW === "number";
  const hasPosixNonBlock = typeof fsConstants.O_NONBLOCK === "number";
  if (!hasPosixNoFollow || !hasPosixNonBlock) {
    let info: Awaited<ReturnType<typeof lstat>>;
    try {
      info = await lstat(filePath);
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return { kind: "absent" };
      }
      return { kind: "unreadable" };
    }
    if (info.isSymbolicLink() || !info.isFile()) {
      return { kind: "unreadable" };
    }
    if (info.size > MAX_CONFIG_FILE_BYTES) {
      return { kind: "unreadable" };
    }
  }
  const openFlags =
    fsConstants.O_RDONLY |
    (hasPosixNoFollow ? fsConstants.O_NOFOLLOW : 0) |
    (hasPosixNonBlock ? fsConstants.O_NONBLOCK : 0);
  let handle: Awaited<ReturnType<typeof open>> | undefined;
  try {
    handle = await open(filePath, openFlags);
    const fdStat = await handle.stat();
    if (!fdStat.isFile() || fdStat.size > MAX_CONFIG_FILE_BYTES) {
      return { kind: "unreadable" };
    }
    const buffer = Buffer.allocUnsafe(MAX_CONFIG_FILE_BYTES + 1);
    let totalRead = 0;
    while (totalRead <= MAX_CONFIG_FILE_BYTES) {
      const { bytesRead } = await handle.read(
        buffer,
        totalRead,
        buffer.length - totalRead,
        totalRead,
      );
      if (bytesRead === 0) break;
      totalRead += bytesRead;
    }
    if (totalRead > MAX_CONFIG_FILE_BYTES) {
      return { kind: "unreadable" };
    }
    const content = new TextDecoder("utf-8", { fatal: true }).decode(
      buffer.subarray(0, totalRead),
    );
    return { kind: "ok", content };
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { kind: "absent" };
    }
    return { kind: "unreadable" };
  } finally {
    await handle?.close().catch(() => {});
  }
}

type SafeYamlParseResult =
  | { readonly kind: "empty" }
  | { readonly kind: "object"; readonly value: Record<string, unknown> }
  | { readonly kind: "unreadable" };

function parseSafeYamlMapping(raw: string): SafeYamlParseResult {
  if (raw.trim().length === 0) return { kind: "empty" };
  try {
    const doc = parseDocument(raw, {
      schema: "core",
      strict: true,
      uniqueKeys: true,
    });
    if (doc.errors.length > 0) return { kind: "unreadable" };
    if (doc.contents === null) return { kind: "empty" };
    const value: unknown = doc.toJS({ maxAliasCount: MAX_YAML_ALIAS_COUNT });
    if (value === null || value === undefined) return { kind: "empty" };
    if (typeof value !== "object" || Array.isArray(value)) {
      return { kind: "unreadable" };
    }
    return { kind: "object", value: value as Record<string, unknown> };
  } catch {
    return { kind: "unreadable" };
  }
}

async function readAstGrepStatus(
  configPath: string,
): Promise<AstGrepConfigStatus> {
  const file = await readBoundedRegularConfigFile(configPath);
  if (file.kind === "absent") return "not-configured";
  if (file.kind === "unreadable") return "unreadable";

  const parsed = parseSafeYamlMapping(file.content);
  if (parsed.kind === "empty") return "not-configured";
  if (parsed.kind === "unreadable") return "unreadable";

  const section = parsed.value.astGrep;
  if (section === undefined || section === null) return "not-configured";
  if (typeof section !== "object" || Array.isArray(section)) {
    return "unreadable";
  }
  const record = section as Record<string, unknown>;
  if (!Object.hasOwn(record, "enabled")) return "not-configured";
  // Strictly require YAML boolean true; string "true" is never enabled.
  return record.enabled === true ? "enabled" : "disabled";
}

async function readCustomLspCoverage(lspConfigPath: string): Promise<{
  readonly status: "present" | "absent" | "unreadable";
  readonly coverage: ReadonlyMap<string, readonly string[]>;
}> {
  const file = await readBoundedRegularConfigFile(lspConfigPath);
  if (file.kind === "absent") {
    return { status: "absent", coverage: new Map() };
  }
  if (file.kind === "unreadable") {
    return { status: "unreadable", coverage: new Map() };
  }

  const parsed = parseSafeYamlMapping(file.content);
  if (parsed.kind === "empty") {
    return { status: "absent", coverage: new Map() };
  }
  if (parsed.kind === "unreadable") {
    return { status: "unreadable", coverage: new Map() };
  }

  const coverage = new Map<string, string[]>();
  const addCoverage = (ext: string, serverName: string) => {
    if (!ext.startsWith(".")) return;
    const list = coverage.get(ext) ?? [];
    list.push(serverName);
    coverage.set(ext, list);
  };

  const servers = parsed.value.servers;
  if (
    typeof servers === "object" &&
    servers !== null &&
    !Array.isArray(servers)
  ) {
    for (const [name, entry] of Object.entries(
      servers as Record<string, unknown>,
    )) {
      if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
        continue;
      }
      const record = entry as Record<string, unknown>;
      if (record.disabled === true) continue;
      if (!Array.isArray(record.fileTypes)) continue;
      for (const ft of record.fileTypes) {
        if (typeof ft === "string") addCoverage(ft, name);
      }
    }
  }

  return { status: "present", coverage };
}

/**
 * Strictly read-only inspection of OMP language tooling readiness aligned with
 * the active OMP agent directory (`<agentDir>/config.yml` and
 * `<agentDir>/lsp.yml`), defaulting to `~/.omp/agent` when omitted. Never
 * writes config files and never installs LSPs.
 */
export async function inspectLanguageToolingReadOnly(
  inputs: InspectLanguageToolingInputs,
): Promise<LanguageToolingDoctorSummary> {
  const upstreamDefaultAgentDirectory = resolve(
    inputs.homedir,
    ".omp",
    "agent",
  );
  const agentDirectory =
    inputs.agentDirectory !== undefined && inputs.agentDirectory.length > 0
      ? resolve(inputs.agentDirectory)
      : upstreamDefaultAgentDirectory;
  const upstreamDefaultDiffers =
    agentDirectory !== upstreamDefaultAgentDirectory;
  const configPath = join(agentDirectory, "config.yml");
  const lspConfigPath = join(agentDirectory, "lsp.yml");
  const pathEnv = (inputs.env ?? process.env).PATH;
  const resolveBinary = inputs.resolveBinary ?? defaultResolveBinary;

  const [astGrepStatus, customLsp] = await Promise.all([
    readAstGrepStatus(configPath),
    readCustomLspCoverage(lspConfigPath),
  ]);

  const wantedExtensions = new Set(
    LANGUAGE_SPECS.flatMap((spec) => spec.extensions),
  );
  let projectIsDir = false;
  try {
    const info = await lstat(inputs.projectRoot);
    projectIsDir = info.isDirectory() && !info.isSymbolicLink();
  } catch {
    projectIsDir = false;
  }

  const foundExtensions = projectIsDir
    ? await scanExtensions(inputs.projectRoot, wantedExtensions)
    : new Set<string>();

  const detectedLanguages: DetectedLanguageTooling[] = [];
  const recommendations: string[] = [];

  if (projectIsDir) {
    for (const spec of LANGUAGE_SPECS) {
      let matchedMarkers: string[] | undefined;
      let matchedExtensions: string[] | undefined;
      for (const clause of spec.clauses) {
        const markers = clause.markers ?? [];
        const present: string[] = [];
        for (const marker of markers) {
          if (await isRegularFile(join(inputs.projectRoot, marker))) {
            present.push(marker);
          }
        }
        if (present.length !== markers.length) continue;
        const extensions = clause.extensions ?? [];
        const extHits = extensions.filter((ext) => foundExtensions.has(ext));
        if (extensions.length > 0 && extHits.length === 0) continue;
        matchedMarkers = present;
        matchedExtensions = extHits;
        break;
      }
      if (matchedMarkers === undefined || matchedExtensions === undefined)
        continue;

      const servers: LanguageServerAvailability[] = await Promise.all(
        spec.servers.map(async (server) => {
          const foundPath = await resolveBinary(server.command, pathEnv);
          return {
            command: server.command,
            install: server.install,
            available: foundPath !== null,
            path: foundPath,
          };
        }),
      );

      const languageRecommendations: string[] = [];
      let ready = false;
      let status: DetectedLanguageTooling["status"] = "ready";
      let customConfigured: boolean | undefined;

      if (servers.length > 0) {
        ready = servers.some((server) => server.available);
        status = ready ? "ready" : "missing-server";
        if (!ready) {
          for (const server of servers) {
            const advice = `Install ${server.command} manually: ${server.install}`;
            languageRecommendations.push(advice);
            recommendations.push(advice);
          }
        }
      } else {
        customConfigured = spec.extensions.some((ext) =>
          customLsp.coverage.has(ext),
        );
        ready = customConfigured;
        status = ready ? "ready" : "custom-lsp-required";
        if (!ready && spec.customServer !== undefined) {
          const advice = `Add custom ${spec.customServer.name} entry to ${lspConfigPath} manually (install: ${spec.customServer.install})`;
          languageRecommendations.push(advice);
          recommendations.push(advice);
        }
      }

      detectedLanguages.push({
        language: spec.language,
        display: spec.display,
        markers: matchedMarkers,
        extensions: matchedExtensions,
        builtIn: servers.length > 0,
        ready,
        status,
        servers,
        ...(customConfigured === undefined ? {} : { customConfigured }),
        ...(spec.customServer === undefined
          ? {}
          : { customServer: spec.customServer }),
        recommendations: languageRecommendations,
        notes: spec.notes,
      });
    }
  }

  if (detectedLanguages.length > 0 && astGrepStatus !== "enabled") {
    recommendations.push(
      astGrepStatus === "unreadable"
        ? `Repair malformed or unreadable ${configPath} to configure astGrep.enabled: true manually.`
        : `Set astGrep.enabled: true in ${configPath} manually to enable ast-grep structural search.`,
    );
  }

  return {
    mode: "read-only",
    projectRoot: inputs.projectRoot,
    agentDirectory,
    upstreamDefaultAgentDirectory,
    upstreamDefaultDiffers,
    configPath,
    lspConfigPath,
    astGrep: {
      status: astGrepStatus,
      path: configPath,
    },
    lspConfigStatus: customLsp.status,
    detectedLanguages,
    recommendations,
  };
}

export function renderLanguageToolingDoctorBlock(
  summary: LanguageToolingDoctorSummary,
): string {
  const lines: string[] = [
    "Language Tooling (read-only):",
    `  astGrep: status=${summary.astGrep.status} path=${summary.astGrep.path}`,
    `  lspConfig: status=${summary.lspConfigStatus} path=${summary.lspConfigPath}`,
    ...(summary.upstreamDefaultDiffers
      ? [
          `  note: active agent directory (${summary.agentDirectory}) differs from upstream onboard.py --language-tooling default (${summary.upstreamDefaultAgentDirectory}); inspected read-only without writing files.`,
        ]
      : []),
    `  detectedLanguages: ${
      summary.detectedLanguages.length === 0
        ? "none"
        : summary.detectedLanguages.map((lang) => lang.language).join(", ")
    }`,
  ];
  for (const lang of summary.detectedLanguages) {
    const serverDetail =
      lang.servers.length > 0
        ? lang.servers
            .map(
              (server) =>
                `${server.command}=${server.available ? "available" : "missing"}`,
            )
            .join(", ")
        : `customLsp=${lang.customConfigured ? "configured" : "not-configured"}`;
    lines.push(
      `  - ${lang.display} (${lang.language}): status=${lang.status} (${serverDetail})`,
    );
  }
  if (summary.recommendations.length > 0) {
    lines.push("  recommendations:");
    for (const rec of summary.recommendations) {
      lines.push(`    - ${rec}`);
    }
  }
  return lines.join("\n");
}
