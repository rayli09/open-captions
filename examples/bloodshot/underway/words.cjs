// The words and cards of a page alone, as transparent PNGs, to lay over pictures from another renderer.
//   node words.cjs PAGE_DIR OUT_DIR FIRST END [FPS]
// For a page that draws its WebGL city on one canvas and the words on another called `film`, as why-did-it-stop does.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [page, out, first, end, fps = 30] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.addInitScript(() => {
    window.stage = { draw: f => (window.__draw = f) };
    // The camera's sums are still needed to place the words, the city's picture isn't.
    WebGL2RenderingContext.prototype.drawArraysInstanced = function () {};
  });
  await p.goto('file://' + path.resolve(page, 'index.html'));
  await p.waitForFunction('window.__draw');
  fs.mkdirSync(out, { recursive: true });
  for (let f = +first; f < +end; f++) {
    const url = await p.evaluate(`(async()=>{await __draw(${f}/${fps});return film.toDataURL('image/png')})()`);
    fs.writeFileSync(path.join(out, String(f).padStart(4, '0') + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  await browser.close();
})();
