const shout = stage.words.findIndex((word) => /^hell/i.test(word.text)), hit = stage.words[shout].start;
const [calm, loud, there, back, wall, front] = ["calm", "loud", "there", "back", "wall", "front"].map((id) => document.getElementById(id));
const clamp = (x) => Math.min(1, Math.max(0, x));

// Letters follow each other by .035 s, or faster if the word is said faster.
const letters = [];
function set(line, words) {
  for (const { text, start, end } of words) {
    const word = document.createElement("span"), step = Math.min(.035, (end - start) / text.length);
    word.setAttribute("aria-label", text);
    [...text].forEach((letter, i) => {
      const span = document.createElement("span");
      span.textContent = letter;
      word.append(span);
      letters.push({ span, at: start - .08 + i * step });
    });
    line.append(word, " ");
  }
}
set(calm, stage.words.slice(0, shout));
set(loud, stage.words.slice(shout));

// Up from below, tilted, a little past its place, and back.
function swing({ span, at }, t) {
  const since = t - at, off = since < 0 ? 1 : Math.exp(-9.5 * since) * Math.cos(9 * since);
  span.style.transform = `translateY(${off * .78}em) rotate(${off * 9}deg)`;
  span.style.opacity = clamp(since / .17);
}

// The pen goes under the last two words, and flicks back.
const [first, last] = [...calm.children].slice(-2).map((word) => word.getBoundingClientRect());
const left = first.left, right = last.right, pen = stage.words[shout - 1].end - .12;
there.setAttribute("d", `M${left} 1022 Q${(left + right) / 2} 1000 ${right} 1004`);
back.setAttribute("d", `M${right} 1004 Q${right - 130} 1012 ${right - 230} 1034`);
function ink(path, part) {
  path.style.strokeDasharray = `${part} 2`;
  path.style.opacity = part > 0 ? 1 : 0;
}

// The poster, once: how the lamp up on the left falls on its folds, waves and tooth. .5 is flat.
const poster = Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 });
stage.shader(poster, `${TOOLS}
    // Folded, and opened again: a sharp valley, and the panels never lie quite flat.
    float crease(float x) { return -1.1 * exp(-abs(x) / 2.5) - 9. * exp(-abs(x) / 70.); }
    float tall(vec2 p) {
      return crease(p.x - 470. + 5. * noise(p.yy / 90.)) - crease(p.x - 1450. + 5. * noise(p.yy / 80.)) + crease(p.y - 556. + 5. * noise(p.xx / 90.))
        + 95. * fbm(p / 700.) + 3.5 * fbm(p / 90.) + .3 * fbm(p / 6.) + .14 * noise(p / 1.7);
    }
    void main() {
      vec2 p = at * vec2(1920, 1080), slope = vec2(tall(p + vec2(1, 0)) - tall(p - vec2(1, 0)), tall(p + vec2(0, 1)) - tall(p - vec2(0, 1))) * .5;
      vec3 n = normalize(vec3(-slope, 1)), lamp = normalize(vec3(-.6, -.5, .9));
      float lit = .5 * dot(n, lamp) / lamp.z;
      lit += .05 * smoothstep(2.6, .5, abs(p.x - 470. + 5. * noise(p.yy / 90.))) * step(.45, noise(p.yy / 6.));  // worn white on the fold
      lit *= 1.04 - .16 * pow(length((at - vec2(.36, .3)) * vec2(1.1, 1.)), 1.6);
      colour = vec4(vec3(lit), 1);
    }`)();

const DYES = [[.94, .5, .45], [.18, .52, .78], [.79, .24, .23], [.89, .69, .31]], RINGS = [DYES[1], DYES[0], [.965, .925, .87]];
const SHEETS = 14, SCRAPS = 130;
// The same bits fly behind the people and, a few of them, close to the lens.
const paper = (canvas, near) => stage.shader(canvas, `${TOOLS}
    uniform sampler2D poster, people; uniform vec3 ring[3], tint[3], dye[4]; uniform float flying;
    uniform vec4 place[${SHEETS + SCRAPS}], kind[${SHEETS + SCRAPS}];  // x, y, turn, nearness; bend, flip, dye, chance
    mat2 turned(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

    // A bent sheet: how far inside its outline, and where on the paper that is.
    float sheet(vec2 q, float bend, out vec2 on, out float along) { along = (q.x + 90.) / 60. + bend; on = vec2(q.x, q.y - 16. * sin(along)); return min(90. - abs(on.x), 42. - abs(on.y)); }
    vec4 printed(vec2 px, vec4 where_, vec4 is) {
      float big = where_.w, soft = .8 + 9. * max(big - 1.35, 0.); vec2 q = turned(where_.z) * (px - where_.xy) / big, on; float along;
      if (dot(q, q) > 15000.) return vec4(0);
      float in_ = sheet(q, is.x, on, along), n = is.w; if (in_ * big < -soft) return vec4(0);
      vec3 ink = dye[int(is.z)], stock = vec3(.95, .92, .86); vec2 r = turned(.5 * n) * on; float art = 0.;
      float s = .8 + soft / big * .7;
      if (n < .25) art = smoothstep(-s, s, abs(fract(r.x / 22.) - .5) * 22. - 5.5);
      else if (n < .45) art = smoothstep(-s, s, 4.6 - length((fract(r / 19. + vec2(.5 * mod(floor(r.y / 19.), 2.), 0.)) - .5) * 19.));
      else if (n < .65) art = smoothstep(-s, s, abs(fract((r.y + 5. * sin(r.x / 7.)) / 17.) - .5) * 17. - 5.2);
      bool back = is.y > .8;                                        // the unprinted side: the ink only shines through
      // One corner has curled over.
      float curl = dot(on, vec2(.62, .78)) - 66. + 16. * n;
      if (curl > 0.) return vec4(0);
      if (curl > -15. - 12. * n) back = !back;
      vec3 front = mix(ink, mix(stock, ink, .12), art * (.9 + .1 * noise(on / 2.))) * (.95 + .1 * noise(on / 2.3 + 90. * n));
      vec3 c = back ? mix(stock, front, .2) * .93 : front;
      float slope = cos(along), light = 1. + .24 * slope + .1 * slope * slope;
      c = c * light + (back ? .1 : .05) * front * max(-slope, 0.);     // light from behind comes through in the paper's own colour
      if (curl > -15. - 12. * n) c *= mix(1.12, .74, smoothstep(0., -15. - 12. * n, curl)); else c *= 1. - .4 * exp((curl + 15. + 12. * n) / 6.);
      c += .16 * smoothstep(1.6, .2, in_) * step(soft, 1.);           // the cut edge is lighter
      return vec4(c, 1) * smoothstep(-soft, soft, in_ * big);
    }
    vec4 scrap(vec2 px, vec4 where_, vec4 is) {
      float big = where_.w, soft = .7 + 8. * max(big - 1.7, 0.), n = is.w; vec2 q = px - where_.xy; float reach = 17. * big + soft; if (dot(q, q) > reach * reach) return vec4(0);
      float turn = cos(is.y), slim = .16 + .84 * abs(turn); q = turned(where_.z) * q / big; q.y /= slim;
      vec3 c = dye[int(is.z)]; float in_, through = 1.;
      if (n < .3) {                                                    // foil: dark, until it faces the lamp
        in_ = min(9. - abs(q.x), 3.6 - abs(q.y)); float glint = pow(abs(cos(is.y + q.x * .06 + .7)), 9.);
        c = mix(vec3(.5, .34, .12), vec3(.93, .72, .34), abs(turn)) * (.75 + .3 * noise(q / 2.5)) + 1.1 * glint * vec3(1., .95, .82);
      } else if (n < .55) { in_ = min(11. - abs(q.x + 2. * sin(q.y * .5 + n * 40.)), 9. - abs(q.y)); through = .7; c = mix(c, vec3(1), .22) * (.86 + .3 * noise(q / 3. + 50. * n)); }  // tissue
      else if (n < .75) { in_ = 6.5 - length(q); c *= .8 + .28 * abs(turn) + .1 * step(0., q.x + q.y); }
      else { q.y += 3. * sin(q.x * .35 + is.x); in_ = min(12. - abs(q.x), 3. - abs(q.y)); c *= .78 + .4 * smoothstep(-1., 1., cos(q.x * .35 + is.x)); }
      if (turn < 0. && n > .55) c = mix(c, vec3(.93, .9, .85), .45) * .84;
      return vec4(c, 1) * through * smoothstep(-soft, soft, in_ * big * slim);
    }
    void over(inout vec4 c, vec4 top) { c = top + c * (1. - top.a); }

    void main() {
      vec2 px = at * vec2(1920, 1080); vec4 c = vec4(0);
      ${near ? "" : `
      // Three sheets, each torn open wider than the one under it.
      for (int i = 0; i < 3; i++) {
        vec2 q = px - vec2(960, 480), rag = q / max(ring[i].y, 60.) * 5. + float(i) * 40.; q.x -= clamp(q.x, -ring[i].x, ring[i].x);
        float in_ = ring[i].y - length(q); if (ring[i].y < 1. || in_ < -220.) continue;
        in_ += 70. * (fbm(rag) - .5) + 7. * (noise(rag * 9.) - .5) + 3. * (noise(px / 2.6) - .5);
        float shade = .55 * exp(min(in_ + 5., 0.) / 26.); if (in_ < 0.) { over(c, vec4(vec3(.16, .05, .03) * shade, shade)); continue; }
        vec3 sheet_ = tint[i] * (.97 + .06 * noise(px / 2.7 + float(i) * 70.));
        float core = 5. + 34. * pow(noise(rag * 2.2 + 20.), 2.);         // where it tore, the white inside shows
        sheet_ = mix(vec3(.99, .97, .94) * (.86 + .16 * noise(px / 1.7) + .06 * smoothstep(0., 5., in_)), sheet_, smoothstep(core - 2., core + 2., in_ + 5. * noise(px / 3.)));
        c = mix(c, vec4(sheet_ * 2. * texture(poster, at).r, 1), smoothstep(0., 1.5, in_));
      }
      // The people keep the lamp off the wall behind them.
      float dark = 0.; for (int i = 0; i < 24; i++) { float a = float(i) * 2.4; dark += textureLod(people, at - vec2(.034, .02) + vec2(.05, .085) * sqrt((float(i) + .5) / 24.) * vec2(cos(a), sin(a)), 4.).a / 24.; }
      c.rgb *= 1. - vec3(.3, .36, .4) * dark * smoothstep(200., 1100., ring[2].y);`}
      if (flying > 0.) {
        ${near ? "" : `for (int i = 0; i < ${SHEETS}; i++) {              // what a sheet keeps off the wall
          vec2 on, q = turned(place[i].z) * (px - vec2(30, 46) - place[i].xy) / place[i].w; float along; if (dot(q, q) > 22000.) continue;
          c.rgb *= 1. - vec3(.2, .25, .28) * smoothstep(-26., 26., sheet(q, kind[i].x, on, along));
        }`}
        for (int i = ${SCRAPS + SHEETS - 1}; i >= ${SHEETS}; i--) if (place[i].w ${near ? ">" : "<"} 2.) over(c, scrap(px, place[i], kind[i]));
        for (int i = 0; i < ${SHEETS}; i++) if (place[i].w ${near ? ">" : "<"} 2.) over(c, printed(px, place[i], kind[i]));
      }
      colour = c;
    }`);
const behind = paper(wall, false), close = paper(front, true);

// Where every bit is, `t` after the burst.
const chance = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
function fly(t) {
  const place = [], kind = [];
  for (let i = 0; i < SHEETS + SCRAPS; i++) {
    const sheet = i < SHEETS;
    // Sheets leave to the two sides only: the words are above.
    const fan = (Math.floor(i / 2) + chance(i)) / (SHEETS / 2) * 1.7 - .75;
    const turn = sheet ? (i % 2 ? Math.PI - fan : fan) : chance(i) * 2 * Math.PI;
    const far = sheet ? 780 + chance(i + 200) * 260 : 440 + chance(i + 200) * 1100;
    const out = far * (1 - Math.exp(-5 * t)) + 30 * t;
    // A few come close to the lens, once they are clear of the faces, and on the side where no hands are.
    let near = sheet ? .9 + .35 * chance(i + 800) : .95 + .95 * chance(i + 800) ** 2;
    if (far > (sheet ? 960 : 1380) && Math.sin(turn) > -.1 && (!sheet || i % 2)) near = out > 760 ? 2.1 + .6 * chance(i + 850) : 0;
    place.push([960 + Math.cos(turn) * out * 1.1, 480 + Math.sin(turn) * out * .75 + 70 * t * t, chance(i + 400) * 6 + t * (chance(i + 500) - .5) * 5, Math.max(near, .01)]);
    kind.push([chance(i + 600) * 6 + t * 5, sheet ? chance(i + 650) : chance(i + 650) * 6 + t * (5 + 9 * chance(i + 660)), (i + (i >> 1)) % DYES.length, chance(i + 700)]);
  }
  return { place, kind };
}

stage.draw((t) => {
  for (const letter of letters) swing(letter, t);
  // Each ring starts a little after the one outside it: half its straight part, and its radius.
  const rings = RINGS.map((_, i) => { const p = clamp((t - hit + .1 - i * .05) / .36); return [450 * clamp(p * 3), p ** 2 * 1150, 0]; });
  const now = { poster, people: stage.image("subject"), ring: rings, tint: RINGS, dye: DYES, flying: t > hit ? 1 : 0, ...fly(Math.max(0, t - hit)) };
  wall.style.display = front.style.display = rings[0][1] ? "" : "none";
  if (rings[0][1]) { behind(now); close(now); }
  ink(there, 1 - (1 - clamp((t - pen) / .2)) ** 2);
  ink(back, clamp((t - pen - .2) / .1));
  // Cut, not faded: the burst takes over.
  for (const part of [calm, there, back]) part.style.visibility = t < hit - .02 ? "" : "hidden";
});
