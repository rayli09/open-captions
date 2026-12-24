const NOISE = `
    float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p)) + 65536) * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return float(q.x ^ (q.x >> 16u)) / 4294967295.; }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float clump(vec2 p, float seed) { float v = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) v += (hash(p + vec2(x, y) + seed) - .5) / float(1 + 2 * (x * x + y * y)); return v; }
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }`;
// Emulsion paint from a roller, on whatever letters `mask` holds.
const PAINT = `
    uniform sampler2D mask, room, men;
    uniform vec2 size;
    uniform vec3 ink;         // the paint, as it dries
    uniform float thick;      // 0: on the wall. More: on board, that many pixels thick
    ${NOISE}
    float letters(vec2 px, float lod) { return textureLod(mask, px / size, lod).a; }
    // How much paint lies here: the stipple of the roller, and where it ran dry.
    float stipple(vec2 p) { return .55 * noise(p * .34) + .3 * noise(p * .13 + 7.) + .15 * noise(p * .8 + 3.); }
    void main() {
      vec2 px = at * size;
      float lane = px.x / 104. + .22 * noise(vec2(px.x * .004, px.y * .004)), nth = floor(lane), across = abs(fract(lane) - .5) * 2.;
      float dry = noise(vec2(px.x * .09, px.y * .011) + nth * 9.) * .6 + noise(px * .05) * .4;

      // The edge: cut in by hand, so it strays a little, and starves where the paint was thin.
      vec2 stray = 2.2 * vec2(noise(px * .022) - .5, noise(px * .022 + 60.) - .5);
      float body = letters(px + stray, .6), deepIn = letters(px + stray, 3.6);
      float starved = smoothstep(.5, .78, dry) * smoothstep(.93, .55, deepIn) * smoothstep(.42, .62, stipple(px * 1.4));
      float cover = body * (1. - .75 * starved * step(thick, .5));

      float lumps = stipple(px), slope = stipple(px + vec2(-1.5, -1.5)) - lumps;
      float coat = .93 + .1 * noise(px * .008) - .1 * smoothstep(.86, 1., across) + .07 * (dry - .5) + .1 * (lumps - .5);
      vec3 seen = lin(ink) * coat * (1. - .85 * slope);
      seen += .01 * smoothstep(.55, .8, lumps) * vec3(1., .93, .84);       // a dull shine on the lumps

      if (thick < .5) {
        // The wall comes through: the pen on the board, the edge of its frame, the light on it all.
        vec3 here = lin(texture(room, at).rgb), about = lin(textureLod(room, at, 4.5).rgb);
        float mark = dot(here - about, vec3(.33)) / (dot(about, vec3(.33)) + .05), light = dot(lin(textureLod(room, at, 7.).rgb), vec3(.33));
        seen *= (1. + clamp(mark, -.7, .5) * .62) * mix(.74, 1.02, smoothstep(.08, .7, light));
        seen = mix(seen, here, .025 + .09 * (1. - coat));
        seen *= 1. - .5 * textureLod(men, at - vec2(30, 16) / size, 5.).a;
        colour = vec4(pow(clamp(seen, 0., 1.), vec3(1. / 2.2)), 1) * cover;
        return;
      }
      // Cut from board: sides below and to the right, a lit upper edge, corners rubbed down to the wood.
      float side = 0., reach = 0.;
      for (int i = 1; i <= 14; i++) { float k = float(i) / 14., a = letters(px - vec2(.62, 1.) * thick * k, .6); if (a > side) { side = a; reach = k; } }
      vec2 edge = vec2(letters(px + vec2(4, 0), 2.) - letters(px - vec2(4, 0), 2.), letters(px + vec2(0, 4), 2.) - letters(px - vec2(0, 4), 2.));
      float rubbed = smoothstep(.97, .7, letters(px, 2.6)) * smoothstep(.56, .7, noise(px * .045) * .6 + noise(px * .19) * .4);
      seen = mix(seen, vec3(.55, .36, .2) * (.8 + .4 * noise(px * vec2(.03, .5))), rubbed * .85);
      seen *= (1. + .45 * dot(edge, vec2(.6, .8))) * mix(1.12, .82, at.x);
      vec3 cut = mix(lin(ink) * .3, vec3(.17, .105, .06), smoothstep(.1, .3, reach)) * (.7 + .6 * noise(px * vec2(.4, .04))) * (1.1 - .5 * reach);
      seen = mix(cut, seen, body);
      float solid = max(body, side), cast_ = .6 * letters(px - vec2(26, 40), 5.) + .35 * letters(px - vec2(12, 20), 3.5);
      colour = vec4(pow(clamp(seen, 0., 1.), vec3(1. / 2.2)), 1) * solid + vec4(.03, .02, .015, 1) * cast_ * .8 * (1. - solid);
    }`;
