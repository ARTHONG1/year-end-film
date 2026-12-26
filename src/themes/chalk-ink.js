// 분필: 선마다 '그어지는 시각'을 품은 띠를 만들어 두고 시각만 바꾼다. 글자도 그림도 획 순서대로 그려지고, 어느 순간으로 옮겨도 똑같다
import { THREE, mk, tex, rng, lerp, clamp, sm } from './kit.js';
import { TAU, wob } from '../util.js';
import { GLSL_NOISE } from '../post.js';
import { strokesOf } from '../glyph.js';

export const C = { white: '#f6f3e8', yellow: '#ffdf70', pink: '#ff94ab', blue: '#86ccff', green: '#9fe892', orange: '#ffae5e', violet: '#c9a8ff', red: '#ff756b' };
export const HUES = [C.yellow, C.pink, C.blue, C.green, C.orange, C.violet];
const lin3 = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };

/** 흩날리는 분필 가루. 모든 알갱이가 시각의 식으로 움직인다 */
export class Powder {
  P = []; V = []; L = []; K = [];
  /** p 자리, v 속도, at 때, life 수명, size 크기, g 떨어지는 힘, drag 공기 저항, a 진하기 */
  add(p, v, { at, life = 1.4, size = .12, g = 2.4, drag = 0, c = C.white, a = .8 }) { this.P.push(...p); this.V.push(...v, drag); this.L.push(at, life, size, g); this.K.push(...lin3(c), a); }
  build(lit = .8) {
    const U = this.U = { uT: { value: -99 }, px: { value: 1080 }, lit: { value: lit } }, g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.P, 3], ['vel', this.V, 4], ['life', this.L, 4], ['tone', this.K, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    const m = this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fragmentShader: `varying vec4 vC; void main(){ float d = length(gl_PointCoord-.5)*2., a = smoothstep(1.,.1,d)*vC.a; if(a < .004) discard; gl_FragColor = vec4(vC.rgb, a); }`,
      vertexShader: `attribute vec4 vel, life, tone; uniform float uT, px, lit; varying vec4 vC; void main(){ float s = uT-life.x, k = s/life.y; if(s < 0. || k > 1.){ gl_Position = vec4(2.,2.,2.,1.); return; }
        vec3 p = position + vel.xyz*(vel.w > 0. ? (1.-exp(-vel.w*s))/vel.w : s); p.y -= life.w*.5*s*s; p.x += sin(s*3.+life.x*40.)*.1*s; vec4 e = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*e;
        float q = life.z*(1.+k*step(.8,life.z)*1.5)*projectionMatrix[1][1]*px*.5/max(-e.z,1.); gl_PointSize = max(q, 1.5); vC = vec4(tone.rgb*lit, tone.a*min(1.,q/1.5)*pow(1.-k,1.3)*smoothstep(0.,.05,s)); }` }));
    m.frustumCulled = false; m.renderOrder = 6; m.onBeforeRender = r => { U.px.value = r.getRenderTarget()?.height ?? r.domElement.height; m.material.uniformsNeedUpdate = true; }; return m;
  }
  set(t) { this.U.uT.value = t; }
}

const rough = (pts, s) => { // 긴 선을 나누고 손으로 그은 만큼만 흔든다
  const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / .7)); for (let j = 1; j <= n; j++) { const k = j / n, q = j < n || i < pts.length - 1 ? .05 : 0, x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k); out.push([x + wob(x * .7 + y * .3, s) * q, y + wob(y * .7 - x * .4, s + 9) * q]); } } return out;
};
export class Ink {
  A = []; B = []; P = []; K = []; I = []; hands = []; words = []; odd = []; dust = new Powder();
  constructor(seed = 1, { fine = 1, glow = .1, z = .06, dust = 1 } = {}) { this.r = rng(seed); this.o = { fine, glow, z, dust }; this.n = seed * 3.7; }
  /** 획 하나. at은 시작(초) 또는 자리마다 때를 돌려주는 함수, gone은 지워지는 때(수 또는 함수), k는 진하기 */
  add(pts, { at = 0, dur = .3, w = .3, c = C.white, k = 1, z = this.o.z, gone = 1e6, hand = true, dust = 1, raw = false } = {}) {
    if (!raw) pts = rough(pts, this.n); const D = [0]; for (let i = 1; i < pts.length; i++) D.push(D[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    let L = D.at(-1); if (L < w * .8) { const [x, y] = pts[0]; pts = [[x - w * .5, y], [x, y], [x + w * .5, y]]; D.length = 0; D.push(0, w * .5, w); L = w; }
    const f = typeof at === 'function', col = lin3(c), b = this.P.length / 3, seed = this.n += 1.31, when = (p, d) => f ? at(...p) : at + dur * d / L; let next = this.r() * .8;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], tx = q[0] - a[0], ty = q[1] - a[1], l = Math.hypot(tx, ty) || 1, d = D[i], hw = w * .5 * (.7 + .3 * clamp(Math.min(d, L - d) / w)), t = when(p, d), out = typeof gone === 'function' ? gone(...p) : gone;
      for (const s of [-1, 1]) { this.P.push(p[0] - ty / l * hw * s, p[1] + tx / l * hw * s, z); this.A.push(t, out, s, k); this.B.push(d, seed % 97, hw); this.K.push(...col); }
      if (i) { const j = b + i * 2; this.I.push(j - 2, j - 1, j, j, j - 1, j + 1); }
      if (dust && this.o.dust && d >= next && t > -1) { next = d + lerp(.3, 1.3, this.r()) / this.o.dust; const r = this.r; this.dust.add([p[0], p[1], z + .1], [(r() - .5) * .9, -r() * .5, r() * 1.3], { at: t, life: lerp(.7, 1.7, r()), size: lerp(.07, .19, r() ** 2), c, a: .75, g: lerp(1.6, 4.2, r()) }); }
    });
    if (hand && !f) this.hands.push({ a: at, b: at + dur, pts, D, L, c }); return this;
  }
  /** 그림 하나. D에 있는 이름과 자리·크기 */
  draw(name, { x = 0, y = 0, s = 1, rot = 0, at = 0, dur = .5, flip = 1, ...o } = {}) {
    const list = typeof name === 'string' ? DOODLE[name] : name, co = Math.cos(rot) * s, si = Math.sin(rot) * s, len = list.map(p => p.reduce((a, q, i) => i ? a + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : .05, 0)), tot = len.reduce((a, b) => a + b, 0), f = typeof at === 'function'; let a = 0;
    list.forEach((p, i) => { this.add(p.map(([u, v]) => [x + u * flip * co - v * si, y + u * flip * si + v * co]), { ...o, at: f ? at : at + dur * a / tot, dur: dur * len[i] / tot * .92 }); a += len[i]; }); return this;
  }
  /** 다각형 안을 비스듬히 칠한다 */
  fill(poly, { gap = .5, w = .55, k = .42, rot = .5, ...o } = {}) {
    const co = Math.cos(rot), si = Math.sin(rot), q = poly.map(([x, y]) => [x * co + y * si, y * co - x * si]), ys = q.map(p => p[1]), out = []; let side = 0;
    for (let y = Math.min(...ys) + gap * .5; y < Math.max(...ys); y += gap) { const xs = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (a[1] > y !== b[1] > y) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); }); if (xs.length < 2) continue; const m = [Math.min(...xs) + w * .3, Math.max(...xs) - w * .3]; if (m[1] < m[0]) continue; if (side++ % 2) m.reverse(); for (const x of m) out.push([x * co - y * si, y * co + x * si]); }
    if (out.length > 1) this.add(out, { w, k, hand: false, dust: 0, ...o }); return this;
  }
  /** 손글씨 한 줄. 돌려주는 것은 PPT와 눌러 고칠 자리에 쓰는 정보 */
  text(s, { x = 0, y = 0, size = 3, max = 99, at = 0, dur = 1, c = C.white, align = 'left', bold = 1.12, ghost, ...o } = {}) {
    const all = strokesOf(s), em = all.length ? all.at(-1).x + all.at(-1).adv : 0, z = Math.min(size, max / Math.max(em, .01)), w = em * z, X = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x, T = { s, x: X, y, w, z, ax: x, max, align, c, from: at, to: at + dur }, tot = lenOf(all) || 1; let a = 0; this.words.push(T);
    for (const q of all) { const ox = X + q.x * z;
      if (!q.strokes.length) { if (q.ch.trim()) this.odd.push({ ch: q.ch, x: ox + z * .3, y: y + z * .32, z, at: at + dur * a / tot, c }); a += .5; continue; }
      for (const { c: line, w: k } of q.strokes) { const l = lenAt(line), pts = line.map(([u, v]) => [ox + u * z, y - v * z]), when = { at: at + dur * a / tot, dur: dur * l / tot }; if (ghost) this.add(pts.map(([u, v]) => [u + z * .045, v - z * .045]), { ...o, ...when, w: k * z * bold, c: ghost, k: .55, raw: true, hand: false, dust: 0, z: (o.z ?? this.o.z) - .02 }); this.add(pts, { ...o, ...when, w: k * z * bold, c, raw: true }); a += l + .12; } a += .1; }
    return T;
  }
  build() {
    const U = this.U = { uT: { value: -99 }, uK: { value: this.o.fine }, uG: { value: this.o.glow } }, g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.P, 3], ['ink', this.A, 4], ['mark', this.B, 3], ['color', this.K, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.P.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); g.setIndex(this.I); const mat = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, transparent: true, depthWrite: false, side: 2, forceSinglePass: true });
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = 'attribute vec4 ink; attribute vec3 mark; varying vec4 vI; varying vec3 vM; varying vec2 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvI = ink; vM = mark; vQ = position.xy;');
      s.fragmentShader = `varying vec4 vI; varying vec3 vM; varying vec2 vQ; uniform float uT, uK, uG; ${GLSL_NOISE}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        if(vI.x > uT) discard; float gone = smoothstep(vI.y-.35, vI.y, uT); if(gone > .999) discard;
        // 칠판의 오톨도톨한 결에 걸린 만큼만 묻는다. 가장자리는 부스러지고 힘을 준 정도에 따라 흐려진다
        float tooth = .5*vn(vQ*8.*uK)+.5*vn(vQ*21.*uK+7.), push = vn(vec2(vM.x*1.3, vM.y*31.)), rim = min(1., .16/vM.z);
        float edge = smoothstep(0., .4*rim+.1, 1.-abs(vI.z)+(tooth-.62)*.6*rim), body = smoothstep(.24, .5, tooth+vI.w*.3-.1+(push-.5)*.16);
        diffuseColor.a *= edge*mix(body, 1., .22*vI.w)*(1.-gone);`).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb*(uG+.5*exp(-(uT-vI.x)*5.));'); };
    const G = this.G = new THREE.Group(), m = this.mesh = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 2; G.add(m); if (this.dust.P.length) G.add(this.dust.build());
    for (const o of this.odd) { const [c, q] = mk(160, 160); q.font = '116px sans-serif'; q.textAlign = 'center'; q.fillStyle = o.c; q.fillText(o.ch, 80, 120); o.m = new THREE.Mesh(new THREE.PlaneGeometry(o.z * 1.2, o.z * 1.2), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false })); o.m.position.set(o.x, o.y, this.o.z); o.m.renderOrder = 2; G.add(o.m); } // 획으로 못 그리는 글자(이모지 등)
    this.P = this.A = this.B = this.K = this.I = null; return G;
  }
  set(t) { this.U.uT.value = t; if (this.dust.U) this.dust.set(t); for (const o of this.odd) o.m.visible = t >= o.at; }
}
const lenAt = p => { let d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return d; };
const lenOf = all => all.reduce((a, q) => a + (q.strokes.length ? .1 + q.strokes.reduce((b, s) => b + lenAt(s.c) + .12, 0) : .5), 0);
/** 글씨를 쓰는 데 드는 획의 길이(글자 크기 1 기준) */
export const effort = s => lenOf(strokesOf(s));

/** 분필을 쥔 보이지 않는 손. 여러 그림의 획을 시간 순서로 따라간다 */
export function hand(...inks) {
  const H = inks.flatMap(i => i.hands).sort((a, b) => a.a - b.a), from = H[0]?.a ?? 0, to = H.reduce((a, h) => Math.max(a, h.b), 0), on = (h, k) => { const d = clamp(k) * h.L; let j = 1; while (j < h.D.length - 1 && h.D[j] < d) j++; const u = clamp((d - h.D[j - 1]) / (h.D[j] - h.D[j - 1] || 1)); return [lerp(h.pts[j - 1][0], h.pts[j][0], u), lerp(h.pts[j - 1][1], h.pts[j][1], u)]; };
  const find = t => { let a = 0, b = H.length - 1; while (a < b) { const m = (a + b + 1) >> 1; H[m].a <= t ? a = m : b = m - 1; } return a; };
  const raw = t => { const i = find(t), h = H[i], n = H[i + 1]; if (t <= h.b || !n) return [...on(h, (t - h.a) / (h.b - h.a || 1)), 0]; const k = sm(h.b, n.a, t), p = on(h, 1), q = on(n, 0); return [lerp(p[0], q[0], k), lerp(p[1], q[1], k), Math.sin(Math.PI * k) * Math.min(1.6, (n.a - h.b) * 7)]; };
  return { from, to, color: t => H[find(t)]?.c ?? C.white, tip(t, span = .02) { const o = [0, 0, 0]; if (H.length) for (let i = -2; i <= 2; i++) raw(clamp(t + i * span, from, to)).forEach((v, j) => { o[j] += v / 5; }); return o; } };
}

// ---------- 분필 그림 ----------
const arc = (x, y, a, b, f, t, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const q = lerp(f, t, i / n); return [x + Math.cos(q) * a, y + Math.sin(q) * b]; }), rays = (a, b, n, f = 0) => Array.from({ length: n }, (_, i) => { const q = i / n * TAU + f; return [[Math.cos(q) * a, Math.sin(q) * a], [Math.cos(q) * b, Math.sin(q) * b]]; });
export const DOODLE = {
  ring: [arc(0, 0, 1, 1, 2, 2 + TAU * 1.08, 40)], loop: [Array.from({ length: 73 }, (_, i) => { const q = 2 + i / 72 * TAU * 2.06, k = 1 + i * .0022; return [Math.cos(q) * k, Math.sin(q) * k]; })],
  star: [Array.from({ length: 6 }, (_, i) => [Math.sin(i * 2.5133), Math.cos(i * 2.5133)])], spark: [[[0, 1], [.16, .16], [1, 0], [.16, -.16], [0, -1], [-.16, -.16], [-1, 0], [-.16, .16], [0, 1]]], burst: rays(.45, 1, 11, .15), pop: rays(.72, 1, 7, .3),
  heart: [Array.from({ length: 33 }, (_, i) => { const a = i / 32 * TAU; return [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; })],
  wave: [Array.from({ length: 41 }, (_, i) => [-1 + i / 20, Math.sin(i / 40 * TAU * 3) * .035 + .02 * Math.sin(i / 6)])], under: [[[-1, .02], [-.3, -.02], [.4, .015], [1, -.01]], [[.86, -.05], [.1, -.07], [-.7, -.05]]],
  flake: [0, 1, 2].flatMap(i => { const a = i / 3 * Math.PI + .1, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]]; return [[[-u[0], -u[1]], u], ...[-1, 1].map(s => [[s * (u[0] * .9 + v[0] * .24), s * (u[1] * .9 + v[1] * .24)], [s * u[0] * .62, s * u[1] * .62], [s * (u[0] * .9 - v[0] * .24), s * (u[1] * .9 - v[1] * .24)]])]; }),
  sprout: [[[0, -1], [.03, -.4], [0, .1]], arc(-.42, .32, .44, .26, -.5, TAU - .5, 18), arc(.42, .5, .44, .26, 3.6, 3.6 + TAU, 18)], flower: [...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU + .3; return arc(Math.cos(a) * .58, Math.sin(a) * .58, .38, .38, a + 3.6, a + 3.6 + TAU, 16); }), arc(0, 0, .18, .18, 0, TAU * 1.1, 10)],
  umbrella: [[...arc(0, 0, 1, .85, 0, Math.PI, 20), [-.66, .14], [-.33, 0], [0, .14], [.33, 0], [.66, .14], [1, 0]], [[0, .1], [0, -.8], [.1, -.98], [.28, -.9], [.3, -.74]]], sun: [arc(0, 0, .46, .46, 1, 1 + TAU * 1.05), ...rays(.64, 1, 10)],
  leaf: [[[-.9, -.8], [-.3, -.2], [.7, .8]], [[-.52, -.42], [-.75, .15], [-.3, .75], [.7, .8], [.78, .0], [.2, -.5], [-.52, -.42]]], moon: [[...arc(0, 0, 1, 1, .9, 5.4, 30), ...arc(.42, -.0, .74, .8, 5.1, 1.2, 20)]],
  tree: [[[0, 1], [-.42, .42], [-.2, .42], [-.62, -.12], [-.34, -.12], [-.82, -.7], [.82, -.7], [.34, -.12], [.62, -.12], [.2, .42], [.42, .42], [0, 1]], [[-.14, -.7], [-.14, -1], [.14, -1], [.14, -.7]]], gift: [[[-.8, .2], [-.8, -.9], [.8, -.9], [.8, .2]], [[-.95, .2], [-.95, .52], [.95, .52], [.95, .2], [-.95, .2]], [[0, .52], [0, -.9]], [[0, .52], [-.5, .98], [-.6, .6], [0, .52], [.55, .98], [.6, .6], [0, .52]]],
  note: [arc(-.42, -.7, .3, .22, 0, TAU, 14), [[-.13, -.66], [-.13, .8], [.75, .95], [.75, -.5]], arc(.46, -.54, .3, .22, 0, TAU, 14)], cloud: [[...arc(-.5, -.1, .42, .36, 4.4, 1.6, 12), ...arc(0, .2, .46, .44, 2.9, .3, 12), ...arc(.56, -.08, .4, .36, 1.4, -1.6, 12), [-.6, -.45]]],
  arrow: [Array.from({ length: 15 }, (_, i) => [-1 + i / 7, .34 * Math.sin(i / 14 * Math.PI)]), [[.66, .34], [1, 0], [.56, -.2]]], plane: [[[-1, .1], [1, .55], [.05, -.75], [-.12, -.12], [-1, .1]], [[-.12, -.12], [1, .55]], [[-.12, -.12], [-.3, -.62], [.0, -.44]]],
  picture: [[[-.55, -.62], [-.1, .16], [.12, -.16], [.34, .2], [.86, -.62]], arc(-.45, .36, .17, .2, 0, TAU * 1.05, 16), [[-.86, -.62], [.86, -.62]]],
};
/** 손으로 두른 네모. 모서리에서 선이 조금씩 지나친다 */
export const frame = (w, h, o = .5) => { const a = w / 2, b = h / 2; return [[[-a - o, b], [a + o * .6, b + o * .1]], [[a, b + o], [a + o * .1, -b - o * .5]], [[a + o, -b], [-a - o * .5, -b - o * .1]], [[-a, -b - o], [-a - o * .1, b + o * .6]]]; };
