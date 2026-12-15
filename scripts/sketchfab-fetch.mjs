/**
 * Official Sketchfab Download API fetch helper (via local ops service).
 *
 * - Credential handling lives outside this workspace in the sketchfab-ops
 *   service (C:\Users\as319\.config\kilo-secure\sketchfab-ops, http://127.0.0.1:8917),
 *   which holds the token in Windows Credential Manager. This script never
 *   sees, prints, or writes the credential.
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
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stagingDir = join(root, '.sketchfab-staging');
mkdirSync(stagingDir, { recursive: true });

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

const credentialKind = await fetchCredentialKind();
if (credentialKind === 'service-unavailable') {
  console.error('Sketchfab ops service unavailable. Start it with C:\\Users\\as319\\.config\\kilo-secure\\sketchfab-ops\\start-service.ps1');
  process.exit(2);
}
if (credentialKind === 'none') {
  console.error('No Sketchfab credential configured in the sketchfab-ops service. See C:\\Users\\as319\\.config\\kilo-secure\\sketchfab-ops\\README.md');
  process.exit(2);
}

const BLOCKED = [/noncommercial/i, /noderivs/i, /no derivatives/i];
const isBlocked = (label) => BLOCKED.some(re => re.test(label ?? ''));

async function svcPost(op, uid) {
  const res = await fetch(`${SVC}${op}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid }),
  });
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
  const modelRes = await svcPost('/model', uid);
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
  const dl = await svcPost('/download', uid);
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
console.log(JSON.stringify({ credentialKind, manifest }, null, 2));
