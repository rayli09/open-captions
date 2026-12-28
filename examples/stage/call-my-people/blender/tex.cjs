// draws the calendar pages, the stamps and the two name plates: node tex.cjs
const { chromium } = require('./browser.cjs'), fs = require('fs'), path = require('path');
const OURS = '#2348c9', THEIRS = '#d9361f', INK = '#1d1b2e', PAPER = '#fffaf0';
// What is asked and what is in the way. main.py puts them on the table by these names.
const DAYS = { tue: ['Tuesday', 14], wed: ['Wednesday', 15], thu: ['Thursday', 16], fri: ['Friday', 17], mon: ['Monday', 20] };
const NOS = { dentist: 'Dentist', yoga: 'Yoga', kids: 'Kids', no: 'No' };
const PLATES = { ours: ['My people', OURS], theirs: ['Dana’s people', THEIRS] };
const font = fs.readFileSync(path.join(__dirname, '../assets/fonts/urbanist.woff2')).toString('base64');
const css = `<style>@font-face{font-family:U;font-weight:100 900;src:url(data:font/woff2;base64,${font})}*{margin:0;box-sizing:border-box}body{font-family:U;font-weight:800;color:${INK};background:${PAPER};text-align:center;overflow:hidden}</style>`;
const day = ([name, n], color, time) => `${css}<div style="background:${color};color:#fff;height:172px;font-size:${name.length > 8 ? 104 : 116}px;line-height:166px;letter-spacing:-.02em">${name}</div><div style="font-size:${time ? 330 : 420}px;line-height:${time ? 330 : 440}px;letter-spacing:-.05em;margin-top:${time ? 8 : 6}px">${n}</div>${time ? `<div style="font-size:112px;line-height:100px;letter-spacing:-.03em;color:${color}">12:30</div>` : ''}`;
const stamp = (word) => `${css}<body style="background:${THEIRS};color:#fff"><div style="position:absolute;inset:14px;border:12px solid #fff;border-radius:22px"></div><div style="font-size:${Math.min(190, 1080 / word.length)}px;line-height:236px;letter-spacing:-.01em">${word}</div>`;
const plate = ([words, color]) => `${css}<body style="color:${color}"><div style="font-size:150px;line-height:212px;letter-spacing:-.03em">${words}</div>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 760, height: 640 } }); fs.mkdirSync(path.join(__dirname, 'tex'), { recursive: true });
  const shot = async (name, html, width, height) => { await p.setViewportSize({ width, height }); await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(__dirname, 'tex', name + '.jpg'), type: 'jpeg', quality: 90 }); };
  for (const [k, d] of Object.entries(DAYS)) await shot(k, day(d, OURS), 760, 640);
  await shot('lunch', day(DAYS.thu, '#1f7a4d', true), 760, 640);
  for (const [k, w] of Object.entries(NOS)) await shot(k, stamp(w), 760, 240);
  for (const [k, w] of Object.entries(PLATES)) await shot('plate-' + k, plate(w), 1100, 220);
  await b.close();
})();
