import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Stars, Html, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { CONTINENTS, CITIES, MONUMENTS, GEO_FEATURES, latLonToVec3, type City, type Monument, type Continent } from '../data/earth'
import { sketchfabAssetForMonument, type SketchfabAsset } from '../data/sketchfabAssets'
import LODModel from './LODModel'
import ImmersiveExplorer, { type ExplorationSubject } from './ImmersiveExplorer'
import { Search, MapPin, Landmark, Globe2, X, ExternalLink, Mountain, Waves, RotateCw, ChevronRight, Building2, Camera } from 'lucide-react'
import FilmPass from '../film/FilmPass'
import { useWikiImage } from './useWikiImage'

const TEX = 'https://raw.githubusercontent.com/jeromeetienne/threex.planets/master/images/';
const R = 3;

class B extends React.Component<{fb:React.ReactNode;children:React.ReactNode},{e:boolean}>{
  state={e:false}; static getDerivedStateFromError(){return{e:true}} render(){return this.state.e?this.props.fb:this.props.children}
}
function EarthMesh(){
  const m=useRef<THREE.Mesh>(null!); const loaded=useTexture(TEX+'earthmap1k.jpg') as THREE.Texture;
  useFrame((_,dt)=>{ if(m.current) m.current.rotation.y += dt*0.004; });
  return <mesh ref={m}><sphereGeometry args={[R,64,64]}/><meshStandardMaterial map={loaded} roughness={0.72} metalness={0.05}/></mesh>;
}
function EarthMeshHi(){
  const m=useRef<THREE.Mesh>(null!);
  const loaded=useTexture('https://unpkg.com/three-globe@2.31.0/example/img/earth-blue-marble.jpg') as THREE.Texture;
  useFrame((_,dt)=>{ if(m.current) m.current.rotation.y += dt*0.004; });
  return <mesh ref={m}><sphereGeometry args={[R,64,64]}/><meshStandardMaterial map={loaded} roughness={0.72} metalness={0.05}/></mesh>;
}
function Clouds(){
  const m=useRef<THREE.Mesh>(null!); const loaded=useTexture(TEX+'earthcloudmap.jpg') as THREE.Texture;
  useFrame((_,dt)=>{ if(m.current) m.current.rotation.y += dt*0.007; });
  return <mesh ref={m} scale={1.015}><sphereGeometry args={[R,48,48]}/><meshStandardMaterial map={loaded} transparent opacity={0.45} depthWrite={false}/></mesh>;
}
const Marker = React.memo(function Marker({lat,lon,color,size,label,active,pickId,onPick}:{lat:number;lon:number;color:string;size:number;label:string;active:boolean;pickId:string;onPick:(id:string)=>void}){
  const p=useMemo(()=>{ const v=latLonToVec3(lat,lon,R*1.01); return new THREE.Vector3(v.x,v.y,v.z); },[lat,lon]);
  const [hover,setHover]=useState(false); const ring=useRef<THREE.Mesh>(null!);
  useFrame(({clock})=>{ if(ring.current && active){ const s=1+Math.sin(clock.elapsedTime*3)*0.25; ring.current.scale.set(s,s,s);} });
  return (
    <group position={p} onClick={(e)=>{e.stopPropagation(); onPick(pickId);}}
      onPointerOver={(e)=>{e.stopPropagation(); setHover(true); document.body.style.cursor='pointer';}}
      onPointerOut={()=>{setHover(false); document.body.style.cursor='auto';}}>
      <mesh><sphereGeometry args={[size,14,14]}/><meshBasicMaterial color={color}/></mesh>
      {active && <mesh ref={ring}><sphereGeometry args={[size*2.6,18,18]}/><meshBasicMaterial color={color} wireframe transparent opacity={0.75}/></mesh>}
      {(hover||active) && (
        <Html center zIndexRange={[30,0]} style={{pointerEvents:'none'}}>
          <div style={{background:'rgba(6,10,22,.85)',border:'1px solid rgba(160,190,240,.35)',color:'#fff',padding:'3px 9px',borderRadius:99,fontSize:12,fontFamily:'Space Grotesk',whiteSpace:'nowrap',letterSpacing:1}}>{label}</div>
        </Html>
      )}
    </group>
  );
});
interface Target{lat:number;lon:number;dist:number;key:number}
function GlobeRig({globeRef,target,auto}:{globeRef:React.RefObject<THREE.Group|null>; target:Target|null; auto:boolean}){
  const camera=useThree(s=>s.camera); const controls=useThree(s=>s.controls) as unknown as {target:THREE.Vector3;update:()=>void}|undefined;
  const q=useRef<THREE.Quaternion|null>(null);
  useEffect(()=>{ if(!target) return; const v=latLonToVec3(target.lat,target.lon,1); const vec=new THREE.Vector3(v.x,v.y,v.z).normalize();
    q.current=new THREE.Quaternion().setFromUnitVectors(vec,new THREE.Vector3(0,0,1)); },[target]);
  useFrame((_,dtRaw)=>{
    const dt=Math.min(dtRaw,0.05); const g=globeRef.current; if(!g) return;
    if(q.current){ const k=1-Math.exp(-2.6*dt); g.quaternion.slerp(q.current,k);
      const dir=camera.position.clone().normalize(); const desired=dir.multiplyScalar(target?.dist??8);
      camera.position.lerp(desired,1-Math.exp(-2*dt));
      if(g.quaternion.angleTo(q.current)<0.01) q.current=null;
    } else if(auto){ g.rotateY(dt*0.045); }
    if(controls){ controls.target.set(0,0,0); controls.update(); }
  });
  return null;
}
function Scene({target,auto,showCities,showMonuments,showFeatures,selCity,selMon,selFeature,onCity,onMon,onFeature}:{target:Target|null;auto:boolean;showCities:boolean;showMonuments:boolean;showFeatures:boolean;selCity:City|null;selMon:Monument|null;selFeature:string|null;onCity:(c:City)=>void;onMon:(m:Monument)=>void;onFeature:(name:string,lat:number,lon:number)=>void}){
  const globe=useRef<THREE.Group>(null!);
  /* Stable pick handlers keyed by name so memoised Markers don't re-render
     on every selection change (parent handlers are useCallback-stable too). */
  const pickCity=useCallback((name:string)=>{ const c=CITIES.find(x=>x.name===name); if(c) onCity(c); },[onCity]);
  const pickMon=useCallback((name:string)=>{ const m=MONUMENTS.find(x=>x.name===name); if(m) onMon(m); },[onMon]);
  const pickFeature=useCallback((name:string)=>{ const f=GEO_FEATURES.find(x=>x.name===name); if(f) onFeature(f.name,f.lat,f.lon); },[onFeature]);
  return (
    <>
      <ambientLight intensity={0.55} color="#bcd2ff"/>
      <directionalLight position={[8,4,6]} intensity={1.7} color="#fff4e0"/>
      <Stars radius={120} depth={50} count={4000} factor={4} saturation={0.1} fade speed={0.5}/>
      <group ref={globe}>
        <B fb={<Suspense fallback={<mesh><sphereGeometry args={[R,48,48]}/><meshStandardMaterial color="#2a6db0" roughness={0.8}/></mesh>}><EarthMesh/></Suspense>}>
          <Suspense fallback={<mesh><sphereGeometry args={[R,48,48]}/><meshStandardMaterial color="#2a6db0" roughness={0.8}/></mesh>}>
            <EarthMeshHi/>
          </Suspense>
        </B>
        <B fb={null}><Suspense fallback={null}><Clouds/></Suspense></B>
        <mesh scale={1.12}><sphereGeometry args={[R,48,48]}/><meshBasicMaterial color="#5aa8ff" transparent opacity={0.10} side={THREE.BackSide} depthWrite={false}/></mesh>
        {showCities && CITIES.map(c=> <Marker key={c.name} lat={c.lat} lon={c.lon} color={selCity?.name===c.name?'#e8c87a':'#ffffff'} size={selCity?.name===c.name?0.055:0.038} label={c.name} active={selCity?.name===c.name} pickId={c.name} onPick={pickCity}/>)}
        {showMonuments && MONUMENTS.map(m=> <Marker key={m.name} lat={m.lat} lon={m.lon} color={selMon?.name===m.name?'#ffb35c':'#e8c87a'} size={selMon?.name===m.name?0.06:0.04} label={m.name} active={selMon?.name===m.name} pickId={m.name} onPick={pickMon}/>)}
        {showFeatures && GEO_FEATURES.map(f=> <Marker key={f.name} lat={f.lat} lon={f.lon} color={selFeature===f.name?'#ff8a7a':'#ff9d8a'} size={0.04} label={f.name} active={selFeature===f.name} pickId={f.name} onPick={pickFeature}/>)}
      </group>
      <GlobeRig globeRef={globe} target={target} auto={auto}/>
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={3.6} maxDistance={22} enablePan={false}/>
      <FilmPass/>
    </>
  );
}

const EARTH_MONUMENT_ASSET_ID: Record<string, string> = {
  'Eiffel Tower': 'eiffel-tower',
  'Statue of Liberty': 'statue-of-liberty',
  'Big Ben (Elizabeth Tower)': 'big-ben',
  'Christ the Redeemer': 'christ-the-redeemer',
  'Sydney Opera House': 'sydney-opera-house',
  'Burj Khalifa': 'burj-khalifa',
  'Mount Fuji': 'mount-fuji',
  'Machu Picchu': 'machu-picchu',
  'Taj Mahal': 'taj-mahal',
  'Red Fort (Lal Qila)': 'red-fort',
  'Qutub Minar': 'qutub-minar',
};

function earthMonumentAsset(m: Monument): SketchfabAsset | undefined {
  const id = EARTH_MONUMENT_ASSET_ID[m.name];
  return id ? sketchfabAssetForMonument(id) : undefined;
}

export default function EarthExplorer(){
  const [continent,setContinent]=useState<Continent|null>(null);
  const [city,setCity]=useState<City|null>(null);
  const [mon,setMon]=useState<Monument|null>(null);
  const [feature,setFeature]=useState<string|null>(null);
  const [target,setTarget]=useState<Target|null>(null);
  const [auto,setAuto]=useState(true);
  const [showCities,setShowCities]=useState(true);
  const [showMons,setShowMons]=useState(true);
  const [showFeats,setShowFeats]=useState(true);
  const [exploreMon,setExploreMon]=useState<ExplorationSubject | null>(null);
  const [query,setQuery]=useState('');
  const [resultsOpen,setResultsOpen]=useState(false);
  const keyRef=useRef(0);
  const go=useCallback((lat:number,lon:number,dist:number)=>{ keyRef.current++; setTarget({lat,lon,dist,key:keyRef.current}); setAuto(false); },[]);
  const selectCity=useCallback((c:City)=>{ setCity(c); setMon(null); setFeature(null); const cont=CONTINENTS.find(x=>x.id===c.continent); if(cont) setContinent(cont); go(c.lat,c.lon,6.0); },[go]);
  const selectMon=useCallback((m:Monument)=>{ setMon(m); setCity(null); setFeature(null); go(m.lat,m.lon,5.8); },[go]);
  const selectFeature=useCallback((name:string,lat:number,lon:number)=>{ setFeature(name); setCity(null); setMon(null); go(lat,lon,7.0); },[go]);
  const selectContinent=useCallback((c:Continent)=>{ setContinent(c); setCity(null); setMon(null); setFeature(null); go(c.lat,c.lon,8.4); },[go]);
  const reset=()=>{ setContinent(null); setCity(null); setMon(null); setFeature(null); setTarget(null); setAuto(true); };

  const searchIndex=useMemo(()=>[
    ...CONTINENTS.map(c=>({label:c.name,sub:`Continent · ${c.countries}`,kind:'continent' as const,lat:c.lat,lon:c.lon,id:c.id})),
    ...CITIES.map(c=>({label:c.name,sub:`City · ${c.country}`,kind:'city' as const,lat:c.lat,lon:c.lon,id:c.name})),
    ...MONUMENTS.map(m=>({label:m.name,sub:`Monument · ${m.city}, ${m.country}`,kind:'monument' as const,lat:m.lat,lon:m.lon,id:m.name})),
    ...GEO_FEATURES.map(f=>({label:f.name,sub:`${f.kind} · ${f.detail}`,kind:'feature' as const,lat:f.lat,lon:f.lon,id:f.name})),
  ],[]);
  const results=useMemo(()=>{ const q=query.trim().toLowerCase(); if(q.length<2) return []; return searchIndex.filter(i=>i.label.toLowerCase().includes(q)||i.sub.toLowerCase().includes(q)).slice(0,12); },[query,searchIndex]);
  const pickResult=(r:typeof searchIndex[number])=>{
    setResultsOpen(false); setQuery('');
    if(r.kind==='continent'){ const c=CONTINENTS.find(x=>x.id===r.id)!; selectContinent(c); }
    else if(r.kind==='city'){ const c=CITIES.find(x=>x.name===r.id)!; selectCity(c); }
    else if(r.kind==='monument'){ const m=MONUMENTS.find(x=>x.name===r.id)!; selectMon(m); }
    else { const f=GEO_FEATURES.find(x=>x.name===r.id)!; selectFeature(f.name,f.lat,f.lon); }
  };
  const wiki=useWikiImage(mon?.wiki ?? null);
  const wikiFeat=useWikiImage(feature ?? null);
  const wikiCity=useWikiImage(city ? city.name : null);
  const wikiCont=useWikiImage(continent ? continent.name : null);
  const citiesInContinent = continent? CITIES.filter(c=>c.continent===continent.id): CITIES;
  const monumentsNear = mon? MONUMENTS.filter(m=>m.city===mon.city || CITIES.find(c=>c.name===mon.city)) : [];

  return (
    <div className="relative">
      <div className="relative h-[56vh] md:h-[calc(100vh-65px)] overflow-hidden bg-[#02040a]">
        <Canvas camera={{position:[0,1.4,10.8],fov:42,near:0.1,far:600}} dpr={[1,1.8]} gl={{antialias:true, toneMapping:THREE.ACESFilmicToneMapping, toneMappingExposure:1.06}}>
          <color attach="background" args={['#02040a']}/>
          <Scene target={target} auto={auto} showCities={showCities} showMonuments={showMons} showFeatures={showFeats}
            selCity={city} selMon={mon} selFeature={feature} onCity={selectCity} onMon={selectMon} onFeature={selectFeature}/>
        </Canvas>
{/* film pass is in-canvas (FilmPass) */}
        <div className="absolute top-4 right-4 flex flex-wrap gap-2 justify-end max-w-[70vw] z-10">
          <button onClick={()=>setAuto(a=>!a)} className={`glass-soft rounded-full px-3 py-1.5 text-xs flex items-center gap-1.5 ${auto?'text-amber-200':'text-slate-300'}`}><RotateCw size={13}/> Rotation {auto?'on':'off'}</button>
          <button onClick={()=>setShowCities(s=>!s)} className={`glass-soft rounded-full px-3 py-1.5 text-xs ${showCities?'text-amber-200':''}`}>Cities</button>
          <button onClick={()=>setShowMons(s=>!s)} className={`glass-soft rounded-full px-3 py-1.5 text-xs ${showMons?'text-amber-200':''}`}>Monuments</button>
          <button onClick={()=>setShowFeats(s=>!s)} className={`glass-soft rounded-full px-3 py-1.5 text-xs ${showFeats?'text-amber-200':''}`}>Mountains & Oceans</button>
          <button onClick={reset} className="glass-soft rounded-full px-3 py-1.5 text-xs text-slate-200">Reset globe</button>
        </div>
        <div className="absolute bottom-4 left-4 pointer-events-none hidden md:block">
          <p className="eyebrow">Planet Earth · 1 AU from the Sun</p>
          <h2 className="font-display text-3xl mt-1 text-glow">Earth Explorer</h2>
          <p className="text-xs text-slate-400 mt-1 max-w-xs">Drag to spin · scroll to zoom · click a glowing marker for a city or monument.</p>
        </div>
      </div>

      {/* left panel */}
      <aside className="glass md:absolute md:left-4 md:top-20 md:w-[330px] md:max-h-[calc(100vh-110px)] md:overflow-y-auto rounded-2xl p-4 m-3 md:m-0">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-3 text-slate-400"/>
          <input value={query} onChange={e=>{setQuery(e.target.value); setResultsOpen(true);}} onFocus={()=>setResultsOpen(true)}
            placeholder="Search continents, cities, monuments, mountains, oceans…"
            className="w-full bg-black/40 border border-white/10 rounded-full pl-9 pr-4 py-2.5 text-sm outline-none focus:border-amber-300/60 placeholder:text-slate-500"/>
          {resultsOpen && query.trim().length>=2 && (
            <div className="absolute z-40 mt-2 w-full glass rounded-xl overflow-hidden max-h-72 overflow-y-auto" onMouseDown={e=>e.preventDefault()}>
              {results.length===0 && <p className="px-4 py-3 text-sm text-slate-400">No matches — try “Tokyo”, “Everest” or “Eiffel”.</p>}
              {results.map(r=>(
                <button key={r.kind+r.label} onClick={()=>pickResult(r)} className="w-full text-left px-4 py-2.5 hover:bg-white/10 flex items-start gap-2">
                  <MapPin size={14} className="mt-0.5 text-amber-300 shrink-0"/>
                  <span><span className="block text-sm text-slate-100">{r.label}</span><span className="block text-[11px] text-slate-400">{r.sub}</span></span>
                </button>
              ))}
            </div>
          )}
        </div>

        <h3 className="eyebrow mt-5 mb-2">Continents</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {CONTINENTS.map(c=>(
            <button key={c.id} onClick={()=>selectContinent(c)} className={`text-left px-3 py-2 rounded-lg text-sm border transition ${continent?.id===c.id&&!city&&!mon?'border-amber-300/70 bg-amber-300/10 text-amber-100':'border-white/10 bg-white/[0.03] hover:bg-white/10 text-slate-200'}`}>{c.name}</button>
          ))}
        </div>

        <h3 className="eyebrow mt-5 mb-2 flex items-center gap-1.5"><Building2 size={12}/> Cities {continent&&<span className="normal-case tracking-normal text-slate-400">· {continent.name}</span>}</h3>
        <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto pr-1">
          {citiesInContinent.map(c=>(
            <button key={c.name} onClick={()=>selectCity(c)} className={`px-2.5 py-1 rounded-full text-xs border ${city?.name===c.name?'border-amber-300 bg-amber-300/20 text-amber-100':'border-white/10 bg-white/[0.04] hover:bg-white/10'}`}>{c.name}</button>
          ))}
        </div>

        <h3 className="eyebrow mt-5 mb-2 flex items-center gap-1.5"><Landmark size={12}/> 3D Monument Models</h3>
        <div className="flex flex-wrap gap-1.5">
          {MONUMENTS.filter(m => earthMonumentAsset(m)).map(m => (
            <button key={m.name} onClick={() => selectMon(m)} className={`px-2.5 py-1 rounded-full text-[11px] border ${mon?.name === m.name ? 'border-amber-300 bg-amber-300/20 text-amber-100' : 'border-emerald-400/30 text-emerald-200 hover:bg-white/10'}`}>{m.name}</button>
          ))}
        </div>
        <h3 className="eyebrow mt-5 mb-2 flex items-center gap-1.5"><Landmark size={12}/> Famous monuments</h3>
        <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
          {MONUMENTS.map(m=>(
            <button key={m.name} onClick={()=>selectMon(m)} className={`w-full text-left px-3 py-2 rounded-lg border flex justify-between gap-2 ${mon?.name===m.name?'border-amber-300/70 bg-amber-300/10':'border-transparent hover:bg-white/[0.06]'}`}>
              <span><span className="block text-sm text-slate-100">{m.name}</span><span className="block text-[11px] text-slate-400">{m.city}, {m.country} · {m.year}</span></span>
              <ChevronRight size={14} className="mt-1 text-slate-500 shrink-0"/>
            </button>
          ))}
        </div>
      </aside>

      {/* right detail panel */}
      <aside className="glass md:absolute md:right-4 md:top-20 md:w-[360px] md:max-h-[calc(100vh-110px)] md:overflow-y-auto rounded-2xl p-5 m-3 md:m-0">
        {mon ? (
          <div>
            <div className="flex items-start justify-between gap-3">
              <div><p className="eyebrow">Monument</p><h3 className="font-display text-2xl mt-1">{mon.name}</h3>
              <p className="text-sm text-slate-400 flex items-center gap-1 mt-0.5"><MapPin size={13}/>{mon.city}, {mon.country}</p></div>
              <button onClick={()=>setMon(null)} className="text-slate-400 hover:text-white"><X size={18}/></button>
            </div>
            <div className="mt-4 rounded-xl overflow-hidden border border-white/10 bg-black/40 min-h-[180px] flex items-center justify-center relative">
              {wiki.loading && <p className="text-xs text-slate-400 py-16">Loading photograph from Wikipedia…</p>}
              {!wiki.loading && wiki.url && <img src={wiki.url} alt={mon.name} className="w-full h-52 object-cover" onError={(e)=>{(e.target as HTMLImageElement).style.display='none';}}/>}
              {!wiki.loading && !wiki.url && <div className="py-16 text-center px-6"><Camera className="mx-auto text-slate-500" size={28}/><p className="text-xs text-slate-400 mt-2">Photograph unavailable offline — open the Wikipedia entry below for imagery.</p></div>}
            </div>
            <dl className="grid grid-cols-2 gap-3 mt-4 text-sm">
              <div className="bg-white/[0.04] rounded-lg p-3"><dt className="text-slate-400 text-[11px] uppercase tracking-widest">Built / era</dt><dd className="mt-1">{mon.year}</dd></div>
              <div className="bg-white/[0.04] rounded-lg p-3"><dt className="text-slate-400 text-[11px] uppercase tracking-widest">Coordinates</dt><dd className="mt-1">{Math.abs(mon.lat).toFixed(4)}°{mon.lat>=0?'N':'S'}, {Math.abs(mon.lon).toFixed(4)}°{mon.lon>=0?'E':'W'}</dd></div>
            </dl>
            <h4 className="eyebrow mt-5 mb-1">History</h4><p className="text-sm leading-relaxed text-slate-300">{mon.history}</p>
            <h4 className="eyebrow mt-4 mb-1">Architecture</h4><p className="text-sm leading-relaxed text-slate-300">{mon.architecture}</p>
            <h4 className="eyebrow mt-4 mb-2">Interesting facts</h4>
            <ul className="space-y-1.5">{mon.facts.map(f=><li key={f} className="text-sm text-slate-300 flex gap-2"><span className="text-amber-300">◆</span>{f}</li>)}</ul>
            <div className="flex flex-wrap gap-2 mt-5">
              <a href={`https://en.wikipedia.org/wiki/${mon.wiki}`} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-full bg-amber-300 text-black text-sm font-medium flex items-center gap-1.5 hover:bg-amber-200"><ExternalLink size={14}/> Wikipedia</a>
              <button onClick={()=>{ const c=CITIES.find(x=>x.name===mon.city); if(c) selectCity(c); }} className="px-4 py-2 rounded-full border border-white/20 text-sm hover:bg-white/10">Go to {mon.city}</button>
              {(() => {
                const asset = earthMonumentAsset(mon);
                if (!asset) return null;
                return (
                  <button
                    onClick={() => setExploreMon({
                      id: asset.key,
                      asset,
                      fallback: <LODModel asset={asset}><React.Fragment /></LODModel>,
                      accent: 'amber',
                      environmentPreset: 'city',
                      info: {
                        name: mon.name,
                        latin: `${mon.city}, ${mon.country}`,
                        category: 'World Monument',
                        location: `${mon.city}, ${mon.country}`,
                        characteristics: [mon.year, `${asset.creator} (${asset.license})`],
                        sections: [
                          { title: 'Architecture', body: mon.architecture },
                          { title: 'History', body: mon.history },
                        ],
                      },
                    })}
                    className="px-4 py-2 rounded-full bg-emerald-400 text-black text-sm font-medium hover:bg-emerald-300"
                  >
                    Open 3D Model
                  </button>
                );
              })()}
            </div>
            <p className="text-[11px] text-slate-500 mt-4">Photograph via Wikimedia Commons / Wikipedia ({mon.wiki.replace(/_/g,' ')}).</p>
          </div>
        ) : city ? (
          <div>
            <div className="flex items-start justify-between gap-3">
              <div><p className="eyebrow">City · {CONTINENTS.find(c=>c.id===city.continent)?.name}</p><h3 className="font-display text-2xl mt-1">{city.name}</h3>
              <p className="text-sm text-slate-400 flex items-center gap-1 mt-0.5"><MapPin size={13}/>{city.country}</p></div>
              <button onClick={()=>setCity(null)} className="text-slate-400 hover:text-white"><X size={18}/></button>
            </div>
            {wikiCity.url && <div className="mt-4 rounded-xl overflow-hidden border border-white/10 bg-black/40"><img src={wikiCity.url} alt={city.name} className="w-full h-44 object-cover" onError={(e)=>{(e.target as HTMLImageElement).style.display='none';}}/></div>}
            <p className="text-sm leading-relaxed text-slate-300 mt-4">{city.description}</p>
            <dl className="grid grid-cols-2 gap-3 mt-4 text-sm">
              <div className="bg-white/[0.04] rounded-lg p-3"><dt className="text-slate-400 text-[11px] uppercase tracking-widest">Coordinates</dt><dd className="mt-1">{Math.abs(city.lat).toFixed(4)}°{city.lat>=0?'N':'S'}, {Math.abs(city.lon).toFixed(4)}°{city.lon>=0?'E':'W'}</dd></div>
              <div className="bg-white/[0.04] rounded-lg p-3"><dt className="text-slate-400 text-[11px] uppercase tracking-widest">Country</dt><dd className="mt-1">{city.country}</dd></div>
            </dl>
            <h4 className="eyebrow mt-5 mb-2">Famous attractions</h4>
            <ul className="space-y-1.5">{city.attractions.map(a=><li key={a} className="text-sm text-slate-300 flex gap-2"><span className="text-amber-300">◆</span>{a}</li>)}</ul>
            {MONUMENTS.filter(m=>m.city===city.name).length>0 && <>
              <h4 className="eyebrow mt-5 mb-2">Monuments here</h4>
              <div className="flex flex-wrap gap-1.5">{MONUMENTS.filter(m=>m.city===city.name).map(m=>(
                <button key={m.name} onClick={()=>selectMon(m)} className="px-3 py-1.5 rounded-full bg-amber-300/15 border border-amber-300/40 text-amber-100 text-xs hover:bg-amber-300/25">{m.name}</button>))}
              </div></>}
          </div>
        ) : feature ? (
          <div>
            <div className="flex items-start justify-between gap-3">
              <div><p className="eyebrow">Geographical feature</p><h3 className="font-display text-2xl mt-1">{feature}</h3></div>
              <button onClick={()=>setFeature(null)} className="text-slate-400 hover:text-white"><X size={18}/></button>
            </div>
            {wikiFeat.url && <div className="mt-4 rounded-xl overflow-hidden border border-white/10 bg-black/40"><img src={wikiFeat.url} alt={feature} className="w-full h-44 object-cover" onError={(e)=>{(e.target as HTMLImageElement).style.display='none';}}/></div>}
            {(()=>{ const f=GEO_FEATURES.find(x=>x.name===feature)!; return <>
              <p className="text-sm leading-relaxed text-slate-300 mt-4">{f.detail}</p>
              <p className="text-xs text-slate-400 mt-3 flex items-center gap-1.5">{f.kind==='Mountain'?<Mountain size={13}/>:<Waves size={13}/>} {f.kind} · {Math.abs(f.lat).toFixed(2)}°{f.lat>=0?'N':'S'}, {Math.abs(f.lon).toFixed(2)}°{f.lon>=0?'E':'W'}</p>
            </>; })()}
          </div>
        ) : continent ? (
          <div>
            <div className="flex items-start justify-between gap-3">
              <div><p className="eyebrow">Continent</p><h3 className="font-display text-2xl mt-1">{continent.name}</h3></div>
              <button onClick={()=>setContinent(null)} className="text-slate-400 hover:text-white"><X size={18}/></button>
            </div>
            {wikiCont.url && <div className="mt-4 rounded-xl overflow-hidden border border-white/10 bg-black/40"><img src={wikiCont.url} alt={continent.name} className="w-full h-44 object-cover" onError={(e)=>{(e.target as HTMLImageElement).style.display='none';}}/></div>}
            <p className="text-sm leading-relaxed text-slate-300 mt-3">{continent.description}</p>
            <dl className="grid grid-cols-2 gap-3 mt-4 text-sm">
              {[['Land area',continent.area],['Population',continent.population],['Highest point',continent.highest],['Countries',continent.countries]].map(([k,v])=>(
                <div key={k} className="bg-white/[0.04] rounded-lg p-3"><dt className="text-slate-400 text-[11px] uppercase tracking-widest">{k}</dt><dd className="mt-1">{v}</dd></div>))}
            </dl>
            <h4 className="eyebrow mt-5 mb-2">Highlights</h4>
            <ul className="space-y-1.5">{continent.highlights.map(h=><li key={h} className="text-sm text-slate-300 flex gap-2"><span className="text-amber-300">◆</span>{h}</li>)}</ul>
            <h4 className="eyebrow mt-5 mb-2">Cities to explore</h4>
            <div className="flex flex-wrap gap-1.5">{CITIES.filter(c=>c.continent===continent.id).map(c=>(
              <button key={c.name} onClick={()=>selectCity(c)} className="px-3 py-1.5 rounded-full border border-white/15 text-xs hover:bg-white/10">{c.name}</button>)) || <p className="text-xs text-slate-400">Research stations only — no permanent cities.</p>}
              {CITIES.filter(c=>c.continent===continent.id).length===0 && <p className="text-xs text-slate-400">No permanent population — explore the South Pole feature via search.</p>}
            </div>
          </div>
        ) : (
          <div className="text-center py-6">
            <Globe2 size={36} className="mx-auto text-slate-500"/>
            <h3 className="font-display text-xl mt-3">Explore Earth</h3>
            <p className="text-sm text-slate-400 leading-relaxed mt-2">Pick a continent, search for a place, or click any glowing marker on the globe — white for cities, gold for monuments, coral for mountains and oceans.</p>
            <div className="grid grid-cols-2 gap-2 mt-5 text-left">
              {CONTINENTS.slice(0,6).map(c=>(
                <button key={c.id} onClick={()=>selectContinent(c)} className="px-3 py-2.5 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/10 text-sm flex justify-between items-center">{c.name}<ChevronRight size={14} className="text-slate-500"/></button>
              ))}
            </div>
          </div>
        )}
      </aside>
      {exploreMon && <ImmersiveExplorer key={exploreMon.id} subject={exploreMon} onClose={() => setExploreMon(null)} />}
    </div>
  );
}
