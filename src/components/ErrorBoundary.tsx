import React from 'react';

/* Last-resort error boundary for lazy-loaded views and canvas subtrees.
   Without it, a failed chunk import (network) or a CDN fetch inside a
   Canvas (e.g. drei Environment presets) propagates to the React root and
   blanks the whole app. DOM fallback by default; pass fallback={null}
   inside R3F trees where a DOM panel would be invalid. */
export default class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode; label?: string },
  { err: boolean }
> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  componentDidCatch(error: unknown) {
    // Keep the console useful for diagnosis; the UI stays up.
    console.error('[SOLARIS] section failed to load:', error);
  }
  render() {
    if (!this.state.err) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    return (
      <div className="min-h-[320px] flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
        <p className="font-display text-xl text-slate-100">{this.props.label ?? 'This section failed to load'}</p>
        <p className="text-sm text-slate-400 max-w-md">The 3D content could not be loaded — this is usually a network problem fetching the view or its assets.</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-1 px-4 py-2 rounded-full bg-amber-300 text-black text-sm font-semibold hover:bg-amber-200"
        >
          Reload SOLARIS
        </button>
      </div>
    );
  }
}
