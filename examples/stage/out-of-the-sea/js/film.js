const PLAIN = [.2, 1.9];
// Word, when it rises, when it goes under again.
const RISING = [["LIVE", 2.2, 5.35], ["IN", 2.55, 5.42], ["IT.", 2.8, 5.49]];
const SMALL = ["These", 2.0, 5.3];
const HORIZON = [.597, .588];            // at the left and right edge, from the top

const paint = stage.shader(sea, `
    uniform sampler2D plate, words; uniform vec2 horizon; uniform float time, frame;
    // For each word: how far down it still is, how hard it stirs the sea, how far up it is
    // wet (all in pixels); and where the second and third begin.
    uniform vec3 sunk, stir, wet; uniform vec2 parts;
    const float FOOT = 436.; const vec2 SIZE = vec2(1280, 720);

    uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
    float dice(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + 1.), f.x), f.y) - .5;
    }
    float fbm(vec2 p) { float v = .5, a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return v; }
    vec3 photo(vec2 p) { return pow(textureLod(plate, p, 0.).rgb, vec3(2.2)); }
    int part(float x) { return x < parts.x ? 0 : x < parts.y ? 1 : 2; }
    // Red in the drawing is a letter that stands in the sea, blue the small word above.
    float stands(vec2 p, float lod) { return p.y < 0. ? 0. : textureLod(words, p / SIZE, lod).r; }
    vec3 glow(vec2 p) {                    // the letters' light, wider and wider
      float sum = 0.;
      for (float k = 4.; k < 8.; k++) sum += dot(textureLod(words, p, k).rb, vec2(1));
      return vec3(1., .83, .6) * sum / 4.;
    }

    // Concrete that has stood here for years. "p" is a place on the screen.
    vec3 concrete(vec2 p, bool side) {
      int k = part(p.x); vec2 q = vec2(p.x, p.y - sunk[k]); float up = FOOT - q.y;                  // q stays with the letter
      float board = floor(up / 31.), joint = abs(fract(up / 31. + .5) - .5) * 31., fine = fbm(q * .21), broad = fbm(q * .017 + 3.);
      vec3 c = vec3(.86, .8, .68) * (.74 + .16 * dice(vec2(board, 3)) + .3 * (broad - .5) + .5 * (fine - .5));
      c *= 1. - .3 * smoothstep(1.3, .3, joint + noise(q * .2)) - .1 * smoothstep(.1, .3, noise(vec2(q.x * .05 + board * 9., q.y * .9)));
      vec2 hole = vec2(fract(q.x / 58. + .3 * board) * 58. - 29., fract(up / 62.) * 62. - 15.); c *= 1. - .6 * smoothstep(2.6, 1.6, length(hole));
      c *= 1. - .5 * smoothstep(.3, .37, noise(mat2(.36, .27, -.27, .36) * q) + .2 * (broad - .5));              // air bubbles
      float run = fbm(vec2(q.x * .16, q.y * .008)), drip = fbm(vec2(q.x * .45, q.y * .016 + 7.));      // what the rain brought down
      c *= 1. - .5 * smoothstep(.5, .72, run) * smoothstep(-10., 90., up); c *= 1. - .3 * smoothstep(.52, .7, drip);
      float rust = smoothstep(.58, .7, fbm(vec2(q.x * .1 + 40., q.y * .006))) * smoothstep(.35, .6, drip); c = mix(c, c * vec3(1.05, .55, .28), .75 * rust);
      float sea = up + 15. * (fbm(vec2(q.x * .07, 2.)) - .5) + 8. * (fine - .5);
      c = mix(c, c * .6 + .24, .55 * smoothstep(60., 52., sea) * smoothstep(38., 48., sea));             // salt, then weed, then black
      c = mix(c, vec3(.05, .075, .045) * (.5 + 1.3 * fine), .94 * smoothstep(34., 12., sea));
      float soaked = smoothstep(14., -14., up - wet[k] - 60. * (fbm(vec2(q.x * .11, time * .3)) - .5)); c *= 1. - .38 * soaked;
      if (side) return c * mix(vec3(.08, .1, .14), vec3(.3, .28, .25), smoothstep(700., 560., p.x));      // the right sides see the bright cloud
      vec2 e = vec2(1.6, 0); vec2 rim = vec2(stands(p - e, 1.6) - stands(p + e, 1.6), stands(p - e.yx, 1.6) - stands(p + e.yx, 1.6));
      vec2 g = mat2(.6, .5, -.5, .6) * q, rough = vec2(fbm(g + vec2(.35, 0)) - fbm(g), fbm(g + vec2(0, .35)) - fbm(g));
      float lamp = 1. + 1.5 * dot(rim, vec2(.6, -.8)) + 1.5 * dot(rough, vec2(-.6, .8)) + .1 * (p.x / 1280. - .5) + .0011 * up;
      float shine = soaked * pow(clamp(fbm(vec2(q.x * .3, q.y * .03 - time * 3.)), 0., 1.), 4.) * 1.6;            // water running off
      return (1. - exp(-3.3 * c * clamp(lamp, .1, 2.4))) * vec3(1.02, 1., .95) + shine * vec3(.5, .6, .66);     // lit hard, so that they read
    }
    // All that stands there: fronts, and sides that run away to the horizon.
    vec4 letters(vec2 p) {
      float front = stands(p, 0.); vec4 seen = vec4(0);
      if (front < .99) {
        vec2 away = p - vec2(640, 420); float deep = 0.;
        for (float i = 1.; i < 15.; i++) if (stands(p + away * i * .0034, 0.) > .5) { deep = i; break; }
        if (deep > 0.) seen = vec4(concrete(p, true) * (1. - .02 * deep) * (1. - .8 * smoothstep(.5, .8, stands(p, 2.6))), 1);      // darker in a narrow gap
      }
      return front > .004 ? mix(seen, vec4(concrete(p, false), 1), front) : seen;
    }

    void main() {
      vec2 p = at * SIZE; int k = part(p.x); float shore = mix(horizon.x, horizon.y, at.x), level = shore * SIZE.y;
      // The sea laps at whatever stands in it.
      float by = smoothstep(.02, .5, stands(vec2(p.x, level - 5.), 3.2)), busy = 1. + 2.6 * stir[k];
      float lap = by * busy * (1.6 + 5. * noise(vec2(p.x * .035 + time * .5, time * .8)) + 3.4 * noise(vec2(p.x * .13 - time * .9, time * 1.6)));
      vec3 mist = photo(vec2(at.x, shore - .035)) * 1.5 + vec3(.012, .02, .024); vec3 light;
      float deep = max(at.y - shore, 0.) / (1. - shore);
      if (at.y - shore + lap / SIZE.y < 0.) {
        vec2 drift = vec2(noise(at * 3. + time * .12), noise(at * 3. + 9. + time * .12)) * .012 * smoothstep(0., .25, shore - at.y);
        vec3 sky = photo(vec2(at.x + drift.x, min(at.y + drift.y, shore - .002)));
        vec4 solid = letters(p); float small = textureLod(words, at, 0.).b;
        light = sky + (sky * 4. + .008) * glow(at);
        // Air lies between: thickest along the water, in slow banks.
        float up = level - p.y, air = .07 + .3 * exp(-up / 26.) * (.5 + 1.2 * fbm(vec2(p.x * .006 - time * .12, up * .03))) + .1 * exp(-up / 90.);
        light = mix(light, mix(solid.rgb / max(solid.a, .01) * .92, mist, min(air, .8)), solid.a);
        light = mix(light, mist, .2 * exp(-up / 14.)); light = mix(light, vec3(.9, .81, .66), small * .97);
        // Spray, thrown up where it breaks the surface.
        float reach = 8. + 60. * stir[k], thrown = by * smoothstep(reach, 0., up + 20. * noise(vec2(p.x * .05, time * 2.)));
        float drops = smoothstep(.45, 1., .6 * fbm(vec2(p.x * .13, p.y * .09 + time * 9.)) + .4 * fbm(p * .5 + vec2(0, time * 40.)) + .55 * thrown - .12) + .8 * step(.982, dice(vec2(p.x * .7, p.y * .5 + floor(time * 60.) * 3.)));
        light = mix(light, vec3(.5, .56, .58), clamp(drops * thrown * (.25 + stir[k]), 0., .85));
      } else {
        // Waves: long near the horizon, larger and slower to the eye close by.
        vec2 wave = vec2(at.x * 26. / (deep + .12), 9. / (deep + .1));
        float swell = noise(wave * vec2(.5, 1.) + vec2(time * .5, time * 1.6)) + .5 * noise(wave * vec2(1.3, 2.3) + vec2(-time * .8, time * 2.4))
          + .35 * noise(wave * vec2(3.1, 5.7) + vec2(time, time * 4.)) + .1 * noise(wave * vec2(6., 13.) + vec2(-time * 2., time * 6.));
        float surf = smoothstep(.55, .8, deep);
        vec2 sway = vec2(swell * .004, swell * .006 * deep + surf * .007 * sin(time * 1.0472));
        vec3 water = photo(vec2(at.x + sway.x, max(at.y + sway.y, shore + .004)));
        vec2 mirror = vec2(at.x + swell * (.008 + .035 * deep), shore - (at.y - shore) * 1.05 + swell * (.03 + .1 * deep));
        float facet = smoothstep(-.3, .45, swell);
        vec4 solid = letters(mirror * SIZE);
        vec3 back = (solid.rgb * .62 + vec3(.6, .54, .44) * textureLod(words, mirror, 0.).b * step(0., mirror.y)) * facet + glow(mirror) * .07;
        light = water * (1. - .45 * solid.a * facet * exp(-deep * 2.4)) + back * exp(-deep * 2.6) + water * 2.2 * glow(vec2(at.x, shore - .1)) * (1. - .5 * deep);
        light += vec3(.2, .26, .28) * smoothstep(.62, .95, swell + .25 * noise(wave * vec2(19., 31.))) * exp(-deep * 3.) * glow(vec2(at.x, shore - .1));   // glints
        // White water round their feet, in broken rings that slide outward.
        float out_ = deep * (1. - shore) * SIZE.y, near = smoothstep(.03, .5, stands(vec2(p.x + 14. * noise(vec2(out_ * .2, time)), level - 5.), 3.4)), wide = 5. + 5. * noise(vec2(p.x * .03, time * .5)) + 26. * stir[k];
        float lace = fbm(vec2(p.x * .11, out_ * .5 - time * 1.2)) + .3 * fbm(vec2(p.x * .5, out_ * 1.4 + time)), foam = near * smoothstep(.62, .84, lace + .45 * exp(-out_ / wide) - .16 * smoothstep(0., 40., out_)) * exp(-out_ / (wide * 2.2));
        light = mix(light, vec3(.55, .62, .63) * (.75 + .5 * noise(p * .7)), clamp(foam * 1.15, 0., .92));
        light = mix(light, mist, .3 * exp(-out_ / 9.));
      }
      light *= 1. - .35 * dot(at - .5, at - .5);
      vec3 c = pow(light, vec3(1. / 2.2)); float bright = dot(c, vec3(.3, .55, .15)), g = 0.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) g += (dice(gl_FragCoord.xy + vec2(x, y) + frame * 131.) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .45 : .2);
      colour = vec4(c + g * (.018 + .05 * sqrt(clamp(bright, 0., 1.)) * (1.1 - bright)), 1);
    }`);

const ink = new OffscreenCanvas(1280, 720).getContext("2d", { willReadFrequently: true });
const clamp = (x) => Math.min(1, Math.max(0, x));
// How far under water, 1 to 0 and back: up fast with a long landing, down gathering speed.
const under = (t, from, to) => (1 - clamp((t - from) / 1.1)) ** 4 + clamp((t - to) / .5) ** 3;

stage.draw(async (t) => {
  await document.fonts.load('900 40px "Inter Display"');
  plain.style.visibility = t >= PLAIN[0] - .001 && t < PLAIN[1] - .001 ? "visible" : "hidden";
  const foot = 720 * .592;
  ink.reset();
  ink.fillStyle = "#f00";
  ink.font = '900 252px "Inter Display"'; ink.letterSpacing = "-7px"; ink.wordSpacing = "8px";
  const line = RISING.map(([text]) => text).join(" "), left = 640 - ink.measureText(line).width / 2 + 4;
  let x = left;
  const sunk = [], stir = [], wet = [], parts = [];
  for (const [text, from, to] of RISING) {
    const place = x, now = under(t, from, to), since = t - from;
    sunk.push(now * 235); parts.push(place - 20); stir.push(clamp(Math.abs(under(t + .02, from, to) - under(t - .02, from, to)) * 9));
    wet.push(16 + 220 * (1 - clamp((since - .5) / 2.2)) ** 2);
    if (t > from && t < to + .5) stage.says(text, () => ink.fillText(text, place, foot + 10 + now * 235));
    x += ink.measureText(text + " ").width;
  }
  const [text, from, to] = SMALL;
  if (t >= from - .001 && t < to) {
    ink.fillStyle = "#00f"; ink.font = '600 42px "Inter Display"'; ink.letterSpacing = "-1px";
    stage.says(text, () => ink.fillText(text, left + 14, foot - 202));
  }
  paint({ plate: stage.image("plate"), words: ink.canvas, horizon: HORIZON, time: t, frame: Math.floor(t * stage.fps + .01),
    sunk, stir, wet, parts: parts.slice(1) });
});
