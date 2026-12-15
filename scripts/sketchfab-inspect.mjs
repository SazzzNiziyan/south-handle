import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = join(root, '.env.local');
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
function headers() {
  if (apiToken) return { Authorization: `Token ${apiToken}`, Accept: 'application/json' };
  if (accessToken) return { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' };
  return { Accept: 'application/json' };
}
async function getJson(path) {
  const res = await fetch(`https://api.sketchfab.com${path}`, { headers: headers() });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* keep null */ }
  return { status: res.status, ok: res.ok, data };
}
function summarizeDownload(data) {
  if (!data || typeof data !== 'object') return null;
  // Do not print URLs (they may be signed/expiring); report only kinds/sizes/expiry presence.
  const out = {};
  for (const key of ['gltf', 'glb', 'usdz', 'source']) {
    const v = data[key];
    if (v && typeof v === 'object') out[key] = { size: v.size ?? null, expiresAt: v.expiresAt ?? null, hasUrl: Boolean(v.url) };
  }
  if (data.error) out.error = String(data.error).slice(0, 240);
  if (data.detail) out.detail = String(data.detail).slice(0, 240);
  return out;
}

const uids = process.argv.slice(2);
if (uids.length === 0) {
  console.log(JSON.stringify({ error: 'Pass one or more Sketchfab UIDs' }, null, 2));
  process.exit(2);
}
const results = [];
for (const uid of uids) {
  const model = await getJson(`/v3/models/${uid}`);
  const m = model.data ?? {};
  const download = await getJson(`/v3/models/${uid}/download`);
  results.push({
    uid,
    modelStatus: model.status,
    name: m.name ?? null,
    creator: m.user?.username ?? null,
    isDownloadable: m.isDownloadable ?? null,
    license: m.license?.label ?? null,
    licenseUrl: m.license?.url ?? null,
    vertexCount: m.vertexCount ?? null,
    faceCount: m.faceCount ?? null,
    animationCount: m.animationCount ?? null,
    viewerUrl: m.viewerUrl ?? null,
    downloadStatus: download.status,
    download: summarizeDownload(download.data),
  });
}
console.log(JSON.stringify({ credentialKind: apiToken ? 'api-token' : accessToken ? 'access-token' : 'none', results }, null, 2));
