# SOLARIS — Kilo agent instructions

SOLARIS is a React 19 + TypeScript (strict) + Vite 7 SPA with Three.js r179 /
React Three Fiber 9 / Drei 10 (`south-handle` repo, default branch `primary`).
Kilo is the primary development agent. These rules, the project skills, and
`.kilo/kilo.jsonc` permissions form the safety boundary — follow all three.

## Project skills (load the relevant one before working)

| Skill | When |
|---|---|
| `.kilo/skills/solaris-architecture/` | Any code change: components, views/environments, registry, scene loading, navigation, conventions, build verification |
| `.kilo/skills/blender-asset-inspection/` | GLB verification/repair/export via Blender MCP |
| `.kilo/skills/realistic-3d-environment-design/` | Vegetation, terrain, rivers, wildlife, lighting, materials — realistic quality bar |
| `.kilo/skills/glb-optimisation/` | glTF Transform/Meshoptimizer pipeline, LOD, progressive loading, memory |
| `.kilo/skills/sketchfab-asset-verification/` | **Any** Sketchfab discovery/download/licence/attribution work |

## MCP servers

- **blender** (local, `uvx mcp-for-blender`, Blender 5.3.1 + addon 2.7 on
  `localhost:9876`): existing installation — reuse it, never reinstall
  unnecessarily. Verify read-only first (`get_addon_status`, `get_scene_info`)
  before any work; run code only on copies of staged GLBs, never modify the
  user's open scene without explicit instruction. Tools include
  `get_scene_info`, `execute_blender_code`, `look`, asset search/import.
- **context7** (remote `https://mcp.context7.com/mcp`): use for current docs
  whenever working with Three.js, React Three Fiber, Drei, glTF Transform,
  Meshoptimizer, TypeScript, or Vite — `resolve-library-id` first, then
  `query-docs`. Prefer Context7 over guessing APIs (R3F 9 / Drei 10 /
  three r179 specifics change often).

## Sketchfab credentials — hard isolation rules

- The credential lives **only** in Windows Credential Manager, held by the
  local sketchfab-ops service (`C:\Users\as319\.config\kilo-secure\sketchfab-ops\`,
  `127.0.0.1:8917`): `GET /health`, `POST /search|/model|/download` — nothing else.
- **Never** read, print, copy, echo, debug, commit, or configure the API
  key/token. Never read `.env.local` (it contains no value by design) or the
  service/vault directory. Never add the credential to Kilo config, docs,
  skills, issues, or PRs. `scripts/prep-check.ps1` and the `sketchfab-*.mjs`
  scripts already go through the service — keep it that way; start the
  service with its `start-service.ps1` if it is down (approval-gated).
- Licence gate: **CC0 / CC BY only**, unless the user explicitly approves
  another licence in the conversation (record exceptions in
  `docs/asset-attributions.md`). Every integrated asset needs registry entry
  + attribution row + in-app credit, all agreeing by SHA-256.
- Realistic quality bar: no primitive/low-poly/cartoon substitutes for
  realistic slots, whatever the licence (`docs/required-3d-assets.md` is the
  slot inventory). Production asset replacement always needs user approval.

## Standard workflows

- **Code:** follow file-local style; verification = `npm run build`
  (strict `tsc -b` + Vite) + browser smoke-test of the affected view. There
  is no test/lint script — never claim tests pass.
- **New GLB:** discover (service) → licence/downloadability verify →
  fetch to `.sketchfab-staging/` → Blender inspection → optimise
  (`scripts/sketchfab-optimize.mjs`) → approval → registry + attribution →
  verify inside the real biome/explorer.
- **GitHub:** inspect freely (`git status/log/diff/branch`, `gh pr list/view/diff`,
  `gh repo view`). Prepare reviews by reading diffs and checking mergeability
  read-only. **Never auto-merge, delete branches, push, or rewrite history** —
  merges/pushes/commits/branch deletion are approval-gated. After any
  integration the user performs, re-run `npm run build`.
- **Local testing** (`npm run dev/build/preview`, `node scripts/*`,
  `prep-check.ps1`) is pre-approved by project permissions.

## Approval gates (configured in `.kilo/kilo.jsonc` — do not weaken silently)

Ask first: production asset replacement (`public/models/sketchfab/**`,
registry, attributions), destructive file operations, git merge/push/commit/
checkout/branch-delete/reset/clean, dependency installs/upgrades/publishes
(`package.json` edits), external publishing, and any credential/security
configuration change (including starting/migrating the Sketchfab service).
Denied outright: reading `.env.local`, the kilo-secure service directory,
or any command referencing the Sketchfab token variables.

Standing constraints: do not delete existing assets or staging evidence,
do not modify production environments, and do not overwrite working
configurations (`.vscode/mcp.json`, Vite/TS configs, pipeline scripts)
without explicit instruction.
