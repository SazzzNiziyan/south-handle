<div align="center">

<img src="docs/assets/solaris-hero.svg" alt="SOLARIS — animated stylised solar system" width="100%"/>

# SOLARIS

### Explore the Universe. Discover the Unknown. Experience Reality in Three Dimensions.

**An interactive 3D cinematic exploration experience — from the Sun's corona to the streets of Varanasi.**

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)](#technology-stack)
[![Three.js](https://img.shields.io/badge/Three.js-r179-000000?logo=three.js&logoColor=fff)](#technology-stack)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=fff)](#technology-stack)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=fff)](#technology-stack)
[![WebGL](https://img.shields.io/badge/WebGL-2-990000?logo=webgl&logoColor=fff)](#technology-stack)

[Installation](#installation-and-setup) · [Film Effects](#cinematic-film-effects) · [Audio Experience](#audio-experience) · [Architecture](#architecture) · [Features](#implemented-features) · [Roadmap](#roadmap)

</div>

---

## Introduction

**SOLARIS** is a browser-based, interactive 3D exploration experience built with React Three Fiber and Three.js. It combines a real-time solar-system simulation, planetary science, Earth geography, wildlife ecosystems, architecture, and history into one continuous journey — from deep space, down to planetary surfaces, deserts, rainforests, and the streets of Indian cities.

Every quoted measurement follows NASA/ESA reference values, even where the 3D scene compresses distances for legibility. The experience is rendered through a custom cinematic post-processing pipeline — film grain, halation, lens distortion, flare, vignette, haze and fog — that can be tuned live, effect by effect, in a professional Film Effects panel.

### What makes SOLARIS different

- **One continuous world, many scales** — orbit the Sun, fly to a planet, then descend to Earth, the Sahara, the Amazon, or an Indian monument without leaving the application.
- **A real cinematic pass, not an overlay** — a GPU shader pipeline (bright-pass blur, halation, flare, grain, distortion, vignette) applied inside every canvas.
- **Original synthesized audio** — ambience, effects and a cinematic score are generated live with WebAudio; no audio files, no autoplay.
- **Honest approximations** — time-travel eras, satellite orbits and monument models are labelled as approximations where they are stylised.
- **No backend, no build secrets** — a static Vite/React app with code-split views.

---

## Visual Showcase

> **Asset note:** this repository does not yet contain application screenshots or recordings. The hero above is an original animated SVG created for this README — a stylised illustration, not a capture of the running app. Capture real screenshots/GIFs from `npm run dev` and drop them into `docs/assets/` (see [Requested assets](#requested-assets)).

| View | What to look for |
|---|---|
| **Solar System** (`Explore`) | Sun, 8 planets + Pluto, asteroid belt, mini moons, click-to-fly camera |
| **Spaceship** | Fictional XSS *Aurora* vessel with glowing trail, flybys, Follow-ship camera |
| **Satellites** | ISS, Hubble, JWST, GPS, weather, Earth-observation, comms, Mars orbiter |
| **Time Travel** | 5 eras with animated scene changes and contextual notes |
| **Saturn close-up** | Custom shader rings (C/B/A/Encke/F) + icy particle ring |
| **Planet landmarks** | Photo cards with formation + scientific significance |
| **Earth Explorer** | Continents, cities, monuments, mountains/oceans on a textured globe |
| **India Explorer** | 10 cities, 18 monuments with orbitable 3D models |
| **Sahara Explorer** | fBm dunes, oasis, day/night, instanced rocks/grass, 6 animals + 4 plants |
| **Amazon Explorer** | Instanced forest, river ribbon, mist + light shafts, 12 animals + 7 plants |
| **Film Panel** | 7 effects, 5 presets, live GPU preview in every view |

### Requested assets

The following captures would complete this section — none exist in the repo yet, so none are fabricated here:

- `docs/assets/solar-system-hero.gif` — slow orbital pull-back of the main scene
- `docs/assets/film-panel.gif` — adjusting grain/halation/vignette live
- `docs/assets/sahara.gif`, `docs/assets/amazon.gif` — biome fly-throughs
- `docs/assets/india-taj.gif` — orbiting the Taj Mahal 3D model
- `docs/assets/saturn-rings.gif` — cinematic Saturn ring zoom


## Cinematic Film Effects

SOLARIS renders every 3D view through a single custom GPU pass (`src/film/`). The scene renders into a multisampled HalfFloat target, a bright-pass separable blur feeds halation/flare, and one composite shader applies the grade before ACES tone mapping and sRGB output. Turning the master switch off bypasses the pass entirely and restores the exact original direct render.

Open the panel from the **Film** button in the solar-system control bar. Every slider, toggle and colour picker updates the running scene immediately; settings persist in `localStorage` and stay editable after loading any preset.

### The seven effects

| Effect | What it does | Parameters |
|---|---|---|
| **Film Grain** | Fine organic 35mm grain, cell-quantised hash noise with temporal stepping; stronger in shadows | On/Off · Density · Size · Speed · Intensity |
| **Haze** | Soft distance-based atmospheric wash (screen-space) + real scene-fog scaling | On/Off · Density · Intensity · Colour · Depth |
| **Fog** | Height-pooled ground fog in-shader + real scene-fog scaling | On/Off · Density · Intensity · Height · Colour · Distance |
| **Halation** | Bright-pass blur tinted and added back — warm light bleeding around highlights | On/Off · Intensity · Radius · Threshold · Colour |
| **Lens Distortion** | Barrel/pincushion remapping with optional RGB channel separation at edges | On/Off · Amount · Type (Barrel/Pincushion) · Chromatic Aberration |
| **Lens Flare** | Ghosts + horizontal streak sampled from the blurred bright pass — only visible where bright pixels actually are | On/Off · Intensity · Threshold · Size · Colour |
| **Vignette** | Smooth optical edge darkening | On/Off · Intensity · Size · Smoothness · Roundness |

### Global controls & presets

- **Master Film Effects** — disables the whole pass without losing per-effect settings.
- **Global Intensity** — scales enabled effects together.
- **Reset All** / per-effect reset.
- **Save / Load Preset** — your own mix, persisted locally.

| Preset | Character |
|---|---|
| **IMAX Documentary** | Very subtle grain, natural depth, minimal distortion |
| **Interstellar Inspired** | Atmospheric grade, fine grain, gentle halation + vignette |
| **35mm Film** | Visible organic grain, warm halation, natural contrast |
| **Sci-Fi Cinema** | Cosmic haze, controlled flare, fine grain |
| **Vintage Film** | Coarse grain, strong halation, pronounced vignette |

---

## Audio Experience

All audio is **synthesized live with WebAudio** (`src/audio/engine.ts`) — no audio files, no licensing exposure, and nothing plays until you press **Enable sound** (browser autoplay rules respected).

| Layer | Content | Controls |
|---|---|---|
| **Cinematic score** | Original deep drone + evolving triads + sparse felt-piano arpeggio, with gentle swells on discoveries/transitions | Music on/off · Music volume |
| **Ambience** | Space pad; Sahara wind + sand; Amazon river/insects/birdsong; city wash | Ambient on/off · Environment switcher |
| **Effects** | Subtle selection, zoom and discovery tones | Effects on/off |
| **Master** | Overall output | Mute · Volume |

Music runs on its own gain/filter bus, so changing scenes never stacks overlapping tracks and music controls never disturb ambience or effects. Transitions fade smoothly.

---

## 3D Environments and Exploration

### Solar System & space infrastructure
- Sun with procedural texture + glow sprite; 8 planets + Pluto with NASA-based data (diameter, mass, gravity, periods, temperatures, moons, missions) in tabbed panels.
- **Planetary landmarks dossier** — 21 features across all bodies (Caloris Basin, Olympus Mons, Great Red Spot, Cassini Division, Verona Rupes…) with genuine NASA/ESA imagery via Wikimedia, formation and significance.
- **Saturn rings** — custom `ShaderMaterial`: radially-banded C/B/Cassini/A/Encke/F rings with forward-scattering brightening (water-ice particles, not metal) + 2,600 icy particles.
- **XSS *Aurora*** — fictional exploration vessel flying planet-to-planet routes with a glowing trail, cinematic dwells, discovery toasts, pause/resume and Follow-ship camera.
- **Satellites** — ISS, Hubble, JWST (at L2), GPS, weather, Earth-observation, communications and a Mars orbiter; enlarged for visibility with stylised orbits (labelled as such), each with a mission data panel.
- **Time Travel** — Present Day, Early Solar System (protoplanetary disc + comet), Dinosaur Era, Ancient Civilizations, Future Exploration (speculative station, labelled). Approximations carry inline disclaimers.

### Earth, India, Sahara, Amazon
- **Earth Explorer** — textured globe with continents, 32 cities, 20 monuments, mountains/oceans/rivers/deserts; search + fly-to + photo/history panels.
- **India Explorer** — 10 cities (Delhi → Lucknow) and 18 monuments with orbitable procedural 3D models in a dedicated viewer (Taj Mahal, Hawa Mahal, India Gate, Lotus Temple, CSMT, ghats, imambaras…). Models are honest simplified reconstructions — no licensed GLBs were available — and are labelled as such; each pairs with a real Wikimedia photograph.
- **Sahara Explorer** — fBm dune field with slope-based sand/rock colouring, procedural sand map+bump, oasis pool, day/night cycle, drifting sand, instanced rocks (90) and grass (260); 6 clickable animals and 4 plants with habitat/diet/adaptation/conservation data.
- **Amazon Explorer** — fBm terrain with leaf-litter/moss, channel-following river ribbon, instanced forest (~46 trees, per-instance variation) and 420 undergrowth ferns, waterfall, giant water lilies, mist and volumetric-style light shafts; 12 animals and 7 plants, click to inspect.

Animals and plants are stylised low-poly models built from primitives, prioritising recognisable silhouettes and educational panels over photoreal meshes.

---

---

## Technology Stack

| Category | Technology |
|---|---|
| Frontend | React 19, TypeScript 5.8 (strict), Tailwind CSS 4 |
| 3D rendering | Three.js r179, React Three Fiber 9, @react-three/drei 10 |
| Graphics / shaders | Custom GLSL (`ShaderMaterial`): Saturn rings, film composite, bright-pass blur |
| Animation / UI motion | Framer Motion 12, Lucide icons |
| Audio | WebAudio (fully synthesized — no audio assets) |
| Data & imagery | Local typed datasets (`src/data/`); planet textures (threex.planets set); photographs via Wikipedia/Wikimedia API at runtime |
| Build | Vite 7 (`@vitejs/plugin-react`, `@tailwindcss/vite`), `tsc -b` type-check |
| Backend | None — static single-page application |
| Deployment | Any static host (`npm run build` → `dist/`) |

There are no environment variables and no API keys. The only runtime network calls are texture/photo fetches described above.

---

## Architecture

```mermaid
flowchart LR
    subgraph UI["React UI (App.tsx)"]
        NAV[Views: solar · earth · sahara · amazon · india · missions · compare · discover]
        PANEL[FilmPanel]
        AUDIOUI[AudioControls]
    end
    subgraph STORE["Film store (src/film/store.ts)"]
        SETTINGS[(FilmSettings<br/>localStorage)]
    end
    subgraph CANVAS["Each R3F Canvas"]
        SCENE[Scene + OrbitControls]
        PASS[FilmPass: RT → bright blur → composite shader]
        FOG[Fog bridge]
    end
    subgraph AUDIO["Audio engine (src/audio/engine.ts)"]
        SCORE[Cinematic score bus]
        AMB[Ambience / environments]
        SFX[Effects]
    end
    PANEL --> SETTINGS
    SETTINGS --> PASS
    SETTINGS --> FOG
    SCENE --> PASS
    AUDIOUI --> SCORE
    AUDIOUI --> AMB
    AUDIOUI --> SFX
    NAV --> SCENE
```

```mermaid
flowchart TB
    RENDER[Scene render<br/>linear HDR, no tonemapping] --> RT[HalfFloat RT<br/>4× MSAA]
    RT --> BRIGHT[Bright-pass + separable blur ×2<br/>halation / flare source]
    RT --> COMP[Composite shader<br/>grain · haze/fog · halation · distortion+CA · flare · vignette]
    BRIGHT --> COMP
    COMP --> OUT[ACES + sRGB → screen]
    MASTER0{Master off?} -->|yes| DIRECT[Direct render<br/>original pipeline]
    RENDER -.->|bypass| DIRECT
```

**Key design decisions**

- **One pass per canvas, zero new dependencies** — built on three's own render targets and `ShaderMaterial`; bypassed entirely when master is off (renderer tone mapping/output colourspace restored).
- **Priority-1 `useFrame`** takes over rendering per R3F semantics; a try/catch fail-safe falls back to direct rendering rather than ever blanking a canvas.
- **Fog bridge** captures each scene's original fog and scales it from the Haze/Fog controls (density, colour, near/far pull) — restored exactly on master-off; nothing is permanently mutated.
- **Code-split views** — Earth/Sahara/Amazon/India load lazily; DPR capped at 1.75–2; instanced scatter/forest keeps draw calls low; textures generated on canvas (no downloads).
- **State** — React state for navigation; a tiny module store with subscriptions for film settings (shared by panel + every pass, persisted automatically).

---

## Installation and Setup

**Prerequisites:** Node.js 18+ and npm. No environment variables are required.

```bash
git clone https://github.com/SazzzNiziyan/south-handle.git
cd south-handle
npm install
npm run dev        # http://localhost:5173
```

| Command | Description |
|---|---|
| `npm run dev` | Vite development server with HMR |
| `npm run build` | `tsc -b` type-check + production build to `dist/` |
| `npm run preview` | Serve the production build locally |

**Deployment:** deploy the static `dist/` output to any static host (Vercel, Netlify, GitHub Pages, nginx…). No server configuration or environment variables are needed. A WebGL2-capable browser is required for the 3D experience; planet data remains readable without it.

> There are currently no automated test or lint scripts in `package.json`; verification is `npm run build` (strict TypeScript) plus manual smoke-testing of each view. Adding tests/lint is on the [roadmap](#roadmap).

---

## Project Structure

```
src/
├── App.tsx                 App shell: navigation, solar stage, control bar
├── main.tsx                React entry
├── index.css               Tailwind theme + global styles
├── film/                   Cinematic post-processing system
│   ├── settings.ts         Effect types + defaults
│   ├── presets.ts          5 named presets (full parameter sets)
│   ├── store.ts            Shared store, persistence, React hook
│   ├── shaders.ts          Bright-pass, blur, composite GLSL
│   ├── FilmPass.tsx        Per-canvas render pass + fog bridge
│   └── FilmPanel.tsx       Film Effects control panel UI
├── audio/
│   └── engine.ts           WebAudio engine: score, ambience, SFX buses
├── components/
│   ├── SolarSystem.tsx     Main scene: planets, ship, satellites, rings, eras
│   ├── Spacecraft.tsx      ISS / Hubble / JWST / generic sat / Aurora models
│   ├── Sections.tsx        Planet panel, missions, compare, learn/quiz
│   ├── EarthExplorer.tsx   Globe: continents, cities, monuments, features
│   ├── IndiaExplorer.tsx   India cities + 3D monument viewer
│   ├── MonumentModels.tsx  Procedural monument models (12 archetypes)
│   ├── Biomes.tsx          Sahara + Amazon environments & wildlife UI
│   ├── AnimalModels.tsx    Procedural animal models (18 species kinds)
│   └── AudioControls.tsx   Sound panel (score / ambience / effects)
└── data/                   Typed datasets: planets, missions, satellites,
                            eras, landmarks, earth, india, wildlife
docs/assets/                README imagery (animated hero SVG)
```


## Implemented Features

- Interactive solar system: 8 planets + Pluto, Sun, asteroid belt, mini moons, orbit/zoom/pan controls, click-to-fly camera, labels/orbits toggles, speed control, planet sidebar
- Rich planet panels: NASA-based statistics, tabs (overview/surface/atmosphere/exploration/landmarks/facts/moons), landmark photo dossier
- Saturn shader rings with Cassini/Encke structure and forward-scattering; icy particle ring
- Exploration vessel (*Aurora*) with trails, flybys, discovery toasts, pause/resume, Follow-ship camera
- 8 satellites with fly-to data panels (ISS detailed model, Hubble, JWST…)
- Time Travel: 5 eras with animated scene changes and honest disclaimers
- Earth Explorer: continents, cities, monuments, geography features, search, fly-to
- India Explorer: 10 cities, 18 monuments, orbitable procedural 3D models + photographs + history
- Sahara Explorer: fBm dunes, procedural sand textures, oasis, day/night, wind-blown sand, instanced rocks/grass, 6 animals + 4 plants
- Amazon Explorer: instanced forest + undergrowth, river ribbon, waterfall, mist + light shafts, 12 animals + 7 plants
- Missions encyclopaedia, planet comparison tool, Learn & Quiz (timeline, facts, quiz)
- Cinematic Film Effects panel: 7 GPU effects, master/global controls, 5 presets, save/load custom preset, per-effect reset, persistence — live in every view
- Synthesized audio: cinematic score bus (independent volume/toggle), 4 environment soundscapes, subtle SFX, master mute/volume; gesture-gated, smooth fades

## Roadmap

Planned improvements — not yet implemented:

- Real application screenshots/GIFs for the Visual Showcase (assets listed above)
- Automated tests (unit/component) and ESLint in CI
- GLB/GLTF asset pipeline with Draco/Meshopt compression + LOD for animals/monuments in place of procedural models, where properly licensed assets can be sourced
- Higher-fidelity terrain (real elevation/satellite data tiles) for Sahara/Amazon
- Depth-aware fog/haze (true volumetric scattering) in the film pass
- Additional eras, celestial bodies (dwarf planets, notable asteroids/comets), and guided tours
- Accessibility pass (full keyboard navigation of panels, reduced-motion defaults) and mobile layout polish
- Optional shareable preset URLs / import-export for film settings

---

## Contributing

Contributions are welcome. Suggested workflow:

1. Fork the repository and create a feature branch from `main`.
2. `npm install && npm run dev` — keep changes inside the existing architecture (`src/film`, `src/components`, `src/data`, `src/audio`).
3. Run `npm run build` — strict TypeScript must pass with no errors.
4. Open a pull request against `main` describing the change and how you verified it (build output + manual smoke test of affected views).

**Bugs & features:** open a GitHub issue with steps to reproduce (or the view + control involved), expected vs. actual behaviour, and browser/OS. For visual changes, a screenshot or short recording helps enormously.

**Data accuracy:** planetary/geographical facts should cite NASA/ESA or similarly reliable sources; stylised content (satellite orbits, monument models, speculative eras) must stay clearly labelled as such.

## License

No `LICENSE` file is present in this repository at the time of writing, so **all rights are reserved by the project owner** and the code may not be redistributed without permission. Planetary imagery is credited in-app to its sources (NASA/ESA via Wikimedia Commons; planet texture set after J. Etienne's public-domain threex.planets). If you intend to reuse this project, please open an issue or contact the owner first — a standard open-source licence may be added in a future release.

---

<div align="center">

**SOLARIS** — *Explore the Universe. Discover the Unknown.*

[Back to top](#solaris)

</div>

---

