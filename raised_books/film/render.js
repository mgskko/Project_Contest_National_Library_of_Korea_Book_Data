// 프레임을 이미지로 저장한다. 사용법: node render.js <출력폴더> <프레임 또는 시작-끝> ...
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const [out, ...jobs] = process.argv.slice(2), FPS = 30;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const bad = m => { console.error(m); process.exitCode = 1; };
  p.on('pageerror', e => bad(e.stack)); p.on('console', m => { if (m.type() === 'error') bad(m.text()); });
  await p.goto('file://' + path.join(__dirname, 'film.html'));
  await p.waitForFunction(() => window.film, null, { timeout: 60000 });
  for (const j of jobs) {
    const [a, z = +a + 1] = j.split('-').map(Number);
    for (let f = a; f < z; f++) {
      const file = `${out}/${String(f).padStart(5, '0')}.jpg`; if (fs.existsSync(file)) continue; // 끊겨도 이어서 그린다
      const t0 = Date.now(); await p.evaluate(t => window.film(t), f / FPS);
      await p.screenshot({ path: file, type: 'jpeg', quality: 93 }); if (process.env.TIME) console.log(f, Date.now() - t0);
    }
  }
  await b.close();
})();
