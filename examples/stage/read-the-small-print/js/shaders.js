const COMMON = `#version 300 es
  precision highp float; precision highp int; in vec2 at; out vec4 o; uniform vec2 size, cam, middle; uniform float zoom, seed; uniform vec4 fly;
  float hash(ivec2 p, int k) { uvec3 v = uvec3(p, k) * uvec3(1597334673u, 3812015801u, 2798796415u); uint h = v.x ^ v.y ^ v.z; h = (h ^ (h >> 15)) * 2246822519u; h = (h ^ (h >> 13)) * 3266489917u; return float((h ^ (h >> 16)) >> 8) / 16777216.; }
  float noise(vec2 p, int k) { vec2 i = floor(p), f = p - i; ivec2 n = ivec2(i); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(n, k), hash(n + ivec2(1, 0), k), f.x), mix(hash(n + ivec2(0, 1), k), hash(n + 1, k), f.x), f.y) * 2. - 1.; }
  vec2 screen() { return (at - .5) * size; }                       // pixels from the middle
  vec2 place(vec2 p) { return cam + p / zoom; }                     // where on the sheet, counted from the full stop, so that it stays exact however deep one is
  vec2 rush(vec2 p) { return p * fly.x + fly.yz; }                  // how far this point travels while the shutter is open
  // The sheet has a tooth of every size. Which sizes one sees depends only on how near one is.
  float tooth(vec2 q, float blur, float low, float high) { float sum = 0., top = log2(zoom / low), k = ceil(top); for (int i = 0; i < 9; i++) { float wide = zoom / exp2(k); if (wide > high) break; float w = smoothstep(low, low * 2., wide) * (1. - smoothstep(high * .5, high, wide)) * exp(-pow(blur / wide, 2.) * 3.); float a = k * 1.7; if (w > .01) sum += w * wide * noise(mat2(cos(a), sin(a), -sin(a), cos(a)) * q * exp2(k) + vec2(k * 13.7, k * 5.3), int(k) + 40); k -= 1.; } return sum; }
`;
