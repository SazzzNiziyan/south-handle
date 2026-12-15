/**
 * Optimize staged Sketchfab GLBs into public/models/sketchfab/…
 *
 * Pipeline (dev-only, @gltf-transform):
 *   prune → dedupe → flatten → join (static only) → texture resize/WebP →
 *   Meshopt compression. Optionally writes a decimated "low" tier.
 *
 * WARNING (2026-12-15): prune() drops the NORMAL attribute on
 * KHR_materials_unlit assets (judged unused for unlit shading) — after the
 * runtime unlit→PBR conversion in LODModel those models render BLACK
 * (anteater + humayun's tomb hit this). For unlit sources, optimize WITHOUT
 * prune (see .sketchfab-staging/optimize-noquant.mjs) and verify NORMAL
 * survives before registering.
 *
 * Usage:
 *   node scripts/sketchfab-optimize.mjs <uid>:<destName>[:low] …
 *   node scripts/sketchfab-optimize.mjs 44ef…:animals/camel 1c7e…:monuments/taj-mahal:low
 *
 * Writes a JSON manifest to stdout (never prints download URLs).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { dedup, flatten, join as joinFn, prune, quantize, meshopt, simplify } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { EXTMeshoptCompression, KHRMaterialsPBRSpecularGlossiness, KHRMaterialsUnlit } from '@gltf-transform/extensions';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const staging = join(root, '.sketchfab-staging');
const outRoot = join(root, 'public', 'models', 'sketchfab');
mkdirSync(staging, { recursive: true });

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);

function countTriangles(doc) {
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      tris += Math.floor((idx ? idx.getCount() : prim.getAttribute('POSITION')?.getCount() || 0) / 3);
    }
  }
  return tris;
}

async function optimize(uid, destRel, { low = false } = {}) {
  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMaterialsPBRSpecularGlossiness, KHRMaterialsUnlit])
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, MeshoptDecoder, 'meshoptimizer': { MeshoptDecoder, MeshoptSimplifier } });
  const doc = await io.read(join(staging, `${uid}.glb`));
  const trisBefore = countTriangles(doc);
  const transforms = [prune(), dedup(), flatten()];
  // join only when no skins/animations would be broken by merging nodes
  const hasSkin = doc.getRoot().listSkins().length > 0;
  const hasAnim = doc.getRoot().listAnimations().length > 0;
  if (!hasSkin && !hasAnim) transforms.push(joinFn());
  transforms.push(quantize());
  // Meshopt compression (installed @gltf-transform version has no webp/resize
  // image transforms without sharp; texture recompression is a documented
  // follow-up — geometry quantize+meshopt gives the main size win here).
  transforms.push(meshopt({ encoder: MeshoptEncoder }));
  if (low) {
    // aggressive triangle reduction for the always-visible tier (~target 12–20k tris)
    transforms.push(simplify({ ratio: 0.06, error: 0.01, simplifier: MeshoptSimplifier }));
  }
  await doc.transform(...transforms);
  const trisAfter = countTriangles(doc);
  const outDir = join(outRoot, dirname(destRel));
  mkdirSync(outDir, { recursive: true });
  // Always write a single-file .glb: a dest without the .glb extension makes
  // NodeIO emit glTF + external .bin/texture sidecars instead.
  const outRel = destRel.endsWith('.glb') ? destRel : `${destRel}.glb`;
  const outFile = join(outRoot, outRel);
  await io.write(outFile, doc);
  const bytes = readFileSync(outFile);
  return {
    uid,
    dest: `models/sketchfab/${outRel}`,
    tier: low ? 'low' : 'high',
    trianglesBefore: trisBefore,
    trianglesAfter: trisAfter,
    bytes: statSync(outFile).size,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
}

const specs = process.argv.slice(2);
if (specs.length === 0) {
  console.error('Usage: node scripts/sketchfab-optimize.mjs <uid>:<dest>[:low] …');
  process.exit(2);
}
const results = [];
for (const spec of specs) {
  const [uid, dest, tier] = spec.split(':');
  if (!uid || !dest) { results.push({ spec, ok: false, error: 'expected <uid>:<dest>[:low]' }); continue; }
  const src = join(staging, `${uid}.glb`);
  if (!existsSync(src)) { results.push({ spec, ok: false, error: 'staged file missing' }); continue; }
  try {
    results.push({ ok: true, ...(await optimize(uid, dest, { low: tier === 'low' })) });
  } catch (err) {
    results.push({ spec, ok: false, error: String(err?.message ?? err).slice(0, 300) });
  }
}
console.log(JSON.stringify({ results }, null, 2));
