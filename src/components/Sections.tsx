import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Rocket, Globe2, Sparkles, ChevronLeft, ChevronRight, CheckCircle2, BookOpen, FlaskConical, ExternalLink, Trophy, Lightbulb } from 'lucide-react'
import { ALL_BODIES, type Planet } from '../data/planets'
import { landmarksFor } from '../data/landmarks'
import { MISSIONS, TIMELINE, QUIZ, type Mission } from '../data/missions'

/* ---------------- Planet info panel ---------------- */
const TABS = ['Overview','Surface','Atmosphere','Exploration','Landmarks','Facts','Moons'] as const;
function useWikiImg(title:string|null){
  const [url,setUrl]=useState<string|null>(null);
  useEffect(()=>{ if(!title){setUrl(null);return;} let a=true;
    fetch(`https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&origin=*&pithumbsize=700&titles=${encodeURIComponent(title)}`).then(r=>r.ok?r.json():null)
      .then(j=>{ if(a&&j){ const pages=j?.query?.pages; const page=pages?Object.values<any>(pages)[0]:null; setUrl(page?.thumbnail?.source??null); } }).catch(()=>{});
    return ()=>{a=false;}; },[title]);
  return url;
}
function LandmarkCard({lm,accent}:{lm:{name:string;location:string;formed:string;why:string;wiki:string};accent:string}){
  const img=useWikiImg(lm.wiki);
  return (
    <div className="rounded-xl overflow-hidden border border-white/10 bg-white/[0.03]">
      <div className="h-36 bg-[#0a101e] flex items-center justify-center relative">
        {img? <img src={img} alt={lm.name} className="absolute inset-0 w-full h-full object-cover" loading="lazy"/> :
          <p className="text-[11px] text-slate-500 px-4 text-center">Photograph loading or unavailable offline</p>}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a101e] via-transparent to-transparent"/>
        <span className="absolute bottom-2 left-3 text-sm font-display" style={{color:accent}}>{lm.name}</span>
      </div>
      <div className="p-3">
        <p className="text-[11px] uppercase tracking-widest text-slate-400">{lm.location}</p>
        <p className="text-[13px] leading-relaxed mt-2"><span className="text-slate-400">How it formed: </span>{lm.formed}</p>
        <p className="text-[13px] leading-relaxed mt-1.5"><span className="text-slate-400">Why it matters: </span>{lm.why}</p>
        <a href={`https://en.wikipedia.org/wiki/${lm.wiki}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-amber-200 mt-2 hover:underline"><ExternalLink size={11}/> imagery & sources (NASA/ESA via Wikimedia)</a>
      </div>
    </div>
  );
}
export function PlanetInfoPanel({planet,onClose,onOpenEarth}:{planet:Planet;onClose:()=>void;onOpenEarth?:()=>void}){
  const [tab,setTab]=useState<(typeof TABS)[number]>('Overview');
  const stats:[string,string][]=[
    ['Distance from Sun',`${planet.distanceKm} · ${planet.distanceAU}`],
    ['Diameter',`${planet.diameterKm.toLocaleString()} km`],
    ['Mass',planet.mass],['Surface gravity',planet.gravity],
    ['Rotation period',planet.rotationPeriod],['Orbital period',planet.orbitalPeriod],
    ['Average temperature',planet.temperature],['Known moons',String(planet.moonsCount)],
  ];
  const body = tab==='Overview'?planet.overview: tab==='Surface'?planet.surface: tab==='Atmosphere'?planet.atmosphereDetail: tab==='Exploration'?planet.exploration:'';
  return (
    <motion.div initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} exit={{opacity:0,y:10}} className="glass rounded-2xl w-full max-w-[430px] max-h-[calc(100vh-185px)] overflow-y-auto">
      <div className="p-5 pb-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-4">
            <div className="shrink-0 rounded-full floaty" style={{width:64,height:64,background:`radial-gradient(circle at 32% 30%, ${planet.accent}ee, ${planet.color} 45%, #0a0d18 105%)`,boxShadow:`0 0 34px ${planet.color}66, inset -12px -10px 24px rgba(0,0,0,.65)`}}/>
            <div>
              <p className="eyebrow">{planet.category}</p>
              <h2 className="font-display text-3xl leading-none mt-1">{planet.name}</h2>
              <p className="text-xs text-slate-400 mt-1.5">{planet.moonsCount} known moon{planet.moonsCount===1?'':'s'} · {planet.distanceAU} from Sun</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close planet panel" className="text-slate-400 hover:text-white p-1"><X size={20}/></button>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-4">
          {stats.map(([k,v])=>(
            <div key={k} className="bg-white/[0.04] border border-white/[0.06] rounded-lg px-3 py-2">
              <p className="text-[10px] uppercase tracking-widest text-slate-400">{k}</p><p className="text-[13px] mt-0.5 text-slate-100">{v}</p>
            </div>))}
        </div>
        <div className="bg-white/[0.04] border border-white/[0.06] rounded-lg px-3 py-2 mt-2">
          <p className="text-[10px] uppercase tracking-widest text-slate-400">Atmospheric composition</p><p className="text-[13px] mt-0.5">{planet.atmosphere}</p>
        </div>
        <div className="flex gap-1 mt-4 overflow-x-auto pb-1 -mx-0.5 px-0.5">
          {TABS.map(t=>(
            <button key={t} onClick={()=>setTab(t)} className={`px-2.5 py-1.5 rounded-full text-[11px] whitespace-nowrap border transition ${tab===t?'bg-amber-300 text-black border-amber-300 font-medium':'border-white/15 text-slate-300 hover:bg-white/10'}`}>{t}</button>
          ))}
        </div>
      </div>
      <div className="p-5 pt-3">
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{opacity:0,x:8}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-8}} transition={{duration:0.18}}>
            {tab==='Facts' && (
              <ul className="space-y-2.5">{planet.facts.map(f=>(
                <li key={f} className="text-sm leading-relaxed text-slate-200 flex gap-2.5 bg-white/[0.03] border border-white/[0.05] rounded-lg p-3"><Sparkles size={15} className="text-amber-300 shrink-0 mt-0.5"/>{f}</li>))}
              </ul>
            )}
            {tab==='Moons' && (
              planet.moons.length===0 ? <p className="text-sm text-slate-300 leading-relaxed">{planet.name} has no moons. {planet.id==='venus'||planet.id==='mercury'?'Theories suggest any moon would have been destabilised by solar tides over billions of years.':''}</p> :
              <div className="space-y-3">{planet.moons.map(m=>(
                <div key={m.name} className="bg-white/[0.03] border border-white/[0.05] rounded-lg p-3 flex gap-3">
                  <div className="w-10 h-10 rounded-full shrink-0" style={{background:`radial-gradient(circle at 35% 32%, #ffffffcc, ${planet.color} 55%, #11152a)`,boxShadow:'inset -6px -5px 12px rgba(0,0,0,.6)'}}/>
                  <div><p className="text-sm font-medium">{m.name} {m.diameterKm&&<span className="text-slate-400 font-normal">· {m.diameterKm}</span>}</p>
                  <p className="text-[13px] text-slate-300 leading-relaxed mt-0.5">{m.description}</p></div>
                </div>))}
                <p className="text-xs text-slate-500">{planet.name} has {planet.moonsCount} known moons in total; the notable ones are shown above.</p>
              </div>
            )}
            {tab==='Landmarks' && (
              <div className="space-y-4">
                {landmarksFor(planet.id).length===0 && <p className="text-sm text-slate-300">No landmark dossier for this world yet.</p>}
                {landmarksFor(planet.id).map(lm=><LandmarkCard key={lm.name} lm={lm} accent={planet.accent}/>)}
              </div>
            )}
            {body && <p className="text-sm leading-[1.75] text-slate-200">{body}</p>}
            {tab==='Surface' && (
              <div className="grid gap-2 mt-4">{planet.features.map(f=>(
                <div key={f.name} className="border-l-2 pl-3 py-0.5" style={{borderColor:planet.accent}}>
                  <p className="text-sm font-medium text-amber-100">{f.name}</p><p className="text-[13px] text-slate-400 leading-relaxed">{f.description}</p>
                </div>))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        {planet.id==='earth' && onOpenEarth && (
          <button onClick={onOpenEarth} className="mt-4 w-full py-2.5 rounded-full bg-amber-300 text-black text-sm font-semibold hover:bg-amber-200 flex items-center justify-center gap-2"><Globe2 size={16}/> Open Earth Explorer — continents, cities & monuments</button>
        )}
        {planet.id==='pluto' && <p className="mt-4 text-xs text-slate-500">Pluto is classified as a dwarf planet (IAU, 2006). Its orbit is tilted and elliptical, crossing inside Neptune\'s path once per revolution.</p>}
      </div>
    </motion.div>
  );
}

/* ---------------- Missions ---------------- */
function useWiki(title:string|null){
  const [url,setUrl]=useState<string|null>(null);
  useEffect(()=>{ if(!title){setUrl(null);return;} let a=true;
    fetch(`https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&origin=*&pithumbsize=900&titles=${encodeURIComponent(title)}`).then(r=>r.ok?r.json():null)
      .then(j=>{ if(a&&j){ const pages=j?.query?.pages; const page=pages?Object.values<any>(pages)[0]:null; setUrl(page?.thumbnail?.source??null); } }).catch(()=>{});
    return ()=>{a=false;}; },[title]);
  return url;
}
export function MissionsSection(){
  const [sel,setSel]=useState<Mission|null>(null);
  const img=useWiki(sel?.wiki??null);
  return (
    <section className="max-w-7xl mx-auto px-5 py-20" id="missions">
      <p className="eyebrow">Humanity among the planets</p>
      <h2 className="font-display text-4xl mt-2">Space Missions</h2>
      <p className="text-slate-400 max-w-2xl mt-3 leading-relaxed text-sm">From Voyager\'s interstellar drift to Parker Solar Probe skimming the Sun\'s corona — the fleet that revealed the Solar System.</p>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
        {MISSIONS.map(m=>(
          <button key={m.id} onClick={()=>setSel(m)} className="text-left glass-soft rounded-2xl p-5 hover:border-amber-300/40 hover:-translate-y-0.5 transition group">
            <div className="flex items-center justify-between"><Rocket size={20} style={{color:m.accent}}/><span className="text-[11px] text-slate-400">{m.years}</span></div>
            <h3 className="font-display text-xl mt-3 group-hover:text-amber-100 transition">{m.name}</h3>
            <p className="text-xs text-slate-400 mt-1">{m.agency}</p>
            <p className="text-sm text-slate-300 leading-relaxed mt-3 line-clamp-3">{m.description}</p>
            <p className="text-xs mt-4" style={{color:m.accent}}>{m.destination} →</p>
          </button>
        ))}
      </div>
      <AnimatePresence>
        {sel && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center p-3" onClick={()=>setSel(null)}>
            <motion.div initial={{y:30,opacity:0}} animate={{y:0,opacity:1}} exit={{y:20,opacity:0}} onClick={e=>e.stopPropagation()} className="glass rounded-2xl max-w-3xl w-full max-h-[88vh] overflow-y-auto">
              <div className="relative h-56 bg-[#0a101e] flex items-center justify-center overflow-hidden">
                {img? <img src={img} alt={sel.name} className="absolute inset-0 w-full h-full object-cover opacity-90"/> :
                  <div className="text-center"><Rocket size={44} style={{color:sel.accent}} className="mx-auto"/><p className="text-xs text-slate-400 mt-2">Loading image…</p></div>}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a101e] via-transparent to-transparent"/>
                <button onClick={()=>setSel(null)} className="absolute top-3 right-3 glass rounded-full p-2 text-white"><X size={17}/></button>
                <div className="absolute bottom-4 left-5"><p className="eyebrow">{sel.agency} · {sel.years}</p><h3 className="font-display text-3xl mt-1">{sel.name}</h3></div>
              </div>
              <div className="p-6">
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10">Destination: {sel.destination}</span>
                  <span className="px-3 py-1.5 rounded-full border" style={{color:sel.accent,borderColor:sel.accent+'55'}}>{sel.status}</span>
                </div>
                <p className="text-sm leading-[1.8] text-slate-200 mt-4">{sel.description}</p>
                <h4 className="eyebrow mt-5 mb-2">Key achievements</h4>
                <ul className="space-y-2">{sel.achievements.map(a=>(
                  <li key={a} className="text-sm text-slate-300 flex gap-2"><CheckCircle2 size={15} className="text-amber-300 shrink-0 mt-0.5"/>{a}</li>))}
                </ul>
                <a href={`https://en.wikipedia.org/wiki/${sel.wiki}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-5 px-4 py-2 rounded-full bg-amber-300 text-black text-sm font-medium hover:bg-amber-200"><ExternalLink size={14}/> Read more on Wikipedia</a>
                <p className="text-[11px] text-slate-500 mt-3">Imagery via Wikimedia Commons.</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ---------------- Comparison ---------------- */
function Bar({label,aVal,bVal,aMax,bMax,aColor,bColor,format}:{label:string;aVal:number;bVal:number;aMax:number;bMax:number;aColor:string;bColor:string;format:(n:number)=>string}){
  const pa=Math.max(2,Math.abs(aVal)/aMax*100), pb=Math.max(2,Math.abs(bVal)/bMax*100);
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-400"><span>{label}</span></div>
      <div className="flex items-center gap-3 mt-1.5">
        <span className="text-xs w-28 text-right" style={{color:aColor}}>{format(aVal)}</span>
        <div className="flex-1 flex justify-end"><div className="h-3 rounded-full transition-all duration-700" style={{width:`${pa}%`,background:aColor}}/></div>
        <div className="w-px h-4 bg-white/20"/>
        <div className="flex-1"><div className="h-3 rounded-full transition-all duration-700" style={{width:`${pb}%`,background:bColor}}/></div>
        <span className="text-xs w-28" style={{color:bColor}}>{format(bVal)}</span>
      </div>
    </div>
  );
}
export function CompareSection(){
  const [aId,setAId]=useState('earth'); const [bId,setBId]=useState('jupiter');
  const A=ALL_BODIES.find(p=>p.id===aId)!, B=ALL_BODIES.find(p=>p.id===bId)!;
  const size=(p:Planet)=> Math.round(16+Math.sqrt(p.diameterKm)/Math.sqrt(139820)*230);
  const selCls="bg-black/50 border border-white/15 rounded-full px-4 py-2.5 text-sm outline-none focus:border-amber-300/60 w-full";
  const rows = useMemo(()=>[
    {label:'Diameter',a:A.compare.diameter,b:B.compare.diameter,max:139820,fmt:(n:number)=>`${n.toLocaleString()} km`},
    {label:'Mass (×10²⁴ kg, log scale for display)',a:Math.log10(A.compare.mass*10+1)*10,b:Math.log10(B.compare.mass*10+1)*10,max:45,fmt:(n:number)=>`${(A===A? '':'')}${''}`.trim()||'' , rawA:A.mass,rawB:B.mass},
    {label:'Surface gravity',a:A.compare.gravity,b:B.compare.gravity,max:25,fmt:(n:number)=>`${n.toFixed(1)} m/s²`},
    {label:'Average temperature',a:Math.abs(A.compare.tempC),b:Math.abs(B.compare.tempC),max:470,fmt:(n:number)=>`${n} °C*`},
    {label:'Orbital period',a:Math.log10(A.compare.orbitalDays+1)*100,b:Math.log10(B.compare.orbitalDays+1)*100,max:520,fmt:(_n:number)=>'',rawA:A.orbitalPeriod,rawB:B.orbitalPeriod},
    {label:'Rotation period',a:Math.abs(A.compare.rotationHours),b:Math.abs(B.compare.rotationHours),max:6000,fmt:(n:number)=>`${Math.round(n).toLocaleString()} h*`},
  ],[A,B]);
  return (
    <section className="max-w-6xl mx-auto px-5 py-20" id="compare">
      <p className="eyebrow">Two worlds, side by side</p>
      <h2 className="font-display text-4xl mt-2">Planet Comparison</h2>
      <div className="grid sm:grid-cols-[1fr_auto_1fr] gap-4 items-end mt-8 max-w-2xl">
        <label className="block"><span className="text-xs text-slate-400">Planet A</span>
          <select value={aId} onChange={e=>setAId(e.target.value)} className={selCls}>{ALL_BODIES.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <span className="font-display text-2xl text-slate-500 pb-2 text-center">vs</span>
        <label className="block"><span className="text-xs text-slate-400">Planet B</span>
          <select value={bId} onChange={e=>setBId(e.target.value)} className={selCls}>{ALL_BODIES.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      </div>

      <div className="glass rounded-2xl p-6 md:p-8 mt-5">
        <div className="flex items-end justify-center gap-10 md:gap-20 py-4">
          {[A,B].map((p,i)=>(
            <div key={p.id+i} className="text-center">
              <div className="mx-auto rounded-full transition-all duration-700" style={{width:size(p),height:size(p),background:`radial-gradient(circle at 32% 30%, ${p.accent}, ${p.color} 48%, #0a0d18 108%)`,boxShadow:`0 0 ${size(p)/2}px ${p.color}55, inset -${size(p)/6}px -${size(p)/8}px ${size(p)/3}px rgba(0,0,0,.65)`}}/>
              <p className="font-display text-xl mt-3" style={{color:p.accent}}>{p.name}</p>
              <p className="text-xs text-slate-400">{p.category}</p>
            </div>))}
        </div>
        <div className="space-y-5 mt-4">
          {rows.map(r=>(
            <Bar key={r.label} label={r.label} aVal={r.a} bVal={r.b} aMax={r.max} bMax={r.max} aColor={A.accent} bColor={B.accent}
              format={(byIdx:number)=>{ // @ts-ignore idx not available; use raw if present via closure check
                return (r as any).rawA ? (byIdx===(r as any).a ? (r as any).rawA : (r as any).rawB) : r.fmt(byIdx); }}/>
          ))}
        </div>
        <p className="text-[11px] text-slate-500 mt-5">* Temperature bars compare magnitude; rotation uses absolute hours (retrograde planets marked below). Mass & orbital bars use a log scale so dwarf planets remain visible beside Jupiter. Diameter spheres scaled by √diameter.</p>
        <div className="grid md:grid-cols-2 gap-3 mt-4 text-sm">
          {[A,B].map(p=>(
            <div key={p.id} className="bg-white/[0.03] rounded-xl p-4 border border-white/[0.06]">
              <p className="font-medium" style={{color:p.accent}}>{p.name} atmosphere</p>
              <p className="text-slate-300 mt-1">{p.atmosphere}</p>
              <p className="text-slate-400 mt-1 text-[13px]">It would take {p.orbitalPeriod.toLowerCase()} to orbit the Sun once. {p.moonsCount} known moons.</p>
            </div>))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Learn / Discover ---------------- */
export function LearnSection(){
  const [qi,setQi]=useState(0); const [picked,setPicked]=useState<number|null>(null); const [score,setScore]=useState(0); const [done,setDone]=useState(false);
  const facts = useMemo(()=>ALL_BODIES.flatMap(p=>p.facts.map(f=>({planet:p.name,f,color:p.color}))),[]);
  const [fi,setFi]=useState(0);
  useEffect(()=>{ const t=setInterval(()=>setFi(i=>(i+1)%facts.length),6000); return ()=>clearInterval(t); },[facts.length]);
  const q=QUIZ[qi];
  const answer=(i:number)=>{ if(picked!==null) return; setPicked(i); if(i===q.answer) setScore(s=>s+1); };
  const next=()=>{ if(qi+1>=QUIZ.length){ setDone(true); } else { setQi(qi+1); setPicked(null);} };
  const restart=()=>{ setQi(0); setPicked(null); setScore(0); setDone(false); };
  return (
    <section className="max-w-7xl mx-auto px-5 py-20" id="learn">
      <p className="eyebrow">Astronomy Learning Center</p>
      <h2 className="font-display text-4xl mt-2">Discover</h2>

      {/* rotating fact */}
      <div className="glass rounded-2xl p-6 mt-8 relative overflow-hidden">
        <Lightbulb className="text-amber-300" size={22}/>
        <AnimatePresence mode="wait">
          <motion.div key={fi} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:0.35}}>
            <p className="text-lg leading-relaxed mt-3 max-w-3xl">{facts[fi].f}</p>
            <p className="text-xs mt-2" style={{color:facts[fi].color}}>— about {facts[fi].planet}</p>
          </motion.div>
        </AnimatePresence>
        <div className="flex items-center gap-2 mt-4">
          <button onClick={()=>setFi((fi-1+facts.length)%facts.length)} className="glass-soft rounded-full p-2 hover:bg-white/10"><ChevronLeft size={15}/></button>
          <button onClick={()=>setFi((fi+1)%facts.length)} className="glass-soft rounded-full p-2 hover:bg-white/10"><ChevronRight size={15}/></button>
          <span className="text-xs text-slate-500 ml-1">{fi+1} / {facts.length} facts</span>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mt-6 items-start">
        {/* quiz */}
        <div className="glass rounded-2xl p-6">
          <h3 className="font-display text-2xl flex items-center gap-2"><Trophy size={20} className="text-amber-300"/> Astronomy Quiz</h3>
          {!done ? <>
            <p className="text-xs text-slate-400 mt-2">Question {qi+1} of {QUIZ.length} · Score {score}</p>
            <div className="h-1.5 bg-white/10 rounded-full mt-3 overflow-hidden"><div className="h-full bg-amber-300 transition-all" style={{width:`${(qi)/QUIZ.length*100}%`}}/></div>
            <p className="text-base leading-relaxed mt-5">{q.q}</p>
            <div className="grid gap-2 mt-4">
              {q.options.map((o,i)=>{
                const isPicked=picked===i, isRight=i===q.answer, answered=picked!==null;
                return <button key={o} onClick={()=>answer(i)} className={`text-left px-4 py-3 rounded-xl border text-sm transition ${answered&&isRight?'border-emerald-400/70 bg-emerald-400/10 text-emerald-100':answered&&isPicked?'border-red-400/70 bg-red-400/10 text-red-100':'border-white/10 bg-white/[0.03] hover:bg-white/10'}`}>
                  <span className="text-slate-500 mr-2">{'ABCD'[i]}.</span>{o}
                </button>;})}
            </div>
            {picked!==null && <>
              <p className="text-sm text-slate-300 leading-relaxed mt-4 bg-white/[0.04] rounded-lg p-3">{q.why}</p>
              <button onClick={next} className="mt-4 px-5 py-2.5 rounded-full bg-amber-300 text-black text-sm font-semibold hover:bg-amber-200">{qi+1>=QUIZ.length?'See result':'Next question'}</button>
            </>}
          </> : <div className="text-center py-8">
              <p className="font-display text-4xl">{score} / {QUIZ.length}</p>
              <p className="text-slate-400 text-sm mt-2">{score>=5?'Outstanding — you navigate like a mission planner.':score>=3?'Well done — the Solar System is opening up to you.':'Keep exploring the planets above and try again.'}</p>
              <button onClick={restart} className="mt-5 px-5 py-2.5 rounded-full bg-amber-300 text-black text-sm font-semibold">Play again</button>
            </div>}
        </div>

        {/* concepts */}
        <div className="grid gap-3">
          {[
            {icon:BookOpen,t:'Reading the Sky',b:'An Astronomical Unit (AU) is Earth–Sun distance, 149.6 million km. Light from the Sun takes 8 minutes 20 seconds to reach us — when you look at the Sun, you see it as it was eight minutes ago.'},
            {icon:FlaskConical,t:'Why Are Planets Round?',b:'Gravity pulls every surface point toward the centre. For worlds larger than a few hundred kilometres, that crushing equality wins over rock strength, sculpting a sphere. Small asteroids stay lumpy.'},
            {icon:Sparkles,t:'The Habitable Zone',b:'Around a star, a ring where liquid water can persist on a rocky surface. Earth sits safely inside ours; Mars teeters at its cold edge, Venus long ago boiled out of it.'},
          ].map(c=>(
            <div key={c.t} className="glass-soft rounded-2xl p-5">
              <h4 className="font-display text-lg flex items-center gap-2"><c.icon size={17} className="text-amber-300"/>{c.t}</h4>
              <p className="text-sm text-slate-300 leading-relaxed mt-2">{c.b}</p>
            </div>))}
        </div>
      </div>

      {/* timeline */}
      <h3 className="font-display text-3xl mt-16">A Brief History of Everything Around Us</h3>
      <p className="text-slate-400 text-sm mt-2 max-w-2xl">From collapsing nebula to spacecraft — the 4.6-billion-year story of our Solar System.</p>
      <div className="relative mt-8 pl-6 md:pl-10">
        <div className="absolute left-[7px] md:left-[15px] top-1 bottom-1 w-px bg-gradient-to-b from-amber-300/60 via-sky-400/40 to-transparent"/>
        <div className="space-y-6">
          {TIMELINE.map((t,i)=>(
            <motion.div key={t.title} initial={{opacity:0,x:-14}} whileInView={{opacity:1,x:0}} viewport={{once:true,margin:'-40px'}} transition={{duration:0.4,delay:Math.min(i*0.04,0.2)}} className="relative">
              <span className="absolute -left-6 md:-left-10 top-1.5 w-[15px] h-[15px] md:w-[31px] md:h-[31px] rounded-full border border-amber-300/70 bg-[#0a101e] flex items-center justify-center text-[9px] text-amber-200">{i+1}</span>
              <p className="eyebrow">{t.year}</p>
              <h4 className="font-display text-lg mt-1">{t.title}</h4>
              <p className="text-sm text-slate-300 leading-relaxed max-w-3xl mt-1">{t.text}</p>
            </motion.div>))}
        </div>
      </div>
    </section>
  );
}
