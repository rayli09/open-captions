// The words and cards of a page alone, as transparent PNGs, to lay over pictures from another renderer.
//   node words.cjs PAGE_DIR OUT_DIR FIRST END [FPS]
// EDGE=-66,86,-56,61 leaves out the letters and names that lie off the model (x from, to, z from, to).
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
  if (process.env.EDGE) { // two loops of the page's film.js draw them, and each gets the same question first
    const [a, b, c, d] = process.env.EDGE.split(',').map(Number), off = `if (p.x <= ${a} || p.x >= ${b} || p.z <= ${c} || p.z >= ${d}) continue;`;
    let code = fs.readFileSync(path.join(page, 'js/film.js'), 'utf8');
    for (const [from, to] of [['n.dir * LANE), q = see(', `n.dir * LANE); ${off} const q = see(`], ['of l.stops) { const q = see', `of l.stops) { ${off} const q = see`]]) {
      if (!code.includes(from)) throw new Error(`film.js no longer holds "${from}"`);
      code = code.replace(from, to);
    }
    await p.route('**/js/film.js', r => r.fulfill({ contentType: 'text/javascript', body: code }));
  }
  await p.goto('file://' + path.resolve(page, 'index.html'));
  await p.waitForFunction('window.__draw');
  fs.mkdirSync(out, { recursive: true });
  for (let f = +first; f < +end; f++) {
    const url = await p.evaluate(`(async()=>{await __draw(${f}/${fps});return film.toDataURL('image/png')})()`);
    fs.writeFileSync(path.join(out, String(f).padStart(4, '0') + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  await browser.close();
})();
