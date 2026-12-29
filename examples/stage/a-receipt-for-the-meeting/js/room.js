// ---------------------------------------------------------------- the room: pictures from `blender/`, put together again with moving light, and the paper with its print
const lin = (h) => [1, 3, 5].map((i) => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
const V0 = `#version 300 es
in vec2 p; out vec2 q; void main(){ q=p*.5+.5; gl_Position=vec4(p,0,1); }`;
// the paper: where it is comes from paper.json, `s` is the length along it from where it is printed
const V1 = `#version 300 es
in vec4 a; in float w; uniform mat4 M; uniform float zoom,fat; uniform vec2 f,shake; out float s; out float x; out float d;
void main(){ vec4 c=M*vec4(a.x+w*fat,a.yz,1.); vec2 u=c.xy/c.w*.5+.5; u=f+(u-shake-f)*zoom; gl_Position=vec4((u*2.-1.)*c.w,c.z,c.w); s=a.w; x=w*fat; d=c.w; }`;
const F1 = `#version 300 es
precision highp float; in float s,x,d; out vec4 o; uniform vec2 out_,again; uniform sampler2D strip,tile,pen; uniform float len,rep,s0,focus,soft,half_; uniform vec4 penAt; uniform int mode;
float ink(float y,float b){ if(y<0.||y>len) return 0.; return 1.-texture(strip,vec2(x/half_*.5+.5,y/len),b).r; }
void main(){ if(s>out_.y+1e-5) discard; if(mode==0){ o=vec4(0,1.-smoothstep(half_*1.01,half_*1.25,abs(x)),0,0); return; } if(s<s0){ o=vec4(0,1,0,0); return; }
  if(!gl_FrontFacing){ o=vec4(0,1,0,0); return; }
  float b=clamp(log2(1.+abs(d-focus)/focus*soft),0.,5.)-.35, k=0., pn=0.;
  for(int i=0;i<21;i++){ float e=float(i)/20.; if(again.x>-1.){ float y=s-mix(again.x,again.y,e); k+=1.-texture(tile,vec2(x/half_*.5+.5,-y/rep),b).r; } else { float y=mix(out_.x,out_.y,e)-s; k+=ink(y,b); vec2 u=(vec2(x+half_,y)-penAt.xy)/(penAt.zw-penAt.xy); if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.) pn+=texture(pen,u,b).a; } }
  o=vec4(k/21.,1.,0.,pn/21.); }`;
const V2 = `#version 300 es
in vec3 a; in vec2 u; uniform mat4 M; uniform float zoom; uniform vec2 f,shake; out vec2 v; void main(){ vec4 c=M*vec4(a,1.); vec2 q=c.xy/c.w*.5+.5; q=f+(q-shake-f)*zoom; gl_Position=vec4((q*2.-1.)*c.w,c.z,c.w); v=u; }`;
const F2 = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D badge; void main(){ o=vec4(0,0,texture(badge,v).a,0); }`;
const F3 = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform sampler2D pa,ps,ca,cs,pos,cpos,gobo,print_; uniform float zoom,mixc,grow,wind,glow,paint,grain,lamp; uniform vec2 f,shake,R; uniform vec3 sun,sky,c0,c1,ink;
vec3 L(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
vec3 un(vec3 c){ c=floor(c*255.+.5); return vec3((c.r*8.+floor(c.b/32.))/2047.,(c.g*8.+mod(floor(c.b/4.),8.))/2047.,mod(c.b,4.)/3.); }
vec3 at(sampler2D pos,vec2 u){ vec2 n=vec2(textureSize(pos,0)),p=u*n-.5,i=floor(p),k=p-i; ivec2 a=ivec2(i),m=ivec2(n)-1; 
  #define P(x,y) un(texelFetch(pos,clamp(a+ivec2(x,y),ivec2(0),m),0).rgb)
  return (mix(mix(P(0,0),P(1,0),k.x),mix(P(0,1),P(1,1),k.x),k.y)-vec3(.5,.5,0))*vec3(10.,10.,1.); }
float hash(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
void main(){ vec2 u=f+(q-f)/zoom+shake, up=vec2(u.x,1.-u.y); vec4 pr=texture(print_,q); vec3 A=L(texture(pa,up).rgb), S=L(texture(ps,up).rgb);
  if(mixc>0.){ vec3 A0=L(texture(ca,up).rgb),S0=L(texture(cs,up).rgb); float k=max(pr.g,grow); A=mix(A0,A,k); S=mix(S0,S,k); }
  // leaves in front of the window, in two layers
  vec3 g3=at(pos,up); if(mixc>0.) g3=mix(at(cpos,up),g3,pr.g); vec2 g=g3.xy; float bl=g3.z*6.5; float w1=sin(wind*.9)*.012+sin(wind*2.3)*.004, w2=sin(wind*.7+2.)*.016;
  float a=texture(gobo,g/2.1+vec2(w1,w1*.5+wind*.0016),bl).r, b=texture(gobo,g.yx/2.7+vec2(.37+w2,.2-w2*.4),bl).r; float leaf=mix(mix(a*mix(.55,1.,b),.74,g3.z*.75),1.,glow*.55);
  A*=sky*(1.+.10*glow); S*=sun*mix(.16,1.12,leaf)*(1.+.12*glow);
  vec3 c=(A+S*1.15)*vec3(.98,1.04,1.19)*1.08;
  // the machine in another paint: what red light is missing tells how much paint is there
  float lit=c.r;
  if(paint>0.){ float red=1.-smoothstep(paint*.55,paint,c.g/max(c.r,1e-4)); vec3 lt=vec3(1.,.93,.82); float k=max(0.,c.r-c.g/.93)/(c0.r-c0.g); c+=red*k*lt*(c1-c0); }
  c=mix(c,vec3(.93,.90,.85)*(.12+1.05*clamp(lit,0.,1.2)),pr.b*.94);
  c*=mix(vec3(1.),ink*.8,min(1.,pr.r*1.14)*step(.001,pr.g)); c*=mix(vec3(1.),vec3(.03,.09,.62),pr.a);
  vec3 h=L(textureLod(pa,up,5.).rgb)*sky+L(textureLod(ps,up,5.).rgb)*sun; c+=h*h*.035;
  c*=1.04; c=mix(c,1.-exp(-(c-.62)/.38)*.38,step(.62,c)); float y=dot(c,vec3(.25,.65,.1)); c=mix(vec3(y),c,1.06);
  vec2 e=(q-.5)*vec2(1.,min(1.,R.y/R.x)); c*=1.-.34*dot(e,e); c=max(c,0.); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
  c+=(hash(gl_FragCoord.xy+grain*17.)-.5)*.013; o=vec4(c,1.); }`;
// the shadow of leaves, drawn once: it repeats, and the page moves it
function leaves() {
  const N = 1024, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, N, N); let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647); g.filter = "blur(7px)";
  const leaf = (x, y, a, l, w, k) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (x + dx < -300 || x + dx > N + 300 || y + dy < -300 || y + dy > N + 300) continue; g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.globalAlpha = k; g.fillStyle = "#000"; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .3, -w, l * .7, -w, l, 0); g.bezierCurveTo(l * .7, w, l * .3, w, 0, 0); g.fill(); g.restore(); } };
  for (let i = 0; i < 7; i++) { let x = rnd() * N, y = rnd() * N, a = rnd() * 6.3, bend = (rnd() - .5) * .12; for (let k = 0; k < 13; k++) { x += Math.cos(a) * 30; y += Math.sin(a) * 30; a += bend; const l = 150 * Math.sin((k + 2) / 15 * Math.PI) + 40; leaf(x, y, a + .95, l, 15, .8); leaf(x, y, a - .95, l, 15, .8); } }
  return c;
}
export async function room(canvas, TALL, W, art) {
  canvas.width = innerWidth; canvas.height = innerHeight; const g = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, alpha: false }), aniso = g.getExtension("EXT_texture_filter_anisotropic"), X = canvas.width, Y = canvas.height, way = TALL ? "tall" : "wide";
  const prog = (v, f, at) => { const p = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(k); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); } at.forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n] = g.getUniformLocation(p, n); } return { p, u }; };
  const P0 = prog(V0, F3, ["p"]), P1 = prog(V1, F1, ["a", "w"]), P2 = prog(V2, F2, ["a", "u"]);
  const tex = (src, { near, repeat } = {}) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); const wrap = repeat ? g.REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wrap); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wrap); if (near) { g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); } else { g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); if (aniso) g.texParameterf(g.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); } return t; };
  const file = async (n) => { const i = new Image(); i.src = `assets/room/${way}-${n}`; await i.decode(); return i; };
  const [paper, cams] = await Promise.all(["paper", way + "-cams"].map(async (n) => (await fetch(`assets/room/${n}.json`)).json())), pics = {};
  await Promise.all(["a", "b", "c", "d"].map(async (n) => { const [pa, ps, pos] = await Promise.all([file(`${n}-pa.webp`), file(`${n}-ps.webp`), file(`${n}-pos.png`)]); pics[n] = { pa: tex(pa), ps: tex(ps), pos: tex(pos, { near: true }) }; })); pics.a.ca = tex(await file("a-ca.webp")); pics.a.cs = tex(await file("a-cs.webp")); pics.a.cpos = tex(await file("a-cpos.png"), { near: true });
  const buf = (list) => { const o = g.createVertexArray(); g.bindVertexArray(o); list.forEach(([d, n], i) => { g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(d), g.STATIC_DRAW); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 0, 0); }); return o; };
  const full = buf([[[-1, -1, 3, -1, -1, 3], 2]]), pts = [], side = []; for (const [s, x, y, z] of paper.p) for (const w of [-1, 1]) { pts.push(x, y, z, s); side.push(w * paper.half); } const ribbon = buf([[pts, 4], [side, 1]]);
  // the name on the slope in front of the paper
  const [[y0, z0], [y1, z1]] = paper.logo, m = TALL ? .52 : .86, w = TALL ? .036 : .026, cx = TALL ? 0 : .058, up = Math.hypot(y1 - y0, z1 - z0), h = w / 2 / up, on = (k) => [y0 + (y1 - y0) * k, z0 + (z1 - z0) * k + .0006], B = [[-w, m - h / 1, 0, 1], [w, m - h / 1, 1, 1], [-w, m, 0, 0], [w, m, 1, 0]], plate = buf([[B.flatMap(([x, k]) => [x + cx, ...on(k)]), 3], [B.flatMap(([, , a, b]) => [a, b]), 2]]);
  const T = { strip: tex(art.strip), tile: tex(art.again, { repeat: true }), badge: tex(art.badge), gobo: tex(leaves(), { repeat: true }), pen: tex(document.createElement("canvas")) }, len = art.strip.height / (1024 / (paper.half * 2)), rep = art.again.height / (1024 / (paper.half * 2));
  // the print is drawn smoothly into a picture of its own first
  const ms = g.createFramebuffer(), rc = g.createRenderbuffer(), rd = g.createRenderbuffer(); g.bindFramebuffer(g.FRAMEBUFFER, ms); g.bindRenderbuffer(g.RENDERBUFFER, rc); g.renderbufferStorageMultisample(g.RENDERBUFFER, 4, g.RGBA8, X, Y); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, rc); g.bindRenderbuffer(g.RENDERBUFFER, rd); g.renderbufferStorageMultisample(g.RENDERBUFFER, 4, g.DEPTH_COMPONENT24, X, Y); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, rd);
  const flat = g.createTexture(), fb = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, flat); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, X, Y); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, flat, 0);
  const use = (P, set, texs) => { g.useProgram(P.p); for (const [k, v] of Object.entries(set)) { const u = P.u[k]; if (u == null) continue; if (k === "M") g.uniformMatrix4fv(u, false, v); else if (k === "mode") g.uniform1i(u, v); else if (typeof v === "number") g.uniform1f(u, v); else g["uniform" + v.length + "fv"](u, v); } Object.entries(texs).forEach(([k, t], i) => { if (P.u[k] == null) return; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(P.u[k], i); }); };
  const FOCUS = { a: [.60, 14], b: [.38, 9], c: [.48, 1.6], d: [1.4, .5] }, S0 = { a: .0305, b: .0285, c: 0, d: 0 }, c0 = lin("#d8371f"), c1 = lin(W.MACHINE), ink = lin(W.INK);
  return { draw(o) {
    const M = cams[o.room], f = [o.f[0], 1 - o.f[1]], view = { M, zoom: o.zoom, f, shake: o.shake }; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, T.pen); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, o.pen); g.generateMipmap(g.TEXTURE_2D);
    g.bindFramebuffer(g.FRAMEBUFFER, ms); g.viewport(0, 0, X, Y); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.disable(g.BLEND);
    if (o.room === "a") { g.disable(g.DEPTH_TEST); use(P2, view, { badge: T.badge }); g.bindVertexArray(plate); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
    const pr = { ...view, out_: o.out, again: o.again ?? [-9, -9], len, rep, s0: S0[o.room], focus: FOCUS[o.room][0], soft: FOCUS[o.room][1], half_: paper.half, penAt: art.penAt ?? o.penAt }; g.bindVertexArray(ribbon);
    if (o.room === "a" && o.out[1] < .6) { g.colorMask(false, true, false, false); g.disable(g.DEPTH_TEST); use(P1, { ...pr, fat: 1.25, mode: 0 }, T); g.drawArrays(g.TRIANGLE_STRIP, 0, side.length); g.colorMask(true, true, true, true); }
    g.enable(g.DEPTH_TEST); g.clear(g.DEPTH_BUFFER_BIT); if (o.again) g.colorMask(true, true, true, true); else g.colorMask(true, true, false, true); use(P1, { ...pr, fat: 1, mode: 1 }, T); g.drawArrays(g.TRIANGLE_STRIP, 0, side.length); g.colorMask(true, true, true, true);
    g.bindFramebuffer(g.READ_FRAMEBUFFER, ms); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, fb); g.blitFramebuffer(0, 0, X, Y, 0, 0, X, Y, g.COLOR_BUFFER_BIT, g.NEAREST); g.bindFramebuffer(g.FRAMEBUFFER, null); g.disable(g.DEPTH_TEST);
    const p = pics[o.room], young = o.room === "a" && o.out[1] < .6; use(P0, { zoom: o.zoom, f, shake: o.shake, R: [X, Y], mixc: young ? 1 : 0, grow: Math.min(1, Math.max(0, (o.out[1] - .30) / .2)), wind: o.wind, glow: o.glow, grain: o.grain, lamp: o.lamp, sun: o.day.sun, sky: o.day.sky, c0, c1, ink, paint: W.MACHINE.toLowerCase() === "#d8371f" ? 0 : { a: .62, b: .62, c: 0, d: .3 }[o.room] }, { pa: p.pa, ps: p.ps, ca: pics.a.ca, cs: pics.a.cs, pos: p.pos, cpos: pics.a.cpos, gobo: T.gobo, print_: flat }); g.bindVertexArray(full); g.drawArrays(g.TRIANGLES, 0, 3); g.finish();
  } };
}
