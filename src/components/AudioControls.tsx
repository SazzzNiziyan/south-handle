import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Volume2, VolumeX, Music, Waves, Zap, X, Clapperboard } from 'lucide-react'
import { audio, type Soundscape } from '../audio/engine'

const ENV_LABEL: Record<Soundscape, string> = { space: 'Deep space ambience', sahara: 'Sahara wind', amazon: 'Amazon rainforest', city: 'City ambience' };

export default function AudioControls() {
  const [started, setStarted] = useState(false);
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [ambientOn, setAmbientOn] = useState(true);
  const [sfxOn, setSfxOn] = useState(true);
  const [musicOn, setMusicOn] = useState(true);
  const [musicVol, setMusicVol] = useState(0.55);
  const [env, setEnv] = useState<Soundscape>('space');

  const toggleMute = () => { const m = !muted; setMuted(m); audio.setMuted(m); };
  const changeVol = (v: number) => { setVolume(v); audio.setVolume(v); if (v > 0 && muted) { setMuted(false); audio.setMuted(false); } };
  const start = () => {
    audio.start(); audio.setVolume(volume); audio.setAmbientOn(ambientOn); audio.setSfxOn(sfxOn);
    audio.setMusicVolume(musicVol); audio.setMusicOn(musicOn);
    audio.setEnvironment(env);
    setStarted(true); setOpen(true);
    setTimeout(() => audio.discovery(), 150);
  };

  return (
    <div className="fixed bottom-5 right-4 z-[80] flex flex-col items-end gap-2">
      <AnimatePresence>
        {open && started && (
          <motion.div initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.97 }}
            className="glass rounded-2xl p-4 w-[280px]">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Sound</p>
              <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-white" aria-label="Close audio controls"><X size={16} /></button>
            </div>
            <p className="text-xs text-amber-100/80 mt-1.5 flex items-center gap-1.5"><Waves size={13} /> {ENV_LABEL[env]}</p>
            <div className="flex items-center gap-2 mt-3">
              <button onClick={toggleMute} className="p-2 rounded-full bg-white/[0.06] hover:bg-white/10" aria-label={muted ? 'Unmute' : 'Mute'}>{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
              <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => changeVol(parseFloat(e.target.value))} className="flex-1" aria-label="Volume" />
              <span className="text-xs text-slate-300 w-9 text-right">{Math.round(volume * 100)}%</span>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <button onClick={() => { const v = !ambientOn; setAmbientOn(v); audio.setAmbientOn(v); }}
                className={`px-3 py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 border ${ambientOn ? 'border-amber-300/60 bg-amber-300/10 text-amber-100' : 'border-white/10 text-slate-400'}`}>
                <Music size={13} /> Ambient {ambientOn ? 'on' : 'off'}
              </button>
              <button onClick={() => { const v = !sfxOn; setSfxOn(v); audio.setSfxOn(v); }}
                className={`px-3 py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 border ${sfxOn ? 'border-amber-300/60 bg-amber-300/10 text-amber-100' : 'border-white/10 text-slate-400'}`}>
                <Zap size={13} /> Effects {sfxOn ? 'on' : 'off'}
              </button>
            </div>
            <div className="mt-3 bg-white/[0.03] border border-white/[0.06] rounded-xl p-3">
              <div className="flex items-center justify-between">
                <p className="eyebrow flex items-center gap-1.5"><Clapperboard size={12} /> Film score</p>
                <button onClick={() => { const v = !musicOn; setMusicOn(v); audio.setMusicOn(v); }}
                  className={`px-2.5 py-1 rounded-full text-[11px] border ${musicOn ? 'border-amber-300/60 bg-amber-300/10 text-amber-100' : 'border-white/10 text-slate-400'}`}
                  aria-pressed={musicOn}>
                  {musicOn ? 'Music on' : 'Music off'}
                </button>
              </div>
              <div className="flex items-center gap-2 mt-2.5">
                <Music size={14} className={musicOn ? 'text-amber-200' : 'text-slate-500'} />
                <input type="range" min={0} max={1} step={0.05} value={musicVol} disabled={!musicOn}
                  onChange={(e) => { const v = parseFloat(e.target.value); setMusicVol(v); audio.setMusicVolume(v); }}
                  className="flex-1 disabled:opacity-40" aria-label="Music volume" />
                <span className="text-xs text-slate-300 w-9 text-right">{Math.round(musicVol * 100)}%</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">Original cinematic score, synthesized live — independent of ambience and effects.</p>
            </div>
            <div className="flex gap-1.5 mt-3 flex-wrap">
              {(['space', 'sahara', 'amazon', 'city'] as Soundscape[]).map(e => (
                <button key={e} onClick={() => { setEnv(e); audio.setEnvironment(e); }}
                  className={`px-2.5 py-1 rounded-full text-[11px] capitalize border ${env === e ? 'border-amber-300 bg-amber-300/15 text-amber-100' : 'border-white/10 text-slate-400 hover:bg-white/10'}`}>{e}</button>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 mt-3 leading-relaxed">Synthesized live — no audio files. Each environment (space, desert, rainforest, city) layers its own ambience.</p>
          </motion.div>
        )}
      </AnimatePresence>
      <button onClick={() => { if (!started) start(); else { setOpen(o => !o); } }}
        className="glass rounded-full pl-3 pr-4 py-2.5 flex items-center gap-2 text-xs tracking-wider uppercase hover:border-amber-300/50 transition shadow-lg"
        aria-label={started ? 'Audio controls' : 'Enable sound'}>
        {started ? (muted ? <VolumeX size={16} className="text-slate-300" /> : <Volume2 size={16} className="text-amber-300" />) : <Music size={16} className="text-amber-300" />}
        <span className="hidden sm:inline">{started ? 'Sound' : 'Enable sound'}</span>
      </button>
    </div>
  );
}
