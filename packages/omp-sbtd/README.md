<p align="center">
  <a href="./README.md">EN</a>
  ·
  <a href="./README.zh.md">中文</a>
</p>

# @kunolu/omp-sbtd

OMP-hosted SBTD workflow plugin. It provides `/sbtd` commands and a fixed, read-only SBTD Kit snapshot; it does not silently install global tools or modify a project during plugin installation.

**Published prerelease: `0.2.0-rc.4` (2026-12-15).** Merged via
[PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) on `main`
(`be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`), tagged and released as GitHub
prerelease [`omp-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.4)
(`8e9db52a -> be099ddb`), and published to npm (`dist.shasum`:
`5321d5d4a36895c9ff725dec4ae7e5393353c98e`; dist-tags `next = 0.2.0-rc.4` and
`latest = 0.2.0-rc.4`). Cloud CI:
[`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146)
PASSED (`main@be099ddb` `workflow_dispatch`),
[`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029)
PASSED (PR #135 `pull_request`, head `33101f05`, tree-identical to `be099ddb`).
Compatibility certification remains decoupled from publication.

## Requirements

- `0.2.0-rc.4` declares peer `@oh-my-pi/pi-coding-agent`
  `>=19.1.0 <20`; the development dependency is pinned to **19.1.0** (dropping
  OMP 18.x).
- Official OMP **19.1.0+** runs `dist/cli.js` with **Bun >=1.4.4** and its
  platform-native dependencies. Node.js/npm installation tooling is separate
  from the Host interpreter; do not launch this CLI with Node.
- Commands requiring a provider need the corresponding configured provider
  profile; CLI startup may require a default model even for local commands.

> Historical note: `0.2.0-rc.1`–`0.2.0-rc.3` targeted OMP `>=18 <19` (`18.11.1`); `0.1.x` targeted OMP `17.x`. Prior evidence does not transfer to `0.2.0-rc.4`.

Peer range only decides *installable*. Installation and npm publication do
not certify host compatibility: `published`, `installable`, and `certified`
are distinct. Certified status is tracked in repository compatibility
records, not implied by installation.

Check the installed host version before installing:

```bash
omp --version
```

## Install

`@kunolu/omp-sbtd@0.2.0-rc.4` is published on npm (2026-12-15; dist-tags `next`
and `latest` both point to `0.2.0-rc.4`). Prefer the exact RC pin below over a
moving dist-tag for reproducibility. The pins below require omp `>=19.1.0 <20`;
omp 18.x users must explicitly pin `0.2.0-rc.3` or `0.2.0-rc.2` (both published
in npm version history), and omp 17.x users must explicitly pin an older `0.1.x`.

```bash
omp plugin install @kunolu/omp-sbtd@0.2.0-rc.4
```

OMP installs to user scope by default. To install only for the current project:

```bash
omp plugin install --scope project @kunolu/omp-sbtd@0.2.0-rc.4
```

Open a new OMP session after installation, then verify the plugin and command registry:

```bash
omp plugin list
omp plugin doctor
```

```text
/sbtd help
```

For `0.2.0-rc.4`, trusted cloud CI
[`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146)
(`main@be099ddb` `workflow_dispatch`) passed—covering the four-command SDK/RPC
acceptance without a Provider request—and
[`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029)
(PR #135 `pull_request`, head `33101f05`, tree-identical to `be099ddb`) passed;
neither establishes model end-to-end, interactive CLI/TUI, or full-Host
certification. Historical **rc.2** evidence (local tarball SHA256
`0375a386b98d3f79aa512681e842ecc8b62539a2c4b1320d6ea6d4031f347610` with official
18.11.1/Bun) remains historical and does not transfer to `0.2.0-rc.4`.

## Embedded workflow

The canonical vendor/lock base is **640-skills v2.2.0**
(`170dc77a44b4064defbe1d220d65bec926960d26`), with `stableSet` `2026-11-11.1`
and transform version `p0-v4`. The temporary `r1-manuals` partial cherry-pick
mechanism has been retired. Exact source/license identities remain in the Kit
provenance and upstream `assets/external-skills/notices/*`. Sync, projection
and generation live in this package; supply-chain source ID
`sbtd-workflow-kit-upstream` is unchanged.

The bundle includes the complete `v2.2.0` upstream Python runtime (removing the
five retired Graft scripts and three Graft assets, and adding the 12 new
retirement/deployment/language-tooling/external-notice/task-sync scripts),
`onboard-contracts.schema.json`, `upgrade.schema.json`, and the `sbtd-task`
template tree (plus LICENSE and NOTICE). Recognized dependency-requiring SBTD
Python commands—including upgrade, migration, recovery, cleanup, deployment,
retirement, and language tooling scripts—use an isolated preflight for the five
pinned dependencies in `kit/onboard/runtime/requirements.txt`: `jsonschema`,
`PyYAML`, `markdown-it-py`, `tomlkit`, and `cryptography`. Missing dependencies
fail closed; signature verification refuses to run without `cryptography`.
There is no automatic installation or skipped fallback. Standard-library-only
onboard commands remain usable; this host guard is not a general shell sandbox.

Legacy **Trellis**, **GitNexus**, and **Graft** support has been completely
removed from the runtime, rules, composite onboard, overlays, and `/sbtd`
command surface (`/sbtd onboard bootstrap`, `--trellis-user`, `--mcp gitnexus`).
Read-only task observation recognizes `in-progress` and `checking` under
`ai/tasks/**` and `.sbtd/tasks/**`. Global `AGENTS.md` resolution mirrors OMP
18.19+ (`OMP_PROFILE` > `PI_PROFILE` > `PI_CODING_AGENT_DIR` >
`PI_CONFIG_DIR`/`.omp`). `/sbtd doctor` displays a strictly **read-only**
`Language Tooling (read-only)` summary against fixed
`~/.omp/agent/{config.yml,lsp.yml}` paths without writing configuration or
installing LSP binaries.

**Handoff and host contract evidence:** the `omp-extension-v2` contract and
`omp-host-events-v2` profile require `session_compact` (13 required events plus
1 optional event) and validate OMP `19.1.0+` event payloads (including
`before_agent_start.reason`, optional `parentToolCallId` on `tool_call` /
`tool_result`, and optional `credential_disabled` metadata keys). Local host
smoke checks against `19.1.0` and `19.6.1` are not model end-to-end testing or
full compatibility certification; `0.2.0-rc.4` cloud CI passes are recorded in
[`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146)
(`main@be099ddb` `workflow_dispatch`, four-command SDK/RPC acceptance) and
[`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029)
(PR #135 `pull_request`, head `33101f05`, tree-identical to `be099ddb`).

## Platform support

This package declares no `os` or `cpu` restriction and contains no native binary dependency of its own. Runtime support follows the official OMP Host, including its Bun interpreter and platform-native dependencies; Node.js/npm installation tooling is a separate requirement.

- **macOS and Linux:** no package-level restriction is declared.
- **Windows:** installation requires a supported official OMP/Bun/native environment; no Windows acceptance is claimed here. The bundled `/sbtd onboard` bootstrap does not automate native-Windows Node.js/npm installation; install Node.js/npm first (for example with nvm-windows, nvs, or an approved equivalent).
- **Publish helper:** `docs/deploy/publish-omp-sbtd.sh` is the only approved Registry writer. Run it from Bash on macOS, Linux, WSL, or Git Bash—not directly in `/bin/sh` or PowerShell. Windows users must use that helper from a Bash-capable shell; do not substitute a direct `npm publish` command.

## Publishing an RC release

Published npm tarballs are immutable. Build and pack one new prerelease tarball;
do not reuse a tarball that has already been published.

Publication requires the trusted `omp-section4-publish-gate` workflow to build
and pack from an immutable `main` SHA and pass the four-command acceptance for
that **same full tarball digest**: `/sbtd help`, `/sbtd status`, `/sbtd report`,
and `/sbtd onboard plan`, without a Provider request, approval or unexpected
write. Local SDK/API tests, build checks or a locally packed candidate do not
substitute for this trusted run. See the repository
[`handbook §3/§4`](../../docs/assets/omp/omp-plugin-host-acceptance.md).

The repository helper then publishes that same tarball only to `next`:

```bash
export NPM_TOKEN='npm access token'
docs/deploy/publish-omp-sbtd.sh /absolute/path/kunolu-omp-sbtd-<version>.tgz --tag next
```

The helper rejects a stable version, another package, `latest` or any other
dist-tag, an occupied version, and an unknown Registry availability result
before it can call `npm publish`.
The operator must separately verify the trusted run, source SHA and full
artifact digest: the helper does not verify §4 evidence itself. An authorized
publish also requires a fresh, explicit Registry-availability result.

`0.2.0-rc.4` is **published** (2026-12-15): squash-merged via
[PR #135](https://github.com/KunoLu/sbtd-plugins/pull/135) on `main`
(`be099ddb5d0a8bb7e18fe736eb4c0f2eb6fa72ce`), tagged and released as GitHub
prerelease [`omp-sbtd-v0.2.0-rc.4`](https://github.com/KunoLu/sbtd-plugins/releases/tag/omp-sbtd-v0.2.0-rc.4)
(`8e9db52a -> be099ddb`), published to npm (`dist.shasum`:
`5321d5d4a36895c9ff725dec4ae7e5393353c98e`; dist-tags `next = 0.2.0-rc.4` and
`latest = 0.2.0-rc.4`), after cloud CI passed
([`omp-section4-publish-gate`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464987146)
on `main@be099ddb` `workflow_dispatch`, covering four-command SDK/RPC acceptance;
[`omp-runtime-linux-probe`](https://github.com/KunoLu/sbtd-plugins/actions/runs/49464682029)
on PR #135 `pull_request`, head `33101f05`, tree-identical to `be099ddb`).
Any future RC publication requires running the trusted
`omp-section4-publish-gate` workflow against a fresh immutable `main` commit SHA
and separate explicit release authorization.

`NPM_TOKEN` must be an npm access token with **Read and write** permission for
`@kunolu/omp-sbtd` or its scope. If the account or organization requires 2FA,
configure the token with **Bypass two-factor authentication** or provide the
required OTP; otherwise `npm publish` may still request an OTP.

### Optional repository-local `.env`

The repository already ignores a root `.env`. It may contain only the local secret reference:

```dotenv
NPM_TOKEN=npm_your_token_value
```

Keep that file private and owner-readable only:

```bash
chmod 600 .env
```

The helper resolves credentials in this order:

1. A non-empty literal `NPM_TOKEN=<token>` assignment in the repository-root `.env`.
2. A non-empty inherited `NPM_TOKEN` environment variable when `.env` is absent or that assignment is empty.

The helper parses `.env` as data and never sources or executes it. It accepts the literal assignment form above; other lines are ignored. Therefore a `.env` token overrides an inherited environment token. Invoke the helper directly:

```bash
docs/deploy/publish-omp-sbtd.sh /absolute/path/kunolu-omp-sbtd-<version>.tgz --tag next
```

The helper never accepts a token argument, prints no token value, and passes npm an owner-only temporary userconfig containing only the literal `${NPM_TOKEN}` reference.

## Support

- Issues: <https://github.com/KunoLu/sbtd-plugins/issues>
- Security reports: see [SECURITY.md](./SECURITY.md) (email
  songlin.lu@neox-inc.com; no public issues for unpatched vulnerabilities).
- Release candidates carry no formal SLA; the latest RC line is the only
  supported one.

## Data handling and telemetry

This Plugin collects **no telemetry** and makes **no network calls** of its
own. All observations run locally: session state is appended to the host's
session entries (`kpi.sbtd.session.v1`), and validation evidence descriptors
persist only SHA-256 fingerprints (scenario locator digest, report digest,
sidecar digest, commit), never file contents, secrets, or prompt text. The
embedded validator (`python3 validate_validation_evidence.py`) reads only
files inside the project root.

## Uninstall and rollback

1. Remove the extension from your OMP config (or
   `npm uninstall -g @kunolu/omp-sbtd` for a global install).
2. Delete session state: remove `kpi.sbtd.session.v1` entries via your host's
   session management, or start a new session — the Plugin holds no state
  outside the session log.
3. Rollback: install the previous RC (`npm install -g
   @kunolu/omp-sbtd@<previous-rc>`). Older readers ignore the additive
   `validationEvidence` descriptor field, so state written by this version
   remains readable.

## License

Apache-2.0. See [LICENSE](./LICENSE) and [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
