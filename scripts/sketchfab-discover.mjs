/**
 * Sketchfab discovery helper (official Data API only).
 *
 * This script reads `SKETCHFAB_API_TOKEN` or `SKETCHFAB_ACCESS_TOKEN` from the
 * environment or a local ignored `.env.local`, then queries the public
 * Sketchfab search/model endpoints. It never prints the token and it does not
 * download model files.
 *
 * Usage:
 *   node scripts/sketchfab-discover.mjs "Taj Mahal" "camel" "jaguar"
 *
 * Output: JSON on stdout (or a short status message if no credential is set).
 */
import { readFileSync, existsSync } from 'node:fs';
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
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[m[1]] = value;
  }
  return out;
}

const localEnv = loadLocalEnv();
const apiToken = process.env.SKETCHFAB_API_TOKEN || localEnv.SKETCHFAB_API_TOKEN || '';
const accessToken = process.env.SKETCHFAB_ACCESS_TOKEN || localEnv.SKETCHFAB_ACCESS_TOKEN || '';
const credentialKind = apiToken ? 'api-token' : accessToken ? 'access-token' : 'none';

function authHeaders() {
  if (apiToken) return { Authorization: `Token ${apiToken}` };
  if (accessToken) return { Authorization: `Bearer ${accessToken}` };
  return {};
}

async function apiGet(path) {
  const res = await fetch(`https://api.sketchfab.com${path}`, {
    headers: { Accept: 'application/json', ...authHeaders() },
  });
  if (!res.ok) throw new Error(`Sketchfab API ${res.status} for ${path}`);
  return res.json();
}

function summarize(model) {
  return {
    uid: model.uid,
    name: model.name,
    creator: model.user?.username ?? null,
    isDownloadable: Boolean(model.isDownloadable),
    license: model.license?.label ?? null,
    licenseUrl: model.license?.url ?? null,
    viewerUrl: model.viewerUrl ?? null,
    vertexCount: model.vertexCount ?? null,
    faceCount: model.faceCount ?? null,
    publishedAt: model.publishedAt ?? null,
    thumbnail: model.thumbnails?.images?.find((image) => image.width >= 280)?.url ?? model.thumbnails?.images?.[0]?.url ?? null,
  };
}

const queries = process.argv.slice(2);
if (queries.length === 0) {
  console.log(JSON.stringify({
    credentialKind,
    searches: [],
    note: 'Pass one or more search terms, e.g. node scripts/sketchfab-discover.mjs "Taj Mahal" camel jaguar',
  }, null, 2));
  process.exit(0);
}

const searches = [];
for (const query of queries) {
  const params = new URLSearchParams({
    type: 'models',
    q: query,
    downloadable: 'true',
    sort_by: '-likeCount',
    count: '8',
  });
  const data = await apiGet(`/v3/search?${params}`);
  searches.push({ query, results: (data.results ?? []).map(summarize) });
}

console.log(JSON.stringify({ credentialKind, searches }, null, 2));
