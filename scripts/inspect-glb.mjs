/** Inspect staged GLBs: bounds, counts, materials, textures, animations. Never prints file bytes. */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, '.sketchfab-staging');

function inspect(file) {
  const buf = readFileSync(file);
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const meshes = json.meshes ?? [];
  let tris = 0;
  for (const mesh of meshes) for (const prim of mesh.primitives ?? []) {
    const idx = prim.indices !== undefined ? json.accessors[prim.indices] : null;
    const pos = prim.attributes?.POSITION !== undefined ? json.accessors[prim.attributes.POSITION] : null;
    tris += Math.floor((idx ? idx.count : (pos?.count ?? 0)) / 3);
  }
  const mins = [Infinity, Infinity, Infinity];
  const maxs = [-Infinity, -Infinity, -Infinity];
  for (const acc of json.accessors ?? []) {
    if (acc.min && acc.max && acc.type === 'VEC3' && acc.min.length === 3) {
      for (let i = 0; i < 3; i++) { mins[i] = Math.min(mins[i], acc.min[i]); maxs[i] = Math.max(maxs[i], acc.max[i]); }
    }
  }
  // texture pixel sizes via image bufferViews are not trivially drawable here; report counts + mime types
  const images = (json.images ?? []).map(im => ({ mime: im.mimeType ?? null, name: im.name ?? null, bufferView: im.bufferView ?? null }));
  return {
    file: file.split(/[\\/]/).pop(),
    bytes: statSync(file).size,
    generator: json.asset?.generator ?? null,
    nodes: (json.nodes ?? []).length,
    scenes: (json.scenes ?? []).length,
    meshes: meshes.length,
    approxTriangles: tris,
    materials: (json.materials ?? []).map(m => m.name ?? '(unnamed)'),
    textures: (json.textures ?? []).length,
    images,
    animations: (json.animations ?? []).map(a => a.name ?? '(unnamed)'),
    boundsMin: mins.map(v => +v.toFixed(3)),
    boundsMax: maxs.map(v => +v.toFixed(3)),
    extensionsUsed: json.extensionsUsed ?? [],
  };
}

const files = readdirSync(dir).filter(f => f.endsWith('.glb')).sort().map(f => join(dir, f));
console.log(JSON.stringify(files.map(inspect), null, 2));
