---
name: blender-asset-inspection
description: Use when inspecting, verifying, repairing or exporting GLB/Blender assets — geometry, materials, UVs, textures, real-world scale and proportions, Blender MCP workflows, safe staging and export procedures.
---

# Blender Asset Inspection

## Connection (reuse the existing installation — never reinstall blindly)

- Blender **5.3.1** (Microsoft Store install:
  `C:\Program Files\WindowsApps\BlenderFoundation.Blender_5.3.1.0_x64__ppwjx1n5r4v9t\Blender\blender.exe`;
  `scripts/find-blender.ps1` does not search WindowsApps — check the running
  process instead). The stale `Program Files\Blender Foundation\Blender 4.2/4.3`
  folders contain no `blender.exe` and are not used.
- MCP addon **2.7** (protocol 20) listens on `localhost:9876`. Kilo server
  `blender` = `C:\Users\as319\.local\bin\uvx.exe mcp-for-blender` (global +
  project `.kilo/kilo.jsonc`). VS Code `.vscode/mcp.json` uses bare
  `blender-mcp` (legacy name, PATH-dependent) — Kilo's config is authoritative.
- **Verify read-only first, every session:** `get_addon_status` (version,
  `up_to_date`, protocol match) then `get_scene_info`. If the addon protocol
  lags the server, update via the addon's own update path — do not hand-swap
  binaries. (Historical note in `docs/required-3d-assets.md` §3: an older
  build lacked `get_addon_status`; the current build has it — check, don't assume.)
- The user's open Blender scene is live state: default to read-only probes.
  `execute_blender_code` runs arbitrary Python in that scene — only run it on
  imported **copies** of staged files, clean up temp objects afterwards, and
  never save over the user's scene unless explicitly asked.

## GLB inspection workflow

1. Stage the candidate in `.sketchfab-staging/{uid}.glb` (never inspect the
   only copy). Run `node scripts/inspect-glb.mjs` — bounds (from VEC3 accessor
   min/max; caveat: node transforms are *not* applied, so cross-check in
   Blender/Three.js), triangle estimate, node/mesh/material/texture/animation
   counts and names, image mime types, `extensionsUsed`.
2. Import a copy in Blender via MCP: world bounds per mesh and overall,
   mesh/material/UV/texture enumeration, skins/animations presence.
3. Visual check: thumbnail first (reject obvious mismatches), then
   `look`/screenshots at multiple angles in Blender and later in-app.

## Verification checklists

- **Geometry:** per-mesh and total triangles (registry `faceCount` is
  post-optimisation); degenerate/flat geometry detection — a 1.49×0.056×0.087
  "tree" (extreme aspect, ~zero thickness) is a broken ribbon, reject it
  (withdrawn acacia precedent). Check for non-manifold/exploded skinned
  clones (capybara precedent: bake rest pose — below).
- **Materials:** PBR vs `KHR_materials_unlit` (runtime converts to lit PBR in
  LODModel — acceptable, note it); pure-white `(1,1,1)` materials with no
  texture/UVs render blank white (Qutub Minar precedent — repaired by baking
  warm sandstone vertex colours onto Principled Base Color in Blender);
  material count/names; single-material chunks joined only when safe.
- **UVs:** every textured mesh needs a usable UV layer. Missing/mismatched
  UV sets that break three.js GLTFLoader mapping = reject or repair
  (macaw precedent: 5 UV-set materials rendered untextured white in-browser).
  Textures intact in Blender but washed-white in browser = runtime
  material/lighting bug (kapok) — investigate the app side, don't re-export
  blindly.
- **Textures:** embedded images only (single-file `.glb`); count, mime,
  resolution sanity; vertex-colour-only sources are acceptable only if they
  read realistic at their viewing distance (dolphin, Qutub precedents —
  record the limit).
- **Real-world scale:** measure authored world bounds (metres). Compare with
  the species/subject's real dimensions (`docs/required-3d-assets.md` §2
  audit table is the baseline). Registry fitting: camel anchor = 0.823 world
  units per real metre — `targetHeight = real size × 0.823` for height-fit;
  use `fitMode:'length'` when height-fit distorts (dolphin, monitor, toucan)
  and `'width'` for flat assets (water lily). A wrong `fitMode` is a bigger
  defect than a slightly wrong `targetHeight`.
- **Proportions:** cross-check against an already-correct anchor of similar
  class (jaguar was ×1.55 inflated vs camel — root cause was registry
  `targetHeight` 1.15 fitted to a true-scale 0.74 m model, plus a fixed-Y
  grounding bug). Verify grounding uses terrain height (`groundAt`), not
  fixed Y — floating/sinking is the most common placement defect.

## Blender MCP workflows (safe patterns)

- Read-only: `get_addon_status`, `get_scene_info`, `look` (visual QA).
- On copies only: import staged GLB → inspect → `execute_blender_code` for
  measured reports (bounds, UV/texture/material inventories) → delete temp
  objects. Print only measurements; keep the user's scene untouched.
- **Bake when source transforms corrupt runtime bounds:** source node
  rotations/skins can make Three.js `Box3.setFromObject` overestimate
  (caiman, capybara, toucan precedents). Fix in Blender by baking evaluated
  world transforms to identity nodes, grounded/centred, then re-export —
  afterwards Three.js bounds must match Blender vertex extents exactly.
- Skinned clones rendering exploded = bind-matrix corruption: bake rest pose
  to static meshes (document dropped animation; it was never played).

## Safe staging and export

- Work in `.sketchfab-staging/` (git-ignored); keep a raw backup before any
  repair (`.sketchfab-staging/blender-work/*-raw-backup.glb` convention).
  Never delete staging candidates/backups without user approval — they are
  the rejection/revert evidence.
- Blender repairs export back **to staging only**. Promotion to
  `public/models/sketchfab/...` happens exclusively through
  `scripts/sketchfab-optimize.mjs` (single-file `.glb` enforced), after
  which SHA-256/size/triangles go into the registry + attributions doc.
- Final gate: render-verify inside the actual biome/explorer in the running
  app (bounds, textures, grounding) before calling an asset integrated.
  Production asset replacement always needs user approval.
