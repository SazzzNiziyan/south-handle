import React, { Suspense, useCallback, useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useLoader, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as THREE from 'three';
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
      const std = new THREE.MeshStandardMaterial({
        color: mat.color?.clone() ?? new THREE.Color('#ffffff'),
        map: mat.map ?? null,
        // Preserve authored vertex colours (2026-12-16): the columnar cactus
        // carries its green in COLOR_0 over a near-grey atlas — dropping the
        // flag rendered it washed white in the Sahara.
        vertexColors: mat.vertexColors,
        roughness: 0.9,
        metalness: 0.0,
        envMapIntensity: 0.6,
        side: mat.side,
        transparent: mat.transparent,
        opacity: mat.opacity,
      });
      std.userData.__cloneOwned = true;
      return std;
    };
    if (Array.isArray(mesh.material)) mesh.material = mesh.material.map(convert);
    else if (mesh.material) mesh.material = convert(mesh.material);
  });
}

const sharedKtx2Loader = new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.179.0/examples/jsm/libs/basis/');

function GLBContent({ asset, onSize, onLoad, onProgress }: { asset: SketchfabAsset; onSize?: (size: THREE.Vector3) => void; onLoad?: (assetKey: string) => void; onProgress?: (progress: number, assetKey: string) => void }) {
  const gl = useThree(s => s.gl);
  const gltf = useLoader(
    GLTFLoader,
    asset.glbPath,
    (loader: GLTFLoader) => {
      sharedKtx2Loader.detectSupport(gl);
      loader.setKTX2Loader(sharedKtx2Loader);
      loader.setMeshoptDecoder(MeshoptDecoder);
    },
    (event: ProgressEvent<EventTarget>) => {
      const total = event.total > 0 ? event.total : asset.sizeBytes;
      if (onProgress && total > 0 && event.loaded > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / total) * 100)), asset.key);
      }
    }
  );
  const prepared = useMemo(() => {
    const clone = gltf.scene.clone(true);
    relightUnlit(clone);
    normalizeScene(clone, asset);
    return clone;
  }, [gltf, asset]);
  // Report the normalized (fitted) bounding-box size so callers can frame
  // cameras from the model's actual dimensions (60% occupancy fitting).
  useEffect(() => {
    if (!onSize) return;
    const box = new THREE.Box3().setFromObject(prepared);
    onSize(box.getSize(new THREE.Vector3()));
  }, [prepared, onSize]);
  // Notify when the GLB has been processed and is ready to render
  const loadNotified = useRef(false);
  useEffect(() => {
    if (onLoad && !loadNotified.current) {
      loadNotified.current = true;
      onLoad(asset.key);
    }
  }, [prepared, onLoad, asset]);
  /* Ownership contract: scene.clone(true) SHARES geometry, materials and
     textures with the useGLTF cache. Disposing them here (as this cleanup
     previously did) destroys cache GPU buffers that sibling instances and
     the next mount still use — forcing full re-uploads on every view
     re-entry. Only materials created by relightUnlit for THIS clone are
     owned; dispose those (never their shared texture maps). */
  useEffect(() => {
    return () => {
      const owned = new Set<THREE.Material>();
      prepared.traverse((o: THREE.Object3D) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(m => {
          if (m && m.userData.__cloneOwned) owned.add(m);
        });
      });
      owned.forEach(m => m.dispose());
    };
  }, [prepared]);
  return <primitive object={prepared} />;
}

class GLBErrorBoundary extends React.Component<{ children: React.ReactNode; fallback: React.ReactNode; onError?: (error: Error) => void }, { err: boolean; error: Error | null }> {
  state = { err: false, error: null };
  static getDerivedStateFromError(error: Error) { return { err: true, error }; }
  componentDidCatch(error: Error) {
    if (this.props.onError) this.props.onError(error);
  }
  render() { return this.state.err ? this.props.fallback : this.props.children; }
}

export default function LODModel({ asset, children, onSize, onLoad, onError, onProgress }: { asset: SketchfabAsset | undefined; children: React.ReactNode; onSize?: (size: THREE.Vector3) => void; onLoad?: (assetKey: string) => void; onError?: (error: Error) => void; onProgress?: (progress: number, assetKey: string) => void }) {
  useEffect(() => {
    if (asset) useGLTF.preload(asset.glbPath);
  }, [asset]);

  if (!asset) return <>{children}</>;

  // Stable callback references prevent GLBContent's useEffect from
  // re-firing on every parent re-render (which would re-trigger
  // onLoad notifications and cause an infinite update loop).
  const onLoadCallback = useCallback(() => onLoad?.(asset.key), [onLoad, asset]);
  const onProgressCallback = useCallback((p: number) => onProgress?.(p, asset.key), [onProgress, asset]);

  return (
    <GLBErrorBoundary fallback={<>{children}</>} onError={onError}>
      <Suspense fallback={null}>
        <GLBContent asset={asset} onSize={onSize} onLoad={onLoadCallback} onProgress={onProgressCallback} />
      </Suspense>
    </GLBErrorBoundary>
  );
}
