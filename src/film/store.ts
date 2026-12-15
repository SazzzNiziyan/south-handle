import { useEffect, useState } from 'react';
import { DEFAULT_FILM_SETTINGS, cloneSettings, type EffectKey, type FilmSettings } from './settings';
import { FILM_PRESETS } from './presets';

/* Module-level store with localStorage persistence. Every canvas and the
   panel read the same object; updates emit synchronously so sliders are
   live with no reload. */
const SETTINGS_KEY = 'solaris-film-settings-v3';
const CUSTOM_KEY = 'solaris-film-custom-preset';
const LEGACY_KEY = 'solaris-film';
type Listener = () => void;
const listeners = new Set<Listener>();

function merge(base: FilmSettings, saved: Partial<FilmSettings> | null): FilmSettings {
  if (!saved || typeof saved !== 'object') return base;
  const out = cloneSettings(base);
  (Object.keys(out) as (keyof FilmSettings)[]).forEach(k => {
    const v = (saved as Record<string, unknown>)[k];
    if (v === undefined || v === null) return;
    if (typeof v === 'object' && !Array.isArray(v) && typeof (out[k] as object) === 'object') {
      (out as unknown as Record<string, unknown>)[k] = { ...(out[k] as object), ...(v as object) };
    } else {
      (out as unknown as Record<string, unknown>)[k] = v;
    }
  });
  return out;
}
function loadInitial(): FilmSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return merge(DEFAULT_FILM_SETTINGS, JSON.parse(raw));
    // migrate the old on/off toggle so an existing 'off' is honoured
    if (localStorage.getItem(LEGACY_KEY) === 'off') {
      const s = cloneSettings(DEFAULT_FILM_SETTINGS); s.master = false; return s;
    }
  } catch { /* private mode */ }
  return cloneSettings(DEFAULT_FILM_SETTINGS);
}
function loadCustom(): FilmSettings | null {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    if (raw) return merge(DEFAULT_FILM_SETTINGS, JSON.parse(raw));
  } catch { /* private mode */ }
  return null;
}
let current: FilmSettings = loadInitial();
let customPreset: FilmSettings | null = loadCustom();

/* ---- preview (draft) layer for slider drags ----
   During a drag, values live in `preview` (mutated in place, zero React
   re-renders, zero storage writes) and FilmPass reads getFilmSettings()
   each frame, so the shader tracks the thumb 1:1. On release the draft is
   committed through the normal path and persisted (debounced). */
let preview: FilmSettings | null = null;
let previewRaf = 0;
let persistTimer = 0;

function persist() {
  if (persistTimer) window.clearTimeout(persistTimer);
  persistTimer = window.setTimeout(() => {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(current)); } catch { /* ignore */ }
  }, 200);
}
function persistNow() {
  if (persistTimer) { window.clearTimeout(persistTimer); persistTimer = 0; }
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(current)); } catch { /* ignore */ }
}
function emit() { listeners.forEach(l => l()); }

export function getFilmSettings(): FilmSettings { return preview ?? current; }
export function getCommittedSettings(): FilmSettings { return current; }
export function beginPreview() {
  if (!preview) preview = cloneSettings(current);
}
export function previewEffect<K extends EffectKey>(key: K, patch: Partial<FilmSettings[K]>) {
  beginPreview();
  preview = { ...preview!, [key]: { ...preview![key], ...patch } };
  if (previewRaf) cancelAnimationFrame(previewRaf);
  previewRaf = requestAnimationFrame(() => { previewRaf = 0; emit(); });
}
export function previewFilm(patch: Partial<FilmSettings>) {
  beginPreview();
  preview = { ...preview!, ...patch };
  if (previewRaf) cancelAnimationFrame(previewRaf);
  previewRaf = requestAnimationFrame(() => { previewRaf = 0; emit(); });
}
export function commitPreview() {
  if (!preview) return;
  if (previewRaf) { cancelAnimationFrame(previewRaf); previewRaf = 0; }
  current = preview;
  preview = null;
  persistNow();
  emit();
}
export function cancelPreviewIfIdle() {
  // safety: drop a stale draft (e.g. pointer released outside the panel)
  if (preview && !previewRaf) preview = null;
}
export function hasCustomPreset(): boolean { return customPreset !== null; }
export function subscribeFilmSettings(l: Listener): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
export function useFilmSettings(): FilmSettings {
  const [, force] = useState(0);
  useEffect(() => subscribeFilmSettings(() => force(n => n + 1)), []);
  return current;
}
export function setFilmSettings(next: FilmSettings) { preview = null; current = next; persistNow(); emit(); }
export function updateFilmSettings(patch: Partial<FilmSettings>) {
  preview = null;
  current = { ...current, ...patch }; persist(); emit();
}
export function updateEffect<K extends EffectKey>(key: K, patch: Partial<FilmSettings[K]>) {
  preview = null;
  current = { ...current, [key]: { ...current[key], ...patch } }; persist(); emit();
}
export function resetEffect(key: EffectKey) {
  updateEffect(key, cloneSettings(DEFAULT_FILM_SETTINGS)[key] as never);
}
export function resetAllFilm() {
  preview = null;
  current = cloneSettings(DEFAULT_FILM_SETTINGS); persistNow(); emit();
}
export function applyPreset(id: string) {
  const p = FILM_PRESETS.find(x => x.id === id);
  if (p) { preview = null; current = cloneSettings(p.settings); persistNow(); emit(); }
}
export function applyCustomPreset() {
  if (customPreset) { preview = null; current = cloneSettings(customPreset); persistNow(); emit(); }
}
export function saveCustomPreset() {
  customPreset = cloneSettings(current);
  try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(customPreset)); } catch { /* ignore */ }
  emit();
}
