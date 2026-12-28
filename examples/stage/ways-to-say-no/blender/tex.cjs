// draws the six boards: 36 tiles each, with what is said on it. node tex.cjs
const { chromium } = require('./browser.cjs'), fs = require('fs'), path = require('path'), NO = JSON.parse(fs.readFileSync(path.join(__dirname, 'no.json')));
const font = fs.readFileSync(path.join(__dirname, '../assets/fonts/gabarito-700.ttf')).toString('base64');
(async () => {
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 2790, height: 1240 } }), dir = path.join(__dirname, 'tex'); fs.mkdirSync(dir, { recursive: true });
  for (const [name, { tone, words }] of Object.entries(NO)) {
    let tiles = ''; for (let r = 3; r >= 0; r--) for (let c = 0; c < 9; c++) tiles += `<div><span>${words[(r * 9 + c) % words.length]}</span></div>`; // the front row is the last in the picture
    await page.setContent(`<style>@font-face{font-family:G;src:url(data:font/ttf;base64,${font})}*{box-sizing:border-box;margin:0}body{background:${tone};display:grid;grid-template-columns:repeat(9,310px);grid-template-rows:repeat(4,310px)}div{margin:14px;border-radius:26px;background:#ffffff2e;display:flex;align-items:flex-end;justify-content:center;padding-bottom:12px}span{font:42px/38px G;color:#fff;text-align:center}</style>${tiles}`);
    await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: `${dir}/board_${name}.jpg`, type: 'jpeg', quality: 88 });
  }
  await b.close();
})();
