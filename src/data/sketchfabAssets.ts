/* Sketchfab asset registry — the only place licensed GLB integration points
   are declared. Entries are added only after the official Download API has
   verified licence + downloadable status and the file has been optimized
   (see scripts/sketchfab-fetch.mjs and docs/asset-attributions.md).

   LOD tiers are expressed as camera-distance thresholds (world units):
   - distance <  nearDistance  → high-detail GLB (progressively loaded;
                                  procedural model stays visible until ready)
   - distance >= nearDistance  → lightweight representation (procedural
                                  fallback or low GLB), hysteresis prevents
                                  popping at the boundary. */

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
  /** distance below which the GLB replaces the lightweight representation */
  lodDistance: number;
  /** world height the normalized model should occupy */
  targetHeight: number;
  /** 'height' (default) scales by model height; 'width' scales by the larger
      horizontal footprint dimension — for flat assets such as the giant
      water lily whose height is near-zero. */
  fitMode?: 'height' | 'width';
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
    lodDistance: 12,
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
    lodDistance: 16,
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
    lodDistance: 15,
    targetHeight: 1.15,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 7,198,456 bytes). Optimized with @gltf-transform (prune/dedup/flatten/quantize/Meshopt; skin/animation preserved) to 1,889,608 bytes.',
  },
  {
    key: 'monument:humayuns-tomb',
    uid: 'cc265aafe6114c4384d200a773a02dcb',
    title: "Humayan's Tomb, Delhi, India",
    creator: 'bryanwhitney',
    sourceUrl: 'https://sketchfab.com/3d-models/humayans-tomb-delhi-india-cc265aafe6114c4384d200a773a02dcb',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'india',
    glbPath: '/models/sketchfab/monuments/humayuns-tomb.glb',
    sha256: '61b710b97cf012ee264331bc2e4958de2509f99a5ab6f3f4453ba4a6b437807a',
    sizeBytes: 507876,
    faceCount: 39600,
    lodDistance: 12,
    targetHeight: 3.2,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 1,437,568 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles preserved) to 507,876 bytes. Source uses KHR_materials_unlit; converted to lit PBR at runtime in LODModel.',
  },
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
    lodDistance: 12,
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
    lodDistance: 14,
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
    lodDistance: 12,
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
    lodDistance: 14,
    targetHeight: 1.0,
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
    sha256: '11f52d8c464c8f142aa56e1a797ef202ff1db009ad1866db0d3298281211edc7',
    sizeBytes: 2844772,
    faceCount: 83442,
    lodDistance: 15,
    targetHeight: 1.0,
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
    sha256: '08f2b4ee97f7c0bd4cc7cf9c832a042abf53fdf92740fdb250542c64d3b9e430',
    sizeBytes: 598796,
    faceCount: 112800,
    lodDistance: 15,
    targetHeight: 1.15,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 2,715,960 bytes). Optimized with @gltf-transform (prune/dedup/flatten/quantize/Meshopt; triangles and animations preserved) to 598,796 bytes. Source uses KHR_materials_unlit; converted to lit PBR at runtime in LODModel. Creator notes it is a stylized-but-detailed representation, so it is used only as the close-range detailed tier.',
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
    sha256: '3cab5998176769a928af2e9df643748775e63976115fa91e84553bd1b39d2246',
    sizeBytes: 148192,
    faceCount: 30114,
    lodDistance: 15,
    targetHeight: 1.1,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 1,278,248 bytes). Optimized with @gltf-transform (prune/dedup/flatten/quantize/Meshopt; triangles preserved) to 148,192 bytes. Vertex-coloured source (no image textures).',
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
    lodDistance: 20,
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
    lodDistance: 18,
    targetHeight: 2.2,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 23,334,876 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles and 16 textures preserved) to 8,387,532 bytes. Tamarix gallica, old/small-tree preset (genus Tamarix matches the Sahara tamarisk).',
  },
  {
    key: 'plant:acacia',
    uid: '872772bea02a4fb089d4c22df204a69c',
    title: 'Umbrella Thorn Acacia Tree white',
    creator: 'nicmitham',
    sourceUrl: 'https://sketchfab.com/3d-models/umbrella-thorn-acacia-tree-white-872772bea02a4fb089d4c22df204a69c',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/plants/acacia.glb',
    sha256: '01ab7f3cc37615c249aa42b873b4a0792cd1230bd044aea1267070648bcf2d96',
    sizeBytes: 220776,
    faceCount: 25064,
    lodDistance: 18,
    targetHeight: 2.6,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 4,274,284 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles preserved) to 176,624 bytes. Vertex-coloured source (no image textures) — “white” variant; reads pale against the erg. BLENDER REPAIR (2026-12-15): Blender audit confirmed the material was pure white (1,1,1), no UVs, no vertex colours — the cause of the white appearance. Repaired in Blender 5.3 by baking height-graded vertex colours (bark brown trunk → olive-green canopy) bound to Principled Base Color (roughness 0.95), re-exported and re-optimized to 220,776 bytes (25,064 tris preserved).',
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
    sha256: '08c389ed747a8b1f13e66039f5e4bd907726e8b8b20b228da2d727f134d0ffd8',
    sizeBytes: 29792032,
    faceCount: 1622318,
    lodDistance: 26,
    targetHeight: 9.0,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 177,720,808 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; 1,622,318 triangles and 9 textures preserved) to 29,792,032 bytes. Large hero asset: loads only within LOD distance; texture recompression (WebP/KTX2) remains a follow-up.',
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
    sha256: 'f64c8f110db94860568007defdbb46545a0d2f09e3408780281b73bdd6082ecc',
    sizeBytes: 955464,
    faceCount: 183069,
    lodDistance: 16,
    targetHeight: 1.7,
    fitMode: 'width',
    modifications: 'Downloaded via official Sketchfab Download API (GLB 6,408,080 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt; triangles preserved) to 955,464 bytes. Victoria amazonica pad (~2.8 m in source); vertex-coloured (Standard38A500/StandardA8A600).',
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
