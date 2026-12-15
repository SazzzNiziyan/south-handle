---
name: solaris-architecture
description: Use when working in the SOLARIS codebase — architecture, component organisation, environment/view registration, the Sketchfab asset registry, scene/GLB loading (LODModel, ImmersiveExplorer), navigation, shared components, coding conventions, or build verification.
---

# SOLARIS Architecture

SOLARIS is a static React 19 + TypeScript + Vite 7 SPA (no backend, no app
runtime env vars/API keys) rendering Three.js r179 scenes via React Three
Fiber 9.3 + Drei 10.7. Key versions (see `package.json`): three ^0.179.1,
@react-three/fiber ^9.3.0, @react-three/drei ^10.7.4, framer-motion ^12,
lucide-react, tailwindcss ^4 (@tailwindcss/vite), typescript ~5.8 strict.
Dev pipeline deps: @gltf-transform/* ^4.5.1, meshoptimizer ^1.3.0.
Build: `npm run build` = `tsc -b && vite build`. **There is no test or lint
script** — verification is a clean strict build plus manual smoke-testing of
the affected view. Do not claim tests pass; none exist. `scripts/finalize-check.ps1`
is currently an empty placeholder — never rely on it.

## Entry and app shell

- `index.html` — `#root`, Google Fonts (Cinzel/Inter/Space Grotesk), `/src/main.tsx`.
- `src/main.tsx` — `ReactDOM.createRoot(...).render(<React.StrictMode><App/></React.StrictMode>)`, imports `index.css` (Tailwind theme + global styles).
- `src/App.tsx` — shell + navigation. `type View = 'solar'|'earth'|'sahara'|'amazon'|'india'|'missions'|'compare'|'discover'`.
  Earth/India/Sahara/Amazon views are `React.lazy` code-split chunks
  (Sahara/Amazon are named exports `SaharaExplorer`/`AmazonExplorer` of
  `src/components/Biomes.tsx`, adapted with `.then(m => ...)`).
  `SolarCanvas` (SolarSystem) is eager. State: selected planet/satellite,
  `focusEpoch`/`satEpoch` fly-to counters, era (`EraId`), labels/orbits/speed,
  fullscreen stage, WebGL2 gate (`webglOK()` — fallback panel keeps the
  encyclopaedia readable without WebGL). View changes call
  `audio.setEnvironment(...)` mapping sahara→'sahara', amazon→'amazon',
  india/earth→'city', else 'space'.
- Repository (public): `SazzzNiziyan/south-handle`, default branch `primary`.
  `dist/` is committed (build-output churn in `git status` is normal here).

## Component organisation

```
src/
  App.tsx                  shell, nav, solar stage, panels wiring
  main.tsx, index.css, vite-env.d.ts
  components/
    SolarSystem.tsx        main solar-system Canvas scene (planets, ship, satellites, rings, eras)
    Spacecraft.tsx         ISS/Hubble/JWST/generic + Aurora vessel models
    Sections.tsx           PlanetInfoPanel, MissionsSection, CompareSection, LearnSection
    EarthExplorer.tsx      textured globe: continents, cities, monuments (lazy)
    IndiaExplorer.tsx      cities + monument viewer (lazy)
    ImmersiveExplorer.tsx  reusable full-screen close-up stage (see below)
    Biomes.tsx             SaharaExplorer + AmazonExplorer environments/wildlife (lazy)
    AnimalModels.tsx       procedural animal fallback models (behind GLBs via LODModel)
    MonumentModels.tsx     procedural monument fallback models (behind GLBs via LODModel)
    LODModel.tsx           progressive GLB swap wrapper (see Scene loading)
    textures.ts            procedural canvas textures
    AudioControls.tsx      sound panel UI
  film/                    settings.ts (types/defaults), presets.ts (5 presets),
                           store.ts (module store + localStorage + useFilm hook),
                           shaders.ts (GLSL), FilmPass.tsx (per-Canvas pass + fog bridge),
                           FilmPanel.tsx (effects UI, shared by every view)
  audio/engine.ts          WebAudio synthesized score/ambience/SFX buses (no audio files)
  data/                    typed datasets + byId accessors: planets.ts (PLANETS, PLUTO,
                           planetById), missions, satellites (satById), eras (eraById),
                           landmarks, earth, india, wildlife, sketchfabAssets.ts (registry)
```

The README architecture/structure sections predate `ImmersiveExplorer`,
`LODModel`, and the Sketchfab registry — **the code above is the truth** when
README and `src/` disagree.

## Environment registration

There is no central registry call. An "environment" is: (1) an `App` `View`
branch (Sahara/Amazon from `Biomes.tsx`, Earth, India — all lazy), (2) a
`SketchfabEnvironment` value in the asset registry (`'sahara'|'amazon'|'india'|'global'`),
(3) its audio environment + film treatment via the shared store. Registering
a new GLB into an environment = registry entry (below) + consumption point
(`sketchfabAssetForSpecies/Plant/Monument`, or direct `asset` prop) +
attribution. Never invent a parallel registration mechanism.

## Asset registry (`src/data/sketchfabAssets.ts`)

The registry is the **only** place licensed GLB integration points are
declared. An entry is added only after the official Download API verified
licence + downloadable status and the file was optimised (scripts pipeline)
and recorded in `docs/asset-attributions.md`.

`SketchfabAsset` fields: `key` (`monument:`/`animal:`/`plant:` prefixed),
`uid`, `title`, `creator`, `sourceUrl`, `license`, `licenseUrl`,
`environment`, `glbPath` (under `public/models/sketchfab/{animals,plants,monuments}/`),
`sha256`, `sizeBytes`, `faceCount`, `lodDistance`, `targetHeight`,
`fitMode?: 'height'|'width'|'length'`, `rotationY?`, `modifications`
(before/after bytes + transform list — keep this convention, including
in-code SCALE FIX / BAKED STATIC dated comments where applicable).
Helpers: `sketchfabAsset(key)`, `sketchfabAssetForMonument(id)`,
`sketchfabAssetForSpecies(id)`, `sketchfabAssetForPlant(id)` (prefix lookup).
Current state: 20 GLBs integrated (5 monuments, 9 animals, 6 plants);
staged raw candidates live in git-ignored `.sketchfab-staging/`.

## Scene loading

- **LODModel** (`components/LODModel.tsx`): procedural `children` render
  instantly; within `asset.lodDistance` the GLB loads in background
  (`useGLTF` + inner `Suspense`); on arrival it is cloned, `relightUnlit`
  converts `KHR_materials_unlit`/`MeshBasicMaterial` to lit PBR, and
  `normalizeScene` grounds/centres/scales it (fit by height, or footprint
  diameter for `width`, or longest horizontal axis for `length`). Beyond
  `lodDistance × 1.25` (hysteresis) the fallback returns and GLB
  geometry/materials/textures are disposed. Load errors permanently fall
  back per-asset via `GLBErrorBoundary` — **the scene must never blank**.
  Caution baked into the code: clones share cached materials — never dispose
  shared cache materials; only dispose clone-owned resources.
- **ImmersiveExplorer** (`components/ImmersiveExplorer.tsx`): reusable
  full-screen close-up stage. `ExplorationSubject {id, asset?, fallback?,
  info: ExplorationInfo, accent, environmentPreset?}`; `GLBSubject` +
  `normalizeForStage` (max-dimension fit, width-mode exception), rotating
  holo-platform stage, Drei `Environment` IBL preset (`sunset|forest|city`),
  orbit controls, info/attribution panel. Explorers pass either a registry
  `asset` (with procedural `fallback`) or fallback-only subjects.
- Film pass: every Canvas mounts `FilmPass` (HalfFloat RT → bright-pass blur
  → composite shader → ACES/sRGB) driven by `film/store.ts`; master-off
  restores the exact direct render. Fog bridge scales scene fog from film
  settings and restores it — do not permanently mutate scene fog/renderer
  state. DPR capped (~1.75), views lazy-loaded.

## Navigation

Header nav (`go(view)` — instant scroll reset) switches views; in-solar
anchors (`Planets`/`About`) scroll within the solar page. Planet
sidebar/chips select → `focusEpoch` fly-to in `SolarCanvas`; satellites via
`satEpoch`; time-travel eras via the era strip; Escape closes the planet
panel; fullscreen toggles the stage element. Predicate/state lives in
`App.tsx` — extend it there, not with a router (none is used).

## Shared components

`LODModel` (every GLB consumer), `ImmersiveExplorer` (every close-up),
`FilmPanel`/`FilmPass` (every view), `AudioControls`, `textures.ts`
procedural textures, `Sections.tsx` panels. Reuse these before creating
one-off equivalents; procedural models in `AnimalModels`/`MonumentModels`
exist as LOD fallbacks and honest labelled approximations — not as
realistic substitutes (see realistic-3d-environment-design skill).

## Coding conventions (observed — follow file-local style)

- TypeScript strict, `isolatedModules`, `noEmit`; `noUnusedLocals/Parameters`
  are **off** — the build will not catch unused code, so don't rely on it.
- Typed `data/` modules with `byId` accessors; React state for navigation;
  tiny module store pattern for cross-canvas settings (film). No global
  state library, no router, no backend calls from app code (runtime network
  = fonts/textures/photos only).
- Comments explain *why* (especially scale fixes with dates and measured
  values); UI copy honestly labels approximations/stylisation.
- Fidelity rules: NASA-sourced data values; settled scale anchors live in
  `docs/required-3d-assets.md` (§2 audit) — change registry `targetHeight`
  deliberately, with the arithmetic in a comment.
- Verify changes with `npm run build`; smoke-test the affected view in the
  browser (`npm run dev`). No `AGENTS.md` bypasses: Sketchfab credential
  rules in sketchfab-asset-verification skill are absolute.
