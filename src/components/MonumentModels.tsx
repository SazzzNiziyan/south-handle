import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { stoneTextures } from './textures'

/* Bespoke procedural reconstructions per monument (no licensed GLB assets
   exist in this repo). Each builder uses real architectural devices —
   lathe profiles for domes/minaret caps, extruded arches/pishtaqs,
   instanced jharokhas, finials and crenellations — with procedural stone/
   marble PBR textures and full cast/receive shadows. Honest simplified
   reconstructions: recognisable silhouettes and proportions, not surveys. */

type MatKind = 'sandstone' | 'marble' | 'redSandstone' | 'granite' | 'sand';
function Stone({ kind, color, rough = 0.82 }: { kind: MatKind; color?: string; rough?: number }) {
  const tex = useMemo(() => stoneTextures(kind, 2), [kind]);
  return <meshStandardMaterial map={tex.map} bumpMap={tex.bump} bumpScale={0.5} color={color} roughness={rough} metalness={0.03} />;
}
function lathePts(pts: [number, number][]) {
  return pts.map(([x, y]) => new THREE.Vector2(Math.max(0.001, x), y));
}

/* ---------- Taj Mahal: plinth, drum, onion dome, 4 minarets, pool ---------- */
function Taj() {
  const dome = useMemo(() => lathePts([[0.62, 0], [1.05, 0.18], [1.18, 0.62], [1.08, 1.15], [0.78, 1.62], [0.42, 1.95], [0.16, 2.14], [0.02, 2.22]]), []);
  return (
    <group>
      <mesh position={[0, 0.14, 0]} receiveShadow><boxGeometry args={[5.2, 0.28, 5.2]} /><Stone kind="marble" /></mesh>
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow><boxGeometry args={[2.3, 1.42, 2.3]} /><Stone kind="marble" /></mesh>
      <mesh position={[0, 1.62, 0]} castShadow><cylinderGeometry args={[1.18, 1.24, 0.34, 24]} /><Stone kind="marble" color="#e8e0cc" /></mesh>
      <mesh position={[0, 1.78, 0]} castShadow><latheGeometry args={[dome, 28]} /><Stone kind="marble" rough={0.55} /></mesh>
      <mesh position={[0, 4.02, 0]}><coneGeometry args={[0.09, 0.42, 10]} /><meshStandardMaterial color="#c8a83a" metalness={0.85} roughness={0.3} /></mesh>
      <mesh position={[0, 0.95, 1.17]} castShadow><boxGeometry args={[1.34, 1.9, 0.08]} /><Stone kind="marble" color="#e4dac6" /></mesh>
      <mesh position={[0, 0.92, 1.22]}><boxGeometry args={[0.66, 1.5, 0.04]} /><meshStandardMaterial color="#33261c" roughness={0.9} /></mesh>
      {([1.95, -1.95] as number[]).map(x => ([1.95, -1.95] as number[]).map(z => (
        <group key={`${x}${z}`} position={[x, 0.28, z]}>
          <mesh position={[0, 1.7, 0]} castShadow><cylinderGeometry args={[0.15, 0.2, 3.4, 12]} /><Stone kind="marble" /></mesh>
          <mesh position={[0, 2.62, 0]}><cylinderGeometry args={[0.3, 0.26, 0.18, 12]} /><Stone kind="marble" color="#e8e0cc" /></mesh>
          <mesh position={[0, 3.55, 0]} castShadow><sphereGeometry args={[0.27, 16, 12]} /><Stone kind="marble" rough={0.55} /></mesh>
          <mesh position={[0, 3.9, 0]}><coneGeometry args={[0.06, 0.3, 8]} /><meshStandardMaterial color="#c8a83a" metalness={0.85} roughness={0.3} /></mesh>
        </group>
      )))}
      <mesh position={[0, 0.3, 3.4]} receiveShadow><boxGeometry args={[1.1, 0.1, 2.2]} /><meshStandardMaterial color="#2e7ea8" roughness={0.15} metalness={0.1} /></mesh>
      <mesh position={[-1.7, 0.3, 3.3]} receiveShadow><boxGeometry args={[1.5, 0.12, 1.9]} /><meshStandardMaterial color="#3d6e32" roughness={1} /></mesh>
      <mesh position={[1.7, 0.3, 3.3]} receiveShadow><boxGeometry args={[1.5, 0.12, 1.9]} /><meshStandardMaterial color="#3d6e32" roughness={1} /></mesh>
    </group>
  );
}
/* ---------- India Gate / Gateway of India: true extruded arch ---------- */
function ArchMonument({ stone }: { stone: MatKind }) {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1.65, 0); s.lineTo(1.65, 0); s.lineTo(1.65, 3.1); s.lineTo(-1.65, 3.1); s.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-0.62, 0); hole.lineTo(-0.62, 1.75);
    hole.absarc(0, 1.75, 0.62, Math.PI, 0, true);
    hole.lineTo(0.62, 0); hole.closePath();
    s.holes.push(hole);
    return new THREE.ExtrudeGeometry(s, { depth: 0.85, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
  }, []);
  return (
    <group>
      <mesh position={[0, 0, -0.42]} geometry={geo} castShadow receiveShadow><Stone kind={stone} /></mesh>
      <mesh position={[0, 3.32, 0]} castShadow><boxGeometry args={[3.55, 0.44, 1.0]} /><Stone kind={stone} color="#d8cbb2" /></mesh>
      <mesh position={[0, 3.72, 0]} castShadow><boxGeometry args={[2.0, 0.36, 0.8]} /><Stone kind={stone} /></mesh>
      <mesh position={[0, 0.16, 0]} receiveShadow><boxGeometry args={[4.3, 0.32, 1.6]} /><Stone kind="granite" /></mesh>
      <mesh position={[0, 2.35, 0.47]}><boxGeometry args={[1.1, 0.34, 0.04]} /><meshStandardMaterial color="#4a3a28" roughness={0.7} metalness={0.2} /></mesh>
      <mesh position={[0, 3.98, 0]} castShadow><sphereGeometry args={[0.34, 16, 12]} /><Stone kind={stone} color="#e0d2b6" /></mesh>
    </group>
  );
}

/* ---------- Qutub Minar: tapering shaft, ribbed rings, balcony, cap ---------- */
function QutubMinar() {
  return (
    <group>
      <mesh position={[0, 0.18, 0]} receiveShadow><boxGeometry args={[2.1, 0.36, 2.1]} /><Stone kind="redSandstone" /></mesh>
      <mesh position={[0, 1.95, 0]} castShadow receiveShadow><cylinderGeometry args={[0.52, 0.78, 3.2, 24]} /><Stone kind="redSandstone" /></mesh>
      {[1.25, 2.35, 3.35].map((y, i) => (
        <group key={y}>
          <mesh position={[0, y, 0]}><torusGeometry args={[0.76 - i * 0.11, 0.055, 8, 28]} /><Stone kind="sandstone" color="#e0cca4" /></mesh>
          <mesh position={[0, y + 0.42, 0]} castShadow><cylinderGeometry args={[0.72 - i * 0.11, 0.72 - i * 0.11, 0.16, 24]} /><Stone kind="sandstone" /></mesh>
        </group>
      ))}
      <mesh position={[0, 4.05, 0]} castShadow><cylinderGeometry args={[0.34, 0.44, 0.75, 18]} /><Stone kind="redSandstone" /></mesh>
      <mesh position={[0, 4.62, 0]} castShadow><coneGeometry args={[0.4, 0.62, 18]} /><Stone kind="sandstone" color="#d8c8a8" /></mesh>
      <mesh position={[0, 5.02, 0]}><sphereGeometry args={[0.09, 10, 8]} /><meshStandardMaterial color="#c8a83a" metalness={0.85} roughness={0.3} /></mesh>
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <mesh key={i} position={[Math.cos(a) * 0.84, 2.1, Math.sin(a) * 0.84]} castShadow><boxGeometry args={[0.09, 0.42, 0.09]} /><Stone kind="sandstone" /></mesh>;
      })}
    </group>
  );
}

/* ---------- Humayun's Tomb / Imambara: double dome on drum, chhatris ---------- */
function DomeTomb({ kind }: { kind: MatKind }) {
  const dome = useMemo(() => lathePts([[0.55, 0], [0.92, 0.16], [1.02, 0.55], [0.92, 1.0], [0.66, 1.4], [0.36, 1.68], [0.14, 1.86], [0.02, 1.92]]), []);
  return (
    <group>
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow><boxGeometry args={[2.3, 1.7, 2.3]} /><Stone kind="redSandstone" /></mesh>
      <mesh position={[0, 0.9, 1.17]} castShadow><boxGeometry args={[1.4, 1.8, 0.08]} /><Stone kind="marble" color="#efe6d4" /></mesh>
      <mesh position={[0, 0.88, 1.22]}><boxGeometry args={[0.68, 1.5, 0.04]} /><meshStandardMaterial color="#33261c" roughness={0.9} /></mesh>
      <mesh position={[0, 1.86, 0]} castShadow><cylinderGeometry args={[1.0, 1.08, 0.32, 24]} /><Stone kind="marble" /></mesh>
      <mesh position={[0, 2.0, 0]} castShadow><latheGeometry args={[dome, 26]} /><Stone kind="marble" rough={0.6} /></mesh>
      <mesh position={[0, 3.98, 0]}><coneGeometry args={[0.08, 0.4, 10]} /><meshStandardMaterial color="#c8a83a" metalness={0.85} roughness={0.3} /></mesh>
      {([1.02, -1.02] as number[]).map(x => (
        <group key={x} position={[x, 1.7, 0]}>
          <mesh castShadow><cylinderGeometry args={[0.11, 0.14, 1.05, 10]} /><Stone kind={kind} /></mesh>
          <mesh position={[0, 0.62, 0]} castShadow><sphereGeometry args={[0.3, 14, 10]} /><Stone kind={kind} color="#e8dcc2" /></mesh>
          <mesh position={[0, 0.92, 0]}><coneGeometry args={[0.05, 0.24, 8]} /><meshStandardMaterial color="#c8a83a" metalness={0.8} roughness={0.35} /></mesh>
        </group>
      ))}
      <mesh position={[0, 0.12, 2.6]} receiveShadow><boxGeometry args={[3.4, 0.14, 1.6]} /><Stone kind="sandstone" /></mesh>
    </group>
  );
}
/* ---------- Lotus Temple: nine petal shells around a core ---------- */
function Lotus() {
  const petal = useMemo(() => lathePts([[0.02, 0], [0.3, 0.25], [0.46, 0.8], [0.44, 1.35], [0.3, 1.8], [0.1, 2.05], [0.02, 2.12]]), []);
  return (
    <group>
      <mesh position={[0, 0.1, 0]} receiveShadow><cylinderGeometry args={[2.2, 2.5, 0.2, 27]} /><Stone kind="granite" /></mesh>
      <mesh position={[0, 0.62, 0]} castShadow><cylinderGeometry args={[0.95, 1.2, 1.05, 18]} /><Stone kind="marble" color="#e8dcc4" /></mesh>
      {Array.from({ length: 9 }).map((_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 1.02, 0.95, Math.sin(a) * 1.02]} rotation={[0, -a + Math.PI / 2, 0]}>
            <group rotation={[0.42, 0, 0]} position={[0, 0, 0.28]}>
              <mesh castShadow><latheGeometry args={[petal, 14]} /><Stone kind="marble" rough={0.5} /></mesh>
            </group>
          </group>
        );
      })}
      <mesh position={[0, 2.6, 0]} castShadow><sphereGeometry args={[0.5, 18, 14]} /><Stone kind="marble" rough={0.5} /></mesh>
      {Array.from({ length: 9 }).map((_, i) => {
        const a = (i / 9) * Math.PI * 2 + 0.35;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.9, 0.32, Math.sin(a) * 1.9]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.42, 18]} /><meshStandardMaterial color="#2e7ea8" roughness={0.15} metalness={0.1} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ---------- Hawa Mahal: five-storey screen, instanced jharokhas ---------- */
function HawaMahal() {
  const jarRef = useRef<THREE.InstancedMesh>(null!);
  const jarGeo = useMemo(() => new THREE.BoxGeometry(0.3, 0.44, 0.1), []);
  const jarMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f0d0a0', roughness: 0.8 }), []);
  useFrame(() => {
    if (!jarRef.current) return;
    const m = new THREE.Matrix4();
    let k = 0;
    for (let r = 0; r < 5; r++) for (let cx = 0; cx < 6; cx++) {
      m.makeTranslation(-1.35 + cx * 0.54, 0.85 + r * 0.52, 0.33);
      jarRef.current.setMatrixAt(k++, m);
    }
    jarRef.current.instanceMatrix.needsUpdate = true;
    jarRef.current.castShadow = true;
  });
  return (
    <group>
      <mesh position={[0, 1.5, 0]} castShadow receiveShadow><boxGeometry args={[3.4, 3.0, 0.55]} /><Stone kind="redSandstone" color="#e08a74" /></mesh>
      <instancedMesh ref={jarRef} args={[jarGeo, jarMat, 30]} />
      {([1.55, -1.55] as number[]).map(x => (
        <group key={x} position={[x, 3.0, 0]}>
          <mesh castShadow><cylinderGeometry args={[0.2, 0.24, 0.7, 10]} /><Stone kind="redSandstone" color="#e08a74" /></mesh>
          <mesh position={[0, 0.5, 0]} castShadow><sphereGeometry args={[0.34, 14, 10]} /><Stone kind="redSandstone" color="#eba08a" /></mesh>
        </group>
      ))}
      <mesh position={[0, 3.42, 0]} castShadow><boxGeometry args={[1.6, 0.5, 0.55]} /><Stone kind="redSandstone" color="#e08a74" /></mesh>
      <mesh position={[0, 3.85, 0]} castShadow><sphereGeometry args={[0.4, 14, 10]} /><Stone kind="redSandstone" color="#eba08a" /></mesh>
      <mesh position={[0, 0.3, 0.35]} receiveShadow><boxGeometry args={[3.7, 0.6, 0.9]} /><Stone kind="sandstone" /></mesh>
      <mesh position={[0, 0.95, 0.3]}><boxGeometry args={[0.55, 1.3, 0.06]} /><meshStandardMaterial color="#3a2a1c" roughness={0.9} /></mesh>
    </group>
  );
}
/* ---------- Fort / Palace: ramparts, bastions, merlons ---------- */
function FortPalace({ palace }: { palace?: boolean }) {
  const merlons = useMemo(() => {
    const arr: [number, number][] = [];
    for (let i = -8; i <= 8; i++) { arr.push([i * 0.27, 1.32]); arr.push([i * 0.27, -1.32]); }
    for (let i = -4; i <= 4; i++) { arr.push([2.24, i * 0.27]); arr.push([-2.24, i * 0.27]); }
    return arr;
  }, []);
  return (
    <group>
      <mesh position={[0, 1.05, 0]} castShadow receiveShadow><boxGeometry args={[4.5, 2.1, 2.7]} /><Stone kind="redSandstone" /></mesh>
      <mesh position={[0, 2.22, 0]} castShadow><boxGeometry args={[4.75, 0.28, 2.95]} /><Stone kind="sandstone" /></mesh>
      {merlons.map(([x, z], i) => (
        <mesh key={i} position={[x, 2.48, z]} castShadow><boxGeometry args={[0.16, 0.24, 0.16]} /><Stone kind="redSandstone" /></mesh>
      ))}
      {([2.05, -2.05] as number[]).map(x => ([1.15, -1.15] as number[]).map(z => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh position={[0, 1.15, 0]} castShadow><cylinderGeometry args={[0.4, 0.46, 2.9, 14]} /><Stone kind="redSandstone" /></mesh>
          <mesh position={[0, 2.85, 0]} castShadow><coneGeometry args={[0.52, 0.65, 14]} /><Stone kind="sandstone" color="#d8c0a0" /></mesh>
        </group>
      )))}
      {palace && <>
        <mesh position={[0, 2.65, 0]} castShadow><boxGeometry args={[2.2, 0.7, 1.4]} /><Stone kind="sandstone" color="#e8d0a8" /></mesh>
        <mesh position={[0, 3.2, 0]} castShadow><sphereGeometry args={[0.42, 16, 12]} /><Stone kind="marble" color="#efe2c8" /></mesh>
        <mesh position={[0, 3.65, 0]}><coneGeometry args={[0.07, 0.34, 8]} /><meshStandardMaterial color="#c8a83a" metalness={0.85} roughness={0.3} /></mesh>
      </>}
      <mesh position={[0, 0.85, 1.36]}><boxGeometry args={[0.85, 1.7, 0.06]} /><meshStandardMaterial color="#2e2118" roughness={0.9} /></mesh>
      <mesh position={[0, 1.95, 1.36]}><torusGeometry args={[0.42, 0.06, 8, 20]} /><Stone kind="sandstone" /></mesh>
    </group>
  );
}

/* ---------- CSMT: Gothic station with spires and traceried windows ---------- */
function Station() {
  return (
    <group>
      <mesh position={[0, 1.25, 0]} castShadow receiveShadow><boxGeometry args={[4.4, 2.2, 1.3]} /><Stone kind="sandstone" /></mesh>
      <mesh position={[0, 2.55, 0]} castShadow><boxGeometry args={[3.8, 0.5, 1.45]} /><Stone kind="sandstone" color="#d8c4a0" /></mesh>
      <mesh position={[0, 3.35, 0]} castShadow><coneGeometry args={[0.42, 1.7, 10]} /><Stone kind="sandstone" color="#8a6a3a" /></mesh>
      <mesh position={[0, 4.35, 0]}><sphereGeometry args={[0.12, 10, 8]} /><meshStandardMaterial color="#c8a83a" metalness={0.85} roughness={0.3} /></mesh>
      {([-1.9, -0.65, 0.65, 1.9] as number[]).map(x => (
        <group key={x} position={[x, 2.8, 0]}>
          <mesh castShadow><cylinderGeometry args={[0.14, 0.17, 0.75, 8]} /><Stone kind="sandstone" /></mesh>
          <mesh position={[0, 0.55, 0]} castShadow><coneGeometry args={[0.22, 0.5, 8]} /><Stone kind="sandstone" color="#8a6a3a" /></mesh>
        </group>
      ))}
      {([-1.6, -0.55, 0.55, 1.6] as number[]).map(x => (
        <group key={x} position={[x, 1.45, 0.66]}>
          <mesh><boxGeometry args={[0.42, 0.95, 0.04]} /><meshStandardMaterial color="#3a3f52" roughness={0.25} metalness={0.4} /></mesh>
          <mesh position={[0, 0.62, 0]}><coneGeometry args={[0.26, 0.34, 4]} /><Stone kind="sandstone" color="#d8c4a0" /></mesh>
        </group>
      ))}
      <mesh position={[0, 0.35, 0]} receiveShadow><boxGeometry args={[4.7, 0.7, 1.9]} /><Stone kind="granite" /></mesh>
    </group>
  );
}
/* ---------- Ghats: stepped embankment, lamps, temple silhouettes ---------- */
function Ghat() {
  return (
    <group>
      {[0, 1, 2, 3, 4].map(i => (
        <mesh key={i} position={[0, 0.18 + i * 0.42, 1.15 - i * 0.45]} castShadow receiveShadow><boxGeometry args={[4.6, 0.42, 0.72]} /><Stone kind="sandstone" /></mesh>
      ))}
      <mesh position={[0, 0.22, 2.1]} receiveShadow><boxGeometry args={[4.6, 0.44, 1.5]} /><meshStandardMaterial color="#3a7aa8" roughness={0.15} metalness={0.15} /></mesh>
      {([-1.9, -0.95, 0, 0.95, 1.9] as number[]).map(x => (
        <group key={x} position={[x, 2.28, -0.75]}>
          <mesh castShadow><cylinderGeometry args={[0.09, 0.12, 0.85, 8]} /><Stone kind="sandstone" /></mesh>
          <mesh position={[0, 0.58, 0]}><sphereGeometry args={[0.11, 12, 10]} /><meshBasicMaterial color="#ffb35c" /></mesh>
        </group>
      ))}
      <mesh position={[0, 2.85, -1.0]} castShadow><boxGeometry args={[4.6, 0.3, 0.7]} /><Stone kind="sandstone" /></mesh>
      {([-1.7, 1.7] as number[]).map(x => (
        <group key={x} position={[x, 3.0, -1.0]}>
          <mesh castShadow><cylinderGeometry args={[0.3, 0.38, 0.85, 10]} /><Stone kind="sandstone" color="#e0cba6" /></mesh>
          <mesh position={[0, 0.62, 0]} castShadow><coneGeometry args={[0.36, 0.55, 10]} /><Stone kind="sandstone" color="#c8a83a" /></mesh>
        </group>
      ))}
    </group>
  );
}

/* ---------- Kashi Vishwanath: Nagara shikhara cluster ---------- */
function Temple() {
  const main = useMemo(() => lathePts([[1.05, 0], [0.97, 0.74], [0.71, 1.37], [0.42, 1.85], [0.17, 2.1], [0.02, 2.18]]), []);
  const side = useMemo(() => lathePts([[0.55, 0], [0.51, 0.42], [0.37, 0.78], [0.22, 1.06], [0.09, 1.2], [0.02, 1.25]]), []);
  return (
    <group>
      <mesh position={[0, 0.15, 0]} receiveShadow><boxGeometry args={[3.2, 0.3, 3.2]} /><Stone kind="granite" /></mesh>
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow><boxGeometry args={[2.0, 1.4, 2.0]} /><Stone kind="sandstone" color="#e0cba6" /></mesh>
      <mesh position={[0, 1.55, 0]} castShadow><latheGeometry args={[main, 20]} /><Stone kind="sandstone" color="#e8d4ae" /></mesh>
      {([0.95, -0.95] as number[]).map(x => (
        <mesh key={x} position={[x, 1.55, 0]} castShadow><latheGeometry args={[side, 16]} /><Stone kind="sandstone" color="#dcc49c" /></mesh>
      ))}
      <mesh position={[0, 3.92, 0]}><coneGeometry args={[0.1, 0.5, 10]} /><meshStandardMaterial color="#c8a83a" metalness={0.9} roughness={0.25} /></mesh>
      <mesh position={[0, 4.25, 0]}><sphereGeometry args={[0.09, 10, 8]} /><meshBasicMaterial color="#ffb35c" /></mesh>
      <mesh position={[0, 0.8, 1.02]}><boxGeometry args={[0.62, 1.25, 0.05]} /><meshStandardMaterial color="#2e2118" roughness={0.9} /></mesh>
      <mesh position={[0, 1.5, 1.02]}><torusGeometry args={[0.34, 0.05, 8, 18]} /><meshStandardMaterial color="#c8a83a" metalness={0.7} roughness={0.4} /></mesh>
    </group>
  );
}

export default function MonumentModel({ kind }: { kind: string }) {
  switch (kind) {
    case 'taj': return <Taj />;
    case 'arch': return <ArchMonument stone="sandstone" />;
    case 'gateway': return <ArchMonument stone="granite" />;
    case 'minaret': return <QutubMinar />;
    case 'tomb': return <DomeTomb kind="sandstone" />;
    case 'imambara': return <DomeTomb kind="sandstone" />;
    case 'lotus': return <Lotus />;
    case 'hawa': return <HawaMahal />;
    case 'fort': return <FortPalace />;
    case 'palace': return <FortPalace palace />;
    case 'station': return <Station />;
    case 'ghat': return <Ghat />;
    case 'temple': return <Temple />;
    default: return <Taj />;
  }
}