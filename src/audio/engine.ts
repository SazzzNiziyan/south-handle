/* SOLARIS audio engine.
   Ambience loops are user-supplied recordings (registry:
   src/data/ambienceLoops.ts) played as looped decks on the ambient bus; the
   synthesized noise layers remain only as a load-failure fallback. SFX are
   synthesized live with WebAudio. The music player plays
   user-supplied soundtrack MP3s (registry: src/data/musicTracks.ts) through a
   single HTMLAudioElement on its own gain bus; the legacy synth film score
   yields the music bus whenever a soundtrack track is active.
   Nothing plays until start() is called from an explicit user gesture. */
import { DEFAULT_TRACK_ID, MUSIC_TRACKS, nextTrackId, trackById } from '../data/musicTracks';
import { ambienceLoopFor } from '../data/ambienceLoops';

export type Soundscape = 'space' | 'sahara' | 'amazon' | 'city';
export type RepeatMode = 'off' | 'all' | 'one';
/** Default crossfade length between soundtrack tracks (seconds). */
export const CROSSFADE_SEC = 3;

export interface MusicPlaybackState {
  trackId: string | null;
  playing: boolean;
  currentTime: number;
  duration: number;
  error: string | null;
}

const AUDIO_STORE_KEY = 'solaris-audio-v1';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private shipGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicNodes: { stop: () => void }[] = [];
  private musicTimer: number | null = null;
  private musicStep = 0;
  private envNodes = new Map<string, { stop: () => void; gain: GainNode }>();
  private padNodes: OscillatorNode[] = [];
  private padTimer: number | null = null;
  private birdTimer: number | null = null;
  private started = false;
  volume = 0.8;
  muted = false;
  ambientOn = true;
  sfxOn = true;
  musicOn = true;
  musicVolume = 0.55;
  environment: Soundscape = 'space';
  /** Independent ambient level (0..1); default ~18% so beds sit under music. */
  ambientVolume = 0.18;
  /** Independent ship-sound level (0..1) for the ship hum/whoosh bus. The pad
      previously reached the master scaled by ambientVolume (default 0.18), so
      0.18 keeps the same perceived level now that it has its own bus. */
  shipOn = true;
  shipVolume = 0.18;
  private deckEls: HTMLAudioElement[] = [];
  private deckGains: GainNode[] = [];
  private ambEls: HTMLAudioElement[] = [];
  private ambGains: GainNode[] = [];
  private ambActive = 0;
  private ambGen = 0;
  private activeDeck = 0;
  private mp3Gain: GainNode | null = null;
  private mp3Active = false;
  private fadeGen = 0;
  private fadeInFlight = false;
  private fadeFromTrackId: string | null = null;
  private fadeArmedFor: string | null = null;
  repeatMode: RepeatMode = 'all';
  currentTrackId: string | null = null;
  musicState: MusicPlaybackState = { trackId: null, playing: false, currentTime: 0, duration: 0, error: null };
  private musicListeners = new Set<() => void>();

  constructor() { this.loadPersisted(); }

  /* ---- persistence (volumes, mutes, last track — never any credential) ---- */
  private loadPersisted() {
    try {
      const raw = localStorage.getItem(AUDIO_STORE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as Record<string, unknown>;
      const num = (k: string, cur: number) => { const v = d[k]; return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : cur; };
      const bool = (k: string, cur: boolean) => (typeof d[k] === 'boolean' ? d[k] : cur);
      this.volume = num('volume', this.volume);
      this.muted = bool('muted', this.muted);
      this.musicVolume = num('musicVolume', this.musicVolume);
      this.musicOn = bool('musicOn', this.musicOn);
      this.ambientVolume = num('ambientVolume', this.ambientVolume);
      this.ambientOn = bool('ambientOn', this.ambientOn);
      this.shipVolume = num('shipVolume', this.shipVolume);
      this.shipOn = bool('shipOn', this.shipOn);
      this.sfxOn = bool('sfxOn', this.sfxOn);
      if (d.repeatMode === 'off' || d.repeatMode === 'all' || d.repeatMode === 'one') this.repeatMode = d.repeatMode;
      if (typeof d.currentTrackId === 'string' && trackById(d.currentTrackId)) this.currentTrackId = d.currentTrackId;
    } catch { /* storage unavailable — defaults apply */ }
  }
  private savePersisted() {
    try {
      localStorage.setItem(AUDIO_STORE_KEY, JSON.stringify({
        volume: this.volume, muted: this.muted, musicVolume: this.musicVolume, musicOn: this.musicOn,
        ambientVolume: this.ambientVolume, ambientOn: this.ambientOn,
        shipVolume: this.shipVolume, shipOn: this.shipOn, sfxOn: this.sfxOn,
        currentTrackId: this.currentTrackId, repeatMode: this.repeatMode,
      }));
    } catch { /* ignore */ }
  }

  /* ---- read accessors for UI seeding ---- */
  getVolume() { return this.volume; }
  getMuted() { return this.muted; }
  getMusicVolume() { return this.musicVolume; }
  getMusicOn() { return this.musicOn; }
  getAmbientVolume() { return this.ambientVolume; }
  getAmbientOn() { return this.ambientOn; }
  getShipVolume() { return this.shipVolume; }
  getShipOn() { return this.shipOn; }
  getSfxOn() { return this.sfxOn; }
  getEnvironment() { return this.environment; }
  subscribeMusic(fn: () => void): () => void {
    this.musicListeners.add(fn);
    return () => { this.musicListeners.delete(fn); };
  }
  private emitMusic() { this.musicListeners.forEach((f) => f()); }

  get isStarted() { return this.started; }

  private noiseBuffer(): AudioBuffer {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  start() {
    if (this.started) return;
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const ctx = this.ctx;
    this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(ctx.destination);
    this.ambientGain = ctx.createGain(); this.ambientGain.gain.value = this.ambientOn ? this.ambientVolume : 0; this.ambientGain.connect(this.master);
    this.shipGain = ctx.createGain(); this.shipGain.gain.value = this.shipOn ? this.shipVolume : 0; this.shipGain.connect(this.master);
    this.sfxGain = ctx.createGain(); this.sfxGain.gain.value = this.sfxOn ? 1 : 0; this.sfxGain.connect(this.master);
    /* Independent cinematic music bus — separate gain + lowpass so music
       fades/volume never disturb ambience or SFX, and vice versa. */
    this.musicFilter = ctx.createBiquadFilter(); this.musicFilter.type = 'lowpass'; this.musicFilter.frequency.value = 1100; this.musicFilter.Q.value = 0.4;
    this.musicGain = ctx.createGain(); this.musicGain.gain.value = 0;
    this.musicFilter.connect(this.musicGain); this.musicGain.connect(this.master);
    this.started = true;
    this.startPad();
    this.ensureAmbience();
    this.applyEnvironment(this.environment);
    // Opening music: soundtrack MP3 playback owns the music bus from the
    // first gesture (default Soft Piano, or the persisted last track). The
    // legacy synth score yields via mp3Active (see startMusic guard).
    this.ensureMp3();
    this.loadTrack(this.currentTrackId ?? DEFAULT_TRACK_ID, this.musicOn);
  }

  setVolume(v: number) { this.volume = v; if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx.currentTime, 0.08); this.savePersisted(); }
  setMuted(m: boolean) { this.muted = m; if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.08); this.savePersisted(); }
  setAmbientOn(on: boolean) { this.ambientOn = on; if (this.ambientGain && this.ctx) this.ambientGain.gain.setTargetAtTime(on ? this.ambientVolume : 0, this.ctx.currentTime, 0.25); this.savePersisted(); }
  setAmbientVolume(v: number) {
    this.ambientVolume = Math.max(0, Math.min(1, v));
    /* Apply even while ambient is off (gain stays 0 via the ambientOn term, so
       nothing leaks) — previously the value was stored but never applied until
       the bus was toggled back on, making slider moves while off a no-op. */
    if (this.ambientGain && this.ctx) this.ambientGain.gain.setTargetAtTime(this.ambientOn ? this.ambientVolume : 0, this.ctx.currentTime, 0.15);
    this.savePersisted();
  }
  setSfxOn(on: boolean) { this.sfxOn = on; if (this.sfxGain && this.ctx) this.sfxGain.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.1); this.savePersisted(); }
  /* Ship bus: muting only zeroes the gain — shipVolume is retained, so
     unmuting instantly restores the previous level. */
  setShipOn(on: boolean) { this.shipOn = on; if (this.shipGain && this.ctx) this.shipGain.gain.setTargetAtTime(on ? this.shipVolume : 0, this.ctx.currentTime, 0.12); this.savePersisted(); }
  setShipVolume(v: number) {
    this.shipVolume = Math.max(0, Math.min(1, v));
    if (this.shipGain && this.ctx) this.shipGain.gain.setTargetAtTime(this.shipOn ? this.shipVolume : 0, this.ctx.currentTime, 0.12);
    this.savePersisted();
  }
  setMusicVolume(v: number) {
    this.musicVolume = Math.max(0, Math.min(1, v));
    if (this.musicGain && this.ctx && this.musicOn && !this.muted) this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.6, this.ctx.currentTime, 0.4);
    this.applyMusicGains();
    this.savePersisted();
  }
  setMusicOn(on: boolean) {
    this.musicOn = on;
    this.savePersisted();
    if (!this.ctx || !this.started) return;
    if (on) {
      this.startMusic(); // no-ops while an MP3 track owns the bus
      const el = this.activeEl();
      if (this.mp3Active && el && el.paused && this.currentTrackId) el.play().catch(() => {});
    }
    else {
      if (this.musicGain) this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.8);
      if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
      const nodes = this.musicNodes; this.musicNodes = [];
      window.setTimeout(() => nodes.forEach(n => { try { n.stop(); } catch {} }), 2600);
      this.cancelTransition();
      this.deckEls.forEach((el) => el.pause());
    }
    this.applyMusicGains();
  }
  /* Gentle emotional swell for discoveries/transitions — raises the music
     filter brightness + level briefly, then settles back. No new voices. */
  musicIntensity() {
    if (!this.ctx || !this.musicOn || this.muted || !this.musicGain || !this.musicFilter || this.mp3Active) return;
    const t = this.ctx.currentTime;
    this.musicFilter.frequency.setTargetAtTime(2100, t, 1.2);
    this.musicGain.gain.setTargetAtTime(Math.min(1, this.musicVolume * 0.85), t, 1.2);
    window.setTimeout(() => {
      if (!this.ctx || !this.musicFilter || !this.musicGain) return;
      const t2 = this.ctx.currentTime;
      this.musicFilter.frequency.setTargetAtTime(1100, t2, 2.5);
      if (this.musicOn && !this.muted) this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.6, t2, 2.5);
    }, 3200);
  }

  /* ---- Original cinematic score (Interstellar-inspired atmosphere, no copying):
     deep sustained root+fifth drone, slow evolving triads, sparse felt-piano
     arpeggio with long decays. One voice set at a time — scene changes never
     stack tracks because startMusic() stops any existing layer first. ---- */
  private startMusic() {
    if (!this.ctx || !this.musicGain || !this.musicFilter) return;
    if (this.mp3Active) return; // soundtrack MP3 owns the music bus — synth score yields
    const ctx = this.ctx;
    // stop any previous music layer (single-track guarantee)
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
    const prev = this.musicNodes; this.musicNodes = [];
    prev.forEach(n => { try { n.stop(); } catch {} });
    const out = this.musicFilter;
    const roots = [55, 65.41, 49, 73.42]; // A1 C2 G1 D2
    const chords = [
      [220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66], [164.81, 196, 246.94],
    ];
    const oscs: OscillatorNode[] = [];
    const mkOsc = (type: OscillatorType, freq: number, g0: number) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
      const g = ctx.createGain(); g.gain.value = 0;
      o.connect(g); g.connect(out); o.start();
      g.gain.setTargetAtTime(g0, ctx.currentTime, 3.5);
      oscs.push(o);
      return { o, g };
    };
    const drone = [mkOsc('sine', roots[0], 0.16), mkOsc('sine', roots[0] * 1.5, 0.07), mkOsc('triangle', roots[0] * 2, 0.03)];
    const pad = chords[0].map(f => mkOsc('sine', f, 0.045));
    const pianoNote = (freq: number, when: number, vol: number) => {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
      const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2;
      const g = ctx.createGain(); const g2 = ctx.createGain(); g2.gain.value = 0.25;
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(vol, when + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0006, when + 3.4);
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out);
      o.start(when); o2.start(when); o.stop(when + 3.6); o2.stop(when + 3.6);
      oscs.push(o, o2);
    };
    this.musicNodes = [{ stop: () => { oscs.forEach(o => { try { o.stop(); } catch {} }); } }];
    // fade in smoothly — never abrupt
    this.musicGain.gain.setTargetAtTime(this.muted ? 0 : this.musicVolume * 0.6, ctx.currentTime, 1.8);
    this.musicStep = 0;
    const tick = () => {
      if (!this.ctx || !this.musicOn) return;
      const t = this.ctx.currentTime;
      this.musicStep++;
      const ci = this.musicStep % chords.length;
      const root = roots[ci];
      drone[0].o.frequency.setTargetAtTime(root, t, 3);
      drone[1].o.frequency.setTargetAtTime(root * 1.5, t, 3);
      drone[2].o.frequency.setTargetAtTime(root * 2, t, 3);
      pad.forEach((p, i) => p.o.frequency.setTargetAtTime(chords[ci][i], t, 3));
      // sparse piano: 2–4 notes per 8s cycle from the current chord + octave
      const scale = [...chords[ci], chords[ci][0] * 2, chords[ci][1] * 2];
      const n = 2 + (Math.random() * 3 | 0);
      for (let i = 0; i < n; i++) pianoNote(scale[Math.random() * scale.length | 0], t + 0.4 + i * (1.1 + Math.random() * 0.9), 0.05 + Math.random() * 0.035);
    };
    pianoNote(chords[0][1], ctx.currentTime + 1.2, 0.06);
    this.musicTimer = window.setInterval(tick, 8000);
  }

  /* ---- ship pad: slow evolving chord (Am9 – Fmaj7 – Cmaj9 – G6). This is the
     ship's continuous ambient hum; it now feeds the independent ship bus
     instead of ambientGain so the Ship slider/mute controls it alone. ---- */
  private startPad() {
    const ctx = this.ctx!;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420; filter.Q.value = 0.4;
    const g = ctx.createGain(); g.gain.value = 0.045;
    filter.connect(g); g.connect(this.shipGain!);
    const chords = [
      [110, 164.81, 220, 329.63],      // Am9
      [87.31, 130.81, 174.61, 261.63], // Fmaj7
      [98, 146.83, 196, 293.66],       // G6
      [130.81, 164.81, 220, 392],      // Cmaj9-ish
    ];
    let ci = 0;
    const oscs = chords[0].map((f) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 6;
      o.connect(filter); o.start(); return o;
    });
    this.padNodes = oscs;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoG = ctx.createGain(); lfoG.gain.value = 90;
    lfo.connect(lfoG); lfoG.connect(filter.frequency); lfo.start();
    this.padTimer = window.setInterval(() => {
      if (!this.ctx) return; ci = (ci + 1) % chords.length;
      const t = this.ctx.currentTime;
      oscs.forEach((o, i) => o.frequency.setTargetAtTime(chords[ci][i], t, 2.4));
    }, 9000);
  }

  /* ---- environment soundscapes (layered noise + synth events) ---- */
  setEnvironment(env: Soundscape) {
    this.environment = env;
    if (!this.ctx || !this.started) return;
    this.applyEnvironment(env);
  }
  private stopSynthEnvironment() {
    if (!this.ctx || !this.ambientGain) return;
    const ctx = this.ctx;
    // fade out + stop all existing synthesized env layers
    for (const [k, v] of this.envNodes) {
      try { v.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4); const stop = v.stop; setTimeout(stop, 1600); } catch {}
      this.envNodes.delete(k);
    }
    if (this.birdTimer) { clearInterval(this.birdTimer); this.birdTimer = null; }
  }

  /* Supplied ambience loops: TWO looping decks alternating through per-deck
     gains into the shared ambientGain bus (so the Ambient slider/mute keeps
     working). Environment switches crossfade over 1.2 s; a generation counter
     makes superseded switches inert. */
  private ensureAmbience() {
    if (this.ambEls.length || !this.ctx || !this.ambientGain) return;
    for (let i = 0; i < 2; i++) {
      const el = new Audio();
      el.preload = 'auto';
      el.loop = true;
      const src = this.ctx.createMediaElementSource(el);
      const g = this.ctx.createGain(); g.gain.value = 0;
      src.connect(g); g.connect(this.ambientGain);
      this.ambEls.push(el); this.ambGains.push(g);
      el.addEventListener('error', () => {
        if (i === this.ambActive) this.applySynthEnvironment(this.environment);
      });
    }
  }

  private applyEnvironment(env: Soundscape) {
    this.stopSynthEnvironment();
    const loop = ambienceLoopFor(env);
    this.ensureAmbience();
    if (!this.ctx || !this.ambEls.length) { this.applySynthEnvironment(env); return; }
    const gen = ++this.ambGen;
    const from = this.ambActive, to = 1 - from;
    const fromEl = this.ambEls[from], toEl = this.ambEls[to];
    const fromGain = this.ambGains[from], toGain = this.ambGains[to];
    const t = this.ctx.currentTime;
    fromGain.gain.cancelScheduledValues(t);
    fromGain.gain.setValueAtTime(fromGain.gain.value, t);
    fromGain.gain.linearRampToValueAtTime(0, t + 1.2);
    toEl.src = loop.src;
    toEl.loop = true;
    toEl.load();
    toGain.gain.cancelScheduledValues(t);
    toGain.gain.setValueAtTime(0, t);
    toGain.gain.linearRampToValueAtTime(1, t + 1.2);
    this.ambActive = to;
    toEl.play().catch(() => { if (gen === this.ambGen) this.applySynthEnvironment(env); });
    window.setTimeout(() => {
      if (gen !== this.ambGen) return;
      fromEl.pause();
      fromEl.removeAttribute('src');
      fromEl.load();
      const now = this.ctx!.currentTime;
      fromGain.gain.cancelScheduledValues(now); fromGain.gain.setValueAtTime(0, now);
    }, 1400);
  }

  /* Synthesized environment layers — fallback only. Used if a supplied
     ambience loop fails to load or play, so an environment never drops to
     unexpected silence. Supplied recordings (ambienceLoops.ts) are primary. */
  private applySynthEnvironment(env: Soundscape) {
    this.stopSynthEnvironment();
    if (!this.ctx || !this.ambientGain) return;
    const ctx = this.ctx, out = this.ambientGain;
    const mkNoise = (type: BiquadFilterType, freq: number, q: number, gainVal: number, key: string, lfoRate?: number, lfoDepth?: number) => {
      const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer(); src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(out); src.start();
      g.gain.setTargetAtTime(gainVal, ctx.currentTime, 1.2);
      let lfo: OscillatorNode | null = null;
      if (lfoRate && lfoDepth) { lfo = ctx.createOscillator(); lfo.frequency.value = lfoRate; const lg = ctx.createGain(); lg.gain.value = lfoDepth; lfo.connect(lg); lg.connect(g.gain); lfo.start(); }
      this.envNodes.set(key, { gain: g, stop: () => { try { src.stop(); lfo?.stop(); } catch {} } });
    };
    if (env === 'sahara') {
      mkNoise('bandpass', 380, 0.6, 0.055, 'wind', 0.09, 0.03);       // desert wind
      mkNoise('highpass', 3800, 0.5, 0.006, 'sand');                  // fine sand hiss
    } else if (env === 'amazon') {
      mkNoise('lowpass', 700, 0.4, 0.05, 'river', 0.13, 0.015);       // river / rain wash
      mkNoise('bandpass', 2400, 0.8, 0.012, 'insects', 0.4, 0.007);   // insect shimmer
      const chirp = () => {
        if (!this.ctx || this.environment !== 'amazon') return;
        const t = ctx.currentTime;
        const o = ctx.createOscillator(); o.type = 'sine';
        const base = 2200 + Math.random() * 1600;
        const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        const g = ctx.createGain(); g.gain.value = 0;
        if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; o.connect(g); g.connect(pan); pan.connect(this.ambientGain!); }
        else { o.connect(g); g.connect(this.ambientGain!); }
        const n = 2 + (Math.random() * 3 | 0);
        for (let i = 0; i < n; i++) {
          const st = t + i * 0.16;
          o.frequency.setValueAtTime(base, st);
          o.frequency.exponentialRampToValueAtTime(base * (1.25 + Math.random() * 0.3), st + 0.08);
          g.gain.setValueAtTime(0, st);
          g.gain.linearRampToValueAtTime(0.035, st + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
        }
        o.start(t); o.stop(t + n * 0.16 + 0.2);
      };
      chirp();
      this.birdTimer = window.setInterval(() => { if (Math.random() < 0.75) chirp(); }, 3400);
    } else if (env === 'city') {
      mkNoise('bandpass', 900, 0.5, 0.016, 'citywash', 0.11, 0.006); // distant city wash
      mkNoise('lowpass', 240, 0.4, 0.02, 'citylow');                  // traffic rumble bed
    }
    // 'space' = no synthesized noise layers in fallback either (ship pad only)
  }

  /* ---- one-shot SFX (all subtle) ---- */
  private tone(freqA: number, freqB: number, dur: number, vol: number, type: OscillatorType = 'sine', delay = 0) {
    if (!this.ctx || !this.sfxOn || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(freqA, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(freqB, 1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(this.sfxGain!);
    o.start(t); o.stop(t + dur + 0.05);
  }
  select() { this.tone(740, 1180, 0.35, 0.05); }
  zoom(out?: GainNode) {
    if (!this.ctx || this.muted || (!out && !this.sfxOn)) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer();
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(280, t);
    f.frequency.exponentialRampToValueAtTime(1900, t + 0.65);
    f.frequency.exponentialRampToValueAtTime(500, t + 1.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
    src.connect(f); f.connect(g); g.connect(out ?? this.sfxGain!);
    src.start(t); src.stop(t + 1.2);
  }
  discovery() { this.tone(880, 880, 0.5, 0.045); this.tone(1318, 1318, 0.7, 0.04, 'sine', 0.14); }
  monument() { [523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, f, 0.9, 0.03, 'sine', i * 0.09)); }
  shipWhoosh() { this.zoom(this.shipGain ?? undefined); }

  /* ---- soundtrack MP3 player: TWO decks (elements) alternating through
     per-deck GainNodes into the shared mp3 bus gain -> master. Crossfades
     (default 3 s, linear ramps) start the incoming deck at gain 0 — never at
     full volume. A generation counter makes superseded/cancelled transitions
     inert; only the active deck drives UI progress. ---- */
  private ensureMp3() {
    if (this.deckEls.length || !this.ctx || !this.master) return;
    this.mp3Gain = this.ctx.createGain();
    this.mp3Gain.gain.value = 0;
    this.mp3Gain.connect(this.master);
    for (let i = 0; i < 2; i++) {
      const el = new Audio();
      el.preload = 'auto';
      const src = this.ctx.createMediaElementSource(el);
      const g = this.ctx.createGain();
      g.gain.value = i === 0 ? 1 : 0;
      src.connect(g);
      g.connect(this.mp3Gain);
      this.deckEls.push(el);
      this.deckGains.push(g);
      el.addEventListener('timeupdate', () => this.onDeckTime(i));
      el.addEventListener('loadedmetadata', () => {
        if (i !== this.activeDeck) return;
        if (Number.isFinite(el.duration) && el.duration > 0) this.musicState.duration = el.duration;
        this.emitMusic();
      });
      el.addEventListener('play', () => { if (i === this.activeDeck) { this.musicState.playing = true; this.musicState.error = null; this.emitMusic(); } });
      el.addEventListener('pause', () => { if (i === this.activeDeck && !this.fadeInFlight) { this.musicState.playing = false; this.emitMusic(); } });
      el.addEventListener('ended', () => this.onDeckEnded(i));
      el.addEventListener('error', () => this.onDeckError(i));
    }
  }

  private applyMusicGains() {
    if (!this.ctx || !this.mp3Gain) return;
    const target = this.musicOn && this.mp3Active ? this.musicVolume : 0;
    this.mp3Gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
  }

  private stopSynthScore() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
    const nodes = this.musicNodes; this.musicNodes = [];
    nodes.forEach((n) => { try { n.stop(); } catch {} });
    if (this.musicGain && this.ctx) this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3);
  }

  private nextIdByRepeat(): string | null {
    if (this.repeatMode === 'one') return null;
    const idx = MUSIC_TRACKS.findIndex((t) => t.id === this.currentTrackId);
    if (this.repeatMode === 'off' && idx >= MUSIC_TRACKS.length - 1) return null;
    return nextTrackId(this.currentTrackId, 1);
  }

  private onDeckTime(i: number) {
    if (i !== this.activeDeck) return;
    const el = this.deckEls[i];
    this.musicState.currentTime = el.currentTime || 0;
    if (Number.isFinite(el.duration) && el.duration > 0) this.musicState.duration = el.duration;
    // anticipatory crossfade: arm once when the tail enters the fade window
    if (!this.fadeInFlight && this.fadeArmedFor !== this.currentTrackId && this.musicOn && this.repeatMode !== 'one'
      && Number.isFinite(el.duration) && el.duration > CROSSFADE_SEC + 1) {
      const remaining = el.duration - el.currentTime;
      if (remaining <= CROSSFADE_SEC) {
        const nxt = this.nextIdByRepeat();
        if (nxt) {
          this.fadeArmedFor = this.currentTrackId;
          this.crossfadeTo(nxt, Math.max(0.6, Math.min(CROSSFADE_SEC, remaining)));
        }
      }
    }
    this.emitMusic();
  }

  private onDeckEnded(i: number) {
    if (i !== this.activeDeck || this.fadeInFlight) return;
    this.musicState.playing = false;
    this.musicState.currentTime = 0;
    if (this.repeatMode === 'one') { this.emitMusic(); return; } // el.loop handles it
    const nxt = this.nextIdByRepeat();
    if (nxt && this.musicOn) { this.loadTrack(nxt, true); return; }
    this.emitMusic();
  }

  private onDeckError(i: number) {
    if (this.fadeInFlight && i === this.activeDeck) {
      // incoming deck failed mid-crossfade — restore the outgoing track
      const from = 1 - i;
      this.abortFade(from, i);
      this.musicState.error = 'Next track failed to load — continuing current track';
      this.emitMusic();
      return;
    }
    if (i !== this.activeDeck) return;
    this.musicState.playing = false;
    this.musicState.error = 'Audio file could not be loaded';
    this.emitMusic();
  }

  private abortFade(from: number, _to: number) {
    this.fadeGen++;
    this.fadeInFlight = false;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const inc = this.deckGains[this.activeDeck];
    const out = this.deckGains[from];
    inc.gain.cancelScheduledValues(t); inc.gain.setValueAtTime(0, t);
    out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(1, t);
    const incEl = this.deckEls[this.activeDeck];
    incEl.pause(); incEl.removeAttribute('src'); incEl.load();
    this.activeDeck = from;
    if (this.fadeFromTrackId) {
      this.currentTrackId = this.fadeFromTrackId;
      const outEl = this.deckEls[from];
      this.musicState = { trackId: this.fadeFromTrackId, playing: !outEl.paused, currentTime: outEl.currentTime || 0, duration: outEl.duration || this.musicState.duration, error: null };
    }
    this.fadeArmedFor = null;
  }

  /** Cancel an in-flight crossfade, restoring the outgoing deck at unity. */
  private cancelTransition() {
    if (!this.fadeInFlight) return;
    const from = 1 - this.activeDeck;
    this.abortFade(from, this.activeDeck);
  }

  private crossfadeTo(id: string, durSec: number) {
    const track = trackById(id);
    if (!track || !this.started || !this.ctx || !this.deckEls.length) return;
    if (id === this.currentTrackId && !this.fadeInFlight) return;
    this.cancelTransition();
    const from = this.activeDeck;
    const to = 1 - from;
    const fromEl = this.deckEls[from];
    const toEl = this.deckEls[to];
    const fromGain = this.deckGains[from];
    const toGain = this.deckGains[to];
    const gen = ++this.fadeGen;
    this.fadeInFlight = true;
    this.fadeFromTrackId = this.currentTrackId;
    this.fadeArmedFor = id;
    this.currentTrackId = id;
    this.mp3Active = true;
    this.stopSynthScore();
    toEl.loop = this.repeatMode === 'one';
    fromEl.loop = false;
    toEl.src = track.audioPath;
    toEl.load();
    toEl.currentTime = 0;
    const t = this.ctx.currentTime;
    fromGain.gain.cancelScheduledValues(t);
    fromGain.gain.setValueAtTime(fromGain.gain.value, t);
    fromGain.gain.linearRampToValueAtTime(0, t + durSec);
    toGain.gain.cancelScheduledValues(t);
    toGain.gain.setValueAtTime(0, t);
    toGain.gain.linearRampToValueAtTime(1, t + durSec);
    this.activeDeck = to;
    this.musicState = { trackId: id, playing: true, currentTime: 0, duration: track.durationSec, error: null };
    this.applyMusicGains();
    this.emitMusic();
    this.savePersisted();
    toEl.play().catch(() => { if (gen === this.fadeGen && this.fadeInFlight) this.onDeckError(to); });
    window.setTimeout(() => {
      if (gen !== this.fadeGen || !this.fadeInFlight) return;
      fromEl.pause();
      fromEl.removeAttribute('src');
      fromEl.load();
      const now = this.ctx!.currentTime;
      fromGain.gain.cancelScheduledValues(now); fromGain.gain.setValueAtTime(0, now);
      toGain.gain.cancelScheduledValues(now); toGain.gain.setValueAtTime(1, now);
      this.fadeInFlight = false;
      this.emitMusic();
    }, Math.round(durSec * 1000) + 80);
  }

  private loadTrack(id: string, autoplay: boolean) {
    const track = trackById(id);
    if (!track) return;
    this.ensureMp3();
    if (!this.deckEls.length) return;
    this.cancelTransition();
    this.currentTrackId = id;
    this.mp3Active = true;
    this.fadeArmedFor = null;
    this.stopSynthScore();
    const i = this.activeDeck;
    const el = this.deckEls[i];
    el.loop = this.repeatMode === 'one';
    if (this.ctx) {
      this.deckGains[i].gain.cancelScheduledValues(this.ctx.currentTime);
      this.deckGains[i].gain.setValueAtTime(1, this.ctx.currentTime);
    }
    this.musicState = { trackId: id, playing: false, currentTime: 0, duration: track.durationSec, error: null };
    el.src = track.audioPath;
    el.load();
    this.applyMusicGains();
    if (autoplay && this.musicOn) {
      el.play().catch(() => {
        this.musicState.error = 'Playback was blocked or the file is missing';
        this.emitMusic();
      });
    }
    this.emitMusic();
    this.savePersisted();
  }

  private activeEl(): HTMLAudioElement | undefined { return this.deckEls[this.activeDeck]; }

  playTrack(id: string) {
    if (!this.started) return;
    this.ensureMp3();
    if (!trackById(id) || !this.deckEls.length) return;
    if (id === this.currentTrackId) {
      if (!this.musicOn) { this.setMusicOn(true); return; }
      this.activeEl()?.play().catch(() => {});
      return;
    }
    const audible = this.fadeInFlight || (this.activeEl() ? !this.activeEl()!.paused : false);
    if (this.musicOn && audible && this.currentTrackId) this.crossfadeTo(id, CROSSFADE_SEC);
    else this.loadTrack(id, this.musicOn);
  }

  togglePlay() {
    if (!this.started) return;
    this.ensureMp3();
    if (!this.deckEls.length || !this.currentTrackId) { this.playTrack(this.currentTrackId ?? DEFAULT_TRACK_ID); return; }
    if (this.fadeInFlight) this.cancelTransition();
    if (!this.musicOn) { this.setMusicOn(true); return; }
    const el = this.activeEl();
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }

  playNext(dir: 1 | -1 = 1) {
    if (!this.started) return;
    const target = nextTrackId(this.currentTrackId, dir);
    const audible = this.fadeInFlight || (this.activeEl() ? !this.activeEl()!.paused : false);
    if (this.musicOn && audible && this.currentTrackId) this.crossfadeTo(target, CROSSFADE_SEC);
    else this.loadTrack(target, this.musicOn);
  }

  seekTo(seconds: number) {
    if (this.fadeInFlight) this.cancelTransition();
    const el = this.activeEl();
    if (!el || !Number.isFinite(seconds)) return;
    const d = el.duration;
    const t = Number.isFinite(d) && d > 0 ? Math.max(0, Math.min(d, seconds)) : Math.max(0, seconds);
    el.currentTime = t;
    this.musicState.currentTime = t;
    this.emitMusic();
  }

  setRepeatMode(m: RepeatMode) {
    this.repeatMode = m;
    if (this.deckEls.length) {
      this.deckEls.forEach((el, i) => { el.loop = m === 'one' && i === this.activeDeck; });
    }
    this.savePersisted();
  }
  getRepeatMode(): RepeatMode { return this.repeatMode; }
}
export const audio = new AudioEngine();
