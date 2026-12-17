import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Pause, Play, Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import type { SketchfabAsset } from '../data/sketchfabAssets';

export interface ExplorationInfo {
  name: string;
  latin?: string;
  category: string;
  location: string;
  characteristics: string[];
  sections: { title: string; body: string }[];
}

export interface ExplorationSubject {
  id: string;
  asset?: SketchfabAsset;
  fallback?: React.ReactNode;
  info: ExplorationInfo;
  accent: string;
  environmentPreset?: 'sunset' | 'forest' | 'city';
}

interface LoadingScreenProps {
  label: string;
  progress?: number;
  error?: string | null;
  onRetry?: () => void;
  isVisible?: boolean;
}
function LoadingScreen({ label, progress, error, onRetry, isVisible = true }: LoadingScreenProps) {
  if (!isVisible) return null;
  return (
    <div className="absolute inset-0 z-30 bg-[#04070f] flex flex-col items-center justify-center gap-4 pointer-events-auto px-6">
      <div className="relative w-20 h-20 pointer-events-none">
        <Loader2 className="absolute inset-0 text-amber-300 animate-spin" size={48} style={{ animationDuration: '2s' }} />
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
          <h3 className="font-display text-lg mt-3 text-red-200">Failed to load model</h3>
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

function relightUnlit(scene: THREE.Object3D) {
  scene.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const convert = (m: THREE.Material) => {
      const mat = m as THREE.MeshBasicMaterial & { map?: THREE.Texture | null };
      if (!('isMeshBasicMaterial' in mat) || !mat.isMeshBasicMaterial) return m;
      const std = new THREE.MeshStandardMaterial({
        color: mat.color?.clone() ?? new THREE.Color('#ffffff'),
        map: mat.map ?? null,
        vertexColors: mat.vertexColors,
        roughness: 0.85,
        metalness: 0,
        envMapIntensity: 0.8,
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

function normalizeForStage(scene: THREE.Object3D, asset?: SketchfabAsset) {
  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  box.getSize(size);
  const center = new THREE.Vector3();
  box.getCenter(center);
  const fit = asset?.fitMode === 'width' ? Math.max(size.x, size.z) : Math.max(size.x, size.y, size.z);
  const target = asset?.fitMode === 'width' ? 2.6 : 3.5;
  const s = target / Math.max(0.001, fit);
  scene.scale.setScalar(s);
  scene.position.set(-center.x * s, -box.min.y * s, -center.z * s);
  return scene;
}

interface GLBSubjectProps {
  asset: SketchfabAsset;
  onProgress?: (progress: number) => void;
  onLoad?: () => void;
  onError?: (error: Error) => void;
}

function GLBSubject({ asset, onProgress, onLoad, onError }: GLBSubjectProps) {
  const { scene } = useGLTF(asset.glbPath);

  const prepared = useMemo(() => {
    const clone = scene.clone(true);
    relightUnlit(clone);
    normalizeForStage(clone, asset);
    return clone;
  }, [scene, asset]);

  useEffect(() => {
    if (onLoad) onLoad();
  }, [onLoad]);

  useEffect(() => {
    // Error handling is done via ErrorBoundary in parent
  }, [onError]);

  /* Ownership contract: the clone shares geometry/materials/textures with the useGLTF cache.
     Dispose ONLY the PBR materials this clone created in relightUnlit, never cache geometries or texture maps. */
  useEffect(() => () => {
    const owned = new Set<THREE.Material>();
    prepared.traverse(o => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(m => {
        if (m && m.userData.__cloneOwned) owned.add(m);
      });
    });
    owned.forEach(m => m.dispose());
  }, [prepared]);

  return <primitive object={prepared} />;
}

class SubjectBoundary extends React.Component<{ children: React.ReactNode; fallback: React.ReactNode; onError?: (error: Error) => void }, { err: boolean; error: Error | null }> {
  state = { err: false, error: null };
  static getDerivedStateFromError(error: Error) { return { err: true, error }; }
  componentDidCatch(error: Error) {
    if (this.props.onError) this.props.onError(error);
  }
  render() { return this.state.err ? this.props.fallback : this.props.children; }
}

/** Translucent glass disc with glowing rim rings, tick marks and light pillars. */
function HoloPlatform({ accent }: { accent: string }) {
  const ref = useRef<THREE.Group>(null!);
  const ticks = useMemo(() => Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    const long = i % 4 === 0;
    return { x: Math.cos(a) * 2.42, z: Math.sin(a) * 2.42, ry: -a, len: long ? 0.34 : 0.18, bright: long };
  }), []);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.22; });
  const c = new THREE.Color(accent);
  return (
    <group ref={ref} position={[0, 0, 0]}>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[2.65, 2.85, 0.1, 72]} />
        <meshPhysicalMaterial color="#0b1626" roughness={0.22} metalness={0.1} transparent opacity={0.82} clearcoat={0.7} clearcoatRoughness={0.25} envMapIntensity={1.1} />
      </mesh>
      <mesh position={[0, 0.075, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.5, 72]} />
        <meshBasicMaterial color={c} transparent opacity={0.13} depthWrite={false} />
      </mesh>
      {[2.62, 2.42, 1.72, 0.92].map((r, i) => (
        <mesh key={r} position={[0, 0.085 + i * 0.001, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r - 0.025, r, 96]} />
          <meshBasicMaterial color={c} transparent opacity={i === 0 ? 0.95 : 0.45} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
      {ticks.map((t, i) => (
        <mesh key={i} position={[t.x, 0.088, t.z]} rotation={[-Math.PI / 2, 0, t.ry]}>
          <planeGeometry args={[t.len, 0.035]} />
          <meshBasicMaterial color={c} transparent opacity={t.bright ? 0.9 : 0.4} depthWrite={false} />
        </mesh>
      ))}
      {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map(a => (
        <mesh key={a} position={[Math.cos(a) * 2.62, 0.35, Math.sin(a) * 2.62]}>
          <cylinderGeometry args={[0.012, 0.012, 0.62, 6]} />
          <meshBasicMaterial color={c} transparent opacity={0.65} depthWrite={false} />
        </mesh>
      ))}
      <mesh position={[0, -0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.1, 48]} />
        <meshBasicMaterial color={c} transparent opacity={0.1} depthWrite={false} />
      </mesh>
      <ContactShadows position={[0, 0.09, 0]} opacity={0.62} scale={9} blur={2.6} far={4.5} resolution={1024} color="#000000" />
    </group>
  );
}

/** Inner Canvas component - isolated to avoid Framer Motion unmount conflicts */
function ImmersiveCanvas({ subject, paused, onLoad, onError }: { subject: ExplorationSubject; paused: boolean; onLoad?: () => void; onError?: (error: Error) => void }) {
  return (
    <Canvas
      shadows="soft"
      dpr={[1, 2]}
      camera={{ position: [2.9, 1.75, 3.5], fov: 42, near: 0.1, far: 80 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.06 }}
    >
      <color attach="background" args={['#04070f']} />
      <fogExp2 attach="fog" args={['#04070f', 0.018]} />
      <ambientLight intensity={0.35} color="#dfe9ff" />
      <hemisphereLight args={['#cfe0ff', '#1c140c', 0.5]} />
      <directionalLight
        position={[5, 8, 4]} intensity={2.1} color="#fff1d6" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5}
        shadow-camera-top={6} shadow-camera-bottom={-3} shadow-bias={-0.0004} shadow-normalBias={0.03}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.45} color={subject.accent} />
      <Environment preset={subject.environmentPreset ?? 'city'} resolution={128} background={false} />
      <RotatingSubject subject={subject} paused={paused} onLoad={onLoad} onError={onError} />
      <OrbitControls
        makeDefault enableDamping dampingFactor={0.08}
        minDistance={1.6} maxDistance={11} maxPolarAngle={Math.PI / 1.72}
        target={[0, 0.95, 0]} autoRotate={false}
      />
    </Canvas>
  );
}

function RotatingSubject({ subject, paused, onLoad, onError }: { subject: ExplorationSubject; paused: boolean; onLoad?: () => void; onError?: (error: Error) => void }) {
  const ref = useRef<THREE.Group>(null!);
  useFrame((_, dt) => { if (ref.current && !paused) ref.current.rotation.y += dt * 0.18; });

  return (
    <group ref={ref}>
      <group position={[0, 0.08, 0]}>
        {subject.asset ? (
          <SubjectBoundary fallback={<>{subject.fallback}</>} onError={onError}>
            <Suspense fallback={<>{subject.fallback}</>}>
              <GLBSubject asset={subject.asset} onLoad={onLoad} onError={onError} />
            </Suspense>
          </SubjectBoundary>
        ) : subject.fallback}
      </group>
      <HoloPlatform accent={subject.accent} />
    </group>
  );
}

interface Props {
  subject: ExplorationSubject;
  onClose: () => void;
}

export default function ImmersiveExplorer({ subject, onClose }: Props) {
  const [paused, setPaused] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadKey, setLoadKey] = useState(0);

  const handleLoadComplete = useCallback(() => {
    setIsLoaded(true);
    setLoadError(null);
  }, []);

  const handleLoadError = useCallback((error: Error) => {
    setLoadError(error.message || 'Failed to load model');
    setIsLoaded(false);
  }, []);

  const retryLoad = useCallback(() => {
    setLoadError(null);
    setIsLoaded(false);
    setLoadKey(k => k + 1);
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const { info } = subject;
  const asset = subject.asset;

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.28 }}
      className="fixed inset-0 z-[80] flex flex-col bg-[#04070f] text-slate-100 overflow-hidden"
      role="dialog" aria-modal="true" aria-label={`Immersive exploration: ${info.name}`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,#12233d_0%,#04070f_62%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/50 to-transparent" />

      <div className="relative z-10 flex items-center justify-between gap-3 px-4 md:px-8 pt-4">
        <div className="min-w-0">
          <p className="eyebrow truncate">{info.category} · Immersive exploration</p>
          <p className="text-[11px] text-slate-400 truncate mt-1">{info.location}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setPaused(p => !p)}
            className="glass-soft rounded-full px-3 py-2 text-xs flex items-center gap-1.5 hover:border-amber-300/50"
            aria-label={paused ? 'Resume rotation' : 'Pause rotation'}
          >
            {paused ? <Play size={13} /> : <Pause size={13} />} {paused ? 'Rotate' : 'Pause'}
          </button>
          <button
            onClick={onClose}
            className="glass rounded-full w-11 h-11 flex items-center justify-center hover:border-amber-300/70 hover:text-amber-200 transition"
            aria-label="Close exploration and return to previous environment"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="relative z-10 flex-1 min-h-0 flex flex-col lg:flex-row">
        <aside className="lg:w-[320px] shrink-0 px-4 md:px-6 pt-4 lg:pt-2 pb-2 lg:pb-6 overflow-y-auto order-2 lg:order-1">
          <h2 className="font-display text-3xl md:text-4xl leading-tight text-glow">{info.name}</h2>
          {info.latin && <p className="italic text-slate-300 mt-1">{info.latin}</p>}
          <dl className="mt-5 space-y-2.5 text-sm">
            <div className="bg-white/[0.04] rounded-lg p-3">
              <dt className="text-[10px] uppercase tracking-widest text-slate-400">Geographical location</dt>
              <dd className="mt-1 text-slate-200">{info.location}</dd>
            </div>
            <div className="bg-white/[0.04] rounded-lg p-3">
              <dt className="text-[10px] uppercase tracking-widest text-slate-400">Category</dt>
              <dd className="mt-1 text-slate-200">{info.category}</dd>
            </div>
          </dl>
          <h3 className="eyebrow mt-6 mb-2">Main characteristics</h3>
          <ul className="space-y-2 text-sm text-slate-300 leading-relaxed list-disc pl-5">
            {info.characteristics.map((c, i) => <li key={i}>{c}</li>)}
          </ul>
          <p className="text-[11px] text-slate-500 mt-6 leading-relaxed">
            {asset
              ? <>Detailed model: “{asset.title}” by {asset.creator} on Sketchfab ({asset.license}) — <a href={asset.sourceUrl} target="_blank" rel="noreferrer" className="underline hover:text-amber-200">source</a>. {asset.modifications}</>
              : 'Procedural reconstruction shown — no licence-clean authentic high-detail model is available for this object yet (see docs/asset-attributions.md).'}
          </p>
        </aside>

        <main className="flex-1 min-w-0 min-h-[46vh] lg:min-h-0 relative order-1 lg:order-2">
          <div className="relative w-full h-full">
            {/* Canvas isolated in its own component to prevent unmount conflicts with Framer Motion */}
            <ImmersiveCanvas
              key={loadKey}
              subject={subject}
              paused={paused}
              onLoad={handleLoadComplete}
              onError={handleLoadError}
            />
            <div className="pointer-events-none absolute bottom-3 inset-x-0 flex justify-center">
              <span className="text-[11px] text-slate-300 glass-soft rounded-full px-3 py-1.5">Drag to rotate · Scroll or pinch to zoom · Right-drag to pan</span>
            </div>
            {!asset && (
              <div className="absolute top-3 inset-x-0 flex justify-center pointer-events-none px-3">
                <span className="text-[11px] text-amber-200 glass rounded-full px-3 py-1.5 text-center">Authentic high-detail model missing — showing labelled reconstruction while a licensed model is sourced.</span>
              </div>
            )}
            {/* Loading screen rendered in React DOM layer, not inside Canvas */}
            {!isLoaded && !loadError && asset && (
              <LoadingScreen
                label={`Loading ${subject.info.name}…`}
                error={null}
                onRetry={retryLoad}
                isVisible={!!asset}
              />
            )}
            {loadError && (
              <LoadingScreen
                label={`Failed to load ${subject.info.name}`}
                error={loadError}
                onRetry={retryLoad}
                isVisible={!!asset}
              />
            )}
          </div>
          <div className="pointer-events-none absolute bottom-3 inset-x-0 flex justify-center">
            <span className="text-[11px] text-slate-300 glass-soft rounded-full px-3 py-1.5">Drag to rotate · Scroll or pinch to zoom · Right-drag to pan</span>
          </div>
          {!asset && (
            <div className="absolute top-3 inset-x-0 flex justify-center pointer-events-none px-3">
              <span className="text-[11px] text-amber-200 glass rounded-full px-3 py-1.5 text-center">Authentic high-detail model missing — showing labelled reconstruction while a licensed model is sourced.</span>
            </div>
          )}
        </main>

        <aside className="lg:w-[340px] shrink-0 px-4 md:px-6 pt-2 pb-5 lg:pb-6 overflow-y-auto order-3">
          {info.sections.map(s => (
            <section key={s.title} className="mb-5">
              <h3 className="eyebrow mb-1.5">{s.title}</h3>
              <p className="text-sm leading-relaxed text-slate-300">{s.body}</p>
            </section>
          ))}
        </aside>
      </div>
    </motion.div>
  );
}