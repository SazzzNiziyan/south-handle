---
name: realistic-3d-environment-design
description: Use when designing or placing 3D environment content — vegetation, species diversity, terrain integration, river systems, wildlife placement, environmental lighting, material quality. Enforces realistic assets; never use primitive or low-poly substitutes when realistic assets are required.
---

# Realistic 3D Environment Design

## Quality law (non-negotiable)

Where a realistic asset is required, **never** substitute primitive,
low-poly, cartoon/stylised, or blob geometry — regardless of licence or
convenience. Polygon count alone is not quality: the model must genuinely
look like the real subject (PBR materials, natural proportions, correct
growth form/anatomy). Precedents: displaced-icosahedron `CanopyTree` blobs
rejected for Brazil nut/rubber/açaí (a palm crown is not a canopy blob);
primitive sphere/cone animals rejected (toucan sphere-beak, macaw spheres,
anaconda tube+torus); a potted nursery seedling rejected as a cacao *tree*.

Procedural primitive models have exactly two legitimate roles here:
(1) instant LOD fallback behind a real GLB (`LODModel` children), and
(2) clearly labelled honest approximations where no licensed realistic
asset exists (India monuments viewer precedent — labelled in UI as
simplified reconstructions, paired with real photographs). Never present
role (2) as realistic, and never let a fallback quietly become the
permanent model for a realistic-required slot. The slot inventory and
per-slot quality bars live in `docs/required-3d-assets.md` — work from it.

## Vegetation

- Species-accurate growth forms first: palms get frond crowns + trunk
  texture (date palm, tamarisk-grade textured GLBs), canopy trees get
  branching structure with bark/leaf materials, lianas/understory get
  their own forms. Wrong growth form = wrong asset, even if textured.
- One distinct, readable model per species slot. No generic "tree"
  stand-ins reused across species; geographically appropriate substitutes
  only, documented (black caiman for spectacled caiman precedent).
- Texture quality at close range matters (explorer tier ≥ ~150k tris or
  equivalently detailed textures); distant-only silhouettes are not
  explorer-ready.

## Species diversity and natural distribution

- Match the biome species lists: Amazon target 9 tree species
  (kapok, Brazil nut, rubber, açaí, walking palm, cacao, mahogany,
  andiroba, buriti) + heliconia/orchid accents; Sahara date palm,
  tamarisk, acacia, doum palm + grasses. Wildlife slots AMZ-ANI-01..12 /
  SAH-ANI-01..06 in `required-3d-assets.md` are the contract.
- Distribute by habitat logic, not uniform grids: floodplain vs terra
  firme, moisture/slope-driven density from the terrain fields
  (`amazonGroundH`, Sahara fBm), clustering with per-instance variation
  (app instancing precedent: forest, 420 ferns, 90 rocks, 260 grasses).
  Hero specimens are individual GLBs; only repeated understory scatter
  is instanced.
- Placement spots must agree with habitat copy/data (a river species
  placed on dry land is a defect, anaconda-at-wrong-spot precedent).

## Terrain integration

- Ground everything on terrain height (`groundAt()` / biome height
  functions). Fixed-Y placement that floats (+1.47 capybara, +2.4 jaguar
  over riverbed) or sinks (−0.66 anaconda) is a bug class — check every
  spot against the same height function the terrain mesh uses, at the
  spot's exact (x,z), including in-channel positions.
- Blend at the contact line: slope-based colouring (Sahara sand/rock,
  Amazon leaf-litter/moss), contact shadows (`castShadow/receiveShadow`
  set by LODModel/ImmersiveExplorer normalisation), no visible hovering
  or clipping at off-axis camera angles.

## River systems

- River = channel-following ribbon geometry carved into the fBm terrain
  (Amazon precedent), with a defined water surface height. Verify
  animal/object spots against river centreline and cross-section, not
  just terrain height: in-water subjects sit relative to water level,
  bank subjects at the bank edge, with waterfall/rapids/lily features
  placed on the same ribbon system. Giant water lily pads float *on*
  the surface plane (width-fit), dolphin/caiman at water height.

## Wildlife placement

- Real proportions to vegetation and to each other (camel-anchored scale
  table, `required-3d-assets.md` §2; registry `targetHeight`/`fitMode`
  per asset). A jaguar longer than a camel, or a fennec the size of a
  dog, fails review no matter how good the mesh is.
- Behaviour-plausible elevation: swimmers at water level, perching birds
  elevated, burrowers/terrestrials grounded. Click targets must remain
  usable after true-scale fitting (raycast against the normalised GLB,
  not the pre-scale procedural proxy).
- Explorer tier: close-up subjects need dedicated fidelity
  (ImmersiveExplorer) — environment-tier coarse GLBs (camel 23k tris)
  are flagged for separate high-detail explorer models, not stretched.

## Environmental lighting

- IBL via Drei `Environment` presets matched to biome (`forest`,
  `sunset`, `city`) + directional sun with shadows; materials must be
  lit PBR (unlit exports converted at runtime — see LODModel).
- Atmosphere: scene fog + film pass haze/fog, mist and light-shaft
  dressing in Amazon, day/night coherence in Sahara. Changes must be
  checked through the film composite (ACES/sRGB), not just raw renders;
  washed-white results (kapok) are treated first as lighting/material
  pipeline defects, not asset defects, when Blender proves textures intact.

## Material quality

- Image textures + correct UVs at close range; vertex-colour-only assets
  accepted only when they read realistic at their intended distance
  (record the limit in the registry `modifications`).
- No flat white/untextured renders in-browser: trace Blender (asset) →
  runtime conversion (unlit→PBR) → lighting/exposure, in that order.
- Species/subject fidelity beats licence convenience: a CC0 model of the
  wrong subject (taxidermy macaw, cartoon toucan) is still rejected;
  licensing rules live in the sketchfab-asset-verification skill.
