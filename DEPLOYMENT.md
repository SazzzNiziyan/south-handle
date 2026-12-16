# SOLARIS — Vercel Deployment Guide

## Project Overview

SOLARIS is a React 19 + TypeScript + Vite 7 SPA with Three.js r179 / React Three Fiber 9 / Drei 10. It is a **static site** with no backend, no server-side rendering, and no runtime API dependencies.

## Vercel Project Settings

| Setting | Value |
|---------|-------|
| **Framework Preset** | Vite |
| **Root Directory** | `./` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Install Command** | `npm ci` (uses existing `package-lock.json`) |
| **Node.js Version** | 20.x or 22.x (LTS) |

## Required Environment Variables

**None required for runtime.** The application is a pure static SPA with no runtime environment variable dependencies.

| Variable | Required | Purpose |
|----------|----------|---------|
| `SKETCHFAB_API_TOKEN` | **No** (build-time only) | Used by local asset-pipeline scripts (`scripts/sketchfab-*.mjs`) to download/verify 3D models from Sketchfab. Not used by the production build. |

> **Note:** The Sketchfab credential lives in Windows Credential Manager / local `sketchfab-ops` service (`127.0.0.1:8917`). It is **never** exposed to the client bundle or Vercel.

## Production Branch Configuration

- **Production Branch:** `primary` (default branch)
- **Preview Branches:** All other branches generate preview deployments
- **Auto-deploy:** Enabled for `primary` branch

## Custom Domain Setup

1. In Vercel dashboard → Project → Settings → Domains
2. Add your custom domain (e.g., `solaris.example.com`)
3. Configure DNS records as instructed by Vercel:
   - **A record** for apex domain → `76.76.21.21`
   - **CNAME** for `www` subdomain → `cname.vercel-dns.com`
4. SSL is provisioned automatically

## Redeployment Instructions

### Automatic (on push to `primary`)
```bash
git push origin primary
```
Vercel detects the push and rebuilds automatically.

### Manual (via Vercel CLI)
```bash
vercel --prod
```

### Manual (via Vercel Dashboard)
1. Go to Project → Deployments
2. Click "Redeploy" on the latest production deployment

## Common Deployment Errors & Solutions

| Error | Cause | Solution |
|-------|-------|----------|
| `tsc -b` fails with type errors | TypeScript strict mode catches issues | Fix type errors locally first: `npm run build` |
| `vite build` fails: "out of memory" | Large 3D assets in `public/models/` | Ensure `node --max-old-space-size=4096` (Vite 7 handles this) |
| Chunk size warning (>500 kB) | Three.js + R3F + Drei bundle size | Expected for 3D apps; lazy-loaded views already code-split |
| 404 on refresh | SPA fallback missing | `vercel.json` rewrites configured (see below) |
| Assets not loading (models, HDRIs) | Incorrect public path | Vite `base: '/'` default is correct; assets copied to `dist/` |
| WebGL context lost | Mobile memory pressure | App has WebGL fallback panel; no build fix needed |

## Large 3D Asset Hosting Recommendations

The `public/models/sketchfab/` directory contains **~230 MB** of optimized GLB assets (animals, plants, monuments, environments). These are **committed to the repository** and deployed with Vercel.

### Current Strategy (Vercel Static Assets)
- Assets served from Vercel's Edge Network
- `vercel.json` sets `Cache-Control: public, max-age=31536000, immutable`
- **Pros:** Zero config, global CDN, atomic deployments
- **Cons:** Repository size grows; Vercel has 1 GB total file limit per deployment

### Recommended: Cloudflare R2 / S3-Compatible Storage
For production scale, migrate large GLB/HDRIs to object storage:

1. **Upload assets** to Cloudflare R2 bucket (or AWS S3, Backblaze B2)
2. **Update registry paths** in `src/data/sketchfabAssets.ts`:
   ```typescript
   // Before:
   glbPath: '/models/sketchfab/animals/wolf.glb'
   // After:
   glbPath: 'https://cdn.example.com/models/sketchfab/animals/wolf.glb'
   ```
3. **Configure CORS** on bucket for `GET` + `HEAD` from your domain
4. **Set cache headers** on bucket: `Cache-Control: public, max-age=31536000, immutable`

> **Do not migrate assets without explicit approval.** Current deployment works with Vercel static hosting.

## Vercel Configuration (`vercel.json`)

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ],
  "headers": [
    { "source": "/assets/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
    { "source": "/models/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
    { "source": "/hdri/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
    { "source": "/assets/ambience/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
    { "source": "/assets/music/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] }
  ]
}
```

- **Rewrites:** SPA fallback for client-side navigation (views are state-based, not URL-based, but protects against direct navigation/refresh)
- **Headers:** Long-term caching for immutable assets (JS/CSS chunks, GLB models, HDRIs, audio)

## Build Verification Checklist

Before deploying, run locally:

```bash
# Clean install
rm -rf node_modules dist
npm ci

# Production build
npm run build

# Preview production build
npm run preview
```

Verify:
- [ ] `npm run build` exits with code 0
- [ ] `dist/index.html` exists
- [ ] `dist/assets/*.js` and `dist/assets/*.css` present
- [ ] `dist/models/sketchfab/` copied correctly
- [ ] `dist/hdri/` copied correctly
- [ ] `npm run preview` loads without console errors
- [ ] All 8 views accessible: Solar, Earth, Sahara, Amazon, India, Missions, Compare, Discover

## Post-Deployment Verification

After Vercel deployment completes:

1. Visit the production URL
2. Verify all views load (navigation bar works)
3. Check browser console for errors (should be clean)
4. Verify WebGL initializes (Solar System view renders)
5. Test lazy-loaded views: Earth, Sahara, Amazon, India
6. Test audio: ambient loops play, music player works
7. Verify film post-processing effects (FilmPanel toggles)
8. Test mobile responsiveness

## Security Notes

- **No secrets in client bundle:** `SKETCHFAB_API_TOKEN` is build-time only, not prefixed with `VITE_`
- **No API keys exposed:** Application has no runtime API calls
- **CORS:** Only required for object storage migration (not current setup)
- **Content Security Policy:** Not required; inline scripts are module-based, fonts from Google Fonts

## Repository Structure for Vercel

```
├── public/                 → copied to dist/ (models, hdri, audio)
├── src/                    → application source
├── dist/                   → build output (committed, but regenerated)
├── vercel.json             → Vercel configuration
├── package.json            → dependencies, build scripts
├── tsconfig.json           → TypeScript strict config
├── vite.config.ts          → Vite config (port 5173, React + Tailwind)
└── .env.example            → environment variable template
```

## Support

- **Build logs:** Vercel dashboard → Project → Deployments → [deployment] → Build Logs
- **Function logs:** Not applicable (static site)
- **Edge Network:** Vercel Analytics / Speed Insights available in dashboard