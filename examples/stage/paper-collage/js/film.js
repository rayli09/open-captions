const noise = (seed) => { const s = Math.sin(seed * 127.1 + 1.7) * 43758.5453; return s - Math.floor(s); };
const jitter = (seed, by) => (noise(seed) * 2 - 1) * by;
const all = (query) => [...document.querySelectorAll(query)];
const relief = Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 });
stage.shader(relief, `
    ${TOOLS}
    float worn = 0.;
    float tall(vec2 p) {
      vec2 q = p / vec2(210, 150) + 1.3 * vec2(noise(p / 170.), noise(p / 170. + 20.));
      float away = 2. * noise(q) - 1., high = 1.1 * fbm(p / 3.) + 2.3 * fbm(p / 11.) + 13. * pow(1.03 - sqrt(away * away + .012), 5.) * smoothstep(.3, .8, noise(p / 230. + 5.));
      for (int i = 0; i < 9; i++) {
        float n = float(i), a = 3.14 * hash(vec2(n, 3.)); vec2 at_ = vec2(1920, 1080) * vec2(hash(vec2(n, 1.)), hash(vec2(n, 2.))), o = p - at_;
        float d = dot(o, vec2(cos(a), sin(a))) + 9. * (noise(p / 60. + n) - .5), along = smoothstep(420., 120., abs(dot(o, vec2(-sin(a), cos(a)))));
        high += along * 5. * exp(-abs(d) / 26.); worn = max(worn, along * smoothstep(2., .2, abs(d)) * smoothstep(.35, .7, noise(p / 7.)));
      }
      return high;
    }
    void main() {
      vec2 p = at * vec2(1920, 1080); float slope = tall(p + vec2(2.2, 1.6)) - tall(p);
      colour = vec4(vec3(.5 + .085 * slope / (1. + .3 * abs(slope)) + .05 * (hash(p) - .5) + .11 * worn), 1);
    }`)({});
// A blob, for a page this size is too long for a data URL.
const grain = new Promise((done) => relief.toBlob(async (blob) => {
  const picture = Object.assign(new Image(), { src: URL.createObjectURL(blob) });
  await picture.decode();
  document.documentElement.style.setProperty("--grain", `url(${picture.src})`);
  done();
}));

// --- Letters cut from magazines.
const cuttings = [
  ["700 1em 'Bodoni 72'", "--red", "--cream", "--fade"], ["400 .94em Anton", "--cream", "--ink", "--back"],
  ["900 .86em Montserrat", "--yellow", "--ink", "--tint"], ["700 1em 'American Typewriter'", "--cream", "--navy", "--ruled"],
  ["700 .92em Futura", "--navy", "--yellow", "--fade"], ["700 1.02em Didot", "--pink", "--ink", "--tint"],
  ["400 .96em Anton", "--red", "--cream", "--back"], ["900 .84em Montserrat", "--cream", "--red", "--tint"],
  ["700 1.04em 'Bodoni 72'", "--ink", "--cream", "--fade"],
];
for (const word of all(".letters")) {
  const { first, at, over, fall } = word.dataset;
  word.innerHTML = [...word.textContent].map((letter, i, { length }) => {
    const [font, paper, ink, print] = cuttings[(+first + i) % cuttings.length];
    return `<b class="piece" data-at="${+at + over * i / length}" ${fall ? `data-fall="${fall}"` : ""} data-turn="${jitter(i + +first * 9, 6)}"
        style="top: ${jitter(i * 3 + +first, .05)}em; --paper: var(${print}), var(${paper}); color: var(${ink}); font: ${font}">${letter}</b>`;
  }).join("");
}

// --- Scissors. A piece without data-points is a crooked rectangle.
const wing = "10,250 60,150 170,60 320,12 470,0 412,64 446,86 372,132 398,160 318,190 336,222 250,234 258,268 170,262 168,296 80,284 20,300";
for (const el of all(".wing")) Object.assign(el.dataset, { points: wing, at: 1.3, fall: 3.42 });
const path = (points) => `polygon(${points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`)})`;
const tear = (points, depth, seed, n = seed * 500) => points.flatMap(([x, y], i) => {
  const [x2, y2] = points[(i + 1) % points.length], length = Math.hypot(x2 - x, y2 - y);
  return Array.from({ length: Math.ceil(length / 6) }, (_, k) => {
    const along = k * 6 / length;
    n++;
    // Ragged from step to step, and now and then the paper splits and bares its core.
    const split = noise(Math.floor(n / 9)) * (1 - n % 9 / 9) + noise(Math.floor(n / 9) + 1) * (n % 9 / 9);
    const inward = depth * (.2 + noise(n) * .4 + split ** 3 * 2.6);
    return [x + (x2 - x) * along - (y2 - y) / length * inward, y + (y2 - y) * along + (x2 - x) / length * inward];
  });
});
// Round is many short snips. A branch is snipped into a fringe, no two cuts as deep.
const disc = (size, snips) => Array.from({ length: snips }, (_, i) => {
  const turn = (i + jitter(i + snips, .3)) / snips * 2 * Math.PI, reach = size / 2 * (.97 + jitter(i * 3 + snips, .03));
  return [size / 2 + Math.cos(turn) * reach, size / 2 + Math.sin(turn) * reach];
});
const fir = (w, h, snips) => [[w * .5, 0], [w, h * .86], ...Array.from({ length: snips * 2 - 1 }, (_, i) => [w * (1 - (i + 1) / snips / 2), h * (i % 2 ? .93 + jitter(i + w, .06) : .72 + jitter(i + h, .07))]), [0, h * .88]];
all(".piece").forEach((piece, seed) => {
  const sheet = document.createElement("span");
  sheet.className = "sheet";
  sheet.innerHTML = piece.children.length ? piece.innerHTML : `<span>${piece.innerHTML}</span>`;
  piece.replaceChildren(sheet);
  const { offsetWidth: w, offsetHeight: h } = sheet, bend = Math.min(w, h) * .05;
  const { points: given, disc: snips, fir: fringe } = piece.dataset;
  const points = given ? given.split(" ").map((p) => p.split(",").map(Number)) : snips ? disc(w, +snips) : fringe ? fir(w, h, +fringe) :
    [[0, 0], [w, 0], [w, h], [0, h]].map(([x, y], i) => [Math.abs(x - noise(seed * 4 + i) * bend), Math.abs(y - noise(seed * 5 + i) * bend)]);
  const torn = "torn" in piece.dataset;
  sheet.style.setProperty("--spot", `${-noise(seed + 200) * Math.max(0, 1920 - w)}px ${-noise(seed + 300) * Math.max(0, 1080 - h)}px`);
  sheet.style.setProperty("--bow", `${100 + jitter(seed, 50)}deg`);
  sheet.style.setProperty("--edge", path(torn ? tear(points, 4, seed) : points));
  sheet.style.setProperty("--colour", path(torn ? tear(points, 13, seed + 7) : points));
});

// --- Fourteen days, crossed off while he says it.
const days = Array.from({ length: 14 }, (_, i) => [30 + i % 7 * 90, 540 + Math.floor(i / 7) * 80]);
document.querySelector("#calendar svg").innerHTML = days.map(([x, y], i) =>
  `<rect x="${x}" y="${y}" width="80" height="70" stroke="#21407e" stroke-width="3"/>
     <path class="cross" d="M${x + 14 + jitter(i, 6)} ${y + 12} L${x + 70} ${y + 58 + jitter(i + 20, 6)} M${x + 68 + jitter(i + 40, 6)} ${y + 8} L${x + 16} ${y + 60}" stroke="#d8392b" stroke-width="9" stroke-linecap="round"/>`).join("");

// --- The two men, each cut from the photograph on his own. `inside` keeps the
// other man and the sofa out.
const SIZE = .9;
const men = [
  { box: speaker, middle: 640, inside: [[90, 1080], [165, 870], [250, 715], [420, 590], [420, 0], [905, 0], [905, 1080]] },
  { box: listener, middle: 1260, inside: [[912, 0], [1668, 0], [1668, 1080], [912, 1080]] },
];
// Where the speaker is, for p from 0, San Diego, to 1, Palo Alto.
const flight = (p) => ({ x: -170 + 545 * p, y: -10 - 250 * Math.sin(Math.PI * p), turn: 9 * Math.sin(Math.PI * 2 * p + .3) * (p > 0 && p < 1) });
const ease = (v) => v * v * (3 - 2 * v);
const progress = (t) => ease(Math.min(1, Math.max(0, (t - 1.55) / 1.7)));

trail.innerHTML = Array.from({ length: 15 }, (_, i) => {
  const p = i / 14, a = flight(p), b = flight(p + .02);
  const slope = Math.atan2(b.y - a.y, b.x - a.x);
  return `<i class="piece dash" data-p="${p}" style="--x: ${a.x + 576}px; --y: ${a.y + 800}px; --w: 36px; --h: 14px; rotate: ${slope}rad"><span class="sheet" style="--edge: polygon(0 10%, 100% 0, 96% 100%, 3% 90%); --colour: inset(0)"></span></i>`;
}).join("");

const small = new OffscreenCanvas(480, 270).getContext("2d", { willReadFrequently: true });

// Scissors follow a man loosely: look outwards along 46 rays from his chest,
// find his edge on each, and snip straight from one to the next.
function snip(people, { middle }, seed) {
  small.clearRect(0, 0, 480, 270);
  small.drawImage(people, 0, 0, 480, 270);
  const { data } = small.getImageData(0, 0, 480, 270);
  const rays = Array.from({ length: 46 }, (_, i) => {
    const angle = Math.PI * (1 + i / 45), dx = Math.cos(angle), dy = Math.sin(angle);
    let reach = 0;
    for (let r = 0; r < 900; r += 4) {
      const x = middle + dx * r, y = 860 + dy * r;
      if (data[(Math.floor(y / 4) * 480 + Math.floor(x / 4)) * 4 + 3] > 140) reach = r;
    }
    reach += 26 + jitter(seed + i, 5);
    return [middle + dx * reach, 860 + dy * reach];
  });
  return [[rays[0][0] - 30, 1080], ...rays, [rays[45][0] + 20, 1080]];
}

// The animation stand: a lamp on the left that is never twice as bright, and film.
const film = stage.shader(stand, `
    uniform float drawing, frame;
    ${TOOLS}
    void main() {
      vec2 p = at * vec2(1920, 1080); float g = 0.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) g += (hash(floor(p * .8) + vec2(x, y) + frame * 17.) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22);
      float lamp = .565 - .17 * smoothstep(100., 2100., length((p - vec2(330, 120)) * vec2(1., 1.25))) + .012 * (hash(vec2(drawing, 5.)) - .5);
      colour = vec4(vec3(lamp) * vec3(1.02, 1., .965) + .042 * g, 1);
    }`);

stage.draw(async (now) => {
  await grain;
  const drawing = Math.floor(now * 12 + 1e-3), t = drawing / 12;
  const [plate, people] = await Promise.all([stage.still("plate", t), stage.still("subject", t)]);

  for (const man of men) {
    const canvas = man.box.querySelector("canvas"), ink = canvas.getContext("2d");
    canvas.width = 1920; canvas.height = 1080;
    const line = (points) => { ink.beginPath(); points.forEach(([x, y]) => ink.lineTo(x, y)); ink.closePath(); };
    ink.save();
    line(man.inside);
    ink.clip();
    ink.drawImage(people, 0, 0);
    ink.restore();
    line(snip(canvas, man, drawing * 50));
    ink.fillStyle = "#fbf7ec";
    ink.fill();
    ink.clip();
    line(man.inside);
    ink.clip();
    // The matte loses his fast hand: under it, inside his jacket, lies the plate.
    if (man.box === speaker) {
      ink.save();
      line([[170, 1080], [235, 890], [370, 760], [520, 715], [740, 730], [880, 840], [915, 1080]]);
      ink.clip();
      ink.drawImage(plate, 0, 0);
      ink.restore();
    }
    ink.drawImage(people, 0, 0);
  }

  const p = progress(t), at = flight(p), flying = p > 0 && p < 1;
  speaker.style.transform = `translate(${at.x}px, ${at.y + (flying ? (drawing % 2) * 14 : 0)}px) rotate(${at.turn}deg) scale(${SIZE})`;
  listener.style.transform = `translate(375px, -10px) scale(${SIZE})`;

  speaker.style.setProperty("--flap", flying && (drawing >> 1) % 2 ? "-34deg" : "8deg");

  for (const piece of all(".piece")) {
    const { at = -9, fall = 99, turn = 0 } = piece.dataset;
    const age = drawing - Math.round(at * 12), falling = drawing - Math.round(fall * 12);
    piece.style.visibility = age >= 0 && falling < 7 ? "visible" : "hidden";
    // Lands big and crooked, overshoots, lies still; later it drops off the page.
    const land = [{ size: 1 + Math.min(.22, 80 / piece.offsetWidth), turn: 7, lift: 26 }, { size: .97, turn: -2, lift: 5 }][age] ?? { size: 1, turn: 0, lift: 7 };
    const down = Math.max(0, falling + 1);
    piece.style.setProperty("--lift", land.lift * (land.size === 1 ? .6 + noise(+at * 7 + +turn) : 1) + "px");
    piece.style.transform = `translate(${down * 8}px, ${down * down * 26}px) rotate(${+turn + land.turn + down * 9}deg) scale(${land.size})`;
  }
  speaker.style.setProperty("--off", flying ? "34px 40px 18px" : "12px 13px 8px");
  film({ drawing, frame: Math.floor(now * stage.fps + .01) % 97 });
  for (const dash of all(".dash")) dash.style.visibility = p > +dash.dataset.p + .04 ? "visible" : "hidden";
  all(".cross").forEach((cross, i) => { cross.style.visibility = t >= 3.62 + i * .075 ? "visible" : "hidden"; });
});
