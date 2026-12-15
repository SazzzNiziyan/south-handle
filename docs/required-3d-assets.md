# SOLARIS — Required 3D Assets Inventory

**Date:** 2026-12-15 · **Branch:** `feat/sketchfab-3d-assets` · **Status:** awaiting user-supplied model links

This document is the complete list of 3D models SOLARIS needs found, replaced, or
upgraded. It was produced by auditing the running application (React + TS + Vite 7,
Three.js 0.179.1, R3F 9.3, Drei 10.7), every registered GLB (measured in Blender 5.3.1
via Blender MCP and in headless Three.js), and in-browser screenshots of all three
explorers. **No new models were generated and no low-poly substitutes were integrated.**

## How to supply a model

For any row below, paste a direct link (Sketchfab model page, Poly Haven asset page,
or another permitted source). For each link I will, in order:

1. verify licence (CC0 / CC-BY only; NC, ND, Standard/non-downloadable = rejected),
2. verify it is downloadable through the official Sketchfab Download API,
3. inspect it in Blender (geometry, UVs, textures, materials, real-world bounds),
4. optimise (Octahedral → prune/dedup/flatten/join/quantize/Meshopt; Draco/KTX2 if useful),
5. register it in `src/data/sketchfabAssets.ts`, record attribution in
   `docs/asset-attributions.md`, and test it **inside the actual biome**.

Quality bar for every row: realistic PBR materials and natural proportions.
Ellipsoid-blob trees, primitive-shape animals/monuments, cartoon/stylised models and
explicitly low-poly models are rejected regardless of licence. Polygon count alone is
not quality — the model must genuinely look like the real subject.

---

## 1 · Headline counts

| Scope | Clickable subjects | GLB integrated & usable | GLB integrated but defective | Completely missing (no GLB) |
|---|---:|---:|---:|---:|
| Sahara animals | 6 | 2 (camel, fennec — rescale/explorer pending) | 0 | 4 |
| Sahara vegetation | 4 plant subjects + grasses | 2 (date palm, tamarisk) | 1 (acacia — withdrawn, see §3) | 2 (doum palm, grasses upgrade) |
| Amazon animals | 12 | 0 fully clean | 4 (jaguar, capybara, anteater, dolphin — all need rescale; dolphin + anteater ideally replaced) | 8 |
| Amazon trees | 9 distinct species (target) | 1 (kapok — runtime texture washout to fix) | 0 | 8 |
| Amazon accents (heliconia, orchid) | 2 | 0 | 0 | 2 |
| India monuments | 18 | 4 (Taj, Humayun, Lotus, Qutub) | 1 (Red Fort — Meshy AI exception, replace) | 13 |

**Brand-new environment models required: 39 asset slots** (37 missing + acacia
replacement + Red Fort replacement). **Separate high-detail explorer models required:
minimum 7** for subjects already integrated below ~150k tris (jaguar, camel, dolphin,
capybara, anteater, fennec, Qutub Minar), plus one per newly supplied model whose
optimised environment version lands under ~150k tris / lacks close-up texture detail.

Existing pipeline preserved: `LODModel` (single-model wrapper: selected GLB at
every distance since the 2026-12-15 quality audit removed distance switching;
ground-normalisation, shadow/material conversion, GPU disposal) and
`ImmersiveExplorer` (full-screen stage, `normalizeForStage` max-dimension fit,
orbit/zoom/pan, panels, browser-history integration) are kept as-is; the explorer
currently reuses the environment GLB — rows flagged *Explorer: separate* need a
dedicated higher-detail file registered as `explorerPath`.

---

## 2 · Measured scale audit (all integrated GLBs)

World bounds measured identically in Blender (glTF import) and Three.js
(`Box3.setFromObject` on the parsed scene). "Post-scale" = what `LODModel`
height/width-fit produces in the scene today vs its registry `targetHeight`.

| Asset | Raw world size (X×Y×Z) | Registry target | Post-scale size | Verdict |
|---|---|---|---|---|
| jaguar | 0.83 × 0.74 × 1.33 | height 1.15 | 1.29 × 1.15 × 2.06 | **Inflated ×1.55** (see §3) |
| camel | 2.86 × 2.31 × 0.87 | height 1.9 | 2.35 × 1.90 × 0.71 | OK (true-metre ×0.82) |
| capybara | 193 × 279 × 488 | height 1.0 | 0.69 × 1.00 × 1.75 | Too tall (real shoulder ≈0.5 m) |
| anteater | 5.33 × 2.24 × 1.16 | height 1.15 | 2.73 × 1.15 × 0.59 | Too long — longer than the jaguar |
| fennec | 99 × 130 × 222 | height 1.0 | 0.76 × 1.00 × 1.70 | Too big (real ≈0.35 long) |
| dolphin | 69 × 52 × 219 | height 1.1 | 1.46 × 1.10 × **4.67** | **Grossly long** — height-fit wrong axis |
| date palm | 6.99 × 13.93 × 7.08 | height 3.4 | 1.71 × 3.40 × 1.73 | OK, crown narrow |
| tamarisk | 5.32 × 4.38 × 4.96 | height 2.2 | 2.67 × 2.20 × 2.49 | OK |
| kapok | 77.2 × 95.5 × 78.1 | height 9.0 | 7.28 × 9.00 × 7.36 | Size OK; **renders washed-white in browser** (textures verified intact in Blender — runtime investigation, §6) |
| water lily | 2.76 × 0.13 × 2.76 | width 1.7 | 1.70 × 0.08 × 1.70 | OK |
| taj-mahal | 215 × 139 × 218 | height 3.4 | 5.24 × 3.40 × 5.33 | OK |
| humayuns-tomb | 126 × 92 × 124 | height 3.2 | 4.38 × 3.20 × 4.30 | OK |
| lotus-temple | 26.2 × 7.15 × 25.6 | height 3.2 | 11.7 × 3.20 × 11.5 | OK (includes grounds/pools) |
| red-fort | 1.90 × 0.64 × 1.85 | height 3.0 | 8.96 × 3.00 × 8.70 | Size OK; Meshy origin → replace |
| qutub-minar | 0.25 × 1.22 × 0.25 | height 3.6 | 0.73 × 3.60 × 0.73 | OK |
| acacia | 1.49 × **0.056** × 0.087 | height 2.6 | **69 × 2.6 × 4.0** | **Broken flat ribbon — withdrawn** |

### Jaguar oversize — root cause (determined, not guessed)

Checked against the model's own checklist: (1) original GLB bounds — true-scale
metres, shoulder height 0.74 m, body length 1.33 m (Blender + Three.js agree);
(2) import scale — none; (3) bounding box — Box3 correct for this asset;
(4) normalisation — **the cause**: `LODModel` fits `targetHeight 1.15` to a
0.74 m model = ×1.55 inflation, giving a 2.06-unit jaguar next to a 2.35-unit
camel; (5) parent-group scaling — none; (6) LOD scaling — none extra;
(7) ground positioning — **secondary bug**: the Amazon jaguar spot uses a fixed
Y (0.8) instead of `groundAt()`, floating it **2.4 units above the riverbed
terrain (1.35 above the water surface at −0.55)** at its in-channel spot
(river centreline x=5.73 at z=8; jaguar at x=6). Camera distance is not a
factor. The same fixed-Y bug floats the capybara (+1.47), anteater (+0.29)
and dolphin (+0.60 over water), floats the caiman +1.70 over the riverbed
at its in-channel spot, and sinks the anaconda −0.66 on dry land (its spot
was not even in the river); Sahara spots correctly use `groundAt()`.
Ground heights computed with the app's own fbm `amazonGroundH`.

**Fix (needs your scale-anchor decision, §8):** adopt one real-proportion table
for all animals. Anchored to the camel (factor 0.823 units per real metre,
camel stays 1.9): jaguar height **0.58**, capybara **0.41**, anteater **0.49**,
fennec **0.16**, sloth **0.49**, tapir **0.78**, addax **0.78**, gazelle **0.49**.
The dolphin additionally needs length-fit support in `LODModel`
(`fitMode: 'length'`, target length ≈1.8–2.2) — code change queued with the table.

---

## 3 · Defects already fixed during this audit (no link needed)

- **Acacia (`plant:acacia`) withdrawn.** Independent Blender + Three.js measurement
  of both the staged original and the previously "repaired" export proves the
  nicmitham source is a flat 1.49 × 0.056 × 0.087 ribbon (24 overlapping path pieces),
  not a tree. The earlier Blender repair fixed its white material only. Registry entry
  removed; GLB moved out of `public/` to a staging backup; procedural umbrella acacia
  renders meanwhile. Replacement required → **SAH-VEG-03**.
- **`docs/asset-attributions.md` repaired.** An uncommitted edit had replaced the
  Red Fort row with the *staging backup* file (the grey theankitempire asset) and
  deleted the audit history. Restored from HEAD; Qutub Minar and acacia rows corrected
  to match disk/registry SHA-256; findings appended as "Handover audit".
- **Blender MCP verified live** (`localhost:9876`, `get_scene_info` + `execute_code`
  working in Blender 5.3.1). This add-on build does not expose a `get_addon_status`
  command. All probes ran on copies and cleaned up after themselves.

---

## 4 · Inventory — Amazon trees (target: 9 distinct species)

Search status key: **Found–unverified** = CC-BY downloadable candidate exists on
Sketchfab but has not passed Blender/thumbnail inspection yet. **Awaiting user** = no
suitable CC0/CC-BY realistic model found; please supply a link (an acceptable
geographically-appropriate substitute species is fine — see notes).

| ID | Model name | Category | Qty | Environment | Current model | Problem | Required quality | Explorer model | Priority | Search status | Model link |
|---|---|---|---:|---|---|---|---|---|---|---|---|
| AMZ-TREE-01 | Kapok / Ceiba (*Ceiba pentandra*) | Tree | 1 | Amazon | GLB `plant:kapok` (Valery.Li, 1.62M tris, textured) | Renders washed-white in browser; GLB textures verified intact in Blender → runtime material/lighting defect (§6) | High-detail (already) | No — env asset already 1.62M tris | High | Integrated — runtime fix pending | https://sketchfab.com/3d-models/ceiba-pentandra-tree-9142b8f06e384f1c9554c9b10da79d2a |
| AMZ-TREE-02 | Brazil nut (*Bertholletia excelsa*) | Tree | 1 | Amazon | Procedural displaced-icosahedron `CanopyTree` blobs | Primitive blob canopy, no trunk realism | Realistic medium-detail | Yes (same GLB if ≥150k tris/textured) | Critical | Awaiting user (only an 812-face Poly model exists) | — |
| AMZ-TREE-03 | Rubber tree (*Hevea brasiliensis*) | Tree | 1 | Amazon | Procedural `CanopyTree` | Primitive blob canopy | Realistic medium-detail | Yes | Critical | Awaiting user (only NC-ND fig found) | — |
| AMZ-TREE-04 | Açaí palm (*Euterpe oleracea*) | Palm | 1 | Amazon | Procedural `CanopyTree` (wrong growth form for a palm) | Canopy blobs instead of palm crown | Realistic medium-detail | Yes | Critical | Awaiting user (0 Sketchfab results) | — |
| AMZ-TREE-05 | Walking palm (*Socratea exorrhiza*, stilt roots) | Palm | 1 | Amazon | **Not in app data at all** | Species missing; signature stilt-root palm absent | Realistic medium-detail | Yes | High | Awaiting user (search returned no real model) | — |
| AMZ-TREE-06 | Cacao tree (*Theobroma cacao*) | Tree | 1 | Amazon | **Not in app data at all** | Species missing | Realistic medium-detail | Yes | High | Awaiting user. Previously rejected candidate was a potted nursery seedling. Acceptable substitute: any realistic tropical understory fruit tree | — |
| AMZ-TREE-07 | Mahogany (*Swietenia macrophylla*) | Tree | 1 | Amazon | **Not in app data at all** | Species missing | Realistic medium-detail | Yes | High | Found–unverified: "Mahogany tree model" by Maskable, CC-BY, 356,736 faces — needs Blender/thumbnail verification | https://sketchfab.com/3d-models/mahogany-tree-model-49c224f1a46f46b48462b5c0c13022df |
| AMZ-TREE-08 | Andiroba (*Carapa guianensis*) | Tree | 1 | Amazon | **Not in app data at all** | Species missing | Realistic medium-detail | Yes | Medium | Awaiting user. Acceptable substitute: another authentic Amazonian canopy hardwood | — |
| AMZ-TREE-09 | Buriti palm (*Mauritia flexuosa*) — proposed 9th species | Palm | 1 | Amazon | **Not in app data at all** | Fills the 9-species target; swamp/vereda palm of Amazonia | Realistic medium-detail | Yes | Medium | Awaiting user | — |
| AMZ-TREE-10 | Heliconia (accent plant) | Vegetation | 1 | Amazon | Procedural cones/orange boxes (`Heliconia`) | Primitive cones | Realistic medium-detail | No (accent) | Medium | Awaiting user (NC-ND candidate previously rejected) | — |
| AMZ-TREE-11 | Orchid / bromeliad accent | Vegetation | 1 | Amazon | Procedural berry spheres (`Orchid`) | Sphere berries on sticks | Realistic medium-detail | No (accent) | Medium | Awaiting user | — |

**Amazon tree count:** requested 9 distinct tree species → have 1 usable (kapok) →
**8 new tree models required** (02–09), plus 2 accent plants (10–11).

---

## 5 · Inventory — Amazon animals (12 species)

| ID | Model name | Category | Qty | Environment | Current model | Problem | Required quality | Explorer model | Priority | Search status | Model link |
|---|---|---:|---|---|---|---|---|---|---|---|---|---|
| AMZ-ANI-01 | Jaguar (*Panthera onca*) | Animal | 1 | Amazon | GLB `animal:jaguar` (Ear.Rodriguez, 25,878 tris, textured, skinned + unused animation) | **Oversized ×1.55** (2.06 units; §2); floats 2.4 over riverbed at in-channel spot (fixed-Y); 26k tris too coarse for close-up; animation never played | Realistic medium (env) + **high-detail explorer** | **Yes — separate** | Critical | Integrated — rescale + explorer asset required | https://sketchfab.com/3d-models/jaguar-91c61c329d2a4668816f81f08dfcd492 |
| AMZ-ANI-02 | Brown-throated sloth (*Bradypus variegatus*) | Animal | 1 | Amazon | Procedural sphere animal (`SlothModel`) | Primitive spheres | Realistic medium-detail anatomy/fur | Yes | Critical | Awaiting user (only NC specimen scan + stuffed toy found) | — |
| AMZ-ANI-03 | Capybara (*Hydrochoerus hydrochaeris*) | Animal | 1 | Amazon | GLB `animal:capybara` (artoire, 83k, textured, animated) | Registry height 1.0 ≈ 2× real proportion; floats +1.47 (fixed-Y) | Realistic medium-detail | Yes — separate preferred (83k borderline) | High | Integrated — rescale pending (§8) | https://sketchfab.com/3d-models/capybara-56845a31b9ec41f6b4124b9a7ecb64b8 |
| AMZ-ANI-04 | Giant anteater (*Myrmecophaga tridactyla*) | Animal | 1 | Amazon | GLB `animal:anteater` (gustavo.adam, 113k, textured, animated) | Creator describes it as *stylized*; post-scale length 2.73 > jaguar (wrong relative size); floats +0.29 (fixed-Y) | Realistic (photo-textured preferred) | **Yes — separate/replacement** | High | Integrated but stylized — realistic replacement preferred; awaiting user link | https://sketchfab.com/3d-models/giant-anteater-d14fd22af95348f8b7e2b05dcb67a446 |
| AMZ-ANI-05 | South American tapir (*Tapirus terrestris*) | Animal | 1 | Amazon | Procedural sphere animal (`TapirModel`) | Primitive spheres | Realistic medium-detail | Yes | Critical | Awaiting user (only Minecraft/toy/NC/skull hits) | — |
| AMZ-ANI-06 | Howler monkey (*Alouatta* spp.) | Animal | 1 | Amazon | Procedural sphere animal (`MonkeyModel`) | Primitive spheres | Realistic medium-detail | Yes | High | Awaiting user (846-face Poly model + skull scans only) | — |
| AMZ-ANI-07 | Toco toucan (*Ramphastos toco*) | Animal | 1 | Amazon | Procedural sphere beak bird (`ToucanModel`) | Primitive spheres/cone bill | Realistic medium-detail feathers | Yes | High | Found–unverified candidates: sevketkabatas6153 "Toucan Bird" (18,958 faces); s8819296 flying pose (435,760); MUVHN scan (1.55M) — verify in Blender | https://sketchfab.com/3d-models/toucan-bird-eb77223ebfd946e69fb58ffe9ad32adf |
| AMZ-ANI-08 | Scarlet macaw (*Ara macao*) | Animal | 1 | Amazon | Procedural (`MacawModel`) | Primitive spheres | Realistic medium-detail feathers | Yes | High | Found–unverified: wattinstitution "Blue and Yellow Macaw" (87,848 faces, CC-BY — note species is blue-and-gold, acceptable macaw substitute if verified); fudailshajahan "Realistic Parrot" (36,522) | https://sketchfab.com/3d-models/blue-and-yellow-macaw-ara-ararauna-027e6f37b2124bcab6a41635f6b5c699 |
| AMZ-ANI-09 | Green anaconda (*Eunectes murinus*) | Animal | 1 | Amazon | Procedural tube + torus coils (`AnacondaModel`) | Tube primitive | Realistic medium-detail scales | Yes | High | Found–unverified: cenkerturhan1 "ANACONDA" (1.49M faces, CC-BY — heavy; decimate tier needed) | https://sketchfab.com/3d-models/anaconda-9c0539290c554dc4b7a03885c0ef4815 |
| AMZ-ANI-10 | Poison dart frog | Animal | 1 | Amazon | Procedural (`FrogModel`) | Primitive spheres | Realistic medium-detail | Yes | Medium | Awaiting user — the 228k CC-BY hit was previously audited and rejected (sandstone 3D-print file) | — |
| AMZ-ANI-11 | Pink river dolphin / boto (*Inia geoffrensis*) | Animal | 1 | Amazon | GLB `animal:dolphin` (ShinGoji729, 30k, vertex-coloured, **no image textures**) | **4.67 units long** (height-fit bug); floats 0.6 over water (fixed-Y); flat colours, no skin texture | Realistic medium-detail | **Yes — textured replacement preferred** | Critical (rescale is code-only; replacement needs link) | Integrated — length-fit fix pending + textured replacement awaiting user | https://sketchfab.com/3d-models/amazon-river-dolphin-eb60f5a0288241e0acc8f83bed37d1e8 |
| AMZ-ANI-12 | Spectacled caiman (*Caiman crocodilus*) | Animal | 1 | Amazon | Procedural (`CaimanModel`) | Primitive boxes/spheres | Realistic medium-detail | Yes | High | Found–unverified substitute: CC0 "Black caiman" by darwinmuseum.ru (601,097 faces) — black caiman *is* Amazonian (larger apex species; acceptable if verified) | https://sketchfab.com/3d-models/fe345a7b30a7452b976fd1f43262dbea |

**Amazon animal count:** 12 species → 4 GLBs exist (all need rescale; 2 ideally
replaced) → **8 new environment models required** + **separate explorer assets for
jaguar, dolphin, anteater** (definite) and any new model under ~150k tris.

---

## 6 · Inventory — Sahara vegetation & wildlife

| ID | Model name | Category | Qty | Environment | Current model | Problem | Required quality | Explorer model | Priority | Search status | Model link |
|---|---|---|---|---|---|---|---|---|---|---|---|
| SAH-VEG-01 | Date palm (*Phoenix dactylifera*) | Palm | 1 | Sahara | GLB `plant:datepalm` (PlantCatalog HD, 374k tris, 18 textures) | None in asset; distant view shows procedural fallback by design | High-detail (already) | No — env asset detailed enough | Low | Integrated ✓ | https://sketchfab.com/3d-models/realistic-hd-date-palm-1378-f59f6acc24bd42e5a5d59fc0a5ec686b |
| SAH-VEG-02 | Tamarisk (*Tamarix* spp.) | Vegetation | 1 | Sahara | GLB `plant:tamarisk` (PlantCatalog, 209k tris, 16 textures) | None in asset | High-detail (already) | No | Low | Integrated ✓ | https://sketchfab.com/3d-models/realistic-hd-french-tamarisk-1020-3ca081a9654a469f98e497b43d9cf1b9 |
| SAH-VEG-03 | Umbrella thorn acacia (*Vachellia tortilis*) | Tree | 1 | Sahara | **Withdrawn** — nicmitham source is flat ribbon geometry (§3); procedural umbrella renders meanwhile | Broken source geometry; needs a real 3D umbrella acacia | Realistic medium-detail | Yes | Critical | Awaiting user preferred. Unverified candidates: incg5764 "Acacia Tree" (2.59M faces — heavy, may decimate); evolveduk (8,123); horatimer "Free Acacia African" (33,892); KABURAKURIA "Umbrella Thorn Savannah Acacia" (852 — likely too low-poly) | — |
| SAH-VEG-04 | Doum palm (*Hyphaene thebaica*) | Palm | 1 | Sahara | **Not in app data** | Authentic Sahara species entirely absent | Realistic medium-detail | Yes | Medium | Awaiting user (0 search results) | — |
| SAH-VEG-05 | Desert grasses & shrubs (*Stipagrostis* / *Retama*) | Vegetation | 1 set | Sahara | Procedural instanced cone-blade tufts (260 instances) | Cone blades read as spikes at close range | Realistic tuft/shrub GLB (instanced) | No | Medium | Awaiting user / Poly Haven plants acceptable | — |
| SAH-ANI-01 | Dromedary camel (*Camelus dromedarius*) | Animal | 1 | Sahara | GLB `animal:camel` (omarme37, 23k tris, textured) | Env scale correct; 23k tris too coarse for explorer close-up | Realistic medium (env) + high-detail explorer | **Yes — separate** | High | Integrated — explorer asset required | https://sketchfab.com/3d-models/camel-44ef2ea4b50a49e395e5e3ebbdc99f98 |
| SAH-ANI-02 | Fennec fox (*Vulpes zerda*) | Animal | 1 | Sahara | GLB `animal:fennec` (yanix, 58k tris, textured) | Registry height 1.0 ≈ 5× real proportion (0.35 m long → post-scale 1.70) | Realistic medium-detail | Yes — separate preferred (58k borderline) | High | Integrated — rescale pending (§8) | https://sketchfab.com/3d-models/fennec-fox-32bdd73dbf4949c28e56fe350d036033 |
| SAH-ANI-03 | Addax (*Addax nasomaculatus*) | Animal | 1 | Sahara | Procedural sphere antelope (`AddaxModel`) | Primitive spheres | Realistic medium-detail | Yes | Critical | Awaiting user (NC taxidermy + low-poly/voxel only) | — |
| SAH-ANI-04 | Dorcas gazelle (*Gazella dorcas*) | Animal | 1 | Sahara | Procedural (`GazelleModel`) | Primitive spheres | Realistic medium-detail | Yes | Critical | Awaiting user (no gazelle model found at all) | — |
| SAH-ANI-05 | Desert / Nile monitor (*Varanus niloticus* preferred; app data says *V. griseus*) | Animal | 1 | Sahara | Procedural (`MonitorModel`) | Primitive spheres | Realistic medium-detail | Yes | High | Found–unverified: FreddyFoxFreddy "Monitor Lizard" (1.31M faces, CC-BY) — **species must be verified** (Komodo/water monitor ≠ Sahara species) | https://sketchfab.com/3d-models/monitor-lizard-a5a85a3f48da456fb61c9a3f432943aa |
| SAH-ANI-06 | Desert scorpion (*Leiurus* / *Androctonus* spp.) | Animal | 1 | Sahara | Procedural (`ScorpionModel`) | Primitive spheres | Realistic medium-detail | Yes | Medium | Awaiting user preferred; unverified: rt699448 "Rainbow Scorpion" (611,991 faces) — anatomy unverified | — |

No American cacti are requested or acceptable for the Sahara. Authentic replacements
only: date palm ✓, umbrella acacia, tamarisk ✓, doum palm, desert grasses/shrubs.

---

## 7 · Inventory — Monuments (India, 18 displayed)

Procedural fallback for every monument is built from boxes/cylinders/lathes
(`MonumentModels.tsx`) — it renders only on GLB load error (subjects without a
GLB are disabled in the picker per the quality audit); each subject needs its
authentic GLB for close range and exploration.

| ID | Model name | Category | Qty | Environment | Current model | Problem | Required quality | Explorer model | Priority | Search status | Model link |
|---|---|---|---|---|---|---|---|---|---|---|---|
| MON-01 | Taj Mahal, Agra | Monument | 1 | India | GLB `monument:taj-mahal` (meshick, textured) | None | High-detail (already) | No — reuse env | Low | Integrated ✓ | https://sketchfab.com/3d-models/taj-mahal-1c7e6ccc93d74681ae74c3d71c252789 |
| MON-02 | Red Fort (Lal Qila), Delhi | Monument | 1 | India | GLB `monument:red-fort` (kadamom313 **Meshy AI-generated**, textured) + staging backups: theankitempire human-authored repaired vertex-colour (5,857,732 B) and grey original (5,196,400 B) | **AI-generated exception** integrated at earlier user request; project rule requires human-authored textured replacement. Note: staging "repaired" theankitempire file has vertex colours only, no image textures | Realistic high-detail, textured | Yes (replacement file reused if textured/heavy) | Critical | Awaiting user link (preferred) or decision to fall back to staged theankitempire repaired asset (§8) | Current: https://sketchfab.com/3d-models/red-fort-glory-dbf7f5dacd28431ab585aede35b4ce3e |
| MON-03 | Qutub Minar, Delhi | Monument | 1 | India | GLB `monument:qutub-minar` (popingo, Blender-repaired vertex colours, 17,970 tris — geometry/materials verified sound this audit) | Very low triangle count for close-up; flat vertex colours (no photo texture) | Realistic medium-detail | Yes — higher-detail textured preferred | Medium | Integrated (repaired); higher-detail replacement optional — awaiting user | https://sketchfab.com/3d-models/qutubminar-8777afc0c80549d1abb7c0f28832bb4b |
| MON-04 | Humayun's Tomb, Delhi | Monument | 1 | India | ~~GLB `monument:humayuns-tomb`~~ **WITHDRAWN 2026-12-15** — source is a 360° photosphere sphere (88.66³ equal-axis, Blender-verified), not architectural geometry; archived in staging. Procedural fallback renders meanwhile | Photosphere sphere mistaken for model | Realistic medium-high | Yes (replacement file) | **Critical** | Awaiting user (replacement link needed) | Withdrawn: https://sketchfab.com/3d-models/humayans-tomb-delhi-india-cc265aafe6114c4384d200a773a02dcb |
| MON-05 | Lotus Temple, Delhi | Monument | 1 | India | GLB `monument:lotus-temple` (jvillar, textured) | None | Realistic medium-high (already) | No | Low | Integrated ✓ | https://sketchfab.com/3d-models/lotus-temple-0a81d18db3c947fbbdc8d60edd1ef323 |
| MON-06 | India Gate, Delhi | Monument | 1 | India | Procedural arch (`india-gate` lathe/boxes) | Primitive massing; no ASTONISH detail, lawns, Amar Jawan flame | Realistic medium-detail, textured | Yes | Critical | Awaiting user. Rejected: 153k-face Graphical_Gurujii model (no licence recorded, not downloadable); weak: "Simpoly" 9.4k stylised | — |
| MON-07 | Agra Fort | Monument | 1 | India | Procedural (`agra-fort`) | Primitive boxes/walls | Realistic medium-detail, textured | Yes | Critical | Awaiting user (0 downloadable results) | — |
| MON-08 | Hawa Mahal, Jaipur | Monument | 1 | India | Procedural (`hawa-mahal` window-grid boxes) | Box-window approximation | Realistic medium-detail, textured | Yes | Critical | Awaiting user (only a 4-face "wall" plane exists) | — |
| MON-09 | Amber Fort, Jaipur | Monument | 1 | India | Procedural (`amber-fort`) | Primitive massing | Realistic medium-detail, textured | Yes | High | Awaiting user (NC-SA candidate licence-rejected) | — |
| MON-10 | City Palace, Jaipur | Monument | 1 | India | Procedural (`city-palace`) | Primitive massing | Realistic medium-detail, textured | Yes | High | Awaiting user (0 results) | — |
| MON-11 | Gateway of India, Mumbai | Monument | 1 | India | Procedural (`gateway`) | Primitive arch massing | Realistic medium-detail, textured | Yes | High | Awaiting user (only a 6.5k-face NC stylised model) | — |
| MON-12 | CSMT (Victoria Terminus), Mumbai | Monument | 1 | India | Procedural (`csmt`) | Primitive massing | Realistic medium-detail, textured | Yes | Medium | Awaiting user (0 results) | — |
| MON-13 | Dashashwamedh Ghat, Varanasi | Monument | 1 | India | Procedural (`dashashwamedh` stepped boxes + temple cones) | Stepped-box approximation | Realistic medium-detail, textured | Yes | Medium | Awaiting user (0 results under all spellings) | — |
| MON-14 | Assi Ghat, Varanasi | Monument | 1 | India | Procedural (`assi-ghat`) | Primitive steps | Realistic medium-detail, textured | Yes | Medium | Awaiting user (0 results) | — |
| MON-15 | Kashi Vishwanath Temple, Varanasi | Monument | 1 | India | Procedural (`kashi` shikhara cones/cylinders) | Cone/cylinder temple massing | Realistic medium-detail, textured | Yes | High | Awaiting user (0 results) | — |
| MON-16 | Bara Imambara, Lucknow | Monument | 1 | India | Procedural (`bara-imambara`) | Primitive massing | Realistic medium-detail, textured | Yes | Medium | Awaiting user (0 results) | — |
| MON-17 | Rumi Darwaza, Lucknow | Monument | 1 | India | Procedural (`rumi-darwaza`) | Primitive gate massing | Realistic medium-detail, textured | Yes | Medium | Awaiting user (0 results) | — |
| MON-18 | Chota Imambara, Lucknow | Monument | 1 | India | Procedural (`chota-imambara`) | Primitive massing | Realistic medium-detail, textured | Yes | Medium | Awaiting user (0 results) | — |

**Monument count:** 18 displayed → 4 usable + 1 replace (Red Fort) → **13 new models
required**. Qutub Minar upgrade optional (MON-03).

---

## 8 · Other geographical objects & environment assets

| ID | Model name | Category | Qty | Environment | Current model | Problem | Required quality | Explorer model | Priority | Search status | Model link |
|---|---|---|---|---|---|---|---|---|---|---|---|
| GEO-01 | Waterfall rock face + falls | Environment | 1 | Amazon | Box slabs + particle spray (`Waterfall`) | Primitive slabs; square point sprites | Realistic rock PBR (Poly Haven scan acceptable) | No | Medium | Awaiting user / procedural PBR upgrade | — |
| GEO-02 | River boulders & rocks | Environment | 1 set | Amazon + Sahara | Displaced icosahedrons with canvas texture | Stylised displaced spheres | Realistic rock scans (Poly Haven) | No | Medium | Awaiting user / Poly Haven | — |
| GEO-03 | Fallen logs / deadwood | Environment | 1 | Amazon (+Sahara dead trees) | Procedural bent cylinders | Primitive tubes | Realistic medium-detail | No | Low | Awaiting user | — |
| GEO-04 | Oasis settlement houses | Environment | 1 set | Sahara | Primitive boxes + prism roofs | Cube houses | Realistic mud-brick houses, textured | No | Low | Awaiting user | — |
| GEO-05 | Hamada / mountain backdrop ridge | Environment | 1 | Sahara | Flat extruded ribbon silhouette | Untextured silhouette card | Textured ridge mesh / photo backdrop | No | Low | Awaiting user | — |
| GEO-06 | Terrain PBR texture set (sand, laterite, forest floor) | Environment | 3 sets | All | Canvas-generated procedural maps (`textures.ts`) | Stylised speckle maps | Poly Haven PBR (colour/roughness/normal) | No | Medium | Awaiting user / Poly Haven direct | — |
| GEO-07 | Per-biome HDRI lighting | Environment | 3 | All | Drei `Environment preset` + directional sun | Runtime coding task, not a model link — includes kapok washout investigation (§9) | — | No | High | Code task (Phase 3) | — |

---

## 9 · Code-side fixes queued with the asset work (no links needed)

1. **Animal proportion table** (§2) once the anchor is chosen — one `targetHeight`
   per species from real shoulder heights; add `fitMode: 'length'` to `LODModel`
   for the dolphin (and anteater length sanity).
2. **Ground placement:** Amazon ground animals/dolphin must use `groundAt()`
   instead of fixed Y (jaguar +2.40 float at an in-channel spot — spot moved
   to the east bank, capybara +1.47, anteater +0.29, dolphin +0.60 over water
   at −0.55, caiman +1.70 in-channel, anaconda sunk −0.66 on dry land — spot
   moved into the river). Heights verified against the app's fbm
   `amazonGroundH`. **Applied 2026-12-15** (see §3 update).
3. **Explorer animation playback:** jaguar/capybara/anteater GLBs contain
   animations that `ImmersiveExplorer`/`LODModel` never play (no
   `useAnimations`) — explorers currently show frozen bind poses.
4. **Runtime material/lighting investigation:** kapok renders washed-white in
   browser despite intact Blender textures (suspects: `LODModel` material
   conversion dropping texture transforms/UV channels on its 3-UV-set leaf
   material, FilmPass washout, fog). Also: square `PointsMaterial` mist/spray
   sprites and grey leaf-card slabs in the Amazon backdrop, and the Sahara's
   over-red colour cast. Per-biome HDRI + sun tuning belongs here.
5. **Explorer high-detail tier:** add optional `explorerPath` to the registry and
   prefer it in `ImmersiveExplorer` (already planned in code comments).

---

## 10 · Decisions needed from you before Phase 3 fixes land

1. **Animal scale anchor** (§2): proportional table anchored to the camel
   (factor 0.823 u/m — jaguar 0.58, fennec 0.16, capybara 0.41, anteater 0.49),
   **or** keep today's diorama sizes and only fix the jaguar/dolphin outliers?
   Animals will look smaller next to the (also diorama-shrunk) plants either way;
   the question is whether species-to-species proportions become true.
2. **Red Fort** (MON-02): supply a human-authored textured link (preferred), or
   fall back to the staged theankitempire repaired asset (human-authored but
   vertex-colour only, no image textures), or keep the Meshy exception?
3. **Amazon tree list** (§4): confirm the 9-species target (kapok ✓ + Brazil nut,
   rubber, açaí, walking palm, cacao, mahogany, andiroba, buriti) — or name
   substitutes you would accept for any unavailable species.
4. **Verified-candidate inspection:** may I download and Blender-inspect the
   *Found–unverified* candidates (mahogany Maskable, toucan ×3, macaw ×2,
   anaconda cenkerturhan1, black caiman CC0, monitor FreddyFoxFreddy, acacia
   incg5764/horatimer) and integrate any that pass, or do you prefer to supply
   links for those rows yourself?

---

*Evidence: Blender 5.3.1 (MCP `execute_code`) + Three.js headless bounds for all
16 integrated GLBs; in-browser screenshots (Amazon home/jaguar/kapok, Sahara).
Registry: `src/data/sketchfabAssets.ts` (15 active entries; acacia withdrawn
2026-12-15). Attributions: `docs/asset-attributions.md`. Discovery logs:
`.sketchfab-staging/discover-handover*.json` (git-ignored).*
