// 장면을 시간표대로 이어 붙인다. window.film(초)를 부르면 그 순간의 화면이 그려진다
import { THREE, clamp, io, C } from './lib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { numberScene, mapScene, nightMap, paperScene } from './scenes1.js';
import { cityScene, quizScene, yearScene, formScene, makerScene, titleScene } from './scenes2.js';

// [시작 초, 장면, 들어오는 모양]. music.py의 CUTS와 맞춘다
const PLAN = [[0, numberScene, ''], [7, mapScene, 'circle'], [20, paperScene, 'up'], [28, cityScene, 'slant'], [45, nightMap, 'circle'], [50, quizScene, 'left'], [57, yearScene, 'up'], [65, formScene, 'slant'], [72, makerScene, 'down'], [78, titleScene, 'circle']], END = 90;
const W = 1920, H = 1080, TR = .5; // 전환에 걸리는 시간
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H); R.shadowMap.enabled = true;
const view = document.getElementById('view'), cx = view.getContext('2d'), ov = document.getElementById('ov');
let comp, rp, bloom; const cache = new Map();
const scene = i => { if (!cache.has(i)) cache.set(i, PLAN[i][1]()); return cache.get(i); };
function draw(s) {
  if (!(s.bloom > .01)) { R.render(s, s.cam); return; }
  if (!comp) { comp = new EffectComposer(R, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 })); rp = new RenderPass(s, s.cam); bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 1, .55, .8); comp.addPass(rp); comp.addPass(bloom); comp.addPass(new OutputPass()); }
  rp.scene = s; rp.camera = s.cam; bloom.strength = s.bloom; comp.render();
}
const clip = { circle: k => `circle(${k * 1130}px at 50% 50%)`, up: k => `inset(${(1 - k) * 100}% 0 0 0)`, down: k => `inset(0 0 ${(1 - k) * 100}% 0)`, left: k => `inset(0 0 0 ${(1 - k) * 100}%)`, slant: k => `polygon(0 0,${k * 140}% 0,${k * 140 - 40}% 100%,0 100%)` };
function mask(kind, k) {
  cx.beginPath();
  if (kind === 'circle') cx.arc(W / 2, H / 2, k * 1130, 0, 7); else if (kind === 'up') cx.rect(0, H * (1 - k), W, H); else if (kind === 'down') cx.rect(0, 0, W, H * k); else if (kind === 'left') cx.rect(W * (1 - k), 0, W, H);
  else { cx.moveTo(0, 0); cx.lineTo(W * k * 1.4, 0); cx.lineTo(W * (k * 1.4 - .4), H); cx.lineTo(0, H); } cx.clip();
}
window.film = t => {
  let i = PLAN.length - 1; while (i && t < PLAN[i][0]) i--;
  const u = t - PLAN[i][0], over = i && u < TR, k = io(u / TR); let h = '';
  if (over) { const p = scene(i - 1); h += `<div class="s" style="opacity:${clamp(1 - u / .12)}">${p.run(t - PLAN[i - 1][0])}</div>`; draw(p); cx.drawImage(R.domElement, 0, 0); }
  const s = scene(i), html = s.run(u); draw(s); cx.save(); if (over) mask(PLAN[i][2], k); cx.drawImage(R.domElement, 0, 0); cx.restore();
  ov.innerHTML = over ? h + `<div class="s" style="clip-path:${clip[PLAN[i][2]](k)}">${html}</div>` : `<div class="s">${html}</div>`;
};
window.FILM_END = END;
