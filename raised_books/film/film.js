'use strict';
{
const B = window.BOOKS, M = window.META, X = window.FILM, H = window.hall, N = B.length, W = 1920, HH = 1080;
const num = n => Math.round(n).toLocaleString('ko-KR'), pc = (a, b) => (a / b * 100).toFixed(1) + '%';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const io = t => (t = clamp(t), t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), out = t => 1 - (1 - clamp(t)) ** 4;
const back = t => (t = clamp(t), 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2);
const rnd = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
const fid = s => M.fields.findIndex(f => f[0].startsWith(s));
// 장면 시작 시각(초). 배경음악 120BPM의 박자에 맞춘다
const T = { A: 0, B: 5, C: 11, D: 17, E: 23, F: 28, G: 36, H: 42, Z: 48, I: 51, J: 57, K: 64, L: 70, M: 76, END: 87 };
window.FILM_END = T.END;

/* ---------- 책 80,056종 = 점 80,056개 ---------- */
const pt = document.createElement('div'); pt.id = 'pt'; pt.className = 'fx'; document.body.append(pt);
const ov = document.createElement('div'); ov.id = 'ov'; ov.className = 'fx'; document.body.append(ov);
const stage = document.getElementById('stage');
const R3 = new THREE.WebGLRenderer({ antialias: true }); R3.setSize(W, HH); pt.append(R3.domElement);
const scene = new THREE.Scene(), world = new THREE.Group(); scene.add(world);
const DIST = 540 / Math.tan(20 * Math.PI / 180), cam = new THREE.PerspectiveCamera(40, W / HH, 10, 6000); // z=0에서 1단위 = 1px
const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), geo = new THREE.BufferGeometry();
for (const [k, a, n] of [['position', pos, 3], ['tint', col, 3], ['sz', siz, 1]]) geo.setAttribute(k, new THREE.BufferAttribute(a, n));
const pts = new THREE.Points(geo, new THREE.ShaderMaterial({
  vertexShader: `attribute vec3 tint; attribute float sz; varying vec3 c; void main(){ c=tint; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=sz*${DIST.toFixed(1)}/max(1.,-m.z); if(sz<=.01) gl_Position=vec4(9.,9.,9.,1.); }`,
  fragmentShader: 'varying vec3 c; void main(){ gl_FragColor=vec4(c,1.); }'
})); pts.frustumCulled = false; world.add(pts);
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const form = f => { const o = { p: new Float32Array(N * 3), c: new Float32Array(N * 3), s: new Float32Array(N) }; for (let i = 0; i < N; i++) { const v = f(i); o.p.set(v[0], i * 3); o.c.set(v[1], i * 3); o.s[i] = v[2]; } return o; };
const on = i => B[i][6] > 0;
const shuf = Array.from({ length: N }, (_, i) => i).sort((a, b) => rnd(a + .3) - rnd(b + .3)), rank = new Int32Array(N); shuf.forEach((v, k) => { rank[v] = k; });
const ups = shuf.filter(on), upRank = new Int32Array(N).fill(-1); ups.forEach((v, k) => { upRank[v] = k; });
// 글자를 점으로 채울 자리
function glyph(text, px, cy = 0, count = N) {
  const c = document.createElement('canvas'); c.width = W; c.height = HH; const g = c.getContext('2d', { willReadFrequently: true });
  g.font = `700 ${px}px "IBM Plex Sans KR"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, HH / 2);
  const d = g.getImageData(0, 0, W, HH).data; let area = 0; for (let i = 3; i < d.length; i += 4) area += d[i] > 128;
  const pitch = Math.sqrt(area / count), a = [];
  for (let y = 0; y < HH; y += pitch) for (let x = 0; x < W; x += pitch) if (d[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 128) a.push([x - W / 2, HH / 2 - y + cy, 0]);
  const order = a.map((_, i) => i).sort((p, q) => rnd(p + .7) - rnd(q + .7));
  return { at: k => a[order[k % a.length]], pitch };
}
const Fo = {};
const cloud = (col1, k = 1) => form(i => { const a = rnd(i) * 6.283, r = 300 + rnd(i + .1) * 1500 * k; return [[Math.cos(a) * r, Math.sin(a) * r * .7, (rnd(i + .2) - .5) * 1600], rgb(col1), 3 + rnd(i + .4) * 4]; });
Fo.cloud = cloud('#8fb6ff');
{ const g = glyph('80,056', 520, 60), a = rgb('#ffffff'), b = rgb('#7fb0ff'); Fo.num = form(i => [g.at(rank[i]), rnd(i) < .85 ? a : b, g.pitch * .97]); }
// 지역: 시도를 칸으로 놓고 종수만큼 점을 쌓는다
const TILE = { 서울: [1, 0], 강원: [2, 0], 인천: [0, 1], 경기: [1, 1], 충북: [2, 1], 경북: [3, 1], 충남: [0, 2], 세종: [1, 2], 대전: [2, 2], 대구: [3, 2], 울산: [4, 2], 전북: [1, 3], 경남: [2, 3], 부산: [3, 3], 광주: [0, 4], 전남: [1, 4], 제주: [0, 5] };
const tileAt = n => [(TILE[n][0] - 1.6) * 190, (2 - TILE[n][1]) * 170], LAY = 1.75;
{
  const who = []; for (const [n, k] of Object.entries(X.region)) for (let j = 0; j < k; j++) who.push([n, j]);
  const c0 = [rgb('#ffffff'), rgb('#ffe3da')], c1 = [rgb('#3a0d20'), rgb('#571531')];
  Fo.map = form(i => { const w = who[rank[i]]; if (!w) return [[0, 0, 0], c0[0], 0]; const [n, j] = w, [x, y] = tileAt(n), k = j % 196;
    return [[x + (k % 14 - 6.5) * 9, y + (Math.floor(k / 14) - 6.5) * 9, Math.floor(j / 196) * LAY], (n === '서울' ? c1 : c0)[(k % 14 + Math.floor(j / 196)) % 2], 6.4]; });
}
// 분야: 넓이가 종수에 비례하는 칸
const G = M.fields.slice(0, 15).map((f, i) => ({ n: f[0], k: f[1], i })); G.push({ n: '그 밖의 분야', k: N - G.reduce((s, g) => s + g.k, 0), i: 15 });
const nm = g => g.n.startsWith('일본문학') ? '일본·아시아문학' : g.n;
const PAL = ['#1746d1', '#ff5a36', '#0e8f6e', '#f2a900', '#8a3ffc', '#d6336c', '#0b7fab', '#5b6b00', '#b4451f', '#334e9e', '#00897b', '#c2185b', '#6d4c41', '#3949ab', '#ef6c00', '#90a0a8'];
{
  const rect = (items, x, y, w, h) => { // 절반씩 나누는 트리맵
    if (items.length === 1) { Object.assign(items[0], { x, y, w, h }); return; }
    const s = items.reduce((a, g) => a + g.k, 0); let c = 0, j = 0; while (j < items.length - 1 && c + items[j].k / 2 < s / 2) c += items[j++].k; j = Math.max(1, j); c = items.slice(0, j).reduce((a, g) => a + g.k, 0);
    if (w > h) { rect(items.slice(0, j), x, y, w * c / s, h); rect(items.slice(j), x + w * c / s, y, w * (1 - c / s), h); }
    else { rect(items.slice(0, j), x, y, w, h * c / s); rect(items.slice(j), x, y + h * c / s, w, h * (1 - c / s)); }
  };
  rect([...G].sort((a, b) => b.k - a.k), 120, 220, 1680, 780);
  const cnt = G.map(() => 0);
  Fo.tree = form(i => { const g = G[Math.min(15, B[i][3])], w = g.w - 8, h = g.h - 8, p = Math.sqrt(w * h / g.k), cols = Math.max(1, Math.round(w / p)), j = cnt[g.i]++, px = w / cols, py = h / Math.ceil(g.k / cols);
    return [[g.x + 4 + (j % cols + .5) * px - W / 2, HH / 2 - g.y - 4 - (Math.floor(j / cols) + .5) * py, 0], rgb(PAL[g.i]), Math.min(px, py) * .95]; });
}
{ const cols = 378, p = W / cols, w = rgb('#e9eef2'), y = rgb('#ffc60a'); Fo.grid = form(i => [[(rank[i] % cols + .5) * p - W / 2, HH / 2 - (Math.floor(rank[i] / cols) + .5) * p, 0], on(i) ? y : w, on(i) ? 3.4 : 3]); }
{ const g = glyph('6.6%', 560, 40, ups.length), y = rgb('#ffc60a'); Fo.pct = form(i => on(i) ? [g.at(upRank[i]), y, g.pitch * .98] : [[0, -2000, 0], y, 0]); }
// 2022년에 만든 대체자료 20,852건을 원본이 나온 해에 떨어뜨린다
const YR = M.alt_orig_year, sumY = (a, b) => Object.entries(YR).reduce((s, [y, n]) => s + (y >= a && y <= b ? n : 0), 0);
const BIN = [['2002년 이전', 0, 2002], ['2003~12', 2003, 2012], ['2013~17', 2013, 2017], ['2018', 2018, 2018], ['2019', 2019, 2019], ['2020', 2020, 2020], ['2021', 2021, 2021], ['2022', 2022, 2022]].map(([l, a, b], i) => ({ l, k: sumY(a, b), x: 120 + i * 212 }));
{
  const who = []; BIN.forEach((b, j) => { for (let k = 0; k < b.k; k++) who.push([j, k]); }); const y = rgb('#ffc60a'), w = [rgb('#c9b6ff'), rgb('#b59cff')];
  const f = drop => form(i => { const v = who[rank[i]]; if (!v) return [[0, 1500, 0], y, 0]; const [j, k] = v;
    return [[BIN[j].x + (k % 40 + .5) * 4.9 - W / 2, drop ? 700 + rnd(i) * 1500 : 130 - HH / 2 + 60 + Math.floor(k / 40) * 4.9, 0], j === 7 ? y : w[k % 2], 4.7]; });
  Fo.sky = f(true); Fo.year = f(false);
}
{ const g = glyph('볼록한 책', 400, 150), w = [rgb('#ffffff'), rgb('#e3ebff')], y = rgb('#ffc60a'); Fo.title = form(i => [g.at(rank[i]), on(i) ? y : w[i % 2], g.pitch * (on(i) ? 1.9 : .97)]); }

// [시작, 걸리는 시간, 앞 모양, 뒤 모양, 소용돌이]
const SEG = [[0, 2.6, 'cloud', 'num', 500], [T.B - .3, 1.9, 'num', 'map', 260], [T.C - .3, 1.8, 'map', 'tree', 320], [T.F - 3, .1, 'grid', 'grid', 0], [T.F + 3.2, 1.6, 'fall', 'pct', 200], [T.J - .2, 3.2, 'sky', 'year', 0], [T.M - .2, 2.6, 'cloud', 'title', 600]];
const FALL = T.F + .8;
function particles(t, bg, tilt, spin, lift, zoom, side) {
  let s = SEG[0]; for (const q of SEG) if (t >= q[0]) s = q;
  const [t0, dur, an, bn, sw] = s, a = Fo[an === 'fall' ? 'grid' : an], b = Fo[bn], fall = t >= T.F - 3 && t < T.F + 7.5;
  for (let i = 0; i < N; i++) {
    const r = rnd(i + .9), raw = bn === 'year' ? clamp((t - t0 - r * dur * .72) / (dur * .28)) : clamp((t - t0 - r * dur * .35) / (dur * .65)), k = bn === 'year' ? raw * raw : io(raw), z = 4 * k * (1 - k), j = i * 3;
    let ax = a.p[j], ay = a.p[j + 1], az = a.p[j + 2], s0 = a.s[i];
    if (fall && !on(i)) { const u = Math.max(0, t - FALL - r * .9); ay -= 900 * u * u; ax += (rnd(i + .6) - .5) * 160 * u; if (ay < -620) s0 = 0; }
    else if (an === 'fall') s0 *= 1.9;
    const ang = r * 6.283 + t;
    pos[j] = lerp(ax, b.p[j], k) + Math.cos(ang) * sw * z * r; pos[j + 1] = lerp(ay, b.p[j + 1], k) + Math.sin(ang) * sw * z * r; pos[j + 2] = lerp(az, b.p[j + 2], k) + Math.sin(ang * 1.7) * sw * z;
    for (let q = 0; q < 3; q++) col[j + q] = lerp(a.c[j + q], b.c[j + q], k);
    siz[i] = fall && !on(i) ? s0 : lerp(s0, b.s[i], k) * (an === 'grid' && on(i) ? lerp(1, 1.9, out((t - FALL) / .5)) : 1);
  }
  for (const k of ['position', 'tint', 'sz']) geo.attributes[k].needsUpdate = true;
  world.rotation.set(tilt, 0, spin); world.position.set(side, lift, 0); world.scale.setScalar(zoom);
  cam.position.set(0, 0, DIST); cam.updateMatrixWorld(); world.updateMatrixWorld(); scene.background = new THREE.Color(bg); R3.render(scene, cam);
}
const project = (x, y, z) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(world.matrixWorld).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * HH]; };
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();

/* ---------- 글자와 도형 ---------- */
const words = (s, t, a, gap = .09) => s.split(' ').map((w, i) => `<span class="w"><i style="transform:translateY(${(1 - out((t - a - i * gap) / .5)) * 115}%)">${w}</i></span>`).join('');
const A = (css, html, cls = '') => `<div class="a ${cls}" style="${css}">${html}</div>`;
const fade = (t, a, b) => Math.min(clamp((t - a) / .3), clamp((b - t) / .3));
// 장면이 화면을 덮으며 들어오고 나간다
function wipe(t, a, b, kin, kout) {
  const i = io((t - a + .25) / .5), o = io((t - b + .25) / .5), c = {
    circle: k => `circle(${k * 1130}px at 50% 50%)`, up: k => `inset(${(1 - k) * 100}% 0 0 0)`, left: k => `inset(0 0 0 ${(1 - k) * 100}%)`, right: k => `inset(0 ${(1 - k) * 100}% 0 0)`,
    slant: k => `polygon(0 0,${k * 140}% 0,${k * 140 - 40}% 100%,0 100%)` };
  return `clip-path:${o > 0 && kout ? c[kout](1 - o) : c[kin](i)}`;
}
const inside = (t, a, b) => t > a - .25 && t < b + .25;
const braille = (x, y, s, on6, k, c) => [0, 1, 2, 3, 4, 5].map(i => { const v = on6[i] ? back(k * 1.6 - i * .1) : .32; return `<circle cx="${x + (i > 2) * s}" cy="${y + i % 3 * s}" r="${Math.max(0, s * .34 * v)}" fill="${on6[i] ? c : '#3d4650'}"/>`; }).join('');
const DOT = { '#': [0, 0, 1, 1, 1, 1], 0: [0, 1, 0, 1, 1, 0], 5: [1, 0, 0, 0, 1, 0], 6: [1, 1, 0, 1, 0, 0], 8: [1, 1, 0, 0, 1, 0] }; // 점자 숫자(1~6점 순서)

const RATE = ['심리학', '영미문학', '한국문학', '사회학', '경제학', '의학', '교육학', '행정학', '기계공학'].map(s => M.fields[fid(s)]);
const QUIZ = [['하얼빈', '김훈', 1, '#ffc60a', '#c8372d', '#fff'], ['흔한남매 11', '백난도', 0, '#c9d3d8', '#ffe45c', '#1b2730'], ['불편한 편의점 2', '김호연', 1, '#ffc60a', '#2456c7', '#fff'], ['정보처리기사 필기', '강윤석', 0, '#c9d3d8', '#2f8f6b', '#fff'], ['슬램덩크 20', '이노우에 다케히코', 0, '#c9d3d8', '#e2562b', '#fff']];
// 제작 기관을 원으로 채운다
const BUB = []; { const mk = X.maker.map(([n, v]) => ({ n, v, r: Math.sqrt(v) * 3.35 + 5 }));
  mk.forEach((m, i) => { if (!i) { BUB.push({ ...m, x: 700, y: 610 }); return; } for (let q = 0; q < 6000; q++) { const a = q * .21, d = 6 + q * .19, x = 760 + Math.cos(a) * d * 1.7, y = 610 + Math.sin(a) * d; if (x - m.r < 90 || x + m.r > 1830 || y - m.r < 215 || y + m.r > 1040) continue; if (BUB.every(b => Math.hypot(b.x - x, b.y - y) > b.r + m.r + 7)) { BUB.push({ ...m, x, y }); return; } } }); }

function film(t) {
  let h = ''; const { fields, total, audience } = M;
  /* 점 장면 */
  const usePt = t < T.D + .3 || (t > T.E - .3 && t < T.G + .3) || (t > T.J - .3 && t < T.K + .3) || t > T.M - .3;
  let bg = '#0b2a6b', tilt = 0, spin = 0, lift = 0, zoom = 1, side = 0;
  if (t < T.D + .3) {
    const mB = io((t - T.B + .1) / 1.2) * (1 - io((t - T.C + .2) / 1.1));
    bg = t < T.C - .3 ? mix('#0b2a6b', '#ff6b4a', (t - T.B + .1) / .5) : mix('#ff6b4a', '#ffffff', (t - T.C + .2) / .5);
    tilt = -.98 * mB; spin = (-.36 + (t - T.B) * .07) * mB; lift = -150 * mB; side = 130 * mB; zoom = 1 - .2 * mB;
  } else if (t < T.G + .3) bg = '#0a0d10'; else if (t < T.K + .3) bg = '#3b1d78';
  pt.style.visibility = usePt ? 'visible' : 'hidden';
  if (usePt) particles(t, bg, tilt, spin, lift, zoom, side);

  if (t < T.B) {
    h += `<div class="s" style="opacity:${clamp((T.B - .1 - t) / .3)}">${A('left:0;right:0;top:110px;text-align:center', words('2022년 한 해에 나온 책', t, 1.2), 'cap')}
      ${A('left:0;right:0;top:850px;text-align:center', words(`하루에 ${num(total[0] / 365)}종씩 나온 셈입니다`, t, 2.8), 'cap')}</div>`;
  } else if (t < T.C) {
    const o = fade(t, T.B + 1.2, T.C - .15), k = out((t - T.B - 1.4) / 1.6), cap = X.region['서울'] + X.region['경기'];
    for (const [n, v] of Object.entries(X.region)) { const [x, y] = tileAt(n), big = v > 9000, p = project(x, y, Math.floor(v / 196) * LAY + (big ? 30 : 4)); 
      h += `<div class="lab" style="left:${p[0] - (n === '경기' ? 190 : 0)}px;top:${p[1] - (n === '경기' ? -40 : big ? 26 : 0)}px;opacity:${o};${big ? 'font-size:48px' : 'color:#3a0d20'}">${n}${big ? ' ' + pc(v, total[0]) : ''}</div>`; }
    h += `<div class="s" style="opacity:${o}">${A('left:120px;top:110px;width:560px', words('열에 아홉 가까이 서울과 경기에서 나왔습니다', t, T.B + 1.3), 'cap')}
      ${A('right:120px;top:90px;text-align:right;font-size:170px;line-height:1', pc(cap * k, total[0]))}${A('right:124px;top:275px;text-align:right', `${num(cap * k)}종`, 'sub')}</div>`;
  } else if (t < T.D + .3) {
    const o = clamp((t - T.C - 1.2) / .4);
    h += `<div class="s">${A('left:120px;top:90px;color:#12242d', words('가장 많이 나온 건 한국문학, 다음은 경제학', t, T.C + .6), 'cap')}${G.map((g, i) => {
      const fs = Math.min(64, g.w / (nm(g).split(',')[0].length * .98 + 1), g.h * .3); return A(`left:${g.x + 14}px;top:${g.y + 10}px;font-size:${fs}px;opacity:${clamp(o * 3 - i * .1)};line-height:1.15;text-shadow:0 0 12px ${PAL[g.i]},0 0 12px ${PAL[g.i]},0 0 6px ${PAL[g.i]}`, `${nm(g).split(',')[0]}${g.h > 110 ? `<br><span style="font-size:.72em">${num(g.k)}</span>` : ''}`); }).join('')}</div>`;
  }
  if (inside(t, T.D, T.E)) { // 쪽수: 책장을 넘긴다
    const u = t - T.D, k = io((u - .3) / 2.6), flips = 22;
    const line = [90, 100, 84, 96, 100, 72, 94, 88].map(w => `<u style="width:${w}%"></u>`).join('');
    h += `<div class="s" style="background:#0c7a55;${wipe(t, T.D, T.E, 'left', 'circle')}">
      ${A('left:120px;top:110px', words('쪽수를 모두 더하면', t, T.D + .3), 'cap')}${A('left:112px;top:195px;font-size:210px;line-height:1.15;font-variant-numeric:tabular-nums', num(X.pages * k) + '쪽')}
      <div class="a" style="left:1010px;top:510px;width:660px;height:440px;perspective:1800px"><div class="page" style="transform:rotateY(-180deg)">${line}</div><div class="page">${line}</div>${Array.from({ length: flips }, (_, i) => {
        const a = clamp((u - .3 - i * .22) / .5); return a <= 0 || a >= 1 ? '' : `<div class="page" style="transform:rotateY(${-180 * io(a)}deg)">${line}</div>`; }).join('')}</div>
      ${A('left:120px;top:560px', words('하루 100쪽씩 읽어도', t, T.D + 2.9), 'cap')}${A(`left:112px;top:640px;font-size:250px;line-height:1.1;color:#ffe45c;transform-origin:0 60%;transform:scale(${back((u - 3.3) / .45)})`, `${X.years100}년`)}
      ${A('left:122px;bottom:60px;font-size:28px;font-weight:600', `쪽수가 적힌 ${num(X.pages_n)}종을 더한 값`)}</div>`;
  }
  if (t > T.E - .1 && t < T.F) { // 전환: 점자
    const u = t - T.E, o = clamp((T.F - .1 - t) / .3), cells = ['#', 8, 0, 0, 5, 6];
    h += `<div class="s" style="background:#0a0d10;opacity:${clamp((T.F + .02 - t) / .35)}"><div class="s" style="opacity:${o}">${A('left:0;right:0;top:215px;text-align:center;font-size:104px', u < 2.5 ? words('그런데, 눈으로 읽을 수 없다면?', t, T.E + .4, .16) : words('읽을 수 있게 만든 책은 얼마나 될까요?', t, T.E + 2.6, .12))}
      <svg class="a" style="left:0;top:0" width="1920" height="1080">${cells.map((c, i) => braille(430 + i * 200, 560, 84, DOT[c], clamp((u - .9 - i * .16) / .6), '#ffc60a')).join('')}</svg>
      ${A(`left:0;right:0;top:880px;text-align:center;color:#9aa6ae;opacity:${clamp((u - 2) / .4)}`, '점자로 쓴 80056', 'sub')}</div></div>`;
  }
  if (t >= T.F && t < T.G + .3) {
    const n = lerp(total[0], total[1], io((t - FALL) / 1.8)), o = fade(t, T.F + .1, T.F + 3.7), q = clamp((t - T.F - 4.4) / .3);
    h += `<div class="s" style="opacity:${clamp((T.G - .3 - t) / .2)}">${A(`left:50%;top:50%;transform:translate(-50%,-50%);background:#0a0d10;padding:20px 60px 34px;border-radius:24px;text-align:center;opacity:${o}`, `<div class="sub">${t < FALL + .3 ? '2022년에 나온 책' : t < FALL + 1.8 ? '대체자료로 만들지 않은 책을 빼면' : '같은 해 대체자료로도 만들어진 책'}</div><div style="font-size:220px;line-height:1.1;font-variant-numeric:tabular-nums;color:${t < FALL + .3 ? '#fff' : '#ffc60a'}">${num(n)}</div>`)}
      ${q ? A('left:0;right:0;top:130px;text-align:center', words('점자, 녹음, 전자자료를 모두 합쳐도', t, T.F + 4.4), 'cap') + A('left:0;right:0;top:880px;text-align:center', words('100권 중 7권이 안 됩니다', t, T.F + 5), 'cap') : ''}</div>`;
  }
  /* 3D 서가: 짧고 빠르게 */
  const hallOn = inside(t, T.G, T.H); stage.style.visibility = hallOn ? 'visible' : 'hidden';
  if (hallOn) {
    const u = t - T.G + .25, turn = io((u - 3) / 1);
    H.shoot({ z: -3 - u * 5.2 - 6 * io((u - .4) / 2.4), yaw: Math.sin(u * 1.1) * .3 * (1 - turn) - Math.PI / 2 * turn, pitch: .1 * Math.sin(u * 1.7) * (1 - turn), y: 1.75 + .9 * Math.sin(u * .9), fov: lerp(74, 50, turn), front: 2 + u * 15, hide: io((u - 4.3) / .6) });
    stage.style.cssText = `visibility:visible;${wipe(t, T.G, T.H, 'up')}`;
    h += `<div class="s" style="${wipe(t, T.G, T.H, 'up')}">${A('left:120px;bottom:90px;background:#ffc60a;color:#12242d;padding:16px 34px 22px;border-radius:10px', u < 3.9 ? words('책장에 꽂아 보면 이 정도', t, T.G + .3) : words('나머지는 그해 만들어지지 않은 책', t, T.G + 3.8), 'cap')}</div>`;
  }
  if (inside(t, T.H, T.Z)) { // 분야별 비율 경주
    const mx = RATE[0][2] / RATE[0][1], cs = ['#1746d1', '#1746d1', '#1746d1', '#3f74e8', '#3f74e8', '#3f74e8', '#ff8a70', '#ff6b4a', '#f0401c'];
    h += `<div class="s" style="background:#e4f0ff;color:#0f1f3d;${wipe(t, T.H, T.Z, 'slant')}">${A('left:120px;top:70px', words('분야에 따라 차이가 큽니다', t, T.H + .2), 'cap')}
      ${RATE.map((f, i) => { const k = out((t - T.H - .5 - i * .28) / .9), v = f[2] / f[1]; return `<div class="fr" style="top:${205 + i * 92}px;opacity:${clamp(k * 5)}"><span>${f[0].split(',')[0]}</span><div><b style="width:${v / mx * 82 * k}%;background:${cs[i]}"><span>${(v * 100 * k).toFixed(1)}%</span></b></div></div>`; }).join('')}</div>`;
  }
  if (inside(t, T.Z, T.I)) { // 0
    const f = fields[fid('전기공학')], u = t - T.Z, k = back((u - .1) / .35), sh = u > .4 && u < .8 ? Math.sin(u * 90) * 14 * (.8 - u) / .4 : 0;
    h += `<div class="s" style="background:#e32614;${wipe(t, T.Z, T.I, 'circle')}"><div class="s" style="transform:translate(${sh}px,${-sh}px)">${A(`left:0;right:0;top:20px;text-align:center;font-size:780px;line-height:1;transform:scale(${lerp(3, 1, k)});opacity:${clamp(u * 5)}`, '0')}
      ${A('left:0;right:0;top:850px;text-align:center', words(`전기·통신·전자공학 책 ${f[1]}종 가운데 만들어진 책`, t, T.Z + .5, .05), 'cap')}</div></div>`;
  }
  if (inside(t, T.I, T.J)) { // 책 한 권씩
    const u = t - T.I, i = Math.min(4, Math.max(0, Math.floor(u / 1.2))), q = u - i * 1.2;
    const cover = (d, x, r) => `<div class="cover" style="background:${d[4]};color:${d[5]};transform:translateX(${x}px) rotate(${r}deg)">${d[0]}<small>${d[1]}</small></div>`;
    const d = QUIZ[i], e = out(q / .4), s = back((q - .45) / .25), lv = i < 4 ? io((q - 1.05) / .2) : 0;
    h += `<div class="s" style="background:${mix(i ? QUIZ[i - 1][3] : d[3], d[3], q / .25)};${wipe(t, T.I, T.J, 'up', 'right')}">${cover(d, (1 - e) * 1500 - lv * 1500 * 0, lerp(14, i % 2 ? 3 : -3, e))}
      ${q > .45 ? A(`left:${i % 2 ? 1080 : 330}px;top:620px;background:${d[2] ? '#12242d' : '#fff'};color:${d[2] ? '#ffc60a' : '#e32614'};transform:rotate(${i % 2 ? 6 : -7}deg) scale(${lerp(2, 1, s)});opacity:${clamp((q - .45) * 9)}`, d[2] ? '대체자료 있음' : '목록에 없음', 'stamp') : ''}
      ${A('left:80px;top:60px;color:#12242d', '2022년 대체자료 목록에서 찾아보면', 'sub')}</div>`;
  }
  if (t >= T.J && t < T.K + .3) { // 원본이 나온 해
    const u = t - T.J, k = out((u - 3.4) / .8);
    h += `<div class="s">${A('left:120px;top:90px;width:1000px', words('그해 만든 대체자료 20,852건, 원본은 언제 나온 책일까요?', t, T.J + .2, .07), 'cap')}
      ${BIN.map((b, i) => A(`left:${b.x}px;width:196px;top:908px;text-align:center;font-size:34px`, b.l) + A(`left:${b.x}px;width:196px;text-align:center;font-size:36px;top:${895 - Math.ceil(b.k / 40) * 4.9 - 58 + 5}px;opacity:${clamp((u - 3.1 - i * .06) / .3)};color:${i === 7 ? '#ffc60a' : '#fff'}`, num(b.k))).join('')}
      ${A(`left:120px;top:275px;font-size:150px;line-height:1;color:#ffc60a;transform-origin:0 50%;transform:scale(${Math.max(0, back((u - 3.4) / .4))})`, pc(BIN[7].k, M.alt_total)) + A(`left:606px;top:318px;opacity:${k}`, '만 그해 책', 'cap')}</div>`;
  }
  if (inside(t, T.K, T.L)) { // 형태
    const u = t - T.K, F = M.alt_format, br = F['tactile text'] + F['tactile notated music'], P = [['전자자료', F.text, '#ffffff', '#12242d', '화면낭독기가 읽어 주는 글'], ['녹음자료', F['spoken word'], '#ff5fa2', '#fff', '귀로 듣는 책'], ['점자자료', br, '#ffc60a', '#12242d', '손끝으로 읽는 책']];
    const read = Math.floor(clamp((u - .6) / 4.5) * 24), art = [
      `<svg width="520" height="420" viewBox="0 0 520 420">${Array.from({ length: 24 }, (_, i) => { const r = Math.floor(i / 4), c = i % 4; return `<rect x="${c * 130}" y="${r * 68}" width="${90 + rnd(i) * 28}" height="34" rx="6" fill="${i === read ? '#1746d1' : i < read ? '#7d95c9' : '#d5dde3'}"/>`; }).join('')}</svg>`,
      `<svg width="520" height="420" viewBox="0 0 520 420">${Array.from({ length: 21 }, (_, i) => { const a = 30 + 170 * Math.abs(Math.sin(u * 5 + i * .7) * Math.sin(u * 2.1 + i * .33)); return `<rect x="${i * 25}" y="${200 - a}" width="14" height="${a * 2}" rx="7" fill="#fff"/>`; }).join('')}</svg>`,
      `<svg width="520" height="420" viewBox="0 0 520 420">${Array.from({ length: 40 }, (_, i) => { const x = i % 8, y = Math.floor(i / 8), up = rnd(i + 3) > .42, w = Math.max(0, 1 - Math.abs(u * 4 - 2 - x - y * 2.2) / 2); return `<circle cx="${34 + x * 64 + (x % 2 ? -8 : 0)}" cy="${40 + y * 80}" r="${up ? 19 + w * 8 : 7}" fill="${up ? '#12242d' : '#d19f00'}"/>`; }).join('')}</svg>`];
    h += `<div class="s" style="background:#12242d;${wipe(t, T.K, T.L, 'right')}">${P.map((p, i) => { const e = out((u - .1 - i * .22) / .6), c = out((u - .7 - i * .22) / 1.2); return `<div class="a" style="left:${i * 640}px;top:${(1 - e) * (i % 2 ? -1080 : 1080)}px;width:640px;height:1080px;background:${p[2]};color:${p[3]};padding:90px 60px">
      <div style="font-size:60px">${p[0]}</div><div style="font-size:158px;line-height:1.15;font-variant-numeric:tabular-nums">${(p[1] / M.alt_total * 100 * c).toFixed(1)}%</div><div class="sub" style="margin-bottom:70px">${num(p[1] * c)}건</div>${art[i]}<div class="sub" style="margin-top:20px">${p[4]}</div></div>`; }).join('')}</div>`;
  }
  if (inside(t, T.L, T.M)) { // 제작 기관
    const u = t - T.L, s = M.alt_total;
    h += `<div class="s" style="background:#0a5f73;${wipe(t, T.L, T.M, 'left', 'circle')}">${A('left:120px;top:80px', words(`${X.maker.length}곳이 만들지만, 절반 가까이는 한 곳에서 나옵니다`, t, T.L + .2, .06), 'cap')}
      ${BUB.map((b, i) => { const k = Math.max(0, back((u - .5 - i * .05) / .5)), y = b.y + Math.sin(u * 1.6 + i) * 5; return `<div class="bub" style="left:${b.x}px;top:${y}px;width:${b.r * 2 * k}px;height:${b.r * 2 * k}px;background:${i ? ['#8fd6e1', '#56b7c8', '#d7f3f6'][i % 3] : '#ffc60a'};color:#08303a;overflow:hidden">${k > .8 && b.r > 80 ? `<span style="font-size:${i ? Math.min(30, b.r / 4.2) : 58}px;padding:0 10px">${b.n.replace('(넓은마을)', '').replace('한국시각장애인복지재단 점자도서관', '한국시각장애인 복지재단')}</span><span style="font-size:${i ? b.r / 3 : 120}px">${i ? num(b.v) : pc(b.v, s)}</span>` : ''}</div>`; }).join('')}</div>`;
  }
  if (t > T.M) {
    const u = t - T.M;
    h += `<div class="s">${A('left:0;right:0;top:640px;text-align:center', words('모두가 같은 해에 같은 책을 읽을 수 있도록,', t, T.M + 2.6), 'cap')}${A('left:0;right:0;top:730px;text-align:center;color:#ffc60a', words('다음에 만들 책을 데이터로 찾습니다', t, T.M + 3.4), 'cap')}
      ${A(`left:0;right:0;bottom:60px;text-align:center;font-size:28px;font-weight:600;line-height:1.6;letter-spacing:0;opacity:${clamp((u - 4.6) / .6)}`, '점 하나가 2022년에 나온 책 한 종, 노란 점이 같은 해 대체자료로도 만들어진 책입니다<br>데이터: 국립중앙도서관 「대한민국 국가서지」 2022년 일반도서, 장애인대체자료 (2023년 이후 제작분은 없음)<br>분석, 화면, 음악 제작에 생성형 AI를 사용했습니다')}
      <div class="s" style="background:#000;opacity:${clamp((t - T.END + .9) / .8)}"></div></div>`;
  }
  ov.innerHTML = h;
}
window.film = film;
}
