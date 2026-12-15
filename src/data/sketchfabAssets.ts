/* Sketchfab asset registry — the only place licensed GLB integration points
   are declared. Entries are added only after the official Download API has
   verified licence + downloadable status and the file has been optimized
   (see scripts/sketchfab-fetch.mjs and docs/asset-attributions.md).

   Single-model rule (2026-12-15): each subject renders its one selected
   GLB at ALL camera distances. There are no distance-based model tiers —
   no lodDistance thresholds, no low/medium/high variants. (The field was
   removed from this registry and the switching logic from LODModel.) */

export type SketchfabEnvironment = 'sahara' | 'amazon' | 'india' | 'global';

export interface SketchfabAsset {
  /** internal application key */
  key: string;
  /** Sketchfab model UID */
  uid: string;
  title: string;
  creator: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string | null;
  environment: SketchfabEnvironment;
  /** optimized local GLB under public/models/sketchfab/… */
  glbPath: string;
  sha256: string;
  sizeBytes: number;
  faceCount: number | null;
  /** world height the normalized model should occupy */
  targetHeight: number;
  /** 'height' (default) scales by model height; 'width' scales by the larger
      horizontal footprint dimension — for flat assets such as the giant
      water lily whose height is near-zero; 'length' scales by the Z extent
      (body length) — for the river dolphin, whose height-fit produced a
      4.67-unit-long animal. targetHeight is the fitted dimension in each mode. */
  fitMode?: 'height' | 'width' | 'length';
  /** Y rotation in radians applied after grounding */
  rotationY?: number;
  /** notes on optimization/modifications applied */
  modifications: string;
}

export const SKETCHFAB_ASSETS: SketchfabAsset[] = [
  {
    key: 'monument:taj-mahal',
    uid: '1c7e6ccc93d74681ae74c3d71c252789',
    title: 'Taj Mahal',
    creator: 'meshick',
    sourceUrl: 'https://sketchfab.com/3d-models/taj-mahal-1c7e6ccc93d74681ae74c3d71c252789',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'india',
    glbPath: '/models/sketchfab/monuments/taj-mahal.glb',
    sha256: '9cff17d639a1efcea0b55bb1ff37c7b6ff39c8347ad103c68c0a2e58b0be64ba',
    sizeBytes: 4219308,
    faceCount: 310585,
    targetHeight: 3.4,
    rotationY: 0,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 24,617,704 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt) to 4,219,308 bytes. Decimated low tier pending (procedural model serves as the instant low tier).',
  },
  {
    key: 'animal:camel',
    uid: '44ef2ea4b50a49e395e5e3ebbdc99f98',
    title: 'camel',
    creator: 'omarme37',
    sourceUrl: 'https://sketchfab.com/3d-models/camel-44ef2ea4b50a49e395e5e3ebbdc99f98',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/animals/camel.glb',
    sha256: '268c6de95078c47aec6022d4d956fed9b69ac899f73179c387438106cb01d43a',
    sizeBytes: 1252984,
    faceCount: 23156,
    targetHeight: 1.9,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 1,913,204 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt) to 1,252,984 bytes. Reference model: https://skfb.ly/6TYpC',
  },
  {
    key: 'animal:jaguar',
    uid: '91c61c329d2a4668816f81f08dfcd492',
    title: 'jaguar',
    creator: 'Ear.Rodriguez',
    sourceUrl: 'https://sketchfab.com/3d-models/jaguar-91c61c329d2a4668816f81f08dfcd492',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/animals/jaguar.glb',
    sha256: '5808fd49f0835812f0723285833972f67c15f98dfa4943ac21db896e527947c8',
    sizeBytes: 1889608,
    faceCount: 25880,
    // SCALE FIX (2026-12-15 handover audit): GLB is true-scale (0.74 m shoulder);
    // 1.15 inflated it ×1.55 → 2.06 units long. 0.58 = real 0.70 m × camel anchor 0.823.
    targetHeight: 0.58,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 7,198,456 bytes). Optimized with @gltf-transform (prune/dedup/flatten/quantize/Meshopt; skin/animation preserved) to 1,889,608 bytes.',
  },
  // monument:humayuns-tomb WITHDRAWN (quality audit 2026-12-15): source is
  // a 360 photosphere — single equal-axis sphere mesh (88.66 x 88.66 x
  // 88.66, Blender-verified) with one equirectangular photo texture, NOT
  // architectural geometry; it rendered as a reflective ball in the
  // explorer. The GLB is preserved in the Git-tracked archive at
  // archive/models/humayuns-tomb-photosphere.glb (525,744 bytes,
  // SHA-256 9004e733...a7376; see archive/README.md) — not registered, not
  // served. Subject is excluded from the India picker until a real model
  // is supplied (docs/model-quality-audit.md; MON-04 in
  // docs/required-3d-assets.md).
  {
    key: 'monument:lotus-temple',
    uid: '0a81d18db3c947fbbdc8d60edd1ef323',
    title: 'Lotus Temple',
    creator: 'jvillar',
    sourceUrl: 'https://sketchfab.com/3d-models/lotus-temple-0a81d18db3c947fbbdc8d60edd1ef323',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'india',
    glbPath: '/models/sketchfab/monuments/lotus-temple.glb',
    sha256: '49502f8fb3ac857d437aa58e49f86fb23fa8a7979fa41a6e398d9c94e1861cbd',
    sizeBytes: 3404932,
    faceCount: 362352,
    targetHeight: 3.2,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 21,840,852 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles preserved) to 3,404,932 bytes. Includes pools, railings and grounds from the source scene.',
  },
  {
    key: 'monument:red-fort',
    uid: 'dbf7f5dacd28431ab585aede35b4ce3e',
    title: 'Red Fort Glory',
    creator: 'kadamom313',
    sourceUrl: 'https://sketchfab.com/3d-models/red-fort-glory-dbf7f5dacd28431ab585aede35b4ce3e',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'india',
    glbPath: '/models/sketchfab/monuments/red-fort.glb',
    sha256: '394f8f28417821497406f4ac6e47aab210addc45da43bac1c0aed38268a1be6c',
    sizeBytes: 10554380,
    faceCount: 999290,
    targetHeight: 3.0,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 60,217,004 bytes; user-supplied link https://skfb.ly/pBnSU). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles preserved) to 10,554,380 bytes. Blender 5.3 audit: 10 textured chunks joined to 1 mesh, 999,290 faces, single material_0 with linked image texture, UV-mapped; re-imported and render-verified (textured diorama: twin domed bastions, arcade pavilion with twin minarets, fountain, lawns). NOTE: Meshy AI-generated. Previously rejected under the photorealism-round “no AI-generated models” rule; integrated at explicit user request (2026-12-15) as the downloadable CC-BY model from the user-supplied link — rule exception recorded in docs/asset-attributions.md. Supersedes the procedural v2 reconstruction (backed up in .sketchfab-staging/blender-work/red-fort-procedural-v2-web-backup.glb).',
  },
  {
    key: 'monument:qutub-minar',
    uid: '8777afc0c80549d1abb7c0f28832bb4b',
    title: 'Qutubminar',
    creator: 'popingo',
    sourceUrl: 'https://sketchfab.com/3d-models/qutubminar-8777afc0c80549d1abb7c0f28832bb4b',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'india',
    glbPath: '/models/sketchfab/monuments/qutub-minar.glb',
    sha256: '25b9170289b744c05308475ed1e1e4896f3d36f0cd4308e22e81c3f0b4c9cedd',
    sizeBytes: 177676,
    faceCount: 19536,
    targetHeight: 3.6,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 1,213,820 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles preserved) to 166,660 bytes. Maya-modelled tower with vertex-colour materials (no image textures in source). BLENDER REPAIR (2026-12-15): source material was pure white (1,1,1) with no UVs/textures and rendered completely white; repaired in Blender 5.3 by baking warm sandstone vertex colours (height-graded) bound to Principled Base Color, re-exported and re-optimized to 177,676 bytes (17,970 tris preserved).',
  },
  {
    key: 'animal:fennec',
    uid: '32bdd73dbf4949c28e56fe350d036033',
    title: 'Fennec Fox',
    creator: 'yanix',
    sourceUrl: 'https://sketchfab.com/3d-models/fennec-fox-32bdd73dbf4949c28e56fe350d036033',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/animals/fennec.glb',
    sha256: '380f6e8cc0bac8ddef80d43880f772d4bc73da48260238d395873e1e59a564e2',
    sizeBytes: 1070632,
    faceCount: 58404,
    // SCALE FIX (2026-12-15): 1.0 tall ≈ 5× real proportion; 0.16 = real 0.20 m × 0.823.
    targetHeight: 0.16,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 3,422,400 bytes). Optimized with @gltf-transform (prune/dedup/flatten/quantize/Meshopt; triangles preserved) to 1,070,632 bytes.',
  },
  {
    key: 'animal:capybara',
    uid: '56845a31b9ec41f6b4124b9a7ecb64b8',
    title: 'Capybara',
    creator: 'artoire',
    sourceUrl: 'https://sketchfab.com/3d-models/capybara-56845a31b9ec41f6b4124b9a7ecb64b8',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/animals/capybara.glb',
    // BAKED STATIC (2026-12-15): skinned clone rendered exploded in the
    // explorer (bind-matrix corruption; user-flagged "main problem").
    // Rest pose baked in Blender (evaluated depsgraph → static meshes,
    // grounded/centred, identity nodes); animation dropped (never played).
    // Raw backup: .sketchfab-staging/blender-work/capybara-raw-backup.glb.
    // Three.js bounds now match Blender vertex extent [192.8, 314.2, 460.8].
    sha256: '654076d6b221b2c0f60f2d3cb398de9095aa6be246bec57a73b58b8aadd52b69',
    sizeBytes: 2150452,
    faceCount: 83522,
    // SCALE FIX (2026-12-15): user-flagged main sizing problem — 1.0 tall ≈ jaguar
    // height; 0.41 = real capybara shoulder 0.50 m × camel anchor 0.823.
    targetHeight: 0.41,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 7,800,820 bytes). Optimized with @gltf-transform (prune/dedup/flatten/quantize/Meshopt; triangles and animation preserved) to 2,844,772 bytes.',
  },
  {
    key: 'animal:anteater',
    uid: 'd14fd22af95348f8b7e2b05dcb67a446',
    title: 'Giant Anteater',
    creator: 'gustavo.adam',
    sourceUrl: 'https://sketchfab.com/3d-models/giant-anteater-d14fd22af95348f8b7e2b05dcb67a446',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/animals/anteater.glb',
    // NORMAL FIX (2026-12-15): prune() dropped NORMAL (unlit material) →
    // pure-black renders in env+explorer. Re-optimized without
    // prune/quantize; normals restored (verified attribute scan).
    sha256: 'e7d2eb89f71bb2a1ed51721b8302745777c64f7e53e1139891425d4b3c15a4ef',
    sizeBytes: 631424,
    faceCount: 112800,
    // SCALE FIX (2026-12-15): 1.15 gave length 2.73 (longer than jaguar);
    // 0.49 = real shoulder 0.60 m × 0.823 → length ≈1.16.
    targetHeight: 0.49,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 2,715,960 bytes). Optimized with @gltf-transform (prune/dedup/flatten/quantize/Meshopt; triangles and animations preserved) to 598,796 bytes. Source uses KHR_materials_unlit; converted to lit PBR at runtime in LODModel. Creator notes it is a stylized-but-detailed representation, ',
  },
  {
    key: 'animal:dolphin',
    uid: 'eb60f5a0288241e0acc8f83bed37d1e8',
    title: 'Amazon River Dolphin',
    creator: 'ShinGoji729',
    sourceUrl: 'https://sketchfab.com/3d-models/amazon-river-dolphin-eb60f5a0288241e0acc8f83bed37d1e8',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/animals/dolphin.glb',
    // PINK REPAIR (2026-12-15 quality improvement): vertex colours are
    // genuinely pink (accessor bounds R .17-.94 / G .18-.69 / B .19-.83,
    // alpha 0) but rendered white-clay: metallicFactor 0.5 washed them
    // out. Blender repair: saturated vertex colours toward boto pink
    // (R×1.13, G×0.70, B×0.95 cumulative), alpha→1, metallic 0,
    // roughness 0.55; re-exported + re-optimized. Raw backup:
    // .sketchfab-staging/blender-work/dolphin-raw-backup.glb.
    sha256: '57b0e65cee89f49dbc469a8278805c15c72764a80327881f3fa3a7aca7a784d0',
    sizeBytes: 148836,
    faceCount: 30083,
    // SCALE FIX (2026-12-15): height-fit made it 4.67 units long; length-fit
    // targets real boto length 2.3 m × 0.823 ≈ 1.9 (height then ≈0.45).
    targetHeight: 1.9,
    fitMode: 'length',
    modifications: 'Downloaded via official Sketchfab Download API (GLB 1,278,248 bytes). Optimized with @gltf-transform (prune/dedup/flatten/quantize/Meshopt; triangles preserved) to 148,192 bytes. Vertex-coloured source (no image textures). Blender pink repair 2026-12-15 (see sha comment); re-optimized to 148,836 bytes, 30,083 tris.',
  },
  {
    key: 'plant:datepalm',
    uid: 'f59f6acc24bd42e5a5d59fc0a5ec686b',
    title: 'Realistic HD Date palm (13/78)',
    creator: 'PlantCatalog',
    sourceUrl: 'https://sketchfab.com/3d-models/realistic-hd-date-palm-1378-f59f6acc24bd42e5a5d59fc0a5ec686b',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/plants/date-palm.glb',
    sha256: '3016e65826412db51535849bce113a8d850fb6889ccb430200c70d9361dc13ce',
    sizeBytes: 6343284,
    faceCount: 373607,
    targetHeight: 3.4,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 25,087,776 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles and 18 textures preserved) to 6,343,284 bytes. Phoenix dactylifera, mature/thriving preset.',
  },
  {
    key: 'plant:tamarisk',
    uid: '3ca081a9654a469f98e497b43d9cf1b9',
    title: 'Realistic HD French tamarisk (10/20)',
    creator: 'PlantCatalog',
    sourceUrl: 'https://sketchfab.com/3d-models/realistic-hd-french-tamarisk-1020-3ca081a9654a469f98e497b43d9cf1b9',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/plants/tamarisk.glb',
    sha256: '56b6e1894346701f024ab8507a8687c1ce69327f71b93238f9be43bcb5314aa3',
    sizeBytes: 8387532,
    faceCount: 209398,
    targetHeight: 2.2,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 23,334,876 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles and 16 textures preserved) to 8,387,532 bytes. Tamarix gallica, old/small-tree preset (genus Tamarix matches the Sahara tamarisk).',
  },
  {
    // REPLACEMENT (2026-12-15 handover): previous nicmitham source was flat
    // ribbon geometry (1.49 x 0.056 x 0.087, Blender+Three.js verified) and
    // is withdrawn (backup in .sketchfab-staging/blender-work/). This
    // evolveduk umbrella acacia is a proper textured 3D tree (world
    // 12.80 x 6.91 x 10.39, Blender-verified); only 8,123 tris, so the
    // procedural tier still shows at distance and a higher-detail explorer
    // asset remains desirable (SAH-VEG-03).
    key: 'plant:acacia',
    uid: 'bb14c2bb679b4d0bb1c578a27e2ddabf',
    title: 'Acacia tree',
    creator: 'evolveduk',
    sourceUrl: 'https://sketchfab.com/3d-models/acacia-tree-bb14c2bb679b4d0bb1c578a27e2ddabf',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/plants/acacia.glb',
    sha256: '54ef4f8b86e274942b650718d23b467b2c95773f07add839c9eb3ef454f1a96a',
    sizeBytes: 7583416,
    faceCount: 8123,
    targetHeight: 2.6,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 7,870,508 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles preserved) to 7,583,416 bytes. Blender-verified proper 3D umbrella acacia (bark + branch meshes, image textures, UVs).',
  },
  {
    key: 'plant:kapok',
    uid: '9142b8f06e384f1c9554c9b10da79d2a',
    title: 'Ceiba Pentandra Tree',
    creator: 'Valery.Li',
    sourceUrl: 'https://sketchfab.com/3d-models/ceiba-pentandra-tree-9142b8f06e384f1c9554c9b10da79d2a',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/kapok.glb',
    // MATERIAL FIX (2026-12-15 quality improvement): source materials use
    // KHR_materials_pbrSpecularGlossiness, which three.js GLTFLoader does
    // not implement ("Unknown extension" warning) → all 9 diffuse textures
    // were dropped and the tree rendered washed-white. Converted in place
    // (@gltf-transform): diffuse→baseColor(+texture), roughness =
    // 1−glossiness, metallic 0; triangles preserved. Pre-conversion backup:
    // .sketchfab-staging/blender-work/kapok-pre-conversion-backup.glb.
    sha256: 'd7c098bd57c0661ebce386bf2b469b2ee88fe44e27a284e1206eed01688cfa49',
    sizeBytes: 33023812,
    faceCount: 1622318,
    targetHeight: 9.0,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 177,720,808 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; 1,622,318 triangles and 9 textures preserved) to 29,792,032 bytes. SpecGloss→metallic-roughness conversion 2026-12-15 (see sha comment) → 33,023,812 bytes. Large hero asset (1.62M tris); texture recompression (WebP/KTX2) remains a follow-up.',
  },
  {
    key: 'plant:lily',
    uid: '41bbdb58497247db951463864a21fdec',
    title: 'giant water lily',
    creator: 'Skuft',
    sourceUrl: 'https://sketchfab.com/3d-models/giant-water-lily-41bbdb58497247db951463864a21fdec',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/water-lily.glb',
    // TEXTURE REPAIR (2026-12-15 quality improvement): geometry kept; the
    // source had NO image textures (two flat-colour materials) and rendered
    // as a neon-green disc. Blender repair: generated 1024² radial-vein
    // pad texture, world-XY planar UVs per shell, single pad material
    // (roughness 0.5); decimated 183,069→91,515 tris. Raw backup:
    // .sketchfab-staging/blender-work/water-lily-raw-backup.glb.
    sha256: 'eccc5e509aa428ba2e3690d1a0367a2cbc68aee8bbc5beedabe6ecface3865b7',
    sizeBytes: 2262580,
    faceCount: 91515,
    targetHeight: 1.7,
    fitMode: 'width',
    modifications: 'Downloaded via official Sketchfab Download API (GLB 6,408,080 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles preserved) to 955,464 bytes. Victoria amazonica pad (~2.8 m in source); flat-colour materials (Standard38A500/StandardA8A600). Blender texture repair + decimation 2026-12-15 (see sha comment) → 2,262,580 bytes.',
  },
  {
    // NEW (2026-12-15 handover): candidate-inspected+integrated mahogany
    // (AMZ-TREE-07). Blender-verified textured multi-part tree.
    key: 'plant:mahogany',
    uid: '49c224f1a46f46b48462b5c0c13022df',
    title: 'Mahogany tree model',
    creator: 'Maskable',
    sourceUrl: 'https://sketchfab.com/3d-models/mahogany-tree-model-49c224f1a46f46b48462b5c0c13022df',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/mahogany.glb',
    sha256: 'b478fba48f8ea16c2448be6b17eb3b8aff83fcd4f74ae099a2661b94a21fb161',
    sizeBytes: 6162648,
    faceCount: 356736,
    targetHeight: 6.0,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 28,474,472 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles preserved) to 6,162,648 bytes. Blender-verified: 9 textured meshes (bark/leaf/stem materials, UVs), world 0.67 x 0.83 x 0.68.',
  },
  {
    // NEW (2026-12-15): toucan candidate (AMZ-ANI-07 substitute verified by
    // download + Blender dims/textures; visual check in browser pending —
    // note the rainbow-cartoon s8819296 toucan was rejected at thumbnail).
    // Skinned (dragon-template rig); animations preserved but unplayed.
    key: 'animal:toucan',
    uid: 'eb77223ebfd946e69fb58ffe9ad32adf',
    title: 'Toucan Bird',
    creator: 'sevketkabatas6153',
    sourceUrl: 'https://sketchfab.com/3d-models/toucan-bird-eb77223ebfd946e69fb58ffe9ad32adf',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/animals/toucan.glb',
    // BAKED STATIC (2026-12-15): skinned original mis-framed in explorer
    // (armature offset); rest pose baked in Blender like capybara.
    sha256: '36d2037723991f2ae02750c670235967dcbdbe8157ceabc97da50858fe1af3a0',
    sizeBytes: 1552360,
    faceCount: 18958,
    // flying pose: fit by wingspan (longest horizontal axis 3.00) → 0.55;
    // body height then ≈0.11. Real toco toucan wingspan ≈0.6 m.
    targetHeight: 0.55,
    fitMode: 'length',
    modifications: 'Downloaded via official Sketchfab Download API (GLB 2,486,464 bytes). Optimized with @gltf-transform (prune/dedup/flatten/quantize/Meshopt; skin not joined; triangles preserved) to 1,590,712 bytes. Textured skinned mesh verified in Blender.',
  },
  // animal:macaw REJECTED (2026-12-15 browser verification): fudailshajahan
  // "Realistic Parrot" renders untextured white in-browser (its 5 UV-set
  // materials don't map through three.js GLTFLoader) and mis-frames in the
  // explorer. File removed from public/; macaw slot back to awaiting-user
  // (AMZ-ANI-08). Wattinstitution macaw also rejected (taxidermy mount).
  // SUPERSEDED (2026-12-15 quality improvement): rt699448 macaw integrated
  // below (entry animal:macaw at end of registry).
  {
    // NEW (2026-12-15): caiman slot (AMZ-ANI-12) — CC0 black caiman
    // photogrammetry (Amazonian apex species; acceptable substitute for
    // spectacled caiman). Source node rotations made Box3.setFromObject
    // overestimate height (1099 vs true 223); world transforms were baked
    // in Blender (identity nodes, grounded/centred) before optimizing —
    // Three.js bounds now match Blender vertex extent exactly.
    key: 'animal:caiman',
    uid: 'fe345a7b30a7452b976fd1f43262dbea',
    title: 'Black caiman',
    creator: 'darwinmuseum.ru',
    sourceUrl: 'https://sketchfab.com/3d-models/black-caiman-fe345a7b30a7452b976fd1f43262dbea',
    license: 'CC0 Public Domain',
    licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/animals/caiman.glb',
    sha256: '923c7bc580231a2f2b0efc98773a4d01fb2ada956b55327c41f32de5e51bf72c',
    sizeBytes: 6920896,
    faceCount: 601097,
    targetHeight: 2.2,
    fitMode: 'length',
    modifications: 'Downloaded via official Sketchfab Download API (GLB 21,936,908 bytes). Blender: baked world transforms per mesh (materials preserved), grounded/centred, re-exported; then @gltf-transform prune/dedup/flatten/join/quantize/Meshopt (triangles preserved) to 6,920,896 bytes. Raw backup in .sketchfab-staging/blender-work/caiman-raw-backup.glb.',
  },
  {
    // NEW (2026-12-15): desert monitor slot (SAH-ANI-05). Segmented body,
    // eye/teeth/tongue meshes, single skin texture; 1.31M tris, always rendered.
    // Exact species unverified (filed as generic monitor lizard).
    key: 'animal:monitor',
    uid: 'a5a85a3f48da456fb61c9a3f432943aa',
    title: 'Monitor Lizard',
    creator: 'FreddyFoxFreddy',
    sourceUrl: 'https://sketchfab.com/3d-models/monitor-lizard-a5a85a3f48da456fb61c9a3f432943aa',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/animals/monitor.glb',
    sha256: 'd99a4f9755d50dde02339c77ce0de1aa38436124b3f434c477efcc3a6d4aa64c',
    sizeBytes: 9277740,
    faceCount: 1312088,
    targetHeight: 1.35,
    fitMode: 'length',
    modifications: 'Downloaded via official Sketchfab Download API (GLB 42,797,688 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles preserved) to 9,277,740 bytes. Blender-verified textured (body/eye/teeth/tongue meshes); world length 281.7 units (X-long) → length-fit.',
  },
  {
    // NEW (2026-12-15 quality improvement, AMZ-ANI-05): South American tapir.
    // First candidate paigewbreault 5ac8b025… REJECTED in Blender: a chrome
    // tapir SKULL (13 chunks, no UVs/textures), not an animal. This
    // edison_garcia whole-animal sculpt is the correct subject but shipped
    // untextured flat grey (no images, no vertex colours, glossy clay
    // material) — repaired in Blender (see modifications). Subspecies
    // T. t. colombianus of the slot species Tapirus terrestris.
    key: 'animal:tapir',
    uid: '0042bc0f94bc4c7c86ff3e1435d842a8',
    title: 'tapirus terrestris colombianus',
    creator: 'edison_garcia',
    sourceUrl: 'https://sketchfab.com/3d-models/tapirus-terrestris-colombianus-0042bc0f94bc4c7c86ff3e1435d842a8',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/animals/tapir.glb',
    sha256: 'd6633523ed40e1d7701a1f9f17030569825e0a13b0cfb9ee6c1f981fee0e115e',
    sizeBytes: 6066332,
    faceCount: 172478,
    // Model height:length = 0.596:1.16 (Blender). Height-fit 0.74 =
    // real shoulder ~0.9 m × 0.823 → length ≈1.9 m real. ✓
    targetHeight: 0.74,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 9,781,456 bytes). BLENDER REPAIR: source had no textures/vertex colours (flat 0.764-grey glossy clay) — painted procedural 2048² hide texture (dark brown-grey mottled, roughness 0.82, metallic 0) onto its UVMap and gave the separate eye meshes a near-black glossy material; visually verified in Blender (proboscis/ears/legs correct). Re-exported, then @gltf-transform prune/dedup/flatten/join/quantize + meshoptimizer simplify (345,000→172,478 tris) + Meshopt. The painted texture exported brighter than its Blender viewport look (rendered beige in the immersive explorer) — darkened with baseColorFactor [0.22,0.20,0.19] multiplier (in-app verified). Raw backup: .sketchfab-staging/blender-work/tapir2-raw-backup.glb.',
  },
  {
    // NEW (2026-12-15 quality improvement, AMZ-ANI-09): green anaconda,
    // coiled pose, fully textured (Blender-verified). Correct species
    // Eunectes murinus; earlier cenkerturhan1 candidate (9c053929…) stays
    // deferred (reticulated pattern, ~178 MB).
    key: 'animal:anaconda',
    uid: '5aea350d7129492b8ee0f502dbcaab0b',
    title: 'Sucuri-verde (Eunectes murinus)',
    creator: 'Do_real_ao_digital',
    sourceUrl: 'https://sketchfab.com/3d-models/sucuri-verde-eunectes-murinus-5aea350d7129492b8ee0f502dbcaab0b',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/animals/anaconda.glb',
    sha256: 'e937c370169d04adcb26a21323c3386e3e90696607c1a448a4812dfa63fcfd82',
    sizeBytes: 2398956,
    faceCount: 40674,
    // Coiled: fit by footprint diameter (source 0.147). 0.95 ≈ coiled
    // footprint ~1.15 m real × 0.823; uncoiled body would be ~4 m.
    targetHeight: 0.95,
    fitMode: 'width',
    modifications: 'Downloaded via official Sketchfab Download API (GLB 4,463,436 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles preserved) to 2,398,956 bytes. Blender-verified: single textured mesh (4×1024² images, 5 UV sets), coiled pose.',
  },
  {
    // NEW (2026-12-15 quality improvement, AMZ-ANI-10): poison dart frog.
    // Strawberry poison-dart frog (Oophaga pumilio 'blue jeans' morph) —
    // family Dendrobatidae matches the slot. 14 chunk meshes joined and
    // decimated in Blender (meshoptimizer simplify was a no-op on the
    // non-indexed chunk soup: 456,638 tris remained).
    key: 'animal:frog',
    uid: '97142ccef8c74650b34e0547b2812c2b',
    title: 'POISON DART FROG',
    creator: '2be3d',
    sourceUrl: 'https://sketchfab.com/3d-models/poison-dart-frog-97142ccef8c74650b34e0547b2812c2b',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/animals/frog.glb',
    sha256: 'e33a3a848003ea622417f97265798e5fdf1f1439d416f86499f3c2ad1e037e61',
    sizeBytes: 2839212,
    faceCount: 136992,
    // True scale: real height ~0.035 m × 0.823 ≈ 0.03 (length then ~0.06).
    targetHeight: 0.03,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 35,277,536 bytes). Blender: joined 14 chunk meshes (single lambert material, 1024² texture), Decimate collapse ratio 0.30 (456,640→136,992 tris; visual check vs raw passed), re-exported; then @gltf-transform prune/dedup/flatten/join/quantize/Meshopt to 2,839,212 bytes. Raw backup: .sketchfab-staging/blender-work/frog-raw-backup.glb.',
  },
  {
    // NEW (2026-12-15 quality improvement, AMZ-ANI-08): scarlet macaw in
    // flight (supersedes the rejected fudailshajahan/wattinstitution
    // candidates noted above). Blender-verified realistic feathered bird;
    // flying pose matches the subject's airborne spot.
    key: 'animal:macaw',
    uid: '3f6fce2f0b7748688dbb9947f26c42de',
    title: 'High Poly Macaw Flying 3D Model Free',
    creator: 'rt699448',
    sourceUrl: 'https://sketchfab.com/3d-models/high-poly-macaw-flying-3d-model-free-3f6fce2f0b7748688dbb9947f26c42de',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/animals/macaw.glb',
    sha256: '0d778b7bf7a47e42c7f09152e30c613cbcd2cf219443a986928330d25967efca',
    sizeBytes: 5645756,
    faceCount: 311554,
    // Flying: longest horizontal axis is wingspan/body axis (~1.9 source
    // units). 0.70 ≈ real wingspan ~0.85 m × 0.823.
    targetHeight: 0.7,
    fitMode: 'length',
    modifications: 'Downloaded via official Sketchfab Download API (GLB 56,140,096 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize + meshoptimizer simplify ratio 0.35, error 0.005: 890,185→311,554 tris + Meshopt) to 5,645,756 bytes. Blender-verified textured (4×1024² images, 5 UV sets), wings-spread flight pose.',
  },
  {
    // NEW (2026-12-15 quality improvement, SAH-ANI-06): desert scorpion.
    // Farkas-style articulated build (separate claw/tail/armor meshes),
    // textured; Blender-verified dark scorpion with raised stinger.
    key: 'animal:scorpion',
    uid: '32836c44c370455da53d489d55a508ea',
    title: 'Scorpion',
    creator: 'gozdemrl',
    sourceUrl: 'https://sketchfab.com/3d-models/scorpion-32836c44c370455da53d489d55a508ea',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/animals/scorpion.glb',
    sha256: '68198ba663aaad4ffd1ffa815ff58f30c97e87788d948152ecc7801d916fe258',
    sizeBytes: 15181120,
    faceCount: 196928,
    // True scale: body+tail ≈0.10 m real; length-fit 0.08 ≈ 0.10 × 0.823.
    targetHeight: 0.08,
    fitMode: 'length',
    modifications: 'Downloaded via official Sketchfab Download API (GLB 30,292,220 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize + meshoptimizer simplify ratio 0.45, error 0.005: 437,568→196,928 tris + Meshopt) to 15,181,120 bytes (six 1024² textures dominate). Blender-verified textured (Feet/Kanca/Kuyruk/Zirh/Alt_zirh/eyes materials).',
  },
  {
    // FOREST INSTANCE TREE (2026-12-15 Amazon rebuild): decimated derivative
    // of plant:mahogany (same source model/uid) for instanced mid-canopy
    // layers — the 356k-tri hero file stays for the featured tree. Geometry
    // decimated 356,736→33,227 tris (meshoptimizer, error 0.02); textures
    // preserved unchanged. Instanced in Biomes ForestGLB layer.
    key: 'plant:forest-mahogany',
    uid: '49c224f1a46f46b48462b5c0c13022df',
    title: 'Mahogany tree model (forest-instance decimation)',
    creator: 'Maskable',
    sourceUrl: 'https://sketchfab.com/3d-models/mahogany-tree-model-49c224f1a46f46b48462b5c0c13022df',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/forest-mahogany.glb',
    sha256: 'debd676e6e1af47d317231014be9ad0cf627f47c5feec1981a92780fd73333ba',
    sizeBytes: 1838080,
    faceCount: 33227,
    targetHeight: 6.0,
    modifications: 'Derived from plant:mahogany (GLB 28,474,472 bytes): @gltf-transform prune/dedup/flatten/join/quantize + meshoptimizer simplify (ratio 0.08, error 0.02) + Meshopt → 33,227 tris, 1,838,080 bytes. Textures unchanged.',
  },
  {
    // FOREST UNDERSTORY (2026-12-15 Amazon rebuild): bush cluster spatially
    // cropped from the user-provided Dirt Road Through Forest model
    // (99.Miles) — Forest_Bush material faces within 5 units of a dense
    // cluster centre, centred/grounded in Blender, then optimized. The
    // road model's conifer canopy/trunks were evaluated and rejected for
    // Amazon (temperate species); only species-neutral ground cover
    // (bush/grass/rock) is integrated from it.
    key: 'plant:forest-bush-a',
    uid: 'c4676cdf7715484382400ff63faffd45',
    title: '[UPDATE] Dirt Road Through Forest — Forest_Bush cluster A (extracted)',
    creator: '99.Miles',
    sourceUrl: 'https://sketchfab.com/3d-models/update-dirt-road-through-forest-c4676cdf7715484382400ff63faffd45',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/forest-bush-a.glb',
    sha256: '73926cb0a78192413f598cec9a826ab6118256dbb7e1d0f76ce641e34fc68e11',
    sizeBytes: 91816,
    faceCount: 259,
    targetHeight: 1.1,
    modifications: 'Extracted component of GLB 89,545,848 bytes (99.Miles): Blender spatial crop of Forest_Bush faces (radius 5), centred/grounded; @gltf-transform prune/dedup/flatten/join/quantize/Meshopt → 91,816 bytes.',
  },
  {
    key: 'plant:forest-bush-b',
    uid: 'c4676cdf7715484382400ff63faffd45',
    title: '[UPDATE] Dirt Road Through Forest — Forest_Bush cluster B (extracted)',
    creator: '99.Miles',
    sourceUrl: 'https://sketchfab.com/3d-models/update-dirt-road-through-forest-c4676cdf7715484382400ff63faffd45',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/forest-bush-b.glb',
    sha256: 'deeb1f26489c81ab8ff0218757de4190528875566b7b4dedfc10476423838a61',
    sizeBytes: 91196,
    faceCount: 213,
    targetHeight: 1.1,
    modifications: 'Extracted component of GLB 89,545,848 bytes (99.Miles): Blender spatial crop of Forest_Bush faces (radius 5), centred/grounded; @gltf-transform prune/dedup/flatten/join/quantize/Meshopt → 91,196 bytes.',
  },
  {
    key: 'plant:forest-tuft',
    uid: 'c4676cdf7715484382400ff63faffd45',
    title: '[UPDATE] Dirt Road Through Forest — Grass_Vegetation_Green tuft (extracted)',
    creator: '99.Miles',
    sourceUrl: 'https://sketchfab.com/3d-models/update-dirt-road-through-forest-c4676cdf7715484382400ff63faffd45',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/forest-tuft.glb',
    sha256: '8971ff167a51b57f401a70b107029fb9d04a883d8ce7d2d549efa2770a2873b9',
    sizeBytes: 159880,
    faceCount: 186,
    targetHeight: 0.5,
    modifications: 'Extracted component of GLB 89,545,848 bytes (99.Miles): Blender spatial crop of Grass_Vegetation_Green faces (radius 3), centred/grounded; @gltf-transform prune/dedup/flatten/join/quantize/Meshopt → 159,880 bytes.',
  },
  {
    key: 'plant:forest-rock-a',
    uid: 'c4676cdf7715484382400ff63faffd45',
    title: '[UPDATE] Dirt Road Through Forest — Broken_Rocks cluster A (extracted)',
    creator: '99.Miles',
    sourceUrl: 'https://sketchfab.com/3d-models/update-dirt-road-through-forest-c4676cdf7715484382400ff63faffd45',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/forest-rock-a.glb',
    sha256: '446f11dab4596ffd82571786cf15a2a4933b6ad24949e1339aaa1e11c4085740',
    sizeBytes: 471468,
    faceCount: 363,
    targetHeight: 0.7,
    modifications: 'Extracted component of GLB 89,545,848 bytes (99.Miles): Blender spatial crop of Broken_Rocks faces (radius 5), centred/grounded, textures downscaled 1024→512; @gltf-transform prune/dedup/flatten/join/quantize/Meshopt → 471,468 bytes.',
  },
  {
    key: 'plant:forest-rock-b',
    uid: 'c4676cdf7715484382400ff63faffd45',
    title: '[UPDATE] Dirt Road Through Forest — Broken_Rocks cluster B (extracted)',
    creator: '99.Miles',
    sourceUrl: 'https://sketchfab.com/3d-models/update-dirt-road-through-forest-c4676cdf7715484382400ff63faffd45',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/forest-rock-b.glb',
    sha256: '087a6cbda22bf551c3b5ecb78b1bc106bded669d9217e704c1fb055482e8b452',
    sizeBytes: 466056,
    faceCount: 242,
    targetHeight: 0.7,
    modifications: 'Extracted component of GLB 89,545,848 bytes (99.Miles): Blender spatial crop of Broken_Rocks faces (radius 5), centred/grounded, textures downscaled 1024→512; @gltf-transform prune/dedup/flatten/join/quantize/Meshopt → 466,056 bytes.',
  },
  {
    // RIVER PHASE (2026-12-15): puddle discs built in Blender with the
    // Puddled Ground PBR material from .arthur's texture model (its preview
    // planes are 129k-tri subdivisions — only the PBR texture set is used).
    // Textures downscaled 1024→512. Placed as instanced forest-floor puddles.
    key: 'plant:puddle-a',
    uid: '1377e83822084479ac248dd887e43594',
    title: 'Puddled Ground - PBR Seamless (disc A, derived)',
    creator: '.arthur',
    sourceUrl: 'https://sketchfab.com/3d-models/puddled-ground-pbr-seamless-1377e83822084479ac248dd887e43594',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/puddle-a.glb',
    sha256: '5b02acaacd4f55dd994a84d3d88128ae93927bb382965800ce4af57b91630a3f',
    sizeBytes: 1344604,
    faceCount: 28,
    // Flat disc: targetHeight is used as footprint diameter by the
    // instance layer's flat-asset fit (2 × authored radius 1.3).
    targetHeight: 2.6,
    modifications: 'Derived disc (r=1.3) with PBR material from GLB 31,695,628 bytes (.arthur): Blender disc mesh + material copy, textures downscaled to 512; @gltf-transform prune/dedup/flatten/quantize/Meshopt → 1,344,604 bytes.',
  },
  {
    key: 'plant:puddle-b',
    uid: '1377e83822084479ac248dd887e43594',
    title: 'Puddled Ground - PBR Seamless (disc B, derived)',
    creator: '.arthur',
    sourceUrl: 'https://sketchfab.com/3d-models/puddled-ground-pbr-seamless-1377e83822084479ac248dd887e43594',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/puddle-b.glb',
    sha256: '0939658b8e31f70fa299e9229cf5dcd3b2908ec1f4052e1e76fa1f3f4f42a284',
    sizeBytes: 1344780,
    faceCount: 28,
    targetHeight: 4.0,
    modifications: 'Derived irregular disc (r=2.0) with PBR material from GLB 31,695,628 bytes (.arthur): Blender disc mesh + material copy, textures downscaled to 512; @gltf-transform prune/dedup/flatten/quantize/Meshopt → 1,344,780 bytes.',
  },
  {
    key: 'plant:wet-ground',
    uid: 'b17c3653480542a587121ebf04229697',
    title: 'Ground Liquid (Leaves & Twigs) - PBR Seamless (disc, derived)',
    creator: '.arthur',
    sourceUrl: 'https://sketchfab.com/3d-models/ground-liquid-leaves-twigs-pbr-seamless-b17c3653480542a587121ebf04229697',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/wet-ground.glb',
    sha256: '814b0246f57c434de1ce6ab71e050bd0b2cb4dd82a6a047c57ba05e0d064ee92',
    sizeBytes: 1408976,
    faceCount: 28,
    targetHeight: 3.8,
    modifications: 'Derived irregular disc (r=1.9) with wet-leaves PBR material from GLB 31,640,192 bytes (.arthur): Blender disc mesh + material copy, textures downscaled to 512; @gltf-transform prune/dedup/flatten/quantize/Meshopt → 1,408,976 bytes.',
  },
];

export function sketchfabAsset(key: string): SketchfabAsset | undefined {
  return SKETCHFAB_ASSETS.find(a => a.key === key);
}

export function sketchfabAssetForMonument(monumentId: string): SketchfabAsset | undefined {
  return SKETCHFAB_ASSETS.find(a => a.key === `monument:${monumentId}`);
}

export function sketchfabAssetForSpecies(speciesId: string): SketchfabAsset | undefined {
  return SKETCHFAB_ASSETS.find(a => a.key === `animal:${speciesId}`);
}

export function sketchfabAssetForPlant(plantId: string): SketchfabAsset | undefined {
  return SKETCHFAB_ASSETS.find(a => a.key === `plant:${plantId}`);
}
