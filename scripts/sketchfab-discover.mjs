/**
 * Sketchfab discovery helper (official Data API only, via local ops service).
 *
 * Credential handling lives outside this workspace in the sketchfab-ops
 * service (C:\Users\as319\.config\kilo-secure\sketchfab-ops, http://127.0.0.1:8917),
 * which holds the token in Windows Credential Manager. This script never
 * sees, prints, or needs the credential, and it does not download model files.
 * Start the service with start-service.ps1 in that folder.
 *
 * Usage:
 *   node scripts/sketchfab-discover.mjs "Taj Mahal" "camel" "jaguar"
 *
 * Output: JSON on stdout. credentialKind is 'api-token' | 'access-token' |
 * 'none' | 'service-unavailable', as reported by the service health check.
 */
const SVC = process.env.SOLARIS_SKETCHFAB_SERVICE_URL || 'http://127.0.0.1:8917';

async function fetchCredentialKind() {
  try {
    const res = await fetch(`${SVC}/health`);
    if (!res.ok) return 'service-unavailable';
    const data = await res.json();
    return data.credentialKind ?? 'none';
  } catch {
    return 'service-unavailable';
  }
}

async function svcSearch(params) {
  const res = await fetch(`${SVC}/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error(`Sketchfab ops service /search failed (${res.status}). Is the service running? See C:\\Users\\as319\\.config\\kilo-secure\\sketchfab-ops\\README.md`);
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

const credentialKind = await fetchCredentialKind();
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
  const data = await svcSearch({ type: 'models', q: query, downloadable: true, sort_by: '-likeCount', count: 8 });
  searches.push({ query, results: (data.results ?? []).map(summarize) });
}

console.log(JSON.stringify({ credentialKind, searches }, null, 2));
