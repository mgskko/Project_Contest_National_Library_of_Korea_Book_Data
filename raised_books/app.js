'use strict';
{
const $ = id => document.getElementById(id);
const B = window.BOOKS, M = window.META, N = B.length;
const [T, W, I, F, A, E, K] = [0, 1, 2, 3, 4, 5, 6]; // 제목 저자 ISBN 분야 이용대상 전자책 형태
const num = n => n.toLocaleString('ko-KR');
const pct = (a, b) => (a / b * 100).toFixed(1) + '%';
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const made = b => [b[K] & 1 && '전자자료', b[K] & 2 && '녹음자료', b[K] & 4 && '점자자료'].filter(Boolean).join(', ');
const fname = f => M.fields[f][0].replace(/,/g, '·');
const start = []; M.fields.reduce((s, f, i) => (start[i] = s, s + f[1]), 0);

/* ---------- 3D 복도 ---------- */
let hall = null;
function buildHall() {
  const stage = $('stage'), cap = $('cap');
  const R = 14, P = .03, BAY = 32, BW = BAY * P + .03, RH = .33, Y0 = .22, X = 2.3, D = .17, PUSH = .1;
  const LEN = Math.ceil(N / (2 * R) / BAY) * BW;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.prepend(renderer.domElement);
  const cv = renderer.domElement;
  cv.tabIndex = 0; cv.setAttribute('role', 'application');
  cv.setAttribute('aria-label', '3D 도서관 복도. 위아래 화살표로 걷고 좌우 화살표로 둘러봅니다. 같은 내용은 아래 검색과 분야별 목록에서도 볼 수 있습니다.');
  const scene = new THREE.Scene(), air = new THREE.Color('#dce6e8');
  scene.background = air; scene.fog = new THREE.Fog(air, 9, 48);
  const cam = new THREE.PerspectiveCamera(62, 1, .05, 60);
  scene.add(new THREE.HemisphereLight('#ffffff', '#9fb0b5', 1.05));

  const place = i => {
    const c = Math.floor(i / (2 * R)), k = i % (2 * R), bay = Math.floor(c / BAY);
    return { s: k % 2 ? 1 : -1, r: k >> 1, z: -(bay * BW + (c % BAY) * P + .03) };
  };
  const rnd = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const size = i => [.02 + rnd(i) * .008, .21 + rnd(i + .5) * .075];

  const mat = new THREE.ShaderMaterial({
    uniforms: { hide: { value: 0 }, front: { value: 1e4 }, focus: { value: new THREE.Vector3(0, 1e6, 0) }, air: { value: air } },
    vertexShader: `attribute vec3 at; attribute vec2 sz; attribute vec3 tint; attribute float on; attribute float idx; uniform float hide; uniform float front; uniform vec3 focus; uniform vec3 air;
      varying vec3 c; varying float d;
      void main(){ float s=sign(at.x); vec3 p=position; float up=on*smoothstep(0.,1.5,front+at.z); float deep=${D.toFixed(2)}*(on>.5?1.:1.-hide);
        vec3 q=vec3(at.x - s*(p.x+.5)*deep - s*up*${PUSH.toFixed(2)}, at.y+(p.y+.5)*sz.y*(on>.5?1.:step(hide,.98)), at.z+p.z*sz.x);
        float l = abs(normal.x)>.5 ? 1. : normal.y>.5 ? .95 : on>.5 ? .84 : .62;
        c=mix(vec3(.26,.41,.47),tint,on>.5?up:1.)*l; if(idx<focus.x||idx>=focus.y) c=mix(c,air,focus.z); vec4 m=modelViewMatrix*vec4(q,1.); d=-m.z; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform vec3 air; varying vec3 c; varying float d;
      void main(){ gl_FragColor=vec4(mix(c,air,smoothstep(9.,48.,d)),1.); }`,
    side: THREE.DoubleSide
  });
  const box = new THREE.BoxBufferGeometry(1, 1, 1);
  const flat = ['#3d5f6c', '#4a6e7b', '#35535f', '#5a7d88', '#426570'].map(h => new THREE.Color(h));
  const gold = ['#ffc60a', '#ffcf33', '#f7bb00'].map(h => new THREE.Color(h));
  const step = 2 * R * BAY * 6; // 책장 6칸씩 묶어 안 보이는 묶음은 그리지 않는다
  for (let a = 0; a < N; a += step) {
    const n = Math.min(step, N - a), at = new Float32Array(n * 3), sz = new Float32Array(n * 2), ti = new Float32Array(n * 3), on = new Float32Array(n), id = new Float32Array(n);
    for (let j = 0; j < n; j++) {
      const i = a + j, p = place(i), s = size(i), up = B[i][K] > 0, t = up ? gold[i % 3] : flat[Math.floor(rnd(i + .2) * 5)];
      at.set([p.s * X, Y0 + p.r * RH, p.z], j * 3); sz.set(s, j * 2); ti.set([t.r, t.g, t.b], j * 3); on[j] = up ? 1 : 0; id[j] = i;
    }
    const g = new THREE.InstancedBufferGeometry();
    g.index = box.index; g.attributes.position = box.attributes.position; g.attributes.normal = box.attributes.normal;
    g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 3)); g.setAttribute('sz', new THREE.InstancedBufferAttribute(sz, 2));
    g.setAttribute('tint', new THREE.InstancedBufferAttribute(ti, 3)); g.setAttribute('on', new THREE.InstancedBufferAttribute(on, 1));
    g.setAttribute('idx', new THREE.InstancedBufferAttribute(id, 1));
    g.instanceCount = n;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.5, place(a).z - 3 * BW), 5);
    scene.add(new THREE.Mesh(g, mat));
  }

  const lam = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const add = (w, h, d, x, y, z, m) => { const e = new THREE.Mesh(box, m); e.scale.set(w, h, d); e.position.set(x, y, z); scene.add(e); return e; };
  const wood = lam('#c3cfd2'), top = Y0 + R * RH, bays = Math.round(LEN / BW);
  for (const s of [-1, 1]) {
    for (let r = 0; r <= R; r++) add(.24, .02, LEN, s * (X - .1), Y0 - .012 + r * RH, -LEN / 2, wood);
    add(.04, top, LEN, s * (X + .03), top / 2, -LEN / 2, lam('#a9babf'));
    add(.24, Y0, LEN, s * (X - .1), Y0 / 2 - .02, -LEN / 2, lam('#8fa3aa'));
  }
  const ups = new THREE.InstancedMesh(box, wood, (bays + 1) * 2), m4 = new THREE.Matrix4();
  for (let b = 0; b <= bays; b++) for (const s of [0, 1])
    ups.setMatrixAt(b * 2 + s, m4.makeScale(.25, top, .018).setPosition((s ? 1 : -1) * (X - .1), top / 2, -b * BW));
  ups.frustumCulled = false; scene.add(ups);
  add(9, .02, LEN + 24, 0, -.012, -LEN / 2, lam('#b9c6c9'));
  // 선형 점자블록
  const tc = document.createElement('canvas'); tc.width = tc.height = 128;
  const t2 = tc.getContext('2d'); t2.fillStyle = '#f2b900'; t2.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 4; i++) { t2.fillStyle = '#c99500'; t2.fillRect(13 + i * 30, 8, 14, 114); t2.fillStyle = '#ffd648'; t2.fillRect(11 + i * 30, 6, 12, 112); }
  const tx = new THREE.CanvasTexture(tc); tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1, Math.round((LEN + 12) / .5)); tx.anisotropy = 8;
  const lane = new THREE.Mesh(new THREE.PlaneBufferGeometry(.5, LEN + 12), new THREE.MeshBasicMaterial({ map: tx }));
  lane.rotation.x = -Math.PI / 2; lane.position.set(0, .004, -LEN / 2); scene.add(lane);
  for (let b = 0; b <= bays; b += 4) add(2 * X + .3, .12, .1, 0, top + .5, -b * BW, lam('#f4f8f8'));

  const signs = new THREE.Group(); scene.add(signs);
  // 분야 표지판: 1,100종이 넘는 분야만 건다 (나머지는 왼쪽 위 안내에 나온다)
  M.fields.forEach(([, n, k], f) => {
    if (n < 1100) return;
    const c = document.createElement('canvas'); c.width = 640; c.height = 200;
    const g = c.getContext('2d'); g.fillStyle = '#24434f'; g.fillRect(0, 0, 640, 200); g.fillStyle = '#fff';
    const font = '"IBM Plex Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', name = fname(f);
    let px = 74; do g.font = `700 ${px}px ${font}`; while (g.measureText(name).width > 590 && (px -= 4) > 24);
    g.fillText(name, 26, 92); g.font = `400 44px ${font}`; g.fillText(`${num(n)}종 중 ${num(k)}종`, 26, 160);
    const m = new THREE.Mesh(new THREE.PlaneBufferGeometry(1.28, .4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
    m.position.set(f % 2 ? 1.1 : -1.1, 3.15, place(start[f]).z); signs.add(m);
  });

  const mark = add(1, 1, 1, 0, -9, 0, new THREE.MeshBasicMaterial({ color: '#e8402a' }));
  let z = -3, yaw = -.3, pitch = .04, tz = null, tyaw = null, thide = 0, moving = 0, turning = 0, auto = false, film = false, seen = true, picked = -1, dirty = true, last = 0, over = null;
  const far = -(LEN - 1.5), near = -1.6;
  const clampZ = v => Math.max(far, Math.min(near, v));

  function hit(ex, ey) {
    const r = cv.getBoundingClientRect(), v = new THREE.Vector3((ex - r.left) / r.width * 2 - 1, 1 - (ey - r.top) / r.height * 2, .5).unproject(cam).sub(cam.position);
    const s = v.x > 0 ? 1 : -1;
    for (const up of [true, false]) {
      if (!up && thide) break;
      const t = (s * (X - D - (up ? PUSH : 0)) - cam.position.x) / v.x, y = cam.position.y + v.y * t - Y0, q = -(cam.position.z + v.z * t);
      const row = Math.floor(y / RH), bay = Math.floor(q / BW), c = Math.round((q - bay * BW - .03) / P);
      if (!(t > 0) || t * v.length() > 14 || row < 0 || row >= R || bay < 0 || c < 0 || c >= BAY) continue;
      const i = (bay * BAY + c) * 2 * R + row * 2 + (s > 0 ? 1 : 0);
      if (i < N && (B[i][K] > 0) === up && y - row * RH < size(i)[1]) return i;
    }
    return -1;
  }
  function show(i) {
    picked = i; dirty = true;
    if (i < 0) { mark.position.y = -9; fieldNow = -1; return; }
    const b = B[i], p = place(i), s = size(i), up = b[K] > 0, w = D + (up ? PUSH : 0) + .05;
    mark.scale.set(w, s[1] + .006, s[0] + .004); mark.position.set(p.s * (X - w / 2), Y0 + p.r * RH + s[1] / 2, p.z);
    cap.className = up ? 'on' : '';
    cap.replaceChildren(el('b', b[A] === 3 ? '성인 대상 도서' : b[T]), document.createTextNode(`${b[A] === 3 ? '' : b[W] + ' / '}${fname(b[F])} / ${up ? '대체자료: ' + made(b) : '2022년 대체자료 목록에 없음'}`));
  }
  let fieldNow = -1;
  function where() {
    if (picked >= 0) return;
    const d = Math.max(0, -z + (Math.abs(yaw) < .8 ? 1.5 : 0)), i = Math.min(N - 1, Math.floor(d / BW * BAY) * 2 * R);
    if (B[i][F] === fieldNow) return;
    fieldNow = B[i][F]; const [, n, k] = M.fields[fieldNow];
    cap.className = ''; cap.replaceChildren(el('b', fname(fieldNow)), document.createTextNode(`${num(n)}종 중 볼록한 책 ${num(k)}종 (${pct(k, n)})`));
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!seen || film) return;
    const speed = moving ? moving * 5 : auto ? 1.3 : 0;
    if (speed) { z = clampZ(z - speed * dt); tz = null; dirty = true; if (auto && z === far) setAuto(false); }
    if (turning) { yaw -= turning * 1.4 * dt; tyaw = null; dirty = true; }
    const ease = still ? 1 : 1 - Math.exp(-5 * dt);
    if (tz !== null) { z += (tz - z) * ease; if (Math.abs(tz - z) < .003) { z = tz; tz = null; } dirty = true; }
    if (tyaw !== null) { yaw += (tyaw - yaw) * ease; pitch += (.04 - pitch) * ease; if (Math.abs(tyaw - yaw) < .002) { yaw = tyaw; tyaw = null; } dirty = true; }
    const h = mat.uniforms.hide; if (h.value !== thide) { h.value += (thide - h.value) * ease; if (Math.abs(thide - h.value) < .01) h.value = thide; dirty = true; }
    if (!dirty) return; dirty = false;
    cam.position.set(0, 1.75, z); cam.rotation.set(pitch, yaw, 0, 'YXZ');
    if (over) { cam.updateMatrixWorld(); show(hit(over[0], over[1])); over = null; dirty = false; }
    where(); renderer.render(scene, cam);
    if (document.activeElement !== $('pos')) $('pos').value = Math.round((near - z) / (near - far) * 1000);
  }
  const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 76 : 62; cam.updateProjectionMatrix(); dirty = true; };
  const sizeObs = new ResizeObserver(fit); sizeObs.observe(stage); fit();
  const seeObs = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; dirty = true; }); seeObs.observe(stage);

  let drag = null;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw, pitch, far: 0 }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!drag) { if (e.pointerType === 'mouse') { over = [e.clientX, e.clientY]; dirty = true; } return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(dx, dy));
    if (drag.far > 5) { yaw = drag.yaw + dx * .004; pitch = Math.max(-.7, Math.min(.8, drag.pitch + dy * .003)); tyaw = null; if (picked >= 0) show(-1); dirty = true; }
  });
  cv.addEventListener('pointerup', e => { if (drag && drag.far <= 5) show(hit(e.clientX, e.clientY)); drag = null; });
  cv.addEventListener('pointercancel', () => { drag = null; });
  cv.addEventListener('pointerleave', e => { if (!drag && e.pointerType === 'mouse') { over = null; show(-1); } });
  const go = v => { moving = v; if (v) { setAuto(false); show(-1); } };
  function setAuto(v) { auto = v; $('walk').setAttribute('aria-pressed', v); dirty = true; if (v) { show(-1); if (z === far) z = near; } }
  const keys = { ArrowUp: [1, 0], w: [1, 0], ArrowDown: [-1, 0], s: [-1, 0], ArrowLeft: [0, -1], a: [0, -1], ArrowRight: [0, 1], d: [0, 1] };
  cv.addEventListener('keydown', e => { const k = keys[e.key]; if (!k || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (k[0]) go(k[0]); if (k[1]) turning = k[1]; });
  cv.addEventListener('keyup', e => { const k = keys[e.key]; if (k) { if (k[0]) moving = 0; if (k[1]) turning = 0; } });
  cv.addEventListener('blur', () => { moving = turning = 0; });
  for (const [id, v] of [['fwd', 1], ['back', -1]]) {
    // 누르고 있으면 계속 걷고, 짧게 누르거나 키보드로 누르면 한 걸음 간다
    $(id).addEventListener('pointerdown', () => go(v));
    $(id).addEventListener('click', () => { setAuto(false); show(-1); moving = 0; tz = clampZ(z - v * 1.2); });
    for (const t of ['pointerup', 'pointerleave', 'pointercancel']) $(id).addEventListener(t, () => { moving = 0; });
  }
  $('walk').onclick = () => setAuto(!auto);
  $('left').onclick = () => { show(-1); tyaw = Math.PI / 2; }; $('right').onclick = () => { show(-1); tyaw = -Math.PI / 2; }; $('mid').onclick = () => { show(-1); tyaw = 0; };
  $('only').onclick = e => { thide = thide ? 0 : 1; e.currentTarget.setAttribute('aria-pressed', !!thide); show(-1); };
  $('pos').oninput = e => { setAuto(false); show(-1); tz = near - e.target.value / 1000 * (near - far); };
  requestAnimationFrame(t => { last = t; frame(t); });
  // 영상 촬영용(film/render.js): 시점과 책 상태를 직접 정해 한 장면을 그린다
  const shoot = o => {
    film = true; const u = mat.uniforms;
    u.hide.value = o.hide || 0; u.front.value = o.front ?? 1e4;
    if (o.field == null) u.focus.value.set(0, 1e6, 0); else u.focus.value.set(start[o.field], start[o.field] + M.fields[o.field][1], o.dim);
    signs.visible = !!o.signs; mark.position.y = -9;
    cam.position.set(0, o.y ?? 1.75, o.z); cam.rotation.set(o.pitch || 0, o.yaw || 0, 0, 'YXZ'); cam.fov = o.fov || 55; cam.updateProjectionMatrix();
    renderer.render(scene, cam);
  };
  const middle = f => place(start[f] + (M.fields[f][1] >> 1)).z;
  return { shoot, middle, length: LEN, field(f) { setAuto(false); show(-1); tz = clampZ(place(start[f]).z - .6); tyaw = -Math.PI / 2; stage.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' }); } };
}
try { hall = window.hall = buildHall(); } catch (err) {
  console.error(err);
  $('cap').replaceChildren(el('b', '이 기기에서는 3D 서가를 그릴 수 없습니다'), document.createTextNode('아래 검색과 분야별 목록은 그대로 쓸 수 있습니다.'));
  $('ctl').hidden = $('go').hidden = true; $('ctl').style.display = 'none';
}

/* ---------- 소리로 듣기 ---------- */
if ('speechSynthesis' in window) {
  const b = $('say'); b.hidden = false; $('ctl').style.display === 'none' && b.remove();
  b.onclick = () => {
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); b.textContent = '소리로 듣기'; return; }
    const u = new SpeechSynthesisUtterance([...document.querySelectorAll('h1,.head p,h2,h2+p')].map(e => e.textContent).join('. '));
    u.lang = 'ko-KR'; u.onend = u.onerror = () => { b.textContent = '소리로 듣기'; }; speechSynthesis.speak(u); b.textContent = '그만 듣기';
  };
}

/* ---------- 내 책장 ---------- */
const norm = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
let index = null, mine = [];
const key = b => [b[T], b[W], b[E]].join('|');
const kind = b => b[E] ? '전자책' : '종이책';
function search(q) {
  index = index || B.map(b => [norm(b[T]), norm(b[W])]);
  const s = norm(q), out = [], seen = new Set(); if (!s) return out;
  for (let i = 0; i < N; i++) {
    const [t, w] = index[i], rank = t === s ? 0 : t.startsWith(s) ? 1 : t.includes(s) ? 2 : w.includes(s) ? 3 : 9;
    if (rank < 9 && B[i][A] !== 3) out.push([rank, t.length, i]);
  }
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).map(x => B[x[2]]).filter(b => !seen.has(key(b)) && seen.add(key(b))).slice(0, 8);
}
function drawShelf() {
  $('shelf').replaceChildren(...mine.map(b => {
    const li = el('li', null, b[K] ? 'on' : ''), x = el('button', '빼기'); x.setAttribute('aria-label', b[T] + ' 빼기');
    x.onclick = () => { mine = mine.filter(m => m !== b); drawShelf(); };
    li.append(el('b', b[T]), el('span', `${kind(b)}, ${b[K] ? made(b) + ' 있음' : '목록에 없음'}`), x); return li;
  }));
  const k = mine.filter(b => b[K]).length;
  $('tally').textContent = mine.length ? `${mine.length}권 중 ${k}권이 볼록합니다` : '책장이 비었습니다. 위에서 책을 찾아 꽂아 보세요.';
}
let timer;
$('q').addEventListener('input', e => { clearTimeout(timer); timer = setTimeout(() => {
  const q = e.target.value, r = search(q);
  $('hits').replaceChildren(...(r.length || !norm(q) ? r.map(b => {
    const li = el('li'), x = el('button', `${b[T]} (${b[W]}, ${kind(b)})`);
    x.onclick = () => { if (!mine.some(m => key(m) === key(b))) mine.push(b); $('q').value = ''; $('hits').replaceChildren(); drawShelf(); $('q').focus(); };
    li.append(x); return li;
  }) : [el('p', '2022년에 나온 책 중에서 찾지 못했습니다. 제목의 일부만 넣어 보세요.')]));
}, 150); });
$('clear').onclick = () => { mine = []; drawShelf(); };
for (const [t, w] of [['하얼빈', '김훈'], ['불편한 편의점 2', '김호연'], ['흔한남매 11', '백난도'], ['정보처리기사 필기', '강윤석'], ['슬램덩크 20', '정상웅언']]) {
  const b = B.find(b => b[T] === t && b[W] === w && !b[E]); if (b) mine.push(b);
}
drawShelf();

/* ---------- 분야별 비율과 후보 목록 ---------- */
const big = M.fields.map((f, i) => ({ i, n: f[1], k: f[2], r: f[2] / f[1] })).filter(f => f.n >= 500 && M.fields[f.i][0] !== '분야 없음').sort((a, b) => b.r - a.r);
const max = big[0].r; let sel = M.fields.findIndex(f => f[0].startsWith('전기공학')), offset = 0, pool = [];
$('fields').append(...big.map(f => {
  const li = el('li'), x = el('button'), t = el('span', null, 't'), i = el('i'); i.style.width = f.r / max * 100 + '%'; t.append(i);
  x.dataset.f = f.i; x.title = `${num(f.n)}종 중 ${num(f.k)}종`; x.append(el('span', fname(f.i)), t, el('span', (f.r * 100).toFixed(1) + '%', 'n'));
  x.onclick = () => { sel = f.i; offset = 0; drawTodo(); }; li.append(x); return li;
}));
function drawTodo() {
  document.querySelectorAll('#fields button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.f === sel));
  const [, n, k] = M.fields[sel], a = +$('aud').value;
  pool = B.slice(start[sel], start[sel] + n).filter(b => !b[K] && b[A] !== 3 && (a < 0 || b[A] === a));
  $('ft').textContent = `${fname(sel)}, 아직 볼록하지 않은 책`;
  $('fd').textContent = `${num(n)}종 중 ${num(k)}종만 만들어졌습니다. 아래는 다음에 만들 책을 고를 때 쓸 수 있는 후보 ${num(pool.length)}종의 일부입니다.`;
  $('todo').replaceChildren(...pool.slice(offset, offset + 8).map(b => { const li = el('li', b[T]); li.append(el('small', [b[W], kind(b), b[I] && 'ISBN ' + b[I]].filter(Boolean).join(', '))); return li; }));
  $('more').disabled = pool.length <= 8; $('copy').disabled = !pool.length; $('msg').textContent = '';
}
$('aud').onchange = () => { offset = 0; drawTodo(); };
$('more').onclick = () => { offset = offset + 8 < pool.length ? offset + 8 : 0; drawTodo(); };
$('copy').onclick = async () => {
  const text = ['제목\t저자\tISBN\t형태', ...pool.map(b => [b[T], b[W], b[I], kind(b)].join('\t'))].join('\n');
  try { await navigator.clipboard.writeText(text); $('msg').textContent = `${num(pool.length)}종을 복사했습니다. 엑셀에 붙여 넣을 수 있습니다.`; }
  catch { $('msg').textContent = '브라우저가 복사를 막았습니다. 주소창의 권한 설정에서 클립보드를 허용해 주세요.'; }
};
$('go').onclick = () => hall && hall.field(sel);
drawTodo();

/* ---------- 원본 발행년과 형태 ---------- */
const Y = M.alt_orig_year, sum = (a, b) => Object.entries(Y).reduce((s, [y, n]) => s + (y >= a && y <= b ? n : 0), 0);
const groups = [['2022', 2022, 2022], ['2021', 2021, 2021], ['2020', 2020, 2020], ['2019', 2019, 2019], ['2018', 2018, 2018], ['2013~17', 2013, 2017], ['2003~12', 2003, 2012], ['2002 이전', 0, 2002]].map(([l, a, b]) => [l, sum(a, b)]);
const top = Math.max(...groups.map(g => g[1]));
$('years').append(...groups.map(([l, n]) => { const li = el('li'), i = el('i'); i.style.height = n / top * 220 + 'px'; li.append(el('span', num(n)), i, el('span', l)); return li; }));
const fm = M.alt_format, dot = fm['tactile text'] + fm['tactile notated music'];
for (const [l, n] of [['전자자료', fm.text], ['녹음자료', fm['spoken word']], ['점자자료(점자악보 포함)', dot]]) {
  const dd = el('dd'), t = el('span', null, 't'), i = el('i'); i.style.width = n / M.alt_total * 100 + '%'; t.append(i);
  dd.append(t, el('span', `${num(n)}건, ${pct(n, M.alt_total)}`)); $('forms').append(el('dt', l), dd);
}
const m = M.match;
$('m1').textContent = num(m.alt_2022); $('m2').textContent = num(m.isbn); $('m3').textContent = (m.title_precision * 100).toFixed(1) + '%'; $('m4').textContent = (m.title_recall * 100).toFixed(1) + '%';
$('m6').textContent = num(M.alt_total - sum(0, 2022));
$('m5').textContent = `${num(M.any_edition)}종(${pct(M.any_edition, N)})`;
}
