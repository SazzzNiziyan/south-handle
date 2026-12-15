# Amazon Animal Audit — Preservation Inventory

**Date:** 2026-12-15 · **Context:** temporary removal of the Amazon Rainforest
runtime environment (rebuild pending). This audit records every Amazon animal
model **before** removal so good assets are preserved for re-integration.

Method: registry (`src/data/sketchfabAssets.ts`), Blender 5.3.1 via Blender MCP,
headless Three.js bounds measurement, and in-browser ImmersiveExplorer captures
(`.sketchfab-staging/qa2-*.png`, `qa3-*.png`, `qa5-anteater.png`).

## A. Available and reusable animals (suitable GLB preserved)

| Animal | Scientific name | GLB path | Size | Triangles | Texture / material quality | Measured world dims | Registration | Explorer | Reuse verdict |
|---|---|---|---:|---:|---|---|---|---|---|
| Jaguar | *Panthera onca* | `public/models/sketchfab/animals/jaguar.glb` | 1,889,608 B | 25,880 | Textured (2 images), skinned + unused animation; previous prune kept normals | 0.83 × 0.74 × 1.33 (true metres) | `animal:jaguar`, targetHeight 0.58, LOD 15, CC-BY Ear.Rodriguez | ✓ verified | **Reusable.** Low tris for close-up — dedicated high-detail explorer asset still desirable |
| Capybara | *Hydrochoerus hydrochaeris* | `public/models/sketchfab/animals/capybara.glb` | 2,150,452 B | 83,522 | Textured (5 parts); **skinned clone rendered exploded — fixed by Blender rest-pose bake (static)** | 192.8 × 314.2 × 460.8 units | `animal:capybara`, targetHeight 0.41, LOD 15, CC-BY artoire | ✓ verified post-bake | **Reusable** |
| Giant anteater | *Myrmecophaga tridactyla* | `public/models/sketchfab/animals/anteater.glb` | 631,424 B | 112,800 | Textured 1024²; KHR_materials_unlit → runtime PBR conversion; **normals were dropped by prune() (black renders) — restored by no-prune re-optimise** | 5.26 × 3.42 × 2.11 units | `animal:anteater`, targetHeight 0.49, LOD 15, CC-BY gustavo.adam | ✓ verified (lit/textured after fix) | **Reusable with caveat** — creator describes it as stylized; realistic replacement preferred long-term |
| Toco toucan | *Ramphastos toco* | `public/models/sketchfab/animals/toucan.glb` | 1,552,360 B | 18,958 | Textured; skinned original mis-framed — **fixed by Blender rest-pose bake**; flying pose | 1.89 × 1.56 × 2.35 units | `animal:toucan`, length-fit 0.55, LOD 15, CC-BY sevketkabatas6153 | ✓ verified post-bake | **Reusable** (low tris; flying pose) |
| Black caiman (substitute for spectacled caiman) | *Melanosuchus niger* (data species is *Caiman crocodilus*) | `public/models/sketchfab/animals/caiman.glb` | 6,920,896 B | 601,097 | Photogrammetry, 2 tile textures; Blender world-bake fixed rotated-node bounds | 1168 × 223 × 327 units | `animal:caiman`, length-fit 2.2, LOD 16, **CC0** darwinmuseum.ru | ✓ verified | **Reusable as substitute species** (Amazonian apex crocodilian; exact spectacled-caiman model still desirable — see B) |

All five GLBs **stay in `public/models/sketchfab/animals/`** with their registry
entries, attribution rows, dimensions/targets and explorer compatibility intact
for the rebuilt environment. Raw originals/backups are in
`.sketchfab-staging/blender-work/` (`capybara-raw-backup.glb`,
`anteater-baked.glb` rejected-bake, `toucan-raw-backup.glb`,
`caiman-raw-backup.glb`).

## B. Missing or unsuitable animal models

No substitute/procedural replacements will be generated. Procedural sphere-based
fallbacks in `AnimalModels.tsx` are **not** acceptable final models (they remain
in the shared file, dormant, only as instantive placeholder tier if ever wired).

| Animal | Scientific name | Reason missing / unsuitable | Required quality | Suggested search terms |
|---|---|---|---|---|
| Brown-throated sloth | *Bradypus variegatus* | No GLB — procedural spheres only. Sketchfab hits: NC specimen scans + stuffed toy | Realistic medium-detail, fur texture | `three-toed sloth`, `Bradypus variegatus 3d model`, `sloth photogrammetry` |
| South American tapir | *Tapirus terrestris* | No GLB — procedural spheres only. Hits were Minecraft/toy/NC/skull | Realistic medium-detail | `Brazilian tapir`, `Tapirus terrestris 3d model`, `tapir photogrammetry` |
| Howler monkey | *Alouatta* spp. | No GLB — procedural spheres only. 846-face Poly model + skull scans only | Realistic medium-detail | `red howler monkey`, `Alouatta 3d model`, `howler monkey photogrammetry` |
| Scarlet macaw | *Ara macao* | No usable GLB. **fudailshajahan "Realistic Parrot" rejected 2026-12-15: renders untextured white in-browser (5 UV sets don't map), mis-frames.** wattinstitution blue-and-gold macaw rejected: taxidermy mount merged with display stand + wrong species | Realistic medium-detail, feather texture | `scarlet macaw`, `Ara macao 3d model`, `macaw parrot photogrammetry` |
| Green anaconda | *Eunectes murinus* | No integrated GLB — procedural tube. Candidate cenkerturhan1 (1.49M faces) **deferred**: pattern reads reticulated python + 178 MB GLB | Realistic medium-detail, scale texture | `green anaconda`, `Eunectes murinus 3d`, `anaconda snake scan` |
| Poison dart frog | Dendrobatidae (data: poison dart frog) | No GLB — procedural spheres. 228k-face CC-BY hit **previously audited and rejected** (sandstone 3D-print file) | Realistic medium-detail, skin texture | `poison dart frog`, `strawberry poison frog 3d scan`, `Dendrobatidae photogrammetry` |
| Pink river dolphin (boto) | *Inia geoffrensis* | GLB exists (`animal:dolphin`, 148,192 B, 30,114 tris, length-fit 1.9) but **vertex-coloured only — no image textures, flat pink**. Unsuitable for realistic close-up | Realistic medium-detail **textured** skin | `boto dolphin`, `Inia geoffrensis 3d model`, `pink river dolphin textured` |
| Spectacled caiman (exact species) | *Caiman crocodilus* | Black-caiman substitute integrated (see A); exact-species model still missing (optional upgrade) | Realistic medium-detail | `spectacled caiman`, `Caiman crocodilus 3d model` |

**Counts:** 12 intended Amazon animals → **5 available/reusable (1 caveated
substitute, 1 stylized-caveat)** → **7 missing-or-unsuitable** (+1 optional
exact-species upgrade). Please supply Sketchfab links for the B rows
individually; each will be licence-checked, Blender-inspected, optimised and
explorer-verified before integration. No downloads were made for B rows during
this cleanup.

## Preservation mechanics (applied with the removal)

- Animal GLBs + registry entries (`animal:jaguar|capybara|anteater|dolphin|toucan|caiman`)
  retained untouched in `public/models/sketchfab/animals/` +
  `src/data/sketchfabAssets.ts` (environment tag `amazon` retained for the rebuild).
- Species metadata retained in `src/data/wildlife.ts` (`AMAZON_ANIMALS*`, `ALL_AMAZON_ANIMALS`).
- `AnimalModels.tsx` kept whole (shared Sahara+Amazon file; Amazon procedural
  inners become unreachable dormant tiers, GLB LOD path unchanged).
- `ImmersiveExplorer` untouched; preserved animals remain explorer-compatible
  (subject = `{ asset, fallback }` via `speciesSubject`).
- Amazon plant GLBs (kapok 29.8 MB, water lily, mahogany) archived to
  `.sketchfab-staging/archive-amazon-2026-12-15/plants/` with registry entries
  removed; attribution rows retained.
