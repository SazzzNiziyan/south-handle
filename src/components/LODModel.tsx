import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { SketchfabAsset } from '../data/sketchfabAssets';

/* Progressive LOD wrapper:
   - The lightweight representation (procedural fallback passed as children)
     renders instantly.
   - When the camera comes within `asset.lodDistance`, the optimized GLB is
     requested in the background (useGLTF cache + Suspense boundary inside).
   - When it arrives, the GLB cross-swaps in (normalized: grounded, centred,
     scaled to targetHeight) while the fallback unmounts.
   - Beyond lodDistance × 1.25 (hysteresis), the fallback returns and the
     GLB scene is disposed to release GPU memory.
   - Any load error falls back to the procedural model permanently for that
     asset — the scene never blanks. */

function normalizeScene(scene: THREE.Object3D, asset: SketchfabAsset) {
  scene.traverse(o => {
    if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });
  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  box.getSize(size);
  const center = new THREE.Vector3();
  box.getCenter(center);
  // fitMode 'width' for flat assets (giant water lily): scale by footprint
  // diameter instead of height, which is near-zero for a flat pad.
  // 'length' = longest horizontal axis (dolphin is Z-long, monitor is X-long)
  const fitH = asset.fitMode === 'width' ? Math.max(size.x, size.z) : asset.fitMode === 'length' ? Math.max(size.x, size.z) : size.y;
  const h = Math.max(0.001, fitH);
  const s = asset.targetHeight / h;
  scene.scale.setScalar(s);
  scene.position.set(-center.x * s, -box.min.y * s, -center.z * s);
  scene.rotation.y = asset.rotationY ?? 0;
  return scene;
}

/* Some Sketchfab exports ship KHR_materials_unlit (perfectly flat, no light
   response) — convert those materials to lit PBR so models receive sun,
   shadows and IBL like everything else in the scene. */
function relightUnlit(scene: THREE.Object3D) {
  scene.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const convert = (m: THREE.Material) => {
      const mat = m as THREE.MeshBasicMaterial & { map?: THREE.Texture | null };
      if (!('isMeshBasicMaterial' in mat) || !mat.isMeshBasicMaterial) return m;
      // NB: clone shares materials with the useGLTF cache — never dispose the
      // source material here; the new PBR material is owned by this clone.
      return new THREE.MeshStandardMaterial({
        color: mat.color?.clone() ?? new THREE.Color('#ffffff'),
        map: mat.map ?? null,
        roughness: 0.9,
        metalness: 0.0,
        envMapIntensity: 0.6,
        side: mat.side,
        transparent: mat.transparent,
        opacity: mat.opacity,
      });
    };
    if (Array.isArray(mesh.material)) mesh.material = mesh.material.map(convert);
    else if (mesh.material) mesh.material = convert(mesh.material);
  });
}

function GLBContent({ asset }: { asset: SketchfabAsset }) {
  const { scene } = useGLTF(asset.glbPath);
  const prepared = useMemo(() => {
    const clone = scene.clone(true);
    relightUnlit(clone);
    normalizeScene(clone, asset);
    return clone;
  }, [scene, asset]);
  useEffect(() => {
    return () => {
      prepared.traverse(o => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach(m => {
            const std = m as THREE.MeshStandardMaterial;
            std.map?.dispose(); std.bumpMap?.dispose(); std.roughnessMap?.dispose(); std.metalnessMap?.dispose();
            m.dispose();
          });
        }
      });
    };
  }, [prepared]);
  return <primitive object={prepared} />;
}

class GLBErrorBoundary extends React.Component<{ children: React.ReactNode; fallback: React.ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  render() { return this.state.err ? this.props.fallback : this.props.children; }
}

export default function LODModel({ asset, children }: { asset: SketchfabAsset | undefined; children: React.ReactNode }) {
  const camera = useThree(s => s.camera);
  const group = useRef<THREE.Group>(null!);
  const [near, setNear] = useState(false);
  const nearRef = useRef(false);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    if (!asset || !group.current) return;
    group.current.getWorldPosition(tmp);
    const d = camera.position.distanceTo(tmp);
    const enter = asset.lodDistance;
    const exit = asset.lodDistance * 1.25;
    if (!nearRef.current && d < enter) { nearRef.current = true; setNear(true); }
    else if (nearRef.current && d > exit) { nearRef.current = false; setNear(false); }
  });

  if (!asset) return <>{children}</>;

  return (
    <group ref={group}>
      {near ? (
        <GLBErrorBoundary fallback={<>{children}</>}>
          <Suspense fallback={<>{children}</>}>
            <GLBContent asset={asset} />
          </Suspense>
        </GLBErrorBoundary>
      ) : (
        <>{children}</>
      )}
    </group>
  );
}
