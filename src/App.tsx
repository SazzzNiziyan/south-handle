import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Orbit, Maximize, Minimize, RotateCcw, Eye, EyeOff, Gauge, Rocket, Globe2, Sparkles, ChevronRight, AlertTriangle, Pause, Play } from 'lucide-react'
import SolarCanvas from './components/SolarSystem'
import { PlanetInfoPanel, MissionsSection, CompareSection, LearnSection } from './components/Sections'
import { PLANETS, PLUTO, planetById, type Planet } from './data/planets'
import { MISSIONS } from './data/missions'

const EarthExplorer = lazy(()=>import('./components/EarthExplorer'));
type View = 'solar'|'earth'|'missions'|'compare'|'discover';

function webglOK(){ try{ const c=document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2')||c.getContext('webgl'))); }catch{ return false; } }

export default function App(){
  const [view,setView]=useState<View>('solar');
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const [focusEpoch,setFocusEpoch]=useState(0);
  const [resetEpoch,setResetEpoch]=useState(0);
  const [speed,setSpeed]=useState(1);
  const [paused,setPaused]=useState(false);
  const [showLabels,setShowLabels]=useState(true);
  const [showOrbits,setShowOrbits]=useState(true);
  const [isFs,setIsFs]=useState(false);
  const [ready,setReady]=useState(false);
  const [glOK]=useState(webglOK);
  const stageRef=useRef<HTMLDivElement>(null);
  const selected = selectedId? planetById(selectedId):null;

  useEffect(()=>{ const t=setTimeout(()=>setReady(true),700); return ()=>clearTimeout(t); },[]);
  useEffect(()=>{ const f=()=>setIsFs(!!document.fullscreenElement); document.addEventListener('fullscreenchange',f); return ()=>document.removeEventListener('fullscreenchange',f); },[]);
  useEffect(()=>{ const f=(e:KeyboardEvent)=>{ if(e.key==='Escape'&&selectedId) closePlanet(); }; window.addEventListener('keydown',f); return ()=>window.removeEventListener('keydown',f); },[selectedId]);

  const selectPlanet=(id:string)=>{ setSelectedId(id); setFocusEpoch(f=>f+1); };
  const closePlanet=()=>{ setSelectedId(null); setResetEpoch(r=>r+1); };
  const resetView=()=>{ setSelectedId(null); setResetEpoch(r=>r+1); };
  const go=(v:View)=>{ setView(v); window.scrollTo({top:0,behavior:'instant' as ScrollBehavior}); };
  const goSolarSection=(id:string)=>{ setView('solar'); setTimeout(()=>document.getElementById(id)?.scrollIntoView({behavior:'smooth'}),80); };
  const toggleFs=async()=>{ try{ if(document.fullscreenElement) await document.exitFullscreen(); else await stageRef.current?.requestFullscreen(); }catch{} };
  const openEarth=()=>go('earth');
  const exploreFromCard=(p:Planet)=>{ setView('solar'); selectPlanet(p.id); window.scrollTo({top:0,behavior:'smooth'}); };

  const navBtn=(label:string,active:boolean,fn:()=>void)=>(
    <button key={label} onClick={fn} className={`relative px-3 md:px-4 py-2 text-[13px] tracking-[0.18em] uppercase whitespace-nowrap transition ${active?'text-amber-200':'text-slate-300 hover:text-white'}`}>
      {label}{active&&<motion.span layoutId="navline" className="absolute left-3 right-3 -bottom-[13px] h-[2px] bg-amber-300 rounded-full"/>}
    </button>
  );

  return (
    <div className="min-h-screen bg-[#02040a]">
      <header className="fixed top-0 inset-x-0 z-[60] h-16 glass border-b border-white/[0.06]">
        <div className="max-w-[1500px] mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-2">
          <button onClick={()=>{go('solar'); resetView();}} className="flex items-center gap-2.5 shrink-0">
            <span className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-200 via-amber-500 to-orange-700 flex items-center justify-center text-black shadow-[0_0_22px_rgba(255,180,80,.5)]"><Orbit size={20}/></span>
            <span className="text-left leading-none"><span className="font-display text-lg tracking-[0.28em] block">SOLARIS</span><span className="text-[9px] tracking-[0.3em] text-slate-400 uppercase">3D Solar System Explorer</span></span>
          </button>
          <nav className="flex items-center overflow-x-auto">
            {navBtn('Explore',view==='solar',()=>{go('solar');})}
            {navBtn('Planets',false,()=>goSolarSection('planets'))}
            {navBtn('Earth',view==='earth',openEarth)}
            {navBtn('Missions',view==='missions',()=>go('missions'))}
            {navBtn('Compare',view==='compare',()=>go('compare'))}
            {navBtn('Discover',view==='discover',()=>go('discover'))}
            {navBtn('About',false,()=>goSolarSection('about'))}
          </nav>
        </div>
      </header>

      <div className="pt-16">
      {view==='solar' && (
        <>
        <section ref={stageRef} className="relative h-[calc(100vh-65px)] min-h-[540px] overflow-hidden bg-[#02040a]">
          {glOK ? (
            <div className="absolute inset-0">
              <SolarCanvas selectedId={selectedId} onSelect={selectPlanet} speed={paused?0:speed} showLabels={showLabels} showOrbits={showOrbits} focusEpoch={focusEpoch} resetEpoch={resetEpoch}/>
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_center,#0a1226,#02040a)] px-6">
              <div className="glass rounded-2xl p-8 max-w-md text-center">
                <AlertTriangle className="mx-auto text-amber-300" size={32}/>
                <h2 className="font-display text-2xl mt-3">WebGL unavailable</h2>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed">Your browser could not create a WebGL context, so the interactive 3D Solar System cannot start. Try a recent browser with hardware acceleration enabled — the planet encyclopaedia below remains fully available.</p>
              </div>
            </div>
          )}

          {/* loading veil */}
          <AnimatePresence>{!ready && glOK && (
            <motion.div exit={{opacity:0}} className="absolute inset-0 z-30 bg-[#02040a] flex flex-col items-center justify-center gap-4 pointer-events-none">
              <Orbit className="text-amber-300 animate-spin" size={36} style={{animationDuration:'3s'}}/>
              <p className="eyebrow">Charting the Solar System</p>
            </motion.div>)}
          </AnimatePresence>

          {/* title overlay */}
          {!selected && (
            <div className="absolute top-4 left-4 md:top-6 md:left-6 z-20 pointer-events-none max-w-[70vw]">
              <p className="eyebrow">Sun · 8 planets · 1 dwarf planet</p>
              <h1 className="font-display text-3xl md:text-5xl mt-2 text-glow leading-tight">The Solar System,<br/>alive in 3D</h1>
              <p className="text-xs md:text-sm text-slate-300 mt-2 max-w-sm leading-relaxed hidden xl:block">Drag to orbit, scroll to zoom, click any planet to travel to it.</p>
            </div>
          )}

          {/* planet sidebar */}
          <aside className="absolute left-5 top-[228px] z-20 hidden md:flex flex-col gap-0.5 glass-soft rounded-2xl p-2">
            {PLANETS.map(p=>(
              <button key={p.id} onClick={()=>selectPlanet(p.id)} className={`flex items-center gap-2.5 px-3 py-1 rounded-lg text-left text-[12px] tracking-wider uppercase transition ${selectedId===p.id?'bg-amber-300/15 text-amber-100':'text-slate-300 hover:bg-white/10'}`}>
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{background:p.color,boxShadow:`0 0 8px ${p.color}`}}/>{p.name}
              </button>))}
            <div className="border-t border-white/10 my-1"/>
            <button onClick={()=>selectPlanet(PLUTO.id)} className={`flex items-center gap-2.5 px-3 py-1 rounded-lg text-left text-[12px] tracking-wider uppercase transition ${selectedId==='pluto'?'bg-amber-300/15 text-amber-100':'text-slate-400 hover:bg-white/10'}`}>
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{background:PLUTO.color,boxShadow:`0 0 8px ${PLUTO.color}`}}/>Pluto
              <span className="text-[9px] normal-case tracking-normal text-slate-500">dwarf</span>
            </button>
          </aside>

          {/* mobile planet chips */}
          <div className="md:hidden absolute top-3 inset-x-3 z-20 flex gap-1.5 overflow-x-auto pb-1">
            {[...PLANETS,PLUTO].map(p=>(
              <button key={p.id} onClick={()=>selectPlanet(p.id)} className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] tracking-wider uppercase border backdrop-blur ${selectedId===p.id?'bg-amber-300 text-black border-amber-300 font-semibold':'glass-soft text-slate-200'}`}>{p.name}</button>))}
          </div>

          {/* selected planet panel */}
          <AnimatePresence>
            {selected && (
              <div key={selected.id} className="absolute z-20 inset-x-3 bottom-[74px] flex justify-center md:inset-x-auto md:right-5 md:top-5 md:bottom-auto md:justify-end pointer-events-none">
                <div className="pointer-events-auto w-full flex justify-center md:justify-end">
                  <PlanetInfoPanel key={selected.id} planet={selected} onClose={closePlanet} onOpenEarth={openEarth}/>
                </div>
              </div>
            )}
          </AnimatePresence>

          {/* hint */}
          {!selected && <div className="absolute bottom-[74px] left-[185px] z-10 hidden lg:block pointer-events-none"><p className="text-[11px] text-slate-400 tracking-wider">DRAG orbit · SCROLL zoom · RIGHT-DRAG pan · CLICK a planet to visit</p></div>}

          {/* control bar */}
          <div className="absolute bottom-4 inset-x-0 z-20 flex justify-center px-3">
            <div className="glass rounded-full pl-4 pr-2 py-2 flex items-center gap-2 md:gap-3 flex-wrap justify-center max-w-full">
              <button onClick={()=>setPaused(p=>!p)} className="p-1.5 rounded-full hover:bg-white/10 text-slate-200" aria-label={paused?'Play orbits':'Pause orbits'}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>
              <span className="hidden sm:flex items-center gap-2 text-xs text-slate-300"><Gauge size={14} className="text-amber-300"/> Orbit speed
                <input type="range" min={0} max={5} step={0.1} value={speed} onChange={e=>setSpeed(parseFloat(e.target.value))} className="w-24 md:w-32"/>
                <span className="text-amber-100 w-8">{speed.toFixed(1)}×</span></span>
              <button onClick={()=>setShowLabels(s=>!s)} className={`px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 border ${showLabels?'border-amber-300/60 text-amber-100 bg-amber-300/10':'border-white/10 text-slate-300'}`}>{showLabels?<Eye size={13}/>:<EyeOff size={13}/>} Labels</button>
              <button onClick={()=>setShowOrbits(s=>!s)} className={`px-3 py-1.5 rounded-full text-xs border ${showOrbits?'border-amber-300/60 text-amber-100 bg-amber-300/10':'border-white/10 text-slate-300'}`}>Orbits</button>
              <button onClick={resetView} className="px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 border border-white/10 text-slate-200 hover:bg-white/10"><RotateCcw size={13}/> Reset view</button>
              <button onClick={toggleFs} className="p-2 rounded-full hover:bg-white/10 text-slate-200" aria-label="Toggle full screen">{isFs?<Minimize size={16}/>:<Maximize size={16}/>}</button>
            </div>
          </div>
        </section>

        {/* scale note */}
        <div className="border-y border-white/[0.06] bg-white/[0.02]">
          <p className="max-w-5xl mx-auto px-5 py-3.5 text-center text-xs text-slate-400 leading-relaxed">
            <Sparkles size={12} className="inline text-amber-300 mr-1.5 -mt-0.5"/>
            <b className="text-slate-200 font-medium">Visual scale notice:</b> planet sizes and orbital distances are compressed (logarithmic-style) so all eight planets fit one view. If Earth were a marble, Jupiter would be a basketball — and the real gap to Neptune would span kilometres. Every data panel shows true NASA values.
          </p>
        </div>

        {/* planets grid */}
        <section id="planets" className="max-w-7xl mx-auto px-5 py-20 scroll-mt-20">
          <p className="eyebrow">The eight planets</p>
          <h2 className="font-display text-4xl mt-2">Choose a world to visit</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-9">
            {PLANETS.map(p=>(
              <button key={p.id} onClick={()=>exploreFromCard(p)} className="group text-left glass-soft rounded-2xl p-5 hover:border-amber-300/40 transition hover:-translate-y-1 duration-300">
                <div className="flex items-start justify-between">
                  <div className="rounded-full" style={{width:56,height:56,background:`radial-gradient(circle at 32% 30%, ${p.accent}, ${p.color} 48%, #0a0d18 110%)`,boxShadow:`0 0 26px ${p.color}55, inset -10px -8px 18px rgba(0,0,0,.6)`}}/>
                  <span className="text-[10px] tracking-widest uppercase text-slate-400 border border-white/10 rounded-full px-2 py-1">{p.distanceAU}</span>
                </div>
                <h3 className="font-display text-2xl mt-4 group-hover:text-amber-100 transition">{p.name}</h3>
                <p className="text-[11px] tracking-widest uppercase text-slate-500 mt-0.5">{p.category}</p>
                <p className="text-[13px] text-slate-300 leading-relaxed mt-3 line-clamp-3">{p.overview}</p>
                <span className="inline-flex items-center gap-1 text-xs text-amber-300 mt-4">Visit in 3D <ChevronRight size={13} className="group-hover:translate-x-0.5 transition"/></span>
              </button>
            ))}
          </div>

          <h3 className="font-display text-2xl mt-14 flex items-center gap-3">Dwarf Planets <span className="h-px flex-1 bg-white/10"/></h3>
          <button onClick={()=>exploreFromCard(PLUTO)} className="group text-left glass-soft rounded-2xl p-5 mt-4 max-w-md w-full hover:border-amber-300/40 transition">
            <div className="flex items-center gap-4">
              <div className="rounded-full shrink-0" style={{width:52,height:52,background:`radial-gradient(circle at 32% 30%, ${PLUTO.accent}, ${PLUTO.color} 48%, #0a0d18 110%)`,boxShadow:`0 0 22px ${PLUTO.color}55, inset -9px -7px 16px rgba(0,0,0,.6)`}}/>
              <div><h4 className="font-display text-xl group-hover:text-amber-100 transition">Pluto</h4>
              <p className="text-[11px] tracking-widest uppercase text-slate-500">{PLUTO.category} · {PLUTO.distanceAU}</p></div>
            </div>
            <p className="text-[13px] text-slate-300 leading-relaxed mt-3">{PLUTO.overview}</p>
            <span className="inline-flex items-center gap-1 text-xs text-amber-300 mt-3">Visit in 3D <ChevronRight size={13}/></span>
          </button>
        </section>

        {/* Earth teaser */}
        <section className="max-w-7xl mx-auto px-5 pb-20">
          <div className="relative rounded-3xl overflow-hidden border border-sky-300/20 bg-[radial-gradient(ellipse_at_75%_20%,#123a6b_0%,#081226_45%,#03060f_100%)] p-8 md:p-12">
            <div className="absolute -right-10 -top-16 w-72 h-72 rounded-full opacity-80 pointer-events-none" style={{background:'radial-gradient(circle at 35% 35%, #9fd0ff, #2a6db0 45%, transparent 72%)'}}/>
            <p className="eyebrow relative">Continents · Cities · Monuments</p>
            <h2 className="font-display text-3xl md:text-4xl mt-2 relative">Zoom all the way home:<br/>the Earth Explorer</h2>
            <p className="text-sm text-slate-300 leading-relaxed mt-3 max-w-xl relative">Spin a realistic Earth, fly to any continent, drop into 32 world cities, and discover 20 famous monuments — from the Taj Mahal to the Sydney Opera House — with histories and photographs.</p>
            <button onClick={openEarth} className="relative mt-6 px-6 py-3 rounded-full bg-amber-300 text-black text-sm font-semibold hover:bg-amber-200 inline-flex items-center gap-2"><Globe2 size={16}/> Launch Earth Explorer</button>
          </div>
        </section>

        {/* missions teaser */}
        <section className="max-w-7xl mx-auto px-5 pb-24">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div><p className="eyebrow">Robots among the planets</p><h2 className="font-display text-3xl mt-2">Space Missions</h2></div>
            <button onClick={()=>go('missions')} className="text-sm text-amber-200 inline-flex items-center gap-1 hover:gap-2 transition-all">All missions <ChevronRight size={15}/></button>
          </div>
          <div className="grid md:grid-cols-3 gap-4 mt-6">
            {MISSIONS.slice(0,3).map(m=>(
              <button key={m.id} onClick={()=>go('missions')} className="text-left glass-soft rounded-2xl p-5 hover:border-amber-300/40 transition group">
                <Rocket size={19} style={{color:m.accent}}/>
                <h3 className="font-display text-lg mt-3 group-hover:text-amber-100">{m.name}</h3>
                <p className="text-xs text-slate-400 mt-1">{m.agency} · {m.years}</p>
                <p className="text-[13px] text-slate-300 leading-relaxed mt-2 line-clamp-2">{m.description}</p>
              </button>))}
          </div>
        </section>
        </>
      )}

      {view==='earth' && (
        <Suspense fallback={<div className="h-[calc(100vh-65px)] flex flex-col items-center justify-center gap-4"><Orbit className="text-amber-300 animate-spin" size={36} style={{animationDuration:'3s'}}/><p className="eyebrow">Loading Earth Explorer</p></div>}>
          <EarthExplorer/>
        </Suspense>
      )}
      {view==='missions' && <MissionsSection/>}
      {view==='compare' && <CompareSection/>}
      {view==='discover' && <LearnSection/>}
      </div>

      <footer id="about" className="border-t border-white/[0.07] bg-[#04060f] scroll-mt-16">
        <div className="max-w-7xl mx-auto px-5 py-14 grid md:grid-cols-3 gap-10">
          <div>
            <div className="flex items-center gap-2.5"><span className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-200 via-amber-500 to-orange-700 flex items-center justify-center text-black"><Orbit size={17}/></span><span className="font-display tracking-[0.28em]">SOLARIS</span></div>
            <p className="text-sm text-slate-400 leading-relaxed mt-4">An interactive 3D Solar System explorer — from the Sun\'s corona to the streets of Varanasi. Built with React Three Fiber and WebGL; every measurement follows NASA and ESA reference values.</p>
          </div>
          <div>
            <h4 className="eyebrow">Explore</h4>
            <div className="grid grid-cols-2 gap-2 mt-4 text-sm">
              <button className="text-left text-slate-300 hover:text-amber-200" onClick={()=>go('solar')}>Solar System</button>
              <button className="text-left text-slate-300 hover:text-amber-200" onClick={openEarth}>Earth Explorer</button>
              <button className="text-left text-slate-300 hover:text-amber-200" onClick={()=>go('missions')}>Space Missions</button>
              <button className="text-left text-slate-300 hover:text-amber-200" onClick={()=>go('compare')}>Compare Planets</button>
              <button className="text-left text-slate-300 hover:text-amber-200" onClick={()=>go('discover')}>Learn & Quiz</button>
              <button className="text-left text-slate-300 hover:text-amber-200" onClick={()=>goSolarSection('planets')}>Planet Guide</button>
            </div>
          </div>
          <div>
            <h4 className="eyebrow">Sources & credits</h4>
            <p className="text-[13px] text-slate-400 leading-relaxed mt-4">Planetary data: NASA Planetary Fact Sheets & mission archives. Geography: standard reference coordinates. Textures after the public-domain planet texture set by J. Etienne (threex.planets). Monument & mission photographs: Wikimedia Commons / Wikipedia, linked on each page.</p>
          </div>
        </div>
        <p className="text-center text-[11px] text-slate-600 pb-6">SOLARIS · Sizes & distances in the 3D view are artistically compressed; all quoted values are true to scale data.</p>
      </footer>
    </div>
  );
}
