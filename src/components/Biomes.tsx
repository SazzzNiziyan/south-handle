import React, { useCallback, useEffect, useMemo, useRef, useState, Suspense } from 'react'
import { Canvas, useFrame, useThree, useLoader } from '@react-three/fiber'
import { OrbitControls, Html, Environment } from '@react-three/drei'
import * as THREE from 'three'
import { SAHARA_ANIMALS, SAHARA_PLANTS, ALL_AMAZON_ANIMALS, AMAZON_PLANTS, type Species, type PlantInfo } from '../data/wildlife'
import AnimalModel from './AnimalModels'
import FilmPass from '../film/FilmPass'
import { barkTexture, leafAlphaTexture, rockTexture } from './textures'
import LODModel from './LODModel'
import { sketchfabAsset, sketchfabAssetForPlant, sketchfabAssetForSpecies } from '../data/sketchfabAssets'
import { Sun, Moon, X, Sprout, PawPrint, Home, Eye, EyeOff, Loader2, AlertTriangle, RefreshCw, Leaf, Trees, Navigation, MousePointer2 } from 'lucide-react'
import { DESERT_HEIGHTS, DESERT_GRID_MIN, DESERT_GRID_STEP, DESERT_GRID_SIZE } from '../data/desertHeight'
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import ImmersiveExplorer, { type ExplorationSubject } from './ImmersiveExplorer'
import { useGLTF } from '@react-three/drei'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

/* Simple media query hook */
function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(query);
    if (media.matches !== matches) setMatches(media.matches);
    const listener = (e: MediaQueryListEvent) => setMatches(e.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [matches, query]);
  return matches;
}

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
function Picker({ animals, plants, characters, selA, selP, selC, onA, onP, onC, kind }: { animals: Species[]; plants: PlantInfo[]; characters?: AmazonCharacter[]; selA: Species | null; selP: PlantInfo | null; selC?: AmazonCharacter | null; onA: (s: Species) => void; onP: (p: PlantInfo) => void; onC?: (c: AmazonCharacter) => void; kind: 'sahara' | 'amazon' }) {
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
      {characters && characters.length > 0 && onC && (
        <>
          <p className="eyebrow mt-3 mb-2">Forest Characters</p>
          <div className="flex flex-wrap gap-1.5">
            {characters.map(c => (
              <button key={c.id} onClick={() => onC(c)} className={`px-2.5 py-1 rounded-full text-[11px] border ${selC?.id === c.id ? 'border-emerald-300 bg-emerald-300/20 text-emerald-100' : 'border-white/10 text-slate-200 hover:bg-white/10'}`}>{c.name}</button>
            ))}
          </div>
        </>
      )}
      <p className="text-[10px] text-slate-500 mt-3 leading-relaxed">Tip: click a 3D animal or plant marker in the scene too.</p>
    </div>
  )
}
/* ---- click-to-explore camera (§5): smoothly tween camera + OrbitControls
   target to the selected object; closing the selection tweens back home.
   Subjects always render their one registered GLB (no distance tiers);
   `focus.cam`, when given, is an explicit viewpoint — used where the
   inherited camera direction would land inside foliage/trunks. ---- */
/* Shared Error boundary for Biome Canvases — catches synchronous render & useLoader errors */
class CanvasErrorBoundary extends React.Component<{ children: React.ReactNode; fallback: React.ReactNode; onError?: (error: Error) => void }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  componentDidCatch(error: Error) {
    console.error('[SOLARIS] Biome Canvas failed:', error);
    this.props.onError?.(error);
  }
  render() { return this.state.err ? this.props.fallback : this.props.children; }
}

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

/* ---------------- Loading Screen ---------------- */
interface LoadingScreenProps {
  label: string;
  icon: React.ReactNode;
  progress?: number;
  error?: string | null;
  onRetry?: () => void;
}
function LoadingScreen({ label, icon, progress, error, onRetry }: LoadingScreenProps) {
  return (
    <div className="absolute inset-0 z-30 bg-[#0a1226] flex flex-col items-center justify-center gap-4 pointer-events-auto px-6">
      <div className="relative w-20 h-20 pointer-events-none">
        <Loader2 className="absolute inset-0 text-amber-300 animate-spin" size={48} style={{ animationDuration: '2s' }} />
        {icon}
      </div>
      <p className="eyebrow">{label}</p>
      {progress !== undefined && (
        <div className="w-64 h-2 bg-white/10 rounded-full overflow-hidden pointer-events-none">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            className="h-full bg-gradient-to-r from-amber-300 to-amber-500 rounded-full"
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />
        </div>
      )}
      {error && (
        <div className="glass rounded-2xl p-6 max-w-md text-center border border-red-300/30">
          <AlertTriangle className="mx-auto text-red-300" size={32} />
          <h3 className="font-display text-lg mt-3 text-red-200">Failed to load</h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">{error}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-4 px-4 py-2 rounded-full bg-red-300/20 text-red-200 text-sm font-semibold hover:bg-red-300/30 border border-red-300/30 flex items-center gap-2 mx-auto"
            >
              <RefreshCw size={14} /> Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* Amazon rainforest loading screen — green tree matching Sahara design */
function AmazonLoadingScreen({ label, progress, error, onRetry, isLoading = true }: { label: string; progress?: number; error?: string | null; onRetry?: () => void; isLoading: boolean }) {
  return (
    <div className="absolute inset-0 z-30 bg-[#0a1226] flex flex-col items-center justify-center gap-4 pointer-events-auto px-6">
      <div className="relative w-24 h-24 pointer-events-none">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0"
        >
          <Trees className="text-emerald-400" size={48} />
        </motion.div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-16 h-16 rounded-full border-2 border-emerald-400/30 animate-pulse" />
        </div>
      </div>
      <p className="eyebrow text-emerald-200">{label}</p>
      {progress !== undefined && (
        <div className="w-64 h-2 bg-white/10 rounded-full overflow-hidden pointer-events-none">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full"
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />
        </div>
      )}
      {error && (
        <div className="glass rounded-2xl p-6 max-w-md text-center border border-red-300/30">
          <AlertTriangle className="mx-auto text-red-300" size={32} />
          <h3 className="font-display text-lg mt-3 text-red-200">Failed to load</h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">{error}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-4 px-4 py-2 rounded-full bg-red-300/20 text-red-200 text-sm font-semibold hover:bg-red-300/30 border border-red-300/30 flex items-center gap-2 mx-auto"
            >
              <RefreshCw size={14} /> Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* Sahara leaf loading screen — restored animated leaf design */
function SaharaLoadingScreen({ label, progress, error, onRetry }: { label: string; progress?: number; error?: string | null; onRetry?: () => void }) {
  return (
    <div className="absolute inset-0 z-30 bg-[#0a1226] flex flex-col items-center justify-center gap-4 pointer-events-auto px-6">
      <div className="relative w-24 h-24 pointer-events-none">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0"
        >
          <Leaf className="text-amber-300" size={48} />
        </motion.div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-16 h-16 rounded-full border-2 border-amber-300/30 animate-pulse" />
        </div>
      </div>
      <p className="eyebrow">{label}</p>
      {progress !== undefined && (
        <div className="w-64 h-2 bg-white/10 rounded-full overflow-hidden pointer-events-none">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            className="h-full bg-gradient-to-r from-amber-300 to-amber-500 rounded-full"
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />
        </div>
      )}
      {error && (
        <div className="glass rounded-2xl p-6 max-w-md text-center border border-red-300/30">
          <AlertTriangle className="mx-auto text-red-300" size={32} />
          <h3 className="font-display text-lg mt-3 text-red-200">Failed to load</h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">{error}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-4 px-4 py-2 rounded-full bg-red-300/20 text-red-200 text-sm font-semibold hover:bg-red-300/30 border border-red-300/30 flex items-center gap-2 mx-auto"
            >
              <RefreshCw size={14} /> Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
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
function DesertFoundation({ onLoad, onError, onProgress }: { onLoad?: (assetKey: string) => void; onError?: (error: Error) => void; onProgress?: (progress: number) => void }) {
  const assetKey = 'environment:desert-rocky-terrain';
  const loadNotified = useRef(false);
  const handleLoad = useCallback(() => {
    if (!loadNotified.current) {
      loadNotified.current = true;
      onLoad?.(assetKey);
    }
  }, [onLoad, assetKey]);
  return (
    <group position={[0, DESERT_MIN_H, 0]}>
      <LODModel asset={sketchfabAsset('environment:desert-rocky-terrain')} onLoad={handleLoad} onError={onError} onProgress={onProgress}>{null}</LODModel>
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
function DesertLayers({ onLoad, onError, onProgress }: { onLoad?: (assetKey: string) => void; onError?: (error: Error) => void; onProgress?: (progress: number) => void }) {
  const [loaded, setLoaded] = useState(0);
  const loadNotified = useRef(false);
  const assetKeys = ['environment:desert-landscape', 'environment:desert-mountainous'];
  const handleLoad = useCallback((assetKey: string) => {
    setLoaded(l => {
      const next = l + 1;
      if (next === 2 && onLoad && !loadNotified.current) {
        loadNotified.current = true;
        onLoad(assetKey);
      }
      return next;
    });
  }, [onLoad]);
  return (
    <>
      <group position={[0, -11.6, 0]}>
        <LODModel asset={sketchfabAsset('environment:desert-landscape')} onLoad={handleLoad} onError={onError} onProgress={onProgress}>{null}</LODModel>
      </group>
      <group position={[0, -6.2, -85]}>
        <LODModel asset={sketchfabAsset('environment:desert-mountainous')} onLoad={handleLoad} onError={onError} onProgress={onProgress}>{null}</LODModel>
      </group>
    </>
  );
}
/* Landmark chunks sunk into the foundation pads: mudbrick fort (NW),
   spaceship-cemetery wreck patch (E; its internal sand plane sits
   1.465 authored units above its bbox bottom, i.e. ~6.7 scene units at
   width-fit 17 — lowered so that plane meets the pad), and the Desert
   SJ 04 skull-dune disc on the NW horizon (centre clear of all spots). */
function DesertLandmarks({ groundY, onLoad, onError, onProgress }: { groundY: (x: number, z: number) => number; onLoad?: (assetKey: string) => void; onError?: (error: Error) => void; onProgress?: (progress: number) => void }) {
  const [loaded, setLoaded] = useState(0);
  const loadNotified = useRef(false);
  const handleLoad = useCallback((assetKey: string) => {
    setLoaded(l => {
      const next = l + 1;
      if (next === 3 && onLoad && !loadNotified.current) {
        loadNotified.current = true;
        onLoad(assetKey);
      }
      return next;
    });
  }, [onLoad]);
  return (
    <>
      <group position={[-19, groundY(-19, -13) - 0.3, -13]} rotation={[0, 0.5, 0]}>
        <LODModel asset={sketchfabAsset('environment:desert-fort')} onLoad={handleLoad} onError={onError} onProgress={onProgress}>{null}</LODModel>
      </group>
      <group position={[20, groundY(20, -4) - 6.45, -4]} rotation={[0, -0.4, 0]}>
        <LODModel asset={sketchfabAsset('environment:desert-cemetery')} onLoad={handleLoad} onError={onError} onProgress={onProgress}>{null}</LODModel>
      </group>
      <group position={[-52, groundY(-52, -34) - 7.5, -34]} rotation={[0, 0.8, 0]}>
        <LODModel asset={sketchfabAsset('environment:desert-sj04')} onLoad={handleLoad} onError={onError} onProgress={onProgress}>{null}</LODModel>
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
function Acacia({ pos, s = 1, onClick }: { pos: [number, number, number]; s?: number; onClick?: () => void }) {
  const acaciaAsset = sketchfabAssetForPlant('umbrella-acacia');
  return (
    <group position={pos} scale={s} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}>
      <LODModel asset={acaciaAsset}>
        <mesh><sphereGeometry args={[1, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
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
  camel: [-6, 1.8, 4], fennec: [6, 1.2, -4], addax: [-8, 0, -6], gazelle: [2, 1.6, 10], monitor: [13.5, 0.6, 13.5], scorpion: [-2, 0.9, -6], wolf: [8, 1.2, -10],
};

/* Sahara animal wrapper: uses GLB via LODModel when available, falls back to procedural AnimalModel. */
function SaharaAnimal({ sp, onSelect, active, groundY, pickAnimal, focusOn }: {
  sp: Species;
  onSelect: (s: Species) => void;
  active: boolean;
  groundY: (x: number, z: number) => number;
  pickAnimal: (s: Species) => void;
  focusOn: (pos: [number, number, number], dist: number, cam?: [number, number, number]) => void;
}) {
  const asset = sketchfabAssetForSpecies(sp.id);
  const p = SAHARA_SPOTS[sp.id] ?? [0, 1, 0];
  const gy = groundY(p[0], p[2]);
  const lift = sp.kind === 'camel' ? 1.15 : sp.kind === 'antelope' || sp.kind === 'gazelle' ? 0.85 : sp.kind === 'wolf' ? 0.85 : 0.55;
  const distById: Record<string, number> = { fennec: 1.6, scorpion: 1.6, monitor: 4, wolf: 3 };
  const liftById: Record<string, number> = { fennec: 0.63, scorpion: 0.57, monitor: 0.65, wolf: 0.85 };
  const dist = distById[sp.id] ?? (sp.kind === 'camel' ? 7 : 5);
  const ty = liftById[sp.id] ?? lift + 0.6;
  const cam: [number, number, number] | undefined = sp.id === 'monitor' ? [p[0] - 3.4, gy + 1.7, p[2] + 3.6] : undefined;

  // Lift offsets for GLB-based animals (models normalized to sit on ground)
  const glbLiftById: Record<string, number> = {
    addax: 0.55,
    gazelle: 0,
  };
  const glbLift = glbLiftById[sp.id] ?? (sp.kind === 'camel' ? 1.15 : sp.kind === 'antelope' || sp.kind === 'gazelle' ? 0.85 : 0.55);

  const handleSelect = () => {
    pickAnimal(sp);
  };

  if (asset) {
    // Use GLB-based animal via LODModel
    return (
      <group
        key={sp.id}
        position={[p[0], gy + glbLift, p[2]]}
        rotation={[0, sp.id.length * 0.9, 0]}
        scale={sp.kind === 'camel' ? 1.25 : sp.kind === 'scorpion' ? 0.8 : 1}
        onClick={handleSelect}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'default'; }}
      >
        <LODModel asset={asset}>
          <AnimalModel sp={sp} onSelect={handleSelect} active={active} />
        </LODModel>
        <mesh><sphereGeometry args={[1, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      </group>
    );
  }

  // All Sahara animals now have GLB assets
  return null;
}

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
  const [character, setCharacter] = useState<AmazonCharacter | null>(null);
  const SAH_HOME_POS = useMemo(() => new THREE.Vector3(16, 12, 20), []);
  const SAH_HOME_TGT = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const goHome = useCallback(() => {
    setAnimal(null); setPlant(null); setCharacter(null);
    focusEpoch.current++;
    setFocus({ pos: [SAH_HOME_TGT.x, SAH_HOME_TGT.y, SAH_HOME_TGT.z], dist: SAH_HOME_POS.distanceTo(SAH_HOME_TGT), epoch: focusEpoch.current, cam: [SAH_HOME_POS.x, SAH_HOME_POS.y, SAH_HOME_POS.z] });
  }, [SAH_HOME_POS, SAH_HOME_TGT]);
  const focusOn = useCallback((pos: [number, number, number], dist: number, cam?: [number, number, number]) => {
    focusEpoch.current++;
    setFocus({ pos, dist, epoch: focusEpoch.current, cam });
  }, []);
  const groundY = useCallback((x: number, z: number) => desertGroundAt(x, z), []);
  const pickAnimal = useCallback((s: Species) => {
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
  }, [groundY, focusOn]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadKey, setLoadKey] = useState(0);
  const [criticalLoaded, setCriticalLoaded] = useState(0);

  const handleLoadProgress = useCallback((progress: number) => {
    setLoadProgress(progress);
  }, []);

  const handleCriticalLoad = useCallback(() => {
    setCriticalLoaded(c => {
      // Idempotent guard: stop incrementing once all critical groups have loaded
      if (c >= 3) return c;
      const next = c + 1;
      if (next >= 3) {
        setIsLoaded(true);
        setLoadError(null);
      }
      return next;
    });
  }, []);

  const handleLoadError = useCallback((error: Error) => {
    setLoadError(error.message || 'Failed to load Sahara environment');
    setIsLoaded(false);
  }, []);

  const retryLoad = useCallback(() => {
    setLoadError(null);
    setLoadProgress(0);
    setIsLoaded(false);
    setCriticalLoaded(0);
    setLoadKey(k => k + 1);
  }, []);

  const SAH_PLANT_FOCUS: Record<string, [number, number, number, number]> = {
    datepalm: [12.5, 1.8, 4, 9], acacia: [-4, 1.8, 12, 10], tamarisk: [7.5, 1.2, 5, 7],
  };
  const pickPlant = useCallback((p: PlantInfo, at?: [number, number, number], dist = 8) => {
    setPlant(p); setAnimal(null);
    if (at) focusOn(at, dist);
    else { const f = SAH_PLANT_FOCUS[p.id]; if (f) focusOn([f[0], groundY(f[0], f[2]) + f[1], f[2]], f[3]); }
  }, [groundY, focusOn]);

  return (
    <div className="relative h-[calc(100vh-65px)] min-h-[540px] overflow-hidden" style={{ background: night ? '#0a1226' : '#f2c884' }}>
      <CanvasErrorBoundary
        fallback={
          <div className="absolute inset-0 z-30 bg-[#0a1226] flex flex-col items-center justify-center gap-4 pointer-events-auto px-6">
            <AlertTriangle className="text-red-300" size={48} />
            <h3 className="font-display text-xl text-red-200">Failed to load Sahara</h3>
            <p className="text-sm text-slate-300 max-w-md text-center leading-relaxed">
              {loadError || 'An unexpected error occurred while loading the Sahara environment.'}
            </p>
            <button
              onClick={retryLoad}
              className="mt-4 px-4 py-2 rounded-full bg-red-300/20 text-red-200 text-sm font-semibold hover:bg-red-300/30 border border-red-300/30 flex items-center gap-2 mx-auto"
            >
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        }
        onError={handleLoadError}
      >
      <Canvas
        frameloop={explore ? 'never' : 'always'}
        camera={{ position: [16, 12, 20], fov: 50, near: 0.1, far: 400 }}
        dpr={[1, 1.75]}
        shadows="soft"
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: night ? 1.0 : 1.1 }}
      >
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
        <DesertLayers onLoad={handleCriticalLoad} onError={handleLoadError} onProgress={handleLoadProgress} />
        <DesertFoundation onLoad={handleCriticalLoad} onError={handleLoadError} onProgress={handleLoadProgress} />
        <DesertLandmarks groundY={groundY} onLoad={handleCriticalLoad} onError={handleLoadError} onProgress={handleLoadProgress} />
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
        <Acacia pos={[-4, groundY(-4, 12), 12]} s={1.2} onClick={() => pickPlant(SAHARA_PLANTS[1], [-4, groundY(-4, 12) + 1.8, 12], 10)} />
        <Acacia pos={[-12, groundY(-12, 2), 2]} s={0.9} onClick={() => pickPlant(SAHARA_PLANTS[1], [-12, groundY(-12, 2) + 1.8, 2], 10)} />
        <Tamarisk pos={[7.5, 0.25, 5]} assetKey="tamarisk" onClick={() => pickPlant(SAHARA_PLANTS[2], [7.5, 1.4, 5], 7)} />
        <Tamarisk pos={[12.8, 0.25, 8.6]} assetKey="tamarisk" onClick={() => pickPlant(SAHARA_PLANTS[2], [12.8, 1.4, 8.6], 7)} />
        <Settlement pos={[16, 0.15, 10]} />
        {/* a few larger hamada outcrops (instanced scatter covers the rest) */}
        <HamadaOutcrops groundY={groundY} />
        {/* animals - use GLB-based LODModel where available */}
        {SAHARA_ANIMALS.map(sp => (
          <SaharaAnimal
            key={sp.id}
            sp={sp}
            onSelect={pickAnimal}
            active={animal?.id === sp.id}
            groundY={groundY}
            pickAnimal={pickAnimal}
            focusOn={focusOn}
          />
        ))}
        {/* desert grasses subject disabled (quality audit): no GLB exists;
            terrain tuft dressing elsewhere is untouched. See
            docs/model-quality-audit.md. */}
        {animal && <group position={[SAHARA_SPOTS[animal.id][0], groundY(SAHARA_SPOTS[animal.id][0], SAHARA_SPOTS[animal.id][2]) + 2.4, SAHARA_SPOTS[animal.id][2]]}>{markerHtml(animal.common)}</group>}
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2.05} minDistance={1.2} maxDistance={70} target={[0, 1, 0]} />
        <FocusRig focus={focus} homePos={SAH_HOME_POS} homeTarget={SAH_HOME_TGT} />
        <FilmPass/>
      </Canvas>
      </CanvasErrorBoundary>
      {!isLoaded && (
        <SaharaLoadingScreen
          label="Loading Sahara Desert"
          progress={loadProgress}
          error={loadError}
          onRetry={retryLoad}
        />
      )}
      <div className="absolute top-4 left-4 z-20 pointer-events-none">
        <p className="eyebrow">Sahara Desert · North Africa</p>
        <h2 className="font-display text-3xl mt-1 text-glow">Sahara Explorer</h2>
        <p className="text-xs text-slate-200/90 mt-1 max-w-xs leading-relaxed hidden md:block">9.2 million km² of dunes, hamada rock and oases. Click an animal or plant — or use the index — to learn how life survives here.</p>
      </div>
      <button onClick={() => setNight(n => !n)} className="absolute top-4 right-4 z-30 glass-soft rounded-full px-4 py-2 text-xs flex items-center gap-2 text-amber-100 hover:border-amber-300/50">
        {night ? <Sun size={14} /> : <Moon size={14} />} {night ? 'Desert day' : 'Desert night'}
      </button>
      {showOptions && <Picker animals={SAHARA_ANIMALS.filter(a => sketchfabAssetForSpecies(a.id))} plants={SAHARA_PLANTS.filter(p => sketchfabAssetForPlant(p.id === 'acacia' ? 'umbrella-acacia' : p.id))} selA={animal} selP={plant} onA={pickAnimal} onP={pickPlant} kind="sahara" />}
      {showOptions && <div className="md:hidden absolute top-16 inset-x-3 z-20 flex gap-1.5 overflow-x-auto pb-1">
        {[...SAHARA_ANIMALS.filter(a => sketchfabAssetForSpecies(a.id)).map(a => a.common), ...SAHARA_PLANTS.filter(p => sketchfabAssetForPlant(p.id === 'acacia' ? 'umbrella-acacia' : p.id)).map(p => p.common)].map(label => {
          const a = SAHARA_ANIMALS.find(x => x.common === label);
          const p = SAHARA_PLANTS.find(x => x.common === label);
          return <button key={label} onClick={() => { if (a) pickAnimal(a); else if (p) pickPlant(p); }} className="shrink-0 px-3 py-1.5 rounded-full text-[11px] glass-soft text-slate-100">{label}</button>;
        })}
      </div>}
      <ViewControls onReset={goHome} optionsOpen={showOptions} onToggleOptions={() => setShowOptions(v => !v)} />
      {animal && <SpeciesPanel sp={animal} onClose={goHome} onExplore={(s) => openExplore(speciesSubject(s, <AnimalModel sp={s} />, 'sahara'))} />}
      {plant && !animal && <PlantPanel pl={plant} onClose={goHome} onExplore={(p) => openExplore(plantSubject(p, p.id === 'datepalm' ? <Palm pos={[0, 0, 0]} s={1.15} assetKey="datepalm" /> : p.id === 'acacia' ? <Acacia pos={[0, 0, 0]} s={1.2} /> : p.id === 'tamarisk' ? <Tamarisk pos={[0, 0, 0]} assetKey="tamarisk" /> : <GrassMarker />, 'sahara'))} />}
      <AnimatePresence>
        {explore && <ImmersiveExplorer key={explore.id} subject={explore} onClose={closeExplore} />}
      </AnimatePresence>
    </div>
  );
}
/* ---------------- AMAZON ---------------- */
/* Animal positions for camera focus (x, y, z, rotationY). Y is ground-relative;
   Positions derived from Blender inventory (amazon_scene_inventory.json) with
   Blender Z-up → Three.js Y-up conversion: (x, y, z)_blender → (x, z, -y)_threejs.
   The GLB contains the full positioned environment including animals. */
const AMAZON_SPOTS: Record<string, [number, number, number, number]> = {
  // Jaguar (RootNode.55): Blender (19.16, -37.03, 9.76) → Three.js (19.16, 9.76, 37.03)
  jaguar: [19.16, 9.76, 37.03, 0.3],
  // Capybara (CAPYBAKEPart0): Blender (107.53, -5.50, 4.72) → Three.js (107.53, 4.72, 5.50)
  capybara: [107.53, 4.72, 5.50, 1.2],
  // Giant Anteater (GLTF_created_0): Blender (34.50, 50.26, 3.11) → Three.js (34.50, 3.11, -50.26)
  anteater: [34.50, 3.11, -50.26, 2.0],
  // South American Tapir (danta_fin_danta_fin_0): Blender (-140.96, 84.78, 4.78) → Three.js (-140.96, 4.78, -84.78)
  tapir: [-140.96, 4.78, -84.78, 2.4],
  // Toco Toucan (TOUCBAKEPart0): Blender (-97.28, -73.35, 28.70) → Three.js (-97.28, 28.70, 73.35)
  toucan: [-97.28, 28.70, 73.35, 2.8],
  // Scarlet Macaw (Object_4.003): Blender (53.77, 100.56, 29.01) → Three.js (53.77, 29.01, -100.56)
  macaw: [53.77, 29.01, -100.56, 1.1],
  // Green Anaconda (Object_4.004): Blender (-150.66, 243.40, 28.32) → Three.js (-150.66, 28.32, -243.40)
  anaconda: [-150.66, 28.32, -243.40, 2.9],
  // Poison Dart Frog (Object_2.002): Blender (91.74, 62.05, 1.25) → Three.js (91.74, 1.25, -62.05)
  frog: [91.74, 1.25, -62.05, 0.9],
  // Spectacled Caiman (CaimanPart0): Blender (194.75, 91.56, 0.93) → Three.js (194.75, 0.93, -91.56)
  caiman: [194.75, 0.93, -91.56, 2.2],
  // Forest Warrior (NEW_07_ForestWarrior_CC-BY): Blender (91.08, -113.54, 10.36) → Three.js (91.08, 10.36, 113.54)
  'forest-warrior': [91.08, 10.36, 113.54, 0.4],
  // Mononoke Forest Spirit (NEW_12_MononokeForestSpirit_FreeStandard): Blender (102.19, -86.10, 7.23) → Three.js (102.19, 7.23, 86.10)
  'mononoke-forest-spirit': [102.19, 7.23, 86.10, 0.6],
};

interface AmazonCharacter {
  id: 'forest-warrior' | 'mononoke-forest-spirit';
  name: string;
  subtitle: string;
  description: string;
  license: string;
  licenseUrl: string;
  attribution: string;
  glbPath: string;
  dist: number;
  cam: [number, number, number];
}

const AMAZON_CHARACTERS: AmazonCharacter[] = [
  {
    id: 'forest-warrior',
    name: 'Forest Warrior',
    subtitle: 'Amazon Guardian · CC-BY 4.0',
    description: 'Detailed forest warrior character model featuring braided hair, feathered ornaments, leather armor, and woven fabric wraps.',
    license: 'CC Attribution (CC-BY 4.0)',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    attribution: 'Sketchfab UID 19756bb009f14289921cacddf500fb47 (NEW_07_ForestWarrior_CC-BY)',
    glbPath: '/models/sketchfab/characters/forest-warrior.glb',
    dist: 18,
    // Front-three-quarter view from -Z (face points -Z in Three.js)
    cam: [91.08 - 7.5, 11.5, 113.54 - 16.5],
  },
  {
    id: 'mononoke-forest-spirit',
    name: 'Mononoke Forest Spirit',
    subtitle: 'Mythic Woodland Deity · Free Standard',
    description: 'Cervine forest spirit with branching antlers, layered fur, and expressive facial detailing, inspired by woodland folklore.',
    license: 'Sketchfab Free Standard',
    licenseUrl: 'https://sketchfab.com/licenses',
    attribution: 'Sketchfab UID ffdb05ab46654d148d566a4870099b11 (NEW_12_MononokeForestSpirit_FreeStandard)',
    glbPath: '/models/sketchfab/characters/mononoke-forest-spirit.glb',
    dist: 16,
    // Front-three-quarter view from +Z (face points +Z in Three.js)
    cam: [102.19 + 8.5, 8.8, 86.10 + 13.0],
  },
];

function AmazonCharacterModel({ glbPath }: { glbPath: string }) {
  const gltf = useLoader(GLTFLoader, glbPath, (loader: GLTFLoader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  });
  const scene = useMemo(() => {
    const g = Array.isArray(gltf) ? gltf[0] : gltf;
    const s = g.scene.clone(true);
    s.traverse((o: THREE.Object3D) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return s;
  }, [gltf]);
  return <primitive object={scene} />;
}

function characterSubject(ch: AmazonCharacter, model: React.ReactNode): ExplorationSubject {
  return {
    id: ch.id,
    asset: sketchfabAsset(`character:${ch.id}`),
    fallback: model,
    accent: 'emerald',
    environmentPreset: 'forest',
    info: {
      name: ch.name,
      latin: ch.subtitle,
      category: 'Amazon Character',
      location: 'Amazon Rainforest · South America',
      characteristics: [ch.license, ch.attribution],
      sections: [
        { title: 'Overview', body: ch.description },
        { title: 'Asset & License', body: `${ch.license} — ${ch.attribution}` },
      ],
    },
  };
}

function CharacterPanel({ ch, onClose, onExplore }: { ch: AmazonCharacter; onClose: () => void; onExplore: (ch: AmazonCharacter) => void }) {
  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-1.5"><PawPrint size={12} /> Forest Characters</p>
          <h3 className="font-display text-2xl mt-1">{ch.name}</h3>
          <p className="text-sm text-slate-400 italic">{ch.subtitle}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            Detailed model: {ch.attribution} ({ch.license}) —{' '}
            <a href={ch.licenseUrl} target="_blank" rel="noreferrer" className="underline hover:text-amber-200">license</a>.
          </p>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-white p-1" aria-label="Close"><X size={18} /></button>
      </div>
      <button onClick={() => onExplore(ch)} className="mt-3 w-full rounded-full bg-amber-300 text-black text-sm font-medium py-2 hover:bg-amber-200">Open immersive 3D exploration</button>
      <dl className="grid gap-2.5 mt-4 text-sm">
        {[
          ['Overview', ch.description],
          ['License', ch.license],
          ['Attribution', ch.attribution],
        ].map(([k, v]) => (
          <div key={k} className="bg-white/[0.04] rounded-lg p-3">
            <dt className="text-[10px] uppercase tracking-widest text-slate-400">{k}</dt>
            <dd className="mt-1 leading-relaxed text-slate-200">{v}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

/* Amazon loader with progress tracking */
function AmazonLoader({ onProgress, onLoad, onError, loadKey }: { onProgress?: (progress: number) => void; onLoad?: () => void; onError?: (error: Error) => void; loadKey: number }) {
  const asset = sketchfabAssetForPlant('forest-model');
  const glbPath = asset?.glbPath ?? '';
  const gltf = useLoader(
    GLTFLoader,
    glbPath,
    (loader: GLTFLoader) => {
      loader.setMeshoptDecoder(MeshoptDecoder);
    },
    (event: ProgressEvent<EventTarget>) => {
      const total = event.total > 0 ? event.total : (asset?.sizeBytes ?? 0);
      if (onProgress && total > 0 && event.loaded > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / total) * 100)));
      }
    }
  );
  const loadNotified = useRef(false);
  const scene = useMemo(() => {
    const g = Array.isArray(gltf) ? gltf[0] : gltf;
    const s = g.scene.clone(true);
    s.traverse((o: THREE.Object3D) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return s;
  }, [gltf]);

  useEffect(() => {
    if (gltf && onLoad && !loadNotified.current) {
      loadNotified.current = true;
      onLoad();
    }
  }, [gltf, onLoad]);

  useEffect(() => {
    // Error handling is done via ErrorBoundary in parent
  }, [onError]);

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

/* Orbit Mode keyboard controls (WASD + Q/E) for camera navigation */
function OrbitKeyboardControls() {
  const { camera } = useThree();
  const moveSpeed = useRef(8);
  const keys = useRef({ w: false, a: false, s: false, d: false, q: false, e: false });
  const [speedLevel, setSpeedLevel] = useState(2); // 1=slow, 2=normal, 4=fast

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input field
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || (e.target as HTMLElement).isContentEditable) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key in keys.current) {
        e.preventDefault();
        keys.current[key as keyof typeof keys.current] = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key in keys.current) {
        keys.current[key as keyof typeof keys.current] = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Apply movement in useFrame
  useFrame((_, dt) => {
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0));
    right.normalize();

    // Use delta time for frame-rate independent movement
    const speedMultiplier = speedLevel === 1 ? 0.5 : speedLevel === 2 ? 1 : 2; // 1x, 2x, 4x
    const delta = moveSpeed.current * speedMultiplier * dt;

    if (keys.current.w) camera.position.addScaledVector(forward, delta);
    if (keys.current.s) camera.position.addScaledVector(forward, -delta);
    if (keys.current.a) camera.position.addScaledVector(right, -delta);
    if (keys.current.d) camera.position.addScaledVector(right, delta);
    if (keys.current.q) camera.position.y -= delta;
    if (keys.current.e) camera.position.y += delta;
  });

  // Speed toggle UI
  return (
    <Html transform style={{ position: 'fixed', bottom: '1rem', right: '1rem', zIndex: 30 }}>
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-300">Speed:</span>
        <select
          value={speedLevel}
          onChange={(e) => setSpeedLevel(Number(e.target.value))}
          className="glass-soft rounded-full px-3 py-1.5 text-xs text-slate-100 bg-black/40 border border-white/10 focus:outline-none focus:border-amber-300/50"
          aria-label="Movement speed"
        >
          <option value={1}>1x (Slow)</option>
          <option value={2}>2x (Normal)</option>
          <option value={4}>4x (Fast)</option>
        </select>
      </div>
    </Html>
  );
}

/* First-person exploration controls for Amazon */
function FirstPersonControls({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  const { camera, gl, scene, pointer } = useThree();
  const [isLocked, setIsLocked] = useState(false);
  const velocity = useRef(new THREE.Vector3());
  const direction = useRef(new THREE.Vector3());
  const moveState = useRef({ forward: false, backward: false, left: false, right: false, jump: false, sprint: false });
  const yawObject = useRef(new THREE.Object3D());
  const pitchObject = useRef(new THREE.Object3D());
  const canJump = useRef(false);
  const prevTime = useRef(performance.now());

  // Initialize camera hierarchy for first-person
  useEffect(() => {
    if (!enabled) return;
    
    yawObject.current.rotation.y = camera.rotation.y;
    pitchObject.current.rotation.x = camera.rotation.x;
    
    yawObject.current.add(pitchObject.current);
    pitchObject.current.add(camera);
    scene.add(yawObject.current);
    
    // Position at home position
    yawObject.current.position.set(18, 13, 22);
    
    return () => {
      pitchObject.current.remove(camera);
      yawObject.current.remove(pitchObject.current);
      scene.remove(yawObject.current);
    };
  }, [enabled, camera, scene]);

  // Pointer lock handling
  useEffect(() => {
    if (!enabled) return;
    
    const canvas = gl.domElement;
    
    const onClick = async () => {
      if (!isLocked) {
        try {
          await canvas.requestPointerLock();
        } catch (e) {
          console.warn('Pointer lock failed:', e);
        }
      }
    };
    
    const onPointerLockChange = () => {
      setIsLocked(document.pointerLockElement === canvas);
    };
    
    canvas.addEventListener('click', onClick);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    
    return () => {
      canvas.removeEventListener('click', onClick);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      if (isLocked) document.exitPointerLock();
    };
  }, [enabled, gl, isLocked]);

  // Keyboard input
  useEffect(() => {
    if (!enabled) return;
    
    const onKeyDown = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW': moveState.current.forward = true; break;
        case 'KeyS': moveState.current.backward = true; break;
        case 'KeyA': moveState.current.left = true; break;
        case 'KeyD': moveState.current.right = true; break;
        case 'ShiftLeft': case 'ShiftRight': moveState.current.sprint = true; break;
        case 'Space': if (canJump.current) moveState.current.jump = true; break;
        case 'KeyE': onToggle(); break; // Toggle back to orbit
      }
    };
    
    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW': moveState.current.forward = false; break;
        case 'KeyS': moveState.current.backward = false; break;
        case 'KeyA': moveState.current.left = false; break;
        case 'KeyD': moveState.current.right = false; break;
        case 'ShiftLeft': case 'ShiftRight': moveState.current.sprint = false; break;
      }
    };
    
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [enabled, onToggle]);

  // Pointer movement (mouse look)
  useEffect(() => {
    if (!enabled) return;
    
    const onPointerMove = (e: MouseEvent) => {
      if (!isLocked) return;
      
      const sensitivity = 0.002;
      yawObject.current.rotation.y -= e.movementX * sensitivity;
      pitchObject.current.rotation.x -= e.movementY * sensitivity;
      pitchObject.current.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, pitchObject.current.rotation.x));
    };
    
    document.addEventListener('mousemove', onPointerMove);
    return () => document.removeEventListener('mousemove', onPointerMove);
  }, [enabled, isLocked]);

  // Game loop - movement and physics
  useFrame((_, dt) => {
    if (!enabled) return;
    
    const speed = moveState.current.sprint ? 15 : 7;
    const jumpForce = 12;
    const gravity = 30;
    
    // Reset velocity
    velocity.current.x -= velocity.current.x * 10 * dt;
    velocity.current.z -= velocity.current.z * 10 * dt;
    velocity.current.y -= gravity * dt;
    
    // Calculate movement direction
    direction.current.z = Number(moveState.current.forward) - Number(moveState.current.backward);
    direction.current.x = Number(moveState.current.right) - Number(moveState.current.left);
    direction.current.normalize();
    
    // Apply movement in camera space
    if (moveState.current.forward || moveState.current.backward || moveState.current.left || moveState.current.right) {
      const moveX = direction.current.x * speed * dt;
      const moveZ = direction.current.z * speed * dt;
      
      // Rotate movement by yaw
      const sin = Math.sin(yawObject.current.rotation.y);
      const cos = Math.cos(yawObject.current.rotation.y);
      velocity.current.x += moveX * cos - moveZ * sin;
      velocity.current.z += moveX * sin + moveZ * cos;
    }
    
    // Jump
    if (moveState.current.jump && canJump.current) {
      velocity.current.y = jumpForce;
      canJump.current = false;
      moveState.current.jump = false;
    }
    
    // Apply velocity
    yawObject.current.position.x += velocity.current.x * dt;
    yawObject.current.position.y += velocity.current.y * dt;
    yawObject.current.position.z += velocity.current.z * dt;
    
    // Simple ground collision (raycast down)
    const raycaster = new THREE.Raycaster(
      new THREE.Vector3(yawObject.current.position.x, yawObject.current.position.y + 1, yawObject.current.position.z),
      new THREE.Vector3(0, -1, 0),
      0,
      2
    );
    
    // We'd need the terrain mesh for proper collision - simplified for now
    if (yawObject.current.position.y < 2) {
      yawObject.current.position.y = 2;
      velocity.current.y = 0;
      canJump.current = true;
    }
    
    // Keep within bounds
    const bounds = 80;
    yawObject.current.position.x = Math.max(-bounds, Math.min(bounds, yawObject.current.position.x));
    yawObject.current.position.z = Math.max(-bounds, Math.min(bounds, yawObject.current.position.z));
  });
  
  // Toggle hint
  useEffect(() => {
    if (enabled && isLocked) {
      console.log('Exploration mode active. Press E to exit, WASD to move, Space to jump, Shift to sprint.');
    }
  }, [enabled, isLocked]);

  return null;
}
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
  const [character, setCharacter] = useState<AmazonCharacter | null>(null);
  const [exploreMode, setExploreMode] = useState(false);
  const AMZ_HOME_POS = useMemo(() => new THREE.Vector3(108.7, 14.5, 70.6), []);
  const AMZ_HOME_TGT = useMemo(() => new THREE.Vector3(97.5, 9.0, 98.0), []);
  const goHome = useCallback(() => {
    setAnimal(null); setPlant(null); setCharacter(null);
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
    return THREE.MathUtils.clamp(d, 0.16, 40);
  };
  const AMZ_THREE_QUARTER_DIR = useMemo(() => new THREE.Vector3(-0.45, 0.14, -0.88).normalize(), []);
  const amazonThreeQuarterCam = (target: [number, number, number], dist: number): [number, number, number] => [
    target[0] + AMZ_THREE_QUARTER_DIR.x * dist,
    target[1] + AMZ_THREE_QUARTER_DIR.y * dist,
    target[2] + AMZ_THREE_QUARTER_DIR.z * dist,
  ];
  const pickAnimal = (s: Species) => {
    setAnimal(s); setPlant(null); setCharacter(null);
    const spot = AMAZON_SPOTS[s.id] ?? [0, 0, 0, 0];
    const size = animalSizes.current.get(s.id);
    const cy = size ? size.y / 2 : 0.6;
    const fallbackDist = s.kind === 'snake' ? 3.4 : s.kind === 'jaguar' || s.kind === 'capybara' ? 6.5 : s.kind === 'anteater' || s.kind === 'tapir' ? 7 : 5;
    const dist = fitDistance(s.id, fallbackDist);
    const target: [number, number, number] = [spot[0], spot[1] + cy, spot[2]];
    focusOn(target, dist, amazonThreeQuarterCam(target, dist));
  };
  const pickCharacter = (ch: AmazonCharacter) => {
    setCharacter(ch); setAnimal(null); setPlant(null);
    const spot = AMAZON_SPOTS[ch.id] ?? [0, 0, 0, 0];
    const dist = fitDistance(ch.id, ch.dist);
    const target: [number, number, number] = [spot[0], spot[1], spot[2]];
    focusOn(target, dist, amazonThreeQuarterCam(target, dist));
  };
  const AMZ_PLANT_FOCUS: Record<string, { x: number; z: number; yOff: number; dist: number }> = {
    // Kapok (Ceiba pentandra): Blender (-6.12, -110.48, 29.69) → Three.js (-6.12, 29.69, 110.48)
    kapok: { x: -6.12, z: 110.48, yOff: 29.69, dist: 50 },
    // Mahogany (Swietenia macrophylla): Blender (-26.52, 23.51, 20.24) → Three.js (-26.52, 20.24, -23.51)
    mahogany: { x: -26.52, z: -23.51, yOff: 20.24, dist: 35 },
  };
  const pickPlant = (p: PlantInfo, at?: [number, number, number], dist = 8) => {
    setPlant(p); setAnimal(null); setCharacter(null);
    if (at) {
      focusOn(at, dist, amazonThreeQuarterCam(at, dist));
    } else {
      const f = AMZ_PLANT_FOCUS[p.id];
      if (f) {
        const target: [number, number, number] = [f.x, f.yOff, f.z];
        focusOn(target, f.dist, amazonThreeQuarterCam(target, f.dist));
      }
    }
  };
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadKey, setLoadKey] = useState(0);

  const handleLoadProgress = useCallback((progress: number) => {
    setLoadProgress(progress);
  }, []);

  const handleLoadComplete = useCallback(() => {
    setIsLoaded(true);
    setLoadError(null);
  }, []);

  const handleLoadError = useCallback((error: Error) => {
    setLoadError(error.message || 'Failed to load Amazon environment');
    setIsLoaded(false);
  }, []);

  const retryLoad = useCallback(() => {
    setLoadError(null);
    setLoadProgress(0);
    setIsLoaded(false);
    setLoadKey(k => k + 1);
  }, []);

  return (
    <div className="relative h-[calc(100vh-65px)] min-h-[540px] overflow-hidden bg-[#12291a]">
      <CanvasErrorBoundary
      fallback={
        <div className="absolute inset-0 z-30 bg-[#0a1226] flex flex-col items-center justify-center gap-4 pointer-events-auto px-6">
          <AlertTriangle className="text-red-300" size={48} />
          <h3 className="font-display text-xl text-red-200">Failed to load Amazon</h3>
          <p className="text-sm text-slate-300 max-w-md text-center leading-relaxed">
            {loadError || 'An unexpected error occurred while loading the Amazon environment.'}
          </p>
          <button
            onClick={retryLoad}
            className="mt-4 px-4 py-2 rounded-full bg-red-300/20 text-red-200 text-sm font-semibold hover:bg-red-300/30 border border-red-300/30 flex items-center gap-2 mx-auto"
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      }
      >
        <Canvas
          camera={{ position: [108.7, 14.5, 70.6], fov: 50, near: 0.1, far: 400 }}
          dpr={[1, 1.75]}
          shadows="soft"
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}
        >
          <color attach="background" args={['#1d3d26']} />
          {/* fog removed from Amazon per user direction (2026-12-15) */}
          <ambientLight intensity={0.42} color="#cfe8c8" />
          <hemisphereLight args={['#cfe8b8', '#2e4420', 0.55]} />
          <directionalLight position={[16, 26, 10]} intensity={1.7} color="#eef5c8" castShadow
            shadow-mapSize={[2048, 2048]} shadow-camera-left={-36} shadow-camera-right={36}
            shadow-camera-top={36} shadow-camera-bottom={-36} shadow-camera-near={1} shadow-camera-far={110}
            shadow-bias={-0.0004} shadow-normalBias={0.05} />
          <React.Suspense fallback={null}>
            <Environment key={loadKey} files="/hdri/dry-orchard.hdr" resolution={256} background={false} environmentIntensity={1.05} />
          </React.Suspense>
          <React.Suspense fallback={null}>
            <AmazonLoader
              key={loadKey}
              onProgress={handleLoadProgress}
              onLoad={handleLoadComplete}
              onError={handleLoadError}
              loadKey={loadKey}
            />
          </React.Suspense>
          <React.Suspense fallback={null}>
            {AMAZON_CHARACTERS.map(ch => (
              <AmazonCharacterModel key={ch.id} glbPath={ch.glbPath} />
            ))}
          </React.Suspense>
        {/* Amazon animal hit boxes for interaction (animals embedded in GLB) */}
        {ALL_AMAZON_ANIMALS.map(sp => {
          const spot = AMAZON_SPOTS[sp.id] ?? [0, 0, 0, 0];
          const posY = spot[1];
          return (
            <group key={sp.id} position={[spot[0], posY, spot[2]]} rotation={[0, spot[3], 0]}>
              <mesh onClick={() => pickAnimal(sp)} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = 'default'; }}>
                <sphereGeometry args={[1.2, 8, 8]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            </group>
          );
        })}
        {/* Amazon plant hit boxes for interaction (plants embedded in GLB) */}
        {AMAZON_PLANTS.map(p => {
          const focus = AMZ_PLANT_FOCUS[p.id];
          if (!focus) return null;
          return (
            <group key={p.id} position={[focus.x, focus.yOff * 0.3, focus.z]}>
              <mesh onClick={() => pickPlant(p)} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = 'default'; }}>
                <cylinderGeometry args={[3, 3, focus.yOff * 0.6, 8]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            </group>
          );
        })}
        {/* Amazon character hit boxes */}
        {AMAZON_CHARACTERS.map(ch => {
          const spot = AMAZON_SPOTS[ch.id] ?? [0, 0, 0, 0];
          return (
            <group key={ch.id} position={[spot[0], spot[1], spot[2]]} rotation={[0, spot[3], 0]}>
              <mesh onClick={() => pickCharacter(ch)} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = 'default'; }}>
                <sphereGeometry args={[1.5, 8, 8]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            </group>
          );
        })}
        {exploreMode ? (
          <FirstPersonControls enabled={exploreMode} onToggle={() => setExploreMode(false)} />
        ) : (
          <>
            <OrbitControls makeDefault enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2.05} minDistance={0.05} maxDistance={75} target={AMZ_HOME_TGT} />
            <FocusRig focus={focus} homePos={AMZ_HOME_POS} homeTarget={AMZ_HOME_TGT} />
            <OrbitKeyboardControls />
          </>
        )}
        <FilmPass/>
      </Canvas>
      </CanvasErrorBoundary>
      {!isLoaded && (
        <AmazonLoadingScreen
          label="Preparing the Amazon Rainforest"
          progress={loadProgress}
          error={loadError}
          onRetry={retryLoad}
          isLoading={!isLoaded && !loadError}
        />
      )}
      <div className="absolute top-4 left-4 z-20 pointer-events-none">
        <p className="eyebrow">Amazon Rainforest · South America</p>
        <h2 className="font-display text-3xl mt-1 text-glow">Amazon Explorer</h2>
        <p className="text-xs text-slate-200/90 mt-1 max-w-xs leading-relaxed hidden md:block">The world&apos;s largest rainforest and river. Follow the water from várzea forest to terra firme — click wildlife and plants to explore.</p>
      </div>
      {/* Exploration mode toggle */}
      <button
        onClick={() => setExploreMode(e => !e)}
        className={`absolute top-4 right-4 z-20 glass-soft rounded-full px-4 py-2 text-xs flex items-center gap-2 text-emerald-100 hover:border-emerald-300/50 transition ${exploreMode ? 'bg-emerald-500/20 border-emerald-300/50' : ''}`}
        title={exploreMode ? 'Exit free exploration (E)' : 'Enter free exploration (WASD + mouse)'}
      >
        {/* Amazon character hit boxes */}
        {AMAZON_CHARACTERS.map(ch => {
          const spot = AMAZON_SPOTS[ch.id] ?? [0, 0, 0, 0];
          return (
            <group key={ch.id} position={[spot[0], spot[1], spot[2]]} rotation={[0, spot[3], 0]}>
              <mesh onClick={() => pickCharacter(ch)} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = 'default'; }}>
                <sphereGeometry args={[1.5, 8, 8]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            </group>
          );
        })}
        {exploreMode ? (
          <>
            <MousePointer2 size={14} /> Free Explore
          </>
        ) : (
          <>
            <Navigation size={14} /> Orbit View
          </>
        )}
      </button>
      {showOptions && <Picker animals={ALL_AMAZON_ANIMALS} plants={AMAZON_PLANTS} characters={AMAZON_CHARACTERS} selA={animal} selP={plant} selC={character} onA={pickAnimal} onP={pickPlant} onC={pickCharacter} kind="amazon" />}
      {showOptions && <div className="md:hidden absolute top-16 inset-x-3 z-20 flex gap-1.5 overflow-x-auto pb-1">
        {[...ALL_AMAZON_ANIMALS.map(a => a.common), ...AMAZON_PLANTS.map(p => p.common)].map(label => {
          const a = ALL_AMAZON_ANIMALS.find(x => x.common === label);
          const p = AMAZON_PLANTS.find(x => x.common === label);
          return <button key={label} onClick={() => { if (a) pickAnimal(a); else if (p) pickPlant(p); }} className="shrink-0 px-3 py-1.5 rounded-full text-[11px] glass-soft text-slate-100">{label}</button>;
        })}
      </div>}
      <ViewControls onReset={goHome} optionsOpen={showOptions} onToggleOptions={() => setShowOptions(v => !v)} />
      {character && !animal && !plant && <CharacterPanel ch={character} onClose={goHome} onExplore={(ch) => openExplore(characterSubject(ch, <AmazonCharacterModel glbPath={ch.glbPath} />))} />}
      {animal && <SpeciesPanel sp={animal} onClose={goHome} onExplore={(s) => openExplore(speciesSubject(s, <AnimalModel sp={s} />, 'amazon'))} />}
      {plant && !animal && <PlantPanel pl={plant} onClose={goHome} onExplore={(p) => openExplore(plantSubject(p, <LODModel asset={sketchfabAssetForPlant(p.id)}><React.Fragment /></LODModel>, 'amazon'))} />}
      <AnimatePresence>
        {explore && <ImmersiveExplorer key={explore.id} subject={explore} onClose={closeExplore} />}
      </AnimatePresence>
    </div>
  );
}
