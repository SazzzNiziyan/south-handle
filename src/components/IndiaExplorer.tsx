import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Stars, Html, useTexture, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { INDIA_CITIES, ALL_INDIA_MONUMENTS, type IndiaMonument } from '../data/india'
import { latLonToVec3 } from '../data/earth'
import MonumentModel from './MonumentModels'
import FilmPass from '../film/FilmPass'
import LODModel from './LODModel'
import { sketchfabAssetForMonument } from '../data/sketchfabAssets'
import ImmersiveExplorer, { type ExplorationSubject } from './ImmersiveExplorer'
import { Landmark, MapPin, X, ExternalLink, Camera, RotateCw, Building2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

/* Quality audit (2026-12-15): only monuments with a licence-clean GLB in the
   registry are listed/selectable. Procedural-only monuments (box/lathe
   reconstructions) are disabled until authentic models are supplied — see
   docs/model-quality-audit.md. Data for all 18 remains in data/india.ts. */
const GLB_MONUMENTS = ALL_INDIA_MONUMENTS.filter(m => sketchfabAssetForMonument(m.id));

const TEX = 'https://raw.githubusercontent.com/jeromeetienne/threex.planets/master/images/';
const R = 3;
class B extends React.Component<{ fb: React.ReactNode; children: React.ReactNode }, { e: boolean }> {
  state = { e: false }; static getDerivedStateFromError() { return { e: true } } render() { return this.state.e ? this.props.fb : this.props.children }
}
function EarthMesh() {
  const m = useRef<THREE.Mesh>(null!); const loaded = useTexture('https://unpkg.com/three-globe@2.31.0/example/img/earth-blue-marble.jpg') as THREE.Texture;
  useFrame((_, dt) => { if (m.current) m.current.rotation.y += dt * 0.004; });
  return <mesh ref={m}><sphereGeometry args={[R, 64, 64]} /><meshStandardMaterial map={loaded} roughness={0.72} metalness={0.05} /></mesh>;
}
function Marker({ lat, lon, color, size, label, active, onClick }: { lat: number; lon: number; color: string; size: number; label: string; active: boolean; onClick: () => void }) {
  const p = useMemo(() => { const v = latLonToVec3(lat, lon, R * 1.01); return new THREE.Vector3(v.x, v.y, v.z); }, [lat, lon]);
  const [hover, setHover] = useState(false); const ring = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => { if (ring.current && active) { const s = 1 + Math.sin(clock.elapsedTime * 3) * 0.25; ring.current.scale.set(s, s, s); } });
  return (
    <group position={p} onClick={(e) => { e.stopPropagation(); onClick(); }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = 'auto'; }}>
      <mesh><sphereGeometry args={[size, 14, 14]} /><meshBasicMaterial color={color} /></mesh>
      {active && <mesh ref={ring}><sphereGeometry args={[size * 2.6, 18, 18]} /><meshBasicMaterial color={color} wireframe transparent opacity={0.75} /></mesh>}
      {(hover || active) && (
        <Html center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(6,10,22,.85)', border: '1px solid rgba(232,200,122,.4)', color: '#fff', padding: '3px 9px', borderRadius: 99, fontSize: 12, fontFamily: 'Space Grotesk', whiteSpace: 'nowrap', letterSpacing: 1 }}>{label}</div>
        </Html>
      )}
    </group>
  );
}
interface Target { lat: number; lon: number; dist: number; key: number }
function GlobeRig({ globeRef, target, auto }: { globeRef: React.RefObject<THREE.Group | null>; target: Target | null; auto: boolean }) {
  const camera = useThree(s => s.camera); const controls = useThree(s => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | undefined;
  const q = useRef<THREE.Quaternion | null>(null);
  useEffect(() => {
    if (!target) return;
    const v = latLonToVec3(target.lat, target.lon, 1);
    const vec = new THREE.Vector3(v.x, v.y, v.z).normalize();
    q.current = new THREE.Quaternion().setFromUnitVectors(vec, new THREE.Vector3(0, 0, 1));
  }, [target]);
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05); const g = globeRef.current; if (!g) return;
    if (q.current) {
      const k = 1 - Math.exp(-2.6 * dt); g.quaternion.slerp(q.current, k);
      const dir = camera.position.clone().normalize(); const desired = dir.multiplyScalar(target?.dist ?? 8);
      camera.position.lerp(desired, 1 - Math.exp(-2 * dt));
      if (g.quaternion.angleTo(q.current) < 0.01) q.current = null;
    } else if (auto) { g.rotateY(dt * 0.045); }
    if (controls) { controls.target.set(0, 0, 0); controls.update(); }
  });
  return null;
}
function Scene({ target, auto, selCity, selMon, onCity, onMon }: { target: Target | null; auto: boolean; selCity: string | null; selMon: string | null; onCity: (n: string) => void; onMon: (m: IndiaMonument) => void }) {
  const globe = useRef<THREE.Group>(null!);
  return (
    <>
      <ambientLight intensity={0.55} color="#bcd2ff" />
      <directionalLight position={[8, 4, 6]} intensity={1.7} color="#fff4e0" />
      <Stars radius={120} depth={50} count={4000} factor={4} saturation={0.1} fade speed={0.5} />
      <group ref={globe}>
        <B fb={<mesh><sphereGeometry args={[R, 48, 48]} /><meshStandardMaterial color="#2a6db0" roughness={0.8} /></mesh>}>
          <Suspense fallback={<mesh><sphereGeometry args={[R, 48, 48]} /><meshStandardMaterial color="#2a6db0" roughness={0.8} /></mesh>}><EarthMesh /></Suspense>
        </B>
        <mesh scale={1.12}><sphereGeometry args={[R, 48, 48]} /><meshBasicMaterial color="#5aa8ff" transparent opacity={0.10} side={THREE.BackSide} depthWrite={false} /></mesh>
        {INDIA_CITIES.map(c => <Marker key={c.name} lat={c.lat} lon={c.lon} color={selCity === c.name ? '#e8c87a' : '#ffffff'} size={selCity === c.name ? 0.055 : 0.04} label={c.name} active={selCity === c.name} onClick={() => onCity(c.name)} />)}
        {GLB_MONUMENTS.map(m => <Marker key={m.id} lat={m.lat} lon={m.lon} color={selMon === m.id ? '#ffb35c' : '#e8c87a'} size={selMon === m.id ? 0.06 : 0.042} label={m.name} active={selMon === m.id} onClick={() => onMon(m)} />)}
      </group>
      <GlobeRig globeRef={globe} target={target} auto={auto} />
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={3.4} maxDistance={22} enablePan={false} />
      <FilmPass/>
    </>
  );
}
function useWikiImage(title: string | null) {
  const [url, setUrl] = useState<string | null>(null); const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!title) { setUrl(null); return; } let alive = true; setLoading(true); setUrl(null);
    fetch(`https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&origin=*&pithumbsize=900&titles=${encodeURIComponent(title)}`)
      .then(r => r.ok ? r.json() : Promise.reject(new Error('nf'))).then(j => { if (alive) { const pages = j?.query?.pages; const page = pages ? Object.values<any>(pages)[0] : null; setUrl(page?.thumbnail?.source ?? null); setLoading(false); } })
      .catch(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [title]);
  return { url, loading };
}
/* GLB slot: used only when a monument carries a licensed `glb` URL (none do
   today). Loaded on demand via useGLTF; shadows enabled on every mesh.
   Draco/Meshopt-compressed assets drop in here unchanged. */
function MonumentGLB({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  useEffect(() => {
    scene.traverse(o => {
      if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
  }, [scene]);
  return <primitive object={scene} />;
}

function monumentSubject(mon: IndiaMonument): ExplorationSubject {
  const asset = sketchfabAssetForMonument(mon.id);
  return {
    id: `monument:${mon.id}`,
    asset,
    fallback: (
      <group position={[0, -1.15, 0]}>
        {mon.glb ? <MonumentGLB url={mon.glb} /> : <MonumentModel kind={mon.model} />}
      </group>
    ),
    accent: '#e8c87a',
    environmentPreset: 'city',
    info: {
      name: mon.name,
      category: 'Monument',
      location: `${mon.city}, India`,
      characteristics: [`Built: ${mon.built}`, `Style: ${mon.style}`, asset ? `Model: ${asset.title} by ${asset.creator} (${asset.license})` : 'Model: procedural reconstruction — authentic GLB missing'],
      sections: [
        { title: 'History', body: mon.history },
        { title: 'Cultural significance', body: mon.significance },
        { title: 'Key events', body: mon.events },
        { title: 'Interesting facts', body: `${mon.style}. ${mon.events}` },
      ],
    },
  };
}

function MonumentPanel({ mon, onClose, onExplore }: { mon: IndiaMonument; onClose: () => void; onExplore: (m: IndiaMonument) => void }) {
  const { url, loading } = useWikiImage(mon.wiki);
  const a = sketchfabAssetForMonument(mon.id);
  return (
    <div className="glass rounded-2xl overflow-hidden">
      <div className="p-4 pb-0 flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-1.5"><Landmark size={12} /> Monument</p>
          <h3 className="font-display text-2xl mt-1">{mon.name}</h3>
          <p className="text-sm text-slate-400 flex items-center gap-1 mt-0.5"><MapPin size={13} />{mon.city}</p>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-white p-1" aria-label="Close monument panel"><X size={18} /></button>
      </div>
      <div className="px-4 mt-3">
        <button onClick={() => onExplore(mon)} className="w-full rounded-full bg-amber-300 text-black text-sm font-medium py-2 hover:bg-amber-200">Open immersive 3D exploration</button>
        <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">{a
          ? <>Detailed model available: “{a.title}” by {a.creator} on Sketchfab ({a.license}).</>
          : 'No licence-clean authentic GLB available yet — the immersive view will show the labelled reconstruction.'}</p>
      </div>
      <div className="p-4 pt-3 max-h-[42vh] overflow-y-auto">
        <div className="rounded-xl overflow-hidden border border-white/10 bg-black/40 min-h-[130px] flex items-center justify-center">
          {loading && <p className="text-xs text-slate-400 py-10">Loading photograph from Wikipedia…</p>}
          {!loading && url && <img src={url} alt={mon.name} className="w-full h-40 object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />}
          {!loading && !url && <div className="py-10 text-center px-6"><Camera className="mx-auto text-slate-500" size={24} /><p className="text-xs text-slate-400 mt-2">Photograph unavailable offline.</p></div>}
        </div>
        <dl className="grid grid-cols-2 gap-3 mt-4 text-sm">
          <div className="bg-white/[0.04] rounded-lg p-3"><dt className="text-slate-400 text-[11px] uppercase tracking-widest">Built</dt><dd className="mt-1">{mon.built}</dd></div>
          <div className="bg-white/[0.04] rounded-lg p-3"><dt className="text-slate-400 text-[11px] uppercase tracking-widest">Style</dt><dd className="mt-1">{mon.style}</dd></div>
        </dl>
        <h4 className="eyebrow mt-5 mb-1">History</h4><p className="text-sm leading-relaxed text-slate-300">{mon.history}</p>
        <h4 className="eyebrow mt-4 mb-1">Cultural significance</h4><p className="text-sm leading-relaxed text-slate-300">{mon.significance}</p>
        <a href={`https://en.wikipedia.org/wiki/${mon.wiki}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-5 px-4 py-2 rounded-full bg-amber-300 text-black text-sm font-medium hover:bg-amber-200"><ExternalLink size={14} /> Wikipedia</a>
        <p className="text-[11px] text-slate-500 mt-3">Photograph via Wikimedia Commons / Wikipedia.</p>
      </div>
    </div>
  );
}
export default function IndiaExplorer() {
  const [city, setCity] = useState<string | null>(null);
  const [mon, setMon] = useState<IndiaMonument | null>(null);
  const [explore, setExplore] = useState<ExplorationSubject | null>(null);
  const exploreRef = useRef<ExplorationSubject | null>(null);
  const openExplore = (m: IndiaMonument) => {
    const subject = monumentSubject(m);
    exploreRef.current = subject;
    setExplore(subject);
    try { window.history.pushState({ solarisExplore: subject.id }, '', `#explore/${subject.id}`); } catch { /* noop */ }
  };
  const closeExplore = () => {
    if (exploreRef.current && window.location.hash.startsWith('#explore/')) {
      try { window.history.back(); } catch { setExplore(null); exploreRef.current = null; }
    } else {
      setExplore(null);
      exploreRef.current = null;
    }
  };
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
  const [target, setTarget] = useState<Target | null>(null);
  const [auto, setAuto] = useState(true);
  const keyRef = useRef(0);
  const go = (lat: number, lon: number, dist: number) => { keyRef.current++; setTarget({ lat, lon, dist, key: keyRef.current }); setAuto(false); };
  const selectCity = (name: string) => {
    setCity(name); setMon(null);
    const c = INDIA_CITIES.find(x => x.name === name); if (c) go(c.lat, c.lon, 6.2);
  };
  const selectMon = (m: IndiaMonument) => { setMon(m); setCity(m.city); go(m.lat, m.lon, 5.6); };
  const cityObj = INDIA_CITIES.find(c => c.name === city) ?? null;
  const cityMons = city ? GLB_MONUMENTS.filter(m => m.city === city) : [];
  return (
    <div className="relative">
      <div className="relative h-[56vh] md:h-[calc(100vh-65px)] overflow-hidden bg-[#02040a]">
        <Canvas camera={{ position: [0, 1.2, 10.2], fov: 42, near: 0.1, far: 600 }} dpr={[1, 1.8]} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.06 }}>
          <color attach="background" args={['#02040a']} />
          <fogExp2 attach="fog" args={['#02040a', 0.012]} />
          <Scene target={target} auto={auto} selCity={city} selMon={mon?.id ?? null} onCity={selectCity} onMon={selectMon} />
        </Canvas>
{/* film pass is in-canvas (FilmPass) */}
        <div className="absolute top-4 right-4 flex flex-wrap gap-2 justify-end max-w-[70vw] z-10">
          <button onClick={() => setAuto(a => !a)} className={`glass-soft rounded-full px-3 py-1.5 text-xs flex items-center gap-1.5 ${auto ? 'text-amber-200' : 'text-slate-300'}`}><RotateCw size={13} /> Rotation {auto ? 'on' : 'off'}</button>
          <button onClick={() => { setCity(null); setMon(null); setTarget(null); setAuto(true); }} className="glass-soft rounded-full px-3 py-1.5 text-xs text-slate-200">Reset globe</button>
        </div>
        <div className="absolute bottom-4 left-4 pointer-events-none hidden md:block">
          <p className="eyebrow">India · 10 cities · {GLB_MONUMENTS.length} monuments in 3D</p>
          <h2 className="font-display text-3xl mt-1 text-glow">India Explorer</h2>
          <p className="text-xs text-slate-400 mt-1 max-w-xs">Spin to India, click a city, then open any monument for its 3D model.</p>
        </div>
      </div>
      <aside className="glass md:absolute md:left-4 md:top-20 md:w-[330px] md:max-h-[calc(100vh-110px)] md:overflow-y-auto rounded-2xl p-4 m-3 md:m-0">
        <h3 className="eyebrow mb-2 flex items-center gap-1.5"><Building2 size={12} /> Indian cities</h3>
        <div className="flex flex-wrap gap-1.5">
          {INDIA_CITIES.map(c => (
            <button key={c.name} onClick={() => selectCity(c.name)} className={`px-2.5 py-1 rounded-full text-xs border ${city === c.name ? 'border-amber-300 bg-amber-300/20 text-amber-100' : 'border-white/10 bg-white/[0.03] hover:bg-white/10'}`}>{c.name}</button>
          ))}
        </div>
        <h3 className="eyebrow mt-5 mb-2 flex items-center gap-1.5"><Landmark size={12} /> Monuments (3D)</h3>
        <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
          {GLB_MONUMENTS.map(m => (
            <button key={m.id} onClick={() => selectMon(m)} className={`w-full text-left px-3 py-2 rounded-lg border flex justify-between gap-2 ${mon?.id === m.id ? 'border-amber-300/70 bg-amber-300/10' : 'border-transparent hover:bg-white/[0.06]'}`}>
              <span><span className="block text-sm text-slate-100">{m.name}</span><span className="block text-[11px] text-slate-400">{m.city} · {m.built}</span></span>
            </button>
          ))}
        </div>
      </aside>
      <aside className="md:absolute md:right-4 md:top-20 md:w-[400px] m-3 md:m-0">
        <AnimatePresence mode="wait">
          {mon ? (
            <motion.div key={mon.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
              <MonumentPanel mon={mon} onClose={() => setMon(null)} onExplore={openExplore} />
            </motion.div>
          ) : cityObj ? (
            <motion.div key={cityObj.name} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="glass rounded-2xl p-5">
              <CityDetail city={cityObj} mons={cityMons} onClose={() => setCity(null)} onMon={selectMon} />
            </motion.div>
          ) : (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-2xl p-5 text-center">
              <Landmark size={32} className="mx-auto text-slate-500" />
              <h3 className="font-display text-xl mt-3">Explore India</h3>
              <p className="text-sm text-slate-400 leading-relaxed mt-2">Choose Delhi, Agra, Jaipur, Varanasi, Mumbai, Kolkata, Bengaluru, Hyderabad, Chennai or Lucknow — then open any monument to orbit its 3D model.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </aside>
      <AnimatePresence>
        {explore && <ImmersiveExplorer key={explore.id} subject={explore} onClose={closeExplore} />}
      </AnimatePresence>
    </div>
  );
}
function CityDetail({ city, mons, onClose, onMon }: { city: typeof INDIA_CITIES[number]; mons: IndiaMonument[]; onClose: () => void; onMon: (m: IndiaMonument) => void }) {
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div><p className="eyebrow">City · {city.state}</p><h3 className="font-display text-2xl mt-1">{city.name}</h3></div>
        <button onClick={onClose} className="text-slate-400 hover:text-white p-1" aria-label="Close city"><X size={18} /></button>
      </div>
      <p className="text-sm leading-relaxed text-slate-300 mt-3">{city.description}</p>
      <dl className="grid grid-cols-2 gap-3 mt-4 text-sm">
        <div className="bg-white/[0.04] rounded-lg p-3"><dt className="text-slate-400 text-[11px] uppercase tracking-widest">Population</dt><dd className="mt-1">{city.population}</dd></div>
        <div className="bg-white/[0.04] rounded-lg p-3"><dt className="text-slate-400 text-[11px] uppercase tracking-widest">Known for</dt><dd className="mt-1">{city.fame}</dd></div>
      </dl>
      {mons.length > 0 && <>
        <h4 className="eyebrow mt-5 mb-2">Monuments to open in 3D</h4>
        <div className="flex flex-wrap gap-1.5">{mons.map(m => (
          <button key={m.id} onClick={() => onMon(m)} className="px-3 py-1.5 rounded-full bg-amber-300/15 border border-amber-300/40 text-amber-100 text-xs hover:bg-amber-300/25 flex items-center gap-1.5"><Landmark size={12} />{m.name}</button>
        ))}</div>
      </>}
      {mons.length === 0 && <p className="text-xs text-slate-400 mt-4">No dedicated monument model for this city yet — pick one from the list on the left.</p>}
    </div>
  );
}
