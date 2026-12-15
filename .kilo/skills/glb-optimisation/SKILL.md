---
name: glb-optimisation
description: Use when optimising GLBs with glTF Transform/Meshoptimizer — geometry and mesh optimisation, texture compression, draw-call reduction, instancing, LOD tiers, progressive loading and memory management. Optimisation must never visibly degrade required visual quality.
---

# GLB Optimisation

## Pipeline (as implemented — `scripts/sketchfab-optimize.mjs`)

Dev-only, `@gltf-transform` (NodeIO) with extensions
`EXTMeshoptCompression`, `KHRMaterialsPBRSpecularGlossiness`,
`KHRMaterialsUnlit` (`meshoptimizer` encoder/decoder/simplifier registered).
Transform order per asset: **prune → dedup → flatten → join (static only) →
quantize → meshopt**; optional `:low` tier appends
`simplify({ratio: 0.06, error: 0.01})` targeting ~12–20k tris.
Usage: `node scripts/sketchfab-optimize.mjs <uid>:<dest>[:low] ...`
(e.g. `44ef…:animals/camel`, `1c7e…:monuments/taj-mahal:low`).
Input always `.sketchfab-staging/{uid}.glb`; output always a **single-file
`.glb`** under `public/models/sketchfab/` (the script forces the extension —
a bare dest would emit glTF + external sidecars). Stdout manifest per asset:
`trianglesBefore/After`, `bytes`, `sha256`, tier — record these in the
registry `modifications` string (established convention, e.g. Taj Mahal
24,617,704 → 4,219,308 bytes).

## Quality gate (overrides every size win)

Optimisation must not visibly degrade the required visual quality. High tier
preserves triangles by default (registry norm: "triangles preserved");
decimation is `:low`-tier-only and must be eyeballed in-app before use.
After optimisation: compare manifest tris/bytes/sha256 against registry
records, spot-check bounds unchanged (Blender/Three.js), and render-verify
in the actual biome/explorer. If quality dropped, ship the larger file.

## Geometry / mesh optimisation

- `prune` (unused nodes/meshes/materials/textures), `dedup` (shared
  attributes/materials), `flatten` (node hierarchy), `join` only when the
  document has **no skins and no animations** (joining skinned/animated
  assets breaks them — jaguar skin/animation preserved; skinned clones are
  handled by Blender bake-static exceptions, each documented per-asset).
- `quantize`: position/normal/UV bit-depth trade-off — beware jitter on
  large-world-unit models (Taj Mahal source spans ~215 units): verify
  silhouettes after quantize+meshopt, don't trust the byte count.
- Meshopt compression is lossless for geometry data but requires the
  meshopt decoder at runtime (three's `MeshoptDecoder`); keep registry
  `extensionsUsed` honest (`scripts/inspect-glb.mjs` reports them).

## Texture compression (known limit — do not overclaim)

The installed `@gltf-transform` has no WebP/resize image transforms without
`sharp`, so **texture recompression is not in the current pipeline** —
geometry quantize+meshopt provides the main win. Large texture payloads
remain the documented follow-up (kapok: 177,720,808 → 29,792,032 bytes with
triangles/textures preserved; WebP/KTX2 recompression still pending).
Never report "textures compressed" for a meshopt-only run. If adding
sharp/KTX2 later: cap dimensions per tier, keep sRGB colour space, and
visual-diff close-ups before registering new hashes.

## Draw-call reduction and instancing

- GLB level: prune + dedup + join static meshes → one/few meshes, deduped
  materials (Red Fort precedent: 10 chunks → 1 mesh, 1 material).
- App level (repeated scatter): three `InstancedMesh` with per-instance
  variation — Biomes forest/undergrowth/rocks/grass precedent. Choose
  join for unique hero assets, instancing for repeated vegetation/props;
  never instance stylised proxies over a registered GLB slot.
- Material dedup must respect runtime cloning: `LODModel` clones cached
  scenes; disposing shared cache materials is forbidden (clone-owned PBR
  conversions only).

## LOD and progressive loading

- Registry `lodDistance` + `LODModel` hysteresis: GLB requested when
  camera < `lodDistance`, procedural fallback swapped back beyond
  `lodDistance × 1.25` with full GPU disposal. Procedural tier is instant
  and permanent on error — loading must never blank the scene.
- Explorer tier is separate: subjects needing close-up fidelity
  (≥ ~150k tris / detailed textures) get a dedicated high-detail file for
  `ImmersiveExplorer`; the environment GLB is not stretched into that role
  (see `required-3d-assets.md` explorer-model rule).
- Progressive pattern: `useGLTF` cache + in-tier `Suspense` fallback
  (`LODModel`/`GLBSubject`); prefetch only within threshold — no eager
  loading of all 20 GLBs (kapok alone is ~30 MB / 1.62M tris, gated by the
  largest `lodDistance`).

## Memory management

- Dispose geometry, textures (map/bump/normal/roughness/metalness) and
  clone-owned materials on LOD swap-out/unmount (`LODModel` cleanup).
  Never `close()`/dispose the shared `useGLTF` cache scene.
- Texture memory dominates at high res — count × dimensions is the budget,
  not triangle count. Keep DPR capped (~1.75–2), lazy views code-split.
- Watch aggregate: hero assets (kapok 1.62M tris, monitor 1.31M, Red Fort
  999k) must stay distance-gated by their registry `lodDistance`.

## Verification checklist per optimisation run

1. Manifest: tris before/after, bytes before/after, sha256 (new record).
2. `inspect-glb.mjs` on output: single-file, extensions sane, animations/
   skins preserved where required.
3. Blender or headless Three.js bounds spot-check vs pre-opt (scale bugs
   hide in normalisation — see blender-asset-inspection skill).
4. In-app render in the real biome/explorer at LOD enter/exit distances.
5. Registry + attributions updated with the new hash/size — wrong-hash
   registry entries have happened (handover audit); cross-check file hash.
