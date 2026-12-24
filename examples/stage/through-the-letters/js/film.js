const onWall = stage.shader(giant, PAINT), cutOut = stage.shader(hard, PAINT);
// One grain over everything, light and dark by turns.
const emulsion = stage.shader(grain, `
    uniform float frame;
    ${NOISE}
    void main() {
      vec2 px = at * vec2(1920, 1080);
      float g = .05 * (.6 * clump(px, frame * 131.) + .5 * clump(px * .55, frame * 131. + 900.));
      colour = vec4(vec3(max(g, 0.)), abs(g));
    }`);
const sheet = (w, h) => new OffscreenCanvas(w, h).getContext("2d");
const wallText = sheet(1920, 1080), boardText = sheet(1000, 600);
// Pale when said, its own colour a few frames later.
const dries = (pale, ink, p) => ink.map((v, i) => mix(pale[i], v, clamp(p)) / 255);

const mix = (a, b, p) => a + (b - a) * p;
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
// A whip of the camera: at full speed after two frames, then a long soft landing.
const whip = (x) => 1 - (1 - clamp(x) ** 1.6) ** 4;

const SIMPLE = Math.round(1.36 * stage.fps) / stage.fps - .001, HARD = 3.68;
const words = [...document.querySelectorAll("[data-at]")].map((el) => {
  const at = Math.round(el.dataset.at * stage.fps) / stage.fps - .001;
  el.style.setProperty("--at", at + "s");
  return { el, at };
});

// Three poses. x and y: pixels from the middle of the picture; z: how far in, in
// the units of data-depth; sharp: what is in focus, as 1 / distance.
const speaker = { x: 380, y: -196, z: 4, sharp: .146 };
const wide = { x: 0, y: 0, z: .25, sharp: .1 };
const chests = { x: -395, y: 212, z: 4.2, sharp: .2 };

// Each word of the line pulls the camera along, to stand a little right of the middle.
let stops;
function follow(t) {
  stops ??= [...line.children].map((el) => ({
    at: +el.dataset.at,
    x: clamp((line.offsetLeft + el.offsetLeft + el.offsetWidth / 2 - 960) * .9 - 90, chests.x, 440),
  }));
  return stops.slice(1).reduce((x, stop, i) => x + (stop.x - stops[i].x) * smooth((t - stop.at + .2) / .62), stops[0].x);
}

function camera(t) {
  const out = whip((t - 1.26) / .46), dive = whip((t - 2.48) / .44);
  const pose = (key) => mix(mix(speaker[key], wide[key], out), chests[key], dive);
  const creep = mix(.12 * t, .16 * (t - 1.26), out) * (1 - dive); // never quite still
  return { out, x: mix(mix(speaker.x, wide.x, out), follow(t), dive), y: pose("y"), z: pose("z") + creep, sharp: pose("sharp") };
}

// Mirrored past both edges, so the camera can look further than the footage.
const paint = room.getContext("2d");
function paintWide(image) {
  for (const [flip, x] of [[-1, 300], [-1, 4140], [1, 300]]) {
    paint.setTransform(flip, 0, 0, 1, x, 0);
    paint.drawImage(image, 0, 0);
  }
}

stage.draw((t) => {
  for (const { el, at } of words) el.style.visibility = t >= at ? "visible" : "hidden";
  const { x, y, z, sharp, out } = camera(t);
  wallText.clearRect(0, 0, 1920, 1080);
  boardText.clearRect(0, 0, 1000, 600);
  if (t >= SIMPLE) stage.says("SIMPLE", () => {
    Object.assign(wallText, { font: "800 condensed 590px Futura", letterSpacing: "-2.36px" });
    wallText.fillText("SIMPLE", 52, 565);
  });
  if (t >= HARD - .02) stage.says("HARD", () => {
    boardText.font = "800 condensed 375px Futura";
    boardText.fillText("HARD", 100, 480);
  });
  onWall({ mask: wallText.canvas, room: stage.image("room"), men: stage.image("subject"), size: [1920, 1080], thick: 0,
    ink: dries([223, 234, 255], [14, 68, 196], (t - SIMPLE) / .24) });
  cutOut({ mask: boardText.canvas, size: [1000, 600], thick: 26, ink: dries([255, 196, 181], [230, 66, 42], ((t - HARD) / .28) ** 2) });
  emulsion({ frame: stage.frame });
  // The close-up is the plain footage, man and room as one. The whip, too fast
  // to see it, moves the room back to its own depth and empties it, or the men
  // would show twice.
  paintWide(stage.image(out === 0 ? "plate" : "room"));
  shadow.style.opacity = .2 * out;
  room.parentElement.dataset.depth = mix(10, 18, out);
  for (const plane of document.querySelectorAll(".plane")) {
    const depth = +plane.dataset.depth, distance = depth - z;
    const scale = depth / distance, pan = 10 / distance;
    const blur = 80 * Math.max(0, Math.abs(1 / distance - sharp) - .015);
    plane.style.transform = `translate(${960 - 960 * scale - x * pan}px, ${540 - 540 * scale - y * pan}px) scale(${scale})`;
    plane.style.filter = blur ? `blur(${blur / scale}px)` : "";
  }
});
