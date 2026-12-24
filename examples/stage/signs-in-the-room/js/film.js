const { width, height } = stage;
const show = stage.shader(document.querySelector("#screen"), `
    uniform sampler2D plate, subject, neon, glass, spill, sheen;
    uniform float fade, dusk, wide;
    uniform vec2 right, down, start;        // from a place on the screen to where it was drawn
    const vec3 RED = vec3(1., .085, .03);

    vec3 linear(vec3 c) { return pow(c, vec3(2.2)); }
    float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p)) + 65536) * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return float(q.x ^ (q.x >> 16u)) / 4294967295.; }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return v; }

    void main() {
      vec2 px = at * vec2(${width}, ${height}), q = right * px.x + down * px.y + start;       // q rides with the signs
      vec3 shown = texture(plate, at).rgb, room = linear(shown * dusk);
      vec3 tube = texture(neon, at).rgb;      // red: its shape and cable, green: lit, blue: hot core
      vec3 pane = texture(glass, at).rgb;     // red: lit, green: black letters, blue: red ones
      vec3 glow = texture(spill, at).rgb;     // red: neon near, green: neon far, blue: panes
      vec3 extra = texture(sheen, at).rgb;    // red: neon mirrored, green: lamps mirrored, blue: caps and clips
      // The clip fades in. Undo that, and this is how much light each place gives back.
      vec3 surface = linear(shown / fade);
      vec3 lamp = wide > .5 ? vec3(1., .62, .30) : vec3(1., .96, .84);

      // On the wall: light first, then the glass tubes.
      vec3 back = room + surface * RED * (glow.r * 1.05 + glow.g * 1.1) + surface * lamp * glow.b * .5 * wide;
      back += (RED * extra.r + lamp * extra.g) * (.035 + .5 * surface);
      back = mix(back, room * .35 + surface * RED * glow.r * .25, tube.r * (1. - tube.g));
      // The glass is deep red at its rim and nearly white inside; the gas is never quite even.
      float gas = .84 + .3 * noise(q * .045 + 7.), side = smoothstep(.1, .95, tube.b);
      back = mix(back, (mix(RED * vec3(.95, .8, .7), RED * 1.5 + vec3(.3, .22, .06), smoothstep(0., .4, side)) + vec3(.7, .74, .46) * side * side) * gas, tube.g);
      back = mix(back, room * .12 + RED * .035 * glow.r, extra.b);

      // The door is lit from inside, by a bulb behind frosted glass that hands have wiped.
      float on = smoothstep(0., .5, pane.r), clear = smoothstep(.02, .11, room.g);
      vec3 letters = (1. - .97 * pane.g) * mix(vec3(1.), vec3(.6, .012, .01), pane.b);
      float frost = .5 * noise(q * .8) + .5 * noise(q * .37), wiped = fbm(vec2(q.x * .008 + q.y * .004, q.y * .05 - q.x * .012)), hands = smoothstep(.5, .7, fbm(q * .03 + 3.)) * smoothstep(190., 30., length((q - vec2(1650, 560)) * vec2(1., .7)));
      float dirt = smoothstep(.35, .75, fbm(q * vec2(.02, .012))) * smoothstep(620., 860., q.y);
      float bulb = exp(-dot(q - vec2(1706, 296), q - vec2(1706, 296)) / 9500.), lit = pow(pane.r, 1.35) * (.93 + .1 * frost) * (.9 + .2 * wiped) * (1. - .12 * hands) * (1. - .22 * dirt);
      float pin = smoothstep(.8, .86, noise(q * .4)) * step(.6, noise(q * .05 + 4.));            // the film on the glass has pinholes
      vec3 film_ = mix(letters, vec3(.3), .3 * pin * pane.g);
      vec3 door = mix(room, (lamp * (1.02 + room.g) + vec3(.7, .62, .46) * bulb) * lit, on) * mix(vec3(1.), film_, .3 + .7 * on);

      // The windows only get brighter, and only where they are bright: their bars and the
      // popups are dark, so they stay in front by themselves. Unlit, the letters are only
      // just there. Behind each pane stand tubes, one of them tired.
      float stand = abs(fract(q.x / 196. + .2) - .5) * 2., which = hash(vec2(floor(q.x / 196. + .2), 3)), even = (.74 + .36 * smoothstep(1., .1, stand) * (.45 + .75 * which)) * (.8 + .4 * fbm(q * vec2(.006, .0025))) * (1. - .3 * smoothstep(.45, .75, fbm(q * vec2(.012, .02) + 40.)) * smoothstep(330., 590., q.y));
      vec3 window = room * (1. + lamp * 4.3 * pane.r * even) * mix(vec3(1.), letters, .08 + .92 * on);
      back = wide > .5 ? mix(back, door, max(on, pane.g)) : mix(back, window, clear);

      // People stand in front, and light from behind catches their edge.
      float person = texture(subject, at).a, around = 0.;
      for (float i = 0.; i < 16.; i++) {
        float far = mod(i, 2.) < .5 ? .007 : .016;
        around += texture(subject, at + far * vec2(cos(i * .3927) / 1.78, sin(i * .3927))).a / 16.;
      }
      vec3 behind = RED * glow.g * 2.6 + lamp * glow.b;
      vec3 front = room + (surface + .02) * behind * person * (1. - around) * 3.;

      // The lens: bright signs bleed a little into what is beside them.
      float veil = textureLod(neon, at, 5.).g + .6 * textureLod(neon, at, 6.5).g;
      vec3 light = mix(back, front, person) + RED * (glow.g * .01 + veil * .035);
      if (wide > .5) light += lamp * (textureLod(glass, at, 5.).r + textureLod(glass, at, 6.5).r) * .006;
      vec3 over = max(light - .7, 0.);
      colour = vec4(pow(min(light, .7) + over / (1. + over / .3), vec3(1. / 2.2)), 1.);
    }`);
const CUT = 2.5;

// A lamp with a bad start, frame by frame. Neon stutters; a whole window may dip only
// once, as large flashes are hard on the eyes.
const NEON_START = [1, .12, .8, .3, .95, .8], PANE_START = [.7, .3];
const lamp = (t, on, start) => {
  const frame = Math.floor((t - on) * stage.fps + .01);
  return frame < 0 ? 0 : start[frame] ?? 1;
};

// Neon letters as one bent tube each, 100 high.
const TUBES = {
  D: "M0 12V100H28C54 100 64 78 64 50C64 22 54 0 28 0H10",
  A: "M0 100L32 0L64 100M12 68H52", Y: "M0 0L32 50L64 0M32 50V100",
  T: "M0 0H60M30 0V100", H: "M0 0V100M58 0V100M0 50H58",
  R: "M0 100V0H34C62 0 62 52 34 52H0M30 52L60 100", E: "M56 0H0V100H56M0 50H46",
};
const bend = (text, x, y, tall, broad, step) => {
  const tube = new Path2D();
  for (const [i, letter] of [...text].entries())
    tube.addPath(new Path2D(TUBES[letter]), new DOMMatrix([broad, 0, 0, tall, x + i * step, y]));
  return tube;
};
const NEON = [["DAY", 1150, 58, 1.7, 1.62, 132, .1], ["THREE", 1150, 272, 1.18, .88, 79, .27]]
  .map(([text, x, y, tall, broad, step, on]) => [bend(text, x, y, tall, broad, step), on, fittings(text, x, y, tall, broad, step)]);
const CABLE = new Path2D("M1150 272C1138 340 1146 450 1136 528");

// What holds it: every piece of tube ends in a blacked-out cap, and sits in two clips.
function fittings(text, x, y, tall, broad, step) {
  const caps = new Path2D(), clips = new Path2D(), pipe = document.createElementNS("http://www.w3.org/2000/svg", "path");
  for (const [i, letter] of [...text].entries()) for (const piece of TUBES[letter].split("M").filter(Boolean)) {
    pipe.setAttribute("d", `M${piece}`);
    const long = pipe.getTotalLength(), at = (far) => { const p = pipe.getPointAtLength(far); return [x + i * step + p.x * broad, y + p.y * tall]; };
    for (const [from, to] of [[0, 3 / tall], [long, long - 3 / tall]]) { caps.moveTo(...at(from)); caps.lineTo(...at(to)); }
    for (const share of [.27, .71]) {
      const [a, b] = at(long * share), [c, d] = at(long * share + 1), far = Math.hypot(c - a, d - b) / 9;
      clips.moveTo(a - (d - b) / far, b + (c - a) / far); clips.lineTo(a + (d - b) / far, b - (c - a) / far);
    }
  }
  return { caps, clips };
}

const sheet = () => Object.assign(document.createElement("canvas"), { width, height }).getContext("2d");
const neon = sheet(), glass = sheet(), spill = sheet(), sheen = sheet(), sheets = [neon, glass, spill, sheen];

const line = (pen, tube, thick, colour, level = 1, blur = 0) => {
  pen.filter = blur ? `blur(${blur}px)` : "none";
  pen.globalAlpha = level;
  pen.strokeStyle = colour;
  pen.lineWidth = thick;
  pen.stroke(tube);
};
const say = (text, x, y, capitals, colour) => {
  glass.font = `${capitals / .7}px "Bebas Neue"`;
  glass.fillStyle = colour;
  glass.fillText(text, x, y);
};
// A row of a cinema board: two rails across the pane, and each letter on a card of its
// own, hung by hand. The card shows at its edges, and the letter shades the pane behind.
const row = (text, x, y, capitals, colour, [from, to]) => {
  glass.fillStyle = "rgb(0 120 0)";
  for (const rail of [y - capitals - 13, y + 8]) { glass.fillRect(from, rail, to - from, 5); glass.fillStyle = "rgb(0 84 0)"; }
  glass.font = `${capitals / .7}px "Bebas Neue"`;
  for (const [i, letter] of [...text].entries()) {
    const wide = glass.measureText(letter).width, off = (n) => Math.sin((x + i * 37) * n) ;
    if (letter !== " ") {
      glass.save(); glass.translate(x + wide / 2 + 1.5 * off(3.1), y + 2.2 * off(1.7)); glass.rotate(.017 * off(5.3));
      glass.fillStyle = "rgb(0 24 0)"; glass.fillRect(-wide / 2, -capitals - 9, wide, capitals + 18);
      glass.strokeStyle = "rgb(0 60 0)"; glass.lineWidth = 2; glass.strokeRect(-wide / 2, -capitals - 9, wide, capitals + 18);
      glass.filter = "blur(8px)"; glass.fillStyle = "rgb(0 70 0)"; glass.fillText(letter, -wide / 2 + 7, 9);
      glass.filter = "blur(2.6px)"; glass.fillStyle = colour; glass.fillText(letter, -wide / 2, 0);
      glass.restore();
    }
    x += wide;
  }
};
// A pane with a lamp behind it at x, y: brightest there, and its light around it.
const shine = (x, y, reach, draw, level, blur) => {
  for (const [pen, soft, channel] of [[glass, blur, "255 0 0"], [spill, 46, "0 0 255"]]) {
    const light = pen.createRadialGradient(x, y, 0, x, y, reach);
    light.addColorStop(0, `rgb(${channel})`);
    light.addColorStop(1, `rgb(${channel} / .35)`);
    pen.filter = `blur(${soft}px)`;
    pen.globalAlpha = level;
    pen.fillStyle = light;
    draw(pen);
  }
  glass.globalAlpha = 1;
};

const desk = () => {
  sheen.beginPath();
  for (const [x, y] of [[190, 775], [480, 744], [1705, 736], [1882, 779]]) sheen.lineTo(x, y);
  sheen.clip();
};

// The office, as it stands in the frame at 2.0 s.
function wide(t) {
  for (const pen of sheets) pen.setTransform(...stage.ride(2.0));
  line(neon, CABLE, 3, "#f00");
  for (const [tube, on, { caps, clips }] of NEON) {
    const frame = Math.floor(t * stage.fps + .01), level = lamp(t, on, NEON_START) * (.965 + .035 * Math.sin(frame * 2.7 + on * 90));      // mains hum
    line(neon, tube, 13, "#f00", 1, .8);
    line(neon, tube, 13, "#0f0", level, .8);
    line(neon, tube, 5, "#00f", level, 1.9);
    line(sheen, clips, 3.5, "#00f", .5, .6);
    line(sheen, caps, 13, "#00f", 1, .8);
    line(spill, tube, 26, "#f00", level, 13);
    line(spill, tube, 60, "#0f0", level, 85);
    // The picture beside it hangs a little off the wall, so its glass holds the sign.
    sheen.save();
    sheen.beginPath(); sheen.rect(388, 78, 700, 462); sheen.clip();
    sheen.transform(-.62, 0, .02, 1, 1770, 14);
    line(sheen, tube, 15, "#f00", level * .75, 7);
    sheen.restore();
    // And the desk, long and soft.
    sheen.save();
    desk(); sheen.transform(1, 0, 0, -.16, 0, 800);
    line(sheen, tube, 40, "#f00", level * .5, 16);
    sheen.restore();
  }
  // All the glass in the door, but not the handle or the desk in front of it.
  shine(1740, 400, 430, (pen) => {
    pen.beginPath();
    for (const [x, y] of [[1592, 190], [1880, 190], [1880, 781], [1710, 735], [1592, 735],
      [1592, 593], [1616, 593], [1622, 586], [1622, 494], [1616, 487], [1592, 487]]) pen.lineTo(x, y);
    pen.moveTo(1814, 804);
    for (const [x, y] of [[1880, 804], [1880, 853], [1752, 853], [1752, 822], [1808, 820]]) pen.lineTo(x, y);
    pen.fill();
  }, lamp(t, 1.83, PANE_START), 1);
  sheen.save();
  desk(); sheen.filter = "blur(14px)"; sheen.globalAlpha = lamp(t, 1.83, PANE_START); sheen.fillStyle = "#0f0"; sheen.fillRect(1606, 700, 262, 120);
  sheen.restore();
  glass.textAlign = "center";
  say("THIS", 1744, 362, 98, "#0f0");
  say("VIDEO", 1744, 488, 98, "#0f0");
  say("IS", 1744, 614, 98, "#0f0");
}

// Her window wall, as it stands at 2.6 s: three panes, one lamp behind each.
function close(t) {
  for (const pen of sheets) pen.setTransform(...stage.ride(2.6));
  for (const [x, broad, on] of [[-60, 588, 2.66], [534, 866, 3.16], [1446, 580, 3.5]])
    shine(x + broad / 2, 230, 900, (pen) => pen.fillRect(x, 82, broad, 508), lamp(t, on, PANE_START), 8);
  // The popups keep their own light.
  glass.globalCompositeOperation = "source-over";
  glass.fillStyle = "#000";
  glass.fillRect(150, 418, 342, 97);
  glass.fillRect(1425, 285, 460, 95);
  glass.globalCompositeOperation = "lighter";
  glass.filter = "blur(2.6px)";
  row("A PAIN", 152, 250, 116, "#0f0", [-60, 528]);
  row("IN THE", 872, 212, 80, "#0f0", [534, 1400]);
  row("ASS.", 1490, 250, 116, "#00f", [1446, 2026]);
}

stage.draw(async (t) => {
  await document.fonts.load('100px "Bebas Neue"');
  for (const pen of sheets) {
    pen.reset();
    pen.fillRect(0, 0, width, height);
    pen.globalCompositeOperation = "lighter";
    pen.lineCap = pen.lineJoin = "round";
  }
  (t < CUT ? wide : close)(t);
  const back = new DOMMatrix(stage.ride(t < CUT ? 2.0 : 2.6)).inverse();
  // The clip fades in from .28, as `probe` read off the wall. It stops short of full
  // light here: in a dim room, lamps count.
  const fade = Math.min(1, .28 + .72 * t / 1.85);
  show({
    plate: stage.image("plate"), subject: stage.image("subject"), neon: neon.canvas, glass: glass.canvas, spill: spill.canvas, sheen: sheen.canvas,
    right: [back.a, back.b], down: [back.c, back.d], start: [back.e, back.f],
    wide: t < CUT ? 1 : 0, fade, dusk: t < CUT ? Math.min(fade, .66) / fade : .84,
  });
});
