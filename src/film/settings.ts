/* Central film-effects configuration — single source of truth for every
   canvas. All numeric params are 0–100 (UI units); the renderer normalizes.
   Master OFF disables the pass entirely without touching effect settings. */

export interface GrainSettings { on: boolean; density: number; size: number; speed: number; intensity: number }
export interface HazeSettings { on: boolean; density: number; intensity: number; color: string; depth: number }
export interface FogSettings { on: boolean; density: number; intensity: number; height: number; color: string; distance: number }
export interface HalationSettings { on: boolean; intensity: number; radius: number; threshold: number; color: string }
export interface DistortionSettings { on: boolean; amount: number; type: 'barrel' | 'pincushion'; chromatic: number }
export interface FlareSettings { on: boolean; intensity: number; threshold: number; size: number; color: string }
export interface VignetteSettings { on: boolean; intensity: number; size: number; smoothness: number; roundness: number }

export interface FilmSettings {
  master: boolean; global: number;
  grain: GrainSettings; haze: HazeSettings; fog: FogSettings;
  halation: HalationSettings; distortion: DistortionSettings;
  flare: FlareSettings; vignette: VignetteSettings;
}
export type EffectKey = 'grain' | 'haze' | 'fog' | 'halation' | 'distortion' | 'flare' | 'vignette';

export const DEFAULT_FILM_SETTINGS: FilmSettings = {
  master: true, global: 100,
  grain:     { on: true,  density: 38, size: 20, speed: 32, intensity: 16 },
  haze:      { on: true,  density: 12, intensity: 12, color: '#a8c0d8', depth: 25 },
  fog:       { on: true,  density: 10, intensity: 10, height: 25, color: '#b8c4d4', distance: 70 },
  halation:  { on: true,  intensity: 20, radius: 28, threshold: 72, color: '#ff7a3c' },
  distortion:{ on: true,  amount: 4, type: 'barrel', chromatic: 4 },
  flare:     { on: false, intensity: 18, threshold: 85, size: 30, color: '#ffd9a0' },
  vignette:  { on: true,  intensity: 28, size: 55, smoothness: 55, roundness: 50 },
};
export const cloneSettings = (s: FilmSettings): FilmSettings => JSON.parse(JSON.stringify(s)) as FilmSettings;
