import * as THREE from 'three';
import { rng, TAU, lerp, BEAT, clamp, sm, F } from './util.js';
import { GLSL_NOISE } from './post.js';
import { strokesOf } from './glyph.js';

// 한 해의 마지막 밤: 강 건너 도시, 눈, 새해 불꽃. 모든 점이 시각의 식으로 움직여 어느 프레임이든 똑같이 다시 그린다
const pixelSize = (m, U) => { m.frustumCulled = false; m.onBeforeRender = r => { U.px.value = r.getRenderTarget()?.height ?? r.domElement.height; m.material.uniformsNeedUpdate = true; }; return m; };
const attrs = (n, o) => { const g = new THREE.BufferGeometry(); for (const [k, [a, s]] of Object.entries(o)) g.setAttribute(k, new THREE.BufferAttribute(a, s)); g.setDrawRange(0, n); return g; };
const DOT = `varying vec4 vC; void main(){ float d = length(gl_PointCoord-.5)*2.; if(d > 1.) discard; gl_FragColor = vec4(vC.rgb*(exp(-d*d*5.)*(1.-d*d)+.9*exp(-d*d*40.)), 1.); }`;
const PT = `float grow(float size, float w, out float dim){ float q = size*projectionMatrix[1][1]*px*.5/max(w,.1), s = max(q, 1.6); dim = (q*q)/(s*s); return s; }\n`;

// ---------- 강변 도시의 밤 ----------
/** 불 켜진 도시와 강. set(밝기, 시각, 불꽃들). 불꽃이 터지면 하늘과 건물과 물이 함께 물든다 */
export function night({ y = TALL ? -80 : -62, z = -300 } = {}) {
  const U = { k: { value: 0 }, time: { value: 0 }, H: { value: y }, g: { value: [...Array(6)].map(() => new THREE.Vector4()) }, c: { value: [...Array(6)].map(() => new THREE.Vector3()) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(TALL ? 230 : 540, TALL ? 400 : 330), new THREE.ShaderMaterial({ uniforms: U, depthWrite: false, vertexShader: `varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 v; uniform float k, time, H; uniform vec4 g[6]; uniform vec3 c[6]; ${GLSL_NOISE}
    vec3 glowAt(vec2 p){ vec3 s = vec3(0.); for(int i=0;i<6;i++){ float d = length(p-g[i].xy); s += c[i]*g[i].z*(.10*exp(-d/46.) + .16*exp(-d*d/1300.)*(.35+1.1*vn(p*.05+g[i].w))); } return s; }
    vec3 sky(vec2 p){
      float h = p.y-H, n = fbm(vec2(p.x*.012+time*.01, h*.03)); vec3 lit = glowAt(p);
      vec3 s = mix(vec3(.17,.085,.075), vec3(.030,.036,.085), smoothstep(0.,72.,h)); s = mix(s, vec3(.007,.011,.034), smoothstep(50.,190.,h)); s *= .72+.62*n;
      vec2 q = p/5.2, i = floor(q), f = fract(q)-.5; float r = hash(i+7.); s += vec3(1.,.93,.85)*step(.8,r)*exp(-dot(f,f)*110.)*pow(fract(r*43.),3.)*1.7*smoothstep(50.,120.,h)*(.7+.3*sin(time*2.+r*60.)); s += lit;
      for(int L=0;L<3;L++){ float l = float(L), W = 19.-l*4.5, x = p.x/W+l*3.37+11., a = floor(x), u = fract(x)*W, b = hash(vec2(a, l*9.+3.)), b2 = hash(vec2(a, l*5.+17.));
        float gap = .4+b2*1.6, top = (8.+54.*pow(b,1.7))*(1.-.29*l), in0 = step(gap,u)*step(u,W-.25); float step2 = step(.55,b2)*step(W*.3,u)*step(u,W*.72)*(3.+6.*b); float wall = in0*step(h, top+step2);
        vec2 w = vec2((u-gap)/1.55, h/2.15), wi = floor(w), wf = fract(w); float on = step(.56+.22*b2, hash(wi+vec2(a*13.7, l*31.+2.)))*step(.2,wf.x)*step(wf.x,.8)*step(.26,wf.y)*step(wf.y,.8)*step(h, top-1.4)*step(1.5,h)*step(u,W-1.2);
        vec3 body = mix(vec3(.040,.040,.075), vec3(.008,.009,.020), l*.5)*(1.+.5*n) + lit*(.24-.07*l), warm = mix(vec3(1.5,.80,.32), vec3(.85,.95,1.25), step(.82, hash(wi+a*3.1)));
        s = mix(s, body + warm*on*(.36+.32*l)*(.55+.6*hash(wi*1.7+a)), wall); s += vec3(2.4,.16,.10)*step(.7,b)*exp(-(pow(u-W*.5,2.)+pow(h-top-step2-.7,2.))*3.2)*(.55+.45*sin(time*2.6+b*40.)); }
      float road = exp(-pow((h-1.6)/.5,2.)); s += road*vec3(1.9,1.0,.38)*smoothstep(.62,1.,sin(p.x*1.25)*.5+.5)*1.15; return s; }
    void main(){ vec2 p = v; vec3 s;
      if(p.y > H) s = sky(p);
      else { float dep = H-p.y, w = vn(vec2(p.x*.10*(1.+20./(dep+6.)), dep*2.6-time*1.5))-.5, w2 = vn(vec2(p.x*.4, dep*6.+time*2.))-.5; s = sky(vec2(p.x+w*(2.+dep*.22)+w2*1.2, H+dep*1.06+w*dep*.28))*(.58-.2*smoothstep(0.,60.,dep)) + vec3(.002,.004,.010); }
      gl_FragColor = vec4(s*k, 1.); }` })); m.position.z = z; m.renderOrder = -5;
  m.userData = { H: y, z, set(k, t, live = []) { U.k.value = k; U.time.value = t; for (let i = 0; i < 6; i++) { const b = live[i]; if (b) { const s = (52 - z) / (52 - b.z); U.g.value[i].set(b.x * s, b.y * s, b.k, b.at * 7); U.c.value[i].set(...b.c); } else U.g.value[i].z = 0; } } }; return m;
}

// ---------- 눈 ----------
/** 소복소복 내리는 눈. box 안에서 끝없이 이어진다. tick(시각) */
export function snow(n, box, seed, { size = .3, fall = 3.2, k = .8, color = '#eaf1ff' } = {}) {
  const r = rng(seed), O = new Float32Array(n * 3), Q = new Float32Array(n * 4), U = { t: { value: 0 }, px: { value: 1080 }, c: { value: new THREE.Color(color).multiplyScalar(k) } };
  for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) O[i * 3 + j] = (r() - .5) * box[j]; Q.set([r() * TAU, lerp(.7, 1.35, r()), size * lerp(.45, 1.5, r() ** 2), lerp(.4, 1, r())], i * 4); }
  const m = pixelSize(new THREE.Points(attrs(n, { position: [O, 3], q: [Q, 4] }), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fragmentShader: `varying vec4 vC; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = smoothstep(1.,.15,d)*vC.a; if(a < .004) discard; gl_FragColor = vec4(vC.rgb, a); }`,
    vertexShader: `attribute vec4 q; varying vec4 vC; uniform float t; uniform vec3 c; ${PT.replace('float grow', 'uniform float px; float grow')} void main(){ vec3 p = position; p.y = mod(p.y - t*${fall.toFixed(2)}*q.y + ${(box[1] / 2).toFixed(1)}, ${box[1].toFixed(1)}) - ${(box[1] / 2).toFixed(1)}; p.x += sin(t*.9*q.y+q.x)*1.1+sin(t*.37+q.x*3.)*.8; p.z += cos(t*.7+q.x*2.)*.7;
      vec4 e = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*e; float dim; gl_PointSize = min(grow(q.z, -e.z, dim), px*.035); vC = vec4(c, q.w*min(dim,1.)*smoothstep(3.,9.,-e.z)); }` })), U); m.renderOrder = 5;
  m.userData.tick = t => { U.t.value = t; }; return m;
}

// ---------- 불꽃 점 ----------
/** 불꽃 한 점: { o 시작, v 뻗는 거리, at 때, drag, c 색, size, hold, life, trail 꼬리 수, gap 꼬리 간격 } */
export function sparks(list, { gravity = 1.7 } = {}) {
  const n = list.reduce((a, p) => a + (p.trail ?? 0) + 1, 0), O = new Float32Array(n * 4), V = new Float32Array(n * 4), C = new Float32Array(n * 4), Q = new Float32Array(n * 4), r = rng(77); let k = 0;
  for (const p of list) { const s = r(); for (let j = 0; j <= (p.trail ?? 0); j++, k += 4) { O.set([...p.o, p.at], k); V.set([...p.v, p.drag ?? 2], k); C.set([...p.c, (p.size ?? .5) * (1 - .55 * j / ((p.trail ?? 0) + 1))], k); Q.set([s, p.hold ?? 0, p.life ?? 1.8, j * (p.gap ?? .03)], k); } }
  const geo = attrs(n, { position: [new Float32Array(n * 3), 3], aO: [O, 4], aV: [V, 4], aC: [C, 4], aP: [Q, 4] }), G = new THREE.Group(), all = [];
  for (const m of [0, 1]) { // 1은 강물에 거꾸로 비친 불꽃
    const U = { uT: { value: -9 }, px: { value: 1080 }, H: { value: -1 }, G: { value: gravity } }, mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, depthTest: !m, blending: THREE.AdditiveBlending, fragmentShader: DOT, vertexShader: `attribute vec4 aO, aV, aC, aP; varying vec4 vC; uniform float uT, px, H, G; ${PT}
      void main(){ float s = uT-aO.w-aP.w, life = aP.z, fix = step(1., aP.y); vec3 p = aO.xyz; float br = 0., z = aC.w;
        if(s > 0. && s < life){ float still = exp(-aV.w*s), f = max(0., s-aP.y); p += aV.xyz*(1.-still); p.y -= G*f*f; p.xz += fix*f*vec2(sin(aP.x*40.), cos(aP.x*70.))*2.2; p += .07*fix*sin(uT*vec3(2.1,2.7,1.9)+aP.x*50.);
          float end = 1.-smoothstep(life*.5, life, s), blink = mix(1., step(.42, fract(sin(floor(uT*22.)*12.9+aP.x*910.)*437.5)), smoothstep(.42,.8,s/life)); br = mix(exp(-s*.75), .82+.18*sin(uT*9.+aP.x*90.), fix)*end*blink*(1.+5.*exp(-s*10.))*exp(-aP.w*7.); if(aP.w > 0.) br *= mix(1., still, fix); z *= 1.+1.2*exp(-s*8.); }
        vec4 c = projectionMatrix*modelViewMatrix*vec4(p, 1.); float dim; gl_PointSize = grow(z, c.w, dim); vec3 hot = mix(aC.rgb, vec3(1.,.93,.8)*max(aC.r,max(aC.g,aC.b)), .75*exp(-s*5.)); vC = vec4(hot*br*dim, 1.);
        ${m ? `float up = c.y/c.w-H; vC.rgb *= .26*step(0., up)*exp(-up*.5); c.y = (H-up*.96)*c.w; c.x += sin(up*70.+uT*3.+aP.x*3.)*(.002+.010*up)*c.w; gl_PointSize *= 1.35;` : ''}
        if(br <= .002) c = vec4(2.,2.,2.,1.); gl_Position = c; }` }), q = pixelSize(new THREE.Points(geo, mat), U); q.renderOrder = m ? 1 : 4; all.push(U); G.add(q);
  }
  G.userData.set = (t, H = -1) => { for (const U of all) { U.uT.value = t; U.H.value = H; } }; return G;
}
export const HOT = { gold: [7, 3.6, 1.1], rose: [7, 1.3, 2.1], sky: [1.4, 3.4, 8], mint: [1.3, 6, 3.2], violet: [4, 1.7, 8], white: [6, 5.2, 4.2], amber: [8, 2.5, .5] };
/** 공중에서 둥글게 터지는 한 발. 솟아오르는 꼬리까지 함께 만든다 */
export function shell(r, { x, y, z, at, R = 16, n = 150, c = HOT.gold, c2, life = 2, trail = 7, ring = false, size = .55 }) {
  const out = [], y0 = TALL ? -34 : -26; for (let i = 0; i < n; i++) { const u = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r() * .12, q = Math.sqrt(1 - u * u), k = R * (ring ? 1 : lerp(.8, 1.06, r())); out.push({ o: [x, y, z], v: ring ? [Math.cos(i / n * TAU) * k, Math.sin(i / n * TAU) * k * .42, Math.sin(i / n * TAU) * k * .8] : [Math.cos(a) * q * k, u * k, Math.sin(a) * q * k], at: at + r() * .03, drag: 2.1, c: c2 && i % 3 === 0 ? c2 : c, size: size * lerp(.8, 1.25, r()), hold: .22, life: life * lerp(.75, 1.1, r()), trail, gap: .035 }); }
  out.push({ o: [x * .8, y0, z], v: [x * .2 * 1.14, (y - y0) * 1.14, 0], at: at - .85, drag: 2.4, c: [5, 2.4, .9], size: .42, life: .95, trail: 26, gap: .012 }); return out;
}
// 글자의 획을 따라 고르게 찍은 점. 가운데가 원점이다
function dots(text, { maxW, maxH, gap = .42 }) {
  const all = strokesOf(text), xs = [], ys = []; for (const c of all) for (const s of c.strokes) for (const p of s.c) { xs.push(c.x + p[0]); ys.push(p[1]); } if (!xs.length) return null;
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), z = Math.min(maxW / Math.max(.2, x1 - x0), maxH / Math.max(.2, y1 - y0)), out = [];
  all.forEach((c, j) => { for (const s of c.strokes) { const pts = s.c.map(p => [(c.x + p[0] - (x0 + x1) / 2) * z, -(p[1] - (y0 + y1) / 2) * z]); let left = 0; out.push([...pts[0], j]); for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = gap - left; for (; d <= L; d += gap) out.push([lerp(a[0], b[0], d / L), lerp(a[1], b[1], d / L), j]); left = L - (d - gap); } } });
  return { pts: out, n: all.length };
}
/** 불꽃이 하늘에 쓰는 글자. 글자마다 한 발씩 터져 제자리를 찾고, hold초 뒤 쏟아져 내린다 */
export function written(r, text, { x = 0, y = 0, z = -20, at, step = .12, hold = 1.7, c = HOT.gold, c2 = HOT.white, ...o }) {
  const D = dots(text, o); if (!D) return []; const mid = [...Array(D.n)].map((_, j) => { const q = D.pts.filter(p => p[2] === j); return q.length ? [q.reduce((a, p) => a + p[0], 0) / q.length, q.reduce((a, p) => a + p[1], 0) / q.length] : [0, 0]; });
  return D.pts.flatMap(([a, b, j]) => { const [mx, my] = mid[j], t = at + j * step, end = at + hold - t; return [0, 1].map(k => ({ o: [x + mx, y + my, z], v: [a - mx + (r() - .5) * .34 * (k + .4), b - my + (r() - .5) * .34 * (k + .4), (r() - .5) * 1.2], at: t + r() * .05, drag: 6.4, c: k ? c2 : c, size: k ? .42 : .8, hold: end + r() * .3, life: end + 1.5 + r() * .6, trail: k ? 0 : 5, gap: .028 })); });
}
/** 지금 하늘을 밝히는 불꽃들. 밝은 순서로 여섯 */
export const glowing = (shells, t) => shells.map(b => { const s = t - b.at; return { ...b, k: s < 0 ? 0 : (b.R / 16) * Math.exp(-s * 1.9) * (1 - Math.exp(-s * 40)) }; }).filter(b => b.k > .01).sort((a, b) => b.k - a.k).slice(0, 6).map(b => ({ ...b, c: b.c.map(v => v / 5) }));

// ---------- 새해로 가는 셋 둘 하나 ----------
export const COUNT = 3 * BEAT, MIDNIGHT = 4 * BEAT; // 세 박을 세고 한 박 쉰 뒤 첫 불꽃이 터진다
/** 영사기의 카운트다운. 필름 첫머리에 나오는 그 숫자판 */
export function leader(g, t, cx, cy, R, W, H) {
  if (t >= COUNT + .12) return; const i = Math.min(2, Math.floor(t / BEAT)), u = clamp((t - i * BEAT) / BEAT), a = 1 - sm(COUNT - .04, COUNT + .12, t); g.save(); g.globalAlpha = a; g.translate(cx, cy);
  g.fillStyle = 'rgba(10,12,24,.42)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, Math.hypot(W, H), -Math.PI / 2, -Math.PI / 2 + u * TAU); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,240,214,.62)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-W, 0); g.lineTo(W, 0); g.moveTo(0, -H); g.lineTo(0, H); g.stroke(); g.save(); g.rotate(u * TAU); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -Math.hypot(W, H)); g.stroke(); g.restore();
  g.lineWidth = 7; g.strokeStyle = '#fff0d6'; for (const q of [1, .86]) { g.beginPath(); g.arc(0, 0, R * q, 0, TAU); g.stroke(); }
  const s = 1 + .16 * Math.exp(-u * 9); g.scale(s, s); g.fillStyle = '#fff6e2'; g.shadowColor = 'rgba(255,150,60,.9)'; g.shadowBlur = 40; g.textAlign = 'center'; g.font = F.serif(R * 1.32); g.fillText(String(3 - i), 0, R * .47); g.restore();
}
