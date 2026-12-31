// 볼록한 책 영상 렌더러. 사용법: node render.js <출력폴더> <시작프레임> <끝프레임> [간격]
// 필요: playwright(Chromium). 프레임을 만든 뒤 build.sh가 ffmpeg으로 합친다.
const { chromium } = require('playwright'), path = require('path');
const [out, from, to, step = 1] = process.argv.slice(2);
const FPS = 30;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, colorScheme: 'light' });
  p.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => window.hall, null, { timeout: 60000 });
  await p.addStyleTag({ path: path.join(__dirname, 'film.css') });
  // 점으로 글자를 채우기 전에 글꼴이 먼저 있어야 한다
  await p.evaluate(() => Promise.all([600, 700].map(w => document.fonts.load(w + ' 40px "IBM Plex Sans KR"', '볼록한책0123456789%,.'))).then(() => document.fonts.ready));
  await p.addScriptTag({ path: path.join(__dirname, 'data.js') });
  await p.addScriptTag({ path: path.join(__dirname, 'film.js') });
  await p.waitForTimeout(500);
  for (let f = +from; f < +to; f += +step) {
    await p.evaluate(t => window.film(t), f / FPS);
    await p.screenshot({ path: `${out}/${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93 });
  }
  await b.close();
})();
