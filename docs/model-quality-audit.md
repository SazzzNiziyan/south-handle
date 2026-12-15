# SOLARIS — 3D Model Quality Audit (2026-12-15)

Website-wide audit of every GLB and procedural 3D model, performed in browser
(actual display sizes) + Blender/Three.js measurement. Companion inventories:
`docs/required-3d-assets.md` (missing-model requirements),
`docs/amazon-animal-audit.md` (Amazon animal preservation).

> **Stacking addendum (2026-12-15, PR #10 integration):** this audit landed on
> `feat/model-quality-improvement` after #11 removed the Amazon explorer from
> `primary`. The combined branch restores the Amazon environment with the
> quality-improvement GLBs (tapir, anaconda, frog, macaw, scorpion registered;
> kapok/water-lily/dolphin repaired), so totals above describe the audit as
> originally performed on #9. Scorpion is no longer disabled (real GLB);
> Humayun's Tomb GLB is preserved Git-tracked at
> `archive/models/humayuns-tomb-photosphere.glb`, unregistered.

**Totals:** 20 GLB assets measured · ~55 procedural model types catalogued ·
**1 GLB withdrawn** (photosphere sphere) · **4 subjects disabled** (3 Sahara
animals + grasses subject, procedural-only) · **14 monument subjects disabled**
(13 procedural-only + Humayun's, GLB-subjects remain) · **distance-based model
switching removed entirely** (one selected GLB per subject at every camera
distance; see Addendum) · **0 replacements downloaded**
(no new assets were fetched in this audit; replacements await user links).

## Action table

| Model | Environment | Existing Quality | Action | Replacement | Verification |
|---|---|---|---|---|---|
| Humayun's Tomb (bryanwhitney GLB) | India | **Unsuitable**: 360° photosphere — single equal-axis sphere mesh (88.66³, Blender-verified) with equirectangular texture; renders as reflective ball | **Withdrawn** (archived, registry entry removed) | None yet — user link required | Explorer before/after; procedural fallback no longer reachable (subject disabled) |
| 13 procedural-only monuments (India Gate, Agra Fort, Hawa Mahal, Amber Fort, City Palace, Gateway, CSMT, 2× ghats, Kashi, 2× imambaras, Rumi Darwaza) | India | **Low**: box/lathe/cone primitives (e.g. India Gate = brick-textured box arch, cropped in explorer) | **Disabled** — removed from globe markers, monument list, city lists (data + `MonumentModels` code preserved dormant) | None yet — user links required per monument | India picker now lists only the 4 GLB monuments; screenshot verified |
| Addax, Dorcas gazelle, Desert scorpion (procedural animals) | Sahara | **Low**: sphere/capsule constructs, visible at home distance | **Disabled** — removed from scene placements, picker, mobile chips (Species data + `AnimalModels` code preserved) | None yet — user links required | Sahara home screenshot: subjects gone; picker shows Camel/Fennec/Monitor only |
| Desert grasses subject (`GrassMarker`) | Sahara | **Low**: cone-blade tufts as a clickable subject | **Disabled** as subject (marker group removed); terrain tuft dressing retained (see Retained) | Realistic tuft/shrub GLB desirable | Picker no longer lists grasses; screenshot verified |
| Camel, fennec, monitor, date palm, tamarisk, acacia (GLBs) | Sahara | **Good GLBs, poor display**: primitive procedural tiers were what users saw at home distance | **Distance-based switching removed** (see Addendum): each subject renders its one GLB at every distance; procedural versions render only when no GLB is configured or a GLB fails to load. Also added missing `assetKey`s (1 palm, 1 tamarisk placement) so those instances use GLBs too | Existing GLBs (no downloads) | Sahara home screenshot: textured camel, palms, flowering tamarisk all GLB-tier; camel identical at far/close |

## GLB inventory (measured: tris / textures / bounds)

| Asset | Tris | Textures | Quality verdict |
|---|---:|---:|---|
| jaguar | 25,878 | 2 | Good; textured, skinned. Low tris for close-up explorer (noted, retained) |
| camel | 23,156 | 1 | Good; textured. Retained |
| capybara | 83,522 | 3 | Good (Blender-baked static in PR #7) |
| anteater | 112,800 | 1 | Usable; creator-described stylized, normals restored in PR #7 |
| fennec | 58,404 | 1 | Good; smooth-stylized but textured/detailed |
| dolphin | 30,114 | **0** | **Unsuitable texture**: flat vertex colours only. Retained in registry (geometry correct, length-fit applied) but flagged — textured replacement required (see required-3d-assets AMZ-ANI-11). Not disabled: it is the only boto model and reads correctly as a pink dolphin silhouette at river distance |
| toucan | 18,958 | 2 | Good for size; baked static, flying pose |
| caiman (black caiman CC0) | 601,097 | 2 | Excellent photogrammetry |
| monitor | 1,312,088 | 3 | Detailed textured; species unverified (noted at integration) |
| taj-mahal | 308,442 | **0** | Geometry genuinely detailed (verified in explorer); flat white vertex-colour materials — marble reads correctly, retained with material limitation noted |
| red-fort | 999,290 | 3 | Detailed textured Meshy model (user-confirmed keep; human-authored replacement still required) |
| qutub-minar | 17,970 | **0** | Low tris + vertex colours; tower silhouette correct at distance, flat in explorer close-up. Retained (only Qutub model); higher-detail replacement desirable |
| lotus-temple | 362,352 | 1 | Good |
| humayuns-tomb | 39,600 | 1 | **Withdrawn** (photosphere sphere, above) |
| date-palm | 373,607 | 18 | Excellent (PlantCatalog HD) |
| tamarisk | 209,398 | 16 | Excellent (PlantCatalog HD) |
| acacia | 8,123 | 6 | Low tris but leaf-card textured; umbrella silhouette correct — retained (verified visually; higher-detail explorer asset desirable) |
| kapok | 1,622,318 | 9 | Excellent geometry/textures in file; renders washed-white in browser (runtime material issue, tracked separately) |
| water-lily | 183,069 | 0 | Vertex-coloured pads; reads fine at river distance, retained |
| mahogany | 356,736 | 4 | Good (Blender-verified at integration) |

All 20 GLBs: normals present (0 missing after PR #7 fixes), no sphere-source
meshes remain (full-name scan), bounds sane.

## Procedural models — catalogue & disposition

- **Animals (`AnimalModels.tsx`, sphere/capsule constructs):** Sahara inners
  render only when no GLB is configured or a GLB fails to load (camel/fennec/
  monitor always render their GLBs); addax/gazelle/scorpion inners now
  unreachable — subjects disabled. Amazon inners (12 kinds) — **deferred**:
  the Amazon environment is being removed wholesale on the sibling
  `feat/amazon-cleanup` branch; touching it here would diverge. Amazon GLB
  subjects on primary (jaguar/capybara/anteater/dolphin/toucan/caiman/kapok/
  lily/mahogany) are inventoried above and likewise always render their GLB
  at any distance on this branch; procedural-only Amazon animals remain
  single-model (no switching) until that branch lands.
- **Monuments (`MonumentModels.tsx`, 13 primitive kinds):** sole models for the
  13 disabled monuments (now unreachable); fallbacks for the 4 GLB monuments
  render only on GLB load error (nothing is shown while a GLB loads).
- **Sahara vegetation/terrain:** Palm (chained-frond planes), Acacia/Tamarisk
  (displaced-canopy blobs w/ leaf cards), GrassMarker (disabled as subject).
  All GLB-backed placements render their GLB at every distance; procedural
  versions render only when no GLB is configured or loading fails.
- **Retained environmental dressing (intentional):** Sahara rock scatter
  (texture-mapped displaced icosahedrons — read as dark boulders at terrain
  scale), oasis pool (textured disc), instanced grass tufts, terrain canvas
  textures. These are terrain dressing, not subjects; upgrading them needs
  Poly Haven PBR assets (tracked in required-3d-assets GEO-02/06).
- **Solar system (`SolarSystem.tsx`/`Spacecraft.tsx`):** texture-mapped planet
  spheres (NASA-style maps) — retained: real planets *are* textured spheres at
  orbital distance; spacecraft are sub-pixel at home view. No primitive-styled
  subjects found.
- **Earth globe:** textured sphere + markers — retained (same rationale).

## Performance notes

With distance switching deleted, Sahara loads ~15 MB of GLBs at home view
(camel 1.3 MB, fennec 1.1 MB, monitor 9.3 MB/1.31M tris, palms/tamarisk/
acacia ~22 MB combined) — Sahara is a single lightweight scene; the monitor
is the heaviest single asset and now loads with the environment instead of
on approach. No other perf changes; disabling 17 subjects reduces
steady-state draw calls. Always-render trade-off applies scene-wide (see
Addendum).

## Still requiring replacement models (user links needed)

13 monuments (incl. Humayun's Tomb), addax, dorcas gazelle, desert scorpion,
desert grasses/shrubs subject, textured pink river dolphin — full requirements
and search terms in `docs/required-3d-assets.md` / `docs/amazon-animal-audit.md`.
Amazon procedural tiers are handled by the sibling cleanup branch, not here.

## Addendum (2026-12-15): distance-based model switching removed entirely

Final architecture (superseding the earlier LOD-distance approach): the
distance-based selection system is **deleted**, not retuned. No
low/medium/high-poly switching exists anywhere in the runtime.

- `LODModel.tsx` rewritten: when a registry asset exists the subject ALWAYS
  renders its one selected GLB (no camera-distance gate, no hysteresis, no
  procedural placeholder while loading — Suspense renders nothing until the
  GLB arrives). Procedural `children` render only when no GLB asset exists,
  or on GLB load error. Normalization, shadows, unlit→PBR conversion, and
  GPU disposal unchanged. Preload via `useGLTF.preload` retained.
- `lodDistance` removed from the registry interface and all 19 entries.
- Grep classification after removal: `LODModel` name/comments only;
  `minDistance`/`maxDistance` are OrbitControls camera limits (normal camera
  behavior, retained); stale LOD comments in registry/Biomes updated;
  offline `scripts/sketchfab-optimize.mjs` `:low` decimation option remains
  as pipeline tooling (no runtime asset uses a low tier).
- Runtime proof (browser): Sahara home (far) already fetches and renders
  camel/fennec/monitor/date-palm/tamarisk/acacia GLBs; camel close-up shows
  the identical GLB (same saddle/textures). Amazon home fetches all 9 Amazon
  GLBs immediately (kapok 343 ms local). Headless rAF measured 165 fps in
  both Sahara and Amazon (indicative only — headless is uncapped).
- Performance trade-off (accepted per requirement): hero GLBs (e.g. kapok
  29.8 MB / 1.62M tris, monitor 9.3 MB / 1.31M tris) now load/render whenever
  their environment is open, regardless of camera distance. Frustum culling,
  meshopt compression, and disposal on unmount are unchanged.
