// 팝업북 컨셉이 쓰는 종이 공작: 두께가 보이는 오린 종이, 접는 선, 부채, 책, 글자
import { THREE, clamp, lerp, rng, F, mk, tex, fitBox, pic, many } from './kit.js';
import { base, look } from '../scenes.js';
import { lin, inOut, fitFont, TAU } from '../util.js';

// ---------- 결 ----------
let fib = null, weave = null, grainC = null, edgeC = null; export const forgetPaper = () => { fib = weave = grainC = edgeC = null; };
function fibreCanvas() {
  const S = 512, [c, g] = mk(S, S), r = rng(11); g.fillStyle = '#f7f7f7'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  for (let i = 0; i < 1500; i++) { const x = r() * S, y = r() * S, a = r() * TAU, l = 5 + r() * 26, b = (r() - .5) * 14, w = r() < .5; g.strokeStyle = w ? `rgba(255,255,255,${.25 + r() * .5})` : `rgba(120,112,104,${.05 + r() * .13})`; g.lineWidth = .5 + r() * 1.1; for (const ox of [0, x < 40 ? S : x > S - 40 ? -S : 0]) for (const oy of [0, y < 40 ? S : y > S - 40 ? -S : 0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l / 2 - b, y + oy + Math.sin(a) * l / 2 + b, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } }
  const d = g.getImageData(0, 0, S, S); for (let i = 0; i < d.data.length; i += 4) { const n = (r() - .5) * 15; for (let j = 0; j < 3; j++) d.data[i + j] += n; } g.putImageData(d, 0, 0); return c;
}
const fibre = () => fib ??= (() => { const t = tex(fibreCanvas(), { repeat: [.085, .085] }); return t; })();
const cloth = () => weave ??= (() => { const [c, g] = mk(256, 256), r = rng(5); g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const k = (x + y) % 2, v = 170 + r() * 70 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 4 + .4, y * 4 + .4, k ? 3.4 : 2.6, k ? 2.6 : 3.4); } return tex(c, { repeat: [5, 6] }); })();
const wood = () => grainC ??= (() => { const S = 1024, [c, g] = mk(S, S), r = rng(23); g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, S, S); for (let p = 0; p < 4; p++) { const y0 = p * 256, v = 185 + r() * 40 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y0, S, 256); for (let i = 0; i < 150; i++) { const y = y0 + r() * 256, q = r() * TAU; g.strokeStyle = `rgba(${r() < .6 ? '30,28,28' : '255,255,255'},${.03 + r() * .1})`; g.lineWidth = .6 + r() * 2.4; g.beginPath(); for (let x = 0; x <= S; x += 32) g.lineTo(x, y + Math.sin(x / S * TAU + q) * 5 + Math.sin(x / S * TAU * 2 + q * 3) * 2); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(0, y0, S, 3); } return tex(c, { repeat: [5, 5] }); })();
const edges = () => edgeC ??= (() => { const [c, g] = mk(16, 128), r = rng(9); for (let y = 0; y < 128; y++) { const v = 205 + r() * 50 - (y % 8 === 0 ? 70 : 0) | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 22})`; g.fillRect(0, y, 16, 1); } return tex(c); })();
/** 종이. 색은 꼭짓점이 가지고 있어 조각을 몇 개든 한 덩어리로 그린다 */
export const paper = (o = {}) => new THREE.MeshStandardMaterial({ map: fibre(), bumpMap: fibre(), bumpScale: 1.1, vertexColors: true, roughness: .94, ...o });

// ---------- 오린 모양 ----------
export const poly = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
export const card = (w, h, r = .25, y = 0) => { const s = new THREE.Shape(), a = w / 2; r = Math.min(r, a, h / 2); s.moveTo(-a + r, y); s.lineTo(a - r, y); s.quadraticCurveTo(a, y, a, y + r); s.lineTo(a, y + h - r); s.quadraticCurveTo(a, y + h, a - r, y + h); s.lineTo(-a + r, y + h); s.quadraticCurveTo(-a, y + h, -a, y + h - r); s.lineTo(-a, y + r); s.quadraticCurveTo(-a, y, -a + r, y); return s; };
export const punch = (s, ...holes) => { s.holes.push(...holes); return s; };
export const ridge = (w, f, n = 48, y0 = 0) => poly([[-w / 2, y0], [w / 2, y0], ...[...Array(n + 1)].map((_, i) => { const x = w / 2 - w * i / n; return [x, f(x)]; })]);
export const disc = (R, x = 0, y = 0) => { const s = new THREE.Shape(); s.absarc(x, y, R, 0, TAU); return s; };
export const star = (n, R, q, a0 = Math.PI / 2) => poly([...Array(n * 2)].map((_, i) => { const a = a0 + i / n * Math.PI, r = i % 2 ? q : R; return [Math.cos(a) * r, Math.sin(a) * r]; }));
export const blob = (w, h, seed, n = 9, k = .13) => { const r = rng(seed), p = [...Array(n)].map((_, i) => { const a = i / n * TAU, q = 1 - k + r() * k * 2; return new THREE.Vector2(Math.cos(a) * w / 2 * q, Math.sin(a) * h / 2 * q); }); return poly(new THREE.SplineCurve([...p, p[0]]).getPoints(n * 5).slice(0, -1).map(v => [v.x, v.y])); };
export const petal = (l, w) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(w, l * .3, w * .8, l * .9, 0, l); s.bezierCurveTo(-w * .8, l * .9, -w, l * .3, 0, 0); return s; };
export const flower = (R, n = 5) => poly([...Array(n * 8)].map((_, i) => { const a = i / (n * 8) * TAU, q = R * (.62 + .38 * Math.abs(Math.cos(a * n / 2)) ** .7); return [Math.cos(a) * q, Math.sin(a) * q]; }));
export const gear = (n, R, d) => poly([...Array(n * 4)].map((_, i) => { const a = (i + (i % 4 === 0 ? .2 : i % 4 === 3 ? -.2 : 0)) / (n * 4) * TAU, q = i % 4 === 1 || i % 4 === 2 ? R : R - d; return [Math.cos(a) * q, Math.sin(a) * q]; }));
export const cloud = w => { const s = new THREE.Shape(), h = w * .3; s.moveTo(-w / 2 + h * .5, 0); s.lineTo(w / 2 - h * .5, 0); s.absarc(w / 2 - h * .5, h * .5, h * .5, -Math.PI / 2, Math.PI * .5, false); s.absarc(w * .14, h * .95, h * .72, -.1, Math.PI * .8, false); s.absarc(-w * .19, h * .8, h * .55, .9, Math.PI, false); s.absarc(-w / 2 + h * .5, h * .5, h * .5, Math.PI * .6, Math.PI * 1.5, false); return s; };
export const crescent = R => { const s = new THREE.Shape(); s.absarc(0, 0, R, .9, TAU - .35, false); s.absarc(R * .5, R * .16, R * .78, -.72 - .3, 1.02 + .25, true); return s; };
export const heart = R => { const s = new THREE.Shape(); s.moveTo(0, -R); s.bezierCurveTo(-R * 1.7, R * .1, -R * .9, R * 1.25, 0, R * .42); s.bezierCurveTo(R * .9, R * 1.25, R * 1.7, R * .1, 0, -R); return s; };

// ---------- 겹쳐 붙이기 ----------
/** 오린 조각들을 겹쳐 한 덩어리로 만든다. 조각은 [모양, 색, {x,y,z,r,s,sx,d,edge}] 또는 { in:[…], x, y, z, r, s }. 자른 면은 희게 드러난다 */
export function ply(items) {
  const P = [], Nn = [], U = [], C = [], c = new THREE.Color(), e = new THREE.Color(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  const mat = ({ x = 0, y = 0, z = 0, r = 0, s = 1, sx = 1 }) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), r), new THREE.Vector3(s * sx, s, 1));
  const walk = (it, M) => {
    if (!Array.isArray(it)) { const m = M.clone().multiply(mat(it)); it.in.forEach(q => walk(q, m)); return; }
    const [shape, color, o = {}] = it, g = new THREE.ExtrudeGeometry(shape, { depth: o.d ?? .16, bevelEnabled: false, curveSegments: o.seg ?? 9 }), m = M.clone().multiply(mat(o)), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, flip = m.determinant() < 0; nm.getNormalMatrix(m); c.set(color); e.set(o.edge ?? '#fffaf0'); if (!o.edge) e.lerp(c, .22);
    for (const { start, count, materialIndex } of g.groups) for (let i = 0; i < count; i++) { const j = start + (flip ? i - i % 3 + [0, 2, 1][i % 3] : i); v.fromBufferAttribute(p, j).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, j).applyMatrix3(nm).normalize(); Nn.push(v.x, v.y, v.z); U.push(u.getX(j), u.getY(j)); const k = materialIndex ? e : c; C.push(k.r, k.g, k.b); }
    g.dispose();
  };
  const I = new THREE.Matrix4(); items.forEach(it => walk(it, I)); const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', Nn, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g;
}
export const cutout = (items, mat) => { const m = new THREE.Mesh(ply(items), mat); m.castShadow = m.receiveShadow = true; return m; };

// ---------- 움직임 ----------
/** at초에 딱 맞춰 서고 살짝 떨다 멈춘다. 0 → 1 */
export const lock = (t, at, dur = .42, k = .07) => { const x = lin(at - dur, at, t), s = t - at; return x < 1 ? x ** 1.8 : 1 + k * Math.exp(-7.5 * s) * Math.sin(25 * s); };
/** 바닥의 접는 선에 붙은 종이. up(0) 누움 → up(1) 섬. dir 1은 앞으로, -1은 뒤로 누워 있던 것 */
export function stand(m, x, y, z, dir = 1, lean = 0) { const G = new THREE.Group(); G.position.set(x, y, z); G.add(m); G.userData.up = v => { G.rotation.x = dir * (1 - v) * 1.555 - lean * v; }; G.userData.up(1); return G; }
export const orbit = (at, d, pitch = 0, yaw = 0) => [at[0] + d * Math.sin(yaw) * Math.cos(pitch), at[1] + d * Math.sin(pitch), at[2] + d * Math.cos(yaw) * Math.cos(pitch)];
/** 카메라 길: [초, 보는 곳, 거리, 내려보는 각, 도는 각, 기울기]. 사이는 부드럽게 잇는다. 거리를 돌려준다 */
export function fly(cam, keys, t, T, amt = .45) { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1] ?? a, k = a === b ? 0 : inOut(lin(a[0], b[0], t)), at = a[1].map((v, j) => lerp(v, b[1][j], k)), [d, p, y, r] = [2, 3, 4, 5].map(j => lerp(a[j] ?? 0, b[j] ?? 0, k)); look(cam, orbit(at, d, p, y), at, T, amt, r); return d; }

// ---------- 무대 ----------
/** 어두운 탁자와 극장 조명. 그림자를 만드는 큰 조명 하나와 반대편의 옅은 빛 */
export function stage(ctx, { wall = '#15131b', top = '#2c2630', y = -2, key = '#ffe6c8', fill = '#9db4ff', k = 3.6, from = [-26, 44, 34], at = [0, 5, 0], angle = .52, envK = .5, fog = [90, 210], blur = 5 } = {}) {
  const o = base(ctx, { fov: TALL ? 42 : 35, clear: wall, envK }), { scene } = o; scene.fog = new THREE.Fog(wall, ...fog);
  const s = new THREE.SpotLight(key, k, 0, angle, .75, 0); s.position.set(...from); s.target.position.set(...at); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.radius = blur; s.shadow.bias = -.0004; s.shadow.normalBias = .06; const D = Math.hypot(...from.map((v, i) => v - at[i])); s.shadow.camera.near = D * .3; s.shadow.camera.far = D * 2.4; scene.add(s, s.target);
  const f = new THREE.DirectionalLight(fill, .7); f.position.set(-from[0] * 1.2, from[1] * .5, from[2] * .7); scene.add(f);
  const w = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), new THREE.MeshStandardMaterial({ map: wood(), bumpMap: wood(), bumpScale:.45, color: top, roughness: .58 })); w.rotation.x = -Math.PI / 2; w.position.y = y; w.receiveShadow = true; scene.add(w);
  return { ...o, light: s, fill: f, table: w };
}

// ---------- 책 ----------
const plate = (w, h, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; };
/** 인쇄한 종이. draw(g, w, h)는 1단위에 s픽셀로 그린다 */
export function printed(w, h, draw, s = 34) { const k = Math.min(s, 2048 / Math.max(w, h)), [c, g] = mk(Math.ceil(w * k), Math.ceil(h * k)); g.scale(k, k); draw(g, w, h); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(fibre().image, 'repeat'); g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; return c; }
/** 천으로 싼 책. 가로판은 책등이 가운데라 좌우로 펼치고, 세로판은 책등이 뒤에 있어 뒤판이 배경처럼 선다. set(펼친 각) */
export function book(scene, { w, d, T = 1.5, tall = d, cloth: cc = '#23305a', draw, foil, env }) {
  const hw = TALL ? w : w / 2, cl = new THREE.MeshPhysicalMaterial({ map: cloth(), bumpMap: cloth(), bumpScale: 1.5, color: cc, roughness: .85, sheen:.6, sheenColor:new THREE.Color(cc).multiplyScalar(2), sheenRoughness:.57 }), side = new THREE.MeshStandardMaterial({ map: edges(), bumpMap:edges(), bumpScale:.6, roughness: .9 }), box = (a, b, c, m, x, y, z, G) => { const q = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; G.add(q); return q; };
  // 책등을 따라 홈이 패인 종이와, 접힌 면 안쪽의 부드러운 가림 그림자.
  const page = (i, D) => {
    const map = tex(printed(hw, D, (g,a,b) => {
      draw(g,a,b,i); g.save(); g.globalCompositeOperation='source-over'; g.globalAlpha=1;
      const depth = (TALL ? b : a)*.095, pos = i ? 0 : (TALL ? b : a), e = pos+(i?depth:-depth);
      const shade = TALL ? g.createLinearGradient(0,pos,0,e) : g.createLinearGradient(pos,0,e,0);
      shade.addColorStop(0,'#35253770'); shade.addColorStop(.19,'#47313c34'); shade.addColorStop(.5,'#fffbeb25'); shade.addColorStop(1,'#fffbeb00');
      g.fillStyle=shade; g.fillRect(0,0,a,b); g.restore();
    }));
    const bump = fibre().clone(); bump.repeat.set(hw/12,D/12); bump.needsUpdate=true;
    const geo = new THREE.PlaneGeometry(hw-(TALL ? .8 : .4),D-(TALL ? .4 : .8),TALL?1:36,TALL?36:1);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for(let k=0;k<p.count;k++) {
      const v = TALL ? 1-uv.getY(k) : uv.getX(k), d = (i?v:1-v)*(TALL?D:hw);
      p.setZ(k, .105*d*Math.exp(-d*.95));
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map,bumpMap:bump,bumpScale:.48,roughness:.86}));
    m.receiveShadow=true; return m;
  };
  const half = (i, D) => { const G = new THREE.Group(), cx = TALL ? 0 : (i ? 1 : -1) * hw / 2, cz = TALL ? (i ? 0 : -D / 2) : 0; box(hw - (TALL ? .8 : .4), T, D - (TALL ? .4 : .8), side, cx - (TALL ? 0 : Math.sign(cx) * .2), -T / 2 - .01, cz, G); box(hw + (TALL ? .8 : .4), .42, D + (TALL ? .4 : .8), cl, cx + (TALL ? 0 : Math.sign(cx) * .2), -T - .22, cz, G); if (TALL) box(hw + .8, T, .3, cl, 0, -T / 2, i ? -D / 2 + .15 : -.15, G); else box(.3, T, D + .8, cl, Math.sign(cx) * .15, -T / 2, 0, G);
    const m = page(i,D); m.rotation.x = -Math.PI / 2; m.position.set(cx - (TALL ? 0 : Math.sign(cx) * .2), .01, cz); G.add(m); return G; };
  const A = half(1, d), B = half(0, TALL ? tall : d); if (TALL) B.position.z = -d / 2; scene.add(A, B);
  const foils = (foil ?? []).map(f => { const fw = hw - 1, fh = (TALL ? tall : d) - 1, [c, g] = mk(Math.ceil(fw * 44), Math.ceil(fh * 44)); g.fillStyle = 'rgba(255,255,255,.012)'; g.fillRect(0, 0, c.width, c.height); g.scale(44, 44); g.fillStyle = g.strokeStyle = '#fff'; f(g, fw, fh); const m = plate(fw, fh, new THREE.MeshStandardMaterial({ map: tex(c), alphaTest: .45, color: '#ffcf74', metalness: 1, bumpMap:cloth(), bumpScale:.25, roughness: .24, envMap: env, envMapIntensity: 1.7, emissive: '#6a4310', emissiveIntensity: .35 })), X = new THREE.Vector3(TALL ? 1 : -1, 0, 0), Y = new THREE.Vector3(0, 0, TALL ? 1 : -1); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y))); m.position.set(TALL ? 0 : -hw / 2, -T - .45, TALL ? -tall / 2 : 0); B.add(m); return m; });
  return { A, B, foils, set(a) { if (TALL) B.rotation.x = Math.PI - a; else B.rotation.z = a - Math.PI; } };
}
/** 책장 바탕: 색, 두 줄 테두리, 접힌 쪽의 그늘 */
export function pagePaint(g, w, h, i, { ground, line, pattern }) {
  g.fillStyle = ground; g.fillRect(0, 0, w, h); pattern?.(g, w, h, i); g.strokeStyle = line; g.lineWidth = .16; g.strokeRect(1.1, 1.1, w - 2.2, h - 2.2); g.lineWidth = .06; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  const s = TALL ? g.createLinearGradient(0, i ? 0 : h, 0, i ? 4 : h - 4) : g.createLinearGradient(i ? 0 : w, 0, i ? 4 : w - 4, 0); s.addColorStop(0, 'rgba(40,24,20,.5)'); s.addColorStop(.25, 'rgba(40,24,20,.16)'); s.addColorStop(1, 'rgba(40,24,20,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
}
/** 잔무늬 */
export const dots = (color, gap = 1.6, r = .13) => (g, w, h) => { g.fillStyle = color; for (let y = 0, j = 0; y < h; y += gap, j++) for (let x = j % 2 * gap / 2; x < w; x += gap) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } };

// ---------- 부채 ----------
const wedge = () => { const P = [], C = [], tri = (c, ...v) => v.forEach(p => { P.push(...p); C.push(c, c, c); }), z = .5, a = .8; for (const s of [-1, 1]) { const T = (q, o) => s > 0 ? [q, o] : [o, q], l = [s * a, a, 0], l0 = [s * a * .94, a * .94, 0], r1 = [0, 1, z], r0 = [0, .95, z * .97], o = [0, 0, 0]; tri(1, o, ...T(l0, r0)); tri(1.7, l0, ...T(l, r1)); tri(1.7, l0, ...T(r1, r0)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap((v, i) => i % 3 === 2 ? [] : [v * 8]), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
/** 주름 부채들. list: {x,y,z,R,n,c:[색…],span}. set(i, 펼침 0..1, 돌림) 뒤에 done() */
export function fans(list) {
  const N = list.reduce((a, f) => a + f.n, 0), c = new THREE.Color(), m = many(wedge(), paper({ side: 2, roughness: .85 }), N, (o, i, q) => { o.scale.setScalar(.0001); return !!q; }), o = new THREE.Object3D(); let k = 0; for (const f of list) { f.at = k; for (let i = 0; i < f.n; i++) m.setColorAt(k++, c.set(f.c[i % f.c.length])); } m.castShadow = m.receiveShadow = true; o.rotation.order = 'ZYX';
  m.userData.fan = (j, open, rot = 0, dy = 0) => { const f = list[j], e = clamp(open, 0, 1.04), span = (f.span ?? TAU) * e, q = span / f.n; for (let i = 0; i < f.n; i++) { if (open <= .001) { o.scale.setScalar(.0001); } else { o.position.set(f.x, f.y + dy, f.z); o.rotation.set(0, 0, rot + (i + .5) * q - span / 2); o.scale.set(Math.tan(q / 2) * f.R, f.R, f.R * lerp(.3, .1, Math.min(1, e))); } o.updateMatrix(); m.setMatrixAt(f.at + i, o.matrix); } };
  m.userData.done = () => { m.instanceMatrix.needsUpdate = true; }; return m;
}

// ---------- 글자 ----------
const [, mg] = mk(8, 8);
/** 판지를 겹겹이 붙여 오린 글자. 글자마다 따로 선다 */
export function letters(text, { font = 'serif', size = 7, maxW = 30, color = '#c8534a', edge = '#fff6e6', depth = .8, n = 8, gap = 0, dir = -1 } = {}) {
  const G = new THREE.Group(), Z = 260, z = fitFont(mg, text, F[font], Z, maxW / size * Z, gap), k = size / Z, H = z * 1.5; mg.font = F[font](z); let x = 0; const list = [...text].map(ch => { const w = mg.measureText(ch).width, o = { ch, x, w }; x += w + gap * z; return o; }), W = (x - gap * z) * k, chars = []; G.userData = { w: W, h: z * k, chars, note: { s: text, font, size: z * k, ink: color } };
  for (const { ch, x, w } of list) { if (!ch.trim()) continue; const cw = Math.ceil(w + 48), [c, g] = mk(cw, Math.ceil(H)); g.fillStyle = 'rgba(255,255,255,.012)'; g.fillRect(0, 0, cw, H); g.fillStyle = '#fff'; g.font = F[font](z); g.fillText(ch, 24, z * 1.12); const foot = z * (1.12 + (/[\u3131-\uD7A3]/.test(ch) ? .1 : 0)), t = tex(c), geo = new THREE.PlaneGeometry(cw * k, H * k); geo.translate(0, (foot - H / 2) * k, 0);
    const col = new THREE.Color(color), e = new THREE.Color(edge), m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .9, side: 2 }), n), o = new THREE.Object3D(), q = new THREE.Color(); for (let i = 0; i < n; i++) { o.position.z = (i / (n - 1) - .5) * depth; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, i > n - 2 ? col : q.copy(e).multiplyScalar(i % 2 ? 1 : .84)); } m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const h = stand(m, (x + w / 2) * k - W / 2, 0, 0, dir); G.add(h); chars.push(h); }
  return G;
}
/** 글을 적은 종이 조각. kind: card, tag, ribbon. 가운데가 원점이고 userData.txt가 글자 자리다 */
export function label(text, mat, { font = 'pen', size = 1.6, maxW = 14, ink = '#3b2a2c', color = '#fdf6e6', trim, px = .9, py = .42, kind = 'card', d = .14, gap = 0 } = {}) {
  const K = 52, z = fitFont(mg, text, F[font], size * K, maxW * K, gap), adv = mg.measureText(text).width + gap * z * ([...text].length - 1), w = adv / K + px * 2, h = Math.max(z, size * K * .7) / K * 1.16 + py * 2, G = new THREE.Group(), it = [];
  if (kind === 'ribbon') { const q = h * .8, e = w / 2; for (const s of [-1, 1]) { it.push([poly([[s * (e - q * .55), -h * .72], [s * (e + q * 1.1), -h * .72], [s * (e + q * .68), -h * .22], [s * (e + q * 1.1), h * .28], [s * (e - q * .55), h * .28]]), trim ?? color, { z: -.42, d }]); it.push([poly([[s * e, -h / 2], [s * (e - q * .55), -h / 2], [s * (e - q * .55), -h * .72]]), '#5b3a3c', { z: -.22, d: .1 }]); } it.push([card(w, h, .05, -h / 2), color, { d }]); }
  else if (kind === 'tag') { const c = h * .28, e = w / 2 + h * .3; it.push([punch(poly([[-e + c, -h / 2], [e, -h / 2], [e, h / 2], [-e + c, h / 2], [-e, h / 2 - c], [-e, -h / 2 + c]]), disc(h * .09, -e + h * .3, 0)), color, { d }]); }
  else { if (trim) it.push([card(w + .36, h + .36, .3, -h / 2 - .18), trim, { z: -.1, d: .1 }]); it.push([card(w, h, .22, -h / 2), color, { d }]); }
  G.add(cutout(it, mat)); const [c, g] = mk(Math.ceil(w * K), Math.ceil(h * K)); g.fillStyle = ink; g.font = F[font](z); let x = px * K; if (gap) for (const ch of text) { g.fillText(ch, x, c.height / 2 + z * .345); x += g.measureText(ch).width + gap * z; } else g.fillText(text, x, c.height / 2 + z * .345);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 })); m.position.z = d + .02; m.receiveShadow = true; m.userData = { w, h }; G.add(m); G.userData = { w, h, txt: m, note: { s: text, font, size: z / K, ink, gap: gap * z / K } }; return G;
}

// ---------- 사진 ----------
/** 빛을 받되 어두워지지 않는 사진 */
export const photo = (p, w, h, opt) => { const m = pic(p, w, h, { rough: .95, ...opt }), a = m.material; a.emissive.set('#fff'); a.emissiveMap = a.map; a.emissiveIntensity = .24; a.color.setScalar(.92); m.castShadow = false; return m; };
/** 두꺼운 흰 종이에 붙인 사진. 아래 가운데가 원점, userData.pic이 사진이다 */
export function mount(p, mw, mh, mat, { b = .55, foot = 0, color = '#fffaf0', trim, d = .2, lo, hi } = {}) { const [w, h] = fitBox(p, mw - b * 2, mh - b * 2 - foot, lo, hi), G = new THREE.Group(), it = [[card(w + b * 2, h + b * 2 + foot, .18), color, { d }]]; if (trim) it.push([card(w + b * 2 + .7, h + b * 2 + foot + .7, .3, -.35), trim, { z: -.16, d: .16 }]); G.add(cutout(it, mat)); const m = photo(p, w, h); m.position.set(0, b + foot + h / 2, d + .03); G.add(m); G.userData = { w: w + b * 2, h: h + b * 2 + foot, pic: m }; return G; }

// ---------- 나무와 집 ----------
/** 철마다 다른 나무. 아래 가운데가 원점, 높이는 약 10 */
export function tree(kind, seed = 1) {
  const r = rng(seed), it = []; if (kind === 'pine') { for (let i = 0; i < 4; i++) { const w = 6.4 - i * 1.3, y = 1.4 + i * 1.95, n = 7 - i, h = 3.1; const base = [...Array(n * 6 + 1)].map((_, j) => [w / 2 - w * j / (n * 6), -.42 * Math.abs(Math.sin(j / 6 * Math.PI))]); it.push([poly([...base, [0, h]]), ['#2f5a4c', '#3b6b59', '#4a7d68', '#5d9079'][i], { y, z: i * .24 }]); it.push([poly([[-w * .2, h * .56], [-w * .07, h * .44], [0, h * .54], [w * .09, h * .42], [w * .2, h * .56], [0, h]]), '#f8f6f0', { y, z: i * .24 + .15, d: .1 }]); } it.push([card(.8, 1.8, .05), '#6b4a3a', { z: -.12 }]); return it; }
  const pal = { spring: ['#e7a9ac', '#f0c3c0', '#f8ddd6', '#fff4ec', '#8a6458'], summer: ['#5f9a78', '#79b088', '#9cc79a', '#f3d27a', '#7a5a48'], autumn: ['#b8522e', '#d27a35', '#e6a444', '#f3cf7c', '#6d4636'], winter: ['#c6d3de', '#dde6ec', '#f3f5f5', '#ffffff', '#6d5a58'] }[kind];
  it.push([poly([[-.55, 0], [.55, 0], [.32, 3.4], [1.9, 5.6], [1.6, 5.9], [.16, 4.3], [.1, 6.6], [-.2, 6.6], [-.18, 4.6], [-1.7, 6], [-1.95, 5.7], [-.36, 3.7]]), pal[4]]); [[0, 6.9, 6.6, 5.6, 0], [-1.5, 6.2, 3.9, 3.5, 1], [1.5, 7.2, 3.8, 3.6, 1], [.1, 8.2, 3.2, 2.5, 2]].forEach(([x, y, w, h, c], i) => it.push([blob(w, h, seed * 7 + i, 10, .1), pal[c], { x, y, z: .2 + i * .2 }]));
  for (let i = 0; i < 13; i++) { const a = r() * TAU, q = Math.sqrt(r()) * .82; it.push([kind === 'autumn' ? petal(1, .42) : kind === 'winter' ? star(6, .34, .12) : flower(kind === 'spring' ? .52 : .3), pal[i % 3 ? 3 : 2], { x: Math.cos(a) * 3.1 * q, y: 6.9 + Math.sin(a) * 2.6 * q, z: .98 + r() * .1, r: r() * TAU, d: .08 }]); if (kind === 'spring') it.push([disc(.14), '#d9807a', { x: Math.cos(a) * 3.1 * q, y: 6.9 + Math.sin(a) * 2.6 * q, z: 1.12, d: .05, seg: 4 }]); } return it;
}
/** 작은 종이집. 창에는 노란 종이를 덧댄다 */
export function house(w, h, { wall = '#f1e0c6', roof = '#b5522f', win = '#ffd98a', trim = '#fff6e6', seed = 1, snow } = {}) { const r = rng(seed), it = [[card(w, h, .02), wall]], n = Math.max(1, Math.round(w / 1.9)), m = Math.max(1, Math.round(h / 2.3)), up = w * .42; it.push([poly([[-w / 2 - .4, 0], [w / 2 + .4, 0], [0, up]]), roof, { y: h - .1, z: .14 }]); if (snow) it.push([poly([[-w / 2 - .4, 0], [-w / 2 - .1, -.35], [-w * .3, up * .12], [0, up * .62], [w * .3, up * .12], [w / 2 + .1, -.35], [w / 2 + .4, 0], [0, up + .1]]), '#fbfaf4', { y: h, z: .3, d: .12 }]); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n, y = (j + .28) * h / m; it.push([card(.92, 1.22, .08), trim, { x, y, z: .14, d: .08 }]); it.push([card(.66, .96, .05, .13), r() < .75 ? win : '#8a7a78', { x, y, z: .22, d: .05 }]); } return it; }

// ---------- 장면 살림 ----------
/** 정해진 박자에 일어서는 종이들. add(종이, x, y, z, 언제) */
export function risers(scene) { const all = []; return { add(m, x, y, z, at, { dir = 1, lean = 0, dur = .5, k = .06, to = scene } = {}) { const G = stand(m, x, y, z, dir, lean); to.add(G); all.push([G, at, dur, k]); return G; }, run(t) { for (const [G, at, dur, k] of all) { G.visible = t > at - dur; G.userData.up(lock(t, at, dur, k)); } } }; }
/** 종이에 적힌 글자들: 눌러 고칠 자리, PPT에서 바꿀 수 있는 글상자로 옮길 자리를 함께 챙긴다 */
export function notes() {
  const all = [], v = new THREE.Vector3(); return {
    /** 이름표나 선 글자를 등록하고 그대로 돌려준다 */
    add(G, key, extra) { const u = G.userData; all.push({ m: u.txt ?? G, key, w: u.w, h: u.h, y: u.txt ? 0 : u.h * .4, ...u.note, ...extra }); return G; },
    get spots() { return all.map(({ m, key, w, h, y }) => ({ m, key, w, h, x: 0, y })); }, get hide() { return all.map(a => a.m); },
    ppt: proj => all.map(({ m, key, s, w, h, y, font, size, ink, gap = 0 }) => { const at = (a, b) => { m.localToWorld(v.set(a, b, 0)); return proj(v.x, v.y, v.z); }, c = at(0, y), r = at(w / 2, y), u = at(0, y + h / 2), W = 2 * Math.hypot(r[0] - c[0], r[1] - c[1]), H = 2 * Math.hypot(u[0] - c[0], u[1] - c[1]), k = H / h; return { k: key, s, x: c[0] - W / 2 - 8, y: c[1] - H * .62, w: W + 16, h: H * 1.24, font, size: size * k, fit: W, gap: gap * k, align: 'center', color: ink.replace('#', '').toUpperCase() }; }),
  };
}
/** 물결치는 언덕 한 장 */
export const hill = (w, h, a, f, q = 0, y0 = 0) => ridge(w, x => h + a * Math.sin(x * f + q) + a * .4 * Math.sin(x * f * 2.7 + q * 2.1), 60, y0);
/** 흩날리는 종잇조각: 낙엽, 눈송이, 색종이. 상자 [w,h,d]의 바닥 가운데가 원점이고 tick(시각, 크기)로 움직인다 */
export function drift(n, shape, cs, seed, [w, h, d], { fall = 3, swing = 1.4, size = 1 } = {}) {
  const r = rng(seed), m = new THREE.InstancedMesh(ply([[shape, '#fff', { d: .05, edge: '#fff', seg: 5 }]]), paper({ side: 2 }), n), o = new THREE.Object3D(), c = new THREE.Color(), q = [...Array(n)].map((_, i) => { m.setColorAt(i, c.set(cs[i % cs.length])); return [(r() - .5) * w, r() * h, (r() - .5) * d, .7 + r() * .6, r() * TAU, .7 + r() * .6]; }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  m.userData.tick = (t, k = 1) => { m.visible = k > .001; if (!m.visible) return; q.forEach(([x, y, z, v, a, s], i) => { o.position.set(x + Math.sin(t * v * 1.6 + a) * swing, h - (((y + t * fall * v) % h) + h) % h, z + Math.cos(t * v + a) * swing * .5); o.rotation.set(Math.sin(t * v * 1.3 + a) * .9, Math.sin(t * v * 1.9 + a * 2) * .9, a + t * v * .8); o.scale.setScalar(size * s * k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }; return m;
}
