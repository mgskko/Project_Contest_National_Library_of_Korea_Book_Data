// 2부: 분야 도시 → 책 검사대 → 연도 → 형태 → 제작 기관 → 제목
import { THREE, C, clamp, lerp, seg, io, out, back, bounce, rnd, num, pc, wrand, shoot, Text3, std, mesh, floorBox, stage, setBg, place, instanced, project, canvasTex, cap, tag } from './lib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import D from '../data.json';

const name = f => f[0].split(',')[0].replace('일본문학 및 기타 아시아문학', '일본·아시아문학');
const field = s => D.fields.find(f => f[0].startsWith(s));

/* ---------- 분야 도시: 건물 하나가 한 분야, 창문 하나가 책 5종 ---------- */
export function cityScene() {
  const s = stage({ bg: '#ffb38a', fog: [70, 260], sky: '#fff3e4', ground: '#d98a6a', hemi: 1.7, sun: 2.6, sunColor: '#ffe2b0', at: [-46, 60, 40], span: 74, map: 3072, far: 260 });
  const FL = .62, W = 6 * .62 + .5, GAP = 7.4, dark = field('전기공학');
  const cell = []; for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) cell.push([x, z]);
  cell.sort((a, b) => Math.hypot(a[0], a[1] * 1.05) - Math.hypot(b[0], b[1] * 1.05) || a[0] - b[0]);
  const FIX = { 전기공학: [1, 5], 심리학: [-2, 1] }, taken = new Set(Object.values(FIX).map(String)), free = cell.filter(c => !taken.has(String(c)));
  const PAL = ['#ff6b4a', '#2f7de1', '#ffffff', '#ffc60a', '#1fa38a', '#f29ab8', '#8d7be8', '#f4e3c8'], B = D.fields.map((f, i) => {
    const fx = Object.keys(FIX).find(k => f[0].startsWith(k)), [cx, cz] = fx ? FIX[fx] : free.shift(), n = Math.max(1, Math.round(f[1] / 5)), fl = Math.ceil(n / 24); return { f, i, x: cx * GAP, z: cz * GAP, n, h: fl * FL + .5, lit: Math.round(f[2] / 5), c: PAL[i % 8] };
  });
  s.add(mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), std('#f3c9a5', { roughness: 1 })));
  const ground = s.children.at(-1).material, bl = instanced(floorBox(1, 1, 1), std('#ffffff'), B.length), tot = B.reduce((a, b) => a + b.n, 0), pane = new THREE.PlaneGeometry(.4, .4);
  const winM = std('#23405c', { roughness: .3 }), nLit = B.reduce((a, b) => a + b.lit, 0), wins = instanced(pane, winM, tot - nLit, false), lit = instanced(pane, new THREE.MeshBasicMaterial({ color: '#23405c' }), nLit, false); s.add(bl, wins, lit);
  B.forEach((b, i) => bl.setColorAt(i, C(b.c)));
  const all = []; for (const b of B) { const r = wrand(b.i + 3), ids = Array.from({ length: b.n }, (_, i) => i); for (let i = 0; i < b.lit; i++) { const j = i + Math.floor(r() * (b.n - i)); [ids[i], ids[j]] = [ids[j], ids[i]]; } b.wait = 0;
    ids.forEach((w, k) => { const fl = Math.floor(w / 24), q = w % 24, side = Math.floor(q / 6), o = (q % 6 - 2.5) * .62, a = side * Math.PI / 2, d = W / 2 + .015; all.push({ b, on: k < b.lit, y: .5 + fl * FL + .28, x: b.x + Math.cos(a) * o + Math.sin(a) * d, z: b.z - Math.sin(a) * o + Math.cos(a) * d, a, r: r() }); }); }
  const tree = instanced(new THREE.IcosahedronGeometry(.62, 1).translate(0, 1, 0), std('#3c9d6b'), 240), r = wrand(21); for (let i = 0; i < 240; i++) { const x = (Math.floor(r() * 12) - 5.5) * GAP, z = (r() - .5) * 80; i % 2 ? place(tree, i, x, 0, z, 1, .8 + r() * .7, 1) : place(tree, i, z, 0, x, 1, .8 + r() * .7, 1); } s.add(tree);
  const cars = instanced(new RoundedBoxGeometry(.7, .45, 1.4, 2, .15).translate(0, .3, 0), std('#ffffff'), 60); for (let i = 0; i < 60; i++) cars.setColorAt(i, C(PAL[i % 8])); s.add(cars);
  const big = new Text3(15, 3, new THREE.MeshStandardMaterial({ color: '#ffc60a', emissive: '#ffb000', emissiveIntensity: .75, roughness: .5 })); big.set('6.6%'); big.position.set(0, 0, 0); s.add(big);
  const zero = new Text3(15, 2.2, std('#ff4a30', { emissive: '#ff2a10', emissiveIntensity: .62 })); zero.set('0'); s.add(zero);
  const dk = B.find(b => b.f === dark), day = C('#ffb38a'), night = C('#060a1e'), bg = C('#000'), wd = C('#23405c'), wn = C('#101a36'), wl = C('#ffcf3a');
  let last = -1;
  s.run = t => {
    const grow = seg(t, 0, 1.6), n = io(seg(t, 5.6, .9)), L = seg(t, 8.6, 1.6);
    if (last !== grow) { last = grow;
      B.forEach((b, i) => { b.g = back(seg(t, .1 + Math.hypot(b.x, b.z) * .011, .8)); place(bl, i, b.x, 0, b.z, W, Math.max(.01, b.h * b.g), W); }); bl.instanceMatrix.needsUpdate = true;
      let a = 0, c = 0; for (const w of all) { const g = Math.max(0, w.b.g); w.on ? place(lit, c++, w.x, w.y * g, w.z, 1, g, 1, 0, w.a) : place(wins, a++, w.x, w.y * g, w.z, 1, g, 1, 0, w.a); } wins.instanceMatrix.needsUpdate = lit.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < 60; i++) { const lane = (Math.floor(rnd(i) * 10) - 4.5) * GAP + (i % 2 ? .8 : -.8), p = ((rnd(i + 5) * 90 + t * (i % 2 ? 7 : -7)) % 90 + 90) % 90 - 45; i % 3 ? place(cars, i, lane, 0, p) : place(cars, i, p, 0, lane, 1, 1, 1, 0, Math.PI / 2); } cars.instanceMatrix.needsUpdate = true;
    setBg(s, bg.copy(day).lerp(night, n)); s.hemi.intensity = lerp(1.7, .34, n); s.sun.intensity = lerp(2.6, .3, n); s.hemi.color.set('#fff3e4').lerp(C('#6f86ff'), n); s.hemi.groundColor.set('#d98a6a').lerp(C('#0a1030'), n); s.sun.color.set('#ffe2b0').lerp(C('#8fa4ff'), n);
    winM.color.copy(wd).lerp(wn, n); { let c = 0; for (const w of all) if (w.on) { const k = seg(L, w.r * .8, .06); lit.setColorAt(c++, bg.copy(wd).lerp(wn, n).lerp(wl, k)); } lit.instanceColor.needsUpdate = true; } lit.material.color.set('#ffffff');
    s.bloom = .6 * n; ground.color.set('#f3c9a5').lerp(C('#232a4a'), n);
    const pq = back(seg(t, 10.2, .5)); big.visible = t > 10.2 && t < 13.6; big.position.set(3, 54, 26); big.scale.setScalar(Math.max(.001, pq) * .9); big.lookAt(-4, 52, 104);
    const zq = seg(t, 14.1, .35); zero.visible = t > 14.1; zero.position.set(dk.x, dk.h + 1 + (1 - bounce(zq)) * 26, dk.z); zero.scale.setScalar(.72);
    shoot(s.cam, t, [[0, 40, 14, 58, 0, 12, 0, 50], [1.5, 26, 13, 42, 0, 24, 0, 56], [3.3, 3.7, 10, 29, -2, 26, -4, 60], [5.4, -34, 46, 38, 0, 24, 0, 52], [7, -40, 48, 52, 0, 27, 0, 50, 'o'], [8.6, -38, 48, 54, 0, 27, 0, 50, 'l'], [10.4, 6, 60, 104, 3, 44, 0, 46], [13, 10, 58, 100, 3, 44, 0, 46, 'l'], [14.2, dk.x + 7, 8, dk.z + 30, dk.x, 9.6, dk.z, 44], [17.5, dk.x + 5, 8, dk.z + 28, dk.x, 9.6, dk.z, 44, 'l']]);
    let h = ''; const od = Math.min(seg(t, 1.2, .3), clamp((5.5 - t) / .3));
    const used = [[0, 860, 1130, 1080]]; // 큰 분야부터 이름표를 놓고, 겹치면 뺀다
    if (od > 0) for (const b of B.slice(0, 22)) { const p = project(s.cam, b.x, b.h + 1.2, b.z), w = name(b.f).length * 15 + 20, y = b.i ? p[1] : Math.max(70, p[1]), q = [p[0] - w, y - 40, p[0] + w, y + 40]; if (p[2] > 1 || q[0] < 0 || q[2] > 1920 || q[1] < 0 || q[3] > 1080 || used.some(u => q[0] < u[2] && q[2] > u[0] && q[1] < u[3] && q[3] > u[1])) continue; used.push(q); h += tag([p[0], y, 0], `${name(b.f)}<b>${num(b.f[1])}</b>`, od, 'color:#12242d;background:#fff;padding:2px 14px 4px;border-radius:8px'); }
    h += cap(t, .3, 5.3, 'left:110px;bottom:80px;color:#12242d;background:#fff;padding:12px 30px 18px;border-radius:12px;font-size:52px', '분야마다 건물 한 채, 창문 하나에 책 5종');
    h += cap(t, 6.2, 8.5, 'left:0;right:0;top:130px;text-align:center;font-size:104px', '그런데, 눈으로 읽을 수 없다면?');
    h += cap(t, 8.8, 13.4, 'left:0;right:0;top:60px;text-align:center', '점자, 녹음, 전자자료로도 만든 책만 불을 켜면');
    h += t > 10.6 && t < 13.5 ? `<div class="a" style="left:0;right:0;bottom:70px;text-align:center;opacity:${clamp((13.5 - t) / .2) * seg(t, 10.6, .3)}"><div class="cap">${num(D.total[0])}종 가운데 <span style="color:#ffc60a">${num(D.total[1])}종</span></div></div>` : '';
    h += cap(t, 14.4, 17.4, 'left:110px;top:300px;width:660px', `전기·통신·전자공학 ${dark[1]}종 가운데 불 켜진 창은 없습니다`);
    return h;
  };
  return s;
}

/* ---------- 책 검사대 ---------- */
const QUIZ = [['하얼빈', '김훈', 1, '#c8372d', '#ffffff'], ['흔한남매 11', '백난도', 0, '#ffe45c', '#1b2730'], ['불편한 편의점 2', '김호연', 1, '#2456c7', '#ffffff'], ['정보처리기사 필기', '강윤석', 0, '#2f8f6b', '#ffffff'], ['슬램덩크 20', '이노우에 다케히코', 0, '#f0702e', '#ffffff']];
export const STEP = 1.4;
export function quizScene() {
  const s = stage({ bg: '#ff5c8a', sky: '#ffffff', ground: '#ff9ab8', hemi: 1.7, sun: 2.5, at: [-9, 18, 14], span: 16, map: 2048, far: 60 });
  const pink = std('#ff5c8a', { roughness: 1 }), deck = std('#ffd1df'); s.add(mesh(new THREE.PlaneGeometry(200, 200), pink, 0, 0, -7));
  const DW = 4.6; s.add(mesh(new THREE.BoxGeometry(40, .8, 5), deck, -20 - DW / 2, -.4, 0), mesh(new THREE.BoxGeometry(40, .8, 5), deck, 20 + DW / 2, -.4, 0));
  const doorL = new THREE.Group(), doorR = new THREE.Group(); doorL.add(mesh(new THREE.BoxGeometry(DW / 2, .4, 5), std('#c22a5c'), DW / 4, -.2, 0)); doorR.add(mesh(new THREE.BoxGeometry(DW / 2, .4, 5), std('#c22a5c'), -DW / 4, -.2, 0)); doorL.position.x = -DW / 2; doorR.position.x = DW / 2; s.add(doorL, doorR);
  const gm = std('#ffffff', { roughness: .4 }), lamp = new THREE.MeshBasicMaterial({ color: '#ffffff' }), gate = new THREE.Group(); gate.add(mesh(new RoundedBoxGeometry(.7, 8.6, 1.6, 3, .25).translate(0, 4.3, 0), gm, -3.9, 0, 0), mesh(new RoundedBoxGeometry(.7, 8.6, 1.6, 3, .25).translate(0, 4.3, 0), gm, 3.9, 0, 0), mesh(new RoundedBoxGeometry(8.5, 1, 1.6, 3, .25), gm, 0, 8.7, 0)); s.add(gate); const bar = mesh(new RoundedBoxGeometry(6.6, .4, .3, 2, .12), lamp, 0, 8.7, .8, false); s.add(bar);
  const G = new RoundedBoxGeometry(4.1, 5.8, .85, 2, .07).translate(0, 2.9, 0), books = QUIZ.map(([a, w, ok, c, ink]) => {
    const tex = canvasTex(820, 1160, (x, W, H) => { x.fillStyle = c; x.fillRect(0, 0, W, H); x.fillStyle = '#00000022'; x.fillRect(34, 0, 9, H); x.fillStyle = ink; x.font = `700 ${a.includes('정보') ? 112 : 142}px Plex`; const L = a.length > 6 ? a.split(' ').reduce((l, w) => (x.measureText(`${l.at(-1)} ${w}`).width < 660 && l.at(-1) ? l[l.length - 1] += ' ' + w : l.push(w), l), ['']).filter(Boolean) : [a]; L.forEach((l, i) => x.fillText(l, 88, 220 + i * 165)); x.font = '600 58px Plex'; x.fillText(w, 88, H - 90); });
    const m = new THREE.Group(), cv = std('#ffffff', { map: tex, roughness: .55 }); m.add(mesh(G, std(c)), mesh(new THREE.PlaneGeometry(4.06, 5.76).translate(0, 2.9, .428), cv, 0, 0, 0, false), mesh(new THREE.BoxGeometry(.1, 5.6, .7).translate(2.03, 2.9, 0), std('#fff6e4'), 0, 0, 0, false)); s.add(m); return m;
  });
  const dots = instanced(new THREE.SphereGeometry(.2, 12, 8), std('#ffc60a', { emissive: '#ffb000', emissiveIntensity: .4 }), 40); s.add(dots);
  const white = C('#fff'), yes = C('#ffd21f'), no = C('#d3001f');
  s.run = t => {
    const i = clamp(Math.floor(t / STEP), 0, 4), q = t - i * STEP, ok = QUIZ[i][2], J = .55; let open = 0;
    books.forEach((m, k) => {
      const u = t - k * STEP; m.visible = u > -.05 && u < STEP + .35; if (!m.visible) return;
      const inn = out(seg(u, 0, .42)); let x = lerp(-17, 0, inn), y = 0, rz = (1 - inn) * -.28, sq = 1; const good = QUIZ[k][2];
      if (u > J) { const v = u - J; if (good) { const jump = seg(v, .06, .42); y = Math.sin(jump * Math.PI) * 2.3; sq = v < .06 ? 1 - v * 2 : jump < 1 ? 1.05 : lerp(.9, 1, seg(v, .48, .15)); x = lerp(0, 17, io(seg(v, .62, .5)) ** 1.2); rz = -.2 * seg(v, .6, .2); } else { const f = Math.max(0, v - .14); y = -.5 * 46 * f * f; rz = f * .8; } }
      m.position.set(x, y, 0); m.rotation.set(0, (1 - inn) * .7 + .1 * Math.sin(u * 2), rz); m.scale.set(1 / Math.sqrt(sq), sq, 1);
    });
    if (!ok && q > J) open = back(seg(q, J, .22)) * (1 - io(seg(q, STEP - .3, .25))); doorL.rotation.z = -open * 1.45; doorR.rotation.z = open * 1.45;
    lamp.color.copy(q > J ? (ok ? yes : no) : white); gate.scale.y = bar.scale.y = 1;
    for (let k = 0; k < 40; k++) { const v = q - J - .05, a = rnd(k) * 6.28, sp = 5 + rnd(k + 7) * 7; ok && v > 0 && v < .85 ? place(dots, k, Math.cos(a) * (2.6 + sp * v), 4 + Math.sin(a) * (3.4 + sp * v) + 4 * v - 12 * v * v, 1.4 + v * 4, 1 - v * .8, 1 - v * .8, 1 - v * .8) : place(dots, k, 0, -60, 0); } dots.instanceMatrix.needsUpdate = true;
    const sh = !ok && q > J && q < J + .25 ? Math.sin(q * 80) * .12 : 0; setBg(s, C('#ff5c8a')); 
    shoot(s.cam, t, [[0, -9, 6.5, 19, 0, 4, 0, 42], [1.2, -3, 5.2, 20, 0, 4.1, 0, 42], [7, 4.5, 5, 18.4, 0, 4, 0, 42, 'l']]); s.cam.position.y += sh;
    const st = q > J ? back(seg(q, J, .22)) : 0;
    return cap(t, .1, 7.2, 'left:80px;top:60px;font-size:46px', '2022년 대체자료 목록에서 찾아보면') + (st && q < STEP - .06 ? `<div class="a stamp" style="${i % 2 ? 'left:90px' : 'right:90px'};top:450px;background:${ok ? '#12242d' : '#fff'};color:${ok ? '#ffc60a' : '#d3001f'};transform:rotate(${i % 2 ? -5 : 5}deg) scale(${lerp(1.7, 1, st)})">${ok ? '있음' : '없음'}</div>` : '');
  };
  return s;
}

/* ---------- 원본이 나온 해: 구슬 하나가 대체자료 1건 ---------- */
const sumY = (a, b) => Object.entries(D.alt_year).reduce((s, [y, n]) => s + (y >= a && y <= b ? n : 0), 0);
export const BIN = [['2002년 이전', 0, 2002], ['2003~12', 2003, 2012], ['2013~17', 2013, 2017], ['2018', 2018, 2018], ['2019', 2019, 2019], ['2020', 2020, 2020], ['2021', 2021, 2021], ['2022', 2022, 2022]].map(([l, a, b]) => ({ l, k: sumY(a, b) }));
export function yearScene() {
  const s = stage({ bg: '#5b2bd6', sky: '#e9dcff', ground: '#4a1fb8', hemi: 1.6, sun: 2.2, at: [-20, 40, 30], span: 30, map: 2048, far: 110 });
  const NX = 13, NZ = 9, P = .29, STEPX = 4.7, bx = i => (i - 3.5) * STEPX, n = BIN.reduce((a, b) => a + b.k, 0), hOf = k => Math.ceil(k / NX / NZ) * P;
  s.add(mesh(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), std('#5b2bd6', { roughness: 1 })));
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.IcosahedronGeometry(P * .53, 1)); g.instanceCount = n; const to = new Float32Array(n * 4), col = new Float32Array(n * 3), r = wrand(9), pal = ['#d9ccff', '#b79cff', '#efe8ff'].map(C), yl = ['#ffc60a', '#ffd84f'].map(C); let c = 0;
  BIN.forEach((b, i) => { const maxL = Math.ceil(b.k / NX / NZ); for (let k = 0; k < b.k; k++, c++) { const L = Math.floor(k / NX / NZ); to.set([bx(i) + (k % NX - (NX - 1) / 2) * P + (L % 2 ? .05 : -.05), (L + .5) * P, (Math.floor(k / NX) % NZ - (NZ - 1) / 2) * P + (r() - .5) * .05, .3 + L / 52 * 2.9 + r() * .3], c * 4); const q = i === 7 ? yl[k % 2] : pal[Math.floor(r() * 3)]; col.set([q.r, q.g, q.b], c * 3); } });
  g.setAttribute('to', new THREE.InstancedBufferAttribute(to, 4)); g.setAttribute('col', new THREE.InstancedBufferAttribute(col, 3));
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: `attribute vec4 to;attribute vec3 col;uniform float t;varying vec3 vN,vC;varying float vA;
    void main(){float u=t-to.w;float y=30.-34.*u*u;float land=sqrt((30.-to.y)/34.);if(u>land){float b=u-land;y=to.y+max(0.,sin(min(b/.22,1.)*3.14159))*.35*step(b,.22);}
    vec3 p=vec3(to.x,u<0.?-50.:y,to.z);vN=normal;vC=col;vA=clamp(.62+to.y*.03,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+position,1.);}`,
    fragmentShader: `varying vec3 vN,vC;varying float vA;void main(){vec3 n=normalize(vN);float l=.35+.62*max(0.,dot(n,normalize(vec3(-.4,.7,.6))))+.15*n.y;gl_FragColor=vec4(vC*l*mix(vA,1.,.6),1.);
    #include <colorspace_fragment>
    }` }); const beads = new THREE.Mesh(g, m); beads.frustumCulled = false; s.add(beads);
  const gw = NX * P + .3, gd = NZ * P + .3, glass = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .13, roughness: .1, depthWrite: false }), rim = std('#ffffff');
  BIN.forEach((b, i) => { const H = 16.6, o = mesh(floorBox(gw, H, gd), glass, bx(i), 0, 0, false); o.renderOrder = 2; s.add(o, mesh(new THREE.BoxGeometry(gw + .2, .16, gd + .2), std('#ffffff', { transparent: true, opacity: .5 }), bx(i), H, 0, false), mesh(new THREE.BoxGeometry(gw + .3, .3, gd + .3), rim, bx(i), -.05, 0)); });
  const big = new Text3(5.6, 1.1, std('#ffc60a', { emissive: '#ffb000', emissiveIntensity: .25 }), { align: 0 }); big.set(pc(BIN[7].k, D.alt_total)); big.position.set(-17.8, 9.6, 2); s.add(big);
  s.run = t => {
    m.uniforms.t.value = t; const q = back(seg(t, 5, .45)); big.visible = t > 5; big.scale.setScalar(Math.max(.001, q)); 
    shoot(s.cam, t, [[0, 24, 4, 17, 6, 5, 0, 48], [2.4, 11, 7, 25, 5, 8, 0, 48, 'l'], [4.7, -4, 11, 40, 0, 8.2, 0, 42], [8.5, -7, 11, 38.6, 0, 8.2, 0, 42, 'l']]);
    let h = cap(t, .3, 7.9, 'left:110px;top:56px', '그해 만든 대체자료의 원본은 언제 나온 책일까요?'); const o = Math.min(seg(t, 3.9, .3), clamp((7.9 - t) / .2));
    BIN.forEach((b, i) => { h += tag(project(s.cam, bx(i), -1.1, gd / 2), b.l, o, 'font-size:32px;color:#fff') + tag(project(s.cam, bx(i), hOf(b.k) + .9, 0), num(b.k), o, `font-size:34px;color:${i === 7 ? '#ffc60a' : '#fff'};text-shadow:0 2px 8px #3a1499`); });
    return h + (t > 5.3 ? `<div class="a sub" style="left:${project(s.cam, -17.6, 8.9, 2)[0]}px;top:${project(s.cam, -17.6, 9.2, 2)[1]}px;opacity:${o}">만 그해 나온 책</div>` : '');
  };
  return s;
}

/* ---------- 세 가지 형태: 기둥 높이가 비율 ---------- */
export function formScene() {
  const s = stage({ bg: '#eaf1ff', fog: [50, 120], sky: '#ffffff', ground: '#c5d3ea', hemi: 1.9, sun: 2.3, at: [-14, 34, 24], span: 30, map: 2048, far: 100 });
  const floor = std('#dfeaff', { roughness: 1 }), tint = ['#cfe0ff', '#ffd3e0', '#fff0b8', '#e6eefc'].map(C), bg = C('#fff'); s.add(mesh(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), floor));
  const F = D.alt_format, br = F['tactile text'] + F['tactile notated music'], V = [['전자자료', F.text, '#1746d1', '화면낭독기가 읽어 주는 글'], ['녹음자료', F['spoken word'], '#ff5c8a', '귀로 듣는 책'], ['점자자료', br, '#ffc60a', '손끝으로 읽는 책']], X = [-11, 0, 11], TOP = V.map(v => v[1] / D.alt_total * 17);
  const col = V.map((v, i) => { const m = mesh(new RoundedBoxGeometry(6.4, 1, 6.4, 1, .001).translate(0, .5, 0), std(v[2]), X[i]); s.add(m); return m; });
  const nums = V.map((v, i) => { const t = new Text3(1.9, .35, std(i === 2 ? '#12242d' : '#ffffff'), { shadow: false }); s.add(t); return t; });
  const obj = V.map((v, i) => { const g = new THREE.Group(); s.add(g); return g; }), dark = std('#12242d', { roughness: .4 });
  obj[0].add(mesh(new RoundedBoxGeometry(4.2, 7, .5, 4, .22).translate(0, 3.5, 0), dark), mesh(new THREE.PlaneGeometry(3.7, 6.3).translate(0, 3.5, .26), std('#ffffff'), 0, 0, 0, false)); const lines = instanced(new RoundedBoxGeometry(1, .28, .12, 2, .05).translate(.5, 0, 0), std('#ffffff'), 11, false); obj[0].add(lines);
  { const band = mesh(new THREE.TorusGeometry(2.1, .3, 16, 48, Math.PI), std('#ffffff'), 0, 2.3, 0), ear = new THREE.CylinderGeometry(1.15, 1.15, .8, 40).rotateZ(Math.PI / 2); obj[1].add(band, mesh(ear, dark, -2.1, 1.7, 0), mesh(ear, dark, 2.1, 1.7, 0)); } const rings = [0, 1, 2, 3, 4, 5].map(() => { const m = mesh(new THREE.TorusGeometry(1, .07, 10, 40).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ff5c8a', transparent: true }), 0, 1.7, 0, false); obj[1].add(m); return m; });
  obj[2].add(mesh(new RoundedBoxGeometry(5.6, .35, 5.6, 2, .1), std('#ffffff'), 0, .4, 0)); const pts = instanced(new THREE.SphereGeometry(.3, 18, 12), std('#ffc60a'), 24); obj[2].add(pts);
  const blue = C('#1746d1'), dim = C('#c5d0e4'), tmp = C('#000');
  s.run = t => {
    V.forEach((v, i) => { const k = back(seg(t, .3 + i * 1.75, .8)), h = Math.max(.02, TOP[i] * k); col[i].scale.y = h; obj[i].position.set(X[i], h + .02, 0); const o = back(seg(t, .7 + i * 1.75, .45)); obj[i].scale.setScalar(Math.max(.001, o)); obj[i].rotation.y = i === 0 ? -.25 + Math.sin(t) * .12 : i === 1 ? .35 + Math.sin(t * 1.3) * .2 : 0; nums[i].visible = false; });
    for (let i = 0; i < 11; i++) { const rd = (t * 5) % 11, k = Math.floor(rd) === i; place(lines, i, -1.5, 6.1 - i * .52, .3, (1.6 + rnd(i) * 1.4) * 1, 1, 1); lines.setColorAt(i, tmp.copy(k ? blue : dim)); } lines.instanceMatrix.needsUpdate = lines.instanceColor.needsUpdate = true;
    rings.forEach((m, i) => { const u = ((t * 1.3 + (i % 3) / 3) % 1), d = i < 3 ? -1 : 1; m.position.x = d * (2.6 + u * 2.2); m.scale.setScalar(.5 + u * 1.2); m.material.opacity = 1 - u; });
    const w1 = io(seg(t, 1.8, .7)), w2 = io(seg(t, 3.55, .7)), w3 = io(seg(t, 5.2, .7)); setBg(s, bg.copy(tint[0]).lerp(tint[1], w1).lerp(tint[2], w2).lerp(tint[3], w3)); floor.color.copy(bg); const fx = ((t * .8) % 1); for (let i = 0; i < 24; i++) { const cx = Math.floor(i / 6), q = i % 6, on = [1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1][i], x = -1.95 + cx * 1.3 + (q > 2 ? .28 : -.28) , z = -1 + (q % 3) * .62; const near = Math.max(0, 1 - Math.abs(x - lerp(-2.4, 2.4, fx)) / .7); place(pts, i, x, .58, z, .82, on ? .9 + near * 1.3 : .12, .82); } pts.instanceMatrix.needsUpdate = true;
    shoot(s.cam, t, [[0, -20, 5, 24, -11, 9, 0, 44], [.9, -13, 18, 19, -6.6, 16.6, 0, 44], [1.8, -12.4, 18, 18.6, -6.6, 16.6, 0, 44, 'l'], [2.6, 1, 8, 17, 4.6, 3.6, 0, 44], [3.5, 1.6, 8, 16.6, 4.6, 3.6, 0, 44, 'l'], [4.3, 13, 9, 12.4, 15, 1, 0, 44], [5.1, 13.4, 9, 12, 15, 1, 0, 44, 'l'], [6, 2, 12, 37, 0, 11, 0, 44], [8, 0, 12, 36, 0, 11, 0, 44, 'l']]);
    let h = ''; V.forEach((v, i) => { const a = .6 + i * 1.75, b = [1.95, 3.7, 5.3][i], o = Math.min(seg(t, a, .2), clamp((b - t) / .2)); if (o > 0) h += `<div class="a" style="left:1130px;top:300px;width:760px;color:#12242d;opacity:${o}"><div class="cap">${v[0]}</div><div class="huge" style="color:${['#1746d1', '#d92a62', '#8a6200'][i]}">${(v[1] / D.alt_total * 100 * out(seg(t, a, .6))).toFixed(1)}%</div><div class="sub">${v[3]}</div></div>`; const o2 = Math.min(seg(t, 5.8, .3), clamp((7 - t) / .2)); h += tag(project(s.cam, X[i], TOP[i] + [8, 6, 2.4][i], 0), `${v[0]} ${pc(v[1], D.alt_total)}`, o2, 'font-size:46px;color:#12242d'); });
    return h;
  };
  return s;
}

/* ---------- 제작 기관: 공의 단면적이 제작 건수 ---------- */
export function makerScene() {
  const s = stage({ bg: '#0f9d6e', sky: '#eafff5', ground: '#0a7d57', hemi: 1.6, sun: 2.5, sunColor: '#fff6dd', at: [-16, 40, 18], span: 26, map: 2048, far: 110 });
  s.add(mesh(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), std('#0f9d6e', { roughness: 1 })));
  const B = []; D.maker.forEach(([n, v], i) => { const r = Math.sqrt(v) * .052 + .1; if (!i) return B.push({ n, v, r, x: -3, z: 0 }); for (let q = 0; q < 9000; q++) { const a = q * .23, d = q * .0055, x = -1 + Math.cos(a) * d * 1.5, z = 1 + Math.sin(a) * d * .8; if (B.every(b => { const lim = Math.sqrt(Math.max(0, (b.r + r) ** 2 - (b.r - r) ** 2)); return Math.hypot(b.x - x, b.z - z) > lim + .12; })) return B.push({ n, v, r, x, z }); } });
  const cs = ['#ffc60a', '#ffffff', '#ff8fb8', '#7fd4ff', '#ffe9b8', '#ff7a52'], M = B.map((b, i) => { const m = mesh(new THREE.SphereGeometry(b.r, 48, 32), std(cs[i ? 1 + (i - 1) % 5 : 0], { roughness: .38, emissive: cs[i ? 1 + (i - 1) % 5 : 0], emissiveIntensity: .18 })); s.add(m); return m; });
  const short = n => n.replace('(넓은마을)', '').replace('한국시각장애인복지재단 점자도서관', '한국시각장애인복지재단');
  s.run = t => {
    B.forEach((b, i) => { const a = i ? 1 + i * .055 : .15, q = seg(t, a, i ? .75 : .8), y = lerp(26, b.r, bounce(q)), hit = q > .36 && q < .5 ? Math.sin((q - .36) / .14 * Math.PI) * .16 : 0; M[i].visible = t > a; M[i].position.set(b.x, y - hit * b.r, b.z); M[i].scale.set(1 + hit * .5, 1 - hit, 1 + hit * .5); });
    shoot(s.cam, t, [[0, -12, 3, 20, -3, 6, 0, 46], [.9, -10, 5, 22, -3, 6.4, 0, 46, 'l'], [2.6, 1, 15, 22, .6, 3.6, .6, 44], [6.5, 3.5, 14.4, 21.4, .6, 3.6, .6, 44, 'l']]);
    const o = Math.min(seg(t, 2.5, .3), clamp((5.9 - t) / .2)); let h = cap(t, .3, 5.9, 'left:110px;top:56px;width:1700px', `${B.length}곳이 만들지만, 절반 가까이는 한 곳에서 나옵니다`);
    B.slice(0, 3).forEach((b, i) => { h += tag(project(s.cam, b.x, b.r * 1.2, b.z + b.r * .9), i ? `${short(b.n)}<b>${num(b.v)}</b>` : `국립장애인도서관<b style="font-size:120px;line-height:1.05">${pc(b.v, D.alt_total)}</b>`, o, `color:#12242d;font-size:${i ? 32 : 50}px;white-space:normal;width:${i ? 220 : 480}px;word-break:keep-all`); });
    return h;
  };
  return s;
}

/* ---------- 제목: 종이에서 글자와 점자가 볼록 솟는다 ---------- */
export function titleScene() {
  const s = stage({ bg: '#f6f1e6', sky: '#ffffff', ground: '#e8dfcd', hemi: 1.75, sun: 3.1, sunColor: '#fff3dc', at: [-26, 13, 9], span: 24, map: 3072, far: 80 });
  const paper = std('#f6f1e6', { roughness: .95 }); s.add(mesh(new THREE.PlaneGeometry(200, 200), paper)); s.sun.shadow.radius = 5;
  const T = new Text3(6, 1, paper, { bevel: 2.4 }); T.set('볼록한 책'); T.position.set(0, .4, 0); s.add(T);
  // 볼(ㅂ 45, ㅗ 136, ㄹ받침 2) 록(ㄹ 5, 옥 1346) 한(하 245, ㄴ받침 25) 책(ㅊ 56, ㅐ 1235, ㄱ받침 1)
  const CELL = ['45', '136', '2', '5', '1346', '245', '25', '', '56', '1235', '1'], yel = std('#ffc60a', { roughness: .45 }), list = []; CELL.forEach((c, i) => [...c].forEach(d => { const q = d - 1; list.push([(i - 5) * 1.75 + (q > 2 ? .33 : -.33), -2.1 - q % 3 * .66, i]); }));
  const dots = instanced(new THREE.SphereGeometry(.27, 24, 16), yel, list.length); s.add(dots);
  s.run = t => {
    const k = back(seg(t, .5, 1.3)); T.scale.z = Math.max(.001, k * .95); T.visible = t > .5;
    list.forEach(([x, y, i], j) => { const q = back(seg(t, 2.1 + i * .09, .4)); place(dots, j, x, y, 0, q > 0 ? 1 : 0, q > 0 ? 1 : 0, Math.max(.001, q)); }); dots.instanceMatrix.needsUpdate = true;
    const a = lerp(-.35, .5, seg(t, 0, 9)); s.sun.position.set(-26 * Math.cos(a), 13 + 8 * Math.sin(a), 8 + t * .5); // 해가 천천히 돌며 그림자가 움직인다
    shoot(s.cam, t, [[0, -13, -7, 9, -7, 1, 0, 46], [2.1, -8, -8, 15, -2, 1, 0, 44, 'l'], [3.8, 0, -4.5, 27, 0, -.6, 0, 40], [12, 0, -2.5, 25.8, 0, -.6, 0, 40, 'l']]);
    return cap(t, 4.2, 13, 'left:0;right:0;top:780px;text-align:center;color:#12242d;font-size:58px', '모두가 같은 해에 같은 책을 읽을 수 있도록') + `<div class="a credit" style="opacity:${seg(t, 5.6, .6)}">데이터: 국립중앙도서관 「대한민국 국가서지」 2022년 일반도서, 장애인대체자료 (2023년 이후 제작분은 없음)<br>지도: Victor Cazanave, svg-maps (CC BY 4.0), 독도 추가. 분석, 화면, 음악 제작에 생성형 AI를 사용했습니다. 내레이션은 AI 음성(Supertonic 3)입니다</div><div class="s" style="background:#000;opacity:${seg(t, 11.1, .8)}"></div>`;
  };
  return s;
}
