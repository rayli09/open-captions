// Draws model.glb and film.json (see rooms/make.py) in WebGL2, for when there is no finished 3D film to lay the words over.
// One picture is the mean of many quick ones. Each has its own moment within the shutter, its own place in the lens, its own sun within the sun's
// width and light from one direction of the sky, so motion, depth, soft shadows and dark corners all come out of the same sum.
// With `clear`, what is behind the model stays see-through, for things that stand on a page.
async function rooms(canvas, { samples, clear } = {}) {
  const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true }); gl.getExtension("EXT_color_buffer_float");
  const card = gl.getExtension("WEBGL_debug_renderer_info"), slow = /swiftshader|llvmpipe|softpipe|lavapipe|software/i.test(gl.getParameter(card ? card.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); samples ??= slow ? 24 : 96; // four seconds a picture without a graphics card
  const unzip = async (url) => new Response((await fetch(url)).body.pipeThrough(new DecompressionStream("gzip")));
  const [data, film] = await Promise.all([unzip("assets/model.glb.gz").then((r) => r.arrayBuffer()), unzip("assets/film.json.gz").then((r) => r.json())]);

  // ------------------------------------------------ sums
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const frame = (z) => { const x = unit(cross(Math.abs(z[1]) > .99 ? [0, 0, 1] : [0, 1, 0], z)); return [x, cross(z, x), z]; };
  const look = (eye, [x, y, z]) => new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  const radical = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  // [x, y, z, turn] or [x, y, z, qx, qy, qz, qw, size], as the player reads them
  const matrix = (q) => {
    if (q.length < 8) { const c = Math.cos(q[3] ?? 0), s = Math.sin(q[3] ?? 0); return new Float32Array([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, q[0], q[1], q[2], 1]); }
    const n = Math.hypot(q[3], q[4], q[5], q[6]), [x, y, z, w] = [q[3] / n, q[4] / n, q[5] / n, q[6] / n], s = q[7];
    return new Float32Array([s * (1 - 2 * (y * y + z * z)), s * 2 * (x * y + z * w), s * 2 * (x * z - y * w), 0, s * 2 * (x * y - z * w), s * (1 - 2 * (x * x + z * z)), s * 2 * (y * z + x * w), 0, s * 2 * (x * z + y * w), s * 2 * (y * z - x * w), s * (1 - 2 * (x * x + y * y)), 0, q[0], q[1], q[2], 1]);
  };

  // ------------------------------------------------ the model
  const view = new DataView(data), long = view.getUint32(12, true), doc = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, long))), start = 28 + long;
  const rich = (c, k) => { const y = .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; return c.map((v) => clamp(y + (v - y) * k, .002, .95)); };
  // pictures inside the GLB, such as a label or a screen
  const skins = await Promise.all((doc.textures ?? []).map(async ({ source }) => { const i = doc.images[source], b = doc.bufferViews[i.bufferView], picture = await createImageBitmap(new Blob([data.slice(start + (b.byteOffset ?? 0), start + (b.byteOffset ?? 0) + b.byteLength)], { type: i.mimeType }), { premultiplyAlpha: "none" }); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, picture); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; }));
  const paints = doc.materials.map((m) => { const p = m.pbrMetallicRoughness ?? {}, l = film.looks?.[m.name]; return { color: l ? rich((p.baseColorFactor ?? [1, 1, 1]).slice(0, 3), l.rich ?? 1.2) : (p.baseColorFactor ?? [1, 1, 1]).slice(0, 3), skin: p.baseColorTexture ? skins[p.baseColorTexture.index] : null, rough: p.roughnessFactor ?? 1, metal: p.metallicFactor ?? 1, coat: m.extensions?.KHR_materials_clearcoat?.clearcoatFactor ?? 0, glow: l?.glow ?? [0, 0, 0], glowAt: l?.glow_at }; });
  const shapes = doc.meshes.map(({ primitives: [p] }) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const load = (i, target, Kind) => { const a = doc.accessors[i], b = doc.bufferViews[a.bufferView], n = a.count * { VEC3: 3, VEC2: 2, SCALAR: 1 }[a.type], from = start + (b.byteOffset ?? 0) + (a.byteOffset ?? 0); gl.bindBuffer(target, gl.createBuffer()); gl.bufferData(target, new Kind(data.slice(from, from + n * Kind.BYTES_PER_ELEMENT)), gl.STATIC_DRAW); return a.count; };
    for (const [k, name] of ["POSITION", "NORMAL"].entries()) { load(p.attributes[name], gl.ARRAY_BUFFER, Float32Array); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 0, 0); }
    if (p.attributes.TEXCOORD_0 !== undefined) { load(p.attributes.TEXCOORD_0, gl.ARRAY_BUFFER, Float32Array); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0); }
    const small = doc.accessors[p.indices].componentType === 5123, box = doc.accessors[p.attributes.POSITION], middle = box.min ? box.min.map((v, i) => (v + box.max[i]) / 2) : [0, 0, 0];
    return { vao, middle, small, count: load(p.indices, gl.ELEMENT_ARRAY_BUFFER, small ? Uint16Array : Uint32Array), paint: paints[p.material] };
  });
  const ways = new Map((film.ways ?? []).map((w) => [w.name, w.at])), still = matrix([0, 0, 0, 0]);
  const parts = doc.nodes.map((n) => ({ shape: shapes[n.mesh], way: n.name.includes(":") ? ways.get(n.name.split(":")[0]) : null }));
  const kinds = [...new Set(parts.map((p) => p.way))];

  // ------------------------------------------------ the painters
  const program = (v, f) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(k); gl.shaderSource(o, "#version 300 es\nprecision highp float; precision highp sampler2DShadow;\n" + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); const at = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; at[n] = gl.getUniformLocation(p, n); } return { p, at }; };
  const dark = program("layout(location=0) in vec3 p; uniform mat4 view, model; void main(){ gl_Position = view * model * vec4(p, 1.); }", "void main(){}");
  const lit = program(`layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 uv; uniform mat4 view, model; out vec3 at, up; out vec2 on;
    void main(){ vec4 w = model * vec4(p, 1.); at = w.xyz; up = mat3(model) * n; on = uv; gl_Position = view * w; }`, `
    in vec3 at, up; in vec2 on; uniform sampler2D skin; uniform float skinned; out vec4 o; uniform vec3 eye, sun, sunColor, dome, sky, zenith, color, glow, bounce; uniform vec4 stuff; uniform mat4 sunView, domeView; uniform sampler2DShadow sunMap, domeMap; uniform vec2 slack; uniform vec3 mist; uniform vec3 misty;
    float open(sampler2DShadow m, mat4 v, vec3 n, vec3 l, float k){ vec4 q = v * vec4(at + n * k * (.6 + 1.6 * sqrt(max(0., 1. - dot(n, l) * dot(n, l)))), 1.); vec3 c = q.xyz * .5 + .5; if (any(lessThan(c, vec3(0.))) || any(greaterThan(c, vec3(1.)))) return 1.; return texture(m, c); }
    float shine(vec3 n, vec3 v, vec3 l, float r){ vec3 h = normalize(v + l); float a = r * r, a2 = a * a, d = dot(n, h) * dot(n, h) * (a2 - 1.) + 1., k = a * .5, nv = max(dot(n, v), .02), nl = max(dot(n, l), 0.); return a2 / (3.1416 * d * d) * .25 / ((nv * (1. - k) + k) * (nl * (1. - k) + k)) * nl; }
    void main(){
      vec3 n = normalize(up), v = normalize(eye - at); if (dot(n, v) < 0.) n = -n;
      float rough = stuff.x, metal = stuff.y, coat = stuff.z, f = pow(1. - max(dot(n, v), 0.), 5.), nl = max(dot(n, sun), 0.);
      float s = nl > 0. ? open(sunMap, sunView, n, sun, slack.x) : 0., d = dot(n, dome) > 0. ? open(domeMap, domeView, n, dome, slack.y) : 0.;
      vec3 paint = color; if (skinned > .5) { vec4 k = texture(skin, on); if (k.a < .5) discard; paint *= k.rgb; }
      vec3 base = mix(vec3(.04), paint, metal), above = mix(sky, zenith, max(dome.y, 0.));
      // the dome's directions come as often as they are high, so each counts by how the wall is turned to it
      vec3 light = sunColor * nl * s / 3.1416 + above * 4. * max(dot(n, dome), 0.) * d + bounce * (.55 + .45 * d) * (.75 - .25 * n.y);
      vec3 c = paint * (1. - metal) * light;
      vec3 r = reflect(-v, n), far = mix(bounce * 2.2, mix(sky, zenith, max(r.y, 0.)) * 3., smoothstep(-.1, .3, r.y));
      c += (base + (1. - base) * f * (1. - rough)) * (sunColor * s * min(shine(n, v, sun, max(rough, .12)), 6.) / 3.1416 + far * (1. - rough * .8) * (.4 + .6 * d));
      c += coat * (.04 + .96 * f) * (sunColor * s * min(shine(n, v, sun, .16), 9.) / 3.1416 + far * (.4 + .6 * d));
      c = mix(c + glow, mist, min(misty.z, 1. - exp(-misty.x * max(0., length(eye - at) - misty.y)))); o = vec4(min(c, vec3(9.)), 1.);
    }`);
  const blit = "const vec2 c[3] = vec2[](vec2(-1., -1.), vec2(3., -1.), vec2(-1., 3.)); void main(){ gl_Position = vec4(c[gl_VertexID], 0., 1.); }";
  const develop = program(blit, `uniform sampler2D sum; uniform vec3 how; out vec4 o; // samples, exposure, contrast
    void main(){ vec4 all = texelFetch(sum, ivec2(gl_FragCoord.xy), 0) / how.x; vec3 c = all.rgb / max(all.a, 1e-4) * how.y; float y = dot(c, vec3(.2126, .7152, .0722));
      c = pow(max(c, 0.) / .18, vec3(how.z)) * .18; c = c * (1. + c / 6.) / (1. + c * 1.04 + .03); float d = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(d), c, .84 + .5 * (1. - smoothstep(.02, .32, d))), 0.);
      c = mix(12.92 * c, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); o = vec4(c, 1.) * all.a; }`);

  const W = canvas.width, H = canvas.height, SIDE = 2048;
  const map = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT32F, SIDE, SIDE); for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); return { t, f }; };
  const sunMap = map(), domeMap = map(), layer = (kind) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, kind, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
  const once = gl.createFramebuffer(), one = layer(gl.RGBA16F), depth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
  gl.bindFramebuffer(gl.FRAMEBUFFER, once); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, one, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  const total = gl.createFramebuffer(), all = layer(gl.RGBA32F); gl.bindFramebuffer(gl.FRAMEBUFFER, total); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, all, 0); gl.getExtension("EXT_float_blend");
  const copy = program(blit, "uniform sampler2D sum; out vec4 o; void main(){ o = texelFetch(sum, ivec2(gl_FragCoord.xy), 0); }"), empty = gl.createVertexArray();

  // ------------------------------------------------ one moment
  const fps = film.fps, last = film.shots.length - 1, cuts = film.cuts ?? [];
  const around = (t) => { const x = clamp(t * fps, 0, last), i = Math.floor(x + 5e-4), j = Math.min(last, i + 1); return [i, j, cuts.includes(j) ? 0 : Math.max(0, x - i)]; };
  const place = (at, [i, j, k]) => { const a = at[i], b = at[j]; if (!k || Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 4) return a; const flip = a.length > 7 && a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6] < 0 ? -1 : 1; return a.map((v, c) => v + ((c > 2 && c < 7 ? b[c] * flip : b[c]) - v) * k); };
  const sunWay = unit(film.sun_from ?? [-.62, .74, .36]), sunColor = film.sun ?? [9.5, 8.3, 6.4], sky = film.sky ?? [.12, .14, .18], zenith = film.zenith ?? [.06, .13, .26], bounce = film.bounce ?? [.4, .64, .36];
  let near = parts, seen;
  return (t) => {
    const now = around(t + 1e-6)[0], open = film.shutter?.[now] ?? film.shutter?.[0] ?? .9;
    gl.bindFramebuffer(gl.FRAMEBUFFER, total); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (let s = 0; s < samples; s++) {
      const r = (b) => radical(s + 1, b), when = around(clamp(t + 1e-6 + ((s + r(2)) / samples - .5) * open / fps, 0, 1e9)), a = film.shots[when[0]], b = film.shots[when[1]];
      const eye0 = mix(a.eye, b.eye, when[2]), at = mix(a.at, b.at, when[2]), fov = a.fov + (b.fov - a.fov) * when[2], far = Math.hypot(...sub(eye0, at)), axes = frame(unit(sub(eye0, at)));
      const spin = r(3) * 6.2832, wide = Math.sqrt(r(5)) * (a.lens ?? .00225) * far, eye = add(add(eye0, axes[0], Math.cos(spin) * wide), axes[1], Math.sin(spin) * wide), sx = -Math.cos(spin) * wide / far, sy = -Math.sin(spin) * wide / far;
      const f = 1 / Math.tan(fov * Math.PI / 360), n = Math.max(.5, far * .15), z = 400, jx = (r(7) - .5) * 2 / W, jy = (r(11) - .5) * 2 / H; // the lens moves, what is in focus stays
      const lens = new Float32Array([f * H / W, 0, 0, 0, 0, f, 0, 0, -sx * f * H / W * -1 + jx, -sy * f * -1 + jy, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]); const camera = mul(lens, look(eye, axes));
      const place0 = new Map(kinds.map((w) => [w, w ? matrix(place(w, when)) : still]));
      const paint = (prog, v) => { gl.useProgram(prog.p); gl.uniformMatrix4fv(prog.at.view, false, v); for (const p of near) { const m = place0.get(p.way); if (m[13] < -60) continue; gl.uniformMatrix4fv(prog.at.model, false, m); if (prog === lit) { const { color, rough, metal, coat, glow, glowAt, skin } = p.shape.paint, k = glowAt ? glowAt[now] : 1; gl.uniform3fv(lit.at.color, color); gl.uniform3f(lit.at.glow, glow[0] * k, glow[1] * k, glow[2] * k); gl.uniform4f(lit.at.stuff, rough, metal, coat, 0); gl.uniform1f(lit.at.skinned, skin ? 1 : 0); if (skin) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, skin); } } gl.bindVertexArray(p.shape.vao); gl.drawElements(gl.TRIANGLES, p.shape.count, p.shape.small ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, 0); } };
      if (!seen || Math.hypot(...sub(eye, seen)) > 3) { seen = eye; near = parts.map((p) => { const m = place0.get(p.way), c = p.shape.middle; return [Math.hypot(m[0] * c[0] + m[4] * c[1] + m[8] * c[2] + m[12] - eye[0], m[1] * c[0] + m[5] * c[1] + m[9] * c[2] + m[13] - eye[1], m[2] * c[0] + m[6] * c[1] + m[10] * c[2] + m[14] - eye[2]), p]; }).sort((a, b) => a[0] - b[0]).map((a) => a[1]); } // what is hidden needs no light
      const reach = far * Math.tan(fov * Math.PI / 360) * 1.75 + 5, shade = (m, way) => { const e = frame(way), l = mul(new Float32Array([1 / reach, 0, 0, 0, 0, 1 / reach, 0, 0, 0, 0, -1 / 150, 0, 0, 0, 0, 1]), look(at, e)); gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0, 0, SIDE, SIDE); gl.clear(gl.DEPTH_BUFFER_BIT); paint(dark, l); return l; };
      const round = r(3) * 6.2832, off = Math.sqrt(r(2)) * .03, sf = frame(sunWay), sun = unit(add(add(sunWay, sf[0], Math.cos(round) * off), sf[1], Math.sin(round) * off));
      const turn = ((s * .618034) % 1) * 6.2832, high = Math.sqrt(1 - (s + .5) / samples * .97), flat = Math.sqrt(1 - high * high), dome = [Math.cos(turn) * flat, high, Math.sin(turn) * flat];
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
      const sunView = shade(sunMap, sun), domeView = shade(domeMap, dome); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, once); gl.viewport(0, 0, W, H); gl.clearColor(...(clear ? [0, 0, 0, 0] : [.2, .45, .36, 1])); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(lit.p); gl.uniform3fv(lit.at.eye, eye); gl.uniform3fv(lit.at.sun, sun); gl.uniform3fv(lit.at.sunColor, sunColor); gl.uniform3fv(lit.at.dome, dome); gl.uniform3fv(lit.at.sky, sky); gl.uniform3fv(lit.at.zenith, zenith); gl.uniform3fv(lit.at.bounce, bounce); gl.uniform3fv(lit.at.mist, film.haze?.color ?? sky); gl.uniform3f(lit.at.misty, film.haze?.density ?? 0, film.haze?.start ?? 0, film.haze?.most ?? 0);
      gl.uniformMatrix4fv(lit.at.sunView, false, sunView); gl.uniformMatrix4fv(lit.at.domeView, false, domeView); gl.uniform2f(lit.at.slack, 2 * reach / SIDE, 2 * reach / SIDE);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sunMap.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, domeMap.t); gl.uniform1i(lit.at.sunMap, 0); gl.uniform1i(lit.at.domeMap, 1); gl.uniform1i(lit.at.skin, 2);
      paint(lit, camera);
      gl.bindFramebuffer(gl.FRAMEBUFFER, total); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(copy.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, one); gl.uniform1i(copy.at.sum, 0); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(develop.p); gl.bindTexture(gl.TEXTURE_2D, all); gl.uniform1i(develop.at.sum, 0); gl.uniform3f(develop.at.how, samples, film.exposure ?? .74, film.contrast ?? 1.2); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  };
}
