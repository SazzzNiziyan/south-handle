import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const panelBlue = '#1d4191';
const hullMat = { color: '#d7dde6', metalness: 0.75, roughness: 0.35 } as const;
const darkMat = { color: '#2b3444', metalness: 0.7, roughness: 0.45 } as const;

/* ---- International Space Station: truss, modules, truss-mounted solar arrays ---- */
export function ISSModel({ scale = 1 }: { scale?: number }) {
  const beacon = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => { if (beacon.current) (beacon.current.material as THREE.MeshBasicMaterial).opacity = Math.sin(clock.elapsedTime * 4) > 0 ? 1 : 0.12; });
  return (
    <group scale={scale}>
      {/* main truss */}
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 7.6, 8]} /><meshStandardMaterial {...darkMat} /></mesh>
      {/* pressurised modules along centre */}
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.34, 0.34, 3.4, 16]} /><meshStandardMaterial {...hullMat} /></mesh>
      <mesh position={[1.9, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.3, 0.3, 1.5, 14]} /><meshStandardMaterial color="#e8ecf2" metalness={0.6} roughness={0.4} /></mesh>
      <mesh position={[-1.9, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.3, 0.3, 1.5, 14]} /><meshStandardMaterial color="#cdd6e2" metalness={0.6} roughness={0.4} /></mesh>
      <mesh position={[0, 0.42, 0]}><sphereGeometry args={[0.22, 14, 14]} /><meshStandardMaterial color="#9fb6d8" metalness={0.4} roughness={0.25} /></mesh>
      {/* solar array wings (4 pairs) */}
      {[-3.1, 3.1].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {[0.85, -0.85].map((y) => (
            <group key={y} position={[0, y, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.045, 0.045, 1.1, 6]} /><meshStandardMaterial {...darkMat} /></mesh>
              <mesh position={[0, Math.sign(y) * 0.95, 0]}><boxGeometry args={[1.5, 1.55, 0.03]} /><meshStandardMaterial color={panelBlue} metalness={0.65} roughness={0.3} /></mesh>
            </group>
          ))}
        </group>
      ))}
      {/* radiators */}
      {[1.1, -1.1].map((z) => (
        <mesh key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]}><boxGeometry args={[1.1, 0.02, 0.5]} /><meshStandardMaterial color="#eef2f8" metalness={0.3} roughness={0.6} /></mesh>
      ))}
      <mesh ref={beacon} position={[0, 0.55, 0]}><sphereGeometry args={[0.07, 8, 8]} /><meshBasicMaterial color="#ff5544" transparent /></mesh>
    </group>
  );
}

/* ---- Hubble: silver telescope tube, aperture door, two solar wings ---- */
export function HubbleModel({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.42, 0.42, 2.2, 20]} /><meshStandardMaterial color="#cfd6df" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[1.15, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.44, 0.44, 0.16, 20]} /><meshStandardMaterial {...darkMat} /></mesh>
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.5, 0.4, 0.5]} /><meshStandardMaterial color="#aeb9c6" metalness={0.7} roughness={0.4} /></mesh>
      {[1.5, -1.5].map((x) => (
        <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[1.7, 0.55, 0.03]} /><meshStandardMaterial color="#25467e" metalness={0.6} roughness={0.35} /></mesh>
      ))}
      <mesh position={[0, -0.55, 0]}><coneGeometry args={[0.3, 0.4, 14]} /><meshStandardMaterial color="#e8ecf2" metalness={0.7} roughness={0.35} /></mesh>
    </group>
  );
}

/* ---- generic satellite: bus + panels + dish ---- */
export function GenericSat({ scale = 1, color = '#d7dde6' }: { scale?: number; color?: string }) {
  return (
    <group scale={scale}>
      <mesh><boxGeometry args={[0.7, 0.7, 0.9]} /><meshStandardMaterial color={color} metalness={0.75} roughness={0.35} /></mesh>
      {[1.05, -1.05].map((x) => (
        <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[1.5, 0.7, 0.03]} /><meshStandardMaterial color="#1d3a78" metalness={0.65} roughness={0.3} /></mesh>
      ))}
      <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 3, 0, 0]}><coneGeometry args={[0.42, 0.35, 16, 1, true]} /><meshStandardMaterial color="#eef2f8" metalness={0.5} roughness={0.4} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, -0.5, 0]}><cylinderGeometry args={[0.08, 0.16, 0.35, 10]} /><meshStandardMaterial {...darkMat} /></mesh>
    </group>
  );
}

/* ---- JWST: hexagonal gold mirror + silver sunshield ---- */
export function JWSTModel({ scale = 1 }: { scale?: number }) {
  const hexes = [];
  for (let i = 0; i < 18; i++) {
    const ring = i === 0 ? [0, 0] : null;
    void ring;
  }
  const positions: [number, number][] = [[0, 0]];
  const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  dirs.forEach(([dx, dy]) => positions.push([dx * 0.92, dy * 0.92]));
  dirs.forEach(([dx, dy]) => positions.push([dx * 1.84, dy * 0.92 * (dx !== 0 ? 1 : 1)]));
  return (
    <group scale={scale} rotation={[0.5, 0.3, 0]}>
      {positions.slice(0, 18).map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.48, 0.48, 0.06, 6]} />
          <meshStandardMaterial color="#e8b64c" metalness={0.95} roughness={0.18} />
        </mesh>
      ))}
      <mesh position={[0, 0, -0.5]}><boxGeometry args={[4.4, 2.6, 0.04]} /><meshStandardMaterial color="#c8cfda" metalness={0.85} roughness={0.3} /></mesh>
      <mesh position={[0, 0, -0.72]} rotation={[0.12, 0, 0]}><boxGeometry args={[4.8, 3, 0.03]} /><meshStandardMaterial color="#9aa5b5" metalness={0.8} roughness={0.4} /></mesh>
      <mesh position={[0, 0, 0.75]}><cylinderGeometry args={[0.12, 0.12, 1, 8]} /><meshStandardMaterial {...darkMat} /></mesh>
    </group>
  );
}

/* ---- XSS Aurora: fictional alien exploration vessel (forward = +Z) ---- */
export function ShipModel({ scale = 1 }: { scale?: number }) {
  const ring = useRef<THREE.Mesh>(null!);
  const beaconR = useRef<THREE.Mesh>(null!);
  const beaconL = useRef<THREE.Mesh>(null!);
  const engine = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ring.current) ring.current.rotation.z = t * 0.9;
    if (beaconR.current) (beaconR.current.material as THREE.MeshBasicMaterial).opacity = Math.sin(t * 5) > 0.4 ? 1 : 0.08;
    if (beaconL.current) (beaconL.current.material as THREE.MeshBasicMaterial).opacity = Math.sin(t * 5 + Math.PI) > 0.4 ? 1 : 0.08;
    if (engine.current) { const s = 1 + Math.sin(t * 9) * 0.18; engine.current.scale.set(s, s, 1.4); }
  });
  return (
    <group scale={scale}>
      {/* main hull — elongated teardrop along Z */}
      <mesh scale={[0.62, 0.5, 1.7]}><sphereGeometry args={[1, 24, 18]} /><meshStandardMaterial color="#b9c6d4" metalness={0.9} roughness={0.28} /></mesh>
      {/* canopy */}
      <mesh position={[0, 0.3, 1.15]} scale={[0.42, 0.3, 0.62]}><sphereGeometry args={[1, 20, 14]} /><meshStandardMaterial color="#16283e" metalness={0.4} roughness={0.08} /></mesh>
      {/* rotating sensor ring */}
      <mesh ref={ring} position={[0, 0, 0.35]} rotation={[0, 0, 0]}><torusGeometry args={[0.78, 0.055, 10, 36]} /><meshStandardMaterial color="#7fd4c9" metalness={0.85} roughness={0.25} emissive="#1d5a52" emissiveIntensity={0.7} /></mesh>
      {/* side fins */}
      {[0.62, -0.62].map((x) => (
        <mesh key={x} position={[x, -0.05, -0.9]} rotation={[0, x > 0 ? -0.35 : 0.35, x > 0 ? -0.18 : 0.18]}><boxGeometry args={[0.85, 0.05, 0.55]} /><meshStandardMaterial color="#8fa5ba" metalness={0.85} roughness={0.32} /></mesh>
      ))}
      {/* twin engine nacelles */}
      {[0.34, -0.34].map((x) => (
        <group key={x} position={[x, -0.08, -1.25]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.17, 0.21, 0.85, 14]} /><meshStandardMaterial color="#6d7f92" metalness={0.9} roughness={0.3} /></mesh>
          <mesh ref={x > 0 ? engine : undefined} position={[0, 0, -0.46]}><sphereGeometry args={[0.13, 12, 12]} /><meshBasicMaterial color="#7fe8ff" /></mesh>
        </group>
      ))}
      {/* belly sensor dome + beacons */}
      <mesh position={[0, -0.42, 0.3]}><sphereGeometry args={[0.24, 14, 12]} /><meshStandardMaterial color="#274156" metalness={0.6} roughness={0.2} emissive="#0d3a4a" emissiveIntensity={0.5} /></mesh>
      <mesh ref={beaconR} position={[0.95, 0.05, -0.95]}><sphereGeometry args={[0.075, 8, 8]} /><meshBasicMaterial color="#ff6655" transparent /></mesh>
      <mesh ref={beaconL} position={[-0.95, 0.05, -0.95]}><sphereGeometry args={[0.075, 8, 8]} /><meshBasicMaterial color="#66ffaa" transparent /></mesh>
      <mesh position={[0, 0.52, -0.5]}><coneGeometry args={[0.09, 0.42, 10]} /><meshStandardMaterial color="#7fd4c9" metalness={0.8} roughness={0.3} emissive="#134a42" emissiveIntensity={0.6} /></mesh>
    </group>
  );
}
