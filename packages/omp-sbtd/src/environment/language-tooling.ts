import { type Dirent, constants as fsConstants } from "node:fs";
import { access, lstat, readdir, readFile } from "node:fs/promises";
import { delimiter, extname, join } from "node:path";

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

function stripYamlComment(line: string): string {
  let quote: "'" | '"' | undefined;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i] as string;
    if (quote !== undefined) {
      if (ch === "\\" && quote === '"') {
        i += 1;
        continue;
      }
      if (ch === quote) quote = undefined;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === "#" && (i === 0 || /\s/.test(line[i - 1] ?? ""))) {
      return line.slice(0, i);
    }
  }
  return line;
}

function unquoteYamlScalar(raw: string): string {
  const trimmed = raw.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseInlineYamlList(raw: string): readonly string[] | undefined {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) return undefined;
  const inner = trimmed.slice(1, -1).trim();
  if (inner.length === 0) return [];
  return inner
    .split(",")
    .map((item) => unquoteYamlScalar(item))
    .filter((item) => item.length > 0);
}

function hasMalformedYamlDocument(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return false;
  if (trimmed.startsWith("[") || trimmed.startsWith("-")) return true;
  if (trimmed.includes("\t")) return true;
  const nonCommentLines = raw
    .split(/\r?\n/)
    .map((line) => stripYamlComment(line).trim())
    .filter((line) => line.length > 0 && line !== "---" && line !== "...");
  if (nonCommentLines.length === 0) return false;
  // Require at least one valid mapping key on the first significant line.
  const first = nonCommentLines[0] as string;
  if (first.startsWith("{")) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      return (
        typeof parsed !== "object" || parsed === null || Array.isArray(parsed)
      );
    } catch {
      return true;
    }
  }
  return !/^[A-Za-z0-9_.-]+\s*:/.test(first);
}

async function readAstGrepStatus(
  configPath: string,
): Promise<AstGrepConfigStatus> {
  let raw: string;
  try {
    const bytes = await readFile(configPath);
    raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return "not-configured";
    }
    return "unreadable";
  }
  if (raw.trim().length === 0) return "not-configured";
  if (hasMalformedYamlDocument(raw)) return "unreadable";

  // Support JSON-object YAML documents (valid YAML 1.2).
  if (raw.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const section = parsed.astGrep;
      if (
        typeof section === "object" &&
        section !== null &&
        !Array.isArray(section) &&
        "enabled" in section
      ) {
        return (section as Record<string, unknown>).enabled === true
          ? "enabled"
          : "disabled";
      }
      return "not-configured";
    } catch {
      return "unreadable";
    }
  }

  let inAstGrep = false;
  let astGrepIndent = -1;
  for (const rawLine of raw.split(/\r?\n/)) {
    const cleaned = stripYamlComment(rawLine);
    if (cleaned.trim().length === 0) continue;
    const indent = cleaned.length - cleaned.trimStart().length;
    const content = cleaned.trim();
    if (!inAstGrep) {
      const match = /^astGrep\s*:\s*(.*)$/.exec(content);
      if (match && indent === 0) {
        const inline = (match[1] ?? "").trim();
        if (inline.startsWith("{")) {
          const enabledMatch = /\benabled\s*:\s*([^,}\s]+)/.exec(inline);
          if (enabledMatch?.[1] !== undefined) {
            return enabledMatch[1] === "true" ? "enabled" : "disabled";
          }
          return "not-configured";
        }
        inAstGrep = true;
        astGrepIndent = indent;
      }
      continue;
    }
    if (indent <= astGrepIndent) {
      inAstGrep = false;
      continue;
    }
    const enabledMatch = /^enabled\s*:\s*(.+)$/.exec(content);
    if (enabledMatch?.[1] !== undefined) {
      return unquoteYamlScalar(enabledMatch[1]) === "true"
        ? "enabled"
        : "disabled";
    }
  }
  return "not-configured";
}

async function readCustomLspCoverage(lspConfigPath: string): Promise<{
  readonly status: "present" | "absent" | "unreadable";
  readonly coverage: ReadonlyMap<string, readonly string[]>;
}> {
  let raw: string;
  try {
    const bytes = await readFile(lspConfigPath);
    raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { status: "absent", coverage: new Map() };
    }
    return { status: "unreadable", coverage: new Map() };
  }
  if (raw.trim().length === 0) {
    return { status: "absent", coverage: new Map() };
  }
  if (hasMalformedYamlDocument(raw)) {
    return { status: "unreadable", coverage: new Map() };
  }

  const coverage = new Map<string, string[]>();
  const addCoverage = (ext: string, serverName: string) => {
    if (!ext.startsWith(".")) return;
    const list = coverage.get(ext) ?? [];
    list.push(serverName);
    coverage.set(ext, list);
  };

  if (raw.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const servers = parsed.servers;
      if (
        typeof servers === "object" &&
        servers !== null &&
        !Array.isArray(servers)
      ) {
        for (const [name, entry] of Object.entries(
          servers as Record<string, unknown>,
        )) {
          if (
            typeof entry !== "object" ||
            entry === null ||
            Array.isArray(entry)
          )
            continue;
          const record = entry as Record<string, unknown>;
          if (record.disabled === true) continue;
          if (!Array.isArray(record.fileTypes)) continue;
          for (const ft of record.fileTypes) {
            if (typeof ft === "string") addCoverage(ft, name);
          }
        }
      }
      return { status: "present", coverage };
    } catch {
      return { status: "unreadable", coverage: new Map() };
    }
  }

  let inServers = false;
  let serversIndent = -1;
  let currentServer: string | undefined;
  let serverIndent = -1;
  let currentDisabled = false;
  let currentFileTypes: string[] = [];
  let inFileTypes = false;
  let fileTypesIndent = -1;

  const flushServer = () => {
    if (currentServer !== undefined && !currentDisabled) {
      for (const ft of currentFileTypes) {
        addCoverage(ft, currentServer);
      }
    }
    currentServer = undefined;
    currentDisabled = false;
    currentFileTypes = [];
    inFileTypes = false;
    fileTypesIndent = -1;
  };

  for (const rawLine of raw.split(/\r?\n/)) {
    const cleaned = stripYamlComment(rawLine);
    if (cleaned.trim().length === 0) continue;
    const indent = cleaned.length - cleaned.trimStart().length;
    const content = cleaned.trim();

    if (!inServers) {
      if (indent === 0 && /^servers\s*:\s*$/.test(content)) {
        inServers = true;
        serversIndent = indent;
      }
      continue;
    }

    if (indent <= serversIndent) {
      flushServer();
      inServers = false;
      continue;
    }

    if (inFileTypes && indent > fileTypesIndent && content.startsWith("-")) {
      const item = unquoteYamlScalar(content.slice(1));
      if (item.length > 0) currentFileTypes.push(item);
      continue;
    }
    if (inFileTypes && indent <= fileTypesIndent) {
      inFileTypes = false;
    }

    if (currentServer === undefined || indent <= serverIndent) {
      flushServer();
      const serverMatch = /^([A-Za-z0-9_.-]+)\s*:\s*$/.exec(content);
      if (serverMatch?.[1] !== undefined) {
        currentServer = serverMatch[1];
        serverIndent = indent;
      }
      continue;
    }

    const disabledMatch = /^disabled\s*:\s*(.+)$/.exec(content);
    if (disabledMatch?.[1] !== undefined) {
      currentDisabled = unquoteYamlScalar(disabledMatch[1]) === "true";
      continue;
    }

    const fileTypesMatch = /^fileTypes\s*:\s*(.*)$/.exec(content);
    if (fileTypesMatch !== null) {
      const rest = (fileTypesMatch[1] ?? "").trim();
      if (rest.length > 0) {
        const inline = parseInlineYamlList(rest);
        if (inline !== undefined) currentFileTypes.push(...inline);
      } else {
        inFileTypes = true;
        fileTypesIndent = indent;
      }
    }
  }
  flushServer();

  return { status: "present", coverage };
}

/**
 * Strictly read-only inspection of OMP language tooling readiness mirroring
 * upstream `sbtd_language_tooling.py` (`~/.omp/agent/config.yml` and
 * `~/.omp/agent/lsp.yml`). Never writes config files and never installs LSPs.
 */
export async function inspectLanguageToolingReadOnly(
  inputs: InspectLanguageToolingInputs,
): Promise<LanguageToolingDoctorSummary> {
  const configPath = join(inputs.homedir, ".omp", "agent", "config.yml");
  const lspConfigPath = join(inputs.homedir, ".omp", "agent", "lsp.yml");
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
