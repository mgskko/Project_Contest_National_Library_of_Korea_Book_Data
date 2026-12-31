'use strict';
{
const M = window.META, H = window.hall, L = H.length, side = -Math.PI / 2;
const id = s => M.fields.findIndex(f => f[0].startsWith(s)), num = n => n.toLocaleString('ko-KR');
const FL = ['한국문학', '경제학', '의학', '기계공학', '전기공학'].map(id);
const box = document.createElement('div'); box.id = 'film'; document.body.append(box);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const io = t => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); }, at = (t, a, b) => io((t - a) / (b - a));
const show = (t, a, b) => Math.min(clamp((t - a) / .5), clamp((b - t) / .4)); // 자막이 나타나고 사라지는 정도
const line = (s, o) => o > 0 ? `<div id="line" style="opacity:${o}">${s}</div>` : '';
const big = (n, s, o) => o > 0 ? `<div id="num" style="opacity:${o}"><b>${n}</b><span>${s}</span></div>` : '';
const [total, on] = M.total, aud = Object.fromEntries(M.audience.map(a => [a[0], a]));
const pc = a => (a[2] / a[1] * 100).toFixed(1) + '%';

// 자막 (시작, 끝, 문장)
const CAP = window.CAP = [
  [1, 6.5, `2022년, 새 책 ${num(total)}종이 나왔습니다`],
  [7.2, 12.6, '한 권도 빼지 않고 꽂으면, 이런 복도가 됩니다'],
  [13.4, 18.2, '이 중 그해 장애인 대체자료로도 만들어진 책은 몇 종일까요?'],
  [27.8, 33.6, '나머지를 빼면, 책장은 거의 비어 있습니다'],
];
const FIELD0 = 34.5, STOP = 4;

function film(t) {
  let v, h = '';
  if (t < 7) v = { z: lerp(-6, -11, t / 7), yaw: side, front: -5, fov: 38 };
  else if (t < 20.5) { // 정면으로 돌아 복도를 걷다가, 노란 책이 앞에서부터 차례로 솟는다
    const k = at(t, 7, 10);
    v = { z: lerp(-11, -19, clamp((t - 7) / 13.5)), yaw: side * (1 - k), fov: lerp(38, 58, k), front: t < 18.4 ? -5 : 12 + (t - 18.4) * 26 };
    if (t < 18.4) v.front = -5;
  } else if (t < 27) {
    const k = at(t, 23, 26); v = { z: lerp(-19, -22, (t - 20.5) / 6.5), yaw: side * k, fov: lerp(58, 46, k), front: 12 + (t - 18.4) * 26 };
  } else if (t < FIELD0) {
    v = { z: lerp(-22, -23.5, (t - 27) / 7.5), yaw: side * (1 - at(t, 29.2, 31.6)), fov: lerp(46, 58, at(t, 29.2, 31.6)), hide: at(t, 27.6, 29) };
  } else if (t < FIELD0 + STOP * 5) { // 분야를 옮겨 다닌다
    const u = t - FIELD0, i = Math.min(4, Math.floor(u / STOP)), q = u - i * STOP, f = FL[i];
    const z = j => H.middle(FL[j]), k = at(q, 0, 1.3), from = i ? z(i - 1) : -23.5;
    v = { z: lerp(from, z(i), k) - (i < 4 ? q * .1 : 0), yaw: i ? side : side * at(q, 0, 1.3), fov: lerp(46, i === 4 ? 40 : 46, k), hide: i ? 0 : 1 - at(q, 0, 1), field: f, dim: .8 * at(q, 1, 1.6) };
    if (i === 0) v.fov = lerp(58, 46, k);
    const F = M.fields[f], o = show(q, 1.2, i === 4 ? 9 : STOP);
    h = i && q < 1.3 ? `<div style="inset:0;background:#dce6e8;opacity:${Math.sin(Math.PI * q / 1.3) ** .6}"></div>` : '';
    h += big(F[2] ? pc(F) : '0%', `${F[0].split(',')[0] === '전기공학' ? '전기·통신·전자공학' : F[0]} ${num(F[1])}종 중 ${num(F[2])}종`, o);
  } else v = { z: lerp(-30, -44, (t - 70) / 12), yaw: 0, signs: false, fov: 58 };
  H.shoot(v);

  if (t >= 20.6 && t < 27.6) h = big(num(on) + '종', `전체의 ${(on / total * 100).toFixed(1)}%, 100권 중 7권이 안 됩니다`, show(t, 21, 27.5));
  for (const [a, b, s] of CAP) h += line(s, show(t, a, b));

  if (t >= 54.5 && t < 70.4) {
    const inn = at(t, 54.5, 55.1), out = at(t, 69.9, 70.4), wipe = `transform:translateX(${(1 - inn) * 1920 - out * 1920}px)`;
    if (t < 62.3) {
      const B = [['하얼빈', '김훈', 1], ['불편한 편의점 2', '김호연', 1], ['흔한남매 11', '백난도', 0], ['정보처리기사 필기', '강윤석', 0], ['슬램덩크 20', '이노우에 다케히코', 0]];
      h += `<div id="card" style="${wipe}"><h2>같은 해에 나온 책도 이렇게 갈립니다</h2><div class="books">${B.map(([a, w, y], i) => {
        const k = at(t, 56.6 + i * .25, 57.3 + i * .25);
        return `<div class="${y && k > .3 ? 'on' : ''}" style="height:${540 + (y ? 120 * k : 0)}px"><b>${a}</b>${w}<span style="opacity:${k}">${y ? '대체자료 있음' : '2022년 목록에 없음'}</span></div>`;
      }).join('')}</div></div>`;
    } else {
      const R = [['한국문학', M.fields[FL[0]]], ['아동청소년 책', aud['아동청소년']], ['전문서', aud['전문']]], g = at(t, 62.8, 64.2);
      h += `<div id="card" style="${wipe}"><h2>배우고 일하는 데 필요한 책일수록 드뭅니다</h2><div class="rates" style="margin-top:150px">${R.map(([n, a]) =>
        `<div>${n}<u><i style="width:${a[2] / a[1] / .105 * 100 * g}%"></i></u><b>${pc(a)}</b></div>`).join('')}</div></div>`;
    }
  }
  if (t >= 72) h += `<div id="end" style="opacity:${at(t, 72, 73)}"><h1>볼록한 책</h1><p>모두가 같은 해에 같은 책을 읽을 수 있도록,<br>다음에 만들 책을 데이터로 찾습니다</p>
    <small>데이터: 국립중앙도서관 「대한민국 국가서지」 2022년 일반도서, 장애인대체자료<br>2022년 제작 목록 기준이며, 2023년 이후에 만든 대체자료는 들어 있지 않습니다<br>분석, 화면, 음악 제작에 생성형 AI를 사용했습니다</small></div>`;
  if (t > 81) h += `<div style="inset:0;background:#12242d;opacity:${clamp(t - 81)}"></div>`;
  if (t < .8) h += `<div style="inset:0;background:#12242d;opacity:${1 - t / .8}"></div>`;
  box.innerHTML = h;
}
window.film = film;
}
