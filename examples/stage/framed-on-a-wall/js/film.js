const frame = (n) => n / stage.fps;
const mix = (a, b, k) => a + (b - a) * k;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (lo, hi, v) => { const k = clamp((v - lo) / (hi - lo)); return k * k * (3 - 2 * k); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => {
  const X = Math.floor(x), Y = Math.floor(y), u = smooth(0, 1, x - X), v = smooth(0, 1, y - Y);
  return mix(mix(hash(X, Y), hash(X + 1, Y), u), mix(hash(X, Y + 1), hash(X + 1, Y + 1), u), v);
};
const size = (canvas, w, h) => { canvas.width = w; canvas.height = h; return canvas.getContext("2d"); };
const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

// Things are only stuff with bumps; the light is worked out. `code` gives the point p, in
// pixels of the page, a colour (base), a height in pixels (high), how shiny it is (gloss)
// and whether it is there at all (cover). Then the window at the upper left lights the
// slopes, casts shadows and darkens hollows. Metal has no colour of its own: where it is
// glossy it shows the room. Drawn `fine` times larger, once, and kept.
function relief(target, w, h, code, { fine = 2, sun = [-.62, -.66, .5], light = 1, shine = 0, metal = 0, glow = 0, ...pictures } = {}) {
  const W = Math.round(w * fine), H = Math.round(h * fine), stuff = canvas(W, H * 2), lit = canvas(W, H);
  stage.shader(stuff, `
      ${Object.keys(pictures).map((name) => `uniform sampler2D ${name};`).join(" ")} ${TOOLS}
      void main() {
        vec2 uv = vec2(at.x, fract(at.y * 2.)), p = uv * vec2(${W}, ${H}) / float(${fine}); vec3 base = vec3(0); float high = 0., gloss = 0., cover = 1.;
        { ${code} }
        float up = clamp(high * ${fine}. + 8., 0., 255.) * step(.02, cover);
        colour = at.y < .5 ? vec4(clamp(base, 0., 1.) * cover, cover) : vec4(floor(up) / 255., fract(up), clamp(gloss, 0., 1.), 1);
      }`)(pictures);
  stage.shader(lit, `
      uniform sampler2D stuff; uniform vec3 sun; uniform float light, shine, metal, glow;
      ivec2 on(vec2 q) { return ivec2(clamp(q, vec2(0), vec2(${W - 1}, ${H - 1}))); }
      float tall(vec2 q) { vec2 h = texelFetch(stuff, on(q) + ivec2(0, ${H}), 0).rg; return h.r * 255. + h.g; }
      float around(vec2 q, float lod) { return textureLod(stuff, vec2(q.x / ${W}., clamp(q.y / ${H}., .02, .98) * .5 + .5), lod).r * 255. + .5; }
      void main() {
        vec2 q = at * vec2(${W}, ${H}); vec4 paint = texelFetch(stuff, on(q), 0); if (paint.a < .004) { colour = vec4(0); return; }
        vec3 base = pow(paint.rgb / paint.a, vec3(2.2)); float h = tall(q), gloss = texelFetch(stuff, on(q) + ivec2(0, ${H}), 0).b;
        vec2 slope = vec2(tall(q + vec2(1, 0)) - tall(q - vec2(1, 0)), tall(q + vec2(0, 1)) - tall(q - vec2(0, 1))) * .5; slope /= 1. + .25 * length(slope);
        vec3 n = normalize(vec3(-slope, 1)), l = normalize(sun); float open = 1., hollow = 1.;
        for (int i = 1; i <= 30; i++) { float t = float(i) * (1. + float(i) * .07); open = min(open, 1. - clamp((tall(q + l.xy / length(l.xy) * t) - h - t * l.z / length(l.xy) - .5) / (1.5 + t * .2), 0., 1.)); }
        for (int i = 2; i < 6; i++) hollow *= 1. - .5 * clamp((around(q, float(i)) - h) / (5. * exp2(float(i) * .8)), 0., 1.);
        vec3 lamp = vec3(1.05, 1., .93) * max(dot(n, l), 0.) / l.z * open * .74 + vec3(.24, .26, .29) * hollow;
        float wet = pow(max(dot(n, normalize(l + vec3(0, 0, 1))), 0.), 70.) * gloss * shine * open;
        // What a mirror here would show: a bright window up left, a dim room, the floor.
        vec3 r = reflect(vec3(0, 0, -1), n); float up = -dot(r.xy, vec2(.66, .75)), over = dot(r.xy, vec2(.75, -.66));
        float room = .05 + .5 * smoothstep(-.7, .95, up) + 1.5 * smoothstep(.16, 0., max(abs(over) - .34, abs(up - .6) - .2)) + .13 * smoothstep(.45, .9, -up);
        vec3 seen = mix(base * mix(lamp, vec3(1), glow), base * room * (.35 + .65 * open) * hollow * 1.5, metal * gloss) * light + wet;
        seen = seen / (1. + .16 * max(max(seen.r, seen.g), seen.b)) * 1.1;
        colour = vec4(pow(clamp(seen, 0., 1.), vec3(1. / 2.2)) * paint.a, paint.a);
      }`)({ stuff, sun, light, shine, metal, glow });
  size(target, W, H).drawImage(lit, 0, 0);
  Object.assign(target.style, { width: `${w}px`, height: `${h}px` });
  for (const done of [stuff, lit]) done.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext();   // a browser keeps only a few
}

// ---- the wall: roller-painted plaster, filled and knocked over the years
relief(plaster, 3840, 1080, `
    float peel = noise(p * vec2(.3, .22)) * .6 + noise(p * vec2(.62, .5) + 7.) * .4, lap = abs(fract((p.x + 14. * fbm(p * .006)) / 236.) - .5) * 236.;
    high = 9. + 15. * fbm(p * .0035) + 2. * fbm(p * .021 + 9.) + .42 * smoothstep(.25, .8, peel) + .45 * smoothstep(5., 0., lap) * smoothstep(.45, .65, fbm(p * vec2(.004, .002) + 60.)) + .1 * noise(p * 1.3);
    base = vec3(.955, .945, .915) * (.965 + .05 * fbm(p * .0045 + 3.)) * (1. - .02 * smoothstep(.45, .7, fbm(p * vec2(.012, .004) + 20.)));
    for (int i = 0; i < 26; i++) {                                   // knocks, and holes that were filled
      vec2 o = p - hash2(vec2(i, 1)) * vec2(3840, 1080); float r = 3. + 9. * pow(hash(vec2(i, 5)), 3.), l = length(o * vec2(1., .7 + .5 * hash(vec2(i, 6)))) + 2.5 * (noise(o * .3 + float(i)) - .5);
      if (i % 3 > 0) high -= 1.9 * smoothstep(r, r * .2, l); else high = mix(high, high + .3 - .5 * smoothstep(.25, .8, peel), smoothstep(r * 3., r * 1.6, l));
    }
    vec2 k = p - vec2(2190. + 60. * (fbm(vec2(p.y * .012, 4.)) - .5) + 16. * (noise(vec2(p.y * .09, 1.)) - .5) + p.y * .2, 0);            // the house has settled
    float split = smoothstep(1.3, .2, abs(k.x)) * smoothstep(250., 90., p.y + 60. * noise(p * .05)); high -= 2.4 * split; base *= 1. - .35 * split;`,
  { fine: 1, sun: [-.74, -.5, .42], light: 1.08 });

// ---- the window that lights it, once for each place the camera stops
light.width = 3840; light.height = 1080;
stage.shader(light, `${TOOLS}
    void main() {
      vec2 p = at * vec2(3840, 1080), o = p - vec2(p.x < 1920. ? 930 : 2890, 470); o = vec2(o.x - o.y * .36, o.y + o.x * .1);
      float soft = 13. + .02 * (o.x + 500.); vec2 pane = vec2(330, 262), c = abs(fract(o / pane + vec2(0, .5)) - .5) * pane;
      float inside = smoothstep(soft, -soft, max(abs(o.x) - 660., abs(o.y) - 393.)) * smoothstep(10. - soft, 10. + soft, min(pane.x * .5 - c.x, pane.y * .5 - c.y));
      inside *= .9 + .2 * (fbm(o * .004 + 2.) - .5);                 // old glass is not even
      float fall = 1. - .2 * smoothstep(300., 1300., length((p - vec2(p.x < 1920. ? 800 : 2720, 400)) * vec2(.8, 1.3)));
      colour = vec4(mix(vec3(.87, .88, .9), vec3(1, .985, .95), inside) * fall, 1);
    }`)();

// ---- words cut in on whole frames: [text, frame]
const write = (box, lines) => { box.innerHTML = lines.map((line) => line.map(([text, at, tag]) =>
  `<i style="--at:${frame(at) - .001}s">${tag ? `<${tag}>${text}</${tag}>` : text}</i>`).join("")).join("\n"); };
write(first, [[["So ", 8], ["we ", 10], ["actually", 15]], [["both ", 23], ["used to", 28]],
              [["work ", 42], ["at", 46]], [["Tesla", 50, "b"]]]);
write(second, [[["we ", 68], ["always", 73]], [["thought ", 80], ["the", 85]], [["Cybertruck", 90, "b"]],
               [["was a ", 105], ["pretty", 113]], [["cool ", 119], ["car.", 126]]]);

// ---- two passes on lanyards. Each is a double pendulum: strap, then card.
const PASSES = [
  { name: "Kyle", x: 400, strap: 236, lands: 4, push: 2.1, from: [396, 330] },
  { name: "Adish", x: 796, strap: 300, lands: 22, push: -1.9, from: [992, 330] },
];
const pins = canvas(34, 34);
relief(pins, 34, 34, `float r = length(p - 17.); cover = smoothstep(16., 15.5, r); high = sqrt(max(290. - r * r, 0.)) * .9; gloss = 1.; base = vec3(.9, .68, .36) * (.86 + .2 * fbm(p * .16));
    float rub = scratch(p, 11., .3); base += .08 * rub;`, { metal: 1, light: 1.25 });

for (const pass of PASSES) {
  // How it hangs at every 1/600 s: strap angle, card angle against the strap, twist.
  let [a, va, b, vb, c, vc] = [0, pass.push, 0, -pass.push * 2.6, pass.push * 12, 0];
  pass.path = Array.from({ length: 600 * 5 }, () => {
    const dt = 1 / 600;
    va += (-46 * a + 6 * b - 2.3 * va) * dt; a += va * dt;
    vb += (-260 * b - 8 * va - 5.5 * vb) * dt; b += vb * dt;
    vc += (-70 * c - 3.2 * vc) * dt; c += vc * dt;
    return [a, b, c];
  });
  const { strap } = pass;
  wall.insertAdjacentHTML("beforeend", `<div class="strap" style="left:${pass.x}px; top:128px; width:0">
      <canvas class="cloth"></canvas>
      <div class="card" style="left:-150px; top:${strap + 46}px">
        <div class="face"><canvas class="plastic"></canvas><canvas class="photo"></canvas><p>${pass.name}</p><div class="sheen"></div></div>
        <canvas class="hook" style="left:128px; top:-52px"></canvas>
      </div></div>`);
  pass.el = wall.lastElementChild;
  pass.card = pass.el.querySelector(".card");
  pass.sheen = pass.el.querySelector(".sheen");
  pass.photo = pass.el.querySelector(".photo");
  size(pass.photo, 240, 240);

  // The pass: printed plastic, carried for years. The slot is a real hole.
  relief(pass.el.querySelector(".plastic"), 300, 424, `
      vec2 q = p + ${pass.x}.; float edge = -round_(p - vec2(150, 212), vec2(150, 212), 20.), slot = round_(p - vec2(150, 27.5), vec2(32, 7.5), 7.5), worn = fbm(q * .09);
      cover = smoothstep(0., .7, edge) * smoothstep(0., .7, slot);
      high = 6. - 2.6 * pow(1. - clamp(edge / 3.2, 0., 1.), 2.) - 1.6 * pow(1. - clamp(slot / 2.4, 0., 1.), 2.) + .1 * noise(p * .5) + .5 * fbm(p * .012);
      base = vec3(.96, .955, .935) * (.97 + .04 * fbm(q * .02)); base = mix(base, vec3(.84, .79, .68), .4 * smoothstep(16., 0., edge + 12. * worn) + .4 * smoothstep(13., 0., slot + 9. * worn));
      float ink = smoothstep(397.5, 398.5, p.y) * smoothstep(.2, .42, worn + .06 * edge); base = mix(base, vec3(.1, .235, .82) * (.93 + .1 * noise(p * vec2(1.2, .1))), ink);
      vec2 b = p - vec2(198, 334); if (b.x > 0. && b.x < 72. && b.y > 0. && b.y < 32.) base = mix(base, vec3(.13, .12, .12), step(.52, hash(vec2(floor(b.x / 1.5), ${strap}))) * smoothstep(.12, .3, fbm(q * .16)));
      float photo = round_(p - vec2(150, 182), vec2(120), 6.), free = smoothstep(0., 5., photo); high -= .5 * smoothstep(1.5, 0., abs(photo));
      float cut = max(scratch(q, 74., .5), scratch(q + 300., 30., .4) * .7) * free; high -= .35 * cut; base = mix(base, base * .8 + .06, .55 * cut);
      gloss = .9;`, { sun: [-.5, -.6, .75], light: .98, shine: .1 });

  // The lanyard: a loop of woven ribbon over the pin, both ends sewn into one crimp.
  const cloth = pass.el.querySelector(".cloth");
  cloth.style.cssText = "left:-60px; top:-6px";
  relief(cloth, 120, strap + 20, `
      cover = 0.;
      for (int i = 0; i < 2; i++) {                                  // the end behind, then the one in front
        float v = p.y - 4., u = p.x - 60. - (i == 0 ? 13. : -12.) * mix(1., .1, v / ${strap + 4}.) + .5 * (noise(vec2(v * .07, i)) - .5), a = abs(u); if (a > 11.4) continue;
        float rib = fract((v + u * .95) / 3.1), row = floor((v + u * .95) / 3.1), yarn = floor(u / 1.5), over = sqrt(1. - pow(2. * rib - 1., 2.)), hem = smoothstep(8.2, 9., a);
        float weave = mix(over * (.75 + .25 * abs(sin(u * 2.1))), .6 + .6 * abs(sin(v * 1.05)), hem);
        base = mix(vec3(.115, .23, .8), vec3(.2, .36, .93), .55 * hash(vec2(yarn, row)) + .45 * weave) * (i == 0 ? .78 : 1.); base = mix(base, vec3(.42, .5, .8), .3 * smoothstep(.5, .75, fbm(vec2(u * .1, v * .02) + ${pass.x}.)));
        high = float(i) * 5. + 2. + 1.3 * weave - 1.6 * smoothstep(9., 11.4, a) + 1.4 * sin(v * .03 + u * .1); cover = smoothstep(11.3, 10.6, a + .5 * noise(vec2(v * .9, i)));
        float dash = max(smoothstep(1., .4, abs(v - ${strap - 24}.)), smoothstep(1., .4, abs(v - ${strap - 32}.))) * step(a, 7.8) * smoothstep(.12, .2, abs(fract(u / 3.9) - .5));
        base = mix(base, vec3(.62, .7, .97), dash); high += 1.3 * dash;
      }
      cover *= smoothstep(.5, -.5, round_(p - vec2(60, ${strap / 2 + 15}), vec2(25, ${strap / 2 + 15}), 22.));`, { light: .95 });

  relief(pass.el.querySelector(".hook"), 44, 86, `
      float crimp = p.y < 34. ? min(min(min(p.x, 43. - p.x), min(p.y, 34. - p.y)), 5.) - 1.4 * smoothstep(1.6, .8, abs(mod(p.y, 9.) - 1.)) : -1., ring = 5. - abs(length(p - vec2(22, 41)) - 9.), claw = p.y > 44. ? min(min(5., 9. - abs(p.x - 22.)), 80. - p.y) : -1.;
      high = max(crimp, max(sqrt(max(ring, 0.) * 5.), claw)); cover = smoothstep(0., .5, max(crimp + .6, max(ring, claw)));
      float rub = scratch(p, 13., .6); base = vec3(.8, .8, .79) * (.75 + .3 * fbm(p * vec2(.08, .5))) + .12 * rub; high += .16 * noise(p * vec2(.3, 2.)) - .15 * rub; gloss = 1.;
      float rust = smoothstep(.56, .7, fbm(p * .13 + ${pass.x}.)); base = mix(base, vec3(.42, .27, .17), .6 * rust); gloss -= .7 * rust;`, { metal: 1, light: 1.1 });
  wall.insertAdjacentHTML("beforeend", `<div style="left:${pass.x - 17}px; top:110px; filter:drop-shadow(5px 7px 4px rgb(40 34 24 / .5))"></div>`);
  pass.pin = wall.lastElementChild;
  const pin = canvas(34, 34);
  size(pin, 68, 68).drawImage(pins, 0, 0);
  pin.style.width = "34px";
  pass.pin.append(pin);
  pass.el.style.filter = "drop-shadow(2px 3px 1.5px rgb(34 30 26 / .45)) drop-shadow(17px 19px 12px rgb(38 36 40 / .34))";
}

// ---- the gilt frame: one moulding profile, carved leaves, beads, a shell in each corner
const W = 920, H = 652, RAIL = 92;
relief(document.getElementById("frame"), W, H, `
    const float PI = 3.14159; const vec2 WH = vec2(${W}, ${H}); vec2 e = min(p, WH - p); float d = min(e.x, e.y); if (d > ${RAIL}.) { cover = 0.; }
    float along = e.y < e.x ? abs(p.x - WH.x / 2.) : abs(p.y - WH.y / 2.), side = e.y < e.x ? step(WH.y / 2., p.y) : 2. + step(WH.x / 2., p.x);
    float z = 13. * smoothstep(0., 9., d) - 9. * smoothstep(11., 17., d) + 25. * smoothstep(16., 50., d) * (1. - smoothstep(60., 80., d)) + 7. * smoothstep(80., 84., d) * (1. - smoothstep(88., 92., d));
    float n = floor(along / 44.), u = fract(along / 44.) - .5 + .03 * (hash(vec2(n, side)) - .5), q = (d - 17.) / 34.;                    // acanthus leaves in the hollow, each cut by hand
    if (q > 0. && q < 1.) {
      float leaf = (.45 + .04 * hash(vec2(n, side + 9.))) * sqrt(sin(PI * min(1., q * .82 + .18))) - abs(u) + .035 * sin(q * 26. + 2. * hash(vec2(n, side + 5.)));
      z += 8. * smoothstep(0., .16, leaf) * (.7 + .3 * cos(u * 42. + q * 5. * sign(u))) + 3. * smoothstep(.05, .015, abs(u)) * smoothstep(0., .1, leaf);
    }
    float m = floor((along + 6.5) / 13.), bead = length(vec2(mod(along + 6.5, 13.) - 6.5, d - 57.) + .9 * (hash2(vec2(m, side)) - .5)); if (bead < 6. && hash(vec2(m, side + 3.)) > .025) z += sqrt(37. - bead * bead) * 1.1;   // one or two have dropped off
    vec2 o = e - 60.; float r = length(o), turn = atan(o.y, o.x);    // the corner shell
    if (r < 62. && d < 74.) { float lobes = abs(cos(turn * 5.5)), edge = 50. + 7. * lobes; z = max(z, (13. + 20. * sqrt(max(1. - r * r / 3844., 0.)) + 5. * lobes) * smoothstep(edge, edge - 6., r)); }
    float relief_ = z, lump = fbm(p * .16), mitre = smoothstep(1.1, .3, abs(e.x - e.y) + .6 * noise(p * .2));
    z += 1.1 * lump + .22 * noise(p * 1.1);
    // Old gilding: rubbed to red clay on the crests, chipped to chalk, dark wax in the hollows, dust where it can lie.
    float rub = smoothstep(.56, .7, fbm(p * .045 + 3.) + .009 * (relief_ - 24.)) * smoothstep(16., 28., relief_), chip = smoothstep(.73, .745, fbm(p * .05 + 40.)) * smoothstep(8., 16., relief_);
    float hair = smoothstep(.014, .003, crack(bend(p * .019, .5))) * smoothstep(.5, .56, fbm(p * .013 + 8.)), wax = smoothstep(17., 5., relief_ + 6. * lump);
    base = mix(vec3(.97, .72, .38), vec3(.86, .56, .24), lump) * (.88 + .2 * fbm(p * .7)); gloss = 1.;
    base = mix(base, vec3(.46, .23, .15), .6 * rub); gloss -= .55 * rub; base = mix(base, vec3(.8, .73, .61), chip); gloss *= 1. - chip; z -= 1.3 * chip;
    base = mix(base, vec3(.16, .1, .05), .82 * wax); gloss *= 1. - .75 * wax; z -= 1.6 * max(hair, mitre); base *= 1. - .6 * max(hair, mitre);
    high = z;`, { metal: 1, light: 1.55 });
document.getElementById("frame").style.filter =
  "drop-shadow(3px 4px 2px rgb(34 28 20 / .55)) drop-shadow(24px 27px 17px rgb(38 36 40 / .42))";

// ---- the painting: a desert at dusk, in some thousands of strokes
{
  const w = 740, h = 472, strokes = canvas(w * 2, h * 2), ridges = canvas(w * 2, h * 2), ink = strokes.getContext("2d"), wet = ridges.getContext("2d"), stops = [[0, 52, 62, 104], [.3, 128, 98, 132], [.5, 222, 132, 104], [.6, 250, 184, 112]];
  const hill = (x, k) => h * k + 34 * noise(x / 90 + k * 40, k) + 16 * noise(x / 26, k * 9) - 25;
  const colour = (x, y) => {
    if (y > h * .68) { const k = (y / h - .68) / .32; return [mix(206, 96, k), mix(128, 58, k), mix(88, 56, k)]; }
    if (y > hill(x, .66)) return [104, 66, 88];
    if (y > hill(x, .57)) return [158, 96, 108];
    const v = y / h, i = Math.max(1, stops.findIndex((s) => s[0] > v)), a = stops[i - 1], b = stops[i] ?? a, k = clamp((v - a[0]) / (b[0] - a[0] || 1));
    const sun = Math.exp(-(((x - 560) / 190) ** 2 + ((y - 270) / 90) ** 2)), cloud = smooth(.52, .78, noise(x / 130, y / 17)) * .55;
    return [1, 2, 3].map((c) => mix(mix(mix(a[c], b[c], k), [255, 158, 128][c - 1], cloud), [255, 226, 150][c - 1], sun * .8));
  };
  // Each stroke twice: its colour, and the ridges its bristles leave in thick paint.
  for (const pen of [ink, wet]) { pen.scale(2, 2); pen.lineCap = "round"; }
  ink.fillStyle = "#a0626a"; ink.fillRect(0, 0, w, h); wet.fillRect(0, 0, w, h);
  for (let n = 0; n < 15000; n++) {
    const x = Math.random() * (w + 40) - 40, y = Math.random() * h, tone = (Math.random() - .5) * 40, long = 8 + Math.random() * mix(40, 14, n / 15000), wide = mix(12, 3.5, n / 15000);
    const tilt = y > h * .68 ? .04 : y > hill(x, .57) ? .3 : (noise(x / 80, y / 40) - .5) * .7, dx = Math.cos(tilt), dy = Math.sin(tilt), thick = 60 + 90 * Math.random() ** 2, sag = (Math.random() - .5) * .3 * long;
    const pull = (pen, colour, off, width) => { pen.strokeStyle = colour; pen.lineWidth = width; pen.beginPath(); pen.moveTo(x - dy * off, y + dx * off); pen.quadraticCurveTo(x - dy * off + dx * long * .5, y + dx * off + dy * long * .5 + sag, x - dy * off + dx * long, y + dx * off + dy * long); pen.stroke(); };
    const [r, g, b] = colour(x, y).map((v) => v + tone);
    pull(ink, `rgb(${r} ${g} ${b})`, 0, wide); pull(wet, `rgb(${thick} ${thick} ${thick})`, 0, wide);
    for (let hair = -.4; hair < .5; hair += 1.1 / wide) { const v = (Math.random() - .5) * 26; pull(ink, `rgb(${r + v} ${g + v} ${b + v} / .6)`, hair * wide, .7); pull(wet, `rgb(${thick + v * 2.6} ${thick + v * 2.6} ${thick + v * 2.6})`, hair * wide, .7); }
  }
  relief(painting, w, h, `
      base = texture(strokes, uv).rgb; high = 3. * texture(ridges, uv).r + .3 * sin(p.x * 2.1) * sin(p.y * 2.1) * smoothstep(.5, .2, texture(ridges, uv).r);
      float old = smoothstep(.016, .002, crack(bend(p * .038, .6))) * smoothstep(.36, .56, fbm(p * .009 + 5.));                       // the varnish has crazed and gone amber
      high -= .8 * old; base *= 1. - .36 * old; base *= mix(vec3(1), vec3(1., .96, .84), .5 + .5 * fbm(p * .006)); gloss = .8;`, { light: 1.22, shine: .2, sun: [-.6, -.66, .62], strokes, ridges });
  const shade = size(lip, w, h);        // the frame stands higher, so it shades the canvas
  shade.shadowColor = "rgb(20 10 5 / .75)"; shade.shadowBlur = 22; shade.shadowOffsetX = 12; shade.shadowOffsetY = 15;
  shade.beginPath(); shade.rect(-60, -60, w + 120, h + 120); shade.rect(0, 0, w, h); shade.fill("evenodd");
}

// ---- the truck, facing left, in millimetres: flat steel folded along a few lines
const MM = .142;
function truckBody(ink) {
  const path = (points) => { ink.beginPath(); points.forEach(([x, y]) => ink.lineTo(x, -y)); };
  const shape = (points, fill) => { path(points); ink.closePath(); ink.fillStyle = fill; ink.fill(); };
  const line = (points, wide, colour) => { path(points); ink.lineWidth = wide; ink.strokeStyle = colour; ink.stroke(); };
  const steel = (x0, y0, x1, y1, ...tones) => { const g = ink.createLinearGradient(x0, -y0, x1, -y1);
    tones.forEach((tone, i) => g.addColorStop(i / (tones.length - 1), tone)); return g; };
  const within = (points, draw) => { ink.save(); path(points); ink.closePath(); ink.clip(); draw(); ink.restore(); };
  shape([[60, 560], [150, 420], [5480, 460], [5640, 640], [5600, 970], [60, 970]], steel(0, 960, 0, 420, "#0d0c0e", "#1d1c20", "#0f0e10"));   // sills and arches
  // The lower side sees the desert. Each panel is hung a little out of true, so the
  // horizon in it jumps at every gap: that is how you can tell it is steel.
  const seams = [-40, 1500, 2650, 3790, 5700];
  within([[20, 1050], [0, 830], [110, 640], [420, 620], [520, 960], [1300, 960], [1480, 560], [4060, 560], [4190, 960], [5000, 960], [5150, 640], [5640, 700], [5660, 1290]], () => {
    for (let i = 0; i < 4; i++) {
      const [x, end] = [seams[i], seams[i + 1]], up = [0, 34, -26, 18][i], lean = [22, -14, 18, -30][i], level = 905 + up;
      shape([[x, 1400], [end, 1400], [end, 500], [x, 500]], steel(x, 1300 + up, x + 40, 540, "#eeedee", "#d5d4da", "#cdc3c6", "#89808b", "#b5a7a6", "#978a8b", "#5d5459"));
      ink.filter = "blur(1.5px)";
      for (let k = 0; k < 4; k++) line([[x, level - k * 88 + 14 * Math.sin(i * 3 + k)], [mix(x, end, .4), level + lean - k * 92 + 18 * Math.sin(i + k * 2)], [end, level - lean - k * 84]], k ? 40 : 24, k ? `rgb(${k % 2 ? "70 58 66" : "232 206 190"} / .12)` : "rgb(56 44 58 / .42)");
      ink.filter = "none";
    }
  });
  shape([[20, 1050], [5660, 1290], [5640, 1370], [2360, 1800], [2200, 1795]], steel(300, 1700, 5200, 1000, "#f4f1ee", "#c0c1c9", "#e9e6e6", "#a8a5b0", "#8b8896")); // upper side
  // Glass: the evening in it, a dark cabin behind.
  const glass = [[980, 1240], [2270, 1722], [3560, 1545], [3700, 1255], [1060, 1155]];
  within(glass, () => {
    shape(glass, steel(1000, 1750, 3200, 1100, "#59586e", "#24232d", "#17161b", "#0b0b0d"));
    ink.filter = "blur(4px)";
    for (const [x, y, w, h] of [[1980, 1330, 190, 250], [2960, 1330, 180, 230]]) { ink.fillStyle = "#0a090c"; ink.beginPath(); ink.roundRect(x, -y - h, w, h + 200, 60); ink.fill(); }   // the seats
    ink.filter = "blur(2px)";
    for (let k = 0; k < 6; k++) line([[900, 1290 + k * 62], [2100, 1350 + k * 66 + 20 * Math.sin(k * 2)], [3800, 1300 + k * 50]], 12 + 9 * (k % 3), `rgb(236 158 128 / ${.05 + .05 * (k % 2)})`);
    ink.filter = "none";
    shape([[980, 1240], [2270, 1722], [1760, 1195], [1060, 1155]], steel(1000, 1200, 2100, 1650, "rgb(255 206 172 / .12)", "rgb(255 226 206 / .34)"));
    shape([[2440, 1760], [2560, 1740], [2180, 1150], [2010, 1150]], "rgb(255 236 226 / .09)");
    line([[1060, 1165], [3700, 1265]], 22, "rgb(0 0 0 / .6)");
  });
  shape([[20, 1050], [940, 1255], [2200, 1795], [2360, 1800], [2270, 1722], [980, 1240], [1060, 1155]], steel(0, 1100, 2300, 1800, "#ffffff", "#cfd0d6", "#f3f1f0", "#d6d4d8")); // bonnet edge and pillar
  shape([[2360, 1800], [5640, 1370], [5648, 1330], [2350, 1752]], steel(2360, 1800, 5640, 1350, "#fffaf2", "#d9d6da", "#f5ede6"));      // roof edge catches the sky
  for (const gap of [[[1500, 1172], [1500, 600]], [[2640, 1690], [2700, 1220], [2650, 570]], [[3740, 1540], [3800, 1270], [3780, 570]], [[3800, 1270], [5655, 1300]], [[560, 1090], [2700, 1200]]]) {
    line(gap, 12, "rgb(16 14 18 / .82)"); line(gap.map(([x, y]) => [x + 11, y - 4]), 5, "rgb(255 250 244 / .5)"); }
  line([[20, 1050], [5660, 1290]], 13, "rgb(255 253 250 / .92)"); line([[20, 1036], [5660, 1276]], 7, "rgb(60 48 56 / .45)");               // the fold
  line([[5648, 1286], [5640, 1100]], 26, "#8e1a1c"); line([[5180, 1012], [4990, 962], [4190, 962], [4066, 566]], 9, "rgb(255 255 255 / .16)"); line([[520, 962], [1300, 962], [1480, 566]], 9, "rgb(255 255 255 / .16)");
}
function wheel(ink) {
  const disc = (r, fill) => { ink.beginPath(); ink.arc(0, 0, r, 0, 7); ink.fillStyle = fill; ink.fill(); };
  const ring = (r, wide, colour) => { ink.beginPath(); ink.arc(0, 0, r, 0, 7); ink.lineWidth = wide; ink.strokeStyle = colour; ink.stroke(); };
  disc(438, "#100f11"); ink.setLineDash([26, 13]); ring(436, 20, "#1c1a1d"); ink.setLineDash([]);          // tread
  for (const [r, tone] of [[418, "#2e2b2e"], [404, "#19181a"], [372, "#262426"], [352, "#131214"]]) ring(r, 7, tone);
  disc(338, "#0a090b"); ring(330, 12, "#5a565b"); disc(210, "#1a181b");
  for (let i = 0; i < 44; i++) { ink.rotate(Math.PI / 22); ink.fillStyle = "#050506"; ink.fillRect(150, -4, 44, 8); }   // the brake disc, drilled
  for (let i = 0; i < 7; i++) {
    ink.rotate(Math.PI * 2 / 7);
    const face = ink.createLinearGradient(-110, 0, 80, 0);
    face.addColorStop(0, "#8b868b"); face.addColorStop(.16, "#5b575d"); face.addColorStop(.9, "#454148"); face.addColorStop(1, "#201e22");
    ink.shadowColor = "#000"; ink.shadowBlur = 14; ink.shadowOffsetX = 5; ink.shadowOffsetY = 6;
    ink.fillStyle = face; ink.beginPath(); ink.moveTo(-60, -60); ink.lineTo(-115, -300); ink.lineTo(75, -318); ink.lineTo(50, -40); ink.fill();
    ink.shadowColor = "transparent"; ink.fillStyle = "rgb(214 170 140 / .16)"; ink.fillRect(-104, -300, 170, 34);         // sand
  }
  disc(88, "#39363b"); ring(84, 7, "#77727a"); disc(46, "#1b191c");
  for (let i = 0; i < 5; i++) { ink.rotate(Math.PI * .4); ink.fillStyle = "#8b868c"; ink.beginPath(); ink.arc(0, -66, 9, 0, 7); ink.fill(); }
}
const place = (x, y, w, h, draw) => { const c = document.createElement("canvas"), ink = size(c, w * 2 * MM, h * 2 * MM);
  c.style.cssText = `left:${x * MM}px; top:${-(y + h) * MM}px; width:${w * MM}px; height:${h * MM}px`;
  ink.scale(2 * MM, 2 * MM); truck.append(c); return draw(ink, c); };
place(100, -90, 5700, 420, (ink) => { ink.translate(2850, 230); ink.scale(1, .06); ink.filter = "blur(26px)";     // on the sand
  ink.beginPath(); ink.arc(0, 0, 2550, 0, 7); ink.fillStyle = "rgb(34 14 16 / .85)"; ink.fill(); });
const [body, front, rear] = [
  place(-200, 0, 6100, 2000, (ink, c) => { ink.translate(200, 2000); truckBody(ink);
    const panels = canvas(c.width, c.height); panels.getContext("2d").drawImage(c, 0, 0);      // brushed along the sheet, and touched by many hands
    relief(c, 6100 * MM, 2000 * MM, `
        vec4 seen = texture(panels, uv); cover = seen.a; base = seen.rgb / max(seen.a, .01); float bright = smoothstep(.3, .5, dot(base, vec3(.34)));
        vec2 q = vec2(p.x, p.y + p.x * .02); float brush = noise(q * vec2(.016, 2.)) * .6 + noise(q * vec2(.05, 2.) + 9.) * .4 - .5;
        base *= 1. + bright * (.3 * brush + .06 * (fbm(p * vec2(.02, .04)) - .5) - .05 * smoothstep(.52, .7, fbm(p * .08 + 30.))); base += .12 * scratch(p, 60., .3) * bright;`, { glow: 1, light: 1.08, panels });
    return c; }),
  ...[930, 4580].map((x) => place(x - 450, 0, 900, 900, (ink, c) => { ink.translate(450, 450); wheel(ink); return c; })),
];
body.style.transformOrigin = "60% 60%"; front.style.transformOrigin = rear.style.transformOrigin = "50% 50%";
truck.insertAdjacentHTML("beforeend", `<div id="lamp" style="left:-62px; top:-215px; width:130px; height:130px; background:
    radial-gradient(ellipse 50% 5%, #fff, transparent), radial-gradient(circle, #fff, rgb(255 236 196 / .5) 20%, transparent 60%)"></div>`);
truck.style.cssText = "top:640px; filter:drop-shadow(3px 5px 3px rgb(24 12 8 / .5)) drop-shadow(9px 15px 9px rgb(24 12 8 / .5))";

// ---- the two of them, cut from paper. [from frame, frame of the clip, resting tilt]
// Still prints, because a cut-out of a moving hand never has a clean edge.
const PRINTS = [[0, 64, -.5], [80, 44, .7], [90, 26, -.8], [119, 4, .3]], PEOPLE = .56, RIM = 8;
const scissors = (ink) => {                                                  // every edge is either paper or not
  const cut = ink.getImageData(0, 0, ink.canvas.width, ink.canvas.height);
  for (let i = 3; i < cut.data.length; i += 4) cut.data[i] = clamp((cut.data[i] - 110) / 70) * 255;
  ink.putImageData(cut, 0, 0);
};
const stock = canvas(400, 400);
relief(stock, 400, 400, `float f = .5 * fbm(p * .5) + .5 * fbm(vec2(p.x * .05 + p.y * .1, p.y * .6)); base = vec3(.985, .98, .955) * (.95 + .08 * f); high = 2.4 * f;`, { fine: 1, sun: [-.6, -.6, .8], light: 1.06 });
const prints = Promise.all(PRINTS.map(async ([, moment]) => {
  const w = 1920 * PEOPLE, h = 1080 * PEOPLE, photo = document.createElement("canvas"), print = document.createElement("canvas");
  const them = size(photo, w, h), paper = size(print, w, h);
  them.drawImage(await stage.still("subject", frame(moment)), 0, 0, w, h);
  scissors(them);
  paper.filter = "blur(4px)";                                                // scissors do not follow every hair
  for (let i = 0; i < 32; i++) paper.drawImage(photo, RIM * Math.cos(i * Math.PI / 16), RIM * Math.sin(i * Math.PI / 16));
  paper.filter = "none";
  scissors(paper);
  paper.globalCompositeOperation = "source-in"; paper.fillStyle = paper.createPattern(stock, "repeat"); paper.fillRect(0, 0, w, h);
  paper.globalCompositeOperation = "source-over"; paper.drawImage(photo, 0, 0);
  // The cut edge of the card: lit where it faces the window, dark where it does not.
  for (const [x, colour] of [[1.2, "#fffef8"], [-1.4, "rgb(96 88 78 / .75)"]]) {
    const edge = canvas(w, h), pen = edge.getContext("2d");
    pen.drawImage(print, 0, 0); pen.globalCompositeOperation = "destination-out"; pen.drawImage(print, x, x);
    pen.globalCompositeOperation = "source-in"; pen.fillStyle = colour; pen.fillRect(0, 0, w, h); paper.drawImage(edge, 0, 0);
  }
  print.className = "print"; people.append(print);
  return print;
}));

// ---- the camera: grain over everything, corners a little darker
const grain = stage.shader(film, `
    uniform float frame; ${TOOLS}
    float clump(vec2 p, float seed) { float v = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) v += (hash(p + vec2(x, y) + seed) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22); return v; }
    void main() {
      vec2 p = at * vec2(1920, 1080); float g = .062 * (.6 * clump(p, frame * 131.) + .5 * clump(p * .52, frame * 71. + 900.)), dark = .2 * pow(length((at - .5) * vec2(1.25, 1.15)), 3.);
      colour = g > 0. ? vec4(vec3(g), g) : vec4(0, 0, 0, -g); colour = vec4(colour.rgb * (1. - dark), colour.a + dark * (1. - colour.a));
    }`);

// ---- every moment
const settle = (t, rate, decay) => t < 0 ? 0 : Math.exp(-decay * t) * Math.sin(rate * t);
stage.draw(async (t) => {
  grain({ frame: Math.floor(t * stage.fps + .01) });
  for (const pass of PASSES) {
    const since = t - frame(pass.lands);
    const [a, b, c] = pass.path[clamp(Math.round(since * 600), 0, 2999)];
    const fall = since < 0 ? 900 * since / .13 : 0;                           // dropped onto the pin
    const stretch = 26 * settle(since, 38, 13);
    pass.el.style.transform = `translateY(${fall + stretch}px) rotate(${a}rad)`;
    pass.card.style.transform = `perspective(1500px) rotate(${b}rad) rotateY(${c}deg)`;
    pass.sheen.style.transform = `translateX(${-120 + c * 12}px)`;
    pass.el.style.visibility = pass.pin.style.visibility = since < -.2 ? "hidden" : "visible";
  }
  // It drives in, brakes hard, and stops with its nose out of the frame.
  const arrive = t - frame(88), stop = .4, k = clamp(arrive / stop), gone = 840 * (1 - k) ** 2.6;
  truck.style.transform = `translateX(${388 + gone}px)`;
  truck.style.visibility = arrive < 0 ? "hidden" : "visible";
  body.style.transform = `rotate(${-1.5 * smooth(0, .22, arrive) * (1 - smooth(.3, .42, arrive)) + .7 * settle(arrive - .36, 17, 6)}deg)`;
  front.style.transform = rear.style.transform = `rotate(${gone / (445 * MM)}rad)`;
  gilt.style.transform = `rotate(${-1.15 * settle(arrive - .17, 11, 3.2)}deg)`;     // and knocks the frame
  lamp.style.opacity = t < frame(119) ? 0 : 1;

  // A new print is slapped down over the last: big and crooked for two frames, then flat.
  (await prints).forEach((print, i) => {
    const [from, , tilt] = PRINTS[i], since = t - frame(from) + .001, lift = i ? clamp(1 - since / .1) ** 2 : 0;
    print.style.visibility = since >= 0 && t < frame(PRINTS[i + 1]?.[0] ?? 999) - .001 ? "visible" : "hidden";
    print.style.transform = `rotate(${tilt * (1 + 2.2 * lift) + (i ? 1.1 * tilt * settle(since - .08, 34, 11) : 0)}deg) scale(${1 + .06 * lift})`;
    print.style.filter = `drop-shadow(${3 + 14 * lift}px ${4 + 16 * lift}px ${3 + 8 * lift}px rgb(40 34 24 / .42)) drop-shadow(${20 + 26 * lift}px ${18 + 26 * lift}px 24px rgb(40 34 24 / .32))`;
  });

  for (const { photo, from: [x, y] } of PASSES) photo.getContext("2d").drawImage(stage.image("plate"), x, y, 370, 370, 0, 0, 240, 240);
});
