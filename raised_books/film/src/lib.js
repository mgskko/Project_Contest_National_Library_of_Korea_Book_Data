// 공통 도구: 이징, 카메라 키프레임, 3D 글자, 인스턴스 도형
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import opentype from 'opentype.js';
import bold from '@ibm/plex-sans-kr/fonts/complete/woff/hinted/IBMPlexSansKR-Bold.woff';

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, d) => clamp((t - a) / d); // a초에 시작해 d초 동안 0→1
export const io = k => (k = clamp(k), k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
export const out = k => 1 - (1 - clamp(k)) ** 4;
export const back = k => (k = clamp(k), 1 + 2.6 * (k - 1) ** 3 + 1.6 * (k - 1) ** 2); // 살짝 넘쳤다 돌아온다
export const bounce = k => { k = clamp(k); const n = 7.5625, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + .75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + .9375 : n * (k -= 2.625 / d) * k + .984375; };
export const rnd = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
export const num = n => Math.round(n).toLocaleString('ko-KR');
export const pc = (a, b) => (a / b * 100).toFixed(1) + '%';
export const C = s => new THREE.Color(s);

export function wrand(seed) { let s = seed; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

// 카메라: [시각, 위치xyz, 시선xyz, 화각, 이징]. 빠른 이동 뒤에는 아주 느린 이동을 붙인다
export function shoot(cam, t, keys) {
  let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], raw = clamp((t - a[0]) / (b[0] - a[0])), e = b[8] === 'l' ? raw : b[8] === 'o' ? out(raw) : b[8] === 'i' ? raw * raw * raw : io(raw);
  const v = n => lerp(a[n], b[n], e);
  cam.position.set(v(1), v(2), v(3)); cam.fov = v(7); cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(v(4), v(5), v(6)); cam.updateMatrixWorld();
}

const font = opentype.parse(bold.buffer.slice(bold.byteOffset, bold.byteOffset + bold.byteLength));
const loader = new SVGLoader(), glyphs = new Map();
export const shapesOf = d => loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths.flatMap(p => SVGLoader.createShapes(p));
// 글꼴 윤곽을 그대로 밀어낸 입체 글자 하나. 크기 1, 두께 1
function glyph(ch, bevel) {
  const key = ch + bevel; if (glyphs.has(key)) return glyphs.get(key);
  const d = font.getPath(ch, 0, 0, 100).toPathData(2);
  let g = null;
  if (d) {
    g = new THREE.ExtrudeGeometry(shapesOf(d), { depth: 100, curveSegments: 5, steps: 1, bevelEnabled: bevel > 0, bevelThickness: bevel * 1.6, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2 });
    g.scale(.01, -.01, .01); // SVG는 y가 아래로 향하므로 뒤집고, 뒤집힌 면의 방향을 바로잡는다
    const ix = g.index, p = g.attributes.position;
    if (ix) for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, a); }
    else for (let i = 0; i < p.count; i += 3) for (const at of Object.values(g.attributes)) for (let k = 0; k < at.itemSize; k++) { const a = at.getComponent(i, k); at.setComponent(i, k, at.getComponent(i + 2, k)); at.setComponent(i + 2, k, a); }
    g.computeVertexNormals();
  }
  glyphs.set(key, g); return g;
}
const adv = (ch, tab) => font.getAdvanceWidth(tab && /\d/.test(ch) ? '0' : ch, 1);
export const textWidth = (s, size) => [...s].reduce((w, c) => w + adv(c, true), 0) * size;
// 숫자가 바뀌는 입체 글자. align: 0 왼쪽, .5 가운데, 1 오른쪽
export class Text3 extends THREE.Group {
  constructor(size, depth, mat, { align = .5, bevel = 1.2, shadow = true } = {}) { super(); Object.assign(this, { size, depth, mat, align, bevel, shadow, str: null }); }
  set(s) {
    if (s === this.str) return this; this.str = s; this.clear();
    let x = -textWidth(s, this.size) * this.align;
    for (const ch of s) {
      const g = glyph(ch, this.bevel), w = adv(ch, true) * this.size;
      if (g) { const m = new THREE.Mesh(g, this.mat); m.position.x = x + (w - adv(ch) * this.size) / 2; m.scale.set(this.size, this.size, this.depth); m.castShadow = this.shadow; m.receiveShadow = this.shadow; this.add(m); }
      x += w;
    }
    return this;
  }
}

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .78, metalness: 0, ...o });
export function mesh(geo, mat, x = 0, y = 0, z = 0, cast = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; }
// 바닥에서 위로 자라는 상자
export const floorBox = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);

export function stage({ bg, fog, sky = '#ffffff', ground = '#8899aa', hemi = 1.5, sun = 2.6, sunColor = '#ffffff', at = [20, 40, 20], span = 40, map = 2048, far = 160 }) {
  const s = new THREE.Scene(); s.background = C(bg);
  if (fog) s.fog = new THREE.Fog(bg, fog[0], fog[1]);
  s.hemi = new THREE.HemisphereLight(sky, ground, hemi); s.sun = new THREE.DirectionalLight(sunColor, sun);
  s.sun.position.set(...at); s.sun.castShadow = map > 0; s.add(s.hemi, s.sun, s.sun.target);
  if (map) { s.sun.shadow.mapSize.set(map, map); Object.assign(s.sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far }); s.sun.shadow.normalBias = .06; s.sun.shadow.bias = -.0004; s.sun.shadow.radius = 3; }
  s.cam = new THREE.PerspectiveCamera(40, 16 / 9, .1, 900);
  return s;
}
export function setBg(s, c) { s.background.copy(c); if (s.fog) s.fog.color.copy(c); }

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
export function place(inst, i, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { inst.setMatrixAt(i, M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz))); }
export function instanced(geo, mat, n, cast = true) { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; return m; }
export function project(cam, x, y, z) { const v = P.set(x, y, z).project(cam); return [(v.x + 1) * 960, (1 - v.y) * 540, v.z]; }

export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; }
export { THREE, mergeGeometries };

/* ---------- 화면 글자(HTML) ---------- */
export const words = (s, t, a, gap = .07) => s.split(' ').map((w, i) => `<span class="w"><i style="transform:translateY(${(1 - out((t - a - i * gap) / .45)) * 115}%)">${w}</i></span>`).join('');
// 글자가 a초에 들어와 b초에 나간다
export const cap = (t, a, b, css, text, cls = '') => t < a || t > b ? '' : `<div class="a cap ${cls}" style="${css};opacity:${clamp((b - t) / .22)}">${words(text, t, a)}</div>`;
export const tag = (p, html, o = 1, css = '') => o <= 0 || p[2] > 1 ? '' : `<div class="lab" style="left:${p[0].toFixed(1)}px;top:${p[1].toFixed(1)}px;opacity:${o};${css}">${html}</div>`;
