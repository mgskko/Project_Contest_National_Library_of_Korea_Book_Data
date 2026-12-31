// 1부: 책 80,056종 → 한국 지도 → 종이 탑
import { THREE, C, clamp, lerp, seg, io, out, back, bounce, rnd, num, pc, wrand, shoot, shapesOf, Text3, std, mesh, floorBox, stage, setBg, place, instanced, project, canvasTex, mergeGeometries, cap, tag } from './lib.js';
import D from '../data.json';
import svg from './south-korea.svg';

const BOOK = ['#ffffff', '#ffc60a', '#ff6b4a', '#4fc3f7', '#ff8fb8', '#7ee0b8', '#c9b6ff', '#f4ead8'];

/* 책 80,056권이 소용돌이치다가 숫자가 된다. 4겹 × 20,014권 */
export function numberScene() {
  const s = stage({ bg: '#0b2a8f', map: 0 }), N = D.total[0], PER = N / 4, r = wrand(7);
  const W = 1500, H = 480, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.font = '700 520px Plex'; x.textAlign = 'center'; x.fillText('80,056', W / 2, 400, 1460);
  const d = x.getImageData(0, 0, W, H).data, hit = (a, b) => d[((b | 0) * W + (a | 0)) * 4 + 3] > 127;
  const scan = p => { const o = []; for (let b = p / 2; b < H; b += p) for (let a = p / 2; a < W; a += p) if (hit(a, b)) o.push([a, b]); return o; };
  let lo = 1.5, hi = 6; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; scan(m).length >= PER ? lo = m : hi = m; }
  const cells = scan(lo), pitch = lo / 20;
  while (cells.length > PER) cells.splice(Math.floor(r() * cells.length), 1);
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.BoxGeometry(1, 1, 1)); g.instanceCount = N;
  const to = new Float32Array(N * 3), sw = new Float32Array(N * 4), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const [a, b] = cells[i % PER], L = Math.floor(i / PER);
    to.set([(a - W / 2) / 20, (H / 2 - b) / 20, (1.5 - L) * .8], i * 3);
    sw.set([r() * 6.283, 5 + 60 * r() ** .7, (r() - .5) * 95, r()], i * 4); // 각도, 반지름, 높이, 씨앗
    const k = C(BOOK[Math.floor(r() ** 1.7 * 8)]); col.set([k.r, k.g, k.b], i * 3);
  }
  for (const [k, a, n] of [['to', to, 3], ['sw', sw, 4], ['col', col, 3]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, n));
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, p: { value: pitch }, bg: { value: C('#0b2a8f') } },
    vertexShader: `attribute vec3 to,col;attribute vec4 sw;uniform float t,p;varying vec3 vN,vC,vL;varying float vD;
      mat3 rot(vec3 a,float g){float c=cos(g),s=sin(g),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.x*a.z-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.x*a.z+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
      void main(){float d=1.5+sw.w*.9+abs(to.x)*.024,k=clamp((t-d)/1.35,0.,1.);k=k<.5?4.*k*k*k:1.-pow(-2.*k+2.,3.)/2.;
      float a=sw.x+t*(8./(sw.y+9.))+k*2.;vec3 S=vec3(cos(a)*sw.y,sw.z+sin(t*.9+sw.x)*3.,sin(a)*sw.y);
      vec3 c=mix(S,to,k);c.z+=sin(k*3.14159)*10.*(sw.w-.3);
      mat3 R=rot(normalize(vec3(sin(sw.x),cos(sw.x*3.),sin(sw.x*7.))),(1.-k)*(sw.x*3.+t*(.4+sw.w*.9)));
      vec3 size=mix(vec3(.62,.86,.2),vec3(p*.9,p*.9,.72),k);
      vec4 q=modelViewMatrix*vec4(c+R*(position*size),1.);vN=R*normal;vL=normal;vC=col;vD=-q.z;gl_Position=projectionMatrix*q;}`,
    fragmentShader: `varying vec3 vN,vC,vL;varying float vD;uniform vec3 bg;
      void main(){vec3 n=normalize(vN);vec3 c=(vL.x>.5||abs(vL.y)>.5)?vec3(.93,.88,.78):vC;float l=.42+.5*max(0.,dot(n,normalize(vec3(-.35,.6,.8))))+.2*max(0.,n.y);
      c=mix(c*l,bg,smoothstep(45.,135.,vD)*.92);gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; s.add(o);
  s.run = t => {
    m.uniforms.t.value = t;
    shoot(s.cam, t, [[0, 0, -14, 16, 6, 8, -10, 78], [1.8, 6, -6, 34, 0, 2, 0, 66, 'l'], [3.7, 0, 1, 66, 0, 0, 0, 44], [5.4, -5, 2, 62, 0, 0, 0, 44, 'l'], [6.5, -44, 12, 34, -4, 1, 0, 44], [7.4, -58, 16, 14, 4, 2, 0, 44, 'l']]);
    return cap(t, .5, 2.6, 'left:360px;width:1200px;top:440px;text-align:center;font-size:104px;background:#0b2a8f;padding:22px 0 34px;border-radius:24px', '2022년, 한국에서 나온 책') + cap(t, 3.7, 5.7, 'left:0;right:0;top:120px;text-align:center', '한 권 한 권 세면 80,056종') + cap(t, 4.2, 5.7, 'left:0;right:0;top:860px;text-align:center', `하루 ${Math.round(D.total[0] / 365)}종씩 나왔습니다`);
  };
  return s;
}

/* ---------- 한국 지도 ---------- */
const KO = { seoul: '서울', gyeonggi: '경기', incheon: '인천', gangwon: '강원', 'north-chungcheong': '충북', 'south-chungcheong': '충남', sejong: '세종', daejeon: '대전', 'north-jeolla': '전북', 'south-jeolla': '전남', gwangju: '광주', 'north-gyeongsang': '경북', daegu: '대구', 'south-gyeongsang': '경남', busan: '부산', ulsan: '울산', jeju: '제주' };
const NUDGE = { 세종: [-16, 6], 대전: [10, 10], 충남: [-8, 0], 충북: [6, -14], 부산: [8, 26], 울산: [12, -16], 광주: [-8, -6], 전남: [14, 26] }, nud = n => NUDGE[n] || [0, 0]; // 이름표가 겹치지 않게 옮기는 양
const PIN = { 서울: [152, 126], 경기: [186, 150], 인천: [118, 132], 강원: [278, 100], 충북: [212, 200], 충남: [118, 240], 세종: [176, 248], 대전: [191, 274], 전북: [170, 334], 전남: [150, 432], 광주: [140, 404], 경북: [312, 236], 대구: [300, 334], 경남: [262, 382], 부산: [349, 402], 울산: [362, 364], 제주: [111, 608] };
const mx = x => (x - 235) / 10, mz = y => (y - 320) / 10;
const LAND = [...new DOMParser().parseFromString(svg, 'image/svg+xml').querySelectorAll('path')].map(p => {
  const g = new THREE.ExtrudeGeometry(shapesOf(p.getAttribute('d')), { depth: 1, bevelEnabled: false, steps: 1 }); // 윗면 y=1, 아랫면 y=0
  g.translate(-235, -320, 0).scale(.1, .1, 1).rotateX(Math.PI / 2).translate(0, 1, 0);
  return { n: KO[p.id], g };
});
function dokdo(s, mat) { // 지도 원본에 빠진 독도를 좌표(131.87E, 37.24N)에 맞춰 넣는다. 잘 보이도록 실제보다 크다
  const g = new THREE.ConeGeometry(.42, 1.1, 6).translate(0, .5, 0); s.add(mesh(g, mat, mx(601), 0, mz(163)), mesh(g, mat, mx(609), -.15, mz(166)));
}
const SEA = [40, 60];
function waves(s, color, op) {
  const w = instanced(new THREE.BoxGeometry(1.5, .04, .13), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op }), 260, false), r = wrand(5), at = Array.from({ length: 260 }, () => [r() * 130 - 60, r() * 130 - 60, r() * 6.28]);
  s.add(w); return t => { at.forEach(([x, z, p], i) => place(w, i, x + Math.sin(t * .8 + p) * .8, .03, z, .5 + .5 * Math.sin(t * 1.3 + p))); w.instanceMatrix.needsUpdate = true; };
}

export function mapScene() {
  const s = stage({ bg: '#27b5b0', fog: [90, 190], sky: '#ffffff', ground: '#4aa5a0', hemi: 1.9, sun: 2.4, sunColor: '#fff2d8', at: [-34, 52, 26], span: 48, map: 3072 });
  s.add(mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), std('#27b5b0', { roughness: 1 })));
  const wave = waves(s, '#c9fff8', .5), land = std('#fff4dc'), PH = .42, BASE = .5;
  const layer = { 서울: ['#e8391f', '#ff6242'], 경기: ['#ffb000', '#ffd04f'] }, regs = LAND.map((r, i) => {
    const v = D.region[r.n][0], n = Math.ceil(v / 1000), im = instanced(r.g, std('#ffffff'), n), pal = (layer[r.n] || [['#2b6fd6', '#5b97ee'], ['#1f59b5', '#4a86dd'], ['#3f86e8', '#74aaf5']][i % 3]).map(C);
    for (let k = 0; k < n; k++) im.setColorAt(k, pal[k % 2]);
    const base = mesh(r.g, land); base.scale.y = BASE; s.add(im, base); return { ...r, v, n, im, base, d: (62 - PIN[r.n][1] / 10) * .022 };
  });
  dokdo(s, land);
  const top = v => BASE + v / 1000 * PH, big = new Text3(5.4, .9, std('#ffffff', { roughness: .5 }), {}); s.add(big);
  const pin = new THREE.Group(), pm = std('#12242d', { roughness: .4 }); pin.add(mesh(new THREE.ConeGeometry(.5, 1.9, 24).rotateX(Math.PI).translate(0, .95, 0), pm), mesh(new THREE.SphereGeometry(.95, 32, 20), pm, 0, 2.5, 0), mesh(new THREE.SphereGeometry(.42, 24, 16), std('#ffffff'), 0, 2.5, .72)); s.add(pin);
  const [sx, sz] = [mx(152), mz(126)], [px, pz] = [mx(127), mz(103)];
  s.run = t => { // t: 장면 안의 시각
    wave(t);
    for (const r of regs) { // 한 층이 1,000종. 아래층부터 떨어져 쌓인다
      const up = back(seg(t, .2 + r.d, .5)); r.base.scale.y = Math.max(.01, BASE * up);
      for (let k = 0; k < r.n; k++) {
        const h = Math.min(1, r.v / 1000 - k) * PH, a = r.n > 20 ? 3.1 + k * .052 : r.n > 5 ? 2.7 + k * .07 : 2 + r.d + k * .1, q = seg(t, a, .45);
        place(r.im, k, 0, q <= 0 ? -5 : lerp(BASE + k * PH + (r.n > 20 ? 13 : 3.5), BASE + k * PH, bounce(q)), 0, 1, h * .96, 1);
      }
      r.im.instanceMatrix.needsUpdate = true;
    }
    const q = back(seg(t, 10.1, .45)); pin.visible = t > 10.1; pin.position.set(px, top(15180) + (1 - bounce(seg(t, 10.1, .5))) * 9, pz); pin.scale.setScalar(1.05); pin.rotation.y = .1;
    const ST = top(55601);
    shoot(s.cam, t, [[0, -20, 5, 42, -9, 1, 14, 46], [1.7, -14, 13, 38, -2, 0, 4, 46, 'l'], [3, -21, 9, 12, -7, 3, -19, 46], [6.3, -20, 27, 6, sx, 21, sz, 46], [7.5, -8, 50, 62, 1.5, 3.5, -1, 44], [9.6, -3, 51, 62, 1.5, 3.5, -1, 44, 'l'], [10.6, -20, 15, -1, px + 1.5, 8.6, pz, 40], [13.5, -18, 14.4, 1, px + 1.5, 8.6, pz, 40, 'l']]);
    const cnt = seg(t, 3.1, 3), l = (n, o, html = n, dy = 0, css) => tag(project(s.cam, mx(PIN[n][0] + (t > 5 ? nud(n)[0] : 0)), top(D.region[n][0]) + dy, mz(PIN[n][1] + (t > 5 ? nud(n)[1] : 0))), html, o, css || (t > 5 ? 'color:#fff;font-size:26px' : ''));
    big.visible = false;
    let h = '';
    const o1 = Math.min(seg(t, .9, .3), seg(3.2, t, .3) ? clamp((3.1 - t) / .3) : 0), o2 = Math.min(seg(t, 7.2, .3), clamp((9.9 - t) / .3));
    for (const n of Object.keys(PIN)) if (n !== '서울' && n !== '경기') h += l(n, Math.max(o1, o2), t > 5 ? `${n}<b>${num(D.region[n][0])}</b>` : n, .1);
    h += tag(project(s.cam, mx(605), 1.6, mz(163)), '독도', Math.max(o1, o2), 'color:#fff');
    h += tag(project(s.cam, sx, ST + 1.6, sz), `서울 ${pc(D.region.서울[0], D.total[0])}`, o2, 'font-size:50px;color:#fff;background:#c92d15;padding:2px 20px 8px;border-radius:10px') + tag(project(s.cam, mx(262), top(15180) + 1.2, mz(120)), `경기 ${pc(D.region.경기[0], D.total[0])}`, o2, 'font-size:42px;color:#12242d;background:#ffc93c;padding:2px 18px 8px;border-radius:10px');
    h += cap(t, .5, 2.7, 'left:110px;top:90px;color:#fff', '어디에서 나왔을까요?') + (t > 3.3 && t < 6.5 ? `<div class="a" style="right:110px;top:300px;text-align:right;opacity:${clamp((6.5 - t) / .2) * seg(t, 3.3, .2)}"><div class="cap">서울</div><div class="huge">${num(D.region.서울[0] * cnt)}</div><div class="sub">한 층에 1,000종</div></div>` : '');
    h += cap(t, 7.5, 9.8, 'left:110px;top:90px;width:640px', `열에 아홉 가까이 서울과 경기에서 나왔습니다`);
    h += t > 10.4 ? `<div class="a" style="left:90px;top:200px;color:#fff"><div class="cap">${cap(t, 10.5, 14, 'position:static', '파주 한 도시에서')}</div><div class="huge" style="transform-origin:0 60%;transform:scale(${Math.max(0, back(seg(t, 10.8, .4)))})">${num(D.paju[0])}</div>${cap(t, 11.2, 14, 'position:static', '열 권 중 한 권꼴입니다')}</div>` : '';
    return h;
  };
  return s;
}

/* 밤의 지도: 지역별로 같은 해 대체자료가 있는 책의 비율 */
export function nightMap() {
  const s = stage({ bg: '#070b1d', fog: [70, 170], sky: '#7f9bff', ground: '#0a1030', hemi: .75, sun: .9, sunColor: '#9fb4ff', at: [-30, 44, 20], span: 48, map: 2048 });
  s.add(mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), std('#0b1230', { roughness: 1 }))); const wave = waves(s, '#3c55b8', .5);
  const base = std('#2c3a72'), reg = LAND.map((r, i) => { const [k, on] = D.region[r.n], v = on / k, hi = v > .06; const b = mesh(r.g, base), m = mesh(r.g, std(hi ? '#ffc60a' : ['#5f79c9', '#7089d6', '#5069b8'][i % 3], { emissive: hi ? '#ffb000' : '#22336f', emissiveIntensity: hi ? .55 : .5 })); b.scale.y = .5; s.add(b, m); return { ...r, v, m }; }); dokdo(s, base);
  const cap2 = ['서울', '경기'].reduce((a, n) => [a[0] + D.region[n][0], a[1] + D.region[n][1]], [0, 0]), rest = [D.total[0] - cap2[0], D.total[1] - cap2[1]];
  s.bloom = .55;
  s.run = t => {
    wave(t);
    for (const r of reg) { const k = back(seg(t, .5 + (1 - r.v / .082) * .5, .7)); r.m.visible = r.v > 0; r.m.scale.y = Math.max(.01, .52 + r.v * 100 * 1.25 * k); }
    shoot(s.cam, t, [[0, 14, 7, 34, -2, 2, 0, 46], [1.7, 2, 40, 47, 4, 2, -3.5, 44], [6, -7, 41, 46, 4, 2, -3.5, 44, 'l']]);
    const o = Math.min(seg(t, 1.3, .3), clamp((5.4 - t) / .3)); let h = '';
    for (const r of reg) { const x = PIN[r.n][0] + nud(r.n)[0], y = PIN[r.n][1] + nud(r.n)[1], hi = r.v > .06; h += tag(project(s.cam, mx(x), .6 + r.v * 125 + .4, mz(y)), hi ? `${r.n} ${(r.v * 100).toFixed(1)}%` : `${r.n}<b>${(r.v * 100).toFixed(1)}%</b>`, o, hi ? `font-size:40px;color:#fff;text-shadow:0 2px 10px #000${r.n === '서울' ? ';margin:0 0 0 -150px' : ';margin:26px 0 0 190px'}` : 'color:#fff;text-shadow:0 1px 6px #000'); }
    const box = (y, a, title, v, c) => t < a ? '' : `<div class="a" style="right:100px;top:${y}px;text-align:right;opacity:${o}"><div class="sub">${title}</div><div class="huge" style="font-size:150px;color:${c}">${pc(v[1], v[0])}</div></div>`;
    return h + cap(t, .3, 5.4, 'left:110px;top:56px;width:620px;font-size:60px', '나온 곳에 따라서도 다릅니다') + box(300, 1.5, '서울·경기에서 나온 책', cap2, '#ffc60a') + box(590, 2.3, '다른 지역에서 나온 책', rest, '#b9c6ff');
  };
  return s;
}

/* 쪽수를 종이로 쌓으면: 1단위 = 10m */
export function paperScene() {
  const s = stage({ bg: '#8fd3ff', fog: [120, 330], sky: '#ffffff', ground: '#9fc6d8', hemi: 1.8, sun: 2.4, sunColor: '#fff1d0', at: [-40, 70, 50], span: 62, map: 2048, far: 260 });
  const H = D.stack_m / 10, sheets = canvasTex(64, 512, (x, w, h) => { for (let y = 0; y < h; y += 4) { x.fillStyle = ['#ffffff', '#f2ecdf', '#e6dfd0', '#faf6ec'][Math.floor(rnd(y) * 4)]; x.fillRect(0, y, w, 4); x.fillStyle = '#b9b09c'; x.fillRect(0, y, w, 1); } });
  sheets.wrapS = sheets.wrapT = THREE.RepeatWrapping;
  const g = floorBox(1, 1, 1), side = std('#ffffff', { map: sheets }), topM = std('#ffffff'), stackM = new THREE.Mesh(g, [side, side, topM, topM, side, side]); stackM.castShadow = stackM.receiveShadow = true; s.add(stackM);
  s.add(mesh(new THREE.CircleGeometry(600, 64).rotateX(-Math.PI / 2), std('#6cc08b', { roughness: 1 })));
  const glass = std('#4a7fb5', { roughness: .35 }), rib = std('#dfeefa');
  { // 롯데월드타워 555m: 위로 갈수록 좁아지고 꼭대기가 둘로 갈라진 모양을 단순하게
    const p = [[4.6, 0], [4.5, 12], [4.1, 26], [3.4, 40], [2.3, 50], [1.5, 55.5]], geo = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 28), t = new THREE.Group(); t.add(mesh(geo, glass));
    for (let i = 0; i < 27; i++) { const y = 2 + i * 1.9; let k = 0; while (p[k + 1][1] < y) k++; const r = lerp(p[k][0], p[k + 1][0], (y - p[k][1]) / (p[k + 1][1] - p[k][1])); t.add(mesh(new THREE.CylinderGeometry(r + .06, r + .06, .16, 28), rib, 0, y, 0, false)); }
    t.add(mesh(new THREE.BoxGeometry(.9, 13, 9).translate(0, 50, 0), std('#8fd3ff', { roughness: 1 }), 0, 0, 0, false)); t.children.at(-1).visible = false; t.position.set(20, 0, 0); s.add(t);
  }
  const b63 = mesh(new THREE.CylinderGeometry(2.4, 3.3, 24.9, 4).rotateY(Math.PI / 4).translate(0, 12.45, 0), std('#d9a441', { roughness: .4 }), 34, 0, 5); s.add(b63);
  const r = wrand(11), low = instanced(floorBox(1, 1, 1), std('#ffffff'), 190); for (let i = 0; i < 190; i++) { let a, z; do { a = r() * 150 - 70; z = r() * 110 - 80; } while (Math.abs(a) < 11 && Math.abs(z) < 13 || Math.hypot(a - 20, z) < 8 || Math.hypot(a - 34, z - 5) < 6 || (z > 8 && a > -30 && a < 44)); place(low, i, a, 0, z, 2 + r() * 3, 1 + r() * 7, 2 + r() * 3); low.setColorAt(i, C(['#ffffff', '#f7d9c4', '#cfe3ee', '#f3e9d2'][Math.floor(r() * 4)])); } s.add(low);
  const puff = instanced(new THREE.IcosahedronGeometry(1, 3), std('#ffffff', { roughness: 1, emissive: '#dff2ff', emissiveIntensity: .35 }), 90, false), pa = Array.from({ length: 90 }, (_, i) => { const k = Math.floor(i / 6), q = i % 6; return [(rnd(k) - .5) * 130, 46 + rnd(k + 50) * 30, -26 - rnd(k + 90) * 40, q]; }); s.add(puff);
  const fly = instanced(new THREE.BoxGeometry(5, .06, 7), std('#ffffff', { side: 2 }), 70), num3 = new Text3(11, 2, std('#ffc60a', { roughness: .5 })); s.add(fly, num3);
  const c0 = C('#8fd3ff'), c1 = C('#2c57c9'), bg = C('#fff');
  s.run = t => {
    const k = io(seg(t, .4, 4.1)), h = Math.max(.4, H * k), hot = seg(t, 5.2, .1);
    stackM.scale.set(11, h, 15); sheets.repeat.set(1, h / 9); // 종이 무늬의 크기를 유지한다
    for (let i = 0; i < 70; i++) { const u = (t * 1.1 + rnd(i)) % 1, a = rnd(i + 9) * 6.28, d = (1 - u) ** 1.4; t < 4.4 ? place(fly, i, Math.cos(a) * 15 * d, h + 20 * d * (.3 + rnd(i + 3)), Math.sin(a) * 15 * d - 2, .8, 1, .8, d * 5 * rnd(i + 4), a * d, d * 4) : place(fly, i, 0, -9, 0); } fly.instanceMatrix.needsUpdate = true;
    pa.forEach(([x, y, z, q], i) => place(puff, i, x + (q - 2.5) * 3.6 + t * 1.2, y + Math.sin(q * 2) * 1.2, z + (q % 2) * 2, 3.4 + Math.sin(q * 1.3) * 1.5, 2.2 + Math.sin(q + 1), 3)); puff.instanceMatrix.needsUpdate = true;
    setBg(s, bg.copy(c0).lerp(c1, k * .55)); const sun = s.sun; sun.target.position.set(6, h * .5, 0); sun.position.set(-34, h * .5 + 70, 50);
    num3.set(`${num(D.stack_m * k)}m`); num3.position.set(0, h + 1.4, 0); num3.visible = t > 4.4; num3.scale.setScalar(Math.max(.001, back(seg(t, 4.4, .4))));
    shoot(s.cam, t, [[0, -26, 5, 46, 2, 5, 0, 48], [.6, -25, 6, 47, 2, 7, 0, 48, 'l'], [4.6, -20, 110, 66, 3, 90, 0, 48], [5.4, -10, 62, 174, 6, 53, 0, 42], [9, 2, 58, 170, 6, 53, 0, 42, 'l']]);
    const o = Math.min(seg(t, 5.3, .3), clamp((8 - t) / .2));
    return (t > .3 && t < 4.9 ? `<div class="a" style="left:80px;top:80px;width:800px;background:#1f4fb4;border-radius:24px;padding:28px 44px 34px;opacity:${clamp((4.9 - t) / .2) * seg(t, .3, .2)}">${cap(t, .35, 9, 'position:static;font-size:54px', '쪽수를 모두 더해 종이로 쌓으면')}<div class="huge" style="font-size:106px">${num(D.pages * k)}쪽</div><div class="cap">높이 ${num(D.stack_m * k)}m</div></div>` : '')
      + tag(project(s.cam, 27, 60, 0), '롯데월드타워 555m', o, 'font-size:38px;color:#fff;background:#1f4fb4;padding:2px 18px 8px;border-radius:10px') + tag(project(s.cam, 44, 28.5, 5), '63빌딩 249m', o, 'font-size:32px;color:#fff;background:#1f4fb4;padding:2px 16px 7px;border-radius:10px')
      + cap(t, 5.6, 8.2, 'left:110px;top:120px;width:560px;color:#fff', `롯데월드타워의 ${(D.stack_m / 555).toFixed(1)}배 높이`) + (o ? `<div class="a note" style="opacity:${o}">쪽수가 적힌 ${num(D.pages_n)}종을 한 부씩, 종이 한 장을 0.1mm로 쳤을 때</div>` : '');
  };
  return s;
}
