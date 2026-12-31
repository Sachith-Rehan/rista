// The living photograph: one full-screen shader that lights the photos, sets the type behind the bottle,
// and pours each flavour up over the last one.
import { scenes } from './content.js';

const VERT = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = vec2(a.x*.5+.5, .5-a.y*.5); gl_Position = vec4(a,0.,1.); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D iA, iB, wA, wB, mSoft, mWater, grain;
uniform vec3 gA, gB; uniform vec2 res, mouse; uniform float t, pour, dA, dB, watA, watB, live, open;

float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return textureLod(grain,(i+f+.5)/256.,0.).r; }   // one lookup instead of four hashes
float fbm(vec2 p){ return n(p)*.62+n(p*2.6+7.)*.38; }

// screen -> photo coordinates. The photo always fits the screen height, so the whole bottle shows;
// wider screens continue the dark background sideways as a mirror image.
vec2 cover(vec2 p, float zoom){
  float s = res.x/res.y, r = 16./9.; vec2 q = p-.5;
  q.x *= s/r;
  return q/zoom + vec2(.5,.5);
}

vec3 scene(sampler2D img, sampler2D word, vec3 glow, vec2 p, float d, float wat){
  float zoom = 1.0 + .05*smoothstep(-1.,1.,d);
  vec2 lean = (mouse-.5)*.012*live;
  vec2 u = cover(p, zoom+.015) + lean;
  float floorY = mix(smoothstep(.80,.86,u.y), 0., wat);

  // moving water: the wet floor ripples, and everything drifts when we are under the surface
  float w1 = 0., w2 = 0.;
  if (floorY>0.) { w1 = sin(u.y*150.-t*2.6+4.*n(vec2(u.x*9.,t*.5))); w2 = n(vec2(u.x*26., u.y*70.-t*1.5))-.5; u.x += live*floorY*(w1*.0011+w2*.0045)*mix(.35,1.,smoothstep(.05,.13,abs(u.x-.5))); }
  if (wat>.5) { vec2 sea = vec2(n(u*7.+vec2(t*.25,t*.2))-.5, n(u*7.+vec2(-t*.2,t*.28)+9.)-.5); u += live*sea*.011*mix(.12,1.,smoothstep(.07,.16,abs(u.x-.5))); }
  vec3 c = texture(img,u).rgb;

  vec3 m = wat>.5 ? texture(mWater,u).rgb : texture(mSoft,u).rgb;
  float bottle = m.r;

  // type standing behind the bottle, lit by the drink
  float spread = .5*pow(max(0.,abs(d)-.32),1.4) + (1.-open)*.09, side = sign(p.x-.5);
  vec2 wp = p + vec2(-side*spread,0.) + lean*1.6;
  float inHalf = step(0., (wp.x-.5)*side);
  float a = texture(word, wp).r*inHalf;
  float shade = 1.-.62*(wat>.5 ? texture(mWater,u-vec2(.018,.012)).g : texture(mSoft,u-vec2(.018,.012)).g);     // the bottle's soft shadow
  float beam = exp(-pow(abs(p.x-.5-(mouse.x-.5)*.5*live)*1.5*min(1.,res.x/res.y),1.6)*2.2);
  float smoke = fbm(vec2(p.x*3.2+t*.03, p.y*2.6+t*.05));
  float lum = dot(c,vec3(.3,.59,.11));
  vec3 ink = glow*(.20+1.02*beam)*(.50+.95*smoke)*(1.-.34*smoothstep(.22,.62,p.y)) + lum*glow*.9;
  ink = mix(ink, mix(vec3(1.),glow,.25)*(.72+.3*smoke), wat*.75);
  float keep = 1.-bottle;
  float splash = wat>.5 ? smoothstep(.34,.62,lum)*.75 : 0.;                      // bubbles pass in front
  c = mix(c, ink*shade, a*keep*(1.-splash)*smoothstep(1.,.45,abs(d))*.94);

  // its reflection in the wet stone
  if (wat<.5) {
    if (floorY>0.) {
    float my = 1.62-p.y; vec2 rp = vec2(wp.x+live*(w1*.004+w2*.03), my);
    float ra = (texture(word,rp+vec2(0,.012)).r+texture(word,rp-vec2(0,.012)).r+texture(word,rp+vec2(.006,0)).r+texture(word,rp-vec2(.006,0)).r)*.25*inHalf;
    c += glow*ra*floorY*keep*.13*smoothstep(1.,.5,abs(d));
    }
    // cold vapour rolling off the bottle
    float v1 = fbm(vec2(u.x*5.-t*.06, u.y*4.+t*.13)), band = smoothstep(.25,.75,u.y)*smoothstep(1.,.82,u.y);
    c += (glow*.5+.16)*pow(v1,2.6)*band*.34*(1.-bottle*.75)*live;
  } else {
    float ray = pow(n(vec2((p.x-.5)*(9./(p.y+.55))+t*.12, t*.16)),3.);           // sun through the surface
    c += vec3(.55,.85,1.)*ray*(1.-p.y)*.34*(1.-bottle*.6);
    vec2 cu = u*vec2(16.,9.); float ca = abs(n(cu+t*.5)-n(cu*1.1-t*.45+4.)); c += vec3(.6,.9,1.)*pow(1.-ca,16.)*.16*(1.-p.y);
  }
  c += glow*exp(-length((p-vec2(.5+(mouse.x-.5)*.6*live,.45))*vec2(res.x/res.y,1.))*3.6)*.07*(1.-bottle);
  return c;
}

// rising bubbles: xy = how far they bend the view, z = rim light
vec3 bubbles(vec2 p, float amt){
  vec3 r = vec3(0.); float asp = res.x/res.y;
  for (int k=0;k<3;k++){
    float s = 7.+float(k)*7.; vec2 q = vec2(p.x*asp, p.y+t*(.10+.05*float(k)))*s; vec2 id = floor(q);
    float rnd = h(id+float(k)*17.); if (rnd > amt) continue;
    vec2 c = .5+.26*vec2(sin(t*1.7+rnd*40.),cos(rnd*70.)); float R = .07+.2*h(id+3.3); vec2 d = fract(q)-c; float l = length(d)/R;
    if (l<1.) { r.xy += -d/R*l*l*.022; r.z += smoothstep(.62,1.,l)*smoothstep(1.,.93,l)*.65 + .9*smoothstep(.3,.0,length(d/R-vec2(-.35,-.4))); }
  }
  return r;
}

void main(){
  vec2 p = v; vec3 c;
  float slosh = sin(pour*3.14159);
  if (pour<=0.) c = scene(iA,wA,gA,p,dA,watA);
  else {
    float asp = res.x/res.y, x = p.x*asp;
    float lvl = mix(1.13,-.13,pour) + slosh*((p.x-.5)*.10*sin(pour*7.+t*.6) + .022*sin(x*5.+t*2.3) + .012*sin(x*11.-t*3.1) + .02*(n(vec2(x*3.,t*.9))-.5));
    float d = p.y-lvl, e = 1.6/res.y;
    float in_ = smoothstep(-e,e,d);
    vec3 b = bubbles(p, .34*slosh);
    vec3 A = vec3(0.), B = vec3(0.);
    if (in_<1.) { float up = exp(d*26.); A = scene(iA,wA,gA,p+vec2(0.,up*.012),dA,watA); A += gB*up*.32; }
    if (in_>0.) {
      float near = exp(-d*7.);
      vec2 bend = vec2(n(vec2(x*4.,p.y*5.-t))-.5, n(vec2(x*4.+5.,p.y*5.+t))-.5)*(.012*slosh+.05*near) + vec2(0.,-near*.045) + b.xy;
      B = scene(iB,wB,gB,p+bend,dB,watB);
      float body = slosh*.5*exp(-d*1.5);
      B = mix(B, B*.45+gB*(.16+.34*near), body);                                   // the drink itself, tinting the view
      B += gB*near*near*.22 + mix(gB,vec3(1.),.55)*b.z*(.35+.4*near)*slosh;
      B += mix(gB,vec3(1.),.8)*exp(-pow(d*res.y/3.2,2.))*.95;                       // bright meniscus
      B *= 1.-.45*exp(-pow((d-.012)*res.y/7.,2.));
    }
    c = mix(A,B,in_);
  }
  vec2 q = v-.5; c *= 1.-.55*pow(length(q*vec2(1.05,.95))*1.32,3.);
  c += (h(v*res+fract(t)*91.)-.5)*.028;
  o = vec4(c,1.);
}`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export function createStage(canvas, { still }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name; U[n] = gl.getUniformLocation(pr, n); }
  ['iA', 'iB', 'wA', 'wB', 'mSoft', 'mWater', 'grain'].forEach((n, i) => gl.uniform1i(U[n], i));

  const texture = (src, old, wrap = gl.CLAMP_TO_EDGE) => {
    const t = old ?? gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const dust = new Uint8Array(256 * 256 * 4).map(() => Math.random() * 255), grain = gl.createTexture();
  gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, grain); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, dust);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const blank = document.createElement('canvas'); blank.width = blank.height = 2; blank.getContext('2d').fillRect(0, 0, 2, 2);
  const none = texture(blank), photos = [], words = [], masks = [none, none], asked = new Set();
  const load = async (url) => { const i = new Image(); i.src = url; await i.decode(); return i; };
  const small = innerWidth < 800 ? '-m' : '';
  const photo = (i) => { if (i < 0 || i >= scenes.length || asked.has(i)) return photos[i]; asked.add(i); return photos[i] = load(`/scenes/${scenes[i].id}${small}.webp`).then((im) => { photos[i] = texture(im, null, gl.MIRRORED_REPEAT); return photos[i]; }).catch(() => { asked.delete(i); photos[i] = undefined; }); };
  const isTex = (p) => p && !(p instanceof Promise);

  // The words are drawn to fit the space left and right of the bottle, whatever the screen shape.
  const pad = document.createElement('canvas');
  const setType = () => {
    const W = canvas.clientWidth, H = canvas.clientHeight, k = Math.min(1, 1600 / Math.max(W, H)), tall = H > W;
    pad.width = Math.round(W * k); pad.height = Math.round(H * k); const x = pad.getContext('2d');
    const imgH = H * k, gap = imgH * (tall ? .116 : .143), room = Math.min(pad.width / 2 - gap - pad.width * (tall ? .03 : .082), imgH * .62);
    scenes.forEach((s, i) => {
      x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, pad.width, pad.height); x.fillStyle = '#fff';
      x.font = '800 400px "Archivo Variable"'; x.fontStretch = tall ? 'extra-condensed' : 'expanded'; x.textBaseline = 'alphabetic';
      const size = s.word.map((w) => { const m = x.measureText(w); return { l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight }; }), cap = x.measureText('H').actualBoundingBoxAscent;
      const widest = Math.max(size[0].w, size[1].w), sy = Math.min(room / widest * (tall ? 2.4 : 1.12), imgH * .4 / cap), mid = pad.height * (tall ? .40 : .42);
      s.word.forEach((w, n) => { const sx = room / size[n].w, left = n ? pad.width / 2 + gap : pad.width / 2 - gap - room; x.setTransform(sx, 0, 0, sy, left + size[n].l * sx, mid + cap * sy / 2); x.fillText(w, 0, 0); });
      words[i] = texture(pad, words[i]);
    });
  };

  let ratio = Math.min(devicePixelRatio, 1.5), timed = false;
  const size = () => { canvas.width = Math.round(canvas.clientWidth * ratio); canvas.height = Math.round(canvas.clientHeight * ratio); gl.viewport(0, 0, canvas.width, canvas.height); };
  size();
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  const started = performance.now(); let opened = null;

  return {
    async ready() {
      const [a, b] = await Promise.all([load('/scenes/mask.png'), load('/scenes/mask-water.png'), photo(0), document.fonts.load('800 400px "Archivo Variable"')]);
      masks[0] = texture(a); masks[1] = texture(b); setType(); opened = performance.now();
    },
    resize() { size(); if (words.length) setType(); },
    draw(pos, pour, mouse, now) {
      const base = Math.min(scenes.length - 1, Math.floor(pos)), next = Math.min(base + 1, scenes.length - 1);
      photo(base); photo(next); photo(base + 2);
      const A = isTex(photos[base]) ? base : null, hasB = isTex(photos[next]); if (A === null) return false;
      const set = (s, i, d) => { bind(s === 'A' ? 0 : 1, photos[i]); bind(s === 'A' ? 2 : 3, words[i] ?? none); gl.uniform3fv(U['g' + s], rgb(scenes[i].glow)); gl.uniform1f(U['d' + s], d); gl.uniform1f(U['wat' + s], scenes[i].id === 'water' ? 1 : 0); };
      set('A', A, pos - base); set('B', hasB ? next : base, pos - next); bind(4, masks[0]); bind(5, masks[1]);
      const since = opened ? (performance.now() - opened) / 1600 : 0, ease = 1 - Math.pow(1 - Math.min(1, since), 4);
      gl.uniform1f(U.open, still ? 1 : ease); gl.uniform1f(U.pour, hasB && next !== base ? pour : 0); gl.uniform1f(U.t, still ? 4 : (now - started) / 1000); gl.uniform1f(U.live, still ? 0 : 1);
      gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform2f(U.mouse, ...mouse); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!timed && !still) {                                                         // one speed test, then pick the sharpest size that stays smooth
        timed = true; const px = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        gl.uniform1f(U.pour, .5); gl.drawArrays(gl.TRIANGLES, 0, 3); wait(); const t0 = performance.now(); for (let i = 0; i < 4; i++) { gl.drawArrays(gl.TRIANGLES, 0, 3); wait(); }
        const cost = (performance.now() - t0) / 4, best = Math.max(.7, Math.min(ratio, ratio * Math.sqrt(10 / cost))); if (best < ratio) { ratio = best; size(); }
      }
      return true;
    },
  };
}
