import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Html, Environment } from '@react-three/drei'
import * as THREE from 'three'
import { SAHARA_ANIMALS, SAHARA_PLANTS, type Species, type PlantInfo } from '../data/wildlife'
import AnimalModel from './AnimalModels'
import FilmPass from '../film/FilmPass'
import { barkTexture, leafAlphaTexture, rockTexture } from './textures'
import LODModel from './LODModel'
import { sketchfabAssetForPlant } from '../data/sketchfabAssets'
import { Sun, Moon, X, Sprout, PawPrint, Home } from 'lucide-react'
import { sketchfabAssetForSpecies } from '../data/sketchfabAssets'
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
   (Subjects render the same GLB at every distance — no LOD swapping.) ---- */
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
function ResetViewButton({ onReset }: { onReset: () => void }) {
  return (
    <button onClick={onReset} className="absolute bottom-4 left-4 z-30 glass-soft rounded-full px-3.5 py-2 text-xs flex items-center gap-2 text-slate-100 hover:border-amber-300/50">
      <Home size={13} /> Reset view
    </button>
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
/* Asymmetric barchan ridges: gentle windward (x−) rise, steep lee slip face.
   A sawtooth phase along wind direction gives the classic crescent profile,
   warped by fBm so crests wander naturally. A dry wadi channel is carved
   along a meandering line for drainage-pattern realism. */
function duneHeight(x: number, z: number) {
  const warp = fbm(x * 0.05, z * 0.05, 3) * 3.2;
  const phase = (z * 0.055 + warp * 0.055 + x * 0.004) % 1;
  const p = phase < 0 ? phase + 1 : phase;
  const crest = p < 0.72
    ? Math.sin((p / 0.72) * Math.PI * 0.5)          // long gentle stoss slope
    : 1 - (p - 0.72) / 0.28;                        // steep slip face
  const ridge = Math.pow(Math.max(0, crest), 1.6);
  const swell = fbm(x * 0.055, z * 0.055, 4) - 0.5;
  const detail = fbm(x * 0.35, z * 0.35, 3) - 0.5;
  const wadiX = Math.sin(z * 0.11) * 9 + 4;
  const wadi = Math.exp(-Math.pow((x - wadiX) / 2.4, 2)) * -1.15; // carved dry channel
  return (ridge * 1.9 + swell * 3.2 + detail * 0.5 + wadi);
}
function sandTextures() {
  const dots = (base: string, speck: string[]) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const c = cv.getContext('2d')!;
    c.fillStyle = base; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = speck[Math.random() * speck.length | 0];
      c.globalAlpha = 0.12 + Math.random() * 0.3;
      c.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
    c.globalAlpha = 1;
    for (let y = 6; y < 256; y += 9) {
      c.strokeStyle = 'rgba(120,84,40,0.13)'; c.lineWidth = 1;
      c.beginPath();
      for (let x = 0; x <= 256; x += 16) c.lineTo(x, y + Math.sin(x * 0.05 + y) * 2.2);
      c.stroke();
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 16);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  };
  return { map: dots('#e0aa62', ['#c98f4a', '#f2cd8a', '#a87c38', '#8a6a44']), bump: dots('#8a8a8a', ['#b8b8b8', '#5f5f5f', '#d8d8d8']) };
}
let sandTexCache: ReturnType<typeof sandTextures> | null = null;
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

function SaharaTerrain() {
  const tex = useMemo(() => { if (!sandTexCache) sandTexCache = sandTextures(); return sandTexCache; }, []);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(90, 90, 160, 160);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const cSand = new THREE.Color('#e8b96c'), cShadowSand = new THREE.Color('#b87c3e');
    const cRock = new THREE.Color('#7d6a58'), cSoil = new THREE.Color('#6d5b3a');
    const cOasisGrass = new THREE.Color('#6d7a3d');
    const tmp = new THREE.Color();
    const hAt = (x: number, z: number) => {
      const dOasis = Math.hypot(x - 10, z - 6);
      const damp = THREE.MathUtils.clamp((dOasis - 3) / 9, 0, 1);
      return duneHeight(x, z) * damp + (fbm(x * 0.5, z * 0.5, 2) - 0.5) * 0.35 * damp;
    };
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = hAt(x, z);
      pos.setY(i, h);
      const slope = Math.abs(hAt(x + 0.8, z) - h) + Math.abs(hAt(x, z + 0.8) - h);
      const n = fbm(x * 0.12, z * 0.12, 3);
      tmp.copy(cSand).lerp(cShadowSand, THREE.MathUtils.clamp(0.35 + (h + 2) * 0.08 + n * 0.35, 0, 1));
      if (slope > 1.15) tmp.lerp(cRock, THREE.MathUtils.clamp((slope - 1.15) * 0.9, 0, 0.85));
      const dOasis = Math.hypot(x - 10, z - 6);
      if (dOasis < 5.4) tmp.lerp(cSoil, 0.55);
      if (dOasis < 3.6) tmp.lerp(cOasisGrass, 0.45);
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      {/* sand PBR: colour + grain bump + roughness variation from the same field */}
      <meshStandardMaterial map={tex.map} bumpMap={tex.bump} bumpScale={0.6} roughnessMap={tex.bump} roughness={1} metalness={0} vertexColors envMapIntensity={0.25} />
    </mesh>
  )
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
      pts.push(ca * R0, -2.5, sa * R0, ca * R1, shoulder + jag * 0.4, sa * R1, ca * R2, crest + jag, sa * R2);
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
  camel: [-6, 1.8, 4], fennec: [6, 1.2, -4], addax: [-14, 2.2, -8], gazelle: [2, 1.6, 10], monitor: [12, 0.6, 8], scorpion: [-2, 0.9, -6],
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
  const SAH_HOME_POS = useMemo(() => new THREE.Vector3(16, 12, 20), []);
  const SAH_HOME_TGT = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const goHome = useCallback(() => {
    setAnimal(null); setPlant(null);
    focusEpoch.current++;
    setFocus({ pos: [SAH_HOME_TGT.x, SAH_HOME_TGT.y, SAH_HOME_TGT.z], dist: SAH_HOME_POS.distanceTo(SAH_HOME_TGT), epoch: focusEpoch.current, cam: [SAH_HOME_POS.x, SAH_HOME_POS.y, SAH_HOME_POS.z] });
  }, [SAH_HOME_POS, SAH_HOME_TGT]);
  const focusOn = (pos: [number, number, number], dist: number) => {
    focusEpoch.current++;
    setFocus({ pos, dist, epoch: focusEpoch.current });
  };
  const groundY = useCallback((x: number, z: number) => {
    const damp = THREE.MathUtils.clamp((Math.hypot(x - 10, z - 6) - 3) / 9, 0, 1);
    return duneHeight(x, z) * damp + (fbm(x * 0.5, z * 0.5, 2) - 0.5) * 0.35 * damp;
  }, []);
  const pickAnimal = (s: Species) => {
    setAnimal(s); setPlant(null);
    const p = SAHARA_SPOTS[s.id] ?? [0, 1, 0];
    const lift = s.kind === 'camel' ? 1.15 : s.kind === 'antelope' || s.kind === 'gazelle' ? 0.85 : 0.55;
    const dist = s.kind === 'camel' ? 7 : s.kind === 'scorpion' ? 3 : s.kind === 'lizard' ? 3.5 : 5;
    focusOn([p[0], groundY(p[0], p[2]) + lift + 0.6, p[2]], dist);
  };
  const pickPlant = (p: PlantInfo, at?: [number, number, number], dist = 8) => {
    setPlant(p); setAnimal(null);
    if (at) focusOn(at, dist);
  };
  return (
    <div className="relative h-[calc(100vh-65px)] min-h-[540px] overflow-hidden" style={{ background: night ? '#0a1226' : '#f2c884' }}>
      <Canvas camera={{ position: [16, 12, 20], fov: 50, near: 0.1, far: 400 }} dpr={[1, 1.75]} shadows="soft" gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: night ? 1.0 : 1.1 }}>
        <color attach="background" args={[night ? '#0a1226' : '#e8b06a']} />
        <fog attach="fog" args={[night ? '#0a1226' : '#e8b06a', night ? 38 : 45, 130]} />
        <ambientLight intensity={night ? 0.18 : 0.4} color={night ? '#8fb4ff' : '#ffe8c0'} />
        <hemisphereLight args={[night ? '#33457a' : '#ffe0b0', night ? '#1a140e' : '#8a6a48', night ? 0.4 : 0.65]} />
        <directionalLight position={night ? [-14, 10, -8] : [18, 24, 10]} intensity={night ? 0.5 : 2.0} color={night ? '#bcd2ff' : '#fff0c8'} castShadow
          shadow-mapSize={[2048, 2048]} shadow-camera-left={-34} shadow-camera-right={34}
          shadow-camera-top={34} shadow-camera-bottom={-34} shadow-camera-near={1} shadow-camera-far={90}
          shadow-bias={-0.0004} shadow-normalBias={0.06} />
        <Environment preset="sunset" resolution={64} background={false} />
        <SaharaTerrain />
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
      <Picker animals={SAHARA_ANIMALS.filter(a => sketchfabAssetForSpecies(a.id))} plants={SAHARA_PLANTS.filter(p => sketchfabAssetForPlant(p.id))} selA={animal} selP={plant} onA={pickAnimal} onP={pickPlant} kind="sahara" />
      <div className="md:hidden absolute top-16 inset-x-3 z-20 flex gap-1.5 overflow-x-auto pb-1">
        {[...SAHARA_ANIMALS.filter(a => sketchfabAssetForSpecies(a.id)).map(a => a.common), ...SAHARA_PLANTS.filter(p => sketchfabAssetForPlant(p.id)).map(p => p.common)].map(label => {
          const a = SAHARA_ANIMALS.find(x => x.common === label);
          const p = SAHARA_PLANTS.find(x => x.common === label);
          return <button key={label} onClick={() => { if (a) pickAnimal(a); else if (p) pickPlant(p); }} className="shrink-0 px-3 py-1.5 rounded-full text-[11px] glass-soft text-slate-100">{label}</button>;
        })}
      </div>
      <ResetViewButton onReset={goHome} />
      {animal && <SpeciesPanel sp={animal} onClose={goHome} onExplore={(s) => openExplore(speciesSubject(s, <AnimalModel sp={s} />, 'sahara'))} />}
      {plant && !animal && <PlantPanel pl={plant} onClose={goHome} onExplore={(p) => openExplore(plantSubject(p, p.id === 'datepalm' ? <Palm pos={[0, 0, 0]} s={1.15} assetKey="datepalm" /> : p.id === 'acacia' ? <Acacia pos={[0, 0, 0]} s={1.2} assetKey="acacia" /> : p.id === 'tamarisk' ? <Tamarisk pos={[0, 0, 0]} assetKey="tamarisk" /> : <GrassMarker />, 'sahara'))} />}
      <AnimatePresence>
        {explore && <ImmersiveExplorer key={explore.id} subject={explore} onClose={closeExplore} />}
      </AnimatePresence>
    </div>
  );
}

/* Amazon Rainforest environment temporarily removed (2026-12-15 cleanup,
   feat/amazon-cleanup). The AmazonExplorer scene, terrain/river/waterfall,
   vegetation placements and animal spots that lived below this point are
   gone from the runtime. Reusable Amazon animal GLBs + registry entries
   (animal:jaguar/capybara/anteater/dolphin/toucan/caiman in
   src/data/sketchfabAssets.ts) and species metadata (AMAZON_* in
   src/data/wildlife.ts) are PRESERVED for the rebuilt forest environment.
   See docs/amazon-animal-audit.md. Similarity note: shared helpers
   (speciesSubject/plantSubject/Picker with 'amazon' variants,
   displacedCanopyGeo) remain for Sahara + future re-wiring. */
