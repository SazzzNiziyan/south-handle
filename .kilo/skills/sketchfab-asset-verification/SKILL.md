---
name: sketchfab-asset-verification
description: Use for any Sketchfab discovery, licence/downloadability verification, download, staging, attribution or integration work. Credentials are isolated in a local service outside the workspace — never read, print, copy or expose them. CC0/CC BY only unless the user explicitly approves another licence.
---

# Sketchfab Asset Verification

## HARD RULES — credential isolation (absolute, no exceptions)

- The Sketchfab credential lives **only** in Windows Credential Manager
  (targets `SOLARIS_SKETCHFAB_API_TOKEN` / `SOLARIS_SKETCHFAB_ACCESS_TOKEN`),
  held by the local **sketchfab-ops service** at
  `C:\Users\as319\.config\kilo-secure\sketchfab-ops\` (localhost
  `http://127.0.0.1:8917`). It is never in Kilo config, skills, docs, or
  workspace files: `.env.local` contains **no value** (comment only).
- Never read, display, print, copy, echo, debug-print, or commit the
  credential. Never run commands that reveal it (no `Get-Content .env.local`,
  no env dumps, no auth-header echo). Never add it to Kilo configuration.
  Git-ignore status alone is **not** protection — the isolation above is.
- Kilo project permissions deny reads of `.env.local` and the service
  directory. If a tool asks/tries to read them, stop and report instead.
- Scripts reach Sketchfab **only** through the service's allowlisted
  operations (`GET /health`, `POST /search`, `POST /model`, `POST /download`).
  There is no shell/env/proxy endpoint by design. If the service is down:
  start it with `start-service.ps1` in the service folder — never fall back
  to credential files or environment variables. Service details, rotation
  and its same-user limitation are documented in that folder's `README.md`.

## Licence gate (before any download)

Accept **CC0 / CC BY only** (labels: `CC0 Public Domain`, `CC Attribution*`),
unless the user **explicitly approves another licence in the conversation**
(record the exception in `docs/asset-attributions.md` — Red Fort Meshy
CC-BY-by-explicit-request precedent, including its earlier rejection note).
Reject: NC (`NonCommercial`), ND (`NoDerivatives`), Sketchfab Standard /
non-downloadable (403 on download), and any NC-SA/ND wording variants the
fetch script's regex (`noncommercial|noderivs|no derivatives`) might miss —
check the label yourself. A usable licence on the *wrong subject* is still
a reject (taxidermy/cartoon/potted-seedling precedents).

## Discovery

- `node scripts/sketchfab-discover.mjs "<terms>"` (via service `/search`;
  downloadable-only, sorted by likes). Output: uid, name, creator,
  `isDownloadable`, licence label/URL, viewerUrl, vertex/face counts,
  thumbnail. Screen thumbnails visually — reject stylised/cartoon/wrong-form
  candidates at this stage (rainbow-cartoon toucan precedent).
- Cross-check counts against need: explorer-tier subjects need real detail
  (≥ ~150k tris or equivalently detailed textures — see
  `docs/required-3d-assets.md`); a low-poly CC0 model is still a reject for
  a realistic slot.

## Verification (all must pass, in order)

1. **Licence:** `node scripts/sketchfab-inspect.mjs <uid>` (via service
   `/model` + `/download`) — record `license`, `licenseUrl`, creator,
   `isDownloadable`, face/vertex/animation counts. Download descriptor must
   return 200 with a GLB size (URLs are never printed by the scripts).
2. **Geometry/textures:** `node scripts/sketchfab-fetch.mjs <uid>` stages
   `.sketchfab-staging/{uid}.glb` with SHA-256/size manifest (it re-checks
   licence + downloadability and refuses blocked licences).
   `node scripts/inspect-glb.mjs` + Blender MCP inspection per the
   blender-asset-inspection skill (bounds, UVs, materials, real-world
   proportions vs the scale-audit table).
3. **Visual:** thumbnail + in-Blender + in-app biome/explorer renders.
   Washed-white or exploded renders fail verification (macaw/capybara
   precedents) — fix only via documented Blender repair or reject.

## Staging, optimisation, integration

- Raw downloads stay in git-ignored `.sketchfab-staging/`; keep rejection
  evidence and Blender backups (`blender-work/*-raw-backup.glb`). Never
  delete staging assets without user approval.
- Optimise with `scripts/sketchfab-optimize.mjs <uid>:<dest>[:low]`
  (glb-optimisation skill) into `public/models/sketchfab/{animals,plants,monuments}/`.
- **Approval before production integration:** present licence, download
  proof, Blender dims/textures, tri counts and visuals; integrate only
  after explicit user approval (production asset replacement is an
  approval-gated operation in Kilo permissions).

## Attribution (three places must agree — verify by SHA-256)

1. Registry entry in `src/data/sketchfabAssets.ts` (creator, sourceUrl,
   license + licenseUrl, environment, sha256, sizeBytes, faceCount,
   lodDistance, targetHeight/fitMode, modifications before/after record).
2. Row in `docs/asset-attributions.md` (key, title, creator, licence,
   source URL, local path, bytes, sha256). A past handover error pointed a
   row at a staging backup instead of the shipped file — always re-hash
   the `public/` file and match it.
3. In-app credit line (registry-driven in Biomes/ImmersiveExplorer:
   title + creator + licence + source link). CC BY assets must never ship
   without all three.

## Service operations reference

| Op | Script use |
|---|---|
| `GET /health` | `keyConfigured` + `credentialKind` only — safe to poll (`scripts/prep-check.ps1`) |
| `POST /search` | discover (allowlisted params: type/q/downloadable/sort_by/count/cursor) |
| `POST /model` | inspect/fetch metadata + licence (`/v3/models/{uid}`) |
| `POST /download` | descriptor (`/v3/models/{uid}/download`); script streams GLB, never prints URL |

Start/stop: `start-service.ps1` / `stop-service.ps1` in
`C:\Users\as319\.config\kilo-secure\sketchfab-ops\`. Rotation and the
honest same-user limitation live in that folder's `README.md` — read it
before proposing credential changes; credential/security changes always
need user approval.
