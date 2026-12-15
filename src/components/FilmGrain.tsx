import React, { useEffect } from 'react'

/* Environment-adaptive cinematic film pass.
   Rendered inside each 3D stage (position:relative parent) above the Canvas
   but below UI chrome. Grain is strongest in deep space / dark scenes and
   gentlest in bright daylight, matching how real 35mm grain behaves.      */

export type FilmPreset =
  | 'deep-space'   // solar system at night — grainiest, deepest vignette
  | 'planet'       // close-up planet — restrained so surfaces stay readable
  | 'desert-day'
  | 'desert-night'
  | 'rainforest'
  | 'globe'        // Earth / India globes
  | 'none';

const PRESETS: Record<Exclude<FilmPreset, 'none'>, { grain: number; vig: number; warm: number; cool: number }> = {
  'deep-space':   { grain: 0.20, vig: 0.42, warm: 0.10, cool: 0.13 },
  'planet':       { grain: 0.13, vig: 0.30, warm: 0.08, cool: 0.09 },
  'desert-day':   { grain: 0.07, vig: 0.22, warm: 0.14, cool: 0.03 },
  'desert-night': { grain: 0.16, vig: 0.36, warm: 0.04, cool: 0.12 },
  'rainforest':   { grain: 0.12, vig: 0.32, warm: 0.06, cool: 0.10 },
  'globe':        { grain: 0.14, vig: 0.32, warm: 0.08, cool: 0.10 },
};

/* Global toggle state (App-level) — persisted so the preference sticks. */
const KEY = 'solaris-film';
export function filmEnabledDefault(): boolean {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}
export function persistFilm(on: boolean) {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ }
}

export default function FilmGrain({ preset = 'deep-space', enabled = true }: { preset?: FilmPreset; enabled?: boolean }) {
  useEffect(() => {
    if (preset === 'none' || !enabled || typeof document === 'undefined') return;
    const root = document.documentElement;
    const prev = root.style.getPropertyValue('--solaris-film');
    root.style.setProperty('--solaris-film', '1');
    return () => { root.style.setProperty('--solaris-film', prev); };
  }, [preset, enabled]);

  if (preset === 'none' || !enabled) return null;
  const p = PRESETS[preset];
  return (
    <div
      className="film-wrap"
      aria-hidden="true"
      style={{
        ['--grain' as string]: p.grain,
        ['--vig' as string]: p.vig,
        ['--grade-warm' as string]: p.warm,
        ['--grade-cool' as string]: p.cool,
      } as React.CSSProperties}
    >
      <div className="film-grade" />
      <div className="film-tone" />
      <div className="film-grain" />
    </div>
  );
}
