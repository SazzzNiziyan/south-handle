import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clapperboard, ChevronDown, RotateCcw, Save, FolderOpen, X } from 'lucide-react';
import { useFilmSettings, updateEffect, updateFilmSettings, resetEffect, resetAllFilm, applyPreset, saveCustomPreset, applyCustomPreset, hasCustomPreset } from './store';
import { FILM_PRESETS } from './presets';
import type { EffectKey } from './settings';

/* Cinematic Film Effects panel — every control writes straight into the
   film store, which FilmPass reads each frame. No decorative controls. */

function SliderRow({ label, value, onChange, disabled }: { label: string; value: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <label className={`flex items-center gap-2 ${disabled ? 'opacity-40 pointer-events-none' : ''}`}>
      <span className="text-[11px] text-slate-300 w-[104px] shrink-0">{label}</span>
      <input type="range" min={0} max={100} step={1} value={Math.round(value)} aria-label={label}
        onChange={e => onChange(parseFloat(e.target.value))} className="flex-1 min-w-0" />
      <span className="text-[11px] text-amber-100 w-9 text-right tabular-nums">{Math.round(value)}%</span>
    </label>
  );
}
function ColorRow({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <div className={`flex items-center gap-2 ${disabled ? 'opacity-40 pointer-events-none' : ''}`}>
      <span className="text-[11px] text-slate-300 w-[104px] shrink-0">{label}</span>
      <input type="color" value={value} aria-label={label} onChange={e => onChange(e.target.value)}
        className="w-10 h-6 rounded cursor-pointer bg-transparent border border-white/20 p-0" />
      <span className="text-[11px] text-slate-400 font-mono uppercase">{value}</span>
    </div>
  );
}
function Toggle({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <button onClick={onToggle} aria-pressed={on} aria-label={label}
      className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${on ? 'bg-amber-300' : 'bg-white/15'}`}>
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} />
    </button>
  );
}

function Section({ title, effectKey, on, defaultOpen, children }: {
  title: string; effectKey: EffectKey; on: boolean; defaultOpen?: boolean; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="border border-white/[0.07] rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 bg-white/[0.03]">
        <button onClick={() => setOpen(o => !o)} className="flex items-center gap-1.5 flex-1 text-left" aria-expanded={open}>
          <ChevronDown size={14} className={`text-slate-400 transition-transform ${open ? 'rotate-0' : '-rotate-90'}`} />
          <span className="text-xs tracking-wider uppercase text-slate-200">{title}</span>
        </button>
        <button onClick={() => resetEffect(effectKey)} className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-amber-200" aria-label={`Reset ${title}`} title={`Reset ${title}`}>
          <RotateCcw size={12} />
        </button>
        <Toggle on={on} label={`${title} on/off`} onToggle={() => updateEffect(effectKey, { on: !on } as never)} />
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }}>
            <div className={`px-3 py-2.5 space-y-2 ${on ? '' : 'opacity-45 pointer-events-none'}`}>{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FilmPanel() {
  const s = useFilmSettings();
  const [open, setOpen] = useState(false);
  const [presetId, setPresetId] = useState('custom');
  const loadPreset = (id: string) => { setPresetId(id); if (id === 'custom') applyCustomPreset(); else applyPreset(id); };
  const selectCls = 'bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-amber-300/60 w-full';

  return (
    <>
      <button onClick={() => setOpen(o => !o)} aria-pressed={open} aria-label="Film effects panel"
        className={`px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 border transition ${s.master ? 'border-amber-300/60 bg-amber-300/10 text-amber-100' : 'border-white/10 text-slate-300'}`}>
        <Clapperboard size={13} /> Film {s.master ? 'on' : 'off'}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="fixed right-3 bottom-20 md:bottom-24 z-[75] w-[min(340px,calc(100vw-24px))] max-h-[calc(100vh-140px)] overflow-y-auto glass rounded-2xl p-4 shadow-2xl"
            role="dialog" aria-label="Cinematic film effects"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="eyebrow flex items-center gap-1.5"><Clapperboard size={13} /> Film Effects</p>
              <div className="flex items-center gap-1.5">
                <button onClick={resetAllFilm} className="px-2.5 py-1 rounded-full text-[11px] border border-white/10 hover:bg-white/10 flex items-center gap-1" title="Restore default values for every effect">
                  <RotateCcw size={11} /> Reset all
                </button>
                <button onClick={() => setOpen(false)} className="p-1.5 rounded-full hover:bg-white/10 text-slate-300" aria-label="Close film panel"><X size={15} /></button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 mt-3 bg-white/[0.03] border border-white/[0.06] rounded-xl px-3 py-2.5">
              <div>
                <p className="text-xs text-slate-100">Master film effects</p>
                <p className="text-[10px] text-slate-500">Disables the pass without losing settings</p>
              </div>
              <Toggle on={s.master} label="Master film effects" onToggle={() => updateFilmSettings({ master: !s.master })} />
            </div>
            <div className={`mt-2.5 ${s.master ? '' : 'opacity-45 pointer-events-none'}`}>
              <SliderRow label="Global intensity" value={s.global} onChange={v => updateFilmSettings({ global: v })} />
            </div>

            <div className="mt-3">
              <p className="eyebrow mb-1.5">Preset</p>
              <select value={presetId} onChange={e => loadPreset(e.target.value)} className={selectCls} aria-label="Film preset">
                {FILM_PRESETS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                {hasCustomPreset() && <option value="custom">My saved preset</option>}
              </select>
              <div className="flex gap-1.5 mt-2">
                <button onClick={() => { saveCustomPreset(); setPresetId('custom'); }} className="flex-1 px-2.5 py-1.5 rounded-full text-[11px] border border-white/10 hover:bg-white/10 flex items-center justify-center gap-1.5">
                  <Save size={12} /> Save preset
                </button>
                <button onClick={() => loadPreset('custom')} disabled={!hasCustomPreset()} className="flex-1 px-2.5 py-1.5 rounded-full text-[11px] border border-white/10 hover:bg-white/10 disabled:opacity-40 flex items-center justify-center gap-1.5">
                  <FolderOpen size={12} /> Load preset
                </button>
              </div>
              <p className="text-[10px] text-slate-500 mt-1.5 leading-relaxed">Presets write real parameters — keep tweaking anything afterwards.</p>
            </div>

            <div className={`mt-4 space-y-2 ${s.master ? '' : 'opacity-45 pointer-events-none'}`}>
              <Section title="Film grain" effectKey="grain" on={s.grain.on} defaultOpen>
                <SliderRow label="Density" value={s.grain.density} onChange={v => updateEffect('grain', { density: v })} />
                <SliderRow label="Size" value={s.grain.size} onChange={v => updateEffect('grain', { size: v })} />
                <SliderRow label="Speed" value={s.grain.speed} onChange={v => updateEffect('grain', { speed: v })} />
                <SliderRow label="Intensity" value={s.grain.intensity} onChange={v => updateEffect('grain', { intensity: v })} />
              </Section>
              <Section title="Haze" effectKey="haze" on={s.haze.on}>
                <SliderRow label="Density" value={s.haze.density} onChange={v => updateEffect('haze', { density: v })} />
                <SliderRow label="Intensity" value={s.haze.intensity} onChange={v => updateEffect('haze', { intensity: v })} />
                <SliderRow label="Depth" value={s.haze.depth} onChange={v => updateEffect('haze', { depth: v })} />
                <ColorRow label="Color" value={s.haze.color} onChange={v => updateEffect('haze', { color: v })} />
              </Section>
              <Section title="Fog" effectKey="fog" on={s.fog.on}>
                <SliderRow label="Density" value={s.fog.density} onChange={v => updateEffect('fog', { density: v })} />
                <SliderRow label="Intensity" value={s.fog.intensity} onChange={v => updateEffect('fog', { intensity: v })} />
                <SliderRow label="Height" value={s.fog.height} onChange={v => updateEffect('fog', { height: v })} />
                <SliderRow label="Distance" value={s.fog.distance} onChange={v => updateEffect('fog', { distance: v })} />
                <ColorRow label="Color" value={s.fog.color} onChange={v => updateEffect('fog', { color: v })} />
              </Section>
              <Section title="Halation" effectKey="halation" on={s.halation.on}>
                <SliderRow label="Intensity" value={s.halation.intensity} onChange={v => updateEffect('halation', { intensity: v })} />
                <SliderRow label="Radius" value={s.halation.radius} onChange={v => updateEffect('halation', { radius: v })} />
                <SliderRow label="Threshold" value={s.halation.threshold} onChange={v => updateEffect('halation', { threshold: v })} />
                <ColorRow label="Color" value={s.halation.color} onChange={v => updateEffect('halation', { color: v })} />
              </Section>
              <Section title="Lens distortion" effectKey="distortion" on={s.distortion.on}>
                <SliderRow label="Amount" value={s.distortion.amount} onChange={v => updateEffect('distortion', { amount: v })} />
                <SliderRow label="Chromatic aberration" value={s.distortion.chromatic} onChange={v => updateEffect('distortion', { chromatic: v })} />
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-300 w-[104px] shrink-0">Type</span>
                  <div className="flex gap-1.5">
                    {(['barrel', 'pincushion'] as const).map(t => (
                      <button key={t} onClick={() => updateEffect('distortion', { type: t })}
                        className={`px-2.5 py-1 rounded-full text-[11px] capitalize border transition ${s.distortion.type === t ? 'border-amber-300 bg-amber-300/15 text-amber-100' : 'border-white/10 text-slate-300 hover:bg-white/10'}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </Section>
              <Section title="Lens flare" effectKey="flare" on={s.flare.on}>
                <SliderRow label="Intensity" value={s.flare.intensity} onChange={v => updateEffect('flare', { intensity: v })} />
                <SliderRow label="Threshold" value={s.flare.threshold} onChange={v => updateEffect('flare', { threshold: v })} />
                <SliderRow label="Size" value={s.flare.size} onChange={v => updateEffect('flare', { size: v })} />
                <ColorRow label="Color" value={s.flare.color} onChange={v => updateEffect('flare', { color: v })} />
              </Section>
              <Section title="Vignette" effectKey="vignette" on={s.vignette.on}>
                <SliderRow label="Intensity" value={s.vignette.intensity} onChange={v => updateEffect('vignette', { intensity: v })} />
                <SliderRow label="Size" value={s.vignette.size} onChange={v => updateEffect('vignette', { size: v })} />
                <SliderRow label="Smoothness" value={s.vignette.smoothness} onChange={v => updateEffect('vignette', { smoothness: v })} />
                <SliderRow label="Roundness" value={s.vignette.roundness} onChange={v => updateEffect('vignette', { roundness: v })} />
              </Section>
            </div>
            <p className="text-[10px] text-slate-500 mt-3 leading-relaxed">Applied by a GPU shader pass in every 3D view. Settings save automatically.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}