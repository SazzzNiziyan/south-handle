import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/* Simplified, recognisable procedural reconstructions (no licensed GLB assets
   were available for these monuments). Shapes follow each building's defining
   silhouette — Taj dome+minarets, India Gate arch, Qutub tapering shaft,
   Lotus petals, Hawa Mahal lattice screen, CSMT spires, ghat steps...      */

function M({ c, rough = 0.8 }: { c: string; rough?: number }) {
  return <meshStandardMaterial color={c} roughness={rough} metalness={0.05} />
}

function Arch({ c }: { c: string }) {
  const ref = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.5) * 0.001; });
  return (
    <group ref={ref}>
      {([1.3, -1.3] as number[]).map(x => (
        <mesh key={x} position={[x, 1.5, 0]}><boxGeometry args={[0.7, 3, 0.8]} /><M c={c} /></mesh>
      ))}
      <mesh position={[0, 3.15, 0]}><boxGeometry args={[3.3, 0.75, 0.85]} /><M c={c} /></mesh>
      <mesh position={[0, 3.8, 0]}><boxGeometry args={[2.2, 0.55, 0.7]} /><M c={c} /></mesh>
      <mesh position={[0, 2.85, 0.44]}><boxGeometry args={[1.5, 0.5, 0.05]} /><M c="#3a2e22" /></mesh>
      <mesh position={[0, 0.35, 0]}><boxGeometry args={[3.6, 0.7, 1.2]} /><M c="#8a7a68" /></mesh>
    </group>
  );
}
function Fort({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 1.1, 0]}><boxGeometry args={[4.4, 2.2, 2.6]} /><M c={c} /></mesh>
      <mesh position={[0, 2.45, 0]}><boxGeometry args={[4.7, 0.5, 2.9]} /><M c={c} /></mesh>
      {([-2.1, 2.1] as number[]).map(x => (
        <group key={x}>
          <mesh position={[x, 1.5, 1.3]}><cylinderGeometry args={[0.42, 0.42, 3.4, 12]} /><M c={c} /></mesh>
          <mesh position={[x, 3.5, 1.3]}><coneGeometry args={[0.55, 0.7, 12]} /><M c={c} /></mesh>
        </group>
      ))}
      {([0] as number[]).map(() => (
        <mesh key="gate" position={[0, 0.9, 1.32]}><boxGeometry args={[0.8, 1.8, 0.08]} /><M c="#2e2118" /></mesh>
      ))}
      <mesh position={[0, 2.8, 0]}><boxGeometry args={[2.4, 0.9, 1.6]} /><M c={c} /></mesh>
      <mesh position={[0, 3.45, 0]}><sphereGeometry args={[0.5, 16, 12]} /><M c={c} /></mesh>
    </group>
  );
}
function Minaret({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 1.6, 0]}><cylinderGeometry args={[0.62, 0.85, 3.2, 14]} /><M c={c} /></mesh>
      <mesh position={[0, 3.6, 0]}><cylinderGeometry args={[0.45, 0.6, 1.6, 14]} /><M c={c} /></mesh>
      <mesh position={[0, 4.8, 0]}><cylinderGeometry args={[0.3, 0.42, 1.2, 14]} /><M c={c} /></mesh>
      {[1.0, 2.4, 3.9].map(y => (
        <mesh key={y} position={[0, y, 0]}><torusGeometry args={[0.72 - y * 0.09, 0.05, 8, 20]} /><M c="#e8ddc8" /></mesh>
      ))}
      <mesh position={[0, 5.7, 0]}><coneGeometry args={[0.34, 0.6, 14]} /><M c={c} /></mesh>
      <mesh position={[0, 0.15, 0]}><boxGeometry args={[1.8, 0.3, 1.8]} /><M c="#8a7a68" /></mesh>
    </group>
  );
}
function Tomb({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.85, 0]}><boxGeometry args={[2.2, 1.7, 2.2]} /><M c={c} /></mesh>
      <mesh position={[0, 2.15, 0]}><sphereGeometry args={[0.95, 20, 14]} /><M c={c} /></mesh>
      <mesh position={[0, 3.25, 0]}><coneGeometry args={[0.18, 0.5, 10]} /><M c="#c8a83a" /></mesh>
      {([1.45, -1.45] as number[]).map(x => (
        <group key={x}>
          <mesh position={[x, 1.2, 0]}><cylinderGeometry args={[0.14, 0.17, 2.4, 10]} /><M c={c} /></mesh>
          <mesh position={[x, 2.65, 0]}><sphereGeometry args={[0.24, 12, 10]} /><M c={c} /></mesh>
        </group>
      ))}
      <mesh position={[0, 0.9, 1.12]}><boxGeometry args={[0.7, 1.5, 0.06]} /><M c="#3a2e22" /></mesh>
    </group>
  );
}
function Taj({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.15, 0]}><boxGeometry args={[4.6, 0.3, 4.6]} /><M c="#d8cfc0" /></mesh>
      <mesh position={[0, 1.1, 0]}><boxGeometry args={[2.2, 1.9, 2.2]} /><M c={c} /></mesh>
      <mesh position={[0, 2.5, 0]}><sphereGeometry args={[1.15, 24, 18]} /><M c={c} /></mesh>
      <mesh position={[0, 3.85, 0]}><coneGeometry args={[0.16, 0.55, 12]} /><M c="#c8a83a" /></mesh>
      {([1.9, -1.9] as number[]).map(x => (
        <group key={x}>
          <mesh position={[x, 0.15, 1.9]}><cylinderGeometry args={[0.16, 0.2, 3.4, 12]} /><M c={c} /></mesh>
          <mesh position={[x, 3.7, 1.9]}><sphereGeometry args={[0.3, 14, 10]} /><M c={c} /></mesh>
          <mesh position={[x, 0.15, -1.9]}><cylinderGeometry args={[0.16, 0.2, 3.4, 12]} /><M c={c} /></mesh>
          <mesh position={[x, 3.7, -1.9]}><sphereGeometry args={[0.3, 14, 10]} /><M c={c} /></mesh>
        </group>
      ))}
      <mesh position={[0, 1.4, 1.12]}><boxGeometry args={[0.8, 1.8, 0.06]} /><M c="#4a3a2e" /></mesh>
      <mesh position={[0, 0.6, 3.2]}><boxGeometry args={[4.6, 0.12, 1.6]} /><M c="#7ac8a8" /></mesh>
    </group>
  );
}
function Lotus({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[2.1, 2.4, 0.25, 24]} /><M c="#c8c0b0" /></mesh>
      {Array.from({ length: 9 }).map((_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.05, 1.05, Math.sin(a) * 1.05]} rotation={[Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7]}>
            <coneGeometry args={[0.5, 1.9, 8]} /><M c={c} />
          </mesh>
        );
      })}
      <mesh position={[0, 1.5, 0]}><sphereGeometry args={[0.55, 16, 12]} /><M c={c} /></mesh>
      <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.9, 1.1, 0.9, 18]} /><M c={c} /></mesh>
    </group>
  );
}
function Hawa({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 1.5, 0]}><boxGeometry args={[3.4, 3, 0.5]} /><M c={c} /></mesh>
      {[0.5, 1.3, 2.1, 2.9].map(y => (
        <group key={y}>
          {([-1.2, -0.6, 0, 0.6, 1.2] as number[]).map(x => (
            <mesh key={x} position={[x, y + 0.6, 0.28]}><boxGeometry args={[0.34, 0.5, 0.06]} /><M c="#f0d8b0" /></mesh>
          ))}
        </group>
      ))}
      {([-1.6, 1.6] as number[]).map(x => (
        <mesh key={x} position={[x, 3.0, 0]}><sphereGeometry args={[0.4, 14, 10]} /><M c={c} /></mesh>
      ))}
      <mesh position={[0, 3.3, 0]}><boxGeometry args={[1.4, 0.6, 0.5]} /><M c={c} /></mesh>
      <mesh position={[0, 0.3, 0.3]}><boxGeometry args={[3.6, 0.6, 0.7]} /><M c="#9a4a38" /></mesh>
    </group>
  );
}
function Palace({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 1.1, 0]}><boxGeometry args={[4.2, 2.2, 2.2]} /><M c={c} /></mesh>
      <mesh position={[0, 2.5, 0]}><boxGeometry args={[3, 0.9, 1.6]} /><M c={c} /></mesh>
      {([-1.8, 1.8] as number[]).map(x => (
        <group key={x}>
          <mesh position={[x, 1.3, 1]}><cylinderGeometry args={[0.3, 0.34, 2.6, 12]} /><M c={c} /></mesh>
          <mesh position={[x, 2.85, 1]}><coneGeometry args={[0.42, 0.55, 12]} /><M c={c} /></mesh>
        </group>
      ))}
      <mesh position={[0, 3.1, 0]}><sphereGeometry args={[0.45, 14, 10]} /><M c={c} /></mesh>
      <mesh position={[0, 0.85, 1.12]}><boxGeometry args={[0.9, 1.7, 0.06]} /><M c="#25455a" /></mesh>
    </group>
  );
}
function Station({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 1.4, 0]}><boxGeometry args={[4.2, 2.4, 1.2]} /><M c={c} /></mesh>
      <mesh position={[0, 2.9, 0]}><boxGeometry args={[3.6, 0.7, 1.3]} /><M c={c} /></mesh>
      <mesh position={[0, 3.6, 0]}><coneGeometry args={[0.35, 1.2, 10]} /><M c="#8a6a3a" /></mesh>
      {([-1.7, -0.6, 0.6, 1.7] as number[]).map(x => (
        <mesh key={x} position={[x, 3.4, 0]}><coneGeometry args={[0.16, 0.6, 8]} /><M c={c} /></mesh>
      ))}
      {([-1.5, -0.5, 0.5, 1.5] as number[]).map(x => (
        <mesh key={x} position={[x, 1.6, 0.62]}><boxGeometry args={[0.45, 0.9, 0.05]} /><M c="#f0d8a0" /></mesh>
      ))}
      <mesh position={[0, 0.5, 0.7]}><boxGeometry args={[4.4, 0.35, 1]} /><M c="#6a5638" /></mesh>
    </group>
  );
}
function Ghat({ c }: { c: string }) {
  return (
    <group>
      {[0, 1, 2, 3, 4].map(i => (
        <mesh key={i} position={[0, 0.18 + i * 0.42, 1.1 - i * 0.45]}><boxGeometry args={[4.4, 0.42, 0.7]} /><M c={c} /></mesh>
      ))}
      <mesh position={[0, 0.25, 2.0]}><boxGeometry args={[4.4, 0.5, 1.4]} /><M c="#4a7a9a" /></mesh>
      {([-1.8, -0.9, 0, 0.9, 1.8] as number[]).map(x => (
        <group key={x}>
          <mesh position={[x, 2.7, -0.6]}><boxGeometry args={[0.25, 0.9, 0.25]} /><M c={c} /></mesh>
          <mesh position={[x, 3.3, -0.6]}><sphereGeometry args={[0.2, 10, 8]} /><meshBasicMaterial color="#ffb35c" /></mesh>
        </group>
      ))}
      <mesh position={[0, 3.1, -0.8]}><boxGeometry args={[4.4, 0.25, 0.5]} /><M c={c} /></mesh>
    </group>
  );
}
function Temple({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.9, 0]}><boxGeometry args={[2.2, 1.8, 2.2]} /><M c={c} /></mesh>
      <mesh position={[0, 2.3, 0]}><cylinderGeometry args={[0.75, 1.05, 1.2, 12]} /><M c={c} /></mesh>
      <mesh position={[0, 3.2, 0]}><cylinderGeometry args={[0.4, 0.75, 0.9, 12]} /><M c={c} /></mesh>
      <mesh position={[0, 3.85, 0]}><coneGeometry args={[0.3, 0.5, 12]} /><M c="#c8a83a" /></mesh>
      <mesh position={[0, 0.85, 1.12]}><boxGeometry args={[0.7, 1.4, 0.06]} /><M c="#2e2118" /></mesh>
      <mesh position={[0, 0.15, 0]}><boxGeometry args={[3, 0.3, 3]} /><M c="#8a7a68" /></mesh>
    </group>
  );
}
function Imambara({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 1.05, 0]}><boxGeometry args={[3.6, 2.1, 2]} /><M c={c} /></mesh>
      <mesh position={[0, 2.5, 0]}><sphereGeometry args={[0.85, 18, 12]} /><M c={c} /></mesh>
      {([1.5, -1.5] as number[]).map(x => (
        <mesh key={x} position={[x, 1.35, 0.8]}><cylinderGeometry args={[0.22, 0.26, 2.7, 10]} /><M c={c} /></mesh>
      ))}
      <mesh position={[0, 3.15, 0]}><coneGeometry args={[0.14, 0.5, 10]} /><M c="#c8a83a" /></mesh>
      <mesh position={[0, 1.1, 1.02]}><boxGeometry args={[0.8, 1.6, 0.06]} /><M c="#3a2e22" /></mesh>
    </group>
  );
}
export default function MonumentModel({ kind }: { kind: string }) {
  switch (kind) {
    case 'arch': return <Arch c="#c8b294" />;
    case 'fort': return <Fort c="#a84838" />;
    case 'minaret': return <Minaret c="#b85a40" />;
    case 'tomb': return <Tomb c="#b84434" />;
    case 'taj': return <Taj c="#f4efe2" />;
    case 'lotus': return <Lotus c="#e8dcc8" />;
    case 'hawa': return <Hawa c="#d87a68" />;
    case 'palace': return <Palace c="#e0c8a8" />;
    case 'station': return <Station c="#a8885a" />;
    case 'ghat': return <Ghat c="#b8a888" />;
    case 'temple': return <Temple c="#d8c8a8" />;
    case 'imambara': return <Imambara c="#c8a888" />;
    default: return <Tomb c="#c8b294" />;
  }
}
