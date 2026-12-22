import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Stars, Html, useTexture, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { PLANETS, PLUTO, type Planet } from '../data/planets'
import { ShipModel, ISSModel, HubbleModel, GenericSat, JWSTModel } from './Spacecraft'
import FilmPass from '../film/FilmPass'
import LODModel from './LODModel'
import { sketchfabAsset } from '../data/sketchfabAssets'

const TEX = 'https://raw.githubusercontent.com/jeromeetienne/threex.planets/master/images/';

/* ---------- procedural textures ---------- */
function canvasTexture(w:number,h:number,draw:(c:CanvasRenderingContext2D,w:number,h:number)=>void){
  const cv=document.createElement('canvas'); cv.width=w; cv.height=h;
  const ctx=cv.getContext('2d')!; draw(ctx,w,h);
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; return t;
}
function sunTexture(){
  return canvasTexture(1024,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,h); g.addColorStop(0,'#ffb340'); g.addColorStop(.5,'#ff8a1e'); g.addColorStop(1,'#ff6a00');
    c.fillStyle=g; c.fillRect(0,0,w,h);
    for(let i=0;i<2600;i++){ const x=Math.random()*w,y=Math.random()*h,r=2+Math.random()*22;
      const rg=c.createRadialGradient(x,y,0,x,y,r);
      const warm=Math.random()>.5; rg.addColorStop(0, warm?'rgba(255,230,160,.75)':'rgba(255,110,0,.6)'); rg.addColorStop(1,'rgba(255,120,0,0)');
      c.fillStyle=rg; c.beginPath(); c.arc(x,y,r,0,7); c.fill(); }
    for(let i=0;i<220;i++){ const x=Math.random()*w,y=Math.random()*h,r=1+Math.random()*5; c.fillStyle='rgba(120,40,0,.35)'; c.beginPath(); c.arc(x,y,r,0,7); c.fill(); }
  });
}
function glowTexture(inner='rgba(255,210,120,1)',outer='rgba(255,120,0,0)'){
  return canvasTexture(256,256,(c,w,h)=>{ const g=c.createRadialGradient(128,128,0,128,128,128);
    g.addColorStop(0,inner); g.addColorStop(.25,'rgba(255,170,60,.55)'); g.addColorStop(1,outer);
    c.fillStyle=g; c.fillRect(0,0,w,h); });
}
function plutoTexture(){
  return canvasTexture(1024,512,(c,w,h)=>{
    c.fillStyle='#b59a7d'; c.fillRect(0,0,w,h);
    for(let i=0;i<900;i++){ const x=Math.random()*w,y=Math.random()*h,r=1+Math.random()*14;
      c.fillStyle=`rgba(${140+Math.random()*60|0},${110+Math.random()*45|0},${80+Math.random()*40|0},.5)`; c.beginPath(); c.arc(x,y,r,0,7); c.fill(); }
    // Tombaugh Regio heart
    c.fillStyle='rgba(238,225,205,.95)'; c.beginPath();
    c.moveTo(w*.62,h*.42); c.bezierCurveTo(w*.55,h*.28,w*.42,h*.34,w*.46,h*.46);
    c.bezierCurveTo(w*.5,h*.58,w*.57,h*.66,w*.62,h*.72); c.bezierCurveTo(w*.67,h*.66,w*.74,h*.58,w*.78,h*.46);
    c.bezierCurveTo(w*.82,h*.34,w*.69,h*.28,w*.62,h*.42); c.fill();
  });
}

/* ---------- error boundary for texture failures ---------- */
class TexBoundary extends React.Component<{fallback:React.ReactNode;children:React.ReactNode},{err:boolean}>{
  state={err:false}; static getDerivedStateFromError(){return{err:true}}
  render(){ return this.state.err ? this.props.fallback : this.props.children }
}

/* ---------- mini moons configs ---------- */
const MINI: Record<string,{offset:number;dist:number;size:number;color:string;speed:number;name:string}[]> = {
  earth:[{offset:0,dist:2.3,size:.27,color:'#cfcfcf',speed:.9,name:'Moon'}],
  mars:[{offset:1,dist:1.6,size:.12,color:'#b9a08e',speed:1.6,name:'Phobos'},{offset:3,dist:2.1,size:.1,color:'#cbb9a6',speed:1.1,name:'Deimos'}],
  jupiter:[{offset:0,dist:4.2,size:.32,color:'#e8c96a',speed:.7,name:'Io'},{offset:2,dist:5.1,size:.3,color:'#e8e2d4',speed:.5,name:'Europa'},{offset:4,dist:6.3,size:.46,color:'#cbb59a',speed:.35,name:'Ganymede'},{offset:5.5,dist:7.8,size:.44,color:'#9a8a78',speed:.25,name:'Callisto'}],
  saturn:[{offset:2,dist:5.2,size:.42,color:'#e8c87a',speed:.4,name:'Titan'},{offset:4.5,dist:4.1,size:.17,color:'#f2f6ff',speed:.65,name:'Enceladus'}],
  uranus:[{offset:1,dist:3.4,size:.2,color:'#bcd8d8',speed:.55,name:'Titania'}],
  neptune:[{offset:3,dist:3.2,size:.32,color:'#c9b8a8',speed:.5,name:'Triton'}],
};

/* ---------- satellites orbiting a planet ---------- */
interface SatCfg { id: string; radius: number; speed: number; phase: number; kind: 'iss' | 'hubble' | 'generic'; scale: number; color?: string }
function SatOrbit({ cfg, onSelect, register }: { cfg: SatCfg; onSelect: (id: string) => void; register: (id: string, o: THREE.Object3D | null) => void }) {
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    const a = clock.elapsedTime * cfg.speed + cfg.phase;
    if (g.current) { g.current.position.set(Math.cos(a) * cfg.radius, Math.sin(a * 1.7) * 0.22, Math.sin(a) * cfg.radius); g.current.rotation.y = -a; }
  });
  return (
    <group ref={(o) => { g.current = o as THREE.Group; register(cfg.id, o); }}
      onClick={(e) => { e.stopPropagation(); onSelect(cfg.id); }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; }}>
      {cfg.kind === 'iss' && <ISSModel scale={cfg.scale} />}
      {cfg.kind === 'hubble' && <HubbleModel scale={cfg.scale} />}
      {cfg.kind === 'generic' && <GenericSat scale={cfg.scale} color={cfg.color} />}
      <mesh><sphereGeometry args={[cfg.kind === 'iss' ? 0.62 : 0.42, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  );
}
const EARTH_SATS: SatCfg[] = [
  { id: 'iss', radius: 2.1, speed: 0.55, phase: 0.6, kind: 'iss', scale: 0.11 },
  { id: 'hubble', radius: 2.5, speed: 0.38, phase: 2.8, kind: 'hubble', scale: 0.17 },
  { id: 'gps1', radius: 3.0, speed: 0.22, phase: 4.2, kind: 'generic', scale: 0.12, color: '#d9c9a8' },
  { id: 'earthobs', radius: 3.25, speed: 0.3, phase: 5.3, kind: 'generic', scale: 0.11, color: '#a8d8b9' },
  { id: 'commsat', radius: 3.8, speed: 0.16, phase: 0.3, kind: 'generic', scale: 0.14, color: '#d8c8e8' },
  { id: 'weather1', radius: 4.1, speed: 0.12, phase: 1.4, kind: 'generic', scale: 0.13, color: '#bcd2e8' },
];

/* ---------- planet mesh ---------- */
function TexturedSphere({planet}:{planet:Planet}){
  const mesh=useRef<THREE.Mesh>(null!);
  const loaded = useTexture(planet.texture!) as THREE.Texture;
  useFrame((_,dt)=>{ if(mesh.current) mesh.current.rotation.y += dt*planet.rotationSpeed*0.6; });
  return (
    <mesh ref={mesh} rotation={[0,1.3,0]}>
      <sphereGeometry args={[planet.radius,48,48]} />
      <meshStandardMaterial map={loaded} roughness={planet.id==='earth'?0.75:0.95} metalness={0.02}/>
    </mesh>
  );
}
function CloudLayer({radius}:{radius:number}){
  const tex = useTexture(TEX+'earthcloudmap.jpg') as THREE.Texture;
  const m=useRef<THREE.Mesh>(null!);
  useFrame((_,dt)=>{ if(m.current) m.current.rotation.y += dt*0.05; });
  return <mesh ref={m} scale={1.02}><sphereGeometry args={[radius,48,48]}/><meshStandardMaterial map={tex} transparent opacity={0.5} depthWrite={false}/></mesh>;
}
function PlanetBody({planet,onSat,register,era}:{planet:Planet;onSat:(id:string)=>void;register:(id:string,o:THREE.Object3D|null)=>void;era?:string}){
  const mesh=useRef<THREE.Mesh>(null!);
  const tex = useMemo(()=> planet.id==='pluto'?plutoTexture():null,[planet.id]);
  useFrame((_,dt)=>{ if(mesh.current) mesh.current.rotation.y += dt*planet.rotationSpeed*0.6; });
  return (
    <group>
      {planet.texture ? (
        <Suspense fallback={<mesh ref={mesh}><sphereGeometry args={[planet.radius,48,48]}/><meshStandardMaterial color={planet.color} roughness={0.9}/></mesh>}>
          <TexturedSphere planet={planet}/>
        </Suspense>
      ) : (
        <mesh ref={mesh} rotation={[0,1.3,0]}>
          <sphereGeometry args={[planet.radius,48,48]} />
          {tex ? <meshStandardMaterial map={tex} roughness={0.95}/> : <meshStandardMaterial color={planet.color} roughness={0.9}/>}
        </mesh>
      )}
      {planet.id==='earth' && (
        <TexBoundary fallback={null}><Suspense fallback={null}><CloudLayer radius={planet.radius}/></Suspense></TexBoundary>
      )}
      {planet.id==='earth' && (
        <mesh scale={1.18}><sphereGeometry args={[planet.radius,48,48]}/>
          <meshBasicMaterial color="#4a90e2" transparent opacity={0.10} side={THREE.BackSide} depthWrite={false}/></mesh>
      )}

      {planet.id==='saturn' && <SaturnRings radius={planet.radius} />}
      {(MINI[planet.id]||[]).map(m=> <MiniMoon key={m.name} m={planet.id==='earth'&&era==='dinosaur'?{...m,dist:1.55}:m} base={planet.radius}/>) }
      {planet.id==='earth' && EARTH_SATS.map(c=> <SatOrbit key={c.id} cfg={c} onSelect={onSat} register={register}/>)}
      {planet.id==='mars' && <SatOrbit cfg={{id:'marsorbiter',radius:1.75,speed:0.7,phase:1.2,kind:'generic',scale:0.1,color:'#e8b48a'}} onSelect={onSat} register={register}/>}
    </group>
  );
}
function MiniMoon({m,base}:{m:{offset:number;dist:number;size:number;color:string;speed:number;name:string};base:number}){
  const g=useRef<THREE.Group>(null!);
  useFrame(({clock})=>{ const t=clock.elapsedTime; if(g.current){ const a=t*m.speed+m.offset; g.current.position.set(Math.cos(a)*(base+m.dist), Math.sin(a*1.3)*0.18, Math.sin(a)*(base+m.dist)); }});
  return <group ref={g}><mesh><sphereGeometry args={[m.size,20,20]}/><meshStandardMaterial color={m.color} roughness={0.9}/></mesh></group>;
}
/* ---------- Saturn rings: custom shader (radial bands by radius, sun-scattering tint)
   Particles are water-ice grains — the shader bands (C, B, Cassini Division, A, Encke gap, F)
   are drawn from real ring radii fractions. No solid-metal look: brightness comes from
   forward-scattering toward the Sun, as with Cassini images. ---------- */
const saturnVert = `
varying vec3 vPos; varying vec3 vWorld;
void main(){
  vPos = position;
  vec4 wp = modelMatrix * vec4(position,1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const saturnFrag = `
uniform float uRadius; uniform vec3 uSunDir; uniform float uBoost;
varying vec3 vPos; varying vec3 vWorld;
float hash(float n){ return fract(sin(n)*43758.5453); }
float band(float r, float lo, float hi){ return smoothstep(lo,hi,r)*(1.0-smoothstep(hi,hi+0.015,r)); }
void main(){
  float r = length(vPos.xy) / uRadius; // 1.24 (C inner) .. 2.27 (outer A)
  // fine radial striations from summed sines (Keplerian shear gives the streaked look)
  float streak = 0.82 + 0.18*sin(r*260.0) * sin(r*47.0+1.7);
  float grain  = 0.9 + 0.2*hash(floor(r*900.0));
  vec3 col = vec3(0.0); float alpha = 0.0;
  // C ring: faint, dusty
  float c = band(r,1.24,1.52); col += vec3(0.62,0.58,0.50)*c*0.35; alpha += c*0.35;
  // B ring: brightest, icy
  float b = band(r,1.53,1.95); col += vec3(0.92,0.88,0.76)*b*0.95; alpha += b*0.95;
  // Cassini Division: near-empty gap 1.95-2.03
  float cass = band(r,2.03,2.14); col += vec3(0.80,0.76,0.66)*cass*0.55; alpha += cass*0.55;
  // A ring with Encke gap at ~2.21
  float a = band(r,2.14,2.27) * (1.0 - 0.85*exp(-pow((r-2.215)*160.0,2.0)));
  col += vec3(0.85,0.80,0.68)*a*0.7; alpha += a*0.7;
  // F ring: thin bright thread
  float f = exp(-pow((r-2.45)*220.0,2.0)); col += vec3(0.95,0.92,0.85)*f*0.8; alpha += f*0.8;
  col *= streak * grain;
  // forward scattering: brighten when looking toward the Sun through the rings
  vec3 viewDir = normalize(cameraPosition - vWorld);
  float scatter = pow(max(dot(viewDir, -uSunDir), 0.0), 3.0);
  col *= (0.75 + scatter*1.5) * uBoost;
  // soft radial fades at both edges so the disc never shows a hard rim
  alpha *= smoothstep(1.22,1.30,r) * (1.0 - smoothstep(2.24,2.30,r));
  gl_FragColor = vec4(col, clamp(alpha,0.0,1.0));
}`;

function SaturnRings({ radius }: { radius: number }) {
  const mat = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      uniforms: { uRadius: { value: radius }, uSunDir: { value: new THREE.Vector3(1, 0, 0) }, uBoost: { value: 1.0 } },
      vertexShader: saturnVert, fragmentShader: saturnFrag,
      transparent: true, side: THREE.DoubleSide, depthWrite: false,
    });
    return m;
  }, [radius]);
  const grp = useRef<THREE.Group>(null!);
  const particles = useMemo(() => {
    const N = 2600;
    const pos = new Float32Array(N * 3); const col = new Float32Array(N * 3);
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const rr = radius * (1.3 + Math.pow(Math.random(), 0.7) * 0.95);
      const locked = Math.random() < 0.55;
      const rFin = locked ? radius * (1.55 + Math.random() * 0.38) : rr; // favour dense B ring
      pos[i * 3] = Math.cos(a) * rFin; pos[i * 3 + 1] = (Math.random() - 0.5) * radius * 0.02; pos[i * 3 + 2] = Math.sin(a) * rFin;
      c.setHSL(0.11 + Math.random() * 0.03, 0.18 + Math.random() * 0.2, 0.55 + Math.random() * 0.4);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, [radius]);
  const tmpWorld=useRef(new THREE.Vector3()); const tmpDir=useRef(new THREE.Vector3());
  useEffect(()=>()=>{ mat.dispose(); particles.dispose(); },[mat,particles]);
  useFrame(({ camera }) => {
    if (grp.current) {
      grp.current.getWorldPosition(tmpWorld.current);
      tmpDir.current.copy(tmpWorld.current).multiplyScalar(-1).normalize(); // pointing from planet toward Sun (Sun at origin)
      (mat.uniforms.uSunDir.value as THREE.Vector3).copy(tmpDir.current);
      void camera;
    }
  });
  return (
    <group ref={grp} rotation={[Math.PI / 2.35, 0, 0.25]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 1.22, radius * 2.5, 128, 1]} />
        <primitive object={mat} attach="material" />
      </mesh>
      <points geometry={particles}>
        <pointsMaterial size={radius * 0.045} vertexColors transparent opacity={0.75} sizeAttenuation depthWrite={false} />
      </points>
    </group>
  );
}

function PlanetFallback({planet}:{planet:Planet}){
  const mesh=useRef<THREE.Mesh>(null!);
  useFrame((_,dt)=>{ if(mesh.current) mesh.current.rotation.y+=dt*planet.rotationSpeed*0.6; });
  return <mesh ref={mesh}><sphereGeometry args={[planet.radius,40,40]}/><meshStandardMaterial color={planet.color} roughness={0.9}/></mesh>;
}

function OrbitPath({radius,selected,dwarf}:{radius:number;selected:boolean;dwarf?:boolean}){
  const geo=useMemo(()=>{
    const pts:number[]=[]; for(let i=0;i<=180;i++){ const a=i/180*Math.PI*2; pts.push(Math.cos(a)*radius,0,Math.sin(a)*radius); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3)); return g;
  },[radius]);
  const mat=useMemo(()=>new THREE.LineBasicMaterial({ color: 0x3d5578, transparent:true, opacity:0.55 }),[]);
  useEffect(()=>{ mat.color.set(selected?0xe8c87a: dwarf?0x6a5a44:0x3d5578); mat.opacity=selected?0.85:dwarf?0.4:0.55; },[mat,selected,dwarf]);
  const line=useMemo(()=>new THREE.LineLoop(geo,mat),[geo,mat]);
  useEffect(()=>()=>{ geo.dispose(); },[geo]);
  useEffect(()=>()=>{ mat.dispose(); },[mat]);
  return <primitive object={line}/>;
}

/* ---------- asteroid belt ---------- */
function AsteroidBelt(){
  const ref=useRef<THREE.Group>(null!);
  const mesh=useMemo(()=>{
    const geo=new THREE.DodecahedronGeometry(0.05,0);
    const mat=new THREE.MeshStandardMaterial({color:'#9a8d7d',roughness:1});
    const inst=new THREE.InstancedMesh(geo,mat,1400);
    const d=new THREE.Object3D();
    for(let i=0;i<1400;i++){ const a=Math.random()*Math.PI*2, r=23.5+Math.random()*3.6, y=(Math.random()-0.5)*1.1;
      d.position.set(Math.cos(a)*r,y,Math.sin(a)*r); d.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);
      const s=0.3+Math.random()*0.9; d.scale.set(s,s*(0.6+Math.random()),s); d.updateMatrix(); inst.setMatrixAt(i,d.matrix); }
    inst.instanceMatrix.needsUpdate=true; return inst;
  },[]);
  useEffect(()=>()=>{ mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); mesh.dispose(); },[mesh]);
  useFrame((_,dt)=>{ if(ref.current) ref.current.rotation.y+=dt*0.02; });
  return <group ref={ref}><primitive object={mesh}/></group>;
}

/* ---------- sun ---------- */
function Sun(){
  const tex=useMemo(sunTexture,[]); const glow=useMemo(()=>glowTexture(),[]);
  useEffect(()=>()=>{ tex.dispose(); glow.dispose(); },[tex,glow]);
  const m=useRef<THREE.Mesh>(null!); const s=useRef<THREE.Sprite>(null!);
  useFrame(({clock})=>{ const t=clock.elapsedTime; if(m.current) m.current.rotation.y=t*0.02;
    if(s.current){ const sc=15+Math.sin(t*0.8)*0.7; s.current.scale.set(sc,sc,1);} });
  return (
    <group>
      <mesh ref={m}><sphereGeometry args={[3.4,64,64]}/><meshBasicMaterial map={tex}/></mesh>
      <sprite ref={s} scale={[15,15,1]}><spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending}/></sprite>
      <pointLight intensity={2.6} decay={0} color="#fff2d8"/>
      <Html distanceFactor={70} position={[0,4.6,0]} center style={{pointerEvents:'none'}} zIndexRange={[10,0]}>
        <div style={{color:'#ffd9a0',fontSize:13,letterSpacing:3,fontFamily:'Space Grotesk',textShadow:'0 0 12px #000'}}>SUN</div>
      </Html>
    </group>
  );
}

/* ---------- exploration spaceship ---------- */
const SHIP_ROUTE = ['mars', 'jupiter', 'saturn', 'venus', 'earth', 'neptune', 'mercury', 'uranus'];
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _bezA = new THREE.Vector3(), _bezB = new THREE.Vector3(), _approach = new THREE.Vector3();
function quadBezier(out: THREE.Vector3, a: THREE.Vector3, c: THREE.Vector3, b: THREE.Vector3, t: number) {
  const u = 1 - t;
  out.set(0, 0, 0).addScaledVector(a, u * u).addScaledVector(c, 2 * u * t).addScaledVector(b, t * t);
  return out;
}
function ExplorationShip({ bodies, paused, registerShip, onApproach }: {
  bodies: Map<string, THREE.Object3D>; paused: boolean;
  registerShip: (o: THREE.Object3D | null) => void; onApproach: (name: string) => void;
}) {
  const g = useRef<THREE.Group>(null!);
  const leg = useRef({ targetIdx: 0, t: 0, dur: 10, dwell: 0, from: new THREE.Vector3(10, 3, 15), control: new THREE.Vector3(), notified: false, started: false });
  const trailPts = useRef<THREE.Vector3[]>([]);
  const trail = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(90 * 3), 3));
    const cols = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) { const f = (i / 89) ** 2; cols[i * 3] = 0.15 * f; cols[i * 3 + 1] = 0.75 * f; cols[i * 3 + 2] = 0.85 * f; }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.setDrawRange(0, 0);
    const mat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    return new THREE.Line(geo, mat);
  }, []);
  useEffect(()=>()=>{ trail.geometry.dispose(); (trail.material as THREE.Material).dispose(); },[trail]);
  const newLeg = (cur: THREE.Vector3, approach: THREE.Vector3) => {
    const L = leg.current;
    L.from.copy(cur);
    L.control.copy(cur).add(approach).multiplyScalar(0.5);
    L.control.y += cur.distanceTo(approach) * 0.16 + 2;
    L.dur = THREE.MathUtils.clamp(cur.distanceTo(approach) / 6.5, 7, 17);
    L.t = 0; L.dwell = 0; L.notified = false; L.started = true;
  };
  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const grp = g.current; if (!grp) return;
    const L = leg.current;
    const targetId = SHIP_ROUTE[L.targetIdx % SHIP_ROUTE.length];
    const planet = [...PLANETS, PLUTO].find(p => p.id === targetId)!;
    const tobj = bodies.get(targetId);
    if (!tobj) return;
    tobj.getWorldPosition(_v1);
    const outward = _v3.copy(_v1).setY(0).normalize();
    const approach = _approach.copy(_v1).addScaledVector(outward, planet.radius + 2.4); approach.y = _v1.y + planet.radius * 0.7;
    if (!L.started) newLeg(grp.position, approach);
    const speedScale = paused ? 0 : 1;
    if (L.t < 1) {
      L.t = Math.min(1, L.t + (dt * speedScale) / L.dur);
      const t = L.t * L.t * (3 - 2 * L.t);
      const pos = quadBezier(_bezA, L.from, L.control, approach, t);
      const ahead = quadBezier(_bezB, L.from, L.control, approach, Math.min(1, t + 0.02));
      grp.position.copy(pos);
      if (ahead.distanceTo(pos) > 0.001) grp.lookAt(ahead);
      if (t > 0.8 && !L.notified) { L.notified = true; onApproach(planet.name); }
      if (L.t >= 1) { L.dwell = 0; }
    } else {
      // cinematic orbit around the visited planet
      L.dwell += dt * speedScale;
      const a = state.clock.elapsedTime * 0.45;
      const r = planet.radius + 2.4;
      _v2.set(_v1.x + Math.cos(a) * r, _v1.y + planet.radius * 0.7 + Math.sin(a * 2) * 0.3, _v1.z + Math.sin(a) * r);
      const ahead = _bezB.copy(_v2); ahead.x = _v1.x + Math.cos(a + 0.05) * r; ahead.z = _v1.z + Math.sin(a + 0.05) * r;
      grp.position.copy(_v2); grp.lookAt(ahead);
      if (L.dwell > 3.2) { L.targetIdx++; newLeg(grp.position, approach); }
    }
    // trail (reuse oldest point object instead of allocating a clone per frame)
    const pts = trailPts.current;
    const reused = pts.length >= 90 ? pts.shift()! : new THREE.Vector3();
    reused.copy(grp.position); pts.push(reused);
    const attr = trail.geometry.getAttribute('position') as THREE.BufferAttribute;
    pts.forEach((p, i) => attr.setXYZ(i, p.x, p.y, p.z));
    attr.needsUpdate = true;
    trail.geometry.setDrawRange(0, pts.length);
  });
  return (
    <>
      <primitive object={trail} />
      <group ref={(o) => { g.current = o as THREE.Group; registerShip(o); }} position={[10, 3, 15]}>
        <ShipModel scale={0.24} />
      </group>
    </>
  );
}
function ShipFollowRig({ shipObj }: { shipObj: React.RefObject<THREE.Object3D | null> }) {
  const camera = useThree(s => s.camera);
  const controls = useThree(s => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | undefined;
  useFrame(({ clock }, dtRaw) => {
    const o = shipObj.current; if (!o || !controls) return;
    const dt = Math.min(dtRaw, 0.05);
    o.getWorldPosition(_v1);
    const a = clock.elapsedTime * 0.12;
    _v2.set(_v1.x + Math.sin(a) * 2.6, _v1.y + 1.15, _v1.z + Math.cos(a) * 2.6);
    const k = 1 - Math.exp(-2.6 * dt);
    camera.position.lerp(_v2, k);
    controls.target.lerp(_v1, 1 - Math.exp(-5 * dt));
    controls.update();
  });
  return null;
}
/* JWST sits toward the Sun–Earth L2 point (artistic placement) */
function JWSTRig({ bodies, onSelect, register }: { bodies: Map<string, THREE.Object3D>; onSelect: (id: string) => void; register: (id: string, o: THREE.Object3D | null) => void }) {
  const g = useRef<THREE.Group>(null!);
  useFrame(() => {
    const e = bodies.get('earth'); if (!e || !g.current) return;
    e.getWorldPosition(_v1);
    g.current.position.copy(_v1).multiplyScalar(0.68); g.current.position.y = _v1.y + 1.6;
    g.current.rotation.y += 0.0012;
  });
  return (
    <group ref={(o) => { g.current = o as THREE.Group; register('jwst', o); }}
      onClick={(e) => { e.stopPropagation(); onSelect('jwst'); }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; }}>
      <JWSTModel scale={0.14} />
      <mesh><sphereGeometry args={[0.55, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
    </group>
  );
}

/* ---------- camera rig ---------- */
type RigProps={
  bodies: Map<string,THREE.Object3D>;
  selectedId:string|null; satId?:string|null; focusEpoch:number; resetEpoch:number; home:[number,number,number];
};
function CameraRig({bodies,selectedId,satId,focusEpoch,resetEpoch,home}:RigProps){
  const effId = satId ?? selectedId;
  const camera=useThree(s=>s.camera); const controls=useThree(s=>s.controls) as unknown as {target:THREE.Vector3;update:()=>void}|undefined;
  const stage=useRef<'free'|'toPlanet'|'follow'|'toHome'>('free');
  const prev=useRef(new THREE.Vector3()); const tmp=useRef(new THREE.Vector3()); const desired=useRef(new THREE.Vector3());
  const radial=useRef(new THREE.Vector3()); const tangent=useRef(new THREE.Vector3()); const deltaV=useRef(new THREE.Vector3()); const homeV=useRef(new THREE.Vector3());
  const firstFocus=useRef(true);
  useEffect(()=>{ if(!effId) return; if(firstFocus.current){firstFocus.current=false;} stage.current='toPlanet'; prev.current.set(0,0,0); },[effId,focusEpoch,satId]);
  useEffect(()=>{ if(resetEpoch>0) stage.current='toHome'; },[resetEpoch]);
  useFrame((_,deltaRaw)=>{
    const delta=Math.min(deltaRaw,0.05);
    if(!controls) return;
    if(stage.current==='toPlanet' && effId){
      const obj=bodies.get(effId); if(!obj){ controls.update(); return; }
      obj.getWorldPosition(tmp.current);
      const p=[...PLANETS,PLUTO].find(x=>x.id===effId); const rad=p?p.radius:0.55;
      // Approach from the sunlit side: blend toward the Sun direction + tangent + slight elevation
      const radV=radial.current.copy(tmp.current).setY(0).normalize();
      const tanV=tangent.current.set(-radV.z,0,radV.x);
      desired.current.copy(radV).multiplyScalar(-0.85).add(tanV.multiplyScalar(0.5));
      desired.current.y += 0.42;
      if(desired.current.lengthSq()<0.001) desired.current.set(1,0.4,1);
      desired.current.normalize().multiplyScalar(Math.max(rad*4.2, rad+2.2));
      desired.current.add(tmp.current);
      const k=1-Math.exp(-2.4*delta);
      camera.position.lerp(desired.current,k);
      controls.target.lerp(tmp.current,k);
      if(camera.position.distanceTo(desired.current) < Math.max(rad*0.35,0.35)){ stage.current='follow'; obj.getWorldPosition(prev.current); }
    } else if(stage.current==='follow' && effId){
      const obj=bodies.get(effId); if(obj){ obj.getWorldPosition(tmp.current);
        const d=deltaV.current.copy(tmp.current).sub(prev.current);
        camera.position.add(d); controls.target.copy(tmp.current); prev.current.copy(tmp.current); }
    } else if(stage.current==='toHome'){
      const k=1-Math.exp(-2.2*delta);
      homeV.current.set(home[0],home[1],home[2]);
      camera.position.lerp(homeV.current,k);
      controls.target.lerp(deltaV.current.set(0,0,0),k);
      if(camera.position.distanceTo(homeV.current)<0.4) stage.current='free';
    }
    controls.update();
  });
  return null;
}

/* ---------- single orbiting planet ---------- */
function OrbitingPlanet({planet,speed,showLabels,selected,anySelected,onSelect,onSat,register,era}:{
  planet:Planet; speed:number; showLabels:boolean; selected:boolean; anySelected:boolean; onSelect:(id:string)=>void; onSat:(id:string)=>void;
  register:(id:string,obj:THREE.Object3D|null)=>void; era?:string;
}){
  const g=useRef<THREE.Group>(null!);
  const [hover,setHover]=useState(false);
  const phase=useMemo(()=>{ const P:Record<string,number>={mercury:2.2,venus:5.0,earth:3.9,mars:0.9,jupiter:5.6,saturn:3.4,uranus:1.15,neptune:4.8,pluto:2.7}; return P[planet.id]??planet.orbitRadius; },[planet.id]);
  useFrame(({clock})=>{
    const t=clock.elapsedTime*speed;
    if(g.current){ const a=t*planet.orbitSpeed+phase;
      g.current.position.set(Math.cos(a)*planet.orbitRadius,0,Math.sin(a)*planet.orbitRadius); }
  });
  return (
    <group ref={(o)=>{ g.current=o as THREE.Group; register(planet.id,o); }}>
      <group rotation={[0,0,planet.tilt]}>
        <TexBoundary fallback={<PlanetFallback planet={planet}/>}>
          <Suspense fallback={<PlanetFallback planet={planet}/>}>
            <PlanetBody planet={planet} onSat={onSat} register={register} era={era}/>
          </Suspense>
        </TexBoundary>
      </group>
      {/* invisible larger hit sphere */}
      <mesh onClick={(e)=>{e.stopPropagation(); onSelect(planet.id);}}
        onPointerOver={(e)=>{e.stopPropagation(); setHover(true); document.body.style.cursor='pointer';}}
        onPointerOut={()=>{setHover(false); document.body.style.cursor='auto';}}>
        <sphereGeometry args={[Math.max(planet.radius*1.7,planet.radius+0.7),12,12]}/>
        <meshBasicMaterial transparent opacity={0} depthWrite={false}/>
      </mesh>
      {(hover||selected||(showLabels&&!anySelected)) && (
        <Html position={[0,planet.radius+ (planet.id==='saturn'?1.4:0.9),0]} center distanceFactor={26} zIndexRange={[20,0]} style={{pointerEvents:'none'}}>
          <div style={{fontFamily:'Space Grotesk',fontSize:selected?15:12,letterSpacing:2.5,textTransform:'uppercase',
            color:selected?'#e8c87a':'#dfe9ff', textShadow:'0 1px 10px #000,0 0 18px rgba(0,0,0,.9)', whiteSpace:'nowrap', pointerEvents:'none'}}>
            {planet.name}{planet.id==='pluto'?' · dwarf':''}
          </div>
        </Html>
      )}
      {selected && (
        <mesh><sphereGeometry args={[planet.radius*1.22,18,18]}/>
        <meshBasicMaterial color="#e8c87a" wireframe transparent opacity={0.035}/></mesh>
      )}
    </group>
  );
}

/* ---------- era props: protoplanetary disc, comet, future station ---------- */
function ProtoDisc() {
  const ref = useRef<THREE.Group>(null!);
  const geo = useMemo(() => {
    const N = 1800; const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 4.2 + Math.pow(Math.random(), 0.6) * 26;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * (0.5 + r * 0.03);
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.03; });
  return (
    <group ref={ref}>
      <points geometry={geo}>
        <pointsMaterial size={0.22} color="#e8b07a" transparent opacity={0.55} sizeAttenuation depthWrite={false} />
      </points>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.4, 18, 96, 1]} />
        <meshBasicMaterial color="#8a5a30" transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}
function Comet() {
  const ref = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.14;
    if (ref.current) {
      ref.current.position.set(Math.cos(t) * 34, 3 + Math.sin(t * 2) * 2.5, Math.sin(t) * 34);
      ref.current.lookAt(0, 0, 0);
    }
  });
  return (
    <group ref={ref}>
      <mesh><sphereGeometry args={[0.3, 16, 16]} /><meshStandardMaterial color="#cfe8ff" roughness={0.6} emissive="#9fd0ff" emissiveIntensity={0.4} /></mesh>
      <mesh position={[0, 0, 2.4]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.35, 4.8, 12, 1, true]} /><meshBasicMaterial color="#9fd0ff" transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    </group>
  );
}
function FutureStation({ bodies }: { bodies: Map<string, THREE.Object3D> }) {
  const ref = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    const e = bodies.get('earth'); if (!e || !ref.current) return;
    e.getWorldPosition(_v1);
    const a = clock.elapsedTime * 0.1;
    ref.current.position.set(_v1.x + Math.cos(a) * 6.5, _v1.y + 2.4, _v1.z + Math.sin(a) * 6.5);
    ref.current.rotation.y = -a + Math.PI / 2;
  });
  return (
    <group ref={ref}>
      <mesh><torusGeometry args={[1.1, 0.14, 10, 36]} /><meshStandardMaterial color="#d8e2ee" metalness={0.85} roughness={0.3} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.22, 0.22, 1.6, 12]} /><meshStandardMaterial color="#b9c6d4" metalness={0.8} roughness={0.35} /></mesh>
      {[2.2, -2.2].map(x => (
        <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[1.6, 0.5, 0.03]} /><meshStandardMaterial color="#2a4a8a" metalness={0.7} roughness={0.3} /></mesh>
      ))}
      <mesh><sphereGeometry args={[0.28, 14, 14]} /><meshStandardMaterial color="#7fd4c9" metalness={0.6} roughness={0.2} emissive="#1d5a52" emissiveIntensity={0.6} /></mesh>
    </group>
  );
}

/* ---------- main canvas ---------- */
export interface SolarProps{
  selectedId:string|null; onSelect:(id:string)=>void; speed:number; showLabels:boolean; showOrbits:boolean;
  focusEpoch:number; resetEpoch:number;
  satId?:string|null; onSelectSat?:(id:string)=>void;
  shipPaused?:boolean; followShip?:boolean; onShipApproach?:(name:string)=>void;
  era?:string;
}
/* Distant cosmic dust / faint nebula glow sprites — deep in the background,
   very low opacity, so space keeps its depth without ever looking cloudy. */
function NebulaDust({ era }: { era?: string }) {
  const geo = useMemo(() => {
    const N = 900; const pos = new Float32Array(N * 3); const col = new Float32Array(N * 3);
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 150 + Math.random() * 260;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 140;
      pos[i * 3 + 2] = Math.sin(a) * r;
      const pick = Math.random();
      c.set(pick < 0.45 ? '#5a7ac8' : pick < 0.75 ? '#c88a5a' : pick < 0.9 ? '#7ac8b8' : '#c8a8e0');
      const dim = 0.25 + Math.random() * 0.5;
      col[i * 3] = c.r * dim; col[i * 3 + 1] = c.g * dim; col[i * 3 + 2] = c.b * dim;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  const ref = useRef<THREE.Points>(null!);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.0022; });
  const warm = era === 'early';
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={warm ? 3.2 : 2.2} vertexColors transparent opacity={warm ? 0.5 : 0.32} sizeAttenuation depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

function FutureGlbInstance({ assetKey, position, rotation = [0, 0, 0], scale = 1 }: { assetKey: string; position: [number, number, number]; rotation?: [number, number, number]; scale?: number }) {
  const asset = sketchfabAsset(assetKey);
  if (!asset) return null;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <LODModel asset={asset}><React.Fragment /></LODModel>
    </group>
  );
}

function FutureExplorationScene({ bodies }: { bodies: Map<string, THREE.Object3D> }) {
  const marsSettlementRef = useRef<THREE.Group>(null);
  const dysonRef = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (dysonRef.current) {
      dysonRef.current.rotation.y += dt * 0.04;
    }
    const mars = bodies.get('mars');
    if (mars && marsSettlementRef.current) {
      marsSettlementRef.current.position.copy(mars.position);
      marsSettlementRef.current.position.y += 1.05;
    }
  });

  return (
    <group>
      {/* Dyson Sphere enclosing the Sun */}
      <group ref={dysonRef} position={[0, -8, 0]}>
        <FutureGlbInstance assetKey="future:dyson-sphere" position={[0, 0, 0]} />
      </group>

      {/* Six Spacecraft Fleet distributed across the Solar System */}
      <FutureGlbInstance assetKey="future:drop-ship" position={[18, 2.5, 14]} rotation={[0, 0.7, 0]} />
      <FutureGlbInstance assetKey="future:drop-ship" position={[-26, -1.5, -20]} rotation={[0, -1.2, 0]} />
      <FutureGlbInstance assetKey="future:aurora-g9-walker" position={[34, 1.2, -18]} rotation={[0, 2.1, 0]} />
      <FutureGlbInstance assetKey="future:aurora-g9-walker" position={[-42, 3.0, 28]} rotation={[0, -0.5, 0]} />
      <FutureGlbInstance assetKey="future:spacex-falcon-heavy" position={[14, -2.0, -32]} rotation={[0.15, 0.4, 0]} />
      <FutureGlbInstance assetKey="future:spacex-falcon-heavy" position={[-18, 4.0, 36]} rotation={[-0.1, 1.8, 0]} />

      {/* Mars Settlement */}
      <group ref={marsSettlementRef}>
        <FutureGlbInstance assetKey="future:scifi-simple-dome" position={[0, 0, 0]} />
        <FutureGlbInstance assetKey="future:scifi-tower" position={[0.75, 0, 0.45]} rotation={[0, 0.5, 0]} />
      </group>
    </group>
  );
}

export default function SolarCanvas(props:SolarProps){
  const bodies=useRef(new Map<string,THREE.Object3D>());
  const shipObj=useRef<THREE.Object3D|null>(null);
  const register=(id:string,obj:THREE.Object3D|null)=>{ if(obj) bodies.current.set(id,obj); else bodies.current.delete(id); };
  const small = typeof window!=='undefined' && window.innerWidth<768;
  const home:[number,number,number]= small? [0,48,98]:[0,37,82];
  return (
    <Canvas camera={{position:home,fov:46,near:0.1,far:4000}} dpr={[1,1.75]} gl={{antialias:true, toneMapping:THREE.ACESFilmicToneMapping, toneMappingExposure:1.08}} style={{background:'radial-gradient(ellipse at 50% 40%, #0a1226 0%, #04060f 55%, #010208 100%)'}}>
      <color attach="background" args={[props.era==='early'?'#140a04':'#02040a']}/>
      {/* cinematic cosmic haze: near-invisible in present day, denser in the protoplanetary era */}
      <fogExp2 attach="fog" args={[props.era==='early'?'#3a2010':props.era==='dinosaur'?'#120c08':'#02040a', props.era==='early'?0.0045:props.era==='dinosaur'?0.0018:0.0009]} />
      <NebulaDust era={props.era}/>
      <ambientLight intensity={props.era==='dinosaur'?0.55:props.era==='early'?0.3:0.38} color={props.era==='dinosaur'?'#ffd9b0':props.era==='early'?'#ffb37a':'#8fb4ff'}/>
      <Stars radius={320} depth={90} count={small?3500:7000} factor={5} saturation={0.15} fade speed={0.6}/>
      <Sparkles count={120} scale={[180,40,180]} size={2} speed={0.15} opacity={0.5} color={props.era==='early'?'#ffcf9a':'#cfe0ff'}/>
      <Sun/>
      {props.era==='early' && <ProtoDisc/>}
      {props.era==='early' && <Comet/>}
      {props.era==='future' && <FutureStation bodies={bodies.current}/>}
      {props.era==='future' && (
        <Suspense fallback={null}>
          <FutureExplorationScene bodies={bodies.current}/>
        </Suspense>
      )}
      {props.era!=='early' && <AsteroidBelt/>}
      {props.showOrbits && [...PLANETS,PLUTO].map(p=> <OrbitPath key={p.id} radius={p.orbitRadius} selected={props.selectedId===p.id} dwarf={p.id==='pluto'}/>)}
      {[...PLANETS,PLUTO].map(p=>(
        <OrbitingPlanet key={p.id} planet={p} speed={props.speed} showLabels={props.showLabels}
          selected={props.selectedId===p.id} anySelected={!!props.selectedId||!!props.satId} onSelect={props.onSelect} onSat={(id)=>props.onSelectSat?.(id)} register={register} era={props.era}/>
      ))}
      <JWSTRig bodies={bodies.current} onSelect={(id)=>props.onSelectSat?.(id)} register={register}/>
      <ExplorationShip bodies={bodies.current} paused={!!props.shipPaused} registerShip={(o)=>{ shipObj.current=o; }} onApproach={(n)=>props.onShipApproach?.(n)}/>
      {props.followShip
        ? <ShipFollowRig shipObj={shipObj}/>
        : <CameraRig bodies={bodies.current} selectedId={props.selectedId} satId={props.satId} focusEpoch={props.focusEpoch} resetEpoch={props.resetEpoch} home={home}/>}
      <OrbitControls makeDefault enablePan enableDamping dampingFactor={0.07} minDistance={2.5} maxDistance={260}/>
      <FilmPass/>
    </Canvas>
  );
}
