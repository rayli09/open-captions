const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));

// Depths count from where the lens starts. At MEN, things have their filmed size.
const MEN = 10, ROOM = 26;
// How far in the lens is: a steady push, and a surge while he pauses.
const camera = (t) => .32 * t + 1.5 * smooth((t - 1.35) / .75);
// What is sharp, as 1 / distance: the men, but nearer for the two close words.
const focus = (t) => .143 + .05 * (smooth((t - .85) / .25) - smooth((t - 1.4) / .4) + smooth((t - 3.7) / .25));

// [word, heard at, depth, x, y]: x and y are where it is on screen when heard.
// Times are read off the sound; the speech model was up to 0.2 s off.
const words = [
  ["You", .2, 5.2, 215, 270],
  ["can", .33, 5.2, 620, 140],
  ["ask it", .47, 5.2, 1100, 115],
  ["questions,", .9, 3.8, 960, 900],
  ["ask\nit", 1.8, 10.6, 266, 470],
  ["to generate", 2.13, 9.2, 535, 770],
  ["suggestions", 2.63, 11, 850, 215],
  ["or", 3.53, 8, 1680, 480],
  ["opinions", 3.74, 6.8, 1290, 922],
].map(([text, heard, depth, x, y]) => {
  const start = Math.round(heard * stage.fps) / stage.fps;
  const away = (depth - camera(start)) / MEN;
  return { text, start, depth, x: (x - 960) * away, y: (y - 540) * away, mask: letters(text) };
}).sort((a, b) => b.depth - a.depth);

// A word in white with room around it, drawn as big as the lens ever sees it sharp.
function letters(text) {
  const SIZE = 118, FINE = 2.4, PAD = 130, ink = new OffscreenCanvas(1, 1).getContext("2d"), lines = text.split("\n");
  const set = () => Object.assign(ink, { font: `700 ${SIZE}px Charter`, letterSpacing: `${-.045 * SIZE}px`, fillStyle: "#fff" });
  set();
  const m = ink.measureText("x"), line = .86 * SIZE, wide = Math.max(...lines.map((l) => ink.measureText(l).width)), high = line * lines.length;
  const box = [wide + 2 * PAD, high + 2 * PAD];
  Object.assign(ink.canvas, { width: box[0] * FINE, height: box[1] * FINE });
  set();
  ink.scale(FINE, FINE);
  lines.forEach((l, i) => ink.fillText(l, PAD, PAD + line * i + (line + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2));
  return { picture: ink.canvas, box };
}

// The lens. Everything goes through here: how big a thing is, and how blurred.
const see = (distance, t) => ({ scale: MEN / distance, blur: 75 * Math.max(0, Math.abs(1 / distance - focus(t)) - .06) });

// The layer "room": without the men, or they would show twice once the camera moves.
const picture = () => new OffscreenCanvas(1920, 1080).getContext("2d");
const wall = room.getContext("2d");
function paintRoom() {
  wall.globalCompositeOperation = "copy";
  wall.drawImage(stage.image("room"), 0, 0);
  // Evening: one lamp, off to the left, and blue from everywhere else.
  wall.globalCompositeOperation = "multiply";
  wall.fillStyle = lamp(wall, "#8d5638", "#40324a", "#1a2c52");
  wall.fillRect(0, 0, 1920, 1080);
}

const lamp = (paper, near, middle, far) => {
  const light = paper.createRadialGradient(-160, 420, 100, -160, 420, 2000);
  light.addColorStop(0, near);
  light.addColorStop(.5, middle);
  light.addColorStop(1, far);
  return light;
};

// The same lamp on the men. Their own outline, moved away from the lamp and
// blurred, is where its light does not reach: that rounds heads and shoulders.
const glow = picture(), light = picture(), rim = picture(), lit = men.getContext("2d");
function lightMen() {
  const cutOut = stage.image("subject");
  glow.globalCompositeOperation = "copy";
  glow.fillStyle = lamp(glow, "#ffb068", "#eda064", "#8a5640");
  glow.fillRect(0, 0, 1920, 1080);
  glow.globalCompositeOperation = "destination-out";
  glow.globalAlpha = .85;
  glow.filter = "blur(50px)";
  glow.drawImage(cutOut, 120, 40);
  glow.filter = "none";
  glow.globalAlpha = 1;

  light.globalCompositeOperation = "source-over";
  light.fillStyle = "#525f92";
  light.fillRect(0, 0, 1920, 1080);
  light.globalCompositeOperation = "lighter";
  light.drawImage(glow.canvas, 0, 0);

  lit.globalCompositeOperation = "copy";
  lit.drawImage(cutOut, 0, 0);
  lit.globalCompositeOperation = "multiply";
  lit.drawImage(light.canvas, 0, 0);
  lit.globalCompositeOperation = "destination-in";
  lit.drawImage(cutOut, 0, 0);

  // The room behind bleeds a little over their edge.
  rim.globalCompositeOperation = "copy";
  rim.drawImage(room, 0, 0);
  rim.globalCompositeOperation = "destination-out";
  rim.filter = "blur(12px)";
  rim.drawImage(cutOut, 0, 0);
  rim.filter = "none";
  lit.globalCompositeOperation = "source-atop";
  lit.drawImage(rim.canvas, 0, 0);
}
// One word through the lens. The blur is a disc, not a haze: every point of the
// letters becomes a round spot, a little brighter at its rim.
const glass = new OffscreenCanvas(1920, 1080), word = stage.shader(glass, `
    uniform sampler2D mask;
    uniform vec2 box, middle;     // the size of its picture, and where on screen its middle is
    uniform float scale, blur, warm, deep;
    ${NOISE}
    float letters(vec2 px, float lod) { return textureLod(mask, (px - middle) / scale / box + .5, lod).a; }
    void main() {
      vec2 px = at * vec2(1920, 1080);
      colour = vec4(0);
      vec2 out_ = abs(px - middle) - box * .5 * scale; if (max(out_.x, out_.y) > 0.) return;
      float r = max(.7, blur * 1.9), lod = max(0., log2(r / scale * 2.4 * .25)), turn = 6.28 * hash(px);
      // Its thickness runs back into the room, so it shows on the side towards the middle.
      vec2 back = (vec2(960, 540) - px) * .016 / (1. + deep * .05);
      float face = 0., side = 0., all = 0., left = 0., low = 0.;
      for (int i = 0; i < 40; i++) {
        float k = (float(i) + .5) / 40., a = float(i) * 2.39996 + turn, w = mix(1., .55 + 1.1 * smoothstep(.45, .95, k), smoothstep(3., 12., r));
        vec2 p = px + r * sqrt(k) * vec2(cos(a), sin(a)), step_ = vec2(3.2, 0) * scale;
        float f = letters(p, lod), s = 0.;
        for (int n = 1; n <= 5; n++) s = max(s, letters(p - back * float(n) / 5., lod));
        face += w * f; side += w * max(s - f, 0.); all += w;
        left += w * (letters(p + step_, lod + 1.) - letters(p - step_, lod + 1.)); low += w * (letters(p + step_.yx, lod + 1.) - letters(p - step_.yx, lod + 1.));
      }
      face /= all; side /= all; left /= all; low /= all;
      // The lamp stands to the left, a little above the middle.
      float away = length((px - vec2(-160, 420)) / vec2(2000, 1500)), fall = mix(1.14, .8, smoothstep(.1, 1.05, away));
      vec3 lamp = mix(vec3(1., .87, .68), vec3(.86, .85, .92), smoothstep(.25, 1.05, away)) * fall;
      vec3 lit = mix(vec3(.96, .3, .055), lamp, warm);
      lit *= .93 + .1 * noise((px - middle) / scale * .05 + box) + .07 * (noise((px - middle) / scale * .55) - .5);
      lit += vec3(1., .72, .4) * .55 * max(left, 0.) * fall + vec3(.5, .4, .3) * .25 * max(low, 0.);
      lit *= 1. - .5 * max(-left, 0.) - .25 * max(-low, 0.);
      // The sides: hot where they face the lamp, else the blue of the room.
      vec3 edge = back.x > 0. ? vec3(.075, .07, .12) : vec3(.62, .3, .12) * fall;
      lit = mix(lit, vec3(.09, .06, .085), smoothstep(8., 13., deep) * .22);    // haze in front of it
      float a = min(1., face + side);
      colour = vec4(pow(clamp((lit * face + edge * side) / max(a, .001), 0., 1.), vec3(1. / 2.2)), 1) * a;
    }`);

// The lamp's haze, dust that turns in it, and the grain of the film, laid over the picture.
const air = stage.shader(film, `
    uniform sampler2D men;
    uniform float time, frame, camera, focus;
    ${NOISE}
    float clump(vec2 p, float seed) { float v = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) v += (hash(p + vec2(x, y) + seed) - .5) / float(1 + 2 * (x * x + y * y)); return v; }
    void main() {
      vec2 px = at * vec2(1920, 1080), from = px - vec2(-160, 420);
      float reach = exp(-length(from) / 720.), drift = noise(from * .0022 + vec2(-time * .12, time * .05)) * .6 + noise(from * .006 - time * .1) * .4;
      vec3 light = vec3(1., .5, .2) * reach * (.12 + .3 * drift);
      // None of it in front of the two of them.
      float free = 1. - textureLod(men, .5 + (at - .5) * (${MEN}. - camera) / ${MEN}., 3.).a;
      for (int i = 0; i < 46; i++) {
        vec2 id = vec2(i, 3); float own = hash(id), deep = mix(2.6, 15., hash(id + 40.)) - camera;
        if (deep < .7) continue;
        vec2 p = vec2(hash(id + 11.) - .42, hash(id + 23.) - .5) * vec2(2600, 1500) + 26. * vec2(sin(time * .5 + own * 30.), time * (own - .7));
        p = vec2(960, 540) + p * ${MEN}. / deep;
        float r = 2. + 150. * max(0., abs(1. / deep - focus) - .03), l = length(px - p) / r; if (l > 1.2) continue;
        float turn = .35 + .65 * pow(.5 + .5 * sin(time * (1. + 3. * own) + own * 50.), 2.);
        light += free * vec3(1., .62, .32) * smoothstep(1.08, .85, l) * mix(1., .7 + .7 * smoothstep(.55, .95, l), smoothstep(3., 8., r)) * turn * exp(-length(p - vec2(-160, 420)) / 1000.) * 1.1 / (1. + r * .13);
      }
      float g = .044 * (.6 * clump(px, frame * 131.) + .5 * clump(px * .55, frame * 131. + 900.));
      light = clamp(light, 0., 1.) * .8;
      colour = vec4(light + max(g, 0.), abs(g) + .25 * max(light.r, max(light.g, light.b)));
    }`);

let painted;
const [behind, before] = [far, front].map((canvas) => canvas.getContext("2d"));
stage.draw((t) => {
  if (painted !== stage.frame) {
    painted = stage.frame;
    paintRoom();
    lightMen();
  }
  const z = camera(t);
  // The room is further away, so it has to be bigger to fill the same frame, and
  // a hair more, or its blurred edge would show.
  const fill = (el, distance, more, filter = "") => {
    const { scale, blur } = see(distance, t);
    el.style.transform = `translate(960px, 540px) scale(${scale * more}) translate(-50%, -50%)`;
    el.style.filter = `${filter} blur(${blur / scale / more}px)`;
  };
  fill(room, ROOM - z, ROOM / MEN * 1.012);
  fill(men, MEN - z, 1, "url(#feather)");

  for (const paper of [behind, before]) paper.clearRect(0, 0, 1920, 1080);
  for (const { text, start, depth, x, y, mask } of words) {
    const age = t - start;
    if (age < -.001) continue;
    // It arrives a little too near the lens, out of focus and warm, and settles.
    const late = (1 - clamp(age / .34)) ** 3, distance = depth - .8 * late - z;
    if (distance < .5) continue;             // the lens has passed it
    const { scale, blur } = see(distance, t), middle = [960 + x * scale, 540 + y * scale];
    if (mask.box.some((size, i) => Math.abs(middle[i] - [960, 540][i]) > [960, 540][i] + size * scale / 2)) continue;
    word({ mask: mask.picture, box: mask.box, middle, scale, blur: blur + 22 * late, warm: smooth((age - .1) / .36), deep: distance });
    stage.says(text.replace("\n", " "), () => (distance > MEN - z ? behind : before).drawImage(glass, 0, 0));
  }
  air({ men: stage.image("subject"), time: t, frame: stage.frame, camera: z, focus: focus(t) });
});
