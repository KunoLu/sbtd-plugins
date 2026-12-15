<!-- KPi template: project-omp; sourceId=sbtd-workflow-kit-upstream; revision=29c001ada4f97d0bdc90dbbc6824543b325efd49; transform=p0-v5 -->
@../AGENTS.md

# OMP Project Adapter

This adapter preserves Root Project Facts through the import above.

<!-- sbtd-plugins overlay: project-omp policy; version=p0-v4 -->

## sbtd-plugins OMP Runtime Policy

sbtd-plugins owns the OMP runtime adapter for this project. A worker follows the active task record (`.sbtd/tasks/<id>/task.md` or `ai/tasks/<id>/task.md`) and current workflow mode (`default` / `lite` / `strict`), and must not inherit a non-OMP dispatch model.

- Keep planning, implementation, validation, and completion gates distinct; do not treat host configuration as permission to skip a gate.
- One responsibility has one writer and one validation environment has one controller. Independent read-only review does not start a persistent collaboration runtime by default.
- Structural evidence comes from real source code, LSP, and contracts (with optional read-only `ast-grep` or `rg`); never assume legacy third-party graph tools.

## sbtd-plugins Runtime Marker Contract

The Plugin supplies a per-major-turn `sbtd-runtime` machine contract. It contains the Kit revision, Runtime Mode, Policy Profile, Environment Mode, Effective Control State, Route, and Stage. Project Facts imported above remain authoritative.

## Mode-aware SBTD Overlay

Always preserve the imported Root Project Facts and safety baseline. Activate automatic SBTD routing, Book Gates, Skill routing, and delivery gates only when `sbtd-runtime.effective-control-state=active`. In every other control state, retain only the always-on safety, truthfulness, and Project Facts constraints.
