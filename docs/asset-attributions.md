# Sketchfab Asset Attributions

All Sketchfab models below were obtained through the **official Sketchfab Data/Download APIs**
with a locally stored API token (never committed), under licences that permit redistribution
with attribution. Optimized files live in `public/models/sketchfab/`; raw downloads stayed in
the git-ignored `.sketchfab-staging/` directory.

| Internal key | Model | Creator | Licence | Source | Optimized file | Size (optimized) | SHA-256 |
|---|---|---|---|---|---:|---:|---|
| `monument:taj-mahal` | Taj Mahal | meshick | CC Attribution 4.0 | https://sketchfab.com/3d-models/taj-mahal-1c7e6ccc93d74681ae74c3d71c252789 | `models/sketchfab/monuments/taj-mahal.glb` | 4,219,308 bytes | `9cff17d639a1efcea0b55bb1ff37c7b6ff39c8347ad103c68c0a2e58b0be64ba` |
| `animal:camel` | camel | omarme37 | CC Attribution 4.0 | https://sketchfab.com/3d-models/camel-44ef2ea4b50a49e395e5e3ebbdc99f98 | `models/sketchfab/animals/camel.glb` | 1,252,984 bytes | `268c6de95078c47aec6022d4d956fed9b69ac899f73179c387438106cb01d43a` |
| `animal:jaguar` | jaguar | Ear.Rodriguez | CC Attribution 4.0 | https://sketchfab.com/3d-models/jaguar-91c61c329d2a4668816f81f08dfcd492 | `models/sketchfab/animals/jaguar.glb` | 1,889,608 bytes | `5808fd49f0835812f0723285833972f67c15f98dfa4943ac21db896e527947c8` |

Optimization: `@gltf-transform` prune/dedup/flatten/join (static models), quantize and
Meshopt compression; skins/animations preserved where present (jaguar). Original GLB sizes:
Taj Mahal 24,617,704 bytes · camel 1,913,204 bytes · jaguar 7,198,456 bytes.

## Reference models inspected (not integrated)

| Reference | UID | Finding |
|---|---|---|
| https://skfb.ly/prtVz — “Taj Mahal” by udayjeet | `7b43e635cbfb47719d5a124302b78579` | **Not downloadable** (Download API 403; 1,271,646 faces). Used as a quality benchmark only. |
| https://skfb.ly/6TYpC — “camel” by omarme37 | `44ef2ea4b50a49e395e5e3ebbdc99f98` | Integrated (see table above; CC-BY, 23,156 faces). |
| https://skfb.ly/oIIyu — “Bactrian Camel (Low Poly)” by Nyilonelycompany | `1fb4d897df2e4d12ab185302a36b3d5f` | **Excluded**: CC-BY-NC-SA licence (non-commercial) is incompatible with redistribution. |

## Follow-ups noted during integration

- A decimated Taj Mahal **low tier** is desirable; the procedural Taj currently serves as the
  instant lightweight tier in `LODModel`. The glTF-Transform `simplify` step needs its
  simplifier dependency wired for this version — tracked as a follow-up, not silently dropped.
- Texture recompression to WebP/KTX2 was not applied (installed glTF-Transform build has no
  sharp-backed image transforms); geometry quantize + Meshopt delivered the main size wins.
- Additional CC-BY candidates verified downloadable during discovery (for future rounds):
  Taj Mahal variants by NeyZ / mishrau60 (300–410k faces, heavier than the selected meshick model).
