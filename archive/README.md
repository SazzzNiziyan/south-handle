# Repository archive — withdrawn assets (tracked, not served)

Binaries preserved here are **not** in `public/` (Vite does not copy this folder,
so they are never publicly accessible through the app) and are **not** registered
in `src/data/sketchfabAssets.ts`. They exist purely as preserved evidence /
rollback material, in tracked Git storage (the previous `.sketchfab-staging/`
location was git-ignored and therefore not preserved — P1 finding, PR #9).

## humayuns-tomb-photosphere.glb

- **Subject:** Humayun's Tomb, Delhi — `monument:humayuns-tomb` (withdrawn)
- **Source:** "Humayan's Tomb, Delhi, India" by bryanwhitney, CC Attribution 4.0
  https://sketchfab.com/3d-models/humayans-tomb-delhi-india-cc265aafe6114c4384d200a773a02dcb
  (see `docs/asset-attributions.md`)
- **Why withdrawn (2026-12-15 quality audit):** the source geometry is a 360°
  photosphere — a single equal-axis sphere mesh (88.66 × 88.66 × 88.66,
  Blender-verified) with one equirectangular photo texture, not architectural
  geometry. It rendered as a reflective ball in the explorer.
- **Hash lineage:**
  - Original optimized download: 507,876 bytes, SHA-256 `61b710b97cf012ee264331bc2e4958de2509f99a5ab6f3f4453ba4a6b437807a`
  - Re-optimized without prune/quantize (normals restored): 525,744 bytes,
    SHA-256 `9004e733128bd667d9708f163a577a7a8b85104dd025e9dc81672712c4aa7376` ← this file
- **Status:** do not re-register. A real architectural Humayun's Tomb model is
  required (see `docs/model-quality-audit.md` / `docs/required-3d-assets.md`).
