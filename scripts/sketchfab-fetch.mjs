/**
 * Official Sketchfab Download API fetch helper.
 *
 * - Reads SKETCHFAB_API_TOKEN / SKETCHFAB_ACCESS_TOKEN from process env or the
 *   git-ignored .env.local. The token is never printed or written anywhere.
 * - For each UID: verifies model metadata + licence, requests the download
 *   descriptor, and streams the GLB into .sketchfab-staging/ (ignored).
 * - Refuses non-commercial / no-derivatives licences by default.
 *
 * Usage:
 *   node scripts/sketchfab-fetch.mjs <uid> [<uid> ...]
 *
 * Output: JSON manifest on stdout (URLs are never printed).
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = join(root, '.env.local');
const stagingDir = join(root, '.sketchfab-staging');
mkdirSync(stagingDir, { recursive: true });

function loadLocalEnv() {
  const out = {};
  if (!existsSync(envPath)) return out;
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let value = m[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    out[m[1]] = value;
  }
  return out;
}

const localEnv = loadLocalEnv();
const apiToken = process.env.SKETCHFAB_API_TOKEN || localEnv.SKETCHFAB_API_TOKEN || '';
const accessToken = process.env.SKETCHFAB_ACCESS_TOKEN || localEnv.SKETCHFAB_ACCESS_TOKEN || '';
if (!apiToken && !accessToken) {
  console.error('No Sketchfab credential found (SKETCHFAB_API_TOKEN / SKETCHFAB_ACCESS_TOKEN).');
  process.exit(2);
}
const headers = apiToken
  ? { Authorization: `Token ${apiToken}`, Accept: 'application/json' }
  : { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' };

const BLOCKED = [/noncommercial/i, /noderivs/i, /no derivatives/i];
const isBlocked = (label) => BLOCKED.some(re => re.test(label ?? ''));

async function getJson(path) {
  const res = await fetch(`https://api.sketchfab.com${path}`, { headers });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* ignore */ }
  return { status: res.status, ok: res.ok, data };
}

const uids = process.argv.slice(2);
if (uids.length === 0) {
  console.error('Usage: node scripts/sketchfab-fetch.mjs <uid> [<uid> ...]');
  process.exit(2);
}

const manifest = [];
for (const uid of uids) {
  const modelRes = await getJson(`/v3/models/${uid}`);
  const m = modelRes.data ?? {};
  const license = m.license?.label ?? null;
  if (modelRes.status !== 200 || !m.uid) {
    manifest.push({ uid, ok: false, stage: 'model', status: modelRes.status });
    continue;
  }
  if (!m.isDownloadable) {
    manifest.push({ uid, ok: false, stage: 'entitlement', reason: 'not-downloadable', name: m.name });
    continue;
  }
  if (isBlocked(license)) {
    manifest.push({ uid, ok: false, stage: 'licence', reason: 'blocked-licence', license, name: m.name });
    continue;
  }
  const dl = await getJson(`/v3/models/${uid}/download`);
  const glb = dl.data?.glb;
  if (dl.status !== 200 || !glb?.url) {
    manifest.push({ uid, ok: false, stage: 'download-descriptor', status: dl.status, name: m.name });
    continue;
  }
  const res = await fetch(glb.url);
  if (!res.ok) {
    manifest.push({ uid, ok: false, stage: 'download', status: res.status, name: m.name });
    continue;
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  const file = join(stagingDir, `${uid}.glb`);
  writeFileSync(file, buffer);
  manifest.push({
    uid,
    ok: true,
    name: m.name,
    creator: m.user?.username ?? null,
    license,
    licenseUrl: m.license?.url ?? null,
    viewerUrl: m.viewerUrl ?? null,
    faceCount: m.faceCount ?? null,
    vertexCount: m.vertexCount ?? null,
    animationCount: m.animationCount ?? null,
    declaredGlbSize: glb.size ?? null,
    bytes: statSync(file).size,
    sha256: createHash('sha256').update(buffer).digest('hex'),
    stagedFile: `.sketchfab-staging/${uid}.glb`,
  });
}
console.log(JSON.stringify({ credentialKind: apiToken ? 'api-token' : 'access-token', manifest }, null, 2));
