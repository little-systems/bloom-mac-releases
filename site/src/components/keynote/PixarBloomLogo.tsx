import { useEffect, useRef, useState } from "react";
import { keynoteAudio } from "../../lib/keynoteAudio";

interface PixarBloomLogoProps {
  /** Visual size of the mascot body (72 in Hero, 62 in Finale). */
  size?: number;
  /** Skip the first-load hop intro and start directly in live 3D pet mode. */
  skipIntro?: boolean;
  /** Optional wrapper margin class. */
  className?: string;
  /** Incremented to replay the intro if needed. */
  playKey?: number;
  /** Fires the moment the intro settles into its final Hero position. */
  onComplete?: () => void;
  /** Immediate completion if the visitor scrolls past Intro early. */
  forceSettled?: boolean;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;

/* ─── Exact 1D Squared Euclidean Distance Transform (Felzenszwalb & Huttenlocher) ─── */

const INF = 1e9;

function edt1d(f: Float32Array, n: number, d: Float32Array, v: Int32Array, z: Float32Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const dx = q - v[k];
    d[q] = dx * dx + f[v[k]];
  }
}

function edt2d(mask: Uint8Array, w: number, h: number): Float32Array {
  const grid = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) grid[i] = mask[i] ? 0 : INF;

  const f = new Float32Array(Math.max(w, h));
  const d = new Float32Array(Math.max(w, h));
  const v = new Int32Array(Math.max(w, h));
  const z = new Float32Array(Math.max(w, h) + 1);

  // Columns
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x];
    edt1d(f, h, d, v, z);
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y];
  }
  // Rows
  for (let y = 0; y < h; y++) {
    const off = y * w;
    for (let x = 0; x < w; x++) f[x] = grid[off + x];
    edt1d(f, w, d, v, z);
    for (let x = 0; x < w; x++) grid[off + x] = Math.sqrt(d[x]);
  }
  return grid;
}

/**
 * Generates both:
 * 1. Exact 1:1 Euclidean Signed Distance Field texture (160x160) from bloom-colorful.png alpha
 * 2. Edge-dilated RGB color canvas (512x512) so 3D bevel sides sample vivid logo rim colors with zero dark fringe
 */
function buildLogoTextures(img: HTMLImageElement) {
  const sdfSize = 160;
  const sdfCanvas = document.createElement("canvas");
  sdfCanvas.width = sdfSize;
  sdfCanvas.height = sdfSize;
  const sctx = sdfCanvas.getContext("2d")!;
  sctx.clearRect(0, 0, sdfSize, sdfSize);
  sctx.drawImage(img, 0, 0, sdfSize, sdfSize);
  const srcData = sctx.getImageData(0, 0, sdfSize, sdfSize).data;

  const insideMask = new Uint8Array(sdfSize * sdfSize);
  const outsideMask = new Uint8Array(sdfSize * sdfSize);
  for (let i = 0; i < sdfSize * sdfSize; i++) {
    const isInside = srcData[i * 4 + 3] >= 128;
    insideMask[i] = isInside ? 1 : 0;
    outsideMask[i] = isInside ? 0 : 1;
  }

  // distToInside (>0 outside), distToOutside (>0 inside)
  const distOut = edt2d(insideMask, sdfSize, sdfSize);
  const distIn = edt2d(outsideMask, sdfSize, sdfSize);

  // Encode signed distance (normalized by maxRange pixels) into RGBA8 [0..255] with 128 = boundary
  // >128 = inside, <128 = outside
  const maxRange = sdfSize * 0.38;
  const sdfPixels = new Uint8Array(sdfSize * sdfSize * 4);
  for (let i = 0; i < sdfSize * sdfSize; i++) {
    const signedPx = distIn[i] - distOut[i]; // positive inside, negative outside
    const norm = clamp(0.5 + (signedPx / maxRange) * 0.5, 0, 1);
    const val = Math.round(norm * 255);
    sdfPixels[i * 4] = val;
    sdfPixels[i * 4 + 1] = val;
    sdfPixels[i * 4 + 2] = val;
    sdfPixels[i * 4 + 3] = 255;
  }

  // Build color texture with clean edge-color dilation so 3D rounded edges never bleed black
  const colSize = 512;
  const colCanvas = document.createElement("canvas");
  colCanvas.width = colSize;
  colCanvas.height = colSize;
  const cctx = colCanvas.getContext("2d")!;
  cctx.clearRect(0, 0, colSize, colSize);
  cctx.drawImage(img, 0, 0, colSize, colSize);
  const cImg = cctx.getImageData(0, 0, colSize, colSize);
  const d = cImg.data;
  const copy = new Uint8ClampedArray(d);

  // 8-iteration fast color bleed outward into transparent pixels
  for (let pass = 0; pass < 8; pass++) {
    copy.set(d);
    for (let y = 1; y < colSize - 1; y++) {
      for (let x = 1; x < colSize - 1; x++) {
        const idx = (y * colSize + x) * 4;
        if (copy[idx + 3] >= 220) continue;
        let r = 0;
        let g = 0;
        let b = 0;
        let w = 0;
        const neighbors = [
          idx - 4,
          idx + 4,
          idx - colSize * 4,
          idx + colSize * 4,
        ];
        for (const n of neighbors) {
          const na = copy[n + 3];
          if (na > 200) {
            r += copy[n];
            g += copy[n + 1];
            b += copy[n + 2];
            w++;
          }
        }
        if (w > 0) {
          d[idx] = Math.round(r / w);
          d[idx + 1] = Math.round(g / w);
          d[idx + 2] = Math.round(b / w);
          d[idx + 3] = 255;
        }
      }
    }
  }
  cctx.putImageData(cImg, 0, 0);

  return { sdfSize, sdfPixels, colCanvas };
}

/* ─── Exact 1:1 Alpha-SDF Inflated 3D WebGL Raymarcher ────────────────────── */

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uSdfTex;
uniform sampler2D uColorTex;
uniform float uTime;
uniform vec3 uRot;      // pitch (X), yaw (Y), roll (Z) in radians
uniform vec2 uSquash;   // (sx, sy)
uniform vec2 uEye;      // gaze direction (-1..1, -1..1)
uniform float uBlink;   // 0 open -> 1 closed
uniform float uHappy;   // 0 neutral -> 1 happy squint smile
uniform float uGlow;    // ambient excitement / petting warmth

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

// Sample exact 1:1 signed distance from bloom-colorful.png alpha SDF
// Returns negative inside the logo, positive outside the logo, in [-1..1] model units.
float sampleLogo2D(vec2 xy) {
  vec2 uv = vec2(xy.x * 0.5 + 0.5, 0.5 - xy.y * 0.5);
  vec2 clamped = clamp(uv, 0.004, 0.996);
  float edgeExtra = length(uv - clamped) * 2.0;
  float encoded = texture2D(uSdfTex, clamped).r;
  // encoded = 0.5 at edge, >0.5 inside, <0.5 outside; maxRange = 0.38 of texture width (= 0.76 in [-1..1])
  float sd = (0.5 - encoded) * 1.52;
  return sd + edgeExtra;
}

// Inflate the EXACT 1:1 bloom-colorful.png silhouette into a smooth plump 3D glass pillow!
float sdExactBloomBody(vec3 p) {
  float sd2d = sampleLogo2D(p.xy);
  float inside = max(-sd2d, 0.0);
  float dome = sqrt(clamp(inside * 2.65, 0.0, 1.0));
  float halfZ = 0.055 + 0.255 * dome;

  float dz = abs(p.z) - halfZ;
  float outsideDist = length(vec2(max(sd2d, 0.0), max(dz, 0.0)));
  float insideDist = min(max(sd2d, dz), 0.0);
  return outsideDist + insideDist - 0.015;
}

vec3 toLocal(vec3 p) {
  float sz = 1.0 / sqrt(max(0.5, uSquash.x * uSquash.y));
  vec3 q = vec3(p.x / uSquash.x, p.y / uSquash.y, p.z / sz);
  q.xy *= rot2(-uRot.z);
  q.xz *= rot2(-uRot.y);
  q.yz *= rot2(-uRot.x);
  return q;
}

float mapScene(vec3 p, out vec3 localP) {
  float sz = 1.0 / sqrt(max(0.5, uSquash.x * uSquash.y));
  localP = toLocal(p);
  float minScale = min(min(uSquash.x, uSquash.y), sz);
  return sdExactBloomBody(localP) * minScale;
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.004, -0.004);
  vec3 lp;
  return normalize(
    e.xyy * mapScene(p + e.xyy, lp) +
    e.yyx * mapScene(p + e.yyx, lp) +
    e.yxy * mapScene(p + e.yxy, lp) +
    e.xxx * mapScene(p + e.xxx, lp)
  );
}

vec3 iridescentPalette(float t) {
  vec3 a = vec3(0.70, 0.68, 0.80);
  vec3 b = vec3(0.35, 0.33, 0.35);
  vec3 c = vec3(1.0, 1.0, 1.0);
  vec3 d = vec3(0.02, 0.28, 0.56);
  return a + b * cos(6.28318 * (c * t + d));
}

void main() {
  vec3 ro = vec3(0.0, 0.0, 2.75);
  vec3 rd = normalize(vec3(vUv * 1.15, -1.92));

  float t = 0.0;
  float hit = 0.0;
  float minDist = 10.0;
  vec3 localP = vec3(0.0);

  for (int i = 0; i < 64; i++) {
    vec3 pos = ro + rd * t;
    float d = mapScene(pos, localP);
    minDist = min(minDist, d);
    if (d < 0.0018) {
      hit = 1.0;
      break;
    }
    if (t > 4.4) break;
    t += d * 0.72;
  }

  if (hit < 0.5) {
    // Very faint anti-aliased edge feathering only (minimal background glow)
    float halo = exp(-minDist * 22.0) * (0.03 + 0.06 * uGlow);
    vec3 haloCol = mix(vec3(0.45, 0.74, 1.0), vec3(0.95, 0.55, 0.88), 0.5 + 0.5 * vUv.x);
    gl_FragColor = vec4(haloCol * halo, halo);
    return;
  }

  vec3 pos = ro + rd * t;
  vec3 N = calcNormal(pos);
  vec3 V = -rd;

  vec3 L1 = normalize(vec3(-0.50, 0.78, 0.90));
  vec3 L2 = normalize(vec3( 0.72, 0.32, 0.62));
  float NdotV = max(dot(N, V), 0.0);
  float fresnel = pow(1.0 - NdotV, 2.5);

  // Base UV directly from bloom-colorful.png
  vec2 baseUv = clamp(vec2(localP.x * 0.5 + 0.5, 0.5 - localP.y * 0.5), 0.003, 0.997);

  // Animate the ORIGINAL eyes directly inside their exact sockets in bloom-colorful.png!
  // Measured socket centers in UV space: left (0.397, 0.450), right (0.608, 0.449), radius ~0.066
  vec2 eyeCenterL = vec2(0.397, 0.450);
  vec2 eyeCenterR = vec2(0.608, 0.449);
  vec2 dL = baseUv - eyeCenterL;
  vec2 dR = baseUv - eyeCenterR;
  float rL = length(dL);
  float rR = length(dR);
  bool isRightEye = rR < rL;
  vec2 eyeRel = isRightEye ? dR : dL;
  float eyeR = isRightEye ? rR : rL;

  // Smooth mask for the inner dark socket area (leaves original rainbow outer rim untouched!)
  float innerEyeMask = (1.0 - smoothstep(0.044, 0.060, eyeR)) * step(0.0, localP.z);
  // Shift original iris UV smoothly toward cursor gaze, clamped safely inside the dark socket
  vec2 gazeShift = vec2(uEye.x * 0.015, -uEye.y * 0.013);
  vec2 shiftedUv = baseUv - gazeShift * innerEyeMask;
  // Clamp shifted sample inside socket so we never pull skin color into the eye
  vec2 eCenter = isRightEye ? eyeCenterR : eyeCenterL;
  vec2 relShifted = shiftedUv - eCenter;
  float lenS = length(relShifted);
  if (innerEyeMask > 0.01 && lenS > 0.056) {
    shiftedUv = eCenter + relShifted * (0.056 / lenS);
  }

  vec3 logoTex = texture2D(uColorTex, shiftedUv).rgb;

  // Natural blinking eyelids & happy petting squint directly over the original eye sockets!
  float socketMask = (1.0 - smoothstep(0.058, 0.068, eyeR)) * step(0.0, localP.z);
  float closedAmt = clamp(max(uBlink, uHappy * 0.96), 0.0, 1.0);
  if (socketMask > 0.005 && closedAmt > 0.005) {
    // Local normalized Y inside eye (-1 top .. +1 bottom in UV space)
    float ey = eyeRel.y / 0.064;
    float ex = eyeRel.x / 0.064;
    float lidEdge = mix(-1.15, 1.15, closedAmt);
    float lidMask = smoothstep(lidEdge + 0.14, lidEdge - 0.14, ey) * socketMask;

    // Sample Bloom's own surrounding pearlescent skin color just above the eye so the eyelid blends 1:1!
    vec3 skinCol = texture2D(uColorTex, eCenter + vec2(0.0, -0.095)).rgb;

    // Happy curved squint-smile arc (^ ^) when petted or hopping
    float arcY = 0.08 - 0.34 * (1.0 - clamp(ex * ex * 1.9, 0.0, 1.0));
    float arcDist = abs(ey - arcY);
    float arcLine = (1.0 - smoothstep(0.11, 0.21, arcDist)) * smoothstep(0.82, 0.52, abs(ex));
    vec3 lidCol = mix(skinCol, vec3(0.15, 0.13, 0.23), arcLine * clamp((uHappy - 0.2) / 0.8, 0.0, 1.0));

    logoTex = mix(logoTex, lidCol, lidMask);
  }

  // Keep authentic bloom-colorful.png luminance + subtle live 3D studio lighting
  float diff1 = max(dot(N, L1), 0.0);
  float diff2 = max(dot(N, L2), 0.0);
  float shade = 0.80 + 0.16 * diff1 + 0.08 * diff2;
  vec3 col = logoTex * shade;

  // Subtle liquid-glass 3D highlight & Fresnel rim shifting smoothly as Bloom turns
  vec3 H1 = normalize(L1 + V);
  float spec1 = pow(max(dot(N, H1), 0.0), 54.0);
  vec3 rimCol = iridescentPalette(atan(localP.y, localP.x) / 6.28318 + 0.2 + fresnel * 0.4 + 0.02 * sin(uTime));
  col += vec3(1.0) * spec1 * 0.28;
  col += rimCol * fresnel * (0.20 + 0.12 * uGlow);

  // Soft rosy cheek blush when petted
  float cheekL = exp(-length(localP.xy - vec2(-0.34, -0.06)) * 7.2);
  float cheekR = exp(-length(localP.xy - vec2( 0.35, -0.06)) * 7.2);
  col = mix(col, vec3(1.0, 0.54, 0.76), clamp((cheekL + cheekR) * uHappy * 0.34, 0.0, 0.34));

  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

/**
 * Soft, buoyant 3.05-second 3D Pixar-style intro choreography.
 */
function sampleSoftPixarFrame(t: number) {
  let x = 0;
  let y = 0;
  let sx = 1;
  let sy = 1;
  let pitch = 0;
  let yaw = 0;
  let roll = 0;
  let opacity = 1;
  let shadowOpacity = 0;
  let shadowScale = 1;
  let glow = 0;
  let eyeX = 0;
  let eyeY = 0;
  let blink = 0;
  let happy = 0;

  if (t < 0.56) {
    const u = clamp01(t / 0.56);
    opacity = smoothstep(u * 3.2);
    yaw = 0.26;
    eyeX = 0.7;
    if (u < 0.78) {
      const h = u / 0.78;
      x = lerp(-240, -112, easeInOutSine(h));
      const arc = 4 * h * (1 - h);
      y = -62 * arc;
      const stretch = 1 - arc;
      sx = 1 - 0.09 * stretch;
      sy = 1 + 0.11 * stretch;
      roll = lerp(-0.18, 0.12, h);
      pitch = -0.14 * (0.5 - h);
      shadowOpacity = opacity * (0.24 - 0.12 * arc);
      shadowScale = 1.0 - 0.3 * arc;
    } else {
      const s = (u - 0.78) / 0.22;
      const bell = Math.sin(s * Math.PI);
      x = -112;
      y = 5 * bell;
      sx = 1 + 0.13 * bell;
      sy = 1 - 0.12 * bell;
      roll = lerp(0.12, 0, easeOutCubic(s));
      shadowOpacity = 0.26 + 0.08 * bell;
      shadowScale = 1.02 + 0.14 * bell;
    }
  } else if (t < 0.68) {
    const u = (t - 0.56) / 0.12;
    const coil = Math.sin(u * Math.PI);
    x = -112;
    y = 4 * coil;
    sx = 1 + 0.1 * coil;
    sy = 1 - 0.09 * coil;
    yaw = 0.24;
    pitch = 0.14 * coil;
    eyeX = 0.8;
    shadowOpacity = 0.25 + 0.06 * coil;
    shadowScale = 1.0 + 0.1 * coil;
  } else if (t < 1.28) {
    const u = (t - 0.68) / 0.6;
    eyeX = 0.65;
    if (u < 0.76) {
      const h = u / 0.76;
      x = lerp(-112, 22, easeInOutSine(h));
      const arc = 4 * h * (1 - h);
      y = -84 * arc;
      eyeY = 0.28 * arc;
      const stretch = 1 - arc;
      sx = 1 - 0.1 * stretch;
      sy = 1 + 0.13 * stretch;
      yaw = lerp(0.28, -0.12, h);
      roll = lerp(-0.16, 0.14, h);
      pitch = -0.18 * (0.5 - h);
      shadowOpacity = 0.24 - 0.14 * arc;
      shadowScale = 0.98 - 0.34 * arc;
    } else {
      const s = (u - 0.76) / 0.24;
      const bell = Math.sin(s * Math.PI);
      x = lerp(22, 25, easeOutCubic(s));
      y = 6 * bell;
      sx = 1 + 0.16 * bell;
      sy = 1 - 0.14 * bell;
      yaw = lerp(-0.12, -0.22, easeOutCubic(s));
      roll = lerp(0.14, -0.07, easeOutCubic(s));
      blink = 0.4 * bell;
      shadowOpacity = 0.28 + 0.09 * bell;
      shadowScale = 1.04 + 0.15 * bell;
      glow = 0.25 * bell;
    }
  } else if (t < 1.42) {
    const u = (t - 1.28) / 0.14;
    const coil = Math.sin(u * Math.PI);
    x = 25;
    y = 3 * coil;
    sx = 1 + 0.08 * coil;
    sy = 1 - 0.08 * coil;
    yaw = -0.24;
    eyeX = -0.7;
    shadowOpacity = 0.25 + 0.05 * coil;
    shadowScale = 1.0 + 0.08 * coil;
  } else if (t < 1.92) {
    const u = (t - 1.42) / 0.5;
    eyeX = -0.5;
    if (u < 0.64) {
      const h = u / 0.64;
      x = lerp(25, 0, easeInOutSine(h));
      const arc = 4 * h * (1 - h);
      y = -44 * arc;
      const stretch = 1 - arc;
      sx = 1 - 0.07 * stretch;
      sy = 1 + 0.09 * stretch;
      yaw = lerp(-0.24, 0.04, h);
      roll = lerp(0.12, -0.06, h);
      shadowOpacity = 0.24 - 0.1 * arc;
      shadowScale = 0.98 - 0.2 * arc;
    } else {
      const s = (u - 0.64) / 0.36;
      const damp = Math.exp(-s * 4.5) * Math.sin(s * Math.PI * 2);
      x = 0;
      y = 4 * Math.max(0, damp);
      sx = 1 + 0.11 * damp;
      sy = 1 - 0.1 * damp;
      yaw = lerp(0.04, 0, easeOutCubic(s));
      roll = lerp(-0.06, 0, easeOutCubic(s));
      eyeX = lerp(-0.5, 0, s);
      shadowOpacity = 0.26 + 0.06 * Math.max(0, damp);
      shadowScale = 1.0 + 0.1 * Math.max(0, damp);
    }
  } else if (t < 2.58) {
    const u = (t - 1.92) / 0.66;
    if (u < 0.32) {
      const a = smoothstep(u / 0.32);
      yaw = lerp(0, 0.32, a);
      roll = lerp(0, -0.12, a);
      eyeX = lerp(0, 0.8, a);
      x = lerp(0, 3, a);
    } else if (u < 0.46) {
      yaw = 0.32;
      roll = -0.12;
      eyeX = 0.8;
      x = 3;
      const bu = (u - 0.34) / 0.1;
      if (bu > 0 && bu < 1) blink = Math.sin(bu * Math.PI);
    } else if (u < 0.78) {
      const a = smoothstep((u - 0.46) / 0.32);
      yaw = lerp(0.32, -0.3, a);
      roll = lerp(-0.12, 0.11, a);
      eyeX = lerp(0.8, -0.8, a);
      x = lerp(3, -3, a);
    } else {
      const a = smoothstep((u - 0.78) / 0.22);
      yaw = lerp(-0.3, 0, a);
      roll = lerp(0.11, 0, a);
      eyeX = lerp(-0.8, 0, a);
      x = lerp(-3, 0, a);
      y = 2.5 * a;
      sx = lerp(1, 1.06, a);
      sy = lerp(1, 0.94, a);
    }
    shadowOpacity = 0.24;
    shadowScale = 0.98;
  } else {
    const u = clamp01((t - 2.58) / 0.47);
    if (u < 0.56) {
      const h = u / 0.56;
      const arc = 4 * h * (1 - h);
      y = -24 * arc;
      sx = 1 - 0.05 * arc;
      sy = 1 + 0.06 * arc;
      yaw = 0.14 * Math.sin(h * Math.PI * 2);
      roll = -0.08 * Math.sin(h * Math.PI * 2);
      shadowOpacity = 0.24 - 0.09 * arc;
      shadowScale = 0.96 - 0.16 * arc;
      glow = 0.55 * arc;
      happy = smoothstep(arc);
    } else {
      const s = (u - 0.56) / 0.44;
      const damp = Math.exp(-s * 5.2) * Math.sin(s * Math.PI * 1.5);
      y = 2 * Math.max(0, damp);
      sx = 1 + 0.06 * damp;
      sy = 1 - 0.06 * damp;
      shadowOpacity = lerp(0.22, 0.18, s);
      shadowScale = lerp(0.98, 0.92, s);
      glow = lerp(0.35, 0.15, smoothstep(s));
      happy = Math.max(0, 1 - s * 2.2);
    }
  }

  return {
    x,
    y,
    sx,
    sy,
    pitch,
    yaw,
    roll,
    opacity,
    shadowOpacity,
    shadowScale,
    glow,
    eyeX,
    eyeY,
    blink,
    happy,
  };
}

type PetHabit = "none" | "curious" | "stretch" | "wiggle";

interface UniformHandles {
  gl: WebGLRenderingContext;
  uTime: WebGLUniformLocation | null;
  uRot: WebGLUniformLocation | null;
  uSquash: WebGLUniformLocation | null;
  uEye: WebGLUniformLocation | null;
  uBlink: WebGLUniformLocation | null;
  uHappy: WebGLUniformLocation | null;
  uGlow: WebGLUniformLocation | null;
}

// Cache decoded SDF + color canvas once across Hero & Finale instances
let cachedLogoPromise: Promise<ReturnType<typeof buildLogoTextures>> | null = null;
function loadExactLogoData() {
  if (!cachedLogoPromise) {
    cachedLogoPromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(buildLogoTextures(img));
      img.onerror = reject;
      img.src = "/brand/bloom-colorful.png";
    });
  }
  return cachedLogoPromise;
}

/**
 * 1:1 3D WebGL Bloom Mascot: inflates the exact silhouette and artwork of
 * `/brand/bloom-colorful.png` into a plump 3D liquid-glass pillow with real 3D
 * cursor-tracking eyes, soft Pixar intro, and continuous cute pet behaviors.
 */
export function PixarBloomLogo({
  size = 72,
  skipIntro = false,
  className = "mb-7",
  playKey = 0,
  onComplete,
  forceSettled = false,
}: PixarBloomLogoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<UniformHandles | null>(null);

  const completedRef = useRef(skipIntro);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const pointerRef = useRef({
    active: false,
    hovering: false,
    clientX: 0,
    clientY: 0,
    lastMoveAt: performance.now(),
    petEnergy: 0,
    hopStart: -10,
    wakeHopStart: -10,
    wasDozing: false,
    lastChimeAt: 0,
  });

  const [settled, setSettled] = useState(skipIntro);
  const [webglReady, setWebglReady] = useState(true);
  const [texturesReady, setTexturesReady] = useState(false);

  const canvasCssSize = Math.round(size * 1.65);

  // Initialize WebGL + upload exact 1:1 bloom-colorful.png SDF & Color textures
  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    if (!gl) {
      setWebglReady(false);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      setWebglReady(false);
      return;
    }
    const prog = gl.createProgram();
    if (!prog) {
      setWebglReady(false);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setWebglReady(false);
      return;
    }

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvasCssSize * dpr);
    canvas.height = Math.round(canvasCssSize * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);

    const sdfTex = gl.createTexture();
    const colorTex = gl.createTexture();

    loadExactLogoData()
      .then(({ sdfSize, sdfPixels, colCanvas }) => {
        if (cancelled) return;

        // Unit 0: exact Euclidean SDF texture
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, sdfTex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          sdfSize,
          sdfSize,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          sdfPixels,
        );

        // Unit 1: exact edge-dilated bloom-colorful.png texture
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, colorTex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, colCanvas);

        gl.useProgram(prog);
        gl.uniform1i(gl.getUniformLocation(prog, "uSdfTex"), 0);
        gl.uniform1i(gl.getUniformLocation(prog, "uColorTex"), 1);

        glRef.current = {
          gl,
          uTime: gl.getUniformLocation(prog, "uTime"),
          uRot: gl.getUniformLocation(prog, "uRot"),
          uSquash: gl.getUniformLocation(prog, "uSquash"),
          uEye: gl.getUniformLocation(prog, "uEye"),
          uBlink: gl.getUniformLocation(prog, "uBlink"),
          uHappy: gl.getUniformLocation(prog, "uHappy"),
          uGlow: gl.getUniformLocation(prog, "uGlow"),
        };
        setTexturesReady(true);
      })
      .catch(() => {
        if (!cancelled) setWebglReady(false);
      });

    return () => {
      cancelled = true;
      glRef.current = null;
      gl.deleteTexture(sdfTex);
      gl.deleteTexture(colorTex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [canvasCssSize]);

  // Global cursor listener for curious gaze, wake-up perk, and gentle petting strokes
  useEffect(() => {
    let prevX = 0;
    let prevY = 0;
    const onMove = (e: PointerEvent) => {
      const p = pointerRef.current;
      const now = performance.now();
      const moveDist = Math.hypot(e.clientX - prevX, e.clientY - prevY);
      prevX = e.clientX;
      prevY = e.clientY;

      if (p.wasDozing && moveDist > 4) {
        p.wasDozing = false;
        p.wakeHopStart = now;
      }

      p.active = true;
      p.clientX = e.clientX;
      p.clientY = e.clientY;
      p.lastMoveAt = now;

      if (p.hovering && moveDist > 1.5) {
        p.petEnergy = Math.min(1.4, p.petEnergy + Math.min(0.28, moveDist * 0.012));
        if (p.petEnergy > 0.75 && now - p.lastChimeAt > 1800) {
          p.lastChimeAt = now;
          keynoteAudio.playTap(132, 0.08);
        }
      }
    };
    const onLeave = () => {
      pointerRef.current.active = false;
      pointerRef.current.hovering = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const render3D = (
    timeSec: number,
    pitch: number,
    yaw: number,
    roll: number,
    sx: number,
    sy: number,
    eyeX: number,
    eyeY: number,
    blink: number,
    happy: number,
    glow: number,
  ) => {
    const h = glRef.current;
    if (!h) return;
    const { gl } = h;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(h.uTime, timeSec);
    gl.uniform3f(h.uRot, pitch, yaw, roll);
    gl.uniform2f(h.uSquash, sx, sy);
    gl.uniform2f(h.uEye, eyeX, eyeY);
    gl.uniform1f(h.uBlink, blink);
    gl.uniform1f(h.uHappy, happy);
    gl.uniform1f(h.uGlow, glow);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  // Phase 1: Soft Pixar Intro -> locks into Hero -> fires onComplete
  useEffect(() => {
    if (webglReady && !texturesReady) return;

    const finishIntro = () => {
      if (stageRef.current) stageRef.current.style.opacity = "1";
      setSettled(true);
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current?.();
      }
    };

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (skipIntro || forceSettled || reduced) {
      if (stageRef.current) {
        stageRef.current.style.transform = "translate3d(0, 0, 0)";
        stageRef.current.style.opacity = "1";
      }
      if (shadowRef.current) shadowRef.current.style.opacity = "0";
      if (glowRef.current) glowRef.current.style.opacity = "0";
      render3D(0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0.12);
      finishIntro();
      return;
    }

    completedRef.current = false;
    setSettled(false);

    let rafId = 0;
    const totalDuration = 3.05;
    const startDelay = 0.1;
    const startTs = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startTs) / 1000 - startDelay;
      if (elapsed < 0) {
        if (stageRef.current) stageRef.current.style.opacity = "0";
        if (shadowRef.current) shadowRef.current.style.opacity = "0";
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const f = sampleSoftPixarFrame(Math.min(elapsed, totalDuration));

      if (stageRef.current) {
        stageRef.current.style.opacity = f.opacity.toFixed(3);
        stageRef.current.style.transform = `translate3d(${f.x.toFixed(2)}px, ${f.y.toFixed(2)}px, 0)`;
      }
      if (shadowRef.current) {
        shadowRef.current.style.opacity = f.shadowOpacity.toFixed(3);
        shadowRef.current.style.transform = `translate3d(${f.x.toFixed(2)}px, 0, 0) translateX(-50%) scale(${f.shadowScale.toFixed(3)}, ${(f.shadowScale * 0.65).toFixed(3)})`;
      }
      if (glowRef.current) {
        glowRef.current.style.opacity = f.glow.toFixed(3);
        glowRef.current.style.transform = `translate3d(${f.x.toFixed(2)}px, ${f.y.toFixed(2)}px, 0) scale(${(1 + f.glow * 0.4).toFixed(3)})`;
      }

      render3D(elapsed, f.pitch, f.yaw, f.roll, f.sx, f.sy, f.eyeX, f.eyeY, f.blink, f.happy, f.glow);

      if (elapsed < totalDuration) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        finishIntro();
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playKey, forceSettled, skipIntro, webglReady, texturesReady]);

  // Phase 2: Continuous 1:1 3D living pet brain + blinking + cursor gaze + petting purr + sleepy doze
  useEffect(() => {
    if (!settled || (webglReady && !texturesReady)) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      render3D(0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0.14);
      return;
    }

    let rafId = 0;
    const startTs = performance.now();
    let lastTs = startTs;

    let curX = 0;
    let curY = 0;
    let curPitch = 0;
    let curYaw = 0;
    let curRoll = 0;
    let curScale = 1;
    let curGlow = 0.14;
    let curEyeX = 0;
    let curEyeY = 0;
    let curHappy = 0;
    let curDoze = 0;

    let nextBlinkAt = 1.6 + Math.random() * 2.2;
    let blinkStart = -1;
    let isDoubleBlink = false;

    let habit: PetHabit = "none";
    let habitStart = -1;
    let habitDuration = 0;
    let habitDir = 1;
    let nextHabitAt = 3.2 + Math.random() * 2.4;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const t = (now - startTs) / 1000;
      const p = pointerRef.current;

      p.petEnergy = Math.max(0, p.petEnergy - dt * (p.hovering ? 0.32 : 0.88));
      const isBeingPetted = p.petEnergy > 0.25;

      const idleSec = (now - p.lastMoveAt) / 1000;
      const wantsDoze = !p.hovering && idleSec > 9.0;
      if (wantsDoze) p.wasDozing = true;
      curDoze += ((wantsDoze ? 1 : 0) - curDoze) * (1 - Math.exp(-dt * 1.8));

      if (t >= nextBlinkAt && blinkStart < 0) {
        blinkStart = t;
        isDoubleBlink = Math.random() < 0.3;
        nextBlinkAt = t + 2.6 + Math.random() * 2.8;
      }
      let blink = curDoze * 0.56;
      if (blinkStart >= 0) {
        const bt = t - blinkStart;
        const singleDur = 0.15;
        if (bt < singleDur) {
          blink = Math.max(blink, Math.sin((bt / singleDur) * Math.PI));
        } else if (isDoubleBlink && bt >= 0.22 && bt < 0.22 + singleDur) {
          blink = Math.max(blink, Math.sin(((bt - 0.22) / singleDur) * Math.PI));
        } else if (bt > (isDoubleBlink ? 0.42 : 0.18)) {
          blinkStart = -1;
        }
      }

      if (habit === "none" && t >= nextHabitAt && !p.hovering && curDoze < 0.3) {
        const rollPick = Math.random();
        habit = rollPick < 0.45 ? "curious" : rollPick < 0.78 ? "stretch" : "wiggle";
        habitStart = t;
        habitDir = Math.random() < 0.5 ? 1 : -1;
        habitDuration = habit === "curious" ? 2.2 : habit === "stretch" ? 1.9 : 1.0;
        nextHabitAt = t + habitDuration + 3.2 + Math.random() * 3.0;
      }

      let habitY = 0;
      let habitSx = 1;
      let habitSy = 1;
      let habitYaw = 0;
      let habitRoll = 0;
      let habitEyeX = 0;
      let habitEyeY = 0;
      let habitHappy = 0;

      if (habit !== "none") {
        const ht = (t - habitStart) / habitDuration;
        if (ht >= 1) {
          habit = "none";
        } else if (habit === "curious") {
          const bell = Math.sin(smoothstep(ht) * Math.PI);
          habitYaw = habitDir * 0.34 * bell;
          habitRoll = -habitDir * 0.14 * bell;
          habitEyeX = habitDir * 0.85 * bell;
          habitEyeY = 0.16 * bell;
        } else if (habit === "stretch") {
          const bell = Math.sin(ht * Math.PI);
          habitY = -4.0 * bell;
          habitSx = 1 - 0.075 * bell;
          habitSy = 1 + 0.095 * bell;
          habitHappy = 0.88 * bell;
        } else if (habit === "wiggle") {
          const env = Math.sin(ht * Math.PI);
          habitY = -11 * env;
          habitYaw = Math.sin(ht * Math.PI * 4) * 0.24 * env;
          habitRoll = -Math.sin(ht * Math.PI * 4) * 0.13 * env;
          habitSx = 1 + 0.045 * env;
          habitSy = 1 - 0.035 * env;
          habitHappy = 0.8 * env;
        }
      }

      const breathRate = lerp(1.75, 1.05, curDoze);
      const floatY = Math.sin(t * breathRate) * lerp(-3.4, -1.6, curDoze) + curDoze * 4.5;
      const breath = Math.sin(t * breathRate - 0.45) * lerp(0.018, 0.026, curDoze);
      const idleYaw = Math.sin(t * 0.92) * lerp(0.09, 0.03, curDoze);
      const idleRoll = Math.sin(t * 1.15) * lerp(0.035, 0.015, curDoze);

      let targetX = 0;
      let targetY = 0;
      let targetYaw = idleYaw + habitYaw;
      let targetPitch = curDoze * 0.22;
      let targetRoll = idleRoll + habitRoll;
      let targetScale = 1;
      let targetGlow = 0.16 + Math.sin(t * 1.75) * 0.04;
      let targetEyeX = habitEyeX;
      let targetEyeY = habitEyeY - curDoze * 0.35;

      if (p.active && containerRef.current && curDoze < 0.5) {
        const rect = containerRef.current.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = p.clientX - cx;
        const dy = p.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const nx = clamp(dx / 320, -1, 1);
        const ny = clamp(dy / 260, -1, 1);
        const proximity = clamp01(1 - dist / 460);

        targetX = nx * 13 * (0.45 + 0.55 * proximity);
        targetY = ny * 8.5 * (0.45 + 0.55 * proximity);
        targetYaw = nx * 0.42 + habitYaw * 0.35;
        targetPitch = ny * 0.3;
        targetRoll = -nx * 0.1 + habitRoll * 0.4;
        targetEyeX = clamp(nx * 0.95 + habitEyeX * 0.3, -1, 1);
        targetEyeY = clamp(-ny * 0.85 + habitEyeY * 0.3, -1, 1);
        targetScale = p.hovering ? 1.08 : 1 + 0.025 * proximity;
        targetGlow = isBeingPetted ? 0.72 : p.hovering ? 0.48 : 0.16 + 0.22 * proximity;
      }

      const purrWiggle = isBeingPetted ? Math.sin(t * 16) * 0.075 * clamp01(p.petEnergy) : 0;
      const purrSquish = isBeingPetted ? 0.05 * clamp01(p.petEnergy) : 0;

      let hopY = 0;
      let hopSx = 1;
      let hopSy = 1;
      let hopYaw = 0;
      let hopHappy = 0;

      const hopElapsed = (now - p.hopStart) / 1000;
      if (hopElapsed >= 0 && hopElapsed < 0.68) {
        const u = hopElapsed / 0.68;
        if (u < 0.54) {
          const h = u / 0.54;
          const arc = 4 * h * (1 - h);
          hopY = -28 * arc;
          hopSx = 1 - 0.1 * arc;
          hopSy = 1 + 0.12 * arc;
          hopYaw = Math.sin(h * Math.PI * 2) * 0.42;
          hopHappy = arc;
          targetGlow = Math.max(targetGlow, 0.78 * arc);
        } else {
          const s = (u - 0.54) / 0.46;
          const damp = Math.exp(-s * 4.8) * Math.sin(s * Math.PI * 2);
          hopSx = 1 + 0.13 * damp;
          hopSy = 1 - 0.12 * damp;
          hopHappy = Math.max(0, 1 - s * 1.8);
        }
      }

      const wakeElapsed = (now - p.wakeHopStart) / 1000;
      if (wakeElapsed >= 0 && wakeElapsed < 0.42) {
        const u = wakeElapsed / 0.42;
        const arc = 4 * u * (1 - u);
        hopY -= 14 * arc;
        hopSx *= 1 - 0.06 * arc;
        hopSy *= 1 + 0.08 * arc;
      }

      const targetHappy = clamp01(
        Math.max(habitHappy, hopHappy, isBeingPetted ? clamp01(p.petEnergy * 1.2) : 0),
      );

      const alpha = 1 - Math.exp(-dt * 7.6);
      curX += (targetX - curX) * alpha;
      curY += (targetY - curY) * alpha;
      curYaw += (targetYaw - curYaw) * alpha;
      curPitch += (targetPitch - curPitch) * alpha;
      curRoll += (targetRoll - curRoll) * alpha;
      curScale += (targetScale - curScale) * alpha;
      curGlow += (targetGlow - curGlow) * alpha;
      curEyeX += (targetEyeX - curEyeX) * (1 - Math.exp(-dt * 12));
      curEyeY += (targetEyeY - curEyeY) * (1 - Math.exp(-dt * 12));
      curHappy += (targetHappy - curHappy) * (1 - Math.exp(-dt * 11));

      const finalX = curX;
      const finalY = floatY + curY + habitY + hopY;
      const finalSx = (1 + breath + purrSquish) * curScale * habitSx * hopSx;
      const finalSy = (1 - breath - purrSquish * 0.85) * curScale * habitSy * hopSy;

      if (stageRef.current) {
        stageRef.current.style.transform = `translate3d(${finalX.toFixed(2)}px, ${finalY.toFixed(2)}px, 0)`;
      }
      if (shadowRef.current) {
        const lift = clamp01((-finalY + 6) / 30);
        shadowRef.current.style.opacity = (0.22 - 0.08 * lift).toFixed(3);
        shadowRef.current.style.transform = `translate3d(${(finalX * 0.85).toFixed(2)}px, 0, 0) translateX(-50%) scale(${(0.94 - 0.14 * lift).toFixed(3)}, 0.6)`;
      }
      if (glowRef.current) {
        glowRef.current.style.opacity = curGlow.toFixed(3);
        glowRef.current.style.transform = `translate3d(${(finalX * 0.7).toFixed(2)}px, ${(finalY * 0.7).toFixed(2)}px, 0) scale(${(1 + curGlow * 0.42).toFixed(3)})`;
      }

      render3D(
        t,
        curPitch,
        curYaw + hopYaw,
        curRoll + purrWiggle,
        finalSx,
        finalSy,
        curEyeX,
        curEyeY,
        blink,
        curHappy,
        curGlow,
      );

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [settled, webglReady, texturesReady]);

  return (
    <div
      ref={containerRef}
      className={`relative flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Minimal subtle ambient aura (reduced for deep black stage) */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full opacity-0"
        style={{
          background:
            "radial-gradient(circle, rgba(244, 114, 182, 0.14) 0%, rgba(168, 85, 247, 0.12) 38%, rgba(56, 189, 248, 0.08) 60%, transparent 74%)",
          filter: "blur(18px)",
          willChange: "transform, opacity",
        }}
      />

      {/* Soft contact shadow */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-3 left-1/2 h-3.5 w-14 rounded-full opacity-0"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255, 255, 255, 0.24) 0%, rgba(125, 211, 252, 0.14) 48%, transparent 76%)",
          filter: "blur(5px)",
          transform: "translateX(-50%)",
          willChange: "transform, opacity",
        }}
      />

      {/* Exact 1:1 3D Inflated Bloom Mascot */}
      <div
        ref={stageRef}
        onMouseEnter={() => {
          pointerRef.current.hovering = true;
        }}
        onMouseLeave={() => {
          pointerRef.current.hovering = false;
        }}
        onClick={() => {
          if (!settled) return;
          pointerRef.current.hopStart = performance.now();
          keynoteAudio.playTap(122, 0.12);
        }}
        title={settled ? "Pet or click Bloom" : undefined}
        className={`relative z-10 flex items-center justify-center select-none ${
          settled ? "cursor-pointer" : ""
        }`}
        style={{
          width: size,
          height: size,
          opacity: skipIntro ? 1 : 0,
          willChange: "transform, opacity",
        }}
      >
        {webglReady ? (
          <canvas
            ref={canvasRef}
            aria-label="Bloom for Mac 1:1 3D interactive mascot"
            role="img"
            className="pointer-events-none shrink-0"
            style={{ width: canvasCssSize, height: canvasCssSize }}
          />
        ) : (
          <img
            src="/brand/bloom-colorful.png"
            alt="Bloom for Mac"
            className="h-full w-full object-contain drop-shadow-[0_12px_28px_rgba(125,211,252,0.18)]"
            draggable={false}
          />
        )}
      </div>
    </div>
  );
}
