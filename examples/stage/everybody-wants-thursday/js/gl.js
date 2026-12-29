// ---------------------------------------------------------------- draws flat things on a wall: silk, portraits whose faces move, frames, paddles, their shadows. Everything in wall units (1 = one frame high), y down
const V = `#version 300 es
in vec2 p; uniform vec4 box; uniform float rot,z; uniform vec3 cam; uniform float roll,asp; out vec2 q; out vec2 w; out vec2 s;
void main(){ vec2 a=p*box.zw*.5; float c=cos(rot),d=sin(rot); a=mat2(c,d,-d,c)*a+box.xy; w=a; q=p*.5+.5; vec2 e=(a-cam.xy)/cam.z*2.; e*=1./(1.-z*.9/cam.z); c=cos(roll);d=sin(roll); e=mat2(c,d,-d,c)*e; s=e; gl_Position=vec4(e.x/asp,-e.y,0,1); }`;
const LIB = `#version 300 es
precision highp float; in vec2 q,w,s; out vec4 o; uniform vec4 spot; uniform float amb,alpha,dim;
vec3 L(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
float hash(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
float light(vec2 p){ vec2 d=(p-spot.xy)/spot.z; d.y*=1.1; return mix(amb,spot.w,exp(-dot(d,d))); }
`;
const WALL = LIB + `uniform sampler2D t; uniform vec3 paint; void main(){ vec2 u=w*vec2(1.02,.705); float a=texture(t,u).r; float e=texture(t,u+vec2(.0016,.0022)).r-a; vec3 c=paint*(.42+1.15*a)+paint*max(0.,-e)*1.6; float l=light(w); c*=l*(.93+.14*vn(w*2.3)); c+=vec3(1.,.8,.5)*.012*l*a; o=vec4(c,1); }`;
const PLAIN = LIB + `uniform sampler2D t; uniform float gloss,clip; void main(){ if(w.y>clip) discard; vec4 c=texture(t,q); if(c.a<.002) discard; vec3 k=L(c.rgb/c.a); float l=mix(1.,light(w),dim); k*=l; k+=k*gloss*pow(max(0.,1.-abs(q.x*.7+q.y*.5-.55-(s.x*.22))*3.),3.)*l; o=vec4(k*c.a,c.a)*alpha; }`;
const SHADOW = LIB + `uniform vec3 sh; void main(){ vec2 a=(q-.5)*sh.xy, b=sh.xy*.5-sh.z*1.5; float d; if(alpha<0.) { d=length(a)-b.x; } else d=length(max(abs(a)-b,0.))+min(max(abs(a).x-b.x,abs(a).y-b.y),0.); float k=1.-smoothstep(-sh.z*.9,sh.z*1.4,d); o=vec4(0,0,0,k*k*(3.-2.*k)*abs(alpha)); }`;
const FACE = LIB + `uniform sampler2D t; uniform float asp_,open,smile,blink,brow; uniform vec2 gaze,turn,jit; uniform vec4 mouth; uniform vec4 lipchin; uniform vec4 eA,eB,eA2,eB2; uniform vec3 face; uniform float oval,seed;
vec4 tex(vec2 p){ return texture(t,vec2(p.x/asp_,p.y)); }
vec2 eye(vec2 p,vec4 e,vec4 l,inout float lid){ // e: corners, l: middle of the lids (upper xy, lower xy)
  vec2 c=(l.xy+l.zw+e.xy+e.zw)*.25, ux=normalize(e.zw-e.xy); if(ux.x<0.) ux=-ux; vec2 uy=vec2(-ux.y,ux.x); float W=length(e.zw-e.xy)*.5,H=max(length(l.zw-l.xy)*.5,W*.22); vec2 a=vec2(dot(p-c,ux)/W,dot(p-c,uy)/H);
  if(abs(a.x)>1.5||abs(a.y)>4.5) return p; float in_=max(0.,1.-dot(a*vec2(.82,.8),a*vec2(.82,.8))); vec2 g=gaze*vec2(W*.62,H*.42)*smoothstep(0.,.75,in_); vec2 r=p-ux*g.x-uy*g.y;
  float pr=sqrt(max(0.,1.-min(1.,a.x*a.x*.86))); float top=-pr,edge=mix(top,pr*.92,blink); if(blink>.01&&abs(a.x)<1.08&&a.y<edge+.05&&a.y>-3.6){ float k=(a.y+3.6)/(edge+3.6); float y=-3.6+k*(top+3.6)-.12*blink; r=c+ux*a.x*W+uy*y*H; lid=max(lid,blink*smoothstep(edge-1.1,edge-.1,a.y)*smoothstep(edge+.05,edge-.12,a.y)*smoothstep(1.05,.7,abs(a.x))); }
  r+=uy*brow*H*1.1*exp(-pow((a.y+3.)/1.5,2.)-pow(a.x/1.5,2.)); return r; }
void main(){ vec2 p=vec2(q.x*asp_,q.y), p0=p; if(oval>.5&&length((q-.5)*2.)>1.02) discard;
  // the head turns and nods a little: all of it moves, most in the middle of the face
  vec2 fd=(p-face.xy)/(face.z*vec2(.95,1.15)); float fw=exp(-dot(fd,fd)); p-=turn*face.z*fw; 
  float lid=0.; p=eye(p,eA,eA2,lid); p=eye(p,eB,eB2,lid);
  vec2 M=(mouth.xy+mouth.zw)*.5, ux=normalize(mouth.zw-mouth.xy), uy=vec2(-ux.y,ux.x); float W=length(mouth.zw-mouth.xy)*.5; float ch=max(dot(lipchin.zw-M,uy),W*1.1), lc=dot(lipchin.xy-M,uy);
  vec2 a=vec2(dot(p-M,ux),dot(p-M,uy)); float m=a.x/W, sq=max(0.,1.-m*m); a.y+=smile*W*.32*m*m*exp(-pow(a.y/W/1.2,2.))*step(abs(m),1.9)*smoothstep(1.9,1.2,abs(m)); a.y-=lc*sq; 
  float d0=a.y, jaw=open*exp(-pow(abs(m)/1.75,4.)), o1=open*pow(sq,.55), up=.16*o1, sy;
  if(d0<0.) sy=min(0.,d0+up*smoothstep(-W*1.1,0.,d0)); else { sy=d0; for(int i=0;i<7;i++){ float g=mix(o1,jaw,smoothstep(0.,W*.8,sy))*(1.-smoothstep(ch*.85,ch*2.1,sy)); sy=mix(sy,d0-g,.8); } sy=max(sy,0.); }
  vec3 col=L(tex(M+ux*a.x+uy*(sy+lc*sq)).rgb); col*=mix(1.,smoothstep(0.,W*.09,abs(sy)),.35*step(.002,open)*step(abs(m),1.));
  float px=length(fwidth(p0))*1.1, in_=abs(m)<1.?smoothstep(-px*.3,px,min(d0+up,o1-d0)):0.;   // how far inside the open mouth, with a soft edge
  if(in_>0.){ float y=(d0+up)/(o1+up+1e-5), n=vn(vec2(m*9.,y*7.)+seed); vec3 k=mix(vec3(.085,.022,.016),vec3(.02,.006,.006),smoothstep(.0,.8,sq*(1.-abs(y-.5)*1.4)));
    float teeth=smoothstep(.36,.26,y+m*m*.1)*smoothstep(.0,.05,y)*smoothstep(.92,.6,abs(m)); k=mix(k,vec3(.40,.33,.24)*(.72+.36*n)*(.86+.14*smoothstep(.0,.25,abs(fract(m*3.2+.5)-.5))),teeth*smoothstep(W*.12,W*.4,open));
    float tg=1.-smoothstep(.75,1.,length(vec2(m/.62,(y-1.05)/.42))); k=mix(k,vec3(.30,.075,.06)*(.7+.6*n),tg*.85); col=mix(col,k,in_); }
  col*=1.-.2*lid;
  float l=light(w); vec2 b=min(q,1.-q)*vec2(asp_,1.); float inner=smoothstep(0.,.05,min(b.x,b.y+.004))*smoothstep(-.01,.09,q.y); if(oval>.5) inner=smoothstep(1.,.86,length((q-.5)*2.+vec2(0,.05))); col*=l*mix(.42,1.,inner)*(1.08-.16*q.y); o=vec4(col,1)*alpha; }`;
const POST = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform sampler2D t; uniform float n,seed,low,fade; uniform vec2 R; float hash(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
void main(){ vec3 c=texture(t,q).rgb/n; vec2 v=(q-.5)*vec2(1.,.92); c*=1.-.75*dot(v,v); c*=1.-low*smoothstep(.5,.08,q.y)*.9; c*=fade; c=c*(1.+c*.12)/(1.+c*.28); c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(hash(q*R+seed)-.5)*.016; o=vec4(c,1); }`;
const V0 = `#version 300 es
in vec2 p; out vec2 q; void main(){ q=p*.5+.5; gl_Position=vec4(p,0,1); }`;
export const lin = (h) => [1, 3, 5].map((i) => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
export function renderer(canvas) {
  const W = (canvas.width = Math.round(innerWidth * devicePixelRatio)), H = (canvas.height = Math.round(innerHeight * devicePixelRatio)), gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true }); gl.getExtension("EXT_color_buffer_float"); gl.getExtension("EXT_float_blend"); const an = gl.getExtension("EXT_texture_filter_anisotropic");
  const sh = (k, s) => { const a = gl.createShader(k); gl.shaderSource(a, s); gl.compileShader(a); if (!gl.getShaderParameter(a, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(a)); return a; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; } return { p, u }; };
  const P = { wall: prog(V, WALL), plain: prog(V, PLAIN), shadow: prog(V, SHADOW), face: prog(V, FACE), post: prog(V0, POST) }, buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (img, repeat) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
  const target = () => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; };
  const one = target(), sum = target(), copy = prog(V0, `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform sampler2D t; void main(){ o=vec4(texture(t,q).rgb,1); }`); let cur, base;
  const set = (o) => { let unit = 0; for (const k in o) { const u = cur.u[k]; if (!u) continue; const v = o[k]; if (u[1] === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u[0], unit++); } else if (u[1] === gl.FLOAT) gl.uniform1f(u[0], v); else if (u[1] === gl.FLOAT_VEC2) gl.uniform2fv(u[0], v); else if (u[1] === gl.FLOAT_VEC3) gl.uniform3fv(u[0], v); else gl.uniform4fv(u[0], v); } };
  const quad = (kind, o) => { if (cur !== P[kind]) { cur = P[kind]; gl.useProgram(cur.p); } set({ rot: 0, z: 0, alpha: 1, dim: 1, gloss: 0, clip: 1e6, ...base, ...o }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  return { W, H, asp: W / H, tex, quad, view(v) { base = { ...v, asp: W / H }; },
    // the picture is the mean of `n` moments
    frame(n, scene, post) {
      gl.viewport(0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, sum.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      for (let i = 0; i < n; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, one.f); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); cur = null; scene(i); gl.bindFramebuffer(gl.FRAMEBUFFER, sum.f); gl.blendFunc(gl.ONE, gl.ONE); add(one.t); }
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); cur = P.post; gl.useProgram(cur.p); set({ t: sum.t, n, R: [W, H], ...post }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } };
  function add(t) { cur = copy; gl.useProgram(copy.p); set({ t }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
}
