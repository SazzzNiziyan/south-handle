/**
 * Sketchfab model inspection helper (via local ops service).
 *
 * Credential handling lives outside this workspace in the sketchfab-ops
 * service (C:\Users\as319\.config\kilo-secure\sketchfab-ops, http://127.0.0.1:8917).
 * This script never sees or prints the credential, and never prints download
 * URLs (signed/expiring) — only kinds/sizes/expiry presence.
 *
 * Usage:
 *   node scripts/sketchfab-inspect.mjs <uid> [<uid> ...]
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

async function svcPost(op, uid) {
  const res = await fetch(`${SVC}${op}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid }),
  });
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

const credentialKind = await fetchCredentialKind();
if (credentialKind === 'service-unavailable') {
  console.log(JSON.stringify({ error: 'Sketchfab ops service unavailable. Start it with C:\\Users\\as319\\.config\\kilo-secure\\sketchfab-ops\\start-service.ps1' }, null, 2));
  process.exit(2);
}

const uids = process.argv.slice(2);
if (uids.length === 0) {
  console.log(JSON.stringify({ error: 'Pass one or more Sketchfab UIDs' }, null, 2));
  process.exit(2);
}
const results = [];
for (const uid of uids) {
  const model = await svcPost('/model', uid);
  const m = model.data ?? {};
  const download = await svcPost('/download', uid);
  results.push({
    uid,
    modelStatus: model.status,
    name: m.name ?? null,
    creator: m.user?.username ?? null,
    isDownloadable: m.isDownloadable ?? null,
    license: m.license?.label ?? null,
    licenseUrl: m.license?.url ?? null,
    vertexCount: model.data?.vertexCount ?? m.vertexCount ?? null,
    faceCount: m.faceCount ?? null,
    animationCount: m.animationCount ?? null,
    viewerUrl: m.viewerUrl ?? null,
    downloadStatus: download.status,
    download: summarizeDownload(download.data),
  });
}
console.log(JSON.stringify({ credentialKind, results }, null, 2));
