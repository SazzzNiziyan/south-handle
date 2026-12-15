/* SOLARIS procedural audio engine.
   All sound is synthesized live with WebAudio — no audio files, no licensing issues.
   Nothing plays until start() is called from an explicit user gesture. */
export type Soundscape = 'space' | 'sahara' | 'amazon' | 'city';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambientGain: GainNode | null = null;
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
    this.ambientGain = ctx.createGain(); this.ambientGain.gain.value = this.ambientOn ? 1 : 0; this.ambientGain.connect(this.master);
    this.sfxGain = ctx.createGain(); this.sfxGain.gain.value = this.sfxOn ? 1 : 0; this.sfxGain.connect(this.master);
    /* Independent cinematic music bus — separate gain + lowpass so music
       fades/volume never disturb ambience or SFX, and vice versa. */
    this.musicFilter = ctx.createBiquadFilter(); this.musicFilter.type = 'lowpass'; this.musicFilter.frequency.value = 1100; this.musicFilter.Q.value = 0.4;
    this.musicGain = ctx.createGain(); this.musicGain.gain.value = 0;
    this.musicFilter.connect(this.musicGain); this.musicGain.connect(this.master);
    this.started = true;
    this.startPad();
    this.applyEnvironment(this.environment);
    if (this.musicOn) this.startMusic();
  }

  setVolume(v: number) { this.volume = v; if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx.currentTime, 0.08); }
  setMuted(m: boolean) { this.muted = m; if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.08); }
  setAmbientOn(on: boolean) { this.ambientOn = on; if (this.ambientGain && this.ctx) this.ambientGain.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.25); }
  setSfxOn(on: boolean) { this.sfxOn = on; if (this.sfxGain && this.ctx) this.sfxGain.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.1); }
  setMusicVolume(v: number) {
    this.musicVolume = Math.max(0, Math.min(1, v));
    if (this.musicGain && this.ctx && this.musicOn && !this.muted) this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.6, this.ctx.currentTime, 0.4);
  }
  setMusicOn(on: boolean) {
    this.musicOn = on;
    if (!this.ctx || !this.started) return;
    if (on) { this.startMusic(); }
    else {
      if (this.musicGain) this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.8);
      if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
      const nodes = this.musicNodes; this.musicNodes = [];
      window.setTimeout(() => nodes.forEach(n => { try { n.stop(); } catch {} }), 2600);
    }
  }
  /* Gentle emotional swell for discoveries/transitions — raises the music
     filter brightness + level briefly, then settles back. No new voices. */
  musicIntensity() {
    if (!this.ctx || !this.musicOn || this.muted || !this.musicGain || !this.musicFilter) return;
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

  /* ---- ambient pad: slow evolving chord (Am9 – Fmaj7 – Cmaj9 – G6) ---- */
  private startPad() {
    const ctx = this.ctx!;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420; filter.Q.value = 0.4;
    const g = ctx.createGain(); g.gain.value = 0.045;
    filter.connect(g); g.connect(this.ambientGain!);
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
  private applyEnvironment(env: Soundscape) {
    const ctx = this.ctx!, out = this.ambientGain!;
    // fade out + stop all existing env layers
    for (const [k, v] of this.envNodes) {
      try { v.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4); const stop = v.stop; setTimeout(stop, 1600); } catch {}
      this.envNodes.delete(k);
    }
    if (this.birdTimer) { clearInterval(this.birdTimer); this.birdTimer = null; }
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
    // 'space' = pad only (already running)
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
  zoom() {
    if (!this.ctx || !this.sfxOn || this.muted) return;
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
    src.connect(f); f.connect(g); g.connect(this.sfxGain!);
    src.start(t); src.stop(t + 1.2);
  }
  discovery() { this.tone(880, 880, 0.5, 0.045); this.tone(1318, 1318, 0.7, 0.04, 'sine', 0.14); }
  monument() { [523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, f, 0.9, 0.03, 'sine', i * 0.09)); }
  shipWhoosh() { this.zoom(); }
}
export const audio = new AudioEngine();
