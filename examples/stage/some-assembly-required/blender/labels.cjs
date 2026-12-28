// node labels.cjs (needs Playwright): draws the box labels and the tablet's screens as pictures into tex/, for main.py
const { chromium } = require('playwright'), fs = require('fs');
const font = fs.readFileSync(`${__dirname}/../assets/fonts/rubik.woff2`).toString('base64');
const css = `<style>@font-face{font-family:R;src:url(data:font/woff2;base64,${font});font-weight:300 900}*{margin:0;box-sizing:border-box}body{font-family:R;background:transparent;width:1400px;height:900px;position:relative;overflow:hidden}svg{overflow:visible}</style>`;
// a small line-drawing kit: boxes seen from above at an angle
const pt = (x, y, z) => [(x - y) * .866, (x + y) * .5 - z];
const poly = (a, f = 'none') => `<path d="M${a.map((p) => pt(...p).map((v) => v.toFixed(1)).join(' ')).join('L')}Z" fill="${f}"/>`;
const cube = (x, y, z, w, d, h, f = 'none') => poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], f) + poly([[x, y + d, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z]], f) + poly([[x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x + w, y, z]], f);
const icons = {
  LOGIN: '<circle cx="-60" cy="0" r="52"/><circle cx="-60" cy="0" r="18"/><path d="M-8-14H150V14H120V44H92V14H-8"/>', BILLING: '<path d="M-90-120H90V120L60 96 30 120 0 96-30 120-60 96-90 120ZM-50-70H50M-50-25H50M-50 20H10"/>',
  WEBHOOKS: '<circle cx="0" cy="-90" r="30"/><circle cx="-95" cy="80" r="30"/><circle cx="95" cy="80" r="30"/><path d="M-16-62L-78 54M16-62L78 54M-64 80H64"/>', REFUNDS: '<path d="M70-70A100 100 0 1 0 100 20M70-70V-130M70-70H10M-20-20H30M-20 20H30"/>',
  MIGRATION: cube(-130, -50, 0, 90, 90, 90) + '<path d="M10 20H90M62-8L90 20 62 48"/>' + `<g transform="translate(150 0) scale(.8)">${cube(-45, -45, 0, 90, 90, 90)}</g>`, SEARCH: '<circle cx="-20" cy="-20" r="80"/><path d="M38 38L120 120"/>',
  EMAILS: '<path d="M-130-85H130V85H-130ZM-130-85L0 20 130-85"/>', TAX: '<path d="M-90 100L90-100"/><circle cx="-60" cy="-60" r="38"/><circle cx="60" cy="60" r="38"/>', ROLES: '<circle cx="-60" cy="-50" r="40"/><path d="M-130 90C-130 0 10 0 10 90Z"/><circle cx="80" cy="-30" r="32"/><path d="M40 90C40 20 145 20 145 90Z"/>',
  EXPORT: '<path d="M-70-30H-110V110H110V-30H70M0 50V-120M-45-75L0-120 45-75"/>',
  SYNC: cube(-150, -110, 90, 70, 70, 60) + cube(-150, -110, 0, 70, 70, 90) + '<path d="M-22-128L150-30M-38-108L134-10"/>' + cube(70, -110, 0, 70, 70, 46) + '<path d="M96 58L-60 118M108 76L-48 136"/><path d="M-130 118L-90 98-52 118-92 140Z"/>' };
const lift = '<circle cx="-30" cy="-34" r="11"/><path d="M-30-20V14M-30-10L-6 0M-30 14L-42 44M-30 14L-18 44"/><circle cx="60" cy="-34" r="11"/><path d="M60-20V14M60-10L36 0M60 14L48 44M60 14L72 44"/><path d="M-6-12H36V12H-6Z"/>';
const label = (n, pcs) => `<div style="position:absolute;left:70px;top:44px;font-weight:900;font-size:${n.length > 7 ? 170 : 220}px;letter-spacing:-6px;color:#17171a">${n}</div>${n === 'SYNC' ? '<div style="position:absolute;left:84px;top:300px;font-weight:600;font-size:64px;color:#17171a">Your shop to your books</div>' : ''}
  <svg style="position:absolute;left:${n === "SYNC" ? 1040 : n === "MIGRATION" ? 1010 : 1130}px;top:${n === "SYNC" ? 470 : 560}px" width="1" height="1"><g transform="scale(1.55)" fill="none" stroke="#17171a" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">${icons[n]}</g></svg>
  <svg style="position:absolute;left:150px;top:760px" width="1" height="1"><g transform="scale(1.7)" fill="none" stroke="#17171a" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">${lift}</g></svg>
  <div style="position:absolute;left:310px;top:700px;font-weight:800;font-size:92px;color:#17171a">${pcs} pieces</div>`;
const Y = '#ffcf33';
const drawing = { find: cube(-50, -50, 0, 100, 100, 100), sort: [0, 1, 2, 3].map((i) => [0, 1, 2].map((j) => cube(-190 + i * 95, -140 + j * 95, 0, 62, 62, [14, 40, 24][j], j === 1 ? Y : '#fff')).join('')).join(''),
  shop: cube(-60, -60, 0, 120, 120, 80, '#fff') + cube(-60, -60, 80, 120, 120, 80, '#fff') + cube(-60, -60, 180, 120, 120, 110, Y) + '<path d="M0-330V-250M-22-272L0-250 22-272"/>',
  ramp: cube(-220, -40, 0, 80, 80, 150, '#fff') + cube(140, -40, 0, 80, 80, 90, '#fff') + `<path d="M-190-240L200-10 160 14-230-216Z" fill="${Y}"/><path d="M-200-226L186 2"/>`,
  bowl: cube(-60, -60, 0, 120, 120, 90, '#fff') + `<path d="M-170-150C-170 0 170 0 170-150Z" fill="${Y}"/><ellipse cx="0" cy="-150" rx="170" ry="60" fill="#fff"/><path d="M100-150C60-110-80-120-60-150 0-180 60-160 20-146"/>`,
  turn: cube(-60, -60, 0, 120, 120, 60, '#fff') + `<path d="M150-120C-190-190-190 40 130 60L140 18C-90 0-90-120 140-78Z" fill="${Y}"/>`,
  book: `<path d="M0-60C-60-110-150-100-210-70V80C-150 50-60 40 0 90 60 40 150 50 210 80V-70C150-100 60-110 0-60Z" fill="${Y}"/><path d="M0-60V90M50-40C90-60 140-60 180-44M50 0C90-20 140-20 180-4"/>`, done: `<circle r="150" fill="${Y}"/><path d="M-70 0L-15 55 80-50" stroke-width="26"/>` };
const screen = (n, title, d, of = 12) => `<div style="position:absolute;inset:0;background:#fbfaf5"></div><div style="position:absolute;left:60px;top:50px;font-weight:900;font-size:${n ? 210 : 100}px;line-height:1;color:#17171a">${n || 'Stepwise'}</div>${n ? `<div style="position:absolute;right:60px;top:80px;font-weight:600;font-size:60px;color:#8b877b">of ${of}</div>` : ''}
  <svg style="position:absolute;left:450px;top:600px" width="1" height="1"><g transform="scale(${d === "ramp" ? 1.25 : 1.5})" fill="none" stroke="#17171a" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">${drawing[d]}</g></svg>
  <div style="position:absolute;left:60px;right:50px;top:960px;font-weight:800;font-size:96px;line-height:1.05;color:#17171a">${title}</div>`;
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const L = { LOGIN: '340', BILLING: '912', WEBHOOKS: '460', REFUNDS: '275', MIGRATION: '3,000', SEARCH: '518', EMAILS: '640', TAX: '7,777', ROLES: '386', EXPORT: '204', SYNC: '1,204' };
  for (const [n, c] of Object.entries(L)) { await p.setContent(css + label(n, c)); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `${__dirname}/tex/${n}.png`, omitBackground: true }); }
  await p.setViewportSize({ width: 900, height: 1260 });
  const S = [['s0', '', 'Connect my shop to my books', 'find'], ['s1', 1, 'Sort the pieces.', 'sort'], ['s2', 2, 'Put the shop up high.', 'shop'], ['s3', 3, 'Add a way down.', 'ramp'], ['s4', 6, 'Tax goes round here.', 'bowl'], ['s5', 9, 'Refunds turn here.', 'turn'], ['s6', 12, 'Your books catch it all.', 'book'], ['s7', '', 'Done. Let an order go.', 'done']];
  for (const [f, n, t, d] of S) { await p.setContent(css + `<style>body{width:900px;height:1260px}</style>` + screen(n, t, d)); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `${__dirname}/tex/${f}.png` }); }
  // the manual that nobody reads
  await p.setContent(css + `<style>body{width:900px;height:1260px;background:#fff}</style><div style="position:absolute;left:70px;top:70px;font-weight:900;font-size:130px;line-height:.95;color:#17171a">Step 1<br>of 96</div><svg style="position:absolute;left:450px;top:760px" width="1" height="1"><g transform="scale(1.35)" fill="none" stroke="#17171a" stroke-width="6" stroke-linejoin="round">${icons.SYNC}</g></svg><div style="position:absolute;left:70px;top:1080px;font-weight:600;font-size:54px;color:#17171a">You will need: one engineer</div>`); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `${__dirname}/tex/manual.png` });
  await b.close(); })();
