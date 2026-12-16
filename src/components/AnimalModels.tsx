import React, { useMemo, useRef } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Species } from '../data/wildlife'
import { furBumpTexture } from './textures'
import LODModel from './LODModel'
import { sketchfabAssetForSpecies } from '../data/sketchfabAssets'

/* Stylised models built from primitives with articulated parts. Each
   recognisable silhouette (camel hump, fennec ears, toucan bill, dolphin
   arc...) is drawn from the species' defining anatomy, with a shared
   procedural fur-bump material and per-part idle animation (head turns,
   tail swishes, ear flicks) driven by a part registry. Click target is an
   invisible hit-sphere. */

type Part = 'head' | 'tail' | 'earL' | 'earR';
/* Sets per part: the same species can be mounted in two canvases at once
   (biome + ImmersiveExplorer fallback) — a single-object map let the later
   mount silently overwrite the earlier one's parts. */
const partRegistry = new Map<string, Map<Part, Set<THREE.Object3D>>>();
function addPart(id: string, part: Part, o: THREE.Object3D) {
  let m = partRegistry.get(id);
  if (!m) { m = new Map(); partRegistry.set(id, m); }
  let s = m.get(part);
  if (!s) { s = new Set(); m.set(part, s); }
  s.add(o);
}
function removePart(id: string, part: Part, o: THREE.Object3D) {
  const m = partRegistry.get(id); if (!m) return;
  const s = m.get(part); if (!s) return;
  s.delete(o);
  if (s.size === 0) m.delete(part);
  if (m.size === 0) partRegistry.delete(id);
}

function Mat({ c, rough = 0.85, fur = true }: { c: string; rough?: number; fur?: boolean }) {
  const bump = useMemo(() => (fur ? furBumpTexture(3) : null), [fur]);
  return <meshStandardMaterial color={c} roughness={rough} metalness={0.02} bumpMap={bump ?? undefined} bumpScale={fur ? 0.35 : 0} />;
}
function AnimPart({ id, part, base, children }: { id: string; part: Part; base?: [number, number, number]; children: React.ReactNode }) {
  const mounted = useRef<THREE.Object3D | null>(null);
  const setRef = (o: THREE.Object3D | null) => {
    if (mounted.current && mounted.current !== o) removePart(id, part, mounted.current);
    mounted.current = o;
    if (o) addPart(id, part, o);
  };
  return <group ref={setRef} position={base}>{children}</group>;
}
function Body({ c, s = 1 }: { c: string; s?: number }) {
  return (
    <mesh scale={[1, 0.72, 1.35]}>
      <sphereGeometry args={[0.5 * s, 20, 16]} />
      <Mat c={c} />
    </mesh>
  )
}
function Legs({ c, x = 0.28, len = 0.55, z = 0.42 }: { c: string; x?: number; len?: number; z?: number }) {
  return (
    <>
      {[x, -x].map(lx => [z, -z].map(lz => (
        <mesh key={`${lx}${lz}`} position={[lx, -len / 2 - 0.05, lz]}>
          <cylinderGeometry args={[0.055, 0.045, len, 8]} />
          <Mat c={c} />
        </mesh>
      )))}
    </>
  )
}
function Head({ c, p, s = 0.3 }: { c: string; p: [number, number, number]; s?: number }) {
  return (
    <mesh position={p}>
      <sphereGeometry args={[s, 18, 14]} />
      <Mat c={c} />
    </mesh>
  )
}

function SaharaInner(sp: Species) {
  const c = sp.colors;
  if (sp.kind === 'camel') return (<>
    <Body c={c.body} s={1.15} />
    <mesh position={[0, 0.48, -0.05]} scale={[0.8, 0.6, 0.9]} castShadow><sphereGeometry args={[0.42, 16, 12]} /><Mat c={c.accent ?? c.body} /></mesh>
    <mesh position={[0, 0.45, 0.75]} rotation={[-0.5, 0, 0]} castShadow><cylinderGeometry args={[0.11, 0.14, 0.85, 10]} /><Mat c={c.body} /></mesh>
    <AnimPart id={sp.id} part="head" base={[0, 0.82, 1.05]}>
      <Head c={c.body} p={[0, 0, 0]} s={0.24} />
      <mesh position={[0, -0.08, 0.23]} rotation={[Math.PI / 2.4, 0, 0]}><boxGeometry args={[0.16, 0.18, 0.34]} /><Mat c={c.accent ?? c.body} /></mesh>
      {[0.13, -0.13].map(x => (<mesh key={x} position={[x, 0.2, -0.04]}><coneGeometry args={[0.06, 0.14, 8]} /><Mat c={c.accent ?? c.body} /></mesh>))}
      {[0.1, -0.1].map(x => (<mesh key={x} position={[x, 0.04, 0.2]}><sphereGeometry args={[0.035, 8, 8]} /><Mat c="#241a12" fur={false} /></mesh>))}
    </AnimPart>
    <Legs c={c.body} x={0.3} len={0.95} z={0.5} />
    <AnimPart id={sp.id} part="tail" base={[0, 0.5, -0.72]}>
      <mesh position={[0, -0.28, -0.12]} rotation={[0.5, 0, 0]}><cylinderGeometry args={[0.03, 0.05, 0.7, 8]} /><Mat c={c.accent ?? c.body} /></mesh>
      <mesh position={[0, -0.62, -0.22]}><sphereGeometry args={[0.07, 8, 8]} /><Mat c="#4a3826" /></mesh>
    </AnimPart>
  </>);
  if (sp.kind === 'fox') return (<>
    <Body c={c.body} s={0.62} />
    <Head c={c.body} p={[0, 0.28, 0.52]} s={0.19} />
    <mesh position={[0, 0.2, 0.72]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.08, 0.24, 10]} /><Mat c={c.belly ?? c.body} /></mesh>
    {([0.14, -0.14] as number[]).map(x => (
      <mesh key={x} position={[x, 0.56, 0.48]} rotation={[0, 0, x > 0 ? -0.25 : 0.25]}><coneGeometry args={[0.11, 0.44, 8]} /><Mat c={c.belly ?? c.body} /></mesh>
    ))}
    <Legs c={c.body} x={0.16} len={0.4} z={0.28} />
    <mesh position={[0, 0.22, -0.5]} rotation={[Math.PI / 2.6, 0, 0]}><cylinderGeometry args={[0.09, 0.13, 0.55, 10]} /><Mat c={c.belly ?? c.body} /></mesh>
  </>);
  if (sp.kind === 'antelope' || sp.kind === 'gazelle') return (<>
    <Body c={c.body} s={0.72} />
    <mesh position={[0, 0.38, 0.5]} rotation={[-0.55, 0, 0]}><cylinderGeometry args={[0.08, 0.1, 0.6, 10]} /><Mat c={c.body} /></mesh>
    <Head c={c.body} p={[0, 0.68, 0.68]} s={0.16} />
    {([0.09, -0.09] as number[]).map(x => (
      <mesh key={x} position={[x, 0.98, 0.6]} rotation={[-0.15, 0, x > 0 ? -0.12 : 0.12]}><cylinderGeometry args={[0.018, 0.03, 0.55, 8]} /><Mat c={c.accent ?? '#6a5238'} /></mesh>
    ))}
    <Legs c={c.body} x={0.18} len={0.7} z={0.38} />
    <mesh position={[0, 0.05, -0.62]}><coneGeometry args={[0.07, 0.3, 8]} /><Mat c={c.belly ?? c.body} /></mesh>
  </>);
  return null;
}
function SaharaInner2(sp: Species) {
  const c = sp.colors;
  if (sp.kind === 'lizard') return (<>
    <mesh scale={[0.75, 0.45, 1.5]}><sphereGeometry args={[0.42, 18, 14]} /><Mat c={c.body} /></mesh>
    <Head c={c.body} p={[0, 0.12, 0.62]} s={0.2} />
    <mesh position={[0, 0.02, 1.15]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.012, 0.03, 0.5, 8]} /><Mat c="#d84838" /></mesh>
    <mesh position={[0, 0.2, 0.62]}><boxGeometry args={[0.34, 0.16, 0.3]} /><Mat c={c.accent ?? c.body} /></mesh>
    <mesh position={[0, 0.08, -1.0]} rotation={[Math.PI / 2.15, 0, 0]}><cylinderGeometry args={[0.02, 0.13, 1.1, 10]} /><Mat c={c.body} /></mesh>
    {[0.45, -0.45].map(x => [0.42, -0.42].map(z => (
      <mesh key={`${x}${z}`} position={[x, -0.12, z]} rotation={[0, 0, x > 0 ? 0.9 : -0.9]}><cylinderGeometry args={[0.05, 0.04, 0.42, 8]} /><Mat c={c.body} /></mesh>
    )))}
  </>);
  if (sp.kind === 'scorpion') return (<>
    <mesh scale={[1.1, 0.5, 1.4]}><sphereGeometry args={[0.3, 16, 12]} /><Mat c={c.body} /></mesh>
    {[0.3, -0.3].map(x => (
      <mesh key={x} position={[x, 0.05, 0.42]}><sphereGeometry args={[0.14, 12, 10]} /><Mat c={c.accent ?? c.body} /></mesh>
    ))}
    {[0.5, 0.24, -0.1, -0.4].map((z, i) => (
      <group key={z}>
        {[1, -1].map(sgn => (
          <mesh key={sgn} position={[sgn * 0.42, -0.05, z]} rotation={[0, sgn * (0.5 - i * 0.12), sgn * 0.9]}><cylinderGeometry args={[0.025, 0.035, 0.5, 8]} /><Mat c={c.body} /></mesh>
        ))}
      </group>
    ))}
    <mesh position={[0, 0.34, -0.42]} rotation={[0.7, 0, 0]}><cylinderGeometry args={[0.02, 0.05, 0.55, 8]} /><Mat c={c.accent ?? c.body} /></mesh>
    <mesh position={[0, 0.56, -0.62]}><sphereGeometry args={[0.07, 10, 10]} /><Mat c={c.accent ?? c.body} /></mesh>
  </>);
  return null;
}
function AmazonInner(sp: Species) {
  const c = sp.colors;
  if (sp.kind === 'jaguar') return (<>
    <Body c={c.body} s={0.95} />
    <AnimPart id={sp.id} part="head" base={[0, 0.32, 0.72]}>
      <Head c={c.body} p={[0, 0, 0]} s={0.27} />
      <mesh position={[0, -0.1, 0.24]}><boxGeometry args={[0.3, 0.16, 0.24]} /><Mat c={c.belly ?? '#f0d898'} /></mesh>
      <mesh position={[0, -0.02, 0.36]}><sphereGeometry args={[0.055, 8, 8]} /><Mat c="#2a1c14" fur={false} /></mesh>
      <AnimPart id={sp.id} part="earL" base={[0.17, 0.22, -0.02]}>
        <mesh><coneGeometry args={[0.08, 0.16, 8]} /><Mat c={c.accent ?? '#40301a'} /></mesh>
      </AnimPart>
      <AnimPart id={sp.id} part="earR" base={[-0.17, 0.22, -0.02]}>
        <mesh><coneGeometry args={[0.08, 0.16, 8]} /><Mat c={c.accent ?? '#40301a'} /></mesh>
      </AnimPart>
      {[0.11, -0.11].map(x => (<mesh key={x} position={[x, 0.05, 0.23]}><sphereGeometry args={[0.04, 8, 8]} /><Mat c="#20140c" fur={false} /></mesh>))}
    </AnimPart>
    {([0.28, 0.05, -0.2, -0.45] as number[]).map(z => (
      <mesh key={z} position={[0, 0.26, z]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.48, 0.04, 6, 20]} /><Mat c={c.accent ?? '#40301a'} /></mesh>
    ))}
    <Legs c={c.body} x={0.26} len={0.62} z={0.45} />
    <AnimPart id={sp.id} part="tail" base={[0, 0.3, -0.7]}>
      <mesh position={[0, -0.14, -0.2]} rotation={[Math.PI / 2.3, 0, 0]}><cylinderGeometry args={[0.05, 0.08, 0.85, 10]} /><Mat c={c.body} /></mesh>
    </AnimPart>
  </>);
  if (sp.kind === 'sloth') return (<>
    <mesh scale={[0.85, 1.1, 0.9]} position={[0, 0.35, 0]}><sphereGeometry args={[0.38, 18, 14]} /><Mat c={c.body} /></mesh>
    <Head c={c.belly ?? c.body} p={[0, 0.72, 0.28]} s={0.18} />
    <mesh position={[0, 0.68, 0.44]}><sphereGeometry args={[0.1, 12, 10]} /><Mat c={c.accent ?? '#5a4a38'} /></mesh>
    {[0.34, -0.34].map(x => (<mesh key={x} position={[x, 0.75, 0.34]}><sphereGeometry args={[0.045, 8, 8]} /><Mat c="#201a14" /></mesh>))}
    {[0.3, -0.3].map(x => (<mesh key={x} position={[x, 0.85, 0.1]} rotation={[0, 0, x > 0 ? -1.0 : 1.0]}><cylinderGeometry args={[0.045, 0.035, 0.85, 8]} /><Mat c={c.body} /></mesh>))}
    <mesh position={[0, 1.05, 0]}><cylinderGeometry args={[0.03, 0.03, 1.4, 8]} /><Mat c="#5a4630" /></mesh>
  </>);
  if (sp.kind === 'capybara') return (<>
    <Body c={c.body} s={0.85} />
    <mesh position={[0, 0.22, 0.62]} scale={[0.85, 0.8, 1.1]}><sphereGeometry args={[0.26, 16, 12]} /><Mat c={c.body} /></mesh>
    <mesh position={[0, 0.12, 0.86]}><boxGeometry args={[0.24, 0.16, 0.22]} /><Mat c={c.accent ?? c.body} /></mesh>
    {[0.15, -0.15].map(x => (<mesh key={x} position={[x, 0.4, 0.55]}><sphereGeometry args={[0.05, 8, 8]} /><Mat c={c.accent ?? '#4a3826'} /></mesh>))}
    <Legs c={c.body} x={0.26} len={0.48} z={0.42} />
  </>);
  return null;
}
function AmazonInner2(sp: Species) {
  const c = sp.colors;
  if (sp.kind === 'anteater') return (<>
    <Body c={c.body} s={0.92} />
    <mesh position={[0, 0.05, 0.95]} rotation={[Math.PI / 2.3, 0, 0]}><cylinderGeometry args={[0.04, 0.11, 0.8, 10]} /><Mat c={c.body} /></mesh>
    <mesh position={[0, 0.3, -0.72]} rotation={[Math.PI / 2.2, 0, 0]}><coneGeometry args={[0.38, 1.1, 12]} /><Mat c={c.accent ?? '#8a7a68'} /></mesh>
    <Legs c={c.body} x={0.24} len={0.6} z={0.45} />
    <mesh position={[0, 0.1, 1.2]}><sphereGeometry args={[0.05, 10, 10]} /><Mat c="#3a2e22" /></mesh>
  </>);
  if (sp.kind === 'tapir') return (<>
    <Body c={c.body} s={0.95} />
    <mesh position={[0, 0.25, 0.72]} rotation={[Math.PI / 2.6, 0, 0]}><cylinderGeometry args={[0.16, 0.22, 0.5, 12]} /><Mat c={c.body} /></mesh>
    {[0.13, -0.13].map(x => (<mesh key={x} position={[x, 0.46, 0.62]}><coneGeometry args={[0.06, 0.14, 8]} /><Mat c={c.accent ?? '#3e3229'} /></mesh>))}
    <Legs c={c.body} x={0.27} len={0.58} z={0.45} />
  </>);
  if (sp.kind === 'monkey') return (<>
    <mesh scale={[0.8, 1.05, 0.85]} position={[0, 0.35, 0]}><sphereGeometry args={[0.34, 18, 14]} /><Mat c={c.body} /></mesh>
    <Head c={c.belly ?? c.body} p={[0, 0.78, 0.22]} s={0.19} />
    <mesh position={[0, 0.74, 0.4]}><sphereGeometry args={[0.11, 12, 10]} /><Mat c={c.accent ?? '#b88a5e'} /></mesh>
    {[0.3, -0.3].map(x => (<mesh key={x} position={[x, 0.6, 0.32]} rotation={[0, 0, x > 0 ? -0.7 : 0.7]}><cylinderGeometry args={[0.04, 0.03, 0.7, 8]} /><Mat c={c.body} /></mesh>))}
    <mesh position={[0, 0.22, -0.5]} rotation={[0.9, 0, 0]}><cylinderGeometry args={[0.025, 0.04, 0.95, 8]} /><Mat c={c.body} /></mesh>
    <mesh position={[0, 0.15, -0.8]}><torusGeometry args={[0.16, 0.025, 8, 16]} /><Mat c={c.body} /></mesh>
  </>);
  if (sp.kind === 'toucan' || sp.kind === 'macaw') return (<>
    <mesh scale={[0.75, 0.95, 1.15]}><sphereGeometry args={[0.36, 18, 14]} /><Mat c={c.body} /></mesh>
    <Head c={c.body} p={[0, 0.38, 0.34]} s={0.2} />
    {sp.kind === 'toucan' ? (
      <mesh position={[0, 0.34, 0.72]} rotation={[Math.PI / 2.15, 0, 0]}><coneGeometry args={[0.13, 0.62, 12]} /><Mat c={c.accent ?? '#f5a623'} /></mesh>
    ) : (<>
      <mesh position={[0, 0.36, 0.6]} rotation={[Math.PI / 2.2, 0, 0]}><coneGeometry args={[0.09, 0.4, 10]} /><Mat c={c.accent ?? '#e8e0d0'} /></mesh>
      <mesh position={[0, 0.05, -0.62]} rotation={[-Math.PI / 2.4, 0, 0]}><boxGeometry args={[0.22, 0.05, 0.85]} /><Mat c={c.body} /></mesh>
    </>)}
    <mesh position={[0, -0.42, 0]}><cylinderGeometry args={[0.03, 0.03, 0.35, 8]} /><Mat c="#5a4630" /></mesh>
    <mesh position={[0, 0.08, -0.42]} rotation={[Math.PI / 2.3, 0, 0]}><boxGeometry args={[0.5, 0.03, 0.45]} /><Mat c={c.body} /></mesh>
  </>);
  return null;
}
function AmazonInner3(sp: Species) {
  const c = sp.colors;
  if (sp.kind === 'snake') return (<>
    <mesh position={[0.25, 0.1, -0.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.12, 0.16, 0.9, 12]} /><Mat c={c.body} /></mesh>
    <mesh position={[0, 0.1, 0.15]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.14, 0.19, 1.15, 12]} /><Mat c={c.body} /></mesh>
    <mesh position={[0, 0.3, 0.78]} rotation={[-0.5, 0, 0]}><cylinderGeometry args={[0.09, 0.13, 0.45, 12]} /><Mat c={c.body} /></mesh>
    <Head c={c.body} p={[0, 0.5, 0.95]} s={0.17} />
    <mesh position={[0, 0.46, 1.18]}><boxGeometry args={[0.03, 0.02, 0.3]} /><Mat c="#d84838" /></mesh>
    <mesh position={[0.22, 0.16, 0.3]}><sphereGeometry args={[0.13, 12, 10]} /><Mat c={c.accent ?? '#2e4420'} /></mesh>
  </>);
  if (sp.kind === 'frog') return (<>
    <mesh scale={[1.1, 0.65, 1]} position={[0, 0.12, 0]}><sphereGeometry args={[0.26, 18, 14]} /><Mat c={c.body} /></mesh>
    {[0.14, -0.14].map(x => (<mesh key={x} position={[x, 0.32, 0.16]}><sphereGeometry args={[0.07, 10, 10]} /><Mat c="#1c1c22" /></mesh>))}
    {[0.22, -0.22].map(x => (<mesh key={x} position={[x, 0.08, -0.25]} rotation={[0, 0, x > 0 ? 0.8 : -0.8]}><cylinderGeometry args={[0.035, 0.025, 0.4, 8]} /><Mat c={c.accent ?? c.body} /></mesh>))}
    <mesh position={[0, 0.1, 0.32]}><sphereGeometry args={[0.1, 12, 10]} /><Mat c={c.belly ?? '#f5a623'} /></mesh>
  </>);
  if (sp.kind === 'dolphin') return (<>
    <mesh scale={[0.7, 0.75, 1.6]}><sphereGeometry args={[0.4, 20, 16]} /><Mat c={c.body} /></mesh>
    <mesh position={[0, 0.05, 0.78]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.16, 0.45, 12]} /><Mat c={c.body} /></mesh>
    <mesh position={[0, 0.38, 0.1]}><coneGeometry args={[0.12, 0.35, 8]} /><Mat c={c.accent ?? c.body} /></mesh>
    <mesh position={[0, 0.02, -0.72]} rotation={[Math.PI / 2.2, 0, 0]}><boxGeometry args={[0.55, 0.05, 0.3]} /><Mat c={c.body} /></mesh>
    {[0.3, -0.3].map(x => (<mesh key={x} position={[x, -0.18, 0.35]} rotation={[0, 0, x > 0 ? 0.7 : -0.7]}><boxGeometry args={[0.3, 0.04, 0.16]} /><Mat c={c.body} /></mesh>))}
  </>);
  if (sp.kind === 'caiman') return (<>
    <mesh scale={[0.85, 0.5, 1.5]}><sphereGeometry args={[0.42, 18, 14]} /><Mat c={c.body} /></mesh>
    <mesh position={[0, 0.18, 0.62]}><boxGeometry args={[0.34, 0.16, 0.55]} /><Mat c={c.body} /></mesh>
    <mesh position={[0, 0.3, 0.62]}><boxGeometry args={[0.24, 0.1, 0.5]} /><Mat c={c.accent ?? '#48542f'} /></mesh>
    {[0.14, -0.14].map(x => (<mesh key={x} position={[x, 0.32, 0.55]}><sphereGeometry args={[0.05, 8, 8]} /><Mat c="#e8c832" /></mesh>))}
    <mesh position={[0, 0.14, -0.95]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.12, 1.0, 10]} /><Mat c={c.body} /></mesh>
    {[0.3, -0.3].map(x => [0.4, -0.4].map(z => (
      <mesh key={`${x}${z}`} position={[x, -0.05, z]} rotation={[0, 0, x > 0 ? 0.8 : -0.8]}><cylinderGeometry args={[0.045, 0.035, 0.35, 8]} /><Mat c={c.body} /></mesh>
    )))}
  </>);
  return null;
}

export default function AnimalModel({ sp, onSelect, active, onSize }: { sp: Species; onSelect?: (s: Species) => void; active?: boolean; onSize?: (size: THREE.Vector3) => void }) {
  const g = useRef<THREE.Group>(null!)
  const c = sp.colors;
  const phase = sp.id.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const t = clock.elapsedTime + phase * 0.37;
    if (sp.kind === 'dolphin') {
      g.current.position.y = Math.sin(t * 1.6) * 0.12;
      g.current.rotation.x = Math.sin(t * 1.6) * 0.18;
    } else if (sp.kind === 'snake') {
      g.current.rotation.y = Math.sin(t * 0.5) * 0.12;
    } else if (sp.kind === 'scorpion') {
      g.current.rotation.y = Math.sin(t * 0.8) * 0.2;
    } else {
      g.current.rotation.y = Math.sin(t * 0.35) * 0.05;
    }
    // articulated idle life: head scans, tail swishes, ears flick occasionally
    const parts = partRegistry.get(sp.id);
    if (parts) {
      parts.get('head')?.forEach(head => {
        head.rotation.y = Math.sin(t * 0.45) * 0.32;
        head.rotation.x = Math.sin(t * 0.31 + 1.2) * 0.14 - 0.04;
      });
      parts.get('tail')?.forEach(tail => { tail.rotation.y = Math.sin(t * 1.15) * 0.38; });
      const earLz = Math.max(0, Math.sin(t * 0.9)) * 0.22 * (Math.sin(t * 0.23) > 0.6 ? 1 : 0.15);
      parts.get('earL')?.forEach(earL => { earL.rotation.z = earLz; });
      const earRz = -Math.max(0, Math.sin(t * 0.8 + 2)) * 0.22 * (Math.sin(t * 0.19 + 3) > 0.6 ? 1 : 0.15);
      parts.get('earR')?.forEach(earR => { earR.rotation.z = earRz; });
    }
  });
  const click = (e: any) => { e.stopPropagation(); onSelect?.(sp); };

  const procedural: React.ReactNode =
    SaharaInner(sp) ?? SaharaInner2(sp) ?? AmazonInner(sp) ?? AmazonInner2(sp) ?? AmazonInner3(sp) ?? <Body c={c.body} />;
  const inner: React.ReactNode = (
    <LODModel asset={sketchfabAssetForSpecies(sp.id)} onSize={onSize}>
      {procedural}
    </LODModel>
  );

  return (
    <group ref={g}
      onClick={click}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; }}>
      {inner}
      <mesh><sphereGeometry args={[1.05, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      {active && (
        <mesh position={[0, -0.55, 0]} rotation={[Math.PI / 2, 0, 0]}><ringGeometry args={[0.55, 0.68, 32]} /><meshBasicMaterial color="#e8c87a" transparent opacity={0.9} side={THREE.DoubleSide} /></mesh>
      )}
      {active && (
        <Html center position={[0, 1.35, 0]} zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(6,12,24,.88)', border: '1px solid rgba(232,200,122,.55)', color: '#f5e8c8', padding: '3px 10px', borderRadius: 99, fontSize: 12, fontFamily: 'Space Grotesk', whiteSpace: 'nowrap', letterSpacing: 0.6 }}>{sp.common}</div>
        </Html>
      )}
    </group>
  );
}
