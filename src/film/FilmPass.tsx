import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getFilmSettings, subscribeFilmSettings } from './store';
import { blurFrag, brightFrag, compositeFrag, fullscreenVert } from './shaders';
import { effectiveDensity, type FilmSettings } from './settings';

/* One manual post pass per canvas (no @react-three/postprocessing dependency):
   scene → RT(multisampled, HalfFloat) → bright-pass separable blur ×2
   (halation + flare sources) → single composite shader → screen, where ACES
   tone mapping + sRGB are applied in-shader (renderer tone mapping is forced
   off while the pass is mounted, so bypassing restores the exact original
   direct render). When master is off the pass renders the scene directly. */

const n01 = (v: number) => THREE.MathUtils.clamp(v / 100, 0, 1);
const col3 = (hex: string, out: THREE.Color) => out.set(hex).convertSRGBToLinear();

function makeRT(w: number, h: number, samples: number) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: true, stencilBuffer: false, samples,
  });
  rt.texture.colorSpace = THREE.NoColorSpace;
  return rt;
}
function makeQuad(frag: string, uniforms: Record<string, THREE.IUniform>) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: fullscreenVert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false,
  });
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { scene, cam, mat, mesh };
}
type Quad = ReturnType<typeof makeQuad>;
interface PassState {
  sceneRT: THREE.WebGLRenderTarget;
  blurA: THREE.WebGLRenderTarget; blurB: THREE.WebGLRenderTarget;
  bright: Quad; blur: Quad; comp: Quad;
}
/* Dispose every GPU resource owned by a PassState. Called on unmount AND
   when a resize rebuild replaces the state — previously the rebuild path
   overwrote state.current without disposing, leaking full-res HalfFloat
   RTs on every resize/orientation change. */
function disposePassState(s: PassState) {
  [s.sceneRT, s.blurA, s.blurB].forEach(rt => rt.dispose());
  [s.bright, s.blur, s.comp].forEach(q => { q.mesh.geometry.dispose(); q.mat.dispose(); });
}

export default function FilmPass() {
  const gl = useThree(s => s.gl);
  const scene = useThree(s => s.scene);
  const camera = useThree(s => s.camera);
  const size = useThree(s => s.size);
  const viewportDpr = useThree(s => s.viewport.dpr);
  const state = useRef<PassState | null>(null);

  /* Fog bridge: capture the scene's original fog once, then MUTATE one
     reusable fog instance from the Haze/Fog controls (effective densities,
     so Global Density applies here too). No per-event allocations; master
     off (or negligible boost) restores the original fog object exactly. */
  const fogOrig = useRef<{ fog: THREE.Fog | THREE.FogExp2 | null; captured: boolean }>({ fog: null, captured: false });
  const fogLive = useRef<THREE.Fog | THREE.FogExp2 | null>(null);
  useEffect(() => {
    if (!fogOrig.current.captured) {
      fogOrig.current = { fog: (scene.fog as THREE.Fog | THREE.FogExp2 | null) ?? null, captured: true };
    }
    const apply = () => {
      const s = getFilmSettings();
      // Parent may replace scene.fog after capture (e.g. Sahara day/night
      // toggles <fog args>): re-capture so we scale/restore the CURRENT fog,
      // not a stale object.
      if (scene.fog && scene.fog !== fogOrig.current.fog && scene.fog !== fogLive.current) {
        fogOrig.current = { fog: scene.fog as THREE.Fog | THREE.FogExp2, captured: true };
      }
      const orig = fogOrig.current.fog;
      if (!s.master || !orig) { if (orig) scene.fog = orig; fogLive.current = null; return; }
      const effHaze = s.haze.on ? effectiveDensity(s, 'haze') : 0;
      const effFog = s.fog.on ? effectiveDensity(s, 'fog') : 0;
      const boost = (s.haze.on ? n01(effHaze) * (0.4 + n01(s.haze.depth)) * 0.9 : 0)
        + (s.fog.on ? n01(effFog) * (1.1 - n01(s.fog.distance) * 0.85) : 0);
      if (boost <= 0.001) { scene.fog = orig; fogLive.current = null; return; }
      const hex = effFog >= effHaze ? s.fog.color : s.haze.color;
      if (orig instanceof THREE.FogExp2) {
        let f = fogLive.current as THREE.FogExp2 | null;
        if (!f || !(f instanceof THREE.FogExp2)) { f = new THREE.FogExp2(new THREE.Color(hex), 0); fogLive.current = f; }
        f.color.set(hex);
        f.density = orig.density * (0.35 + boost * 2.2);
        scene.fog = f;
      } else {
        let f = fogLive.current as THREE.Fog | null;
        if (!f || !(f instanceof THREE.Fog)) { f = new THREE.Fog(new THREE.Color(hex), orig.near, orig.far); fogLive.current = f; }
        const range = Math.max(1, orig.far - orig.near);
        const pull = THREE.MathUtils.clamp(boost * 0.55, 0, 0.92);
        f.color.set(hex);
        f.near = orig.near;
        f.far = orig.far - range * pull;
        scene.fog = f;
      }
    };
    apply();
    let raf = 0;
    const unsub = subscribeFilmSettings(() => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { raf = 0; apply(); });
    });
    return () => { unsub(); if (raf) cancelAnimationFrame(raf); };
  }, [scene]);

  const built = useMemo(() => {
    if (state.current) disposePassState(state.current);
    const dpr = Math.min(viewportDpr || 1, 2);
    const w = Math.max(2, Math.floor(size.width * dpr));
    const h = Math.max(2, Math.floor(size.height * dpr));
    // Blur chain runs at quarter resolution: halation/flare are soft glows,
    // full-res blur passes were ~4 extra full-frame renders for no visible gain.
    const bw = Math.max(2, Math.floor(w / 4)), bh = Math.max(2, Math.floor(h / 4));
    const samples = gl.capabilities.isWebGL2 ? 4 : 0;
    const sceneRT = makeRT(w, h, samples);
    const blurA = makeRT(bw, bh, 0); blurA.depthBuffer = false;
    const blurB = makeRT(bw, bh, 0); blurB.depthBuffer = false;
    const bright = makeQuad(brightFrag, { tDiffuse: { value: null }, uThreshold: { value: 0.7 } });
    const blur = makeQuad(blurFrag, {
      tDiffuse: { value: null },
      uTexel: { value: new THREE.Vector2(1 / bw, 1 / bh) },
      uDir: { value: new THREE.Vector2(1, 0) },
    });
    const comp = makeQuad(compositeFrag, {
      tDiffuse: { value: null }, tHalation: { value: null }, tFlareBlur: { value: null },
      uResolution: { value: new THREE.Vector2(w, h) }, uTime: { value: 0 }, uExposure: { value: 1 },
      uGrainOn: { value: 0 }, uGrainDensity: { value: 0 }, uGrainSize: { value: 0 }, uGrainSpeed: { value: 0 }, uGrainIntensity: { value: 0 },
      uHazeOn: { value: 0 }, uHazeStrength: { value: 0 }, uHazeColor: { value: new THREE.Color() },
      uFogOn: { value: 0 }, uFogStrength: { value: 0 }, uFogHeight: { value: 0 }, uFogColor: { value: new THREE.Color() },
      uHalOn: { value: 0 }, uHalIntensity: { value: 0 }, uHalRadius: { value: 0 }, uHalColor: { value: new THREE.Color() },
      uDistOn: { value: 0 }, uDistAmount: { value: 0 }, uDistType: { value: 0 }, uCA: { value: 0 },
      uFlareOn: { value: 0 }, uFlareIntensity: { value: 0 }, uFlareThreshold: { value: 0 }, uFlareSize: { value: 0 }, uFlareColor: { value: new THREE.Color() },
      uVigOn: { value: 0 }, uVigIntensity: { value: 0 }, uVigSize: { value: 0 }, uVigSmooth: { value: 0 }, uVigRound: { value: 0 },
    });
    state.current = { sceneRT, blurA, blurB, bright, blur, comp };
    return state.current;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, viewportDpr]);
  void built;

  useEffect(() => {
    const prevRT = gl.toneMapping;
    const prevOut = gl.outputColorSpace;
    const prevExposure = gl.toneMappingExposure;
    let lastMaster: boolean | null = null;
    const syncRenderer = () => {
      const master = getFilmSettings().master;
      // Only touch renderer state when master actually flips — slider drags
      // must never trigger program recompilation.
      if (master === lastMaster) return;
      lastMaster = master;
      if (master) {
        gl.toneMapping = THREE.NoToneMapping;
        gl.outputColorSpace = THREE.LinearSRGBColorSpace;
      } else {
        gl.toneMapping = prevRT;
        gl.outputColorSpace = prevOut;
      }
      // three.js keys programs by toneMapping/outputColorSpace, so existing
      // materials recompile automatically on the next (master-flip) frame.
    };
    syncRenderer();
    const unsub = subscribeFilmSettings(syncRenderer);
    return () => {
      unsub();
      gl.toneMapping = prevRT;
      gl.outputColorSpace = prevOut;
      gl.toneMappingExposure = prevExposure;
      const s = state.current;
      if (s) disposePassState(s);
      state.current = null;
    };
  }, [gl]);

  useFrame(rootState => {
    const s = state.current;
    const settings: FilmSettings = getFilmSettings();
    if (!s || !settings.master) { gl.render(scene, camera); return; }
    const g = n01(settings.global);
    const u = s.comp.mat.uniforms;
    u.uTime.value = rootState.clock.elapsedTime;
    u.uResolution.value.set(gl.domElement.width, gl.domElement.height);
    // Exposure is captured from the canvas config (1.04–1.10 per scene) and
    // applied exactly once in-shader — Global Intensity never dims the scene.
    u.uExposure.value = (gl as THREE.WebGLRenderer & { toneMappingExposure?: number }).toneMappingExposure ?? 1;
    const gr = settings.grain;
    u.uGrainOn.value = gr.on ? 1 : 0;
    u.uGrainDensity.value = n01(effectiveDensity(settings, 'grain')); u.uGrainSize.value = n01(gr.size);
    u.uGrainSpeed.value = n01(gr.speed); u.uGrainIntensity.value = n01(gr.intensity) * g;
    const hz = settings.haze;
    u.uHazeOn.value = hz.on ? 1 : 0;
    u.uHazeStrength.value = (n01(effectiveDensity(settings, 'haze')) * 0.55 + n01(hz.intensity) * 0.7) * (0.35 + n01(hz.depth) * 0.85) * g;
    col3(hz.color, u.uHazeColor.value as THREE.Color);
    const fg = settings.fog;
    u.uFogOn.value = fg.on ? 1 : 0;
    u.uFogStrength.value = (n01(effectiveDensity(settings, 'fog')) * 0.55 + n01(fg.intensity) * 0.7) * (1.1 - n01(fg.distance) * 0.5) * g;
    u.uFogHeight.value = 1 - n01(fg.height);
    col3(fg.color, u.uFogColor.value as THREE.Color);
    const hal = settings.halation;
    u.uHalOn.value = hal.on ? 1 : 0;
    u.uHalIntensity.value = n01(hal.intensity) * g;
    u.uHalRadius.value = 0.35 + n01(hal.radius);
    col3(hal.color, u.uHalColor.value as THREE.Color);
    s.bright.mat.uniforms.uThreshold.value = n01(hal.threshold) * 1.4;
    const di = settings.distortion;
    u.uDistOn.value = di.on ? 1 : 0;
    u.uDistAmount.value = n01(di.amount) * 0.35 * g;
    u.uDistType.value = di.type === 'pincushion' ? 1 : 0;
    u.uCA.value = n01(di.chromatic) * g;
    const fl = settings.flare;
    u.uFlareOn.value = fl.on ? 1 : 0;
    u.uFlareIntensity.value = n01(fl.intensity) * g;
    u.uFlareThreshold.value = n01(fl.threshold) * 1.5;
    u.uFlareSize.value = n01(fl.size);
    col3(fl.color, u.uFlareColor.value as THREE.Color);
    const vi = settings.vignette;
    u.uVigOn.value = vi.on ? 1 : 0;
    u.uVigIntensity.value = n01(vi.intensity) * g;
    u.uVigSize.value = n01(vi.size); u.uVigSmooth.value = n01(vi.smoothness); u.uVigRound.value = n01(vi.roundness);

    try {
    gl.setRenderTarget(s.sceneRT);
    gl.render(scene, camera);
    const needBlur = hal.on || fl.on;
    if (needBlur) {
      s.bright.mat.uniforms.tDiffuse.value = s.sceneRT.texture;
      gl.setRenderTarget(s.blurA);
      gl.render(s.bright.scene, s.bright.cam);
      const bu = s.blur.mat.uniforms;
      bu.uTexel.value.set(1 / Math.max(1, s.blurA.width), 1 / Math.max(1, s.blurA.height));
      for (let i = 0; i < 2; i++) {
        bu.tDiffuse.value = s.blurA.texture; bu.uDir.value.set(1, 0);
        gl.setRenderTarget(s.blurB); gl.render(s.blur.scene, s.blur.cam);
        bu.tDiffuse.value = s.blurB.texture; bu.uDir.value.set(0, 1);
        gl.setRenderTarget(s.blurA); gl.render(s.blur.scene, s.blur.cam);
      }
    }
    u.tDiffuse.value = s.sceneRT.texture;
    u.tHalation.value = needBlur ? s.blurA.texture : s.sceneRT.texture;
    u.tFlareBlur.value = needBlur ? s.blurA.texture : s.sceneRT.texture;
    gl.setRenderTarget(null);
    gl.render(s.comp.scene, s.comp.cam);
    } catch (err) {
      // Fail safe: never leave the canvas blank because of the film pass.
      if (typeof console !== 'undefined') console.warn('[FilmPass] falling back to direct render', err);
      gl.setRenderTarget(null);
      gl.render(scene, camera);
    }
  }, 1);

  return null;
}