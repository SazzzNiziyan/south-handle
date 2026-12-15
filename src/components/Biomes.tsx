import React, { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Html } from '@react-three/drei'
import * as THREE from 'three'
import { SAHARA_ANIMALS, SAHARA_PLANTS, ALL_AMAZON_ANIMALS, AMAZON_PLANTS, type Species, type PlantInfo } from '../data/wildlife'
import AnimalModel from './AnimalModels'
import FilmGrain, { filmEnabledDefault } from './FilmGrain'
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
function duneHeight(x: number, z: number) {
  return Math.sin(x * 0.16) * 1.4 + Math.cos(z * 0.22) * 1.1 + Math.sin((x + z) * 0.07) * 2.0;
}
function SaharaTerrain() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(90, 90, 90, 90);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const cA = new THREE.Color('#dca85e'), cB = new THREE.Color('#b87c3a'), cC = new THREE.Color('#8a6a44');
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const dOasis = Math.hypot(x - 10, z - 6);
      const damp = THREE.MathUtils.clamp((dOasis - 3) / 9, 0, 1);
      const h = duneHeight(x, z) * damp + Math.sin(x * 0.5) * Math.cos(z * 0.5) * 0.18 * damp;
      pos.setY(i, h);
      tmp.copy(cA).lerp(cB, THREE.MathUtils.clamp((h + 2) / 5, 0, 1));
      if (dOasis < 4.2) tmp.lerp(cC, 0.5);
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={1} metalness={0} />
    </mesh>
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
  return (
    <group position={pos} scale={s} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}
      onPointerOver={onClick ? (e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; } : undefined}>
      <mesh position={[0, 1.4, 0]} rotation={[0.08, 0, 0.12]}><cylinderGeometry args={[0.09, 0.16, 2.8, 8]} /><meshStandardMaterial color="#8a6a48" roughness={0.95} /></mesh>
      {[0, 1, 2, 3, 4, 5, 6, 7].map(i => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.85, 2.95, Math.sin(a) * 0.85]} rotation={[Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85]}>
            <coneGeometry args={[0.14, 1.7, 6]} /><meshStandardMaterial color="#4a7a34" roughness={0.9} />
          </mesh>
        );
      })}
      <mesh><sphereGeometry args={[1, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  )
}
function Acacia({ pos, s = 1, onClick }: { pos: [number, number, number]; s?: number; onClick?: () => void }) {
  return (
    <group position={pos} scale={s} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}>
      <mesh position={[0, 1, 0]}><cylinderGeometry args={[0.12, 0.2, 2, 8]} /><meshStandardMaterial color="#6a4c30" roughness={0.95} /></mesh>
      <mesh position={[0, 2.25, 0]} scale={[1.5, 0.35, 1.5]}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#5a7035" roughness={0.95} /></mesh>
      <mesh position={[0.7, 2.0, 0.3]} scale={[1.1, 0.3, 1.1]}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#687d3d" roughness={0.95} /></mesh>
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
  const groundY = (x: number, z: number) => duneHeight(x, z) * THREE.MathUtils.clamp((Math.hypot(x - 10, z - 6) - 3) / 9, 0, 1);
  return (
    <div className="relative h-[calc(100vh-65px)] min-h-[540px] overflow-hidden" style={{ background: night ? '#0a1226' : '#f2c884' }}>
      <Canvas camera={{ position: [16, 12, 20], fov: 50, near: 0.1, far: 400 }} dpr={[1, 1.75]} shadows gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: night ? 1.0 : 1.1 }}>
        <color attach="background" args={[night ? '#0a1226' : '#e8b06a']} />
        <fog attach="fog" args={[night ? '#0a1226' : '#e8b06a', night ? 38 : 45, 120]} />
        <ambientLight intensity={night ? 0.25 : 0.55} color={night ? '#8fb4ff' : '#ffe8c0'} />
        <directionalLight position={night ? [-14, 10, -8] : [18, 24, 10]} intensity={night ? 0.5 : 1.9} color={night ? '#bcd2ff' : '#fff0c8'} castShadow />
        <SaharaTerrain />
        <WindSand night={night} />
        {/* oasis pool + palms */}
        <mesh position={[10, 0.12, 6]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.6, 32]} /><meshStandardMaterial color="#3a8ab0" roughness={0.25} metalness={0.1} /></mesh>
        <Palm pos={[12.5, 0.2, 4]} s={1.15} onClick={() => pickPlant(SAHARA_PLANTS[0])} />
        <Palm pos={[8.2, 0.2, 8.4]} s={0.95} onClick={() => pickPlant(SAHARA_PLANTS[0])} />
        <Palm pos={[10.5, 0.2, 3.2]} s={0.8} onClick={() => pickPlant(SAHARA_PLANTS[0])} />
        <Acacia pos={[-4, groundY(-4, 12), 12]} s={1.2} onClick={() => pickPlant(SAHARA_PLANTS[1])} />
        <Acacia pos={[-12, groundY(-12, 2), 2]} s={0.9} onClick={() => pickPlant(SAHARA_PLANTS[1])} />
        <Tamarisk pos={[7.5, 0.25, 5]} onClick={() => pickPlant(SAHARA_PLANTS[2])} />
        <Tamarisk pos={[12.8, 0.25, 8.6]} onClick={() => pickPlant(SAHARA_PLANTS[2])} />
        <Settlement pos={[16, 0.15, 10]} />
        {/* rocky outcrops */}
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
      </Canvas>
      <FilmGrain preset={night ? 'desert-night' : 'desert-day'} enabled={filmEnabledDefault()}/>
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
function AmazonTerrain() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(80, 80, 80, 80);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const cNear = new THREE.Color('#5f7a3c'), cFar = new THREE.Color('#2e4a22'), cBank = new THREE.Color('#8a7a52'), cWet = new THREE.Color('#3d5c30');
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const dR = Math.abs(x - riverXAt(z));
      const carve = THREE.MathUtils.clamp((dR - 2.2) / 5, 0, 1);
      const h = -1.6 + carve * 1.6 + Math.sin(x * 0.25) * Math.cos(z * 0.3) * 0.5 * carve;
      pos.setY(i, h);
      tmp.copy(cWet).lerp(cNear, carve).lerp(cFar, THREE.MathUtils.clamp(Math.hypot(x, z) / 45, 0, 1));
      if (dR < 4) tmp.lerp(cBank, 0.55);
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.95} metalness={0} />
    </mesh>
  )
}
function River() {
  return (
    <mesh position={[riverXAt(0), -0.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[5.2, 84]} />
      <meshStandardMaterial color="#2e6a8a" roughness={0.2} metalness={0.15} transparent opacity={0.92} />
    </mesh>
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
function Waterfall({ pos }: { pos: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => {
    if (ref.current) (ref.current.material as THREE.MeshStandardMaterial).opacity = 0.55 + Math.sin(clock.elapsedTime * 3) * 0.15;
  });
  return (
    <group position={pos}>
      <mesh position={[0, 1.2, 0]}><dodecahedronGeometry args={[1.4, 0]} /><meshStandardMaterial color="#6a6a5f" roughness={1} flatShading /></mesh>
      <mesh ref={ref} position={[0, 0.8, 0.9]}><boxGeometry args={[1.4, 2.2, 0.12]} /><meshStandardMaterial color="#a8d0dc" transparent opacity={0.6} roughness={0.15} /></mesh>
    </group>
  )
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
    const out: [number, number, number][] = [];
    let seed = 42;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 46; i++) {
      const x = (rnd() - 0.5) * 68, z = (rnd() - 0.5) * 68;
      if (Math.abs(x - riverXAt(z)) < 4.5) continue;
      out.push([x, z, 3.2 + rnd() * 2.2]);
    }
    return out;
  }, []);
  const groundAt = (x: number, z: number) => {
    const dR = Math.abs(x - riverXAt(z));
    const carve = THREE.MathUtils.clamp((dR - 2.2) / 5, 0, 1);
    return -1.6 + carve * 1.6 + Math.sin(x * 0.25) * Math.cos(z * 0.3) * 0.5 * carve;
  };
  return (
    <div className="relative h-[calc(100vh-65px)] min-h-[540px] overflow-hidden bg-[#12291a]">
      <Canvas camera={{ position: [18, 13, 22], fov: 50, near: 0.1, far: 400 }} dpr={[1, 1.75]} shadows gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}>
        <color attach="background" args={['#1d3d26']} />
        <fog attach="fog" args={['#27402c', 24, 88]} />
        <ambientLight intensity={0.6} color="#cfe8c8" />
        <directionalLight position={[16, 26, 10]} intensity={1.6} color="#eef5c8" castShadow />
        <AmazonTerrain />
        <River />
        <Mist />
        <LightShafts />
        {treePositions.map(([x, z, h], i) => (
          <CanopyTree key={i} pos={[x, groundAt(x, z), z]} h={h} onPlant={i === 3 ? () => pickPlant(AMAZON_PLANTS[1]) : undefined} />
        ))}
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
      </Canvas>
      <FilmGrain preset="rainforest" enabled={filmEnabledDefault()}/>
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
