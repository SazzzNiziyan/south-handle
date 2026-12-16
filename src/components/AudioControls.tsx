import { useEffect, useReducer, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Volume2, VolumeX, Music, Waves, Zap, X, Play, Pause, SkipBack, SkipForward, Repeat, Repeat1, ListMusic } from 'lucide-react'
import { audio, type Soundscape, type RepeatMode } from '../audio/engine'
import { MUSIC_TRACKS, trackById, type MusicTrack } from '../data/musicTracks'

const ENV_LABEL: Record<Soundscape, string> = { space: 'Deep space ambience', sahara: 'Sahara wind', amazon: 'Amazon rainforest', city: 'City ambience' };

function fmtTime(s: number) {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
}

function Artwork({ track, size }: { track: MusicTrack; size: number }) {
  if (track.artworkPath) {
    return <img src={track.artworkPath} alt="" className="rounded-lg object-cover shrink-0" style={{ width: size, height: size }} />;
  }
  const initials = track.title.split(/[\s—-]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  return (
    <div className="rounded-lg shrink-0 flex items-center justify-center font-display text-white/90"
      style={{ width: size, height: size, fontSize: size * 0.34, background: `linear-gradient(135deg, hsl(${track.hue} 55% 38%), hsl(${(track.hue + 40) % 360} 55% 24%))` }}>
      {initials}
    </div>
  );
}

export default function AudioControls({ view }: { view?: Soundscape } = {}) {
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => audio.subscribeMusic(force), []);
  const [started, setStarted] = useState(audio.isStarted);
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(audio.getMuted());
  const [volume, setVolume] = useState(audio.getVolume());
  const [ambientOn, setAmbientOn] = useState(audio.getAmbientOn());
  const [ambientVol, setAmbientVol] = useState(audio.getAmbientVolume());
  const [shipOn, setShipOn] = useState(audio.getShipOn());
  const [shipVol, setShipVol] = useState(audio.getShipVolume());
  const [sfxOn, setSfxOn] = useState(audio.getSfxOn());
  const [musicOn, setMusicOn] = useState(audio.getMusicOn());
  const [musicVol, setMusicVol] = useState(audio.getMusicVolume());
  const [env, setEnv] = useState<Soundscape>(audio.getEnvironment());
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(audio.getRepeatMode());
  // Queue (playlist) is hidden by default on load. Its state persists across
  // navigation and track switching (prev/next); it changes only via the Queue
  // toggle, the explicit Close queue button, Escape / outside click, or
  // selecting a track row.
  const [queueOpen, setQueueOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!queueOpen) return;
    const onDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setQueueOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setQueueOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [queueOpen]);

  const ms = audio.musicState;
  const current = trackById(ms.trackId ?? audio.currentTrackId) ?? MUSIC_TRACKS[MUSIC_TRACKS.length - 1];
  const progress = ms.duration > 0 ? Math.min(1, ms.currentTime / ms.duration) : 0;

  const toggleMute = () => { const m = !muted; setMuted(m); audio.setMuted(m); };
  const changeVol = (v: number) => { setVolume(v); audio.setVolume(v); if (v > 0 && muted) { setMuted(false); audio.setMuted(false); } };
  const toggleMusic = () => { const on = !musicOn; setMusicOn(on); audio.setMusicOn(on); };
  const changeMusicVol = (v: number) => { setMusicVol(v); audio.setMusicVolume(v); if (v > 0 && !musicOn) { setMusicOn(true); audio.setMusicOn(true); } };
  const toggleAmbient = () => { const on = !ambientOn; setAmbientOn(on); audio.setAmbientOn(on); };
  const changeAmbientVol = (v: number) => { setAmbientVol(v); audio.setAmbientVolume(v); if (v > 0 && !ambientOn) { setAmbientOn(true); audio.setAmbientOn(true); } };
  const toggleShip = () => { const on = !shipOn; setShipOn(on); audio.setShipOn(on); };
  const changeShipVol = (v: number) => { setShipVol(v); audio.setShipVolume(v); if (v > 0 && !shipOn) { setShipOn(true); audio.setShipOn(true); } };
  const onRowClick = (id: string) => {
    if (id === current.id) audio.togglePlay();
    else audio.playTrack(id);
    setQueueOpen(false);
  };
  const start = () => {
    audio.start();
    setStarted(true); setOpen(true);
    setTimeout(() => audio.discovery(), 150);
  };

  return (
    <div className="fixed bottom-5 right-4 z-[80] flex flex-col items-end gap-2">
      <AnimatePresence>
        {open && started && (
          <motion.div ref={panelRef} initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.97 }}
            className="glass rounded-2xl p-4 w-[320px] max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-7rem)] overflow-y-auto">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Sound</p>
              <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-white" aria-label="Close audio controls"><X size={16} /></button>
            </div>

            {/* now playing */}
            <div className="mt-3 bg-white/[0.03] border border-white/[0.06] rounded-xl p-3">
              <div className="flex items-center gap-3">
                <Artwork track={current} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-amber-50 leading-tight truncate">{current.title}</p>
                  <p className="text-[11px] text-slate-400 leading-tight truncate">{current.film} · {current.composer}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <span className="text-[10px] text-slate-400 w-8">{fmtTime(ms.currentTime)}</span>
                <input type="range" min={0} max={1000} step={1} value={Math.round(progress * 1000)}
                  onChange={(e) => audio.seekTo((parseFloat(e.target.value) / 1000) * (ms.duration || current.durationSec))}
                  className="flex-1" aria-label="Playback progress" />
                <span className="text-[10px] text-slate-400 w-8 text-right">{fmtTime(ms.duration || current.durationSec)}</span>
              </div>
              <div className="flex items-center justify-center gap-3 mt-2">
                <button onClick={() => audio.playNext(-1)} className="p-2 rounded-full bg-white/[0.06] hover:bg-white/10" aria-label="Previous track"><SkipBack size={15} /></button>
                <button onClick={() => audio.togglePlay()} className="p-2.5 rounded-full bg-amber-300 text-black hover:bg-amber-200" aria-label={ms.playing ? 'Pause' : 'Play'}>
                  {ms.playing ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <button onClick={() => audio.playNext(1)} className="p-2 rounded-full bg-white/[0.06] hover:bg-white/10" aria-label="Next track"><SkipForward size={15} /></button>
                <button onClick={() => {
                    const next: RepeatMode = repeatMode === 'off' ? 'all' : repeatMode === 'all' ? 'one' : 'off';
                    setRepeatMode(next); audio.setRepeatMode(next);
                  }} className="p-2 rounded-full bg-white/[0.06] hover:bg-white/10" aria-label={`Repeat ${repeatMode}. Cycle repeat mode`} aria-pressed={repeatMode !== 'off'}>
                  {repeatMode === 'one' ? <Repeat1 size={15} className="text-amber-300" /> : <Repeat size={15} className={repeatMode === 'all' ? 'text-amber-300' : 'text-slate-400'} />}
                </button>
                <button onClick={() => setQueueOpen(o => !o)} aria-expanded={queueOpen}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] flex items-center gap-1.5 border ${queueOpen ? 'border-amber-300/60 bg-amber-300/10 text-amber-100' : 'border-white/10 text-slate-300 hover:bg-white/10'}`}>
                  <ListMusic size={13} /> Queue
                </button>
              </div>
              {ms.error && <p className="text-[11px] text-red-300 mt-2">{ms.error}</p>}
            </div>

            {/* playlist / queue — hidden by default; occupies no space when closed */}
            {queueOpen && (<>
            <div className="flex items-center justify-between mt-4">
              <p className="eyebrow flex items-center gap-1.5"><Music size={12} /> Soundtrack</p>
              <button onClick={() => setQueueOpen(false)} className="p-1.5 rounded-full bg-white/[0.06] hover:bg-white/10 text-slate-300 hover:text-white shrink-0" aria-label="Close queue"><X size={14} /></button>
            </div>
            <div className="mt-2 space-y-1 max-h-44 overflow-y-auto pr-1">
              {MUSIC_TRACKS.map((t) => {
                const selected = t.id === current.id;
                return (
                  <button key={t.id} onClick={() => onRowClick(t.id)} aria-pressed={selected}
                    className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left border transition ${selected ? 'border-amber-300/60 bg-amber-300/10' : 'border-transparent hover:bg-white/[0.05]'}`}>
                    <Artwork track={t} size={34} />
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[12px] leading-tight truncate ${selected ? 'text-amber-100' : 'text-slate-200'}`}>{t.title}</span>
                      <span className="block text-[10px] text-slate-400 leading-tight truncate">{t.film} · {t.composer}</span>
                    </span>
                    {selected && ms.playing
                      ? <span className="text-amber-300 animate-pulse shrink-0"><Music size={13} /></span>
                      : <span className="text-[10px] text-slate-500 shrink-0">{fmtTime(t.durationSec)}</span>}
                  </button>
                );
              })}
            </div>
            </>)}

            {/* four independent volume buses (master/music/ship/ambient) —
                sliders stay enabled even when their bus is off: dragging above
                0 re-enables that bus (handlers above), so controls are never
                dead/missing; muting a bus keeps its slider value for restore */}
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <button onClick={toggleMute} className="p-1.5 rounded-full bg-white/[0.06] hover:bg-white/10 shrink-0" aria-label={muted ? 'Unmute master' : 'Mute master'}>{muted ? <VolumeX size={14} /> : <Volume2 size={14} />}</button>
                <span className="text-[11px] text-slate-300 w-12 shrink-0">Master</span>
                <input type="range" min={0} max={1} step={0.01} value={volume} onChange={(e) => changeVol(parseFloat(e.target.value))} className="flex-1 min-w-0" aria-label="Master volume" />
                <span className="text-[11px] text-slate-300 w-9 text-right shrink-0">{Math.round(volume * 100)}%</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={toggleMusic} className="p-1.5 rounded-full bg-white/[0.06] hover:bg-white/10 shrink-0" aria-label={musicOn ? 'Mute music' : 'Unmute music'} aria-pressed={musicOn}>{musicOn ? <Volume2 size={14} /> : <VolumeX size={14} />}</button>
                <span className="text-[11px] text-slate-300 w-12 shrink-0">Music</span>
                <input type="range" min={0} max={1} step={0.01} value={musicVol}
                  onChange={(e) => changeMusicVol(parseFloat(e.target.value))} className="flex-1 min-w-0" aria-label="Music volume" />
                <span className="text-[11px] text-slate-300 w-9 text-right shrink-0">{Math.round(musicVol * 100)}%</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={toggleShip} className="p-1.5 rounded-full bg-white/[0.06] hover:bg-white/10 shrink-0" aria-label={shipOn ? 'Mute ship sound' : 'Unmute ship sound'} aria-pressed={shipOn}>{shipOn ? <Volume2 size={14} /> : <VolumeX size={14} />}</button>
                <span className="text-[11px] text-slate-300 w-12 shrink-0">Ship</span>
                <input type="range" min={0} max={1} step={0.01} value={shipVol}
                  onChange={(e) => changeShipVol(parseFloat(e.target.value))} className="flex-1 min-w-0" aria-label="Ship volume" />
                <span className="text-[11px] text-slate-300 w-9 text-right shrink-0">{Math.round(shipVol * 100)}%</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={toggleAmbient} className="p-1.5 rounded-full bg-white/[0.06] hover:bg-white/10 shrink-0" aria-label={ambientOn ? 'Mute ambient' : 'Unmute ambient'} aria-pressed={ambientOn}>{ambientOn ? <Volume2 size={14} /> : <VolumeX size={14} />}</button>
                <span className="text-[11px] text-slate-300 w-12 shrink-0">Ambient</span>
                <input type="range" min={0} max={1} step={0.01} value={ambientVol}
                  onChange={(e) => changeAmbientVol(parseFloat(e.target.value))} className="flex-1 min-w-0" aria-label="Ambient volume" />
                <span className="text-[11px] text-slate-300 w-9 text-right shrink-0">{Math.round(ambientVol * 100)}%</span>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-3">
              <button onClick={() => { const v = !sfxOn; setSfxOn(v); audio.setSfxOn(v); }}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] flex items-center gap-1.5 border ${sfxOn ? 'border-amber-300/60 bg-amber-300/10 text-amber-100' : 'border-white/10 text-slate-400'}`}>
                <Zap size={12} /> Effects {sfxOn ? 'on' : 'off'}
              </button>
              <span className="text-[11px] text-amber-100/80 flex items-center gap-1.5 ml-auto"><Waves size={12} /> {ENV_LABEL[env]}</span>
            </div>
            <div className="flex gap-1.5 mt-2.5 flex-wrap">
              {(['space', 'sahara', 'amazon', 'city'] as Soundscape[]).map(e => (
                <button key={e} onClick={() => { setEnv(e); audio.setEnvironment(e); }}
                  className={`px-2.5 py-1 rounded-full text-[11px] capitalize border ${env === e ? 'border-amber-300 bg-amber-300/15 text-amber-100' : 'border-white/10 text-slate-400 hover:bg-white/10'}`}>{e}</button>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 mt-3 leading-relaxed">Soundtrack MP3s play locally with 3-second crossfades (supplied files, unreleased for distribution); ambience loops are supplied recordings with synthesized fallback, and effects are synthesized live.</p>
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
