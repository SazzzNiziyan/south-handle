import * as THREE from 'three';

/* Procedural PBR-style texture factory (canvas-generated, network-free).
   Colour maps are sRGB; bump/roughness maps are linear. Textures are cached
   and sized ≤512² to bound GPU memory; callers dispose via the module cache
   lifetime (app-lifetime singletons — created once, reused everywhere). */

function canvasTex(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void, srgb: boolean, repeat = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d')!;
  draw(ctx, size);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function speckle(c: CanvasRenderingContext2D, s: number, n: number, colors: string[], aMax = 0.35, sz = 2) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = colors[Math.random() * colors.length | 0];
    c.globalAlpha = 0.08 + Math.random() * aMax;
    c.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * sz, 1 + Math.random() * sz);
  }
  c.globalAlpha = 1;
}

export interface StoneSet { map: THREE.Texture; bump: THREE.Texture }
const cache = new Map<string, StoneSet>();

export function stoneTextures(kind: 'sandstone' | 'marble' | 'redSandstone' | 'granite' | 'sand', repeat = 2): StoneSet {
  const key = `${kind}:${repeat}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const palettes: Record<string, { base: string; speck: string[]; vein?: string; block?: string }> = {
    sandstone: { base: '#c9a877', speck: ['#b08c58', '#e0c48e', '#9a7a48', '#8a6a3e'], block: 'rgba(90,64,34,0.35)' },
    marble: { base: '#f2ede2', speck: ['#e2d9c8', '#fffaf0', '#d8cfc0'], vein: 'rgba(150,140,120,0.5)' },
    redSandstone: { base: '#a84838', speck: ['#8a3828', '#c05844', '#7a3020', '#b85a48'], block: 'rgba(60,24,16,0.4)' },
    granite: { base: '#9a8d7a', speck: ['#7a6e5c', '#b8ab96', '#6a5f4e', '#c8bca8'], block: 'rgba(70,60,48,0.3)' },
    sand: { base: '#e0aa62', speck: ['#c98f4a', '#f2cd8a', '#a87c38'] },
  };
  const p = palettes[kind];
  const map = canvasTex(512, (c, s) => {
    c.fillStyle = p.base; c.fillRect(0, 0, s, s);
    speckle(c, s, 14000, p.speck, 0.3, 2.5);
    if (p.block) {
      c.strokeStyle = p.block; c.lineWidth = 2;
      const bh = s / 6;
      for (let y = 0; y <= 6; y++) { c.beginPath(); c.moveTo(0, y * bh); c.lineTo(s, y * bh); c.stroke(); }
      for (let r = 0; r < 6; r++) for (let x = (r % 2) * s / 8; x < s; x += s / 4) {
        c.beginPath(); c.moveTo(x, r * bh); c.lineTo(x, (r + 1) * bh); c.stroke();
      }
    }
    if (p.vein) {
      c.strokeStyle = p.vein;
      for (let i = 0; i < 26; i++) {
        c.lineWidth = 0.6 + Math.random() * 1.6;
        c.beginPath();
        let x = Math.random() * s, y = Math.random() * s;
        c.moveTo(x, y);
        for (let j = 0; j < 7; j++) { x += (Math.random() - 0.5) * 130; y += (Math.random() - 0.5) * 130; c.lineTo(x, y); }
        c.stroke();
      }
    }
  }, true, repeat);
  const bump = canvasTex(512, (c, s) => {
    c.fillStyle = '#8a8a8a'; c.fillRect(0, 0, s, s);
    speckle(c, s, 12000, ['#a8a8a8', '#6a6a6a', '#c8c8c8', '#585858'], 0.4, 2);
    if (p.block) {
      c.strokeStyle = 'rgba(40,40,40,0.55)'; c.lineWidth = 3;
      const bh = s / 6;
      for (let y = 0; y <= 6; y++) { c.beginPath(); c.moveTo(0, y * bh); c.lineTo(s, y * bh); c.stroke(); }
      for (let r = 0; r < 6; r++) for (let x = (r % 2) * s / 8; x < s; x += s / 4) {
        c.beginPath(); c.moveTo(x, r * bh); c.lineTo(x, (r + 1) * bh); c.stroke();
      }
    }
  }, false, repeat);
  const set = { map, bump };
  cache.set(key, set);
  return set;
}

export function barkTexture(repeat = 2): THREE.Texture {
  const key = `bark:${repeat}`;
  const hit = cache.get(key);
  if (hit) return hit.map;
  const map = canvasTex(512, (c, s) => {
    c.fillStyle = '#5f4630'; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 130; i++) {
      const x = Math.random() * s;
      c.strokeStyle = Math.random() < 0.5 ? 'rgba(40,26,16,0.55)' : 'rgba(140,110,78,0.5)';
      c.lineWidth = 1 + Math.random() * 3.5;
      c.beginPath(); c.moveTo(x, 0);
      c.bezierCurveTo(x + (Math.random() - 0.5) * 22, s * 0.33, x + (Math.random() - 0.5) * 22, s * 0.66, x + (Math.random() - 0.5) * 14, s);
      c.stroke();
    }
    speckle(c, s, 5000, ['#4a3624', '#7a5c3e', '#93765a'], 0.3, 2);
  }, true, repeat);
  cache.set(key, { map, bump: map });
  return map;
}

export function leafAlphaTexture(): THREE.Texture {
  const key = 'leaf';
  const hit = cache.get(key);
  if (hit) return hit.map;
  const map = canvasTex(256, (c, s) => {
    c.clearRect(0, 0, s, s);
    for (let i = 0; i < 520; i++) {
      const x = Math.random() * s, y = Math.random() * s;
      const a = Math.random() * Math.PI * 2, l = 7 + Math.random() * 10;
      c.save(); c.translate(x, y); c.rotate(a);
      c.fillStyle = ['#2e5c24', '#3d702e', '#244a1e', '#4a7d34'][Math.random() * 4 | 0];
      c.beginPath(); c.ellipse(0, 0, l, l * 0.38, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }, true, 1);
  cache.set(key, { map, bump: map });
  return map;
}

export function rockTexture(repeat = 2): StoneSet {
  const key = `rock:${repeat}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const map = canvasTex(512, (c, s) => {
    c.fillStyle = '#8a7358'; c.fillRect(0, 0, s, s);
    // large mineral patches
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * s, y = Math.random() * s, r = 20 + Math.random() * 70;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const tone = ['rgba(150,124,92,0.35)', 'rgba(110,92,68,0.35)', 'rgba(170,148,112,0.3)', 'rgba(96,78,58,0.32)'][Math.random() * 4 | 0];
      g.addColorStop(0, tone); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
    // cracks
    for (let i = 0; i < 46; i++) {
      let x = Math.random() * s, y = Math.random() * s;
      c.strokeStyle = 'rgba(52,40,28,0.55)'; c.lineWidth = 0.8 + Math.random() * 1.2;
      c.beginPath(); c.moveTo(x, y);
      const segs = 3 + (Math.random() * 4 | 0);
      for (let k = 0; k < segs; k++) { x += (Math.random() - 0.5) * 60; y += (Math.random() - 0.5) * 60; c.lineTo(x, y); }
      c.stroke();
    }
    speckle(c, s, 9000, ['#a68a64', '#6f5a40', '#c0a67e', '#5d4a34'], 0.3, 2);
  }, true, repeat);
  const bump = canvasTex(512, (c, s) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 80; i++) {
      const x = Math.random() * s, y = Math.random() * s, r = 14 + Math.random() * 60;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const v = Math.random() < 0.5 ? 'rgba(190,190,190,0.3)' : 'rgba(70,70,70,0.3)';
      g.addColorStop(0, v); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
    speckle(c, s, 12000, ['#b0b0b0', '#606060', '#d0d0d0', '#4d4d4d'], 0.4, 2);
  }, false, repeat);
  const set = { map, bump };
  cache.set(key, set);
  return set;
}

export function furBumpTexture(repeat = 3): THREE.Texture {
  const key = `fur:${repeat}`;
  const hit = cache.get(key);
  if (hit) return hit.map;
  const bump = canvasTex(256, (c, s) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const x = Math.random() * s, y = Math.random() * s;
      c.strokeStyle = Math.random() < 0.5 ? 'rgba(170,170,170,0.5)' : 'rgba(96,96,96,0.5)';
      c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random() - 0.5) * 3, y + 3 + Math.random() * 4); c.stroke();
    }
  }, false, repeat);
  cache.set(key, { map: bump, bump });
  return bump;
}
