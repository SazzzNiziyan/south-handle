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
    key: 'plant:kapok',
    uid: 'local-kapok',
    title: 'Kapok Tree (Ceiba pentandra)',
    creator: 'Local',
    sourceUrl: '',
    license: 'CC0',
    licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/kapok.glb',
    sha256: 'local-kapok',
    sizeBytes: 0,
    faceCount: 0,
    targetHeight: 10,
    modifications: 'Local GLB from public/models/sketchfab/plants/kapok.glb. Kapok tree (Ceiba pentandra) with buttress roots and umbrella crown.',
  },
  {
    key: 'plant:mahogany',
    uid: 'local-mahogany',
    title: 'Mahogany Tree (Swietenia macrophylla)',
    creator: 'Local',
    sourceUrl: '',
    license: 'CC0',
    licenseUrl: 'http://creativecommons.org/publicdomain/zero/1.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/plants/mahogany.glb',
    sha256: 'local-mahogany',
    sizeBytes: 0,
    faceCount: 0,
    targetHeight: 10,
    modifications: 'Local GLB from public/models/sketchfab/plants/mahogany.glb. Mahogany tree (Swietenia macrophylla) with straight trunk and dense crown.',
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
  {
    // NEW (2026-12-16): wolf for Sahara environment.
    key: 'animal:wolf',
    uid: 'fdf0a7577fbf4d91b12f820b81f375ec',
    title: 'Midium poly Wolf animal 3D model free',
    creator: 'rt699448',
    sourceUrl: 'https://sketchfab.com/3d-models/midium-poly-wolf-animal-3d-model-free-fdf0a7577fbf4d91b12f820b81f375ec',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/animals/wolf.glb',
    sha256: 'c8e6a9fc89d33383a1fedc35499838ad00f49a184919c860b237bd874ed07064',
    sizeBytes: 4818240,
    faceCount: 134093,
    // SCALE FIX (2026-12-16): model authored ~2.0 units tall (shoulder); real wolf
    // shoulder ~0.75 m. Camel anchor 0.823 → targetHeight = 0.75 × 0.823 ≈ 0.62.
    targetHeight: 0.62,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 28,596,824 bytes, 335,259 tris). Custom desert pipeline (.sketchfab-staging/optimize-desert.mjs): simplify ratio 0.4 → 134,093 tris, colour textures capped 1024px + JPEG, Meshopt → 4,818,240 bytes. Blender-verified: 60+ materials merged to 1, dozens of textures baked to 3 maps, UVs preserved.',
  },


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
    // SOLE FOREST FOUNDATION (2026-12-17): user-assembled Amazon environment
    // exported from Blender as a single GLB. Contains the pine forest
    // foundation, all 9 remaining Amazon animals (positioned), Kapok +
    // Mahogany hero trees, and new supplied models (Mushroom, Wood Pile,
    // Mud Grassland, Hulunbeir River, Forest Warrior, Forest, Landscape
    // Mountains, Mononoke Spirit). Replaces Dirt Road foundation and all
    // extracted-instance forest layers (superseded). One GLB at every
    // distance; no LOD switching.
    key: 'plant:forest-model',
    uid: 'bef89be6b189456095db79107045d726',
    title: 'Pine Forest at Sunset (integrated Amazon foundation)',
    creator: 'Jagobo',
    sourceUrl: 'https://sketchfab.com/3d-models/pine-forest-at-sunset-bef89be6b189456095db79107045d726',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/amazon-rebuild-workspace1.glb',
    sha256: 'a311f605a0cc23c2bdc21ce55b68869e897fe4121676b641b993a100993d77b4',
    sizeBytes: 95668948,
    faceCount: 2434396,
    targetHeight: 10,
    modifications: 'Hosted locally (public/models/sketchfab/amazon-rebuild-workspace1.glb). User-assembled Amazon environment exported from Blender as single GLB. Contains pine forest foundation, all 9 remaining Amazon animals (positioned), Kapok + Mahogany hero trees, and new supplied models. Medium-quality compressed version (96 MB) selected for web delivery: preserves full 102-texture set and all geometry from original 145 MB file. GLB structure verified: 1 scene, 3485 nodes, 168 meshes, 57 materials, 102 textures, 2 buffers, 612 bufferViews, 769 accessors.',
  },
  {
    // SAHARA FOUNDATION (2026-12-16): sole desert land — replaces the
    // procedural dune plane. Blender Z-flatten x0.4 (relief ±2.2 at scene
    // scale), scaled to a 105-unit footprint, levelled pads (oasis/
    // settlement h=0; fort/cemetery local median), heightfield raycast to
    // src/data/desertHeight.ts. Existing animals/trees keep XZ placements.
    key: 'environment:desert-rocky-terrain',
    uid: '0abbd5ee9c404913bc815b7d59a505e3',
    title: 'Rocky Desert - Terrain',
    creator: 'artfromheath',
    sourceUrl: 'https://sketchfab.com/3d-models/rocky-desert-terrain-0abbd5ee9c404913bc815b7d59a505e3',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/environments/desert-rocky-terrain.glb',
    sha256: '5dc38cdd4af1588b4fb16167346ac3eefeded9e0b28a5116f383da75de55a8e5',
    sizeBytes: 3852604,
    faceCount: 320000,
    targetHeight: 105,
    fitMode: 'width',
    modifications: 'Downloaded via official Sketchfab Download API (GLB 12,058,124 bytes). Blender bake: Z-flatten x0.4, scale to 105-unit footprint and centre, level oasis (10,6 r6.5 h=0) + settlement (16,10 r5 h=0) pads and fort/cemetery pads (local median), raycast heightfield (105x105 @1m, 0 misses) to src/data/desertHeight.ts; @gltf-transform prune/dedup/flatten/join/quantize/Meshopt (triangles preserved 320,000) -> 3,852,604 bytes.',
  },
  {
    key: 'environment:desert-sj04',
    uid: '32067f5e5d89498aa1c6fb4f2ff09077',
    title: 'Desert SJ 04',
    creator: 'Tom36',
    sourceUrl: 'https://sketchfab.com/3d-models/desert-sj-04-32067f5e5d89498aa1c6fb4f2ff09077',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/environments/desert-sj04.glb',
    sha256: 'b4af4610a4cbb0bcff6d2e58e9d45efb2e6d30afeb30b3ee64a1603666b3dc8a',
    sizeBytes: 1309852,
    faceCount: 106995,
    targetHeight: 40,
    fitMode: 'width',
    modifications: 'Downloaded via official Sketchfab Download API (GLB 3,947,956 bytes). Optimized with @gltf-transform (prune/dedup/flatten/join/quantize/Meshopt, triangles preserved) -> 1,309,852 bytes. Placed as a sunk dune disc with its skull landmark on the NW horizon (centre -52,-34, sunk 7.5), clear of all preserved spots.',
  },
  {
    key: 'environment:desert-cemetery',
    uid: 'a1f9720658734589b3bb7369fe7c92a7',
    title: 'Desert, cemetery of spaceships',
    creator: 'krivolap.denis',
    sourceUrl: 'https://sketchfab.com/3d-models/desert-cemetery-of-spaceships-a1f9720658734589b3bb7369fe7c92a7',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/environments/desert-cemetery.glb',
    sha256: '0e38c7e3fcc7082bfd418260b1b7e9f47211e475f3b0cbebb85f9f40c4b355cf',
    sizeBytes: 13037832,
    faceCount: 483736,
    targetHeight: 17,
    fitMode: 'width',
    modifications: 'Downloaded via official Sketchfab Download API (GLB 61,139,544 bytes, 779,587 tris). Blender: removed 2 of 3 coincident duplicate ground-plane meshes (610,243 tris remain; top layer kept). Custom desert pipeline (.sketchfab-staging/optimize-desert.mjs): simplify ratio 0.3 error-bounded -> 483,736 tris, colour textures capped 1024px and re-encoded JPEG (data maps PNG), Meshopt -> 13,037,832 bytes.',
  },
  {
    // SUBSTITUTE (2026-12-16): the requested Ancient Desert Fort
    // (f95e6a6e748b4975bc5a9f435ac41333) is Editorial-licence and
    // non-downloadable (403) — cannot be integrated. This CC BY mudbrick
    // fort fills the landmark slot instead; see docs/asset-attributions.md.
    key: 'environment:desert-fort',
    uid: '9f11f998dd9844cbba4d9f6176ba286c',
    title: 'Mudbrick Fort (Arabian)',
    creator: 'IdkCallMeJunia',
    sourceUrl: 'https://sketchfab.com/3d-models/mudbrick-fort-arabian-9f11f998dd9844cbba4d9f6176ba286c',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/environments/desert-fort.glb',
    sha256: '284d24e1079d0724cfcd631d69c4717df4397c5ecc21b18aff3de83bcf6f735e',
    sizeBytes: 15617496,
    faceCount: 283750,
    targetHeight: 12,
    fitMode: 'width',
    modifications: 'Downloaded via official Sketchfab Download API (GLB 38,919,472 bytes, 283,750 tris). Blender re-export (KHR specular dropped to metallic-roughness); custom desert pipeline: colour textures capped 1024px + JPEG (data maps PNG), prune/dedup/flatten/join/quantize/Meshopt (triangles preserved) -> 15,617,496 bytes.',
  },
  {
    key: 'environment:cactus-prickly-pear',
    uid: '290ead6382604fb6b623dd0dc3deb07c',
    title: 'Cactus 2 (Downloadable)',
    creator: 'rhcreations',
    sourceUrl: 'https://sketchfab.com/3d-models/cactus-2-downloadable-290ead6382604fb6b623dd0dc3deb07c',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/environments/cactus-prickly-pear.glb',
    sha256: 'b1037109945999c7f8157e0956bf4642da1e9c2684449514b5325cd18dd92654',
    sizeBytes: 4311308,
    faceCount: 25182,
    targetHeight: 1.05,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 6,775,860 bytes). Blender re-export converted KHR SpecGloss to metallic-roughness (three drops SpecGloss diffuse -> white; kapok precedent), then @gltf-transform prune/dedup/flatten/join/quantize/Meshopt -> 4,311,308 bytes. Opuntia (prickly pear) dressing; not part of the preserved tree slots.',
  },
  {
    key: 'environment:cactus-barrel-senyul',
    uid: '5075567f087041dd8bd2a0131ccf7ec0',
    title: 'Cactus',
    creator: 'senyul',
    sourceUrl: 'https://sketchfab.com/3d-models/cactus-5075567f087041dd8bd2a0131ccf7ec0',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/environments/cactus-barrel-senyul.glb',
    sha256: '0c9afb052fad15552d4504c0b747c86ae1858826ce493e4b64ba2340b19190fb',
    sizeBytes: 2439024,
    faceCount: 137866,
    targetHeight: 0.55,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 32,630,404 bytes, KHR unlit). No-prune desert pipeline (prune/quantize would drop NORMAL -> black after runtime relight): simplify 0.15 -> 137,866 tris of 919,109 (10-chunk photogrammetry soup), Meshopt -> 2,439,024 bytes (original PNG texture kept; JPEG re-encode rendered white in-browser). Scan chunks include the specimen sand patch + label; placements sink 0.18 to bury them.',
  },
  {
    key: 'environment:cactus-columnar-megalith',
    uid: '1956c567a5d645a2b6ad752cd3418e37',
    title: 'Cactus',
    creator: 'megalitharchive',
    sourceUrl: 'https://sketchfab.com/3d-models/cactus-1956c567a5d645a2b6ad752cd3418e37',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/environments/cactus-columnar-megalith.glb',
    sha256: '841a486f74fcfb0de0bdd4d04ab74cb06ad6fe969315fea4de81ff7fe190bf7a',
    sizeBytes: 2079800,
    faceCount: 142956,
    targetHeight: 2.6,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 117,652,916 bytes, KHR unlit). No-prune desert pipeline (NORMAL preserved for runtime relight): simplify 0.05 -> 142,956 tris of 2,860,208 (27-chunk photogrammetry soup), vertex colours retained, Meshopt -> 2,079,800 bytes.',
  },
  {
    // SAHARA BED LAYER 2 (2026-12-16): wide red-sand sheet under/around the
    // Rocky playfield, extending the desert to the hamada ring.
    key: 'environment:desert-landscape',
    uid: '220c14d161e44e83be64f30f2034cf4b',
    title: 'Desert Landscape',
    creator: 'simonustal',
    sourceUrl: 'https://sketchfab.com/3d-models/desert-landscape-220c14d161e44e83be64f30f2034cf4b',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/environments/desert-landscape.glb',
    sha256: '2d7b56d217f1e86fe773e4a3a820d16043df5678f22de5808487858514960276',
    sizeBytes: 2031072,
    faceCount: 215128,
    targetHeight: 190,
    fitMode: 'width',
    rotationY: 0.6,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 20,221,796 bytes, 614,656 tris). Custom desert pipeline: simplify 0.35 -> 215,128 tris, colour texture capped 1024px + JPEG (normal map PNG), prune/dedup/flatten/join/quantize/Meshopt -> 2,031,072 bytes. Sunk beneath the Rocky playfield (group y=-11.6: surface max -1.3, below every preserved spot height >= -0.69) as the mid-distance bed layer.',
  },
  {
    // SAHARA BED LAYER 3 (2026-12-16): northern backdrop mountain range
    // behind the hamada ring (massif centred z=-85 in scene space).
    key: 'environment:desert-mountainous',
    uid: 'e52a730cae444a80b85ff1ee5bd20879',
    title: 'Mountainous Desert',
    creator: 'simonustal',
    sourceUrl: 'https://sketchfab.com/3d-models/mountainous-desert-e52a730cae444a80b85ff1ee5bd20879',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/environments/desert-mountainous.glb',
    sha256: 'cba81563003a31d01295db0d7c526d386cfb9fed3963e55dc345ea338a6dbbc2',
    sizeBytes: 2511076,
    faceCount: 262144,
    targetHeight: 170,
    fitMode: 'width',
    rotationY: 0.35,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 34,139,036 bytes, 1,048,576 tris). Custom desert pipeline: simplify 0.25 -> 262,144 tris, colour texture capped 1024px + JPEG (normal map PNG), prune/dedup/flatten/join/quantize/Meshopt -> 2,511,076 bytes. Placed as the northern backdrop range (centre z=-85, sunk group y=-6.2).',
  },
  {
    // NEW (2026-12-16): Dry Orchard Meadow HDRI for Amazon sunset lighting.
    // Poly Haven CC0 (author Alexander Scholten). Bundled locally.
    key: 'hdri:dry-orchard',
    uid: 'dry_orchard_meadow',
    title: 'Dry Orchard Meadow',
    creator: 'Alexander Scholten',
    sourceUrl: 'https://polyhaven.com/a/dry_orchard_meadow',
    license: 'CC0 Public Domain',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    environment: 'global',
    glbPath: '/hdri/dry-orchard.hdr',
    sha256: '8620704393b4fa985d0e1c4f1742b9c2',
    sizeBytes: 6319907,
    faceCount: null,
    targetHeight: 0,
    modifications: 'Downloaded from Poly Haven as 2k HDR, renamed to dry-orchard.hdr, placed in public/hdri/. CC0 licence — no attribution required.',
  },
  {
    // SAHARA VEGETATION: Umbrella Thorn Acacia (Vachellia tortilis)
    // Real GLB asset replacing procedural acacia. Three meshes: branches, leaves, trunk.
    // Wind animation via _WIND attribute. KHR_texture_basisu + EXT_meshopt_compression.
    key: 'plant:umbrella-acacia',
    uid: 'local-umbrella-acacia-v1',
    title: 'Umbrella Thorn Acacia (Vachellia tortilis) LOD1',
    creator: 'Community',
    sourceUrl: 'https://sketchfab.com/',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/vegetation/umbrella-acacia-v1-lod1.glb',
    sha256: '9c6516e53563004a7e65607f1af79414f89db362d6b199217d75c74080de4127',
    sizeBytes: 1172912,
    faceCount: 0,
    targetHeight: 6,
    modifications: 'Local asset (public/models/sketchfab/vegetation/umbrella-acacia-v1-lod1.glb). Three meshes: branches_lod1, leaves_lod1, trunk_lod1. Three materials: acacia_bark_lod1, acacia_twig_lod1, acacia_leaves_lod1. Four KTX2/Basis textures. EXT_meshopt_compression + KHR_texture_basisu. Wind animation via _WIND attribute. Scale ~4-6x in scene.',
  },
  {
    // SAHARA ANIMAL: Addax (Addax nasomaculatus) — critically endangered desert antelope
    // Low-poly Sketchfab model by Ailusoive (CC BY). 6 skinned meshes, 6 materials, vertex colours only.
    key: 'animal:addax',
    uid: 'b9ca1dbd956b4dbf9997c00852b40ef9',
    title: 'Lowpoly Addax',
    creator: 'Ailusoive',
    sourceUrl: 'https://sketchfab.com/3d-models/lowpoly-addax-b9ca1dbd956b4dbf9997c00852b40ef9',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/animals/addax.glb',
    sha256: 'ec8dc83dced74cc416f97a17b7e3ee601482bbfed5d617db79062076ae1e2d45',
    sizeBytes: 352596,
    faceCount: 1784,
    targetHeight: 1.2,
    modifications: 'Downloaded via official Sketchfab Download API. 6 skinned meshes, 6 materials (vertex colours, no textures). Rigged with 383 bones (JOINTS_0, WEIGHTS_0). CC BY license by Ailusoive. Scale ~1.0 in scene.',
  },
  {
    // SAHARA ANIMAL: Dorcas Gazelle (Gazella dorcas) — desert antelope
    // Tripo-generated model with single mesh, PBR material, 3 textures (base color, metallic/roughness, normal).
    key: 'animal:gazelle',
    uid: 'local-dorcas-gazelle-v1',
    title: 'Dorcas Gazelle',
    creator: 'Community',
    sourceUrl: 'https://sketchfab.com/',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'sahara',
    glbPath: '/models/sketchfab/animals/dorcas-gazelle.glb',
    sha256: 'f11ab9f5fffabcf186c713ae13e600650bdb7db2f3c53a1b03aff679d681d838',
    sizeBytes: 19522228,
    faceCount: 0,
    targetHeight: 0.8,
    fitMode: 'length',
    modifications: 'Local asset (public/models/sketchfab/animals/dorcas-gazelle.glb). Single mesh, 1 material, 3 textures (base color, metallic/roughness, normal). Tripo-generated. Scale ~1.0 in scene, fit by body length.',
  },
  {
    // AMAZON: Forest Warrior character (NEW_07_ForestWarrior_CC-BY)
    // CC-BY licensed character with full rig, hair system, and spear
    key: 'character:forest-warrior',
    uid: '19756bb009f14289921cacddf500fb47',
    title: 'Forest Warrior',
    creator: 'Sketchfab Community',
    sourceUrl: 'https://sketchfab.com/3d-models/forest-warrior-19756bb009f14289921cacddf500fb47',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/characters/forest-warrior.glb',
    sha256: 'local-forest-warrior',
    sizeBytes: 0,
    faceCount: 0,
    targetHeight: 1.8,
    modifications: 'Local placeholder (public/models/sketchfab/characters/forest-warrior.glb). CC-BY Sketchfab model. Full rig with hair, braids, and spear.',
  },
  {
    // AMAZON: Mononoke Forest Spirit (NEW_12_MononokeForestSpirit_FreeStandard)
    // FreeStandard licensed deer-like forest spirit with antlers and fur
    key: 'character:mononoke-spirit',
    uid: 'ffdb05ab46654d148d566a4870099b11',
    title: 'Mononoke Forest Spirit',
    creator: 'Sketchfab Community',
    sourceUrl: 'https://sketchfab.com/3d-models/mononoke-forest-spirit-ffdb05ab46654d148d566a4870099b11',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/characters/mononoke-spirit.glb',
    sha256: 'local-mononoke-spirit',
    sizeBytes: 0,
    faceCount: 0,
    targetHeight: 2.0,
    modifications: 'Local placeholder (public/models/sketchfab/characters/mononoke-spirit.glb). FreeStandard Sketchfab model. Deer-like spirit with antlers, fur, and glowing effects.',
  },
  {
    key: 'character:forest-warrior',
    uid: '19756bb009f14289921cacddf500fb47',
    title: 'Forest Warrior',
    creator: 'Sketchfab Creator (CC-BY)',
    sourceUrl: 'https://sketchfab.com/models/19756bb009f14289921cacddf500fb47',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'amazon',
    glbPath: '/models/sketchfab/characters/forest-warrior.glb',
    sha256: 'b0a82fedcce044b7ce5dcfa3f4c49e4376bb681d709c19e984434c00e7b81ce0',
    sizeBytes: 7444028,
    faceCount: null,
    targetHeight: 1.8,
    modifications: 'Exported from Blender workspace (NEW_07_ForestWarrior_CC-BY) with packed textures (23 embedded images, 9 materials, 54 meshes).',
  },
  {
    key: 'character:mononoke-forest-spirit',
    uid: 'ffdb05ab46654d148d566a4870099b11',
    title: 'Mononoke Forest Spirit',
    creator: 'Sketchfab Creator (Free Standard)',
    sourceUrl: 'https://sketchfab.com/models/ffdb05ab46654d148d566a4870099b11',
    license: 'Sketchfab Standard',
    licenseUrl: 'https://sketchfab.com/licenses',
    environment: 'amazon',
    glbPath: '/models/sketchfab/characters/mononoke-forest-spirit.glb',
    sha256: 'f7233ecf7f4d1f5e392455f483a1178d24124d5075d8a924de0389f1509b092d',
    sizeBytes: 41200560,
    faceCount: null,
    targetHeight: 2.0,
    modifications: 'Exported from Blender workspace (NEW_12_MononokeForestSpirit_FreeStandard) with packed textures (17 embedded images, 7 materials, 16 meshes).',
  },
  {
    key: 'future:dyson-sphere',
    uid: 'e8597f3d79684f9785933f102240dc1b',
    title: 'Dyson Sphere',
    creator: 'filobus',
    sourceUrl: 'https://sketchfab.com/3d-models/dyson-sphere-e8597f3d79684f9785933f102240dc1b',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/future/dyson-sphere.glb',
    sha256: 'b218bf203c6040ec53c57d4e3af4086024c8d6b91eeb1a93850dc322ed5af184',
    sizeBytes: 9450912,
    faceCount: 30953,
    targetHeight: 16,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 9,450,912 bytes).',
  },
  {
    key: 'future:drop-ship',
    uid: 'f090d29c86f5429e9f0b78b077ab4cd0',
    title: 'Drop ship v2',
    creator: 'marsmotion',
    sourceUrl: 'https://sketchfab.com/3d-models/drop-ship-v2-f090d29c86f5429e9f0b78b077ab4cd0',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/future/drop-ship.glb',
    sha256: 'f48eb06b7b2315f54f55b9d82eef572411bb5e94330fc2a7e07ec1d8c5ebf1fc',
    sizeBytes: 23047896,
    faceCount: 184246,
    targetHeight: 2.4,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 23,047,896 bytes).',
  },
  {
    key: 'future:aurora-g9-walker',
    uid: '943b364f0a01414c9828d345a19fb900',
    title: 'Aurora G9 Expedition Walker Mech',
    creator: 'jungle_jim',
    sourceUrl: 'https://sketchfab.com/3d-models/aurora-g9-expedition-walker-mech-943b364f0a01414c9828d345a19fb900',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/future/aurora-g9-walker.glb',
    sha256: '683f1a789d3c2160938b5c7b9bc010bbbd1c33b9ed25786dbc315e93e9970e9d',
    sizeBytes: 22949700,
    faceCount: 443076,
    targetHeight: 2.2,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 22,949,700 bytes).',
  },
  {
    key: 'future:spacex-falcon-heavy',
    uid: '2f11453207944cedba00e2c6c1aa1269',
    title: 'SpaceX Falcon Heavy',
    creator: 'sunnychen753',
    sourceUrl: 'https://sketchfab.com/3d-models/spacex-falcon-heavy-2f11453207944cedba00e2c6c1aa1269',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/future/spacex-falcon-heavy.glb',
    sha256: 'c7d3d5c72690cad55e41e2a04df3733e885594545490d18e6b7388e5fd7f57d7',
    sizeBytes: 1329412,
    faceCount: 25568,
    targetHeight: 3.0,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 1,329,412 bytes).',
  },
  {
    key: 'future:scifi-simple-dome',
    uid: 'd885fdb25ed846779fc711917fbeeed2',
    title: 'Sci- Fi / Future Building 2: Simple Dome',
    creator: 'nenkea',
    sourceUrl: 'https://sketchfab.com/3d-models/sci-fi-future-building-2-simple-dome-d885fdb25ed846779fc711917fbeeed2',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/future/scifi-simple-dome.glb',
    sha256: '40c496ec94465d8ec1497eea3e4445f970e45608aa422836f63ba5fc045e4bd2',
    sizeBytes: 3719072,
    faceCount: 47880,
    targetHeight: 0.9,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 3,719,072 bytes).',
  },
  {
    key: 'future:scifi-tower',
    uid: 'c271103cd2f84ed3992baeda6416bbb0',
    title: 'Sci-Fi Tower',
    creator: 'jonathan.leclerc96',
    sourceUrl: 'https://sketchfab.com/3d-models/sci-fi-tower-c271103cd2f84ed3992baeda6416bbb0',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/future/scifi-tower.glb',
    sha256: '3881b1d89bde793fd5e5635fc88ad5665c556fc87c4299fd947f86c0ed828c5f',
    sizeBytes: 3590012,
    faceCount: 3389,
    targetHeight: 1.2,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 3,590,012 bytes).',
  },
  {
    key: 'monument:statue-of-liberty',
    uid: '04a8e7b1ba9142ba8cebc6108cd5bb97',
    title: 'Statue of liberty',
    creator: 'Dystopia',
    sourceUrl: 'https://sketchfab.com/3d-models/statue-of-liberty-04a8e7b1ba9142ba8cebc6108cd5bb97',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/monuments/statue-of-liberty.glb',
    sha256: 'c98a529e07247eb89b20745df5016694091fac735022040815e337352a895fb4',
    sizeBytes: 5147688,
    faceCount: 19780,
    targetHeight: 3.2,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 5,147,688 bytes).',
  },
  {
    key: 'monument:big-ben',
    uid: '9a1c691fac774bcca4e2ba565c4c9d9b',
    title: 'Clock Tower (Big Ben)',
    creator: 'noears6',
    sourceUrl: 'https://sketchfab.com/3d-models/clock-tower-big-ben-9a1c691fac774bcca4e2ba565c4c9d9b',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/monuments/big-ben.glb',
    sha256: '727448eac6dae84491d42aa33eec9ff5d346917e01c4d4ce5892ada052d5dab0',
    sizeBytes: 2561624,
    faceCount: 38540,
    targetHeight: 3.4,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 2,561,624 bytes).',
  },
  {
    key: 'monument:charminar',
    uid: '82603f1fe3ed4c31b37786e2bc2b63b0',
    title: 'Charminar, Hyderabad',
    creator: 'upto21',
    sourceUrl: 'https://sketchfab.com/3d-models/charminar-hyderabad-82603f1fe3ed4c31b37786e2bc2b63b0',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'india',
    glbPath: '/models/sketchfab/monuments/charminar.glb',
    sha256: '2cd8f0b2d42856c2cfa609229301a9d717c138aaf83a8e8061ede804278396f0',
    sizeBytes: 4891652,
    faceCount: 58116,
    targetHeight: 3.0,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 4,891,652 bytes).',
  },
  {
    key: 'monument:christ-the-redeemer',
    uid: 'd143e5357efd42529777438d0f72c79c',
    title: 'Christ the Redeemer',
    creator: 'juang3d',
    sourceUrl: 'https://sketchfab.com/3d-models/christ-the-redeemer-d143e5357efd42529777438d0f72c79c',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/monuments/christ-the-redeemer.glb',
    sha256: '199a59b4a07e984c10823b67af78b91192d84b07807eee97702fea224e52fb84',
    sizeBytes: 3785780,
    faceCount: 58762,
    targetHeight: 3.2,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 3,785,780 bytes).',
  },
  {
    key: 'monument:sydney-opera-house',
    uid: '317b2d540f0a4f7e8d87dd3b0372712d',
    title: 'Sydney Opera House',
    creator: 'Nickardiamond',
    sourceUrl: 'https://sketchfab.com/3d-models/sydney-opera-house-317b2d540f0a4f7e8d87dd3b0372712d',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/monuments/sydney-opera-house.glb',
    sha256: '584749e10aca32d57c4a5c3aa65447273e01373ced2b6ad0132584ec7cd08a5f',
    sizeBytes: 11466660,
    faceCount: 62424,
    targetHeight: 2.6,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 11,466,660 bytes).',
  },
  {
    key: 'monument:eiffel-tower',
    uid: '8553f94d06e24cb4b0fde1080f281674',
    title: '( FREE ) La tour Eiffel',
    creator: 'Lambo_SC04',
    sourceUrl: 'https://sketchfab.com/3d-models/free-la-tour-eiffel-8553f94d06e24cb4b0fde1080f281674',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/monuments/eiffel-tower.glb',
    sha256: '3571047be62bbbbcce7b4b561531c8eff430302e0e2611c60a30842b79cdc1a2',
    sizeBytes: 5696176,
    faceCount: 147604,
    targetHeight: 3.6,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 5,696,176 bytes).',
  },
  {
    key: 'monument:burj-khalifa',
    uid: 'c1d6f5884c9c4a56b8d8f9c5555f1902',
    title: '( FREE ) Burj Khalifa Dubai',
    creator: 'Lambo_SC04',
    sourceUrl: 'https://sketchfab.com/3d-models/free-burj-khalifa-dubai-c1d6f5884c9c4a56b8d8f9c5555f1902',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/monuments/burj-khalifa.glb',
    sha256: '',
    sizeBytes: 23816932,
    faceCount: 661662,
    targetHeight: 3.8,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 23,816,932 bytes).',
  },
  {
    key: 'monument:hampi-chariot',
    uid: '1e8e9212dc874323af8d21c14d553f85',
    title: 'Hampi Chariot - Momento of Honor',
    creator: 'enormous',
    sourceUrl: 'https://sketchfab.com/3d-models/hampi-chariot-momento-of-honor-1e8e9212dc874323af8d21c14d553f85',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'india',
    glbPath: '/models/sketchfab/monuments/hampi-chariot.glb',
    sha256: '',
    sizeBytes: 12464728,
    faceCount: 112224,
    targetHeight: 2.8,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 12,464,728 bytes).',
  },
  {
    key: 'monument:ellora-caves',
    uid: '1a5ec1e212f9451e80dc051e97164d17',
    title: 'Ellora Caves | India',
    creator: 'hermes3',
    sourceUrl: 'https://sketchfab.com/3d-models/ellora-caves-india-1a5ec1e212f9451e80dc051e97164d17',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'india',
    glbPath: '/models/sketchfab/monuments/ellora-caves.glb',
    sha256: '',
    sizeBytes: 11670764,
    faceCount: 136512,
    targetHeight: 2.8,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 11,670,764 bytes).',
  },
  {
    key: 'monument:mount-everest',
    uid: 'e086183da4854416a606dc4f3bbea3ae',
    title: 'Mount Everest and Mountains – Tibet & Nepal',
    creator: 'arizonaguide',
    sourceUrl: 'https://sketchfab.com/3d-models/mount-everest-and-mountains-tibet-nepal-e086183da4854416a606dc4f3bbea3ae',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/monuments/mount-everest.glb',
    sha256: '',
    sizeBytes: 1175628,
    faceCount: 8192,
    targetHeight: 2.8,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 1,175,628 bytes).',
  },
  {
    key: 'monument:mount-fuji',
    uid: 'bb83a647e5a8481d85a4bb33119d40a5',
    title: 'Mount Fuji Volcano - Japan',
    creator: 'arizonaguide',
    sourceUrl: 'https://sketchfab.com/3d-models/mount-fuji-volcano-japan-bb83a647e5a8481d85a4bb33119d40a5',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/monuments/mount-fuji.glb',
    sha256: '',
    sizeBytes: 2534768,
    faceCount: 8192,
    targetHeight: 2.8,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 2,534,768 bytes).',
  },
  {
    key: 'monument:machu-picchu',
    uid: 'ce5fa32af6cf46ca9de57e1a780db651',
    title: 'Machu Picchu - Peru, Andes Mountains',
    creator: 'arizonaguide',
    sourceUrl: 'https://sketchfab.com/3d-models/machu-picchu-peru-andes-mountains-ce5fa32af6cf46ca9de57e1a780db651',
    license: 'CC Attribution',
    licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    environment: 'global',
    glbPath: '/models/sketchfab/monuments/machu-picchu.glb',
    sha256: '',
    sizeBytes: 2490908,
    faceCount: 8192,
    targetHeight: 2.8,
    modifications: 'Downloaded via official Sketchfab Download API (GLB 2,490,908 bytes).',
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
