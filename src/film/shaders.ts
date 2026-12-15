/* Fullscreen-triangle shaders for the film pass.
   Composite runs in linear HDR: distortion/CA sampling, halation addition,
   flare, height-pooled haze/fog, vignette, then ACES + sRGB out (tone
   mapping is disabled on the renderer while the pass owns the output). */

export const fullscreenVert = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

export const brightFrag = /* glsl */`
uniform sampler2D tDiffuse;
uniform float uThreshold;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float soft = smoothstep(uThreshold, uThreshold + 0.35, l);
  gl_FragColor = vec4(c * soft, 1.0);
}`;

export const blurFrag = /* glsl */`
uniform sampler2D tDiffuse;
uniform vec2 uTexel;
uniform vec2 uDir;
varying vec2 vUv;
void main() {
  vec3 s = texture2D(tDiffuse, vUv).rgb * 0.227027;
  vec2 o1 = uDir * uTexel * 1.3846154;
  vec2 o2 = uDir * uTexel * 3.2307692;
  s += texture2D(tDiffuse, vUv + o1).rgb * 0.3162162;
  s += texture2D(tDiffuse, vUv - o1).rgb * 0.3162162;
  s += texture2D(tDiffuse, vUv + o2).rgb * 0.0702703;
  s += texture2D(tDiffuse, vUv - o2).rgb * 0.0702703;
  gl_FragColor = vec4(s, 1.0);
}`;
export const compositeFrag = /* glsl */`
uniform sampler2D tDiffuse;
uniform sampler2D tHalation;
uniform sampler2D tFlareBlur;
uniform vec2 uResolution;
uniform float uTime;
uniform float uExposure;
uniform float uGrainOn, uGrainDensity, uGrainSize, uGrainSpeed, uGrainIntensity;
uniform float uHazeOn, uHazeStrength;
uniform vec3 uHazeColor;
uniform float uFogOn, uFogStrength, uFogHeight;
uniform vec3 uFogColor;
uniform float uHalOn, uHalIntensity, uHalRadius;
uniform vec3 uHalColor;
uniform float uDistOn, uDistAmount, uDistType, uCA;
uniform float uFlareOn, uFlareIntensity, uFlareThreshold, uFlareSize;
uniform vec3 uFlareColor;
uniform float uVigOn, uVigIntensity, uVigSize, uVigSmooth, uVigRound;
varying vec2 vUv;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec2 lensUv(vec2 uv) {
  vec2 cc = uv - 0.5;
  cc.x *= uResolution.x / max(uResolution.y, 1.0);
  float r2 = dot(cc, cc);
  float f = (uDistType < 0.5) ? (1.0 - uDistAmount * r2 * 0.85) : (1.0 + uDistAmount * r2 * 0.85);
  return (uv - 0.5) * f + 0.5;
}

void main() {
  vec2 uv = vUv;
  vec2 duv = (uDistOn > 0.5) ? lensUv(uv) : uv;
  float ca = uDistOn * uCA;
  vec2 cd = (duv - 0.5) * ca * 0.012;
  vec3 col;
  col.r = texture2D(tDiffuse, duv + cd).r;
  col.g = texture2D(tDiffuse, duv).g;
  col.b = texture2D(tDiffuse, duv - cd).b;

  if (uHalOn > 0.5) {
    vec3 halo = texture2D(tHalation, duv).rgb;
    col += halo * uHalColor * (uHalIntensity * uHalRadius * 2.2);
  }
  if (uFlareOn > 0.5) {
    vec3 src = texture2D(tFlareBlur, duv).rgb;
    vec2 center = vec2(0.5);
    vec2 ghostUv = center - (duv - center) * (1.6 + uFlareSize * 0.9);
    vec3 ghost = texture2D(tFlareBlur, ghostUv).rgb * 0.55;
    float horiz = exp(-abs(duv.y - 0.5) * (26.0 - uFlareSize * 14.0));
    vec3 streak = src * horiz * 0.35;
    float lum = dot(src, vec3(0.2126, 0.7152, 0.0722));
    float gate = smoothstep(uFlareThreshold, uFlareThreshold + 0.3, lum);
    col += (src * 0.8 + ghost + streak) * uFlareColor * uFlareIntensity * gate * 1.4;
  }

  float lum2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float depthFake = clamp(1.0 - lum2, 0.0, 1.0) * 0.55 + smoothstep(0.55, 0.0, vUv.y) * 0.45;
  if (uHazeOn > 0.5) {
    float hAmt = clamp(uHazeStrength * (0.35 + depthFake * 0.85), 0.0, 0.85);
    col = mix(col, uHazeColor * (0.35 + lum2 * 0.65), hAmt * 0.55);
  }
  if (uFogOn > 0.5) {
    float pool = smoothstep(uFogHeight + 0.25, uFogHeight - 0.35, vUv.y);
    float fAmt = clamp(uFogStrength * pool * (0.35 + depthFake * 0.8), 0.0, 0.9);
    col = mix(col, uFogColor * (0.3 + lum2 * 0.7), fAmt * 0.6);
  }

  if (uVigOn > 0.5) {
    vec2 vc = uv - 0.5;
    vc.x *= mix(1.0, uResolution.x / max(uResolution.y, 1.0), uVigRound);
    float d = length(vc) * 1.42;
    float inner = mix(1.15, 0.55, uVigSize);
    float outer = inner + mix(0.55, 0.12, uVigSmooth);
    float vig = smoothstep(inner, outer, d);
    col *= 1.0 - vig * uVigIntensity * 0.85;
  }

  /* --- expose exactly like the direct renderer (per-canvas toneMappingExposure) --- */
  col = clamp(col * uExposure, 0.0, 32.0);
  const float A = 2.51, B = 0.03, C = 2.43, D = 0.59, E = 0.14;
  col = clamp((col * (A * col + B)) / (col * (C * col + D) + E), 0.0, 1.0);
  col = pow(col, vec3(0.4545));

  /* --- film grain: applied AFTER tonemapping in display space.
         Zero-mean symmetric noise with INDEPENDENT value/mask hashes:
         it cannot bias brightness (no Jensen darkening through ACES)
         and the density mask is uncorrelated with the signal. --- */
  if (uGrainOn > 0.5) {
    float cell = mix(1.0, 4.5, uGrainSize);
    vec2 gUv = floor(vUv * uResolution / cell);
    float stepRate = mix(0.5, 30.0, uGrainSpeed);
    float frame = floor(uTime * stepRate);
    float cellHash = hash12(gUv + vec2(frame * 17.0, frame * 29.0));
    float maskHash = hash12(gUv * 1.31 + vec2(frame * 83.0, frame * 53.0) + 911.0);
    float grain = (cellHash - 0.5) * 2.0;
    float lumD = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float shadowBoost = 0.85 + (1.0 - clamp(lumD, 0.0, 1.0)) * 0.45;
    float densityMask = smoothstep(1.0 - uGrainDensity, 1.15 - uGrainDensity, maskHash + 0.3);
    col += grain * uGrainIntensity * shadowBoost * densityMask * 0.045;
    col = clamp(col, 0.0, 1.0);
  }
  gl_FragColor = vec4(col, 1.0);
}`;
