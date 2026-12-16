import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Html, Environment, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { SAHARA_ANIMALS, SAHARA_PLANTS, ALL_AMAZON_ANIMALS, AMAZON_PLANTS, type Species, type PlantInfo } from '../data/wildlife'
import AnimalModel from './AnimalModels'
import FilmPass from '../film/FilmPass'
import { barkTexture, leafAlphaTexture, rockTexture } from './textures'
import LODModel from './LODModel'
import { sketchfabAsset, sketchfabAssetForPlant } from '../data/sketchfabAssets'
import { Sun, Moon, X, Sprout, PawPrint, Home, Eye, EyeOff } from 'lucide-react'
import { sketchfabAssetForSpecies } from '../data/sketchfabAssets'
import { FOREST_HEIGHTS, FOREST_GRID_MIN, FOREST_GRID_STEP, FOREST_GRID_SIZE } from '../data/forestHeight'
import { DESERT_HEIGHTS, DESERT_GRID_MIN, DESERT_GRID_STEP, DESERT_GRID_SIZE } from '../data/desertHeight'
import { AnimatePresence } from 'framer-motion'
import ImmersiveExplorer, { type ExplorationSubject } from './ImmersiveExplorer'

/* ---------------- shared chrome ---------------- */
function Panel({ children }: { children: React.ReactNode }) {
  return <div className="absolute inset-x-3 bottom-3 md:inset-x-auto md:right-4 md:top-4 md:bottom-auto md:w-[360px] z-20 max-h-[52vh] overflow-y-auto glass rounded-2xl p-5">{children}</div>
}
function SpeciesPanel({ sp, onClose, onExplore }: { sp: Species; onClose: () => void; onExplore: (s: Species) => void }) {
  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-1.5"><PawPrint size={12} /> Wildlife</p>
          <h3 className="font-display text-2xl mt-1">{sp.common}</h3>
          <p className="text-sm text-slate-400 italic">{sp.latin}</p>
          <p className="text-[11px] text-slate-500 mt-1">{(() => { const a = sketchfabAssetForSpecies(sp.id); return a
            ? <>Detailed model: “{a.title}” by {a.creator} on Sketchfab ({a.license}) — <a href={a.sourceUrl} target="_blank" rel="noreferrer" className="underline hover:text-amber-200">source</a>.</>
            : 'Procedural reconstruction — no licence-clean authentic model available yet (see docs/asset-attributions.md).'; })()}</p>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-white p-1" aria-label="Close"><X size={18} /></button>
      </div>
      <button onClick={() => onExplore(sp)} className="mt-3 w-full rounded-full bg-amber-300 text-black text-sm font-medium py-2 hover:bg-amber-200">Open immersive 3D exploration</button>
      <dl className="grid gap-2.5 mt-4 text-sm">
        {[['Habitat', sp.habitat], ['Diet', sp.diet], ['Behaviour', sp.behaviour], ['Adaptations to this environment', sp.adaptations], ['Conservation status', sp.status]].map(([k, v]) => (
          <div key={k} className="bg-white/[0.04] rounded-lg p-3">
            <dt className="text-[10px] uppercase tracking-widest text-slate-400">{k}</dt>
            <dd className="mt-1 leading-relaxed text-slate-200">{v}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}
function PlantPanel({ pl, onClose, onExplore }: { pl: PlantInfo; onClose: () => void; onExplore: (p: PlantInfo) => void }) {
  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-1.5"><Sprout size={12} /> Plants</p>
          <h3 className="font-display text-2xl mt-1">{pl.common}</h3>
          <p className="text-sm text-slate-400 italic">{pl.latin}</p>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-white p-1" aria-label="Close"><X size={18} /></button>
      </div>
      <button onClick={() => onExplore(pl)} className="mt-3 w-full rounded-full bg-emerald-300 text-black text-sm font-medium py-2 hover:bg-emerald-200">Open immersive 3D exploration</button>
      <dl className="grid gap-2.5 mt-4 text-sm">
        {[['Role in the ecosystem', pl.role], ['How it survives', pl.survival], ['Structure', pl.structure]].map(([k, v]) => (
          <div key={k} className="bg-white/[0.04] rounded-lg p-3">
            <dt className="text-[10px] uppercase tracking-widest text-slate-400">{k}</dt>
            <dd className="mt-1 leading-relaxed text-slate-200">{v}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}

function speciesSubject(sp: Species, fallback: React.ReactNode, env: 'sahara' | 'amazon'): ExplorationSubject {
  const a = sketchfabAssetForSpecies(sp.id);
  const loc = env === 'sahara' ? 'Sahara Desert · North Africa' : 'Amazon Rainforest · South America';
  return {
    id: `animal:${sp.id}`,
    asset: a,
    fallback,
    accent: sp.colors.body,
    environmentPreset: env === 'sahara' ? 'sunset' : 'forest',
    info: {
      name: sp.common,
      latin: sp.latin,
      category: 'Wildlife',
      location: `${loc} — ${sp.habitat}`,
      characteristics: [sp.diet, sp.behaviour, sp.adaptations, `Conservation status: ${sp.status}`],
      sections: [
        { title: 'Habitat & diet', body: `${sp.habitat}. Diet: ${sp.diet}.` },
        { title: 'Behaviour', body: sp.behaviour },
        { title: 'Adaptations & ecological importance', body: sp.adaptations },
        { title: 'Interesting facts', body: `Conservation status: ${sp.status}. ${sp.behaviour}` },
      ],
    },
  };
}

function plantSubject(pl: PlantInfo, fallback: React.ReactNode, env: 'sahara' | 'amazon'): ExplorationSubject {
  const a = sketchfabAssetForPlant(pl.id);
  const loc = env === 'sahara' ? 'Sahara Desert · North Africa' : 'Amazon Rainforest · South America';
  return {
    id: `plant:${pl.id}`,
    asset: a,
    fallback,
    accent: env === 'sahara' ? '#e8c87a' : '#7fd08a',
    environmentPreset: env === 'sahara' ? 'sunset' : 'forest',
    info: {
      name: pl.common,
      latin: pl.latin,
      category: 'Plant',
      location: loc,
      characteristics: [pl.role, pl.survival, pl.structure],
      sections: [
        { title: 'Role in the ecosystem', body: pl.role },
        { title: 'How it survives', body: pl.survival },
        { title: 'Structure & characteristics', body: pl.structure },
        { title: 'Ecological importance', body: `${pl.role} ${pl.survival}` },
      ],
    },
  };
}
function Picker({ animals, plants, selA, selP, onA, onP, kind }: { animals: Species[]; plants: PlantInfo[]; selA: Species | null; selP: PlantInfo | null; onA: (s: Species) => void; onP: (p: PlantInfo) => void; kind: 'sahara' | 'amazon' }) {
  return (
    <div className="absolute left-4 top-4 z-20 glass-soft rounded-2xl p-3 max-w-[240px] max-h-[70vh] overflow-y-auto hidden md:block">
      <p className="eyebrow mb-2">{kind === 'sahara' ? 'Desert wildlife' : 'Rainforest wildlife'}</p>
      <div className="flex flex-wrap gap-1.5">
        {animals.map(a => (
          <button key={a.id} onClick={() => onA(a)} className={`px-2.5 py-1 rounded-full text-[11px] border ${selA?.id === a.id ? 'border-amber-300 bg-amber-300/20 text-amber-100' : 'border-white/10 text-slate-200 hover:bg-white/10'}`}>{a.common}</button>
        ))}
      </div>
      <p className="eyebrow mt-3 mb-2">Plants</p>
      <div className="flex flex-wrap gap-1.5">
        {plants.map(p => (
          <button key={p.id} onClick={() => onP(p)} className={`px-2.5 py-1 rounded-full text-[11px] border ${selP?.id === p.id ? 'border-emerald-300 bg-emerald-300/20 text-emerald-100' : 'border-white/10 text-slate-200 hover:bg-white/10'}`}>{p.common}</button>
        ))}
      </div>
      <p className="text-[10px] text-slate-500 mt-3 leading-relaxed">Tip: click a 3D animal or plant marker in the scene too.</p>
    </div>
  )
}
/* ---- click-to-explore camera (§5): smoothly tween camera + OrbitControls
   target to the selected object; closing the selection tweens back home.
   Subjects always render their one registered GLB (no distance tiers);
   `focus.cam`, when given, is an explicit viewpoint — used where the
   inherited camera direction would land inside foliage/trunks. ---- */
export interface FocusTarget { pos: [number, number, number]; dist: number; epoch: number; cam?: [number, number, number] }
function FocusRig({ focus, homePos, homeTarget }: { focus: FocusTarget | null; homePos: THREE.Vector3; homeTarget: THREE.Vector3 }) {
  const camera = useThree(s => s.camera);
  const controls = useThree(s => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | undefined;
  const goal = useRef<{ t: THREE.Vector3; c: THREE.Vector3 } | null>(null);
  const lastEpoch = useRef(0);
  const tmpT = useMemo(() => new THREE.Vector3(), []);
  const tmpC = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    if (!focus || focus.epoch === lastEpoch.current) return;
    lastEpoch.current = focus.epoch;
    tmpT.set(...focus.pos);
    if (focus.cam) {
      tmpC.set(...focus.cam);
    } else {
      tmpC.copy(camera.position).sub(controls?.target ?? homeTarget);
      if (tmpC.lengthSq() < 0.01) tmpC.set(0.6, 0.45, 1);
      tmpC.normalize().multiplyScalar(focus.dist).add(tmpT);
      tmpC.y = Math.max(tmpC.y, tmpT.y + focus.dist * 0.22);
    }
    goal.current = { t: tmpT.clone(), c: tmpC.clone() };
  }, [focus, camera, controls, homeTarget, tmpT, tmpC]);
  useFrame((_, dtRaw) => {
    const g = goal.current; if (!g || !controls) return;
    const dt = Math.min(dtRaw, 0.05);
    const k = 1 - Math.exp(-2.8 * dt);
    controls.target.lerp(g.t, k);
    camera.position.lerp(g.c, k);
    controls.update();
    if (camera.position.distanceTo(g.c) < 0.06 && controls.target.distanceTo(g.t) < 0.02) goal.current = null;
  });
  return null;
}
/* Bottom-left control stack: options toggle directly above Reset view.
   Both buttons share the same pill styling; the toggle swaps Eye/EyeOff and
   gains the amber active border while the wildlife/plant index is open. */
function ViewControls({ onReset, optionsOpen, onToggleOptions }: { onReset: () => void; optionsOpen: boolean; onToggleOptions: () => void }) {
  return (
    <div className="absolute bottom-4 left-4 z-30 flex flex-col items-start gap-2">
      <button
        onClick={(e) => { e.stopPropagation(); onToggleOptions(); }}
        aria-expanded={optionsOpen}
        aria-label={optionsOpen ? 'Hide wildlife and plant options' : 'Show wildlife and plant options'}
        title={optionsOpen ? 'Hide wildlife and plant options' : 'Show wildlife and plant options'}
        className={`glass-soft rounded-full px-3.5 py-2 text-xs flex items-center gap-2 hover:border-amber-300/50 ${optionsOpen ? 'border-amber-300/60 text-amber-100' : 'text-slate-100'}`}
      >
        {optionsOpen ? <EyeOff size={13} /> : <Eye size={13} />} Options
      </button>
      <button onClick={onReset} className="glass-soft rounded-full px-3.5 py-2 text-xs flex items-center gap-2 text-slate-100 hover:border-amber-300/50">
        <Home size={13} /> Reset view
      </button>
    </div>
  );
}
function markerHtml(label: string) {
  return <Html center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}><div style={{ background: 'rgba(20,12,4,.82)', border: '1px solid rgba(240,200,120,.5)', color: '#f5e3b8', padding: '2px 8px', borderRadius: 99, fontSize: 11, fontFamily: 'Space Grotesk', whiteSpace: 'nowrap' }}>{label}</div></Html>;
}
/* ---------------- SAHARA ---------------- */
/* Deterministic value-noise fBm — one field drives geometry, colour and
   scatter placement so dunes, tinting and props always agree. */
function hash2(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number, oct = 4) {
  let amp = 0.5, f = 1, sum = 0, norm = 0;
  for (let i = 0; i < oct; i++) { sum += amp * vnoise(x * f, y * f); norm += amp; amp *= 0.5; f *= 2.03; }
  return sum / norm;
}
/* Procedural duneHeight/sandTextures removed 2026-12-16: the Sahara land
   foundation is now the baked Rocky Desert Terrain GLB (desertGroundAt
   above / DesertFoundation). fbm remains for rock/canopy displacement. */
/* Irregular rock: high-segment sphere displaced by multi-octave fBm along its
   normals, flattened at the base so instances sit into the ground. Replaces
   perfect dodecahedrons (uniform 12-face solids that read as primitives). */
function displacedRockGeo(radius = 0.55, seedOff = 0) {
  const g = new THREE.IcosahedronGeometry(radius, 3);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    const d = 1 + (fbm(n.x * 2.1 + seedOff, n.y * 2.1 + n.z * 1.7, 4) - 0.5) * 0.85
      + (fbm(n.x * 6.5, n.y * 6.5 + n.z * 5, 3) - 0.5) * 0.28;
    v.multiplyScalar(d);
    if (v.y < -radius * 0.45) v.y = -radius * 0.45 + (v.y + radius * 0.45) * 0.25;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
/* Irregular canopy: sphere displaced by fBm so crowns are lumpy/asymmetric
   instead of smooth primitive blobs (still instanced for performance). */
function displacedCanopyGeo(radius = 1.15, seedOff = 7) {
  const g = new THREE.IcosahedronGeometry(radius, 3);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    const d = 1 + (fbm(n.x * 1.8 + seedOff, n.y * 1.8 + n.z * 1.5, 4) - 0.5) * 0.62
      + (fbm(n.x * 5.5 + 31, n.z * 5.5 + n.y * 4, 3) - 0.5) * 0.22;
    v.multiplyScalar(d);
    pos.setXYZ(i, v.x, v.y * 0.82, v.z);
  }
  g.computeVertexNormals();
  return g;
}
/* Curved grass blade cluster: tapered bent blades fanning from a base point,
   merged into one geometry for instancing (no cones). */
function grassBladeGeo() {
  const blades: THREE.BufferGeometry[] = [];
  let seed = 41;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let b = 0; b < 9; b++) {
    const h = 0.42 + rnd() * 0.3;
    const bend = 0.12 + rnd() * 0.22;
    const az = (b / 9) * Math.PI * 2 + rnd() * 0.5;
    const tilt = 0.15 + rnd() * 0.4;
    const blade = new THREE.ConeGeometry(0.02, h, 4, 3);
    blade.translate(0, h / 2, 0);
    const bp = blade.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < bp.count; i++) {
      const y = bp.getY(i);
      const t = y / h;
      bp.setX(i, bp.getX(i) + t * t * bend);
    }
    blade.computeVertexNormals();
    const m = new THREE.Matrix4()
      .multiply(new THREE.Matrix4().makeRotationZ(tilt))
      .multiply(new THREE.Matrix4().makeRotationY(az));
    blade.applyMatrix4(m);
    blades.push(blade);
  }
  // manual merge (all non-indexed cones with position/normal/uv)
  let total = 0;
  const parts = blades.map(b => { const nb = b.toNonIndexed(); total += nb.attributes.position.count; return nb; });
  const P = new Float32Array(total * 3), N = new Float32Array(total * 3), U = new Float32Array(total * 2);
  let off = 0;
  for (const nb of parts) {
    P.set((nb.attributes.position as THREE.BufferAttribute).array as Float32Array, off * 3);
    N.set((nb.attributes.normal as THREE.BufferAttribute).array as Float32Array, off * 3);
    if (nb.attributes.uv) U.set((nb.attributes.uv as THREE.BufferAttribute).array as Float32Array, off * 2);
    off += nb.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  return g;
}

/* Desert foundation (2026-12-16): the procedural dune plane is replaced by
   the Rocky Desert Terrain GLB (Blender Z-flattened, pad-levelled, baked to
   src/data/desertHeight.ts). LODModel grounds the GLB at its bbox minimum,
   so the group is lowered by the baked minimum height to restore the
   authored surface: visible surface = desertGroundAt(x, z) exactly.
   Existing animals/trees keep their XZ placements; only groundY's source
   changed (see SaharaExplorer). */
function desertGroundAt(x: number, z: number) {
  const fx = THREE.MathUtils.clamp((x - DESERT_GRID_MIN) / DESERT_GRID_STEP, 0, DESERT_GRID_SIZE - 1.001);
  const fz = THREE.MathUtils.clamp((z - DESERT_GRID_MIN) / DESERT_GRID_STEP, 0, DESERT_GRID_SIZE - 1.001);
  const x0 = Math.floor(fx), z0 = Math.floor(fz), tx = fx - x0, tz = fz - z0;
  const i = (xx: number, zz: number) => DESERT_HEIGHTS[zz * DESERT_GRID_SIZE + xx];
  const a = i(x0, z0), b = i(x0 + 1, z0), c = i(x0, z0 + 1), d = i(x0 + 1, z0 + 1);
  return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
}
const DESERT_MIN_H = Math.min(...DESERT_HEIGHTS);
function DesertFoundation() {
  return (
    <group position={[0, DESERT_MIN_H, 0]}>
      <LODModel asset={sketchfabAsset('environment:desert-rocky-terrain')}>{null}</LODModel>
    </group>
  );
}
/* Three-terrain desert bed (2026-12-16 user direction): Rocky (baked,
   above) is the central playfield the preserved wildlife/trees stand on;
   Desert Landscape is sunk beneath it as the wide red-sand mid-layer
   reaching the horizon; Mountainous Desert forms the northern backdrop
   range behind the hamada ring. Heights are absolute group offsets tuned
   so each layer tucks under the next without visible seams at playfield
   distances (fog 45-130 softens the far joins). */
function DesertLayers() {
  return (
    <>
      <group position={[0, -11.6, 0]}>
        <LODModel asset={sketchfabAsset('environment:desert-landscape')}>{null}</LODModel>
      </group>
      <group position={[0, -6.2, -85]}>
        <LODModel asset={sketchfabAsset('environment:desert-mountainous')}>{null}</LODModel>
      </group>
    </>
  );
}
/* Landmark chunks sunk into the foundation pads: mudbrick fort (NW),
   spaceship-cemetery wreck patch (E; its internal sand plane sits
   1.465 authored units above its bbox bottom, i.e. ~6.7 scene units at
   width-fit 17 — lowered so that plane meets the pad), and the Desert
   SJ 04 skull-dune disc on the NW horizon (centre clear of all spots). */
function DesertLandmarks({ groundY }: { groundY: (x: number, z: number) => number }) {
  return (
    <>
      <group position={[-19, groundY(-19, -13) - 0.3, -13]} rotation={[0, 0.5, 0]}>
        <LODModel asset={sketchfabAsset('environment:desert-fort')}>{null}</LODModel>
      </group>
      <group position={[20, groundY(20, -4) - 6.45, -4]} rotation={[0, -0.4, 0]}>
        <LODModel asset={sketchfabAsset('environment:desert-cemetery')}>{null}</LODModel>
      </group>
      <group position={[-52, groundY(-52, -34) - 7.5, -34]} rotation={[0, 0.8, 0]}>
        <LODModel asset={sketchfabAsset('environment:desert-sj04')}>{null}</LODModel>
      </group>
    </>
  );
}
/* Cactus dressing (new vegetation; existing trees untouched): columnar
   cluster, prickly pear and barrel cactus scattered clear of wildlife
   spots, tree canopies, the oasis and the settlement. The barrel cactus
   scan includes its specimen sand patch + label textured into the chunks;
   it is sunk 0.18 so patch/label bury into the sand (documented). */
const CACTUS_SPOTS: { key: string; x: number; z: number; ry: number; sink: number }[] = [
  { key: 'environment:cactus-columnar-megalith', x: -24, z: 6, ry: 0.7, sink: 0.15 },
  { key: 'environment:cactus-columnar-megalith', x: 26, z: 12, ry: 2.1, sink: 0.15 },
  { key: 'environment:cactus-columnar-megalith', x: -4, z: -22, ry: 4.0, sink: 0.15 },
  { key: 'environment:cactus-columnar-megalith', x: 30, z: -18, ry: 5.3, sink: 0.15 },
  { key: 'environment:cactus-prickly-pear', x: 5, z: -11, ry: 1.2, sink: 0.04 },
  { key: 'environment:cactus-prickly-pear', x: -10, z: 14, ry: 3.4, sink: 0.04 },
  { key: 'environment:cactus-prickly-pear', x: 15, z: -15, ry: 5.8, sink: 0.04 },
  { key: 'environment:cactus-prickly-pear', x: -28, z: -4, ry: 0.3, sink: 0.04 },
  { key: 'environment:cactus-barrel-senyul', x: 3, z: 15, ry: 2.6, sink: 0.18 },
  { key: 'environment:cactus-barrel-senyul', x: -17, z: 10, ry: 4.4, sink: 0.18 },
  { key: 'environment:cactus-barrel-senyul', x: 12, z: -9, ry: 1.9, sink: 0.18 },
  { key: 'environment:cactus-barrel-senyul', x: -9, z: -18, ry: 5.9, sink: 0.18 },
];
function CactusScatter({ groundY }: { groundY: (x: number, z: number) => number }) {
  return (
    <>
      {CACTUS_SPOTS.map((c, i) => (
        <group key={i} position={[c.x, groundY(c.x, c.z) - c.sink, c.z]} rotation={[0, c.ry, 0]}>
          <LODModel asset={sketchfabAsset(c.key)}>{null}</LODModel>
        </group>
      ))}
    </>
  );
}

/* Distant hamada plateau ridge ringing the horizon — layered silhouettes
   give the erg real geographic depth instead of an abrupt plane edge. */
function HamadaBackdrop() {
  const rock = useMemo(() => rockTexture(8), []);
  const geo = useMemo(() => {
    // 3-row strip: base ring, mid shoulder, crest — displaced with fBm so the
    // plateau edge is rugged rather than a smooth triangular ribbon.
    const pts: number[] = [];
    const idx: number[] = [];
    const SEG = 96, R0 = 60, R1 = 78, R2 = 98;
    for (let i = 0; i <= SEG; i++) {
      const a = (i / SEG) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const crest = 5 + fbm(ca * 3 + 9, sa * 3, 3) * 11;
      const shoulder = crest * (0.45 + fbm(ca * 5 + 3, sa * 5, 3) * 0.3);
      const jag = (fbm(ca * 14, sa * 14, 3) - 0.5) * 2.4;
      pts.push(ca * R0, -9, sa * R0, ca * R1, shoulder + jag * 0.4, sa * R1, ca * R2, crest + jag, sa * R2);
      if (i < SEG) { const k = i * 3; idx.push(k, k + 3, k + 1, k + 3, k + 4, k + 1, k + 1, k + 4, k + 2, k + 4, k + 5, k + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setFromPoints(pts.map((_, i) => new THREE.Vector3(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2])));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial map={rock.map} bumpMap={rock.bump} bumpScale={0.8} color="#9a7a56" roughness={1} side={THREE.DoubleSide} />
    </mesh>
  );
}
/* Instanced hamada rocks + dry grass: one draw call each instead of meshes. */
function RockScatter({ groundY }: { groundY: (x: number, z: number) => number }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const geo = useMemo(() => displacedRockGeo(0.55, 3), []);
  const rock = useMemo(() => rockTexture(2), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: rock.map, bumpMap: rock.bump, bumpScale: 0.7, color: '#b08a68', roughness: 1 }), [rock]);
  useEffect(() => {
    if (!ref.current) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 90; i++) {
      const x = (rnd() - 0.5) * 78, z = (rnd() - 0.5) * 78;
      if (Math.hypot(x - 10, z - 6) < 5) { m.makeScale(0, 0, 0); ref.current.setMatrixAt(i, m); continue; }
      const s = 0.35 + rnd() * 1.5;
      e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e);
      v.set(x, groundY(x, z) + s * 0.12, z); sc.set(s, s * (0.55 + rnd() * 0.6), s);
      m.compose(v, q, sc); ref.current.setMatrixAt(i, m);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.castShadow = true; ref.current.receiveShadow = true;
  }, [groundY]);
  return <instancedMesh ref={ref} args={[geo, mat, 90]} />;
}
function GrassTufts({ groundY }: { groundY: (x: number, z: number) => number }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const geo = useMemo(() => grassBladeGeo(), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b8a45e', roughness: 1, side: THREE.DoubleSide }), []);
  useEffect(() => {
    if (!ref.current) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    let seed = 99;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 260; i++) {
      const nearOasis = rnd() < 0.3;
      const x = nearOasis ? 10 + (rnd() - 0.5) * 9 : (rnd() - 0.5) * 76;
      const z = nearOasis ? 6 + (rnd() - 0.5) * 9 : (rnd() - 0.5) * 76;
      const s = 0.7 + rnd() * 1.3;
      e.set((rnd() - 0.5) * 0.35, rnd() * Math.PI, (rnd() - 0.5) * 0.35); q.setFromEuler(e);
      v.set(x, groundY(x, z) + 0.22 * s, z); sc.set(s, s, s);
      m.compose(v, q, sc); ref.current.setMatrixAt(i, m);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, [groundY]);
  return <instancedMesh ref={ref} args={[geo, mat, 260]} />;
}
/* Oasis pool: physical water with transmission tint, animated ripple normal
   maps (two counter-scrolling canvas fields) and IBL sky reflection. */
function OasisPool() {
  const ref = useRef<THREE.MeshPhysicalMaterial>(null!);
  const ripples = useMemo(() => {
    const mk = (seed: number) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      const c = cv.getContext('2d')!;
      c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256);
      let s = seed;
      const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 260; i++) {
        const y = rnd() * 256;
        c.strokeStyle = rnd() < 0.5 ? 'rgba(210,210,210,0.55)' : 'rgba(80,80,80,0.55)';
        c.lineWidth = 1 + rnd() * 2.2;
        c.beginPath(); c.moveTo(rnd() * 120, y);
        c.bezierCurveTo(80, y + (rnd() - 0.5) * 10, 170, y + (rnd() - 0.5) * 10, 256, y + (rnd() - 0.5) * 8);
        c.stroke();
      }
      // concentric disturbance rings
      for (let i = 0; i < 14; i++) {
        c.strokeStyle = 'rgba(190,190,190,0.4)'; c.lineWidth = 1.2;
        c.beginPath(); c.arc(rnd() * 256, rnd() * 256, 4 + rnd() * 16, 0, Math.PI * 2); c.stroke();
      }
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    };
    return { n1: mk(101), n2: mk(977) };
  }, []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.normalMap = ripples.n1;
    ripples.n1.offset.set((t * 0.03) % 1, (t * 0.045) % 1);
    ripples.n2.offset.set((-t * 0.021) % 1, (t * 0.017) % 1);
    ref.current.roughness = 0.14 + Math.sin(t * 1.7) * 0.035;
  });
  return (
    <group>
      <mesh position={[10, 0.1, 6]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.6, 48]} />
        <meshPhysicalMaterial ref={ref} color="#2e7ea8" roughness={0.15} metalness={0} transparent opacity={0.92}
          normalMap={ripples.n1} normalScale={new THREE.Vector2(0.55, 0.55)} envMapIntensity={1.1}
          clearcoat={0.6} clearcoatRoughness={0.25} />
      </mesh>
      <mesh position={[10, 0.05, 6]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.55, 3.15, 48]} />
        <meshStandardMaterial color="#7a6a48" roughness={1} />
      </mesh>
    </group>
  )
}
function WindSand({ night }: { night: boolean }) {
  const ref = useRef<THREE.Points>(null!);
  const geo = useMemo(() => {
    const N = 700; const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 70; pos[i * 3 + 1] = Math.random() * 6 + 0.3; pos[i * 3 + 2] = (Math.random() - 0.5) * 70; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const p = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i) + dt * 3.2; let y = p.getY(i) + Math.sin(p.getX(i) * 0.4) * dt * 0.15;
      if (x > 35) x = -35; if (y > 7) y = 0.3; if (y < 0.2) y = 0.4;
      p.setX(i, x); p.setY(i, y);
    }
    p.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.07} color={night ? '#c8b090' : '#f0d8a0'} transparent opacity={night ? 0.35 : 0.6} depthWrite={false} />
    </points>
  )
}
function Palm({ pos, s = 1, onClick, assetKey }: { pos: [number, number, number]; s?: number; onClick?: () => void; assetKey?: string }) {
  const bark = useMemo(() => barkTexture(2), []);
  const asset = assetKey ? sketchfabAssetForPlant(assetKey) : undefined;
  // curved frond: 3 chained segments drooping from the crown (no cones)
  const fronds = useMemo(() => Array.from({ length: 9 }).map((_, i) => {
    const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.2;
    return { a, droop: 0.55 + (i % 3) * 0.18 };
  }), []);
  return (
    <group position={pos} scale={s} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}
      onPointerOver={onClick ? (e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; } : undefined}>
      <LODModel asset={asset}>
      <mesh position={[0, 1.4, 0]} rotation={[0.06, 0, 0.1]} castShadow><cylinderGeometry args={[0.09, 0.17, 2.8, 9]} /><meshStandardMaterial map={bark} bumpMap={bark} bumpScale={0.4} color="#9a7a58" roughness={0.95} /></mesh>
      {fronds.map((f, i) => (
        <group key={i} position={[0, 2.82, 0]} rotation={[0, -f.a, 0]}>
          {[0, 1, 2].map(seg => (
            <mesh key={seg} position={[0.55 + seg * 0.52, 0.34 - seg * seg * 0.16 - seg * f.droop * 0.22, 0]}
              rotation={[0, 0, -0.5 - seg * 0.42 - f.droop * 0.2]} castShadow>
              <boxGeometry args={[0.62, 0.035, 0.3]} />
              <meshStandardMaterial color={seg === 2 ? '#5a8a3c' : '#4a7a34'} roughness={0.9} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
      ))}
      {/* hanging date clusters */}
      {[0.5, 2.6, 4.4].map(a => (
        <group key={a} position={[Math.cos(a) * 0.34, 2.45, Math.sin(a) * 0.34]}>
          <mesh position={[0, -0.22, 0]}><cylinderGeometry args={[0.05, 0.09, 0.45, 7]} /><meshStandardMaterial color="#b87c2a" roughness={0.6} /></mesh>
          <mesh position={[0, -0.5, 0]}><sphereGeometry args={[0.11, 9, 8]} /><meshStandardMaterial color="#c98a34" roughness={0.5} /></mesh>
        </group>
      ))}
      </LODModel>
      <mesh><sphereGeometry args={[1, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  )
}
function Acacia({ pos, s = 1, onClick, assetKey }: { pos: [number, number, number]; s?: number; onClick?: () => void; assetKey?: string }) {
  const acaciaAsset = assetKey ? sketchfabAssetForPlant(assetKey) : undefined;
  const bark = useMemo(() => barkTexture(2), []);
  const leaf = useMemo(() => leafAlphaTexture(), []);
  return (
    <group position={pos} scale={s} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}>
      <LODModel asset={acaciaAsset}>
      <mesh position={[0, 1.05, 0]} castShadow><cylinderGeometry args={[0.1, 0.22, 2.1, 8]} /><meshStandardMaterial map={bark} bumpMap={bark} bumpScale={0.4} color="#7a5c3e" roughness={1} /></mesh>
      {/* branching limbs reaching the umbrella canopy */}
      {[0.45, 1.3, 2.15, 3.0, 3.9, 4.8].map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 0.55, 1.95, Math.sin(a) * 0.55]} rotation={[Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75]} castShadow>
          <cylinderGeometry args={[0.035, 0.06, 1.25, 6]} /><meshStandardMaterial map={bark} color="#7a5c3e" roughness={1} />
        </mesh>
      ))}
      {/* flat-topped umbrella canopy: layered alpha-leaf cards, not spheres */}
      {[0, 1, 2].map(layer => (
        <mesh key={layer} position={[layer * 0.22 - 0.2, 2.42 + layer * 0.1, (layer % 2) * 0.24 - 0.1]} rotation={[-Math.PI / 2 + 0.12 * layer, 0, layer * 0.5]} castShadow>
          <planeGeometry args={[2.5 - layer * 0.35, 2.5 - layer * 0.35]} />
          <meshStandardMaterial map={leaf} alphaTest={0.35} side={THREE.DoubleSide} color="#8aa868" roughness={0.95} />
        </mesh>
      ))}
      </LODModel>
      <mesh><sphereGeometry args={[1, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  )
}
function Tamarisk({ pos, onClick, assetKey }: { pos: [number, number, number]; onClick?: () => void; assetKey?: string }) {
  const tamAsset = assetKey ? sketchfabAssetForPlant(assetKey) : undefined;
  const leaf = useMemo(() => leafAlphaTexture(), []);
  return (
    <group position={pos} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}>
      <LODModel asset={tamAsset}>
      {[0, 1, 2, 3].map(i => {
        const a = (i / 4) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.4, 0.6, Math.sin(a) * 0.4]} rotation={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]}>
            <coneGeometry args={[0.16, 1.3, 6]} /><meshStandardMaterial color="#7a9a68" roughness={0.9} />
          </mesh>
        );
      })}
      {/* feathery branchlet cards over the cone skeleton */}
      {[0, 1, 2].map(i => (
        <mesh key={`c${i}`} position={[(i - 1) * 0.35, 0.75, (i % 2) * 0.3 - 0.15]} rotation={[-Math.PI / 2.6, i * 0.7, 0]}>
          <planeGeometry args={[1.5, 1.5]} />
          <meshStandardMaterial map={leaf} alphaTest={0.3} side={THREE.DoubleSide} color="#9ab08a" roughness={0.95} />
        </mesh>
      ))}
      </LODModel>
      <mesh><sphereGeometry args={[0.75, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  )
}
function Settlement({ pos }: { pos: [number, number, number] }) {
  return (
    <group position={pos}>
      {[[-1.4, 0], [0, 0.6], [1.5, -0.3]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.45, 0]}><boxGeometry args={[1.1, 0.9, 1]} /><meshStandardMaterial color="#c8a878" roughness={0.95} /></mesh>
          <mesh position={[0, 1.05, 0]}><coneGeometry args={[0.85, 0.5, 4]} /><meshStandardMaterial color="#8a6a44" roughness={0.95} /></mesh>
        </group>
      ))}
    </group>
  )
}
/* Large hamada outcrops: displaced irregular rocks with stratified rock PBR. */
function HamadaOutcrops({ groundY }: { groundY: (x: number, z: number) => number }) {
  const rock = useMemo(() => rockTexture(3), []);
  const geos = useMemo(() => [displacedRockGeo(1.6, 11), displacedRockGeo(1.25, 23), displacedRockGeo(1.9, 37)], []);
  const spots: [number, number][] = [[-18, -14], [20, -16], [-8, 18]];
  return (
    <group>
      {spots.map(([x, z], i) => (
        <mesh key={i} geometry={geos[i]} position={[x, groundY(x, z) + 0.55, z]} rotation={[i * 0.4, i * 1.3, 0.15]} castShadow receiveShadow>
          <meshStandardMaterial map={rock.map} bumpMap={rock.bump} bumpScale={0.9} color="#a8845f" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}
function GrassMarker() {
  const geo = useMemo(() => grassBladeGeo(), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b8a45e', roughness: 1, side: THREE.DoubleSide }), []);
  return (
    <group>
      {[0, 1, 2].map(i => (
        <mesh key={i} geometry={geo} position={[(i - 1) * 0.3, 0, (i % 2) * 0.25 - 0.12]} rotation={[0, i * 1.1, 0]} scale={1.6} material={mat} castShadow />
      ))}
    </group>
  );
}
const SAHARA_SPOTS: Record<string, [number, number, number]> = {
  // monitor moved (2026-12-15): was [12,8], inside the tamarisk at
  // [12.8,8.6] — focus views landed inside its foliage. Now on open sand.
  camel: [-6, 1.8, 4], fennec: [6, 1.2, -4], addax: [-14, 2.2, -8], gazelle: [2, 1.6, 10], monitor: [13.5, 0.6, 13.5], scorpion: [-2, 0.9, -6], wolf: [8, 1.2, -10],
};
export function SaharaExplorer() {
  const [night, setNight] = useState(false);
  const [animal, setAnimal] = useState<Species | null>(null);
  const [plant, setPlant] = useState<PlantInfo | null>(null);
  const [explore, setExplore] = useState<ExplorationSubject | null>(null);
  const exploreRef = useRef<ExplorationSubject | null>(null);
  const openExplore = useCallback((subject: ExplorationSubject) => {
    exploreRef.current = subject;
    setExplore(subject);
    try { window.history.pushState({ solarisExplore: subject.id }, '', `#explore/${subject.id}`); } catch { /* noop */ }
  }, []);
  const closeExplore = useCallback(() => {
    if (exploreRef.current && window.location.hash.startsWith('#explore/')) {
      try { window.history.back(); } catch { setExplore(null); exploreRef.current = null; }
    } else {
      setExplore(null);
      exploreRef.current = null;
    }
  }, []);
  useEffect(() => {
    const onPop = () => {
      if (!window.location.hash.startsWith('#explore/')) {
        setExplore(null);
        exploreRef.current = null;
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [focus, setFocus] = useState<FocusTarget | null>(null);
  const focusEpoch = useRef(0);
  const [showOptions, setShowOptions] = useState(false);
  const SAH_HOME_POS = useMemo(() => new THREE.Vector3(16, 12, 20), []);
  const SAH_HOME_TGT = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const goHome = useCallback(() => {
    setAnimal(null); setPlant(null);
    focusEpoch.current++;
    setFocus({ pos: [SAH_HOME_TGT.x, SAH_HOME_TGT.y, SAH_HOME_TGT.z], dist: SAH_HOME_POS.distanceTo(SAH_HOME_TGT), epoch: focusEpoch.current, cam: [SAH_HOME_POS.x, SAH_HOME_POS.y, SAH_HOME_POS.z] });
  }, [SAH_HOME_POS, SAH_HOME_TGT]);
  const focusOn = (pos: [number, number, number], dist: number, cam?: [number, number, number]) => {
    focusEpoch.current++;
    setFocus({ pos, dist, epoch: focusEpoch.current, cam });
  };
  const groundY = useCallback((x: number, z: number) => desertGroundAt(x, z), []);
  const pickAnimal = (s: Species) => {
    setAnimal(s); setPlant(null);
    const p = SAHARA_SPOTS[s.id] ?? [0, 1, 0];
    const gy = groundY(p[0], p[2]);
    // FOCUS FIXES (2026-12-15 quality improvement): true-scale GLBs
    // (fennec 0.16 tall, scorpion 0.08 long) were framed from the old
    // generic 5-unit distance with the target ~1.15 above ground — the
    // animal was a speck at the frame edge. Per-species distances/targets
    // below; monitor gets an explicit cam from open sand (its old spot
    // sat inside the tamarisk, so focus shots showed only foliage).
    const lift = s.kind === 'camel' ? 1.15 : s.kind === 'antelope' || s.kind === 'gazelle' ? 0.85 : s.kind === 'wolf' ? 0.85 : 0.55;
    const distById: Record<string, number> = { fennec: 1.6, scorpion: 1.6, monitor: 4, wolf: 3 };
    // Target lifts = placement offset (0.55 for these kinds, see the
    // SAHARA_ANIMALS loop) + half the GLB's fitted height, i.e. the actual
    // model-centre height. (First cut used 0.18/0.10/0.45 — below the
    // models; corrected in the #9/#10 conflict resolution.)
    const liftById: Record<string, number> = { fennec: 0.63, scorpion: 0.57, monitor: 0.65, wolf: 0.85 };
    const dist = distById[s.id] ?? (s.kind === 'camel' ? 7 : 5);
    const ty = liftById[s.id] ?? lift + 0.6;
    const cam: [number, number, number] | undefined = s.id === 'monitor' ? [p[0] - 3.4, gy + 1.7, p[2] + 3.6] : undefined;
    focusOn([p[0], gy + ty, p[2]], dist, cam);
  };
  const SAH_PLANT_FOCUS: Record<string, [number, number, number, number]> = {
    datepalm: [12.5, 1.8, 4, 9], acacia: [-4, 1.8, 12, 10], tamarisk: [7.5, 1.2, 5, 7],
  };
  const pickPlant = (p: PlantInfo, at?: [number, number, number], dist = 8) => {
    setPlant(p); setAnimal(null);
    if (at) focusOn(at, dist);
    else { const f = SAH_PLANT_FOCUS[p.id]; if (f) focusOn([f[0], groundY(f[0], f[2]) + f[1], f[2]], f[3]); }
  };
  return (
    <div className="relative h-[calc(100vh-65px)] min-h-[540px] overflow-hidden" style={{ background: night ? '#0a1226' : '#f2c884' }}>
      <Canvas frameloop={explore ? 'never' : 'always'} camera={{ position: [16, 12, 20], fov: 50, near: 0.1, far: 400 }} dpr={[1, 1.75]} shadows="soft" gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: night ? 1.0 : 1.1 }}>
        <color attach="background" args={[night ? '#0a1226' : '#e8b06a']} />
        <fog attach="fog" args={[night ? '#0a1226' : '#e8b06a', night ? 38 : 45, 130]} />
        <ambientLight intensity={night ? 0.18 : 0.4} color={night ? '#8fb4ff' : '#ffe8c0'} />
        <hemisphereLight args={[night ? '#33457a' : '#ffe0b0', night ? '#1a140e' : '#8a6a48', night ? 0.4 : 0.65]} />
        <directionalLight position={night ? [-14, 10, -8] : [18, 24, 10]} intensity={night ? 0.5 : 2.0} color={night ? '#bcd2ff' : '#fff0c8'} castShadow
          shadow-mapSize={[2048, 2048]} shadow-camera-left={-34} shadow-camera-right={34}
          shadow-camera-top={34} shadow-camera-bottom={-34} shadow-camera-near={1} shadow-camera-far={90}
          shadow-bias={-0.0004} shadow-normalBias={0.06} />
        {/* No drei <Environment> HDRI in the Sahara scene (lighting-consistency
            fix): the previous files="/hdri/daytime.hdr" IBL applied
            asynchronously, so the desert rendered in two different lighting
            states depending on load timing/cache — the darker lights-only
            look on first load vs the washed-out IBL look once the HDR was
            cached (e.g. after returning from immersive exploration, whose
            own preset environment uses the same drei loader cache). Sahara
            lighting is now fixed lights + film pass only: identical on first
            load, after immersive cycles, and after view-switch remounts, and
            immersive mode cannot modify it. Amazon keeps its Environment. */}
        <DesertLayers />
        <DesertFoundation />
        <DesertLandmarks groundY={groundY} />
        <CactusScatter groundY={groundY} />
        <HamadaBackdrop />
        <RockScatter groundY={groundY} />
        <GrassTufts groundY={groundY} />
        <WindSand night={night} />
        {/* oasis pool + palms */}
        <OasisPool />
        <Palm pos={[12.5, 0.2, 4]} s={1.15} assetKey="datepalm" onClick={() => pickPlant(SAHARA_PLANTS[0], [12.5, 2, 4], 9)} />
        <Palm pos={[8.2, 0.2, 8.4]} s={0.95} assetKey="datepalm" onClick={() => pickPlant(SAHARA_PLANTS[0], [8.2, 2, 8.4], 9)} />
        <Palm pos={[10.5, 0.2, 3.2]} s={0.8} assetKey="datepalm" onClick={() => pickPlant(SAHARA_PLANTS[0], [10.5, 1.6, 3.2], 9)} />
        <Acacia pos={[-4, groundY(-4, 12), 12]} s={1.2} assetKey="acacia" onClick={() => pickPlant(SAHARA_PLANTS[1], [-4, groundY(-4, 12) + 1.8, 12], 10)} />
        <Acacia pos={[-12, groundY(-12, 2), 2]} s={0.9} onClick={() => pickPlant(SAHARA_PLANTS[1], [-12, groundY(-12, 2) + 1.8, 2], 10)} />
        <Tamarisk pos={[7.5, 0.25, 5]} assetKey="tamarisk" onClick={() => pickPlant(SAHARA_PLANTS[2], [7.5, 1.4, 5], 7)} />
        <Tamarisk pos={[12.8, 0.25, 8.6]} assetKey="tamarisk" onClick={() => pickPlant(SAHARA_PLANTS[2], [12.8, 1.4, 8.6], 7)} />
        <Settlement pos={[16, 0.15, 10]} />
        {/* a few larger hamada outcrops (instanced scatter covers the rest) */}
        <HamadaOutcrops groundY={groundY} />
        {/* animals */}
        {SAHARA_ANIMALS.filter(sp => sketchfabAssetForSpecies(sp.id)).map(sp => {
          const p = SAHARA_SPOTS[sp.id] ?? [0, 1, 0];
          return (
            <group key={sp.id} position={[p[0], groundY(p[0], p[2]) + (sp.kind === 'camel' ? 1.15 : sp.kind === 'antelope' || sp.kind === 'gazelle' ? 0.85 : 0.55), p[2]]} rotation={[0, sp.id.length * 0.9, 0]} scale={sp.kind === 'camel' ? 1.25 : sp.kind === 'scorpion' ? 0.8 : 1}>
              <AnimalModel sp={sp} onSelect={pickAnimal} active={animal?.id === sp.id} />
            </group>
          );
        })}
        {/* desert grasses subject disabled (quality audit): no GLB exists;
            terrain tuft dressing elsewhere is untouched. See
            docs/model-quality-audit.md. */}
        {animal && <group position={[SAHARA_SPOTS[animal.id][0], groundY(SAHARA_SPOTS[animal.id][0], SAHARA_SPOTS[animal.id][2]) + 2.4, SAHARA_SPOTS[animal.id][2]]}>{markerHtml(animal.common)}</group>}
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2.05} minDistance={1.2} maxDistance={70} target={[0, 1, 0]} />
        <FocusRig focus={focus} homePos={SAH_HOME_POS} homeTarget={SAH_HOME_TGT} />
        <FilmPass/>
      </Canvas>
      <div className="absolute top-4 left-4 z-20 pointer-events-none">
        <p className="eyebrow">Sahara Desert · North Africa</p>
        <h2 className="font-display text-3xl mt-1 text-glow">Sahara Explorer</h2>
        <p className="text-xs text-slate-200/90 mt-1 max-w-xs leading-relaxed hidden md:block">9.2 million km² of dunes, hamada rock and oases. Click an animal or plant — or use the index — to learn how life survives here.</p>
      </div>
      <button onClick={() => setNight(n => !n)} className="absolute top-4 right-4 z-30 glass-soft rounded-full px-4 py-2 text-xs flex items-center gap-2 text-amber-100 hover:border-amber-300/50">
        {night ? <Sun size={14} /> : <Moon size={14} />} {night ? 'Desert day' : 'Desert night'}
      </button>
      {showOptions && <Picker animals={SAHARA_ANIMALS.filter(a => sketchfabAssetForSpecies(a.id))} plants={SAHARA_PLANTS.filter(p => sketchfabAssetForPlant(p.id))} selA={animal} selP={plant} onA={pickAnimal} onP={pickPlant} kind="sahara" />}
      {showOptions && <div className="md:hidden absolute top-16 inset-x-3 z-20 flex gap-1.5 overflow-x-auto pb-1">
        {[...SAHARA_ANIMALS.filter(a => sketchfabAssetForSpecies(a.id)).map(a => a.common), ...SAHARA_PLANTS.filter(p => sketchfabAssetForPlant(p.id)).map(p => p.common)].map(label => {
          const a = SAHARA_ANIMALS.find(x => x.common === label);
          const p = SAHARA_PLANTS.find(x => x.common === label);
          return <button key={label} onClick={() => { if (a) pickAnimal(a); else if (p) pickPlant(p); }} className="shrink-0 px-3 py-1.5 rounded-full text-[11px] glass-soft text-slate-100">{label}</button>;
        })}
      </div>}
      <ViewControls onReset={goHome} optionsOpen={showOptions} onToggleOptions={() => setShowOptions(v => !v)} />
      {animal && <SpeciesPanel sp={animal} onClose={goHome} onExplore={(s) => openExplore(speciesSubject(s, <AnimalModel sp={s} />, 'sahara'))} />}
      {plant && !animal && <PlantPanel pl={plant} onClose={goHome} onExplore={(p) => openExplore(plantSubject(p, p.id === 'datepalm' ? <Palm pos={[0, 0, 0]} s={1.15} assetKey="datepalm" /> : p.id === 'acacia' ? <Acacia pos={[0, 0, 0]} s={1.2} assetKey="acacia" /> : p.id === 'tamarisk' ? <Tamarisk pos={[0, 0, 0]} assetKey="tamarisk" /> : <GrassMarker />, 'sahara'))} />}
      <AnimatePresence>
        {explore && <ImmersiveExplorer key={explore.id} subject={explore} onClose={closeExplore} />}
      </AnimatePresence>
    </div>
  );
}
/* ---------------- AMAZON ---------------- */
function riverXAt(z: number) { return Math.sin(z * 0.12) * 7; }
/* Pool widening along the main channel (shared by terrain carve + ribbon). */
function poolWidenAt(z: number) {
  const g1 = Math.exp(-Math.pow((z + 14) / 4.5, 2));
  const g2 = Math.exp(-Math.pow((z - 16) / 5.5, 2));
  return 1.5 * g1 + 1.2 * g2;
}
/* West tributary path (XZ polyline) joining the main river at z≈-2 and
   heading left/west with a gentle bend. */
const WEST_TRIB_PATH: [number, number][] = [
  [riverXAt(-2), -2], [-6, -4.2], [-12, -3.2], [-18, -6.0], [-26, -5.0],
];
function westTribDist(x: number, z: number) {
  let best = Infinity;
  for (let i = 0; i < WEST_TRIB_PATH.length - 1; i++) {
    const [ax, az] = WEST_TRIB_PATH[i], [bx, bz] = WEST_TRIB_PATH[i + 1];
    const abx = bx - ax, abz = bz - az;
    const tt = THREE.MathUtils.clamp(((x - ax) * abx + (z - az) * abz) / (abx * abx + abz * abz), 0, 1);
    const dx = x - (ax + abx * tt), dz = z - (az + abz * tt);
    best = Math.min(best, Math.hypot(dx, dz));
  }
  return best;
}
function amazonGroundH(x: number, z: number) {
  // Baked heightfield from the integrated Dirt Road forest model (river
  // channel already carved into the sampled heights in Blender).
  const gx = THREE.MathUtils.clamp((x - FOREST_GRID_MIN) / FOREST_GRID_STEP, 0, FOREST_GRID_SIZE - 1.001);
  const gz = THREE.MathUtils.clamp((z - FOREST_GRID_MIN) / FOREST_GRID_STEP, 0, FOREST_GRID_SIZE - 1.001);
  const x0 = Math.floor(gx), z0 = Math.floor(gz);
  const fx = gx - x0, fz = gz - z0;
  const S = FOREST_GRID_SIZE;
  const h00 = FOREST_HEIGHTS[z0 * S + x0], h10 = FOREST_HEIGHTS[z0 * S + x0 + 1];
  const h01 = FOREST_HEIGHTS[(z0 + 1) * S + x0], h11 = FOREST_HEIGHTS[(z0 + 1) * S + x0 + 1];
  // +0.22: ground-cover decal meshes sit above the Terrain_Far base surface
  // the heightfield was sampled from (verified in browser: jaguar/frog sunk
  // without the lift).
  return (h00 * (1 - fx) + h10 * fx) * (1 - fz) + (h01 * (1 - fx) + h11 * fx) * fz + 0.22;
}
/* Integrated forest-model foundation (99.Miles Dirt Road model, scaled and
   river-carved in Blender; see plant:forest-model registry entry). The model
   terrain/vegetation/roads are the environment ground — the previous
   procedural AmazonTerrain plane is no longer used (kept below for reference
   but unmounted). A dark underlay disc prevents see-through gaps beyond the
   model edge while/where the model is absent. */
function ModelForest() {
  const asset = sketchfabAssetForPlant('forest-model');
  const gltf = useGLTF(asset?.glbPath ?? '/models/sketchfab/plants/forest-model.glb');
  const scene = useMemo(() => {
    const s = gltf.scene.clone(true);
    s.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true; mesh.receiveShadow = true;
        // Billboard/decal materials export as BLEND (their alpha MATH node is
        // dropped by the glTF exporter), rendering as translucent squares in
        // three.js. AlphaTest cutout restores the intended foliage shapes.
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          if (std && std.transparent) { std.alphaTest = 0.08; }
        });
      }
    });
    return s;
  }, [gltf]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.85, 0]}>
        <circleGeometry args={[85, 40]} />
        <meshStandardMaterial color="#24351f" roughness={1} />
      </mesh>
      <primitive object={scene} />
    </group>
  );
}
function AmazonTerrain() {
  const litter = useMemo(() => rockTexture(10), []);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(80, 80, 110, 110);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const cNear = new THREE.Color('#5f7a3c'), cFar = new THREE.Color('#2e4a22'), cBank = new THREE.Color('#8a7a52'), cWet = new THREE.Color('#3d5c30');
    const cLitter = new THREE.Color('#6e5c38'), cMoss = new THREE.Color('#4a6e34');
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = amazonGroundH(x, z);
      pos.setY(i, h);
      const dR = Math.abs(x - riverXAt(z));
      const carve = THREE.MathUtils.clamp((dR - 2.2) / 5, 0, 1);
      const litter = fbm(x * 0.22 + 40, z * 0.22, 3);
      tmp.copy(cWet).lerp(cNear, carve).lerp(cFar, THREE.MathUtils.clamp(Math.hypot(x, z) / 45, 0, 1));
      if (dR < 4) tmp.lerp(cBank, 0.55);
      const dW = westTribDist(x, z);
      if (dW < 3.4) tmp.lerp(cBank, 0.5); // west tributary muddy banks
      if (dW < 1.8) tmp.lerp(cWet, 0.45);
      if (carve > 0.4) tmp.lerp(cLitter, Math.max(0, litter - 0.42) * 1.1); // leaf-litter patches
      if (litter > 0.62) tmp.lerp(cMoss, (litter - 0.62) * 1.6);            // mossy damp hollows
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      {/* leaf-litter detail layer over the vertex-colour biome tint */}
      <meshStandardMaterial vertexColors roughness={0.97} metalness={0} map={litter.map} bumpMap={litter.bump} bumpScale={0.35} envMapIntensity={0.3} />
    </mesh>
  )
}
function ribbonGeo(zs: number[], cxAt: (z: number) => number, half: number, y: number) {
  const pts: THREE.Vector3[] = []; const uvs: number[] = []; const idx: number[] = [];
  zs.forEach((z, i) => {
    const cx = cxAt(z);
    const dx = (cxAt(z + 0.6) - cxAt(z - 0.6)) || 0.001;
    const len = Math.hypot(dx, 1.2);
    const nx = 1.2 / len, nz = -dx / len;
    pts.push(new THREE.Vector3(cx - nx * half, y, z - nz * half));
    pts.push(new THREE.Vector3(cx + nx * half, y, z + nz * half));
    uvs.push(0, i * 0.7, 1, i * 0.7);
    if (i < zs.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setFromPoints(pts);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/* Flowing-water normal field: elongated streaks + eddies, used as an animated
   normalMap on physical river/oasis materials (counter-scrolling layers give
   believable flow instead of a static flat tint). */
function makeFlowNormalTexture(seed = 7) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256);
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 420; i++) {
    const y = rnd() * 256, x0 = rnd() * 160, len = 50 + rnd() * 120;
    c.strokeStyle = rnd() < 0.5 ? 'rgba(214,214,214,0.5)' : 'rgba(78,78,78,0.5)';
    c.lineWidth = 1 + rnd() * 2.4;
    c.beginPath(); c.moveTo(x0, y);
    c.bezierCurveTo(x0 + len * 0.35, y + (rnd() - 0.5) * 9, x0 + len * 0.7, y + (rnd() - 0.5) * 9, x0 + len, y + (rnd() - 0.5) * 6);
    c.stroke();
  }
  for (let i = 0; i < 18; i++) {
    c.strokeStyle = 'rgba(200,200,200,0.35)'; c.lineWidth = 1.1;
    c.beginPath(); c.arc(rnd() * 256, rnd() * 256, 5 + rnd() * 15, 0, Math.PI * 2); c.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/* Generic path ribbon (XZ points + per-point half-width) with length-based
   UVs so flow texture scrolls along the path direction. */
function pathRibbonGeo(pts: [number, number][], halfAt: (t: number) => number, y: number) {
  const verts: THREE.Vector3[] = []; const uvs: number[] = []; const idx: number[] = [];
  let dist = 0;
  pts.forEach(([x, z], i) => {
    const px = pts[Math.max(0, i - 1)], nx = pts[Math.min(pts.length - 1, i + 1)];
    let tx = nx[0] - px[0], tz = nx[1] - px[1];
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    if (i > 0) dist += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
    const half = halfAt(i / (pts.length - 1));
    // left normal in XZ
    const nxv = -tz, nzv = tx;
    verts.push(new THREE.Vector3(x - nxv * half, y, z - nzv * half));
    verts.push(new THREE.Vector3(x + nxv * half, y, z + nzv * half));
    uvs.push(0, dist * 0.35, 1, dist * 0.35);
    if (i < pts.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setFromPoints(verts);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function River() {
  const matRef = useRef<THREE.MeshPhysicalMaterial>(null!);
  const tribMatRef = useRef<THREE.MeshPhysicalMaterial>(null!);
  const bump = useMemo(() => makeFlowNormalTexture(7), []);
  const bump2 = useMemo(() => { const c = bump.clone(); c.needsUpdate = true; return c; }, [bump]);
  const { main, trib, west } = useMemo(() => {
    const zs = Array.from({ length: 85 }, (_, i) => -42 + (i / 84) * 84);
    const mainPts: [number, number][] = zs.map((z) => [riverXAt(z), z]);
    // main channel with pool widenings at z≈-14 and z≈16 (matches terrain carve)
    const main = pathRibbonGeo(mainPts, (tt) => 2.4 + poolWidenAt(-42 + tt * 84), -0.55);
    // tributary joining at z≈8, heading east
    const tzs = Array.from({ length: 25 }, (_, i) => 8 - i * 0.9);
    const trib = ribbonGeo(tzs, (z: number) => riverXAt(8) + (8 - z) * 1.15, 1.15, -0.62);
    // west tributary (river phase): branches left from the main channel
    const west = pathRibbonGeo(WEST_TRIB_PATH, (tt) => 1.7 - tt * 0.85, -0.62);
    return { main, trib, west };
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // Directional flow: normal layers scroll along the ribbon length (V axis,
    // which runs downstream southward), counter-scrolling at different rates
    // for depth. Roughness shimmer stays subtle.
    bump.offset.set((t * 0.02) % 1, (t * 0.14) % 1);
    bump2.offset.set((-t * 0.008) % 1, (-t * 0.09) % 1);
    if (matRef.current) matRef.current.roughness = 0.16 + Math.sin(t * 1.3) * 0.03;
    if (tribMatRef.current) tribMatRef.current.roughness = 0.18 + Math.sin(t * 1.1 + 2) * 0.03;
  });
  return (
    <group>
      <mesh geometry={main}>
        <meshPhysicalMaterial ref={matRef} color="#33523f" roughness={0.16} metalness={0} transparent opacity={0.95} side={THREE.DoubleSide}
          normalMap={bump} normalScale={new THREE.Vector2(0.18, 0.18)} envMapIntensity={0.6}
          clearcoat={0.45} clearcoatRoughness={0.35} />
      </mesh>
      <mesh geometry={trib}>
        <meshPhysicalMaterial ref={tribMatRef} color="#33523f" roughness={0.18} metalness={0} transparent opacity={0.93} side={THREE.DoubleSide}
          normalMap={bump} normalScale={new THREE.Vector2(0.16, 0.16)} envMapIntensity={0.55}
          clearcoat={0.4} clearcoatRoughness={0.35} />
      </mesh>
      <mesh geometry={west}>
        <meshPhysicalMaterial color="#33523f" roughness={0.18} metalness={0} transparent opacity={0.93} side={THREE.DoubleSide}
          normalMap={bump} normalScale={new THREE.Vector2(0.16, 0.16)} envMapIntensity={0.55}
          clearcoat={0.4} clearcoatRoughness={0.35} />
      </mesh>
    </group>
  )
}
/* Stone footbridge across the main river at z≈2 (river phase). The provided
   Stone Footbridge GLB is a photogrammetry chunk whose bridge deck cannot be
   isolated cleanly (surrounding vegetation is fused into the same scan
   tiles), so the bridge is assembled from approved extracted rock GLBs
   (abutments) + displaced-rock slabs + bark posts/rails. */
function StoneBridge() {
  const rock = useMemo(() => rockTexture(2), []);
  const bark = useMemo(() => barkTexture(2), []);
  const slabGeos = useMemo(() => [displacedRockGeo(0.95, 5), displacedRockGeo(0.9, 19), displacedRockGeo(0.85, 31)], []);
  const cx = riverXAt(2);
  const yaw = Math.atan2(7 * 0.12 * Math.cos(0.24), 1); // +X maps across the flow
  const abutGeo = useMemo(() => [displacedRockGeo(1.5, 41), displacedRockGeo(1.3, 53)], []);
  return (
    <>
      <group position={[cx, 0, 2]} rotation={[0, yaw, 0]}>
        {[-4.3, -2.6, -0.9, 0.9, 2.6, 4.3].map((lx, i) => {
          const t = (lx + 5.2) / 10.4;
          const arcY = -0.18 + Math.sin(t * Math.PI) * 0.34;
          return (
            <mesh key={i} geometry={slabGeos[i % 3]} position={[lx, arcY, 0]} rotation={[0, i * 0.7, 0]} scale={[1.55, 0.34, 1.15]} castShadow receiveShadow>
              <meshStandardMaterial map={rock.map} bumpMap={rock.bump} bumpScale={0.8} color="#8f8a7a" roughness={1} />
            </mesh>
          );
        })}
        {[-4.4, -2.2, 0, 2.2, 4.4].map((lx, i) => (
          <group key={i}>
            {[-0.62, 0.62].map((lz, j) => (
              <mesh key={j} position={[lx, 0.45 + Math.sin(((lx + 5.2) / 10.4) * Math.PI) * 0.3, lz]} castShadow>
                <cylinderGeometry args={[0.07, 0.09, 1.15, 8]} />
                <meshStandardMaterial map={bark} bumpMap={bark} bumpScale={0.4} color="#6e5138" roughness={1} />
              </mesh>
            ))}
          </group>
        ))}
        {[-0.62, 0.62].map((lz, j) => (
          <mesh key={j} position={[0, 0.98, lz]} castShadow>
            <boxGeometry args={[9.6, 0.09, 0.12]} />
            <meshStandardMaterial map={bark} bumpMap={bark} bumpScale={0.4} color="#77593c" roughness={1} />
          </mesh>
        ))}
      </group>
      {[-5.5, 5.5].map((lx, i) => (
        <mesh key={i} geometry={abutGeo[i]} position={[lx, -0.55, 0]} rotation={[0, i * 1.7, 0]} scale={[2.1, 1.15, 1.7]} castShadow receiveShadow>
          <meshStandardMaterial map={rock.map} bumpMap={rock.bump} bumpScale={0.9} color="#8a8474" roughness={1} />
        </mesh>
      ))}
    </>
  );
}
/* Puddles + wet-leaf ground patches (river phase): instanced discs using the
   .arthur PBR texture sets (puddled ground / wet leaves), placed on forest
   floor hollows and damp bank margins. Discs sit 3 cm proud of the terrain
   to avoid z-fighting; polygonOffset in materials would also work but the
   lift is invisible at these scales. */
function RiverPuddles() {
  const mk = (n: number, seed: number, bankBias: boolean, minDR: number) => {
    const rnd = seededRnd(seed);
    const out: InstancePlacement[] = [];
    let placed = 0, guard = 0;
    while (placed < n && guard++ < n * 30) {
      let x: number, z: number;
      if (bankBias && rnd() < 0.55) {
        z = (rnd() - 0.5) * 64;
        const side = rnd() < 0.5 ? -1 : 1;
        x = riverXAt(z) + side * (3.0 + rnd() * 2.6);
      } else {
        x = (rnd() - 0.5) * 72; z = (rnd() - 0.5) * 72;
        if (Math.abs(x - riverXAt(z)) < minDR) continue;
        if (westTribDist(x, z) < 2.2) continue;
      }
      if (Math.hypot(x, z) > 38) continue;
      if (Object.values(AMAZON_SPOTS).some((sp) => Math.hypot(sp[0] - x, sp[2] - z) < 4.5)) continue;
      out.push({ x, z, s: 0.8 + rnd() * 1.3, rot: rnd() * Math.PI * 2 });
      placed++;
    }
    return out;
  };
  const pudA = useMemo(() => mk(9, 4242, false, 4.2), []);
  const pudB = useMemo(() => mk(7, 5151, false, 4.2), []);
  const wet = useMemo(() => mk(11, 6060, true, 3.4), []);
  return (
    <>
      <GLBInstanceLayer assetKey="puddle-a" placements={pudA} sink={-0.03} castShadow={false} receiveShadow />
      <GLBInstanceLayer assetKey="puddle-b" placements={pudB} sink={-0.03} castShadow={false} receiveShadow />
      <GLBInstanceLayer assetKey="wet-ground" placements={wet} sink={-0.02} castShadow={false} receiveShadow />
    </>
  );
}

function CanopyTree({ pos, h = 4, onPlant, assetKey }: { pos: [number, number, number]; h?: number; onPlant?: () => void; assetKey?: string }) {
  const bark = useMemo(() => barkTexture(2), []);
  const leaf = useMemo(() => leafAlphaTexture(), []);
  const canGeoA = useMemo(() => displacedCanopyGeo(1.15, 13), []);
  const canGeoB = useMemo(() => displacedCanopyGeo(0.85, 29), []);
  const canGeoC = useMemo(() => displacedCanopyGeo(0.8, 47), []);
  const asset = assetKey ? sketchfabAssetForPlant(assetKey) : undefined;
  return (
    <group position={pos} onClick={onPlant ? (e) => { e.stopPropagation(); onPlant(); } : undefined}>
      <LODModel asset={asset}>
      <mesh position={[0, h / 2, 0]} castShadow><cylinderGeometry args={[0.16, 0.3, h, 9]} /><meshStandardMaterial map={bark} bumpMap={bark} bumpScale={0.4} color="#7a5a3c" roughness={1} /></mesh>
      <mesh geometry={canGeoA} position={[0, h + 0.7, 0]} scale={[1.6, 0.75, 1.6]} castShadow><meshStandardMaterial color="#2f5c28" roughness={0.95} /></mesh>
      <mesh geometry={canGeoB} position={[0.8, h + 0.35, 0.4]} scale={[1.1, 0.6, 1.1]} castShadow><meshStandardMaterial color="#3d6e32" roughness={0.95} /></mesh>
      <mesh geometry={canGeoC} position={[-0.7, h + 0.45, -0.3]} scale={[1, 0.55, 1]} castShadow><meshStandardMaterial color="#355f2a" roughness={0.95} /></mesh>
      {/* leaf-card fringe softens the crown silhouette */}
      {[0, 1, 2].map(i => (
        <mesh key={i} position={[(i - 1) * 0.9, h + 0.55, (i % 2) * 0.7 - 0.3]} rotation={[-Math.PI / 2.4 + i * 0.25, i * 1.2, 0]} castShadow>
          <planeGeometry args={[2.4, 2.4]} />
          <meshStandardMaterial map={leaf} alphaTest={0.32} side={THREE.DoubleSide} color="#4a7d34" roughness={0.95} />
        </mesh>
      ))}
      </LODModel>
      <mesh><sphereGeometry args={[1, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  )
}
function Emergent({ pos, onPlant }: { pos: [number, number, number]; onPlant?: () => void }) {
  const bark = useMemo(() => barkTexture(2), []);
  const canGeo = useMemo(() => displacedCanopyGeo(1.4, 53), []);
  const asset = sketchfabAssetForPlant('kapok');
  return (
    <group position={pos} onClick={onPlant ? (e) => { e.stopPropagation(); onPlant(); } : undefined}>
      <LODModel asset={asset}>
      <mesh position={[0, 5, 0]} castShadow><cylinderGeometry args={[0.35, 0.6, 10, 10]} /><meshStandardMaterial map={bark} bumpMap={bark} bumpScale={0.4} color="#7a5c3e" roughness={1} /></mesh>
      {[0, 1, 2, 3].map(i => {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        return <mesh key={i} position={[Math.cos(a) * 0.8, 2.2, Math.sin(a) * 0.8]} rotation={[Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]} castShadow><boxGeometry args={[0.18, 4.2, 1.8]} /><meshStandardMaterial map={bark} color="#6e5138" roughness={1} /></mesh>;
      })}
      <mesh geometry={canGeo} position={[0, 10.6, 0]} scale={[2.6, 0.6, 2.6]} castShadow><meshStandardMaterial color="#2a5426" roughness={0.95} /></mesh>
      </LODModel>
      <mesh><sphereGeometry args={[1.2, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  )
}
/* ---- GLB instance layers (Amazon rebuild 2026-12-15) ----
   Backdrop/understory tiers are now real GLB geometry instanced in bulk:
   - canopy/mid trees: decimated mahogany GLB (plant:forest-mahogany) at the
     curated treePositions (perimeter backdrop) plus a sparse mid ring;
   - understory: bush clusters + grass tufts spatially extracted from the
     user-provided Dirt Road model (99.Miles, CC-BY) — species-neutral
     ground cover; its conifer canopy/trunks were evaluated and rejected
     for Amazon (temperate growth forms);
   - rocks: Broken_Rocks clusters from the same source, riverbank-biased.
   This replaces the previous displaced-icosahedron canopy blobs + grey
   leaf-alpha cards (the translucent-square artifact). Each GLB is loaded
   once and instanced (one draw call per mesh part); placements are seeded
   and grounded with amazonGroundH so nothing floats. */
type InstancePlacement = { x: number; z: number; s: number; rot: number };

function GLBInstanceLayer({ assetKey, placements, sink = 0.2, castShadow = true, receiveShadow = false, alphaCutout = 0 }: {
  assetKey: string; placements: InstancePlacement[]; sink?: number; castShadow?: boolean; receiveShadow?: boolean; alphaCutout?: number;
}) {
  const asset = sketchfabAssetForPlant(assetKey);
  const gltf = useGLTF(asset?.glbPath ?? '/models/sketchfab/plants/forest-mahogany.glb');
  const meshes = useMemo(() => {
    if (!asset || placements.length === 0) return [];
    const scene = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    // Flat assets (puddle discs) have ~zero height: fit by footprint instead.
    const fitDim = size.y > 0.05 ? size.y : Math.max(size.x, size.z);
    const s0 = asset.targetHeight / Math.max(fitDim, 1e-6);
    const parts: THREE.InstancedMesh[] = [];
    const M = new THREE.Matrix4(), T = new THREE.Matrix4(), R = new THREE.Matrix4(), S = new THREE.Matrix4(), C = new THREE.Matrix4();
    const q = new THREE.Quaternion(), e = new THREE.Euler();
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = (mesh.material as THREE.Material).clone();
      // Extracted bush/tuft cards export opaque (Blender alpha unconnected);
      // force alpha cutout so only foliage pixels render (no grey squares).
      if (alphaCutout > 0 && 'alphaTest' in mat) { (mat as THREE.MeshStandardMaterial).alphaTest = alphaCutout; }
      const im = new THREE.InstancedMesh(mesh.geometry, mat, placements.length);
      placements.forEach((pl, i) => {
        const k = s0 * pl.s;
        e.set(0, pl.rot, 0); q.setFromEuler(e);
        T.makeTranslation(pl.x, amazonGroundH(pl.x, pl.z) - sink, pl.z);
        R.makeRotationFromQuaternion(q);
        S.makeScale(k, k, k);
        C.makeTranslation(-center.x, -box.min.y, -center.z);
        M.copy(T).multiply(R).multiply(S).multiply(C);
        im.setMatrixAt(i, M);
      });
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = castShadow;
      im.receiveShadow = receiveShadow;
      im.frustumCulled = false;
      parts.push(im);
    });
    return parts;
  }, [gltf, asset, placements, sink, castShadow, receiveShadow]);
  if (!asset) return null;
  return <group>{meshes.map((m, i) => <primitive key={i} object={m} />)}</group>;
}

function seededRnd(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

function Waterfall({ pos }: { pos: [number, number, number] }) {
  const sheetRef = useRef<THREE.MeshPhysicalMaterial>(null!);
  const sprayRef = useRef<THREE.Points>(null!);
  const rock = useMemo(() => rockTexture(2), []);
  const rocks = useMemo(() => [displacedRockGeo(1.4, 5), displacedRockGeo(0.7, 17), displacedRockGeo(0.6, 29)], []);
  const flow = useMemo(() => makeFlowNormalTexture(31), []);
  const spraySprite = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const ctx = cv.getContext('2d')!;
    const grd = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)');
    grd.addColorStop(0.6, 'rgba(255,255,255,0.35)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  }, []);
  const spray = useMemo(() => {
    const N = 240; const p = new Float32Array(N * 3); const seeds = new Float32Array(N);
    let s = 31337;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < N; i++) {
      p[i * 3] = (rnd() - 0.5) * 1.6; p[i * 3 + 1] = rnd() * 0.9; p[i * 3 + 2] = 1.05 + rnd() * 0.7;
      seeds[i] = rnd();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    return g;
  }, []);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (sheetRef.current) {
      flow.offset.set(0, (-t * 0.9) % 1);
      sheetRef.current.opacity = 0.6 + Math.sin(t * 3) * 0.12;
    }
    if (sprayRef.current) {
      const attr = sprayRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const seeds = sprayRef.current.geometry.attributes.aSeed as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) + dt * (0.9 + seeds.getX(i) * 1.4);
        const x = attr.getX(i) + Math.sin(t * 6 + seeds.getX(i) * 40) * dt * 0.35;
        if (y > 1.1) { y = 0.02; attr.setX(i, (Math.sin(seeds.getX(i) * 999) * 0.5) * 1.6); }
        attr.setY(i, y); attr.setX(i, x);
      }
      attr.needsUpdate = true;
    }
  });
  return (
    <group position={pos}>
      <mesh geometry={rocks[0]} position={[0, 1.2, 0]} castShadow receiveShadow><meshStandardMaterial map={rock.map} bumpMap={rock.bump} bumpScale={0.8} color="#8b8a7a" roughness={1} /></mesh>
      <mesh geometry={rocks[1]} position={[-1.1, 0.5, 0.5]} castShadow receiveShadow><meshStandardMaterial map={rock.map} bumpMap={rock.bump} bumpScale={0.8} color="#7d7c6c" roughness={1} /></mesh>
      <mesh geometry={rocks[2]} position={[1.15, 0.4, 0.4]} castShadow receiveShadow><meshStandardMaterial map={rock.map} bumpMap={rock.bump} bumpScale={0.8} color="#96947e" roughness={1} /></mesh>
      {/* layered falls: physical core sheet with scrolling flow normals, softer outer sheets */}
      <mesh position={[0, 0.85, 0.95]}>
        <boxGeometry args={[1.1, 2.3, 0.08]} />
        <meshPhysicalMaterial ref={sheetRef} color="#cfeaf2" transparent opacity={0.62} roughness={0.12}
          normalMap={flow} normalScale={new THREE.Vector2(0.7, 0.7)} envMapIntensity={1.2} clearcoat={0.4} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-0.55, 0.7, 0.8]} rotation={[0, 0.35, 0]}><boxGeometry args={[0.55, 1.9, 0.06]} /><meshPhysicalMaterial color="#a8d0dc" transparent opacity={0.38} roughness={0.2} normalMap={flow} normalScale={new THREE.Vector2(0.5, 0.5)} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0.55, 0.7, 0.8]} rotation={[0, -0.35, 0]}><boxGeometry args={[0.55, 1.9, 0.06]} /><meshPhysicalMaterial color="#a8d0dc" transparent opacity={0.38} roughness={0.2} normalMap={flow} normalScale={new THREE.Vector2(0.5, 0.5)} side={THREE.DoubleSide} /></mesh>
      {/* spray particles + foam ring at the plunge pool */}
      <points ref={sprayRef} geometry={spray}>
        <pointsMaterial size={0.09} color="#eaf6f8" transparent opacity={0.75} depthWrite={false} sizeAttenuation map={spraySprite} alphaMap={spraySprite} />
      </points>
      <mesh position={[0, 0.08, 1.25]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.5, 1.15, 28]} /><meshStandardMaterial color="#dff2f2" transparent opacity={0.5} roughness={0.35} /></mesh>
    </group>
  )
}
/* Fallen nurse logs on the forest floor — bark-textured, mossy ends. */
function FallenLogs() {
  const bark = useMemo(() => barkTexture(2), []);
  const logs: { p: [number, number, number]; ry: number; len: number }[] = [
    { p: [-9, 0, 5], ry: 0.7, len: 5.2 }, { p: [7, 0, -13], ry: 2.2, len: 4.4 }, { p: [-3, 0, 17], ry: 1.4, len: 3.8 },
  ];
  return (
    <group>
      {logs.map((l, i) => (
        <group key={i} position={[l.p[0], amazonGroundH(l.p[0], l.p[2]) + 0.22, l.p[2]]} rotation={[0, l.ry, Math.PI / 2]}>
          <mesh castShadow receiveShadow><cylinderGeometry args={[0.2, 0.26, l.len, 9]} /><meshStandardMaterial map={bark} bumpMap={bark} bumpScale={0.4} color="#6e5c44" roughness={1} /></mesh>
          <mesh position={[0, l.len / 2, 0]}><circleGeometry args={[0.2, 12]} /><meshStandardMaterial color="#c8a878" roughness={0.9} /></mesh>
        </group>
      ))}
    </group>
  );
}
function WaterLily({ pos, onPlant }: { pos: [number, number, number]; onPlant?: () => void }) {
  const asset = sketchfabAssetForPlant('lily');
  // procedural pad: lathe profile with the characteristic upturned rim + notch,
  // radial veins via bump, gentle bobbing on the river surface.
  const padGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const prof: [number, number][] = [[0.02, 0.015], [0.3, 0.01], [0.55, 0.015], [0.72, 0.05], [0.82, 0.13], [0.85, 0.2]];
    for (const [x, y] of prof) pts.push(new THREE.Vector2(x, y));
    const g = new THREE.LatheGeometry(pts, 40);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const a = Math.atan2(z, x);
      const notch = Math.exp(-Math.pow(((a + Math.PI) % (Math.PI * 2) - Math.PI), 2) / 0.05);
      const r = Math.hypot(x, z);
      const dip = notch * Math.max(0, r - 0.25) * 0.16;
      p.setY(i, p.getY(i) - dip + Math.sin(a * 7 + r * 9) * 0.006);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const ref = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.position.y = pos[1] + Math.sin(t * 1.1 + pos[0]) * 0.03;
    ref.current.rotation.z = Math.sin(t * 0.9 + pos[2]) * 0.02;
  });
  return (
    <group ref={ref} position={pos} onClick={onPlant ? (e) => { e.stopPropagation(); onPlant(); } : undefined}>
      <LODModel asset={asset}>
        <mesh geometry={padGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#2e7038" roughness={0.55} side={THREE.DoubleSide} envMapIntensity={0.5} />
        </mesh>
        <mesh position={[0.35, 0.22, 0.2]}>
          <sphereGeometry args={[0.16, 14, 12]} />
          <meshStandardMaterial color="#f5c8da" roughness={0.55} emissive="#8a4a63" emissiveIntensity={0.22} />
        </mesh>
        <mesh position={[-0.4, 0.1, -0.3]} scale={[0.7, 0.5, 0.7]}>
          <sphereGeometry args={[0.14, 12, 10]} />
          <meshStandardMaterial color="#efa8c4" roughness={0.6} emissive="#7a3d56" emissiveIntensity={0.18} />
        </mesh>
      </LODModel>
      <mesh><sphereGeometry args={[0.8, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  )
}
function HeliconiaMarker({ pos, onClick }: { pos: [number, number, number]; onClick?: () => void }) {
  const leaf = useMemo(() => leafAlphaTexture(), []);
  const bracts = useMemo(() => Array.from({ length: 7 }, (_, i) => ({
    y: 0.55 + i * 0.16, s: 1 - i * 0.07, warm: i % 2 === 0,
  })), []);
  return (
    <group position={pos} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}>
      {[0, 1, 2].map(i => {
        const a = (i / 3) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35]} rotation={[0, -a, 0]}>
            <mesh position={[0, 0.55, 0]} castShadow><cylinderGeometry args={[0.03, 0.045, 1.1, 6]} /><meshStandardMaterial color="#4a7a34" roughness={0.85} /></mesh>
            {/* broad paddle leaves */}
            <mesh position={[0.42, 0.32, 0]} rotation={[-0.5, 0, -0.7]}><planeGeometry args={[0.85, 0.42]} /><meshStandardMaterial map={leaf} alphaTest={0.3} side={THREE.DoubleSide} color="#4a7d34" roughness={0.9} /></mesh>
            {/* stacked bracts */}
            {bracts.map((b, k) => (
              <mesh key={k} position={[0.06 + k * 0.015, b.y, 0]} rotation={[0.35, 0, -0.55]} scale={b.s} castShadow>
                <boxGeometry args={[0.34, 0.17, 0.06]} />
                <meshStandardMaterial color={b.warm ? '#e87a1e' : '#f5b81e'} roughness={0.65} emissive={b.warm ? '#7a3808' : '#8a5f08'} emissiveIntensity={0.18} />
              </mesh>
            ))}
          </group>
        );
      })}
      <mesh><sphereGeometry args={[0.7, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  );
}
/* Orchid/bromeliad epiphyte: rosette of arching leaves on a branch stub with
   aerial roots and two small flower spikes. */
function OrchidMarker({ pos, onClick }: { pos: [number, number, number]; onClick?: () => void }) {
  const bark = useMemo(() => barkTexture(2), []);
  const leaf = useMemo(() => leafAlphaTexture(), []);
  return (
    <group position={pos} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}>
      <mesh rotation={[0, 0.4, Math.PI / 2.3]} castShadow><cylinderGeometry args={[0.14, 0.2, 2.6, 8]} /><meshStandardMaterial map={bark} bumpMap={bark} bumpScale={0.4} color="#6e5138" roughness={1} /></mesh>
      {[0, 1, 2, 3, 4, 5].map(i => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.32, 0.28 + (i % 2) * 0.12, Math.sin(a) * 0.32]} rotation={[-Math.PI / 3 + i * 0.08, -a, 0.2]} castShadow>
            <planeGeometry args={[0.55, 0.75]} />
            <meshStandardMaterial map={leaf} alphaTest={0.3} side={THREE.DoubleSide} color="#5a8a3c" roughness={0.9} />
          </mesh>
        );
      })}
      {/* aerial roots hanging from the rosette */}
      {[0.3, 1.7, 3.4, 5.1].map((a, i) => (
        <mesh key={`r${i}`} position={[Math.cos(a) * 0.3, -0.15, Math.sin(a) * 0.3]} rotation={[Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18]}>
          <cylinderGeometry args={[0.015, 0.025, 0.65, 5]} /><meshStandardMaterial color="#9a8a70" roughness={0.9} />
        </mesh>
      ))}
      {/* flower spikes */}
      {[0.5, 2.8].map((a, i) => (
        <group key={`f${i}`} position={[Math.cos(a) * 0.28, 0.45, Math.sin(a) * 0.28]} rotation={[Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]}>
          <mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.018, 0.028, 0.45, 5]} /><meshStandardMaterial color="#5a8a3c" roughness={0.85} /></mesh>
          {[0, 1, 2].map(k => (
            <mesh key={k} position={[(k - 1) * 0.09, 0.42 + k * 0.07, 0]}>
              <sphereGeometry args={[0.055, 10, 8]} />
              <meshStandardMaterial color={i === 0 ? '#d84a90' : '#f5e8f8'} roughness={0.6} emissive={i === 0 ? '#5a1030' : '#4a4048'} emissiveIntensity={0.2} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh><sphereGeometry args={[0.8, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  );
}
const AMAZON_SPOTS: Record<string, [number, number, number, number]> = {
  jaguar: [10.1, 8.02, 19, 0.7], sloth: [-18.0, -0.92, -14.0, 0.4], capybara: [5.0, 8.09, 24.0, 1.2],
  anteater: [-17.0, -10.02, 12.0, 2.0], tapir: [-24, -10.1, -1.0, 2.4], howler: [10, 2.87, -10.0, 1.8],
  toucan: [-20, -0.98, -8.0, 2.8], macaw: [24.0, 11.29, -1.0, 1.1], anaconda: [-6.5, -2.66, -3.2, 2.9],
  frog: [-16, -9.9, 23.0, 0.9], caiman: [-7.0, -3.55, -14, 2.2],
};
export function AmazonExplorer() {
  const [animal, setAnimal] = useState<Species | null>(null);
  const [plant, setPlant] = useState<PlantInfo | null>(null);
  const [explore, setExplore] = useState<ExplorationSubject | null>(null);
  const exploreRef = useRef<ExplorationSubject | null>(null);
  const openExplore = useCallback((subject: ExplorationSubject) => {
    exploreRef.current = subject;
    setExplore(subject);
    try { window.history.pushState({ solarisExplore: subject.id }, '', `#explore/${subject.id}`); } catch { /* noop */ }
  }, []);
  const closeExplore = useCallback(() => {
    if (exploreRef.current && window.location.hash.startsWith('#explore/')) {
      try { window.history.back(); } catch { setExplore(null); exploreRef.current = null; }
    } else {
      setExplore(null);
      exploreRef.current = null;
    }
  }, []);
  useEffect(() => {
    const onPop = () => {
      if (!window.location.hash.startsWith('#explore/')) {
        setExplore(null);
        exploreRef.current = null;
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [focus, setFocus] = useState<FocusTarget | null>(null);
  const focusEpoch = useRef(0);
  const [showOptions, setShowOptions] = useState(false);
  const AMZ_HOME_POS = useMemo(() => new THREE.Vector3(18, 13, 22), []);
  const AMZ_HOME_TGT = useMemo(() => new THREE.Vector3(0, 1.5, 0), []);
  const goHome = useCallback(() => {
    setAnimal(null); setPlant(null);
    focusEpoch.current++;
    setFocus({ pos: [AMZ_HOME_TGT.x, AMZ_HOME_TGT.y, AMZ_HOME_TGT.z], dist: AMZ_HOME_POS.distanceTo(AMZ_HOME_TGT), epoch: focusEpoch.current, cam: [AMZ_HOME_POS.x, AMZ_HOME_POS.y, AMZ_HOME_POS.z] });
  }, [AMZ_HOME_POS, AMZ_HOME_TGT]);
  const focusOn = (pos: [number, number, number], dist: number, cam?: [number, number, number]) => {
    focusEpoch.current++;
    setFocus({ pos, dist, epoch: focusEpoch.current, cam });
  };
  // Actual GLB bounding-box sizes (reported by LODModel on load) drive the
  // 60%-occupancy camera fit below — no fixed per-species distances.
  const animalSizes = useRef(new Map<string, THREE.Vector3>());
  const fitDistance = (id: string, fallback: number) => {
    const size = animalSizes.current.get(id);
    if (!size) return fallback;
    const fov = (50 * Math.PI) / 180;
    const aspect = Math.max(0.5, window.innerWidth / Math.max(1, window.innerHeight));
    const occ = 0.6;
    const t = Math.tan(fov / 2);
    const d = Math.max(
      size.y / 2 / (t * occ),
      size.x / 2 / (t * aspect * occ),
      size.z / 2 / (t * aspect * occ),
    ) * 1.18;
    // near-plane (0.1) floor: smallest animals (frog) frame as close as
    // geometrically safe instead of the exact 60% (would clip).
    return THREE.MathUtils.clamp(d, 0.16, 40);
  };
  const pickAnimal = (s: Species) => {
    setAnimal(s); setPlant(null);
    const spot = AMAZON_SPOTS[s.id] ?? [0, 0, 0, 0];
    const size = animalSizes.current.get(s.id);
    const cy = size ? size.y / 2 : 0.6;
    const fallbackDist = s.kind === 'snake' ? 3.4 : s.kind === 'jaguar' || s.kind === 'capybara' ? 6.5 : s.kind === 'anteater' || s.kind === 'tapir' ? 7 : 5;
    const dist = fitDistance(s.id, fallbackDist);
    // FOCUS FIXES (2026-12-15): explicit viewpoints where the inherited
    // camera direction lands inside trees/trunks (dolphin over-river,
    // jaguar river-side); distance/target now from the actual GLB bbox
    // (60% viewport occupancy) instead of fixed per-kind distances.
    if (s.id === 'dolphin') {
      const ty = -0.62 + cy;
      const dir = new THREE.Vector3(4.2, 2.15, 5.2).normalize();
      const cam = new THREE.Vector3(riverXAt(-4), ty, -4).add(dir.multiplyScalar(dist));
      focusOn([riverXAt(-4), ty, -4], dist, [cam.x, cam.y, cam.z]);
      return;
    }
    if (s.id === 'frog') {
      // explicit SE-above cam: inherited direction can dive under the slope
      const fy = amazonGroundH(spot[0], spot[2]) + cy;
      const dir = new THREE.Vector3(2.5, 1.7, 3.0).normalize();
      const cam = new THREE.Vector3(spot[0], fy, spot[2]).add(dir.multiplyScalar(dist));
      focusOn([spot[0], fy, spot[2]], dist, [cam.x, cam.y, cam.z]);
      return;
    }
    if (s.id === 'jaguar') {
      const gy = amazonGroundH(spot[0], spot[2]) + 0.05;
      const dir = new THREE.Vector3(0.5, 5.0, 7.5).normalize();
      const cam = new THREE.Vector3(spot[0], gy + cy, spot[2]).add(dir.multiplyScalar(dist));
      focusOn([spot[0], gy + cy, spot[2]], dist, [cam.x, cam.y, cam.z]);
      return;
    }
    const canopyFocus = s.kind === 'sloth' || s.kind === 'monkey' || s.kind === 'toucan' || s.kind === 'macaw';
    const baseY = canopyFocus ? spot[1] : amazonGroundH(spot[0], spot[2]);
    focusOn([spot[0], baseY + cy, spot[2]], dist);
  };
  const AMZ_PLANT_FOCUS: Record<string, { x: number; z: number; yOff: number; dist: number; cam?: [number, number, number] }> = {
    kapok: { x: -14, z: -10, yOff: 5, dist: 14, cam: [-4.5, 4.2, 1.5] },
    brazilnut: { x: -19, z: 3, yOff: 3, dist: 10.5 },
    rubber: { x: 9, z: -14, yOff: 3, dist: 10.5, cam: [16.5, 3.6, -5.5] },
    acai: { x: -10, z: 9, yOff: 3, dist: 10 },
    heliconia: { x: -7, z: -3, yOff: 0.9, dist: 6 },
    lily: { x: 7.7, z: 10, yOff: 0.3, dist: 7 },
    orchid: { x: 5, z: -8, yOff: 4.5, dist: 6 },
    mahogany: { x: 17, z: 2, yOff: 3.5, dist: 12 },
  };
  const pickPlant = (p: PlantInfo, at?: [number, number, number], dist = 8, cam?: [number, number, number]) => {
    setPlant(p); setAnimal(null);
    if (at) focusOn(at, dist, cam);
    else {
      const f = AMZ_PLANT_FOCUS[p.id];
      if (f) {
        const gy = amazonGroundH(f.x, f.z);
        focusOn([f.x, gy + f.yOff, f.z], f.dist, f.cam ? [f.cam[0], amazonGroundH(f.cam[0], f.cam[2]) + f.cam[1], f.cam[2]] : undefined);
      }
    }
  };
  const treePositions = useMemo(() => {
    // Tiered by height: sparse emergents, dense mid-canopy, palms understory.
    const out: [number, number, number][] = [];
    let seed = 42;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const scatter = (n: number, hMin: number, hMax: number) => {
      let placed = 0, guard = 0;
      while (placed < n && guard++ < n * 30) {
        const x = (rnd() - 0.5) * 68, z = (rnd() - 0.5) * 68;
        if (Math.abs(x - riverXAt(z)) < 4.5) continue;
        if (out.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 2.6)) continue;
        out.push([x, z, hMin + rnd() * (hMax - hMin)]);
        placed++;
      }
    };
    void 0;
    // Perimeter-only backdrop so the explorable centre is not filled with generic trees.
    // Specialist GLB trees (kapok etc.) are placed individually below.
    let placedBackdrop = 0;
    let guard = 0;
    while (placedBackdrop < 26 && guard++ < 3000) {
      const ang = rnd() * Math.PI * 2;
      const rad = 27 + rnd() * 9;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (Math.abs(x - riverXAt(z)) < 5) continue;
      if (out.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 3.2)) continue;
      out.push([x, z, 5.5 + rnd() * 4]);
      placedBackdrop++;
    }
    return out;
  }, []);
  const groundAt = (x: number, z: number) => amazonGroundH(x, z);
  return (
    <div className="relative h-[calc(100vh-65px)] min-h-[540px] overflow-hidden bg-[#12291a]">
      <Canvas camera={{ position: [18, 13, 22], fov: 50, near: 0.1, far: 400 }} dpr={[1, 1.75]} shadows="soft" gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}>
        <color attach="background" args={['#1d3d26']} />
        {/* fog removed from Amazon per user direction (2026-12-15) */}
        <ambientLight intensity={0.42} color="#cfe8c8" />
        <hemisphereLight args={['#cfe8b8', '#2e4420', 0.55]} />
        <directionalLight position={[16, 26, 10]} intensity={1.7} color="#eef5c8" castShadow
          shadow-mapSize={[2048, 2048]} shadow-camera-left={-36} shadow-camera-right={36}
          shadow-camera-top={36} shadow-camera-bottom={-36} shadow-camera-near={1} shadow-camera-far={110}
          shadow-bias={-0.0004} shadow-normalBias={0.05} />
        <Environment files="/hdri/daytime.hdr" resolution={256} background={false} environmentIntensity={0.55} />
        <React.Suspense fallback={null}>
          <ModelForest />
        </React.Suspense>
        <React.Suspense fallback={null}>
          <StoneBridge />
          <RiverPuddles />
        </React.Suspense>
        <FallenLogs />
        {/* kapok/brazilnut focus cams (2026-12-15): explicit SE viewpoints —
            the inherited camera direction put these shots inside the trunk
            crown / a black canopy interior. */}
        <Emergent pos={[-14, groundAt(-14, -10), -10]} onPlant={() => pickPlant(AMAZON_PLANTS[0], [-14, groundAt(-14, -10) + 5, -10], 14, [-4.5, groundAt(-14, -10) + 4.2, 1.5])} />
        <Emergent pos={[13, groundAt(13, 12), 12]} onPlant={() => pickPlant(AMAZON_PLANTS[0], [13, groundAt(13, 12) + 5, 12], 14, [22.5, groundAt(13, 12) + 4.2, 23])} />
        <CanopyTree pos={[9, groundAt(9, -14), -14]} h={4.6} onPlant={() => pickPlant(AMAZON_PLANTS[2], [9, groundAt(9, -14) + 3, -14], 10.5, [16.5, groundAt(9, -14) + 3.6, -5.5])} />
        <CanopyTree pos={[-19, groundAt(-19, 3), 3]} h={4.6} onPlant={() => pickPlant(AMAZON_PLANTS[1], [-19, groundAt(-19, 3) + 3, 3], 10.5)} />
        <CanopyTree pos={[-10, groundAt(-10, 9), 9]} h={4.2} onPlant={() => pickPlant(AMAZON_PLANTS[3], [-10, groundAt(-10, 9) + 3, 9], 10)} />
        <CanopyTree pos={[17, groundAt(17, 2), 2]} h={6} assetKey="mahogany" onPlant={() => pickPlant(AMAZON_PLANTS[7], [17, groundAt(17, 2) + 3.5, 2], 12)} />
        <WaterLily pos={[riverXAt(10) + 1.2, -0.35, 10]} onPlant={() => pickPlant(AMAZON_PLANTS[5], [riverXAt(10) + 1.2, 0.2, 10], 7)} />
        <WaterLily pos={[riverXAt(-12) - 1.4, -0.35, -12]} onPlant={() => pickPlant(AMAZON_PLANTS[5], [riverXAt(-12) - 1.4, 0.2, -12], 7)} />
        <HeliconiaMarker pos={[-7, groundAt(-7, -3), -3]} onClick={() => pickPlant(AMAZON_PLANTS[4], [-7, groundAt(-7, -3) + 0.9, -3], 6)} />
        <OrchidMarker pos={[5, 5.6, -8]} onClick={() => pickPlant(AMAZON_PLANTS[6], [5, 5.9, -8], 6)} />
        {ALL_AMAZON_ANIMALS.map(sp => {
          const s = AMAZON_SPOTS[sp.id] ?? [0, 0, 0, 0];
          const isDolphin = sp.id === 'dolphin';
          // Ground animals sit on the terrain (was: fixed Y float/sink);
          // aquatic kinds ride the waterline (−0.55); canopy kinds keep spot Y.
          const canopyKind = sp.kind === 'sloth' || sp.kind === 'monkey' || sp.kind === 'toucan' || sp.kind === 'macaw' || sp.kind === 'frog';
          const posY = sp.id === 'caiman' || sp.kind === 'snake' ? amazonGroundH(s[0], s[2]) : sp.id === 'frog' ? amazonGroundH(s[0], s[2]) : sp.id === 'jaguar' ? amazonGroundH(s[0], s[2]) + 0.05 : canopyKind ? s[1] : amazonGroundH(s[0], s[2]);
          const pos: [number, number, number] = isDolphin ? [riverXAt(-4), posY, -4] : [s[0], posY, s[2]];
          return (
            <group key={sp.id} position={pos} rotation={[0, s[3], 0]}>
              <AnimalModel sp={sp} onSelect={pickAnimal} active={animal?.id === sp.id} onSize={(sz) => { animalSizes.current.set(sp.id, sz); }} />
            </group>
          );
        })}
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2.05} minDistance={0.05} maxDistance={75} target={[0, 1.5, 0]} />
        <FocusRig focus={focus} homePos={AMZ_HOME_POS} homeTarget={AMZ_HOME_TGT} />
        <FilmPass/>
      </Canvas>
      <div className="absolute top-4 left-4 z-20 pointer-events-none">
        <p className="eyebrow">Amazon Rainforest · South America</p>
        <h2 className="font-display text-3xl mt-1 text-glow">Amazon Explorer</h2>
        <p className="text-xs text-slate-200/90 mt-1 max-w-xs leading-relaxed hidden md:block">The world&apos;s largest rainforest and river. Follow the water from várzea forest to terra firme — click wildlife and plants to explore.</p>
      </div>
      {showOptions && <Picker animals={ALL_AMAZON_ANIMALS} plants={AMAZON_PLANTS} selA={animal} selP={plant} onA={pickAnimal} onP={pickPlant} kind="amazon" />}
      {showOptions && <div className="md:hidden absolute top-16 inset-x-3 z-20 flex gap-1.5 overflow-x-auto pb-1">
        {[...ALL_AMAZON_ANIMALS.map(a => a.common), ...AMAZON_PLANTS.map(p => p.common)].map(label => {
          const a = ALL_AMAZON_ANIMALS.find(x => x.common === label);
          const p = AMAZON_PLANTS.find(x => x.common === label);
          return <button key={label} onClick={() => { if (a) pickAnimal(a); else if (p) pickPlant(p); }} className="shrink-0 px-3 py-1.5 rounded-full text-[11px] glass-soft text-slate-100">{label}</button>;
        })}
      </div>}
      <ViewControls onReset={goHome} optionsOpen={showOptions} onToggleOptions={() => setShowOptions(v => !v)} />
      {animal && <SpeciesPanel sp={animal} onClose={goHome} onExplore={(s) => openExplore(speciesSubject(s, <AnimalModel sp={s} />, 'amazon'))} />}
      {plant && !animal && <PlantPanel pl={plant} onClose={goHome} onExplore={(p) => openExplore(plantSubject(p,
        p.id === 'kapok' ? <Emergent pos={[0, 0, 0]} />
        : p.id === 'lily' ? <WaterLily pos={[0, 0, 0]} />
        : p.id === 'heliconia' ? <HeliconiaMarker pos={[0, 0, 0]} />
        : p.id === 'orchid' ? <OrchidMarker pos={[0, 0, 0]} />
        : <CanopyTree pos={[0, 0, 0]} h={4.4} assetKey={p.id === 'brazilnut' ? 'brazilnut' : p.id === 'rubber' ? 'rubber' : p.id === 'acai' ? 'acai' : p.id === 'mahogany' ? 'mahogany' : undefined} />,
        'amazon'))} />}
      <AnimatePresence>
        {explore && <ImmersiveExplorer key={explore.id} subject={explore} onClose={closeExplore} />}
      </AnimatePresence>
    </div>
  );
}
