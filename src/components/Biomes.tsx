import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Html } from '@react-three/drei'
import * as THREE from 'three'
import { SAHARA_ANIMALS, SAHARA_PLANTS, ALL_AMAZON_ANIMALS, AMAZON_PLANTS, type Species, type PlantInfo } from '../data/wildlife'
import AnimalModel from './AnimalModels'
import FilmPass from '../film/FilmPass'
import { barkTexture, leafAlphaTexture } from './textures'
import { Sun, Moon, X, Sprout, PawPrint } from 'lucide-react'

/* ---------------- shared chrome ---------------- */
function Panel({ children }: { children: React.ReactNode }) {
  return <div className="absolute inset-x-3 bottom-3 md:inset-x-auto md:right-4 md:top-4 md:bottom-auto md:w-[360px] z-20 max-h-[52vh] overflow-y-auto glass rounded-2xl p-5">{children}</div>
}
function SpeciesPanel({ sp, onClose }: { sp: Species; onClose: () => void }) {
  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-1.5"><PawPrint size={12} /> Wildlife</p>
          <h3 className="font-display text-2xl mt-1">{sp.common}</h3>
          <p className="text-sm text-slate-400 italic">{sp.latin}</p>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-white p-1" aria-label="Close"><X size={18} /></button>
      </div>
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
function PlantPanel({ pl, onClose }: { pl: PlantInfo; onClose: () => void }) {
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
function SaharaTerrain() {
  const tex = useMemo(() => { if (!sandTexCache) sandTexCache = sandTextures(); return sandTexCache; }, []);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(90, 90, 140, 140);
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
      <meshStandardMaterial map={tex.map} bumpMap={tex.bump} bumpScale={0.6} vertexColors roughness={1} metalness={0} />
    </mesh>
  )
}

/* Distant hamada plateau ridge ringing the horizon — layered silhouettes
   give the erg real geographic depth instead of an abrupt plane edge. */
function HamadaBackdrop() {
  const geo = useMemo(() => {
    const pts: number[] = [];
    const idx: number[] = [];
    const SEG = 72, R0 = 62, R1 = 96;
    for (let i = 0; i <= SEG; i++) {
      const a = (i / SEG) * Math.PI * 2;
      const h = 4.5 + fbm(Math.cos(a) * 3 + 9, Math.sin(a) * 3, 3) * 9;
      const x0 = Math.cos(a) * R0, z0 = Math.sin(a) * R0;
      const x1 = Math.cos(a) * R1, z1 = Math.sin(a) * R1;
      pts.push(x0, -1.5, z0, x1, h, z1);
      if (i < SEG) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setFromPoints(pts.map((_, i) => new THREE.Vector3(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2])));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color="#8a6a4a" roughness={1} flatShading side={THREE.DoubleSide} />
    </mesh>
  );
}
/* Instanced hamada rocks + dry grass: one draw call each instead of meshes. */
function RockScatter({ groundY }: { groundY: (x: number, z: number) => number }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const geo = useMemo(() => new THREE.DodecahedronGeometry(0.55, 0), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8a6a52', roughness: 1, flatShading: true }), []);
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
  const geo = useMemo(() => new THREE.ConeGeometry(0.22, 0.55, 5), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b8a45e', roughness: 1 }), []);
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
/* Oasis pool with animated ripple normal perturbation via vertex bobbing —
   cheap, no extra texture fetch, catches the sun with a moving highlight. */
function OasisPool() {
  const ref = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const m = ref.current.material as THREE.MeshStandardMaterial;
    m.roughness = 0.16 + Math.sin(clock.elapsedTime * 1.7) * 0.045;
    ref.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 0.9) * 0.012);
  });
  return (
    <group>
      <mesh ref={ref} position={[10, 0.1, 6]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.6, 40]} />
        <meshStandardMaterial color="#2e7ea8" roughness={0.18} metalness={0.12} transparent opacity={0.94} />
      </mesh>
      <mesh position={[10, 0.05, 6]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.55, 3.15, 40]} />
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
function Palm({ pos, s = 1, onClick }: { pos: [number, number, number]; s?: number; onClick?: () => void }) {
  const bark = useMemo(() => barkTexture(2), []);
  // curved frond: 3 chained segments drooping from the crown (no cones)
  const fronds = useMemo(() => Array.from({ length: 9 }).map((_, i) => {
    const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.2;
    return { a, droop: 0.55 + (i % 3) * 0.18 };
  }), []);
  return (
    <group position={pos} scale={s} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}
      onPointerOver={onClick ? (e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; } : undefined}>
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
      <mesh><sphereGeometry args={[1, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  )
}
function Acacia({ pos, s = 1, onClick }: { pos: [number, number, number]; s?: number; onClick?: () => void }) {
  const bark = useMemo(() => barkTexture(2), []);
  const leaf = useMemo(() => leafAlphaTexture(), []);
  return (
    <group position={pos} scale={s} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}>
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
      <mesh><sphereGeometry args={[1, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  )
}
function Tamarisk({ pos, onClick }: { pos: [number, number, number]; onClick?: () => void }) {
  return (
    <group position={pos} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}>
      {[0, 1, 2, 3].map(i => {
        const a = (i / 4) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.4, 0.6, Math.sin(a) * 0.4]} rotation={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]}>
            <coneGeometry args={[0.16, 1.3, 6]} /><meshStandardMaterial color="#7a9a68" roughness={0.9} />
          </mesh>
        );
      })}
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
const SAHARA_SPOTS: Record<string, [number, number, number]> = {
  camel: [-6, 1.8, 4], fennec: [6, 1.2, -4], addax: [-14, 2.2, -8], gazelle: [2, 1.6, 10], monitor: [12, 0.6, 8], scorpion: [-2, 0.9, -6],
};
export function SaharaExplorer() {
  const [night, setNight] = useState(false);
  const [animal, setAnimal] = useState<Species | null>(null);
  const [plant, setPlant] = useState<PlantInfo | null>(null);
  const pickAnimal = (s: Species) => { setAnimal(s); setPlant(null); };
  const pickPlant = (p: PlantInfo) => { setPlant(p); setAnimal(null); };
  const groundY = useCallback((x: number, z: number) => {
    const damp = THREE.MathUtils.clamp((Math.hypot(x - 10, z - 6) - 3) / 9, 0, 1);
    return duneHeight(x, z) * damp + (fbm(x * 0.5, z * 0.5, 2) - 0.5) * 0.35 * damp;
  }, []);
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
        <SaharaTerrain />
        <HamadaBackdrop />
        <RockScatter groundY={groundY} />
        <GrassTufts groundY={groundY} />
        <WindSand night={night} />
        {/* oasis pool + palms */}
        <OasisPool />
        <Palm pos={[12.5, 0.2, 4]} s={1.15} onClick={() => pickPlant(SAHARA_PLANTS[0])} />
        <Palm pos={[8.2, 0.2, 8.4]} s={0.95} onClick={() => pickPlant(SAHARA_PLANTS[0])} />
        <Palm pos={[10.5, 0.2, 3.2]} s={0.8} onClick={() => pickPlant(SAHARA_PLANTS[0])} />
        <Acacia pos={[-4, groundY(-4, 12), 12]} s={1.2} onClick={() => pickPlant(SAHARA_PLANTS[1])} />
        <Acacia pos={[-12, groundY(-12, 2), 2]} s={0.9} onClick={() => pickPlant(SAHARA_PLANTS[1])} />
        <Tamarisk pos={[7.5, 0.25, 5]} onClick={() => pickPlant(SAHARA_PLANTS[2])} />
        <Tamarisk pos={[12.8, 0.25, 8.6]} onClick={() => pickPlant(SAHARA_PLANTS[2])} />
        <Settlement pos={[16, 0.15, 10]} />
        {/* a few larger hamada outcrops (instanced scatter covers the rest) */}
        {[[-18, -14], [20, -16], [-8, 18]].map(([x, z], i) => (
          <mesh key={i} position={[x, groundY(x, z) + 0.7, z]} rotation={[i * 0.4, i, 0.2]}><dodecahedronGeometry args={[1.6, 0]} /><meshStandardMaterial color="#8a6a52" roughness={1} flatShading /></mesh>
        ))}
        {/* animals */}
        {SAHARA_ANIMALS.map(sp => {
          const p = SAHARA_SPOTS[sp.id] ?? [0, 1, 0];
          return (
            <group key={sp.id} position={[p[0], groundY(p[0], p[2]) + (sp.kind === 'camel' ? 1.15 : sp.kind === 'antelope' || sp.kind === 'gazelle' ? 0.85 : 0.55), p[2]]} rotation={[0, sp.id.length * 0.9, 0]} scale={sp.kind === 'camel' ? 1.25 : sp.kind === 'scorpion' ? 0.8 : 1}>
              <AnimalModel sp={sp} onSelect={pickAnimal} active={animal?.id === sp.id} />
            </group>
          );
        })}
        {/* desert grass tufts marker */}
        <group position={[-3, groundY(-3, -10) + 0.4, -10]} onClick={(e) => { e.stopPropagation(); pickPlant(SAHARA_PLANTS[3]); }}>
          {[0, 1, 2, 3, 4].map(i => {
            const a = (i / 5) * Math.PI * 2;
            return <mesh key={i} position={[Math.cos(a) * 0.25, 0.3, Math.sin(a) * 0.25]} rotation={[Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]}><coneGeometry args={[0.05, 0.7, 6]} /><meshStandardMaterial color="#b8a45e" roughness={1} /></mesh>;
          })}
          <mesh><sphereGeometry args={[0.5, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
        </group>
        {animal && <group position={[SAHARA_SPOTS[animal.id][0], groundY(SAHARA_SPOTS[animal.id][0], SAHARA_SPOTS[animal.id][2]) + 2.4, SAHARA_SPOTS[animal.id][2]]}>{markerHtml(animal.common)}</group>}
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2.05} minDistance={4} maxDistance={70} target={[0, 1, 0]} />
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
      <Picker animals={SAHARA_ANIMALS} plants={SAHARA_PLANTS} selA={animal} selP={plant} onA={pickAnimal} onP={pickPlant} kind="sahara" />
      <div className="md:hidden absolute top-16 inset-x-3 z-20 flex gap-1.5 overflow-x-auto pb-1">
        {[...SAHARA_ANIMALS.map(a => a.common), ...SAHARA_PLANTS.map(p => p.common)].map(label => {
          const a = SAHARA_ANIMALS.find(x => x.common === label);
          const p = SAHARA_PLANTS.find(x => x.common === label);
          return <button key={label} onClick={() => { if (a) pickAnimal(a); else if (p) pickPlant(p); }} className="shrink-0 px-3 py-1.5 rounded-full text-[11px] glass-soft text-slate-100">{label}</button>;
        })}
      </div>
      {animal && <SpeciesPanel sp={animal} onClose={() => setAnimal(null)} />}
      {plant && !animal && <PlantPanel pl={plant} onClose={() => setPlant(null)} />}
    </div>
  );
}
/* ---------------- AMAZON ---------------- */
function riverXAt(z: number) { return Math.sin(z * 0.12) * 7; }
function amazonGroundH(x: number, z: number) {
  const dR = Math.abs(x - riverXAt(z));
  const carve = THREE.MathUtils.clamp((dR - 2.2) / 5, 0, 1);
  const terra = (fbm(x * 0.09, z * 0.09, 4) - 0.35) * 2.4;
  const micro = (fbm(x * 0.6, z * 0.6, 3) - 0.5) * 0.45;
  return -1.6 + carve * (1.6 + terra) + micro * carve;
}
function AmazonTerrain() {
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
      <meshStandardMaterial vertexColors roughness={0.97} metalness={0} />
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
function River() {
  const matRef = useRef<THREE.MeshStandardMaterial>(null!);
  const bump = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const c = cv.getContext('2d')!;
    c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 700; i++) {
      const y = Math.random() * 256;
      c.strokeStyle = Math.random() < 0.5 ? 'rgba(200,200,200,0.5)' : 'rgba(90,90,90,0.5)';
      c.lineWidth = 1 + Math.random() * 2.5;
      c.beginPath(); c.moveTo(Math.random() * 200, y);
      c.lineTo(40 + Math.random() * 216, y + (Math.random() - 0.5) * 6); c.stroke();
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }, []);
  const { main, trib } = useMemo(() => {
    const zs = Array.from({ length: 61 }, (_, i) => -42 + (i / 60) * 84);
    const main = ribbonGeo(zs, riverXAt, 2.4, -0.55);
    // tributary joining at z≈8, heading east: parametrise by t along its own path
    const tzs = Array.from({ length: 25 }, (_, i) => 8 - i * 0.9);
    const trib = ribbonGeo(tzs, (z: number) => riverXAt(8) + (8 - z) * 1.15, 1.15, -0.62);
    return { main, trib };
  }, []);
  useFrame(({ clock }) => {
    if (!matRef.current) return;
    matRef.current.roughness = 0.16 + Math.sin(clock.elapsedTime * 1.3) * 0.04;
    bump.offset.y = (clock.elapsedTime * 0.06) % 1;
  });
  return (
    <group>
      <mesh geometry={main}>
        <meshStandardMaterial ref={matRef} color="#2e6a82" roughness={0.18} metalness={0.18} transparent opacity={0.93} side={THREE.DoubleSide} bumpMap={bump} bumpScale={0.7} />
      </mesh>
      <mesh geometry={trib}>
        <meshStandardMaterial color="#2e6a82" roughness={0.2} metalness={0.18} transparent opacity={0.9} side={THREE.DoubleSide} bumpMap={bump} bumpScale={0.7} />
      </mesh>
    </group>
  )
}
function CanopyTree({ pos, h = 4, onPlant }: { pos: [number, number, number]; h?: number; onPlant?: () => void }) {
  return (
    <group position={pos} onClick={onPlant ? (e) => { e.stopPropagation(); onPlant(); } : undefined}>
      <mesh position={[0, h / 2, 0]}><cylinderGeometry args={[0.16, 0.3, h, 8]} /><meshStandardMaterial color="#5a4230" roughness={1} /></mesh>
      <mesh position={[0, h + 0.7, 0]} scale={[1.6, 0.75, 1.6]}><sphereGeometry args={[1.15, 14, 10]} /><meshStandardMaterial color="#2f5c28" roughness={0.95} /></mesh>
      <mesh position={[0.8, h + 0.35, 0.4]} scale={[1.1, 0.6, 1.1]}><sphereGeometry args={[0.85, 12, 10]} /><meshStandardMaterial color="#3d6e32" roughness={0.95} /></mesh>
      <mesh position={[-0.7, h + 0.45, -0.3]} scale={[1, 0.55, 1]}><sphereGeometry args={[0.8, 12, 10]} /><meshStandardMaterial color="#355f2a" roughness={0.95} /></mesh>
      <mesh><sphereGeometry args={[1, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  )
}
function Emergent({ pos, onPlant }: { pos: [number, number, number]; onPlant?: () => void }) {
  return (
    <group position={pos} onClick={onPlant ? (e) => { e.stopPropagation(); onPlant(); } : undefined}>
      <mesh position={[0, 5, 0]}><cylinderGeometry args={[0.35, 0.6, 10, 10]} /><meshStandardMaterial color="#6e5138" roughness={1} /></mesh>
      {[0, 1, 2, 3].map(i => {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        return <mesh key={i} position={[Math.cos(a) * 0.8, 2.2, Math.sin(a) * 0.8]} rotation={[Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]}><boxGeometry args={[0.18, 4.2, 1.8]} /><meshStandardMaterial color="#5a4230" roughness={1} /></mesh>;
      })}
      <mesh position={[0, 10.6, 0]} scale={[2.6, 0.6, 2.6]}><sphereGeometry args={[1.4, 16, 12]} /><meshStandardMaterial color="#2a5426" roughness={0.95} /></mesh>
      <mesh><sphereGeometry args={[1.2, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  )
}
/* Instanced forest tiers: curved trunks (bark texture) + clustered leaf-card
   canopies with per-instance scale/rotation/colour. Replaces dozens of
   individual tree groups with a few instanced draws. */
function curvedTrunkGeo() {
  const g = new THREE.CylinderGeometry(0.13, 0.3, 1, 7, 6);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) + 0.5;
    const bend = y * y * 0.16;
    pos.setX(i, pos.getX(i) + bend);
  }
  g.computeVertexNormals();
  return g;
}
function ForestInstances({ trees }: { trees: [number, number, number][] }) {
  const trunkRef = useRef<THREE.InstancedMesh>(null!);
  const canRef = useRef<THREE.InstancedMesh>(null!);
  const cardRef = useRef<THREE.InstancedMesh>(null!);
  const trunkGeo = useMemo(() => curvedTrunkGeo(), []);
  const canGeo = useMemo(() => new THREE.IcosahedronGeometry(1.15, 1), []);
  const cardGeo = useMemo(() => new THREE.PlaneGeometry(2.1, 2.1), []);
  const bark = useMemo(() => barkTexture(2), []);
  const leaf = useMemo(() => leafAlphaTexture(), []);
  const trunkMat = useMemo(() => new THREE.MeshStandardMaterial({ map: bark, bumpMap: bark, bumpScale: 0.4, color: '#8a6c4e', roughness: 1 }), [bark]);
  const canMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true }), []);
  const cardMat = useMemo(() => new THREE.MeshStandardMaterial({ map: leaf, alphaTest: 0.32, side: THREE.DoubleSide, color: '#ffffff', roughness: 0.95 }), [leaf]);
  useEffect(() => {
    if (!trunkRef.current || !canRef.current) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const col = new THREE.Color();
    let seed = 1234;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    trees.forEach(([x, z, h], i) => {
      const y = amazonGroundH(x, z);
      const lean = (rnd() - 0.5) * 0.12;
      e.set(lean, rnd() * Math.PI * 2, lean); q.setFromEuler(e);
      v.set(x, y + h / 2, z); sc.set(1, h, 1);
      m.compose(v, q, sc); trunkRef.current.setMatrixAt(i, m);
      // canopy: main blob + 2 offset satellites for an irregular crown
      const cw = 1.35 + rnd() * 0.9;
      const greens = ['#2f5c28', '#3d6e32', '#355f2a', '#447a36', '#2a5224'];
      const blob = (ox: number, oy: number, oz: number, s: number) => {
        e.set(rnd() * 0.6, rnd() * Math.PI * 2, rnd() * 0.6); q.setFromEuler(e);
        v.set(x + ox, y + h + oy, z + oz); sc.set(s * cw, s * cw * 0.62, s * cw);
        m.compose(v, q, sc); return m.clone();
      };
      canRef.current.setMatrixAt(i * 3, blob(0, 0.7, 0, 1));
      canRef.current.setMatrixAt(i * 3 + 1, blob(0.85, 0.35, 0.4, 0.62));
      canRef.current.setMatrixAt(i * 3 + 2, blob(-0.75, 0.45, -0.3, 0.58));
      col.set(greens[rnd() * greens.length | 0]);
      col.offsetHSL(0, 0, (rnd() - 0.5) * 0.05);
      canRef.current.setColorAt(i * 3, col);
      col.offsetHSL(0.01, 0, 0.04); canRef.current.setColorAt(i * 3 + 1, col);
      col.offsetHSL(-0.015, 0, -0.03); canRef.current.setColorAt(i * 3 + 2, col);
      // leaf cards: 3 crossed alpha planes per crown for feathery silhouette
      if (cardRef.current) {
        for (let k = 0; k < 3; k++) {
          e.set(rnd() * 0.7 - 0.2, rnd() * Math.PI, rnd() * 0.5 - 0.25); q.setFromEuler(e);
          v.set(x + (rnd() - 0.5) * 1.2, y + h + 0.75 + (rnd() - 0.5) * 0.5, z + (rnd() - 0.5) * 1.2);
          const cs = cw * (1.5 + rnd() * 0.5); sc.set(cs, cs, cs);
          m.compose(v, q, sc);
          cardRef.current.setMatrixAt(i * 3 + k, m);
          col.set(greens[rnd() * greens.length | 0]).offsetHSL(0.01, 0.05, 0.06);
          cardRef.current.setColorAt(i * 3 + k, col);
        }
      }
    });
    trunkRef.current.instanceMatrix.needsUpdate = true;
    canRef.current.instanceMatrix.needsUpdate = true;
    if (canRef.current.instanceColor) canRef.current.instanceColor.needsUpdate = true;
    trunkRef.current.castShadow = true; trunkRef.current.receiveShadow = true;
    canRef.current.castShadow = true;
    if (cardRef.current) {
      cardRef.current.instanceMatrix.needsUpdate = true;
      if (cardRef.current.instanceColor) cardRef.current.instanceColor.needsUpdate = true;
      cardRef.current.castShadow = false; // alpha cards: shadow cost without shape benefit
    }
  }, [trees]);
  return (
    <>
      <instancedMesh ref={trunkRef} args={[trunkGeo, trunkMat, trees.length]} />
      <instancedMesh ref={canRef} args={[canGeo, canMat, trees.length * 3]} />
      <instancedMesh ref={cardRef} args={[cardGeo, cardMat, trees.length * 3]} />
    </>
  )
}
/* Instanced fern fronds (crossed leaf-alpha cards) carpeting the forest floor. */
function Undergrowth({ count = 420 }: { count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const geo = useMemo(() => new THREE.PlaneGeometry(0.9, 0.9), []);
  const leaf = useMemo(() => leafAlphaTexture(), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: leaf, alphaTest: 0.32, side: THREE.DoubleSide, color: '#ffffff', roughness: 1 }), [leaf]);
  useEffect(() => {
    if (!ref.current) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const col = new THREE.Color();
    let seed = 555;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    let placed = 0, guard = 0;
    while (placed < count && guard++ < count * 20) {
      const x = (rnd() - 0.5) * 72, z = (rnd() - 0.5) * 72;
      const dR = Math.abs(x - riverXAt(z));
      if (dR < 3.1) continue;
      const s = 0.7 + rnd() * 1.6;
      e.set(-Math.PI / 2 + (rnd() - 0.5) * 0.9, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.6); q.setFromEuler(e);
      v.set(x, amazonGroundH(x, z) + 0.32 * s, z); sc.set(s, s * (0.8 + rnd() * 0.5), s);
      m.compose(v, q, sc); ref.current.setMatrixAt(placed, m);
      col.setHSL(0.26 + rnd() * 0.05, 0.42, 0.24 + rnd() * 0.14);
      ref.current.setColorAt(placed, col);
      placed++;
    }
    ref.current.count = placed;
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [count]);
  return <instancedMesh ref={ref} args={[geo, mat, count]} />;
}
function Waterfall({ pos }: { pos: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => {
    if (ref.current) (ref.current.material as THREE.MeshStandardMaterial).opacity = 0.55 + Math.sin(clock.elapsedTime * 3) * 0.15;
  });
  return (
    <group position={pos}>
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow><dodecahedronGeometry args={[1.4, 0]} /><meshStandardMaterial color="#6a6a5f" roughness={1} flatShading /></mesh>
      <mesh position={[-1.1, 0.5, 0.5]} castShadow><dodecahedronGeometry args={[0.7, 0]} /><meshStandardMaterial color="#5f5f55" roughness={1} flatShading /></mesh>
      <mesh position={[1.15, 0.4, 0.4]} castShadow><dodecahedronGeometry args={[0.6, 0]} /><meshStandardMaterial color="#75755f" roughness={1} flatShading /></mesh>
      {/* layered falls: bright core sheet, softer outer sheets, foam ring */}
      <mesh ref={ref} position={[0, 0.85, 0.95]}><boxGeometry args={[1.1, 2.3, 0.08]} /><meshStandardMaterial color="#cfeaf2" transparent opacity={0.62} roughness={0.12} /></mesh>
      <mesh position={[-0.55, 0.7, 0.8]} rotation={[0, 0.35, 0]}><boxGeometry args={[0.55, 1.9, 0.06]} /><meshStandardMaterial color="#a8d0dc" transparent opacity={0.38} roughness={0.2} /></mesh>
      <mesh position={[0.55, 0.7, 0.8]} rotation={[0, -0.35, 0]}><boxGeometry args={[0.55, 1.9, 0.06]} /><meshStandardMaterial color="#a8d0dc" transparent opacity={0.38} roughness={0.2} /></mesh>
      <mesh position={[0, 0.08, 1.25]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.5, 1.15, 24]} /><meshStandardMaterial color="#dff2f2" transparent opacity={0.55} roughness={0.3} /></mesh>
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
  return (
    <group position={pos} onClick={onPlant ? (e) => { e.stopPropagation(); onPlant(); } : undefined}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.75, 0.85, 0.09, 20]} /><meshStandardMaterial color="#2e7038" roughness={0.7} /></mesh>
      <mesh position={[0, 0.16, 0]}><sphereGeometry args={[0.18, 12, 10]} /><meshStandardMaterial color="#f5c8da" roughness={0.6} emissive="#8a4a63" emissiveIntensity={0.25} /></mesh>
      <mesh><sphereGeometry args={[0.8, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  )
}
/* Soft volumetric-style sun shafts slanting through the canopy.
   Two large, very faint additive planes rotated to suggest god-rays in
   humid air — subtle enough never to read as geometry. */
function LightShafts() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(26, 34);
    return g;
  }, []);
  return (
    <group rotation={[0, 0.5, 0.62]}>
      {[0, 1].map(i => (
        <mesh key={i} geometry={geo} position={[i * 7 - 4, 9, i * 3 - 2]}>
          <meshBasicMaterial color="#eef5c8" transparent opacity={0.045} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
    </group>
  )
}
function Mist() {
  const ref = useRef<THREE.Points>(null!);
  const geo = useMemo(() => {
    const N = 260; const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = 2 + Math.random() * 5; pos[i * 3 + 2] = (Math.random() - 0.5) * 60; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const p = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i) + dt * 0.25;
      if (x > 30) x = -30;
      p.setX(i, x);
    }
    p.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={1.8} color="#dff0e2" transparent opacity={0.1} depthWrite={false} sizeAttenuation />
    </points>
  )
}
const AMAZON_SPOTS: Record<string, [number, number, number, number]> = {
  jaguar: [6, 0.8, 8, 0.7], sloth: [-8, 4.4, -6, 0.4], capybara: [4, 0.2, 13, 1.2], anteater: [-12, 0.9, 6, 2.0],
  tapir: [10, 0.5, -9, 2.8], howler: [-6, 4.8, 3, 1.0], toucan: [3, 5.2, -3, 2.2], macaw: [-4, 6.0, -12, 0.2],
  anaconda: [2, -0.4, -16, 1.5], frog: [-5, 0.3, 15, 2.6], dolphin: [0, 0.1, -4, 0], caiman: [6, 0.1, 6, 1.9],
};
export function AmazonExplorer() {
  const [animal, setAnimal] = useState<Species | null>(null);
  const [plant, setPlant] = useState<PlantInfo | null>(null);
  const pickAnimal = (s: Species) => { setAnimal(s); setPlant(null); };
  const pickPlant = (p: PlantInfo) => { setPlant(p); setAnimal(null); };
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
    scatter(7, 7.5, 9.5);   // emergents
    scatter(44, 3.4, 5.6);  // mid-canopy
    scatter(26, 1.9, 3.0);  // palms / understory trees
    return out;
  }, []);
  const groundAt = (x: number, z: number) => amazonGroundH(x, z);
  return (
    <div className="relative h-[calc(100vh-65px)] min-h-[540px] overflow-hidden bg-[#12291a]">
      <Canvas camera={{ position: [18, 13, 22], fov: 50, near: 0.1, far: 400 }} dpr={[1, 1.75]} shadows="soft" gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}>
        <color attach="background" args={['#1d3d26']} />
        <fog attach="fog" args={['#27402c', 24, 88]} />
        <ambientLight intensity={0.42} color="#cfe8c8" />
        <hemisphereLight args={['#cfe8b8', '#2e4420', 0.55]} />
        <directionalLight position={[16, 26, 10]} intensity={1.7} color="#eef5c8" castShadow
          shadow-mapSize={[2048, 2048]} shadow-camera-left={-36} shadow-camera-right={36}
          shadow-camera-top={36} shadow-camera-bottom={-36} shadow-camera-near={1} shadow-camera-far={110}
          shadow-bias={-0.0004} shadow-normalBias={0.05} />
        <AmazonTerrain />
        <River />
        <Mist />
        <LightShafts />
        <ForestInstances trees={treePositions} />
        <Undergrowth />
        <FallenLogs />
        <Emergent pos={[-14, groundAt(-14, -10), -10]} onPlant={() => pickPlant(AMAZON_PLANTS[0])} />
        <Emergent pos={[13, groundAt(13, 12), 12]} onPlant={() => pickPlant(AMAZON_PLANTS[0])} />
        <CanopyTree pos={[9, groundAt(9, -14), -14]} h={4.6} onPlant={() => pickPlant(AMAZON_PLANTS[2])} />
        <CanopyTree pos={[-10, groundAt(-10, 9), 9]} h={4.2} onPlant={() => pickPlant(AMAZON_PLANTS[3])} />
        <Waterfall pos={[15, groundAt(15, -6), -6]} />
        <WaterLily pos={[riverXAt(10) + 1.2, -0.35, 10]} onPlant={() => pickPlant(AMAZON_PLANTS[5])} />
        <WaterLily pos={[riverXAt(-12) - 1.4, -0.35, -12]} onPlant={() => pickPlant(AMAZON_PLANTS[5])} />
        <group position={[-7, groundAt(-7, -3), -3]} onClick={(e) => { e.stopPropagation(); pickPlant(AMAZON_PLANTS[4]); }}>
          {[0, 1, 2].map(i => {
            const a = (i / 3) * Math.PI * 2;
            return <mesh key={i} position={[Math.cos(a) * 0.5, 0.7, Math.sin(a) * 0.5]} rotation={[Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]}><coneGeometry args={[0.16, 1.4, 8]} /><meshStandardMaterial color="#e84818" roughness={0.7} /></mesh>;
          })}
          <mesh><sphereGeometry args={[0.7, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
        </group>
        <group position={[5, 5.6, -8]} onClick={(e) => { e.stopPropagation(); pickPlant(AMAZON_PLANTS[6]); }}>
          <mesh><sphereGeometry args={[0.55, 12, 10]} /><meshStandardMaterial color="#4a7a34" roughness={0.9} /></mesh>
          <mesh><sphereGeometry args={[0.8, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
        </group>
        {ALL_AMAZON_ANIMALS.map(sp => {
          const s = AMAZON_SPOTS[sp.id] ?? [0, 0, 0, 0];
          const isDolphin = sp.id === 'dolphin';
          const pos: [number, number, number] = isDolphin ? [riverXAt(-4), 0.05, -4] : [s[0], s[1], s[2]];
          return (
            <group key={sp.id} position={pos} rotation={[0, s[3], 0]} scale={sp.kind === 'snake' ? 1.5 : sp.kind === 'frog' ? 0.8 : 1}>
              <AnimalModel sp={sp} onSelect={pickAnimal} active={animal?.id === sp.id} />
            </group>
          );
        })}
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2.05} minDistance={4} maxDistance={75} target={[0, 1.5, 0]} />
        <FilmPass/>
      </Canvas>
      <div className="absolute top-4 left-4 z-20 pointer-events-none">
        <p className="eyebrow">Amazon Rainforest · South America</p>
        <h2 className="font-display text-3xl mt-1 text-glow">Amazon Explorer</h2>
        <p className="text-xs text-slate-200/90 mt-1 max-w-xs leading-relaxed hidden md:block">The world&apos;s largest rainforest and river. Follow the water from várzea forest to terra firme — click wildlife and plants to explore.</p>
      </div>
      <Picker animals={ALL_AMAZON_ANIMALS} plants={AMAZON_PLANTS} selA={animal} selP={plant} onA={pickAnimal} onP={pickPlant} kind="amazon" />
      <div className="md:hidden absolute top-16 inset-x-3 z-20 flex gap-1.5 overflow-x-auto pb-1">
        {[...ALL_AMAZON_ANIMALS.map(a => a.common), ...AMAZON_PLANTS.map(p => p.common)].map(label => {
          const a = ALL_AMAZON_ANIMALS.find(x => x.common === label);
          const p = AMAZON_PLANTS.find(x => x.common === label);
          return <button key={label} onClick={() => { if (a) pickAnimal(a); else if (p) pickPlant(p); }} className="shrink-0 px-3 py-1.5 rounded-full text-[11px] glass-soft text-slate-100">{label}</button>;
        })}
      </div>
      {animal && <SpeciesPanel sp={animal} onClose={() => setAnimal(null)} />}
      {plant && !animal && <PlantPanel pl={plant} onClose={() => setPlant(null)} />}
    </div>
  );
}
