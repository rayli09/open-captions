// Heard starts, where the word times are off by more than a frame or two.
const heard = { 3: .57, 19: 4.37, 20: 4.67, 21: 5.37, 22: 5.7, 23: 5.87 };
const at = (n) => Math.round((heard[n] ?? stage.words[n].start) * stage.fps) / stage.fps - .001 + "s";

// Each word is on the page when it is said; data-say is the line's first word.
for (const line of document.querySelectorAll("[data-say]")) {
  let n = +line.dataset.say;
  line.innerHTML = line.innerHTML.replace(/(<[^>]+>)|([^\s<]+)/g, (all, tag, word) =>
    tag ?? `<i style="--at: ${at(n++)}">${word}</i>`);
}
eyes.style.setProperty("--at", at(20));
ear.style.setProperty("--at", at(21));
both.style.setProperty("--at", at(23));

// The room out of focus, the people sharp. The people are cut out of the
// plate before it is blurred, so no dark halo grows around them; drawing the
// blurred room several times fills the soft edge of that hole with room colour.
const { width, height } = stage;
const canvas = () => new OffscreenCanvas(width, height).getContext("2d");
const room = canvas(), calm = canvas(), sofa = canvas();
const near = sofa.createLinearGradient(0, 810, 0, 890);
near.addColorStop(0, "transparent");
near.addColorStop(1, "#000");

// A picture as it is printed: three inks, each through its own screen of very fine
// dots, laid a hair beside each other. The paper is the white, and black stays soft.
const views = [...document.querySelectorAll("[data-crop]")].map((view) => {
  const [x, y, w, h] = view.dataset.crop.split(",").map(Number);
  view.width = parseFloat(view.style.width); view.height = Math.round(view.width * h / w);
  const print = stage.shader(view, `
      uniform sampler2D shot; uniform vec4 crop; uniform vec2 size;
      ${TOOLS}
      float screen(vec2 p, float turn) { p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p * 6.2832 / 3.7; return .25 * (cos(p.x) + cos(p.y)); }
      vec3 seen(vec2 p) {
        vec3 c = texture(shot, (crop.xy + p / size * crop.zw) / vec2(${width}, ${height})).rgb;
        c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, .8);
        return c * (1.06 - .06 * c);
      }
      void main() {
        vec2 p = at * size; float fibre = noise(p / 1.6) * .6 + noise(p / 4.) * .4;
        vec3 ink = 1. - vec3(seen(p + vec2(.5, .2)).r, seen(p).g, seen(p - vec2(.3, .5)).b);
        vec3 dots = vec3(screen(p, .262), screen(p, 1.309), screen(p, 0.));
        ink += dots * .3 * sqrt(clamp(ink * (1. - ink) * 4., 0., 1.));
        ink *= .985 - .1 * smoothstep(.55, .85, fibre);
        colour = vec4(vec3(1.02, 1.01, 1.) - clamp(ink, 0., 1.) * vec3(.9, .905, .9), 1);
      }`);
  return () => print({ shot: calm.canvas, crop: [x, y, w, h], size: [view.width, view.height] });
});

// The sheet over all of it, drawn once. `back` is what is printed on the other side.
for (const page of document.querySelectorAll(".page")) {
  const back = canvas(), fold = +page.dataset.fold;
  back.fillStyle = "#fff"; back.fillRect(0, 0, width, height);
  back.setTransform(-1, 0, 0, 1, width, 0);
  back.fillStyle = "#000"; back.filter = "blur(1.6px)"; back.font = "25px Cochin";
  const said = stage.words.map(({ text }) => text).join(" ");
  for (const left of [width - fold + 210, width - fold - 700]) for (let line = 0; line < 27; line++) {
    back.fillText(said.slice(line * 37 % 200, line * 37 % 200 + (line % 9 === 8 ? 21 : 46)), left, 130 + line * 31, 500);
  }
  const sheet = Object.assign(document.createElement("canvas"), { width, height, className: "sheet" });
  page.append(sheet);
  stage.shader(sheet, `
      uniform sampler2D back; uniform float fold;
      ${TOOLS}
      void main() {
        vec2 p = at * vec2(${width}, ${height}), q = p + fold;
        // Held to the light, paper is cloudy. Close to, it is a felt of short fibres.
        float cloud = noise(q / 21.) * .4 + noise(q / 9.) * .3 + noise(q / 64.) * .3, felt = noise(q / 1.4) * .5 + noise(q / vec2(5.5, 1.9)) * .25 + noise(q / vec2(2.1, 6.3)) * .25, hair = 0.;
        for (int i = 0; i < 2; i++) {
          vec2 r = q + float(i) * 37., c = floor(r / 46.), o = r - (c + .25 + .5 * vec2(hash(c), hash(c + 9.))) * 46.; float a = 6.28 * hash(c + 3.);
          o = mat2(cos(a), sin(a), -sin(a), cos(a)) * o; o.y += (.05 * hash(c + 5.) - .02) * o.x * o.x;
          hair += smoothstep(1.3, .1, abs(o.y)) * smoothstep(13., 5., abs(o.x)) * (hash(c + 11.) - .45);
        }
        vec3 c = vec3(1) - .024 * (cloud - .5) - .075 * (felt - .5) - .06 * hair;
        c -= .035 * (1. - texture(back, at).rgb);
        // The window is up on the left. The left page falls away from it into the fold,
        // the right one climbs back out and catches the light.
        float d = p.x - fold, in_ = abs(d);
        float shade = d < 0. ? .2 * exp(-in_ / 120.) + .3 * exp(-in_ / 17.) : .42 * exp(-in_ / 13.) + .1 * exp(-in_ / 60.) - .035 * exp(-pow((in_ - 170.) / 110., 2.));
        shade += .015 + .1 * pow(length((p - vec2(420, 180)) / vec2(1900, 1300)), 1.7);
        c *= 1. - shade * vec3(.94, 1., 1.05);
        colour = vec4(clamp(c, 0., 1.), 1);
      }`)({ back: back.canvas, fold });
}

stage.draw(() => {
  const people = stage.image("subject");
  room.globalCompositeOperation = "copy";
  room.drawImage(stage.image("plate"), 0, 0);
  room.globalCompositeOperation = "destination-out";
  room.filter = "blur(5px)";
  for (let i = 0; i < 4; i++) room.drawImage(people, 0, 0);
  room.filter = "none";
  calm.drawImage(stage.image("plate"), 0, 0);
  calm.filter = "blur(34px) saturate(.55)";
  for (let i = 0; i < 9; i++) calm.drawImage(room.canvas, 0, 0);
  calm.filter = "none";
  // The sofa is as near as they are, so it stays sharp.
  sofa.globalCompositeOperation = "copy";
  sofa.drawImage(stage.image("plate"), 0, 0);
  sofa.globalCompositeOperation = "destination-in";
  sofa.fillStyle = near;
  sofa.fillRect(0, 0, width, height);
  calm.drawImage(sofa.canvas, 0, 0);
  calm.drawImage(people, 0, 0);
  for (const print of views) print();
});
