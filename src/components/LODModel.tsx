import React, { Suspense, useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { SketchfabAsset } from '../data/sketchfabAssets';

/* Single-model wrapper (distance-based LOD switching removed 2026-12-15):
   - When a registry asset exists, the subject ALWAYS renders its one
     selected GLB — close, medium, or far. There is no low/medium/high-poly
     tier system and no camera-distance model replacement anywhere.
   - While the GLB streams in, nothing is rendered for that subject (no
     procedural placeholder); useGLTF preloads at module scope below.
   - `children` (procedural fallback) renders ONLY when the subject has no
     registered GLB asset at all, or if the GLB fails to load (error state,
     never a distance decision).
   - Normalization (grounded, centred, targetHeight/fitMode scale, shadows,
     unlit->PBR conversion) and GPU disposal on unmount are unchanged. */

/* Bone-aware world box: Box3.setFromObject uses bind-pose geometry bounds,
   which mis-measures skinned models (jaguar rendered ~2.7x oversized).
   SkinnedMesh.computeBoundingBox() accounts for bone transforms. */
function skinnedAwareBox(scene: THREE.Object3D): THREE.Box3 {
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const skinned = mesh as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh && typeof skinned.computeBoundingBox === 'function') {
      skinned.computeBoundingBox();
      if (skinned.boundingBox && !skinned.boundingBox.isEmpty()) {
        tmp.copy(skinned.boundingBox).applyMatrix4(mesh.matrixWorld);
        box.union(tmp);
        return;
      }
    }
    mesh.geometry.computeBoundingBox();
    if (mesh.geometry.boundingBox && !mesh.geometry.boundingBox.isEmpty()) {
      tmp.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
      box.union(tmp);
    }
  });
  return box;
}

function normalizeScene(scene: THREE.Object3D, asset: SketchfabAsset) {
  scene.traverse(o => {
    if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });
  const box = skinnedAwareBox(scene);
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

function GLBContent({ asset, onSize }: { asset: SketchfabAsset; onSize?: (size: THREE.Vector3) => void }) {
  const { scene } = useGLTF(asset.glbPath);
  const prepared = useMemo(() => {
    // SkeletonUtils.clone deep-clones bones/skeleton properly; plain
    // Object3D.clone shares the skeleton, corrupting skinned models
    // (jaguar chunks rendered displaced/giant in-scene).
    const clone = skeletonClone(scene);
    relightUnlit(clone);
    normalizeScene(clone, asset);
    return clone;
  }, [scene, asset]);
  // Report the normalized (fitted) bounding-box size so callers can frame
  // cameras from the model's actual dimensions (60% occupancy fitting).
  useEffect(() => {
    if (!onSize) return;
    const box = skinnedAwareBox(prepared);
    onSize(box.getSize(new THREE.Vector3()));
  }, [prepared, onSize]);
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

export default function LODModel({ asset, children, onSize }: { asset: SketchfabAsset | undefined; children: React.ReactNode; onSize?: (size: THREE.Vector3) => void }) {
  useEffect(() => {
    if (asset) useGLTF.preload(asset.glbPath);
  }, [asset]);

  if (!asset) return <>{children}</>;

  // One model at every distance: GLB always; nothing while it loads;
  // procedural children only if loading actually errors.
  return (
    <GLBErrorBoundary fallback={<>{children}</>}>
      <Suspense fallback={null}>
        <GLBContent asset={asset} onSize={onSize} />
      </Suspense>
    </GLBErrorBoundary>
  );
}
