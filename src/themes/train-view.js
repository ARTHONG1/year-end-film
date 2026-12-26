// 밤기차 장면들이 함께 쓰는 것: 화면 자리 계산, 글 쌓기, 사진 틀, 기관차와 객차
import { base } from '../scenes.js';
import { TAU, outCubic, spaced, spacedL, fitFont } from '../util.js';
import { THREE, lerp, sm, F, pic, pick2, many, clamp, board, sheet } from './kit.js';
import * as K from './train-kit.js';

export const CX = pick2(960, 540), CY = pick2(540, 960), INK = '#fff1d6', AMBER = '#ffc983';
/** 거리 d에서 화면 1픽셀의 크기 */
export const unit = d => d * 2 * Math.tan(K.FOV * Math.PI / 360) / (CY * 2);
/** c에 서서 정면(-z)을 보는 카메라에게 화면 (px, py)로 보이는, 깊이 z인 점 */
export const at = (px, py, z, c = [0, 0, 0]) => { const u = unit(c[2] - z); return [c[0] + (px - CX) * u, c[1] - (py - CY) * u, z]; };
export const open = (ctx, clear = '#040a16', envK = .3) => base(ctx, { fov: K.FOV, clear, envK });
/** 번쩍임과 먼지 없이 또렷한 화면 값 */
export const fx = o => ({ ap: 0, focus: 50, ...o });
/** 그림자를 드리우는 따뜻한 등 */
export function spotLight(scene, { from, to = [0, 0, 0], color = '#ffc68a', k = 4, angle = .6, size = 1024, near = 5, far = 140 }) { const s = new THREE.SpotLight(color, k, 0, angle, .6, 0); s.position.set(...from); s.target.position.set(...to); s.castShadow = true; s.shadow.mapSize.set(size, size); s.shadow.radius = 5; s.shadow.bias = -.0006; s.shadow.normalBias = .05; s.shadow.camera.near = near; s.shadow.camera.far = far; scene.add(s, s.target); return s; }
export const sun = (scene, color, k, from) => { const s = new THREE.DirectionalLight(color, k); s.position.set(...from); scene.add(s); return s; };

/** pos에 서서 aim을 보는 카메라의 눈앞 공간. 자식은 at(px, py, -거리)로 놓는다. to는 그 안의 점을 장면 좌표로 바꾼다 */
export function stage(scene, pos, aim) { const o = new THREE.Object3D(), c = new THREE.PerspectiveCamera(); c.position.set(...pos); c.lookAt(...aim); o.position.copy(c.position); o.quaternion.copy(c.quaternion); scene.add(o); o.updateMatrixWorld(); o.userData.to = (x, y, z) => o.localToWorld(new THREE.Vector3(x, y, z)).toArray(); return o; }

// ---------- 장면 속의 글 ----------
/** 판 m 위의 사각형(가운데 x, y)이 화면에서 차지하는 자리 */
export const area = (m, proj, x, y, w, h) => { m.updateWorldMatrix(true, false); const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => { const v = new THREE.Vector3(x + a * w / 2, y + b * h / 2, 0).applyMatrix4(m.matrixWorld); return proj(v.x, v.y, v.z); }), xs = q.map(p => p[0]), ys = q.map(p => p[1]), X = Math.min(...xs), Y = Math.min(...ys); return { x: X, y: Y, w: Math.max(...xs) - X, h: Math.max(...ys) - Y }; };
/** 글만 있는 투명한 판. PPT에서는 같은 자리의 글상자가 된다 */
export function words(key, s, w, h, { font = 'sans', color = INK, size = .66, px = 40 } = {}) {
  const m = board(w, h, sheet(w * px, h * px, (g, W, H) => { g.fillStyle = color; g.textAlign = 'center'; const z = s ? fitFont(g, s, F[font], H * size, W * .94) : 0; if (s) g.fillText(s, W / 2, H / 2 + z * .35); }), { basic: true, alpha: true }); m.renderOrder = 5;
  m.userData.box = proj => { const b = area(m, proj, 0, 0, w, h); return { k: key, s, ...b, font, size: b.h * size, fit: b.w * .94, align: 'center', color: color.slice(1).toUpperCase() }; }; m.userData.spot = { m, key, x: 0, y: 0, w, h }; return m;
}

// ---------- 화면 위의 글 ----------
/** 위에서부터 쌓는 글. 빈 글은 자리를 차지하지 않고 맨 아래에 누를 칸만 남긴다 */
export function stack(rows, x, y, align) { let Y = y; return [...rows.filter(r => r.s), ...rows.filter(r => !r.s)].map((r, i) => { Y += i ? r.size * (r.lead ?? 1.5) : 0; return { ...r, x, y: Y, align }; }); }
export function write(g, rows, t) {
  g.shadowColor = 'rgba(2,6,16,.95)'; g.shadowBlur = 26;
  for (const r of rows) { const a = r.s ? sm(r.at, r.at + .8, t) : 0; if (!a) continue; const gap = r.gap ?? 0, z = fitFont(g, r.s, F[r.font], r.size, r.fit, gap / r.size), q = gap * z / r.size, y = r.y + (1 - outCubic(a)) * 24; g.font = F[r.font](z); g.globalAlpha = a; g.fillStyle = r.color ?? INK; g.textAlign = r.align; if (!q) g.fillText(r.s, r.x, y); else (r.align === 'center' ? spaced : spacedL)(g, r.s, r.x, y, q); }
}
export const boxes = rows => rows.map(({ k, s, x, y, size, fit, font, gap, align, color = INK }) => ({ k, s, x: align === 'center' ? x - fit / 2 - 20 : x, y: y - size, w: fit + 40, h: size * 1.32, font, size, fit, gap, align, color: color.slice(1).toUpperCase(), glow: 1 }));
/** 글 뒤에 까는 부드러운 어둠 */
export const veil = (g, x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const s = g.createRadialGradient(0, 0, 0, 0, 0, 1); s.addColorStop(0, `rgba(3,9,20,${a})`); s.addColorStop(.6, `rgba(3,9,20,${a * .85})`); s.addColorStop(1, 'rgba(3,9,20,0)'); g.fillStyle = s; g.fillRect(-1, -1, 2, 2); g.restore(); };

// ---------- 사진 틀 ----------
/** 황동 창틀을 두른 사진. m은 사진 판 */
export function framed(p, w, h, { b = .5, depth = .5, k = 1, mat } = {}) { const G = new THREE.Group(), m = pic(p, w, h, { shine: true, k }), r = new THREE.Mesh(K.rim(w - .1, h - .1, b, depth, 0, 0, -.1, .25), mat ?? K.brass()); r.castShadow = true; G.add(m, r); G.userData = { m, w, h, lum: v => m.material.color.setScalar(v * k) }; return G; }

// ---------- 기관차와 객차 ----------
/** 정면을 보고 다가오는 증기기관차. 레일 윗면이 y=0, 앞면이 z=0 */
export function engine() {
  const G = new THREE.Group(), side = Math.PI / 2, s2 = [-1, 1];
  K.solid(K.fuse([K.tube(6, 6, 34, 0, 11, -18, [side, 0, 0], 36), K.tube(1.7, 1.3, 5, 0, 18.4, -6, 0, 24), K.tube(2.1, 1.8, .9, 0, 21, -6, 0, 24), K.box(15, 14, 9, 0, 12, -37, .8), K.box(17, 1.2, 10, 0, 19.6, -37, .5), ...s2.map(s => K.box(1.2, 1.2, 40, s * 6.4, 5.4, -20, .3)), ...s2.flatMap(s => [-8, -18, -28].map(z => K.tube(3.4, 3.4, 1.4, s * 5.2, 3.4, z, [0, 0, side], 24)))]), K.enamel('#0b1c28'), G);
  K.solid(K.fuse([K.box(16, 3, 1.6, 0, 4.4, .4, .3), ...[-3, -1.5, 0, 1.5, 3].map(x => K.box(.7, 3.4, .7, x * 1.3, 1.6, 1.2, .2, [.35, 0, 0]))]), K.enamel('#8d1f1b'), G);
  K.solid(K.fuse([new THREE.TorusGeometry(6, .35, 10, 40).translate(0, 11, -.8), new THREE.TorusGeometry(3.2, .2, 8, 32).translate(0, 11, -.7), K.box(.6, 5, .4, 0, 11, -.6, .15), new THREE.TorusGeometry(1.7, .35, 10, 28).translate(0, 16.4, 1), ...s2.flatMap(s => [K.tube(1.2, 1.2, .5, s * 5.4, 4.6, 2.4, [side, 0, 0]), K.tube(.45, .45, 1.6, s * 5.4, 4.6, 1.4, [side, 0, 0]), new THREE.TorusGeometry(.85, .2, 8, 20).translate(s * 5.6, 7.4, 1.1)])]), K.brass(), G);
  const L = new THREE.Mesh(K.fuse([K.tube(1.6, 1.6, .3, 0, 16.4, 1, [side, 0, 0], 28), ...s2.map(s => K.tube(.8, .8, .2, s * 5.6, 7.4, 1.1, [side, 0, 0]))]), K.glow('#ffe2ac', 6)); G.add(L); G.userData = { lamp: [0, 16.4, 1.4], low: s2.map(s => [s * 5.6, 7.4, 1.4]) }; return G;
}
/** 바퀴 여러 개. list: [x, y, z]. tick(굴러간 거리) */
export function wheels(list, r = 2.5) { const geo = K.fuse([new THREE.TorusGeometry(r, .34, 8, 28), new THREE.CylinderGeometry(.6, .6, .8, 16).rotateX(Math.PI / 2), ...[0, 1, 2, 3].map(i => K.box(r * 2, .3, .3, 0, 0, 0, .1, [0, 0, i * TAU / 8]))]), m = many(geo, K.iron(), list.length, (o, i) => { o.position.set(...list[i]); }); m.userData.tick = d => m.userData.set((o, i) => { o.position.set(...list[i]); o.rotation.z = -d / r; }); return m; }
/** 옆에서 본 객차. holes는 사진 창 [x, y, w, h], 몸통은 x0..x1, y0..y1 */
export function coach(scene, holes, x0, x1, y0, y1) {
  const w = x1 - x0, x = (x0 + x1) / 2, h = y1 - y0, y = (y0 + y1) / 2, rail = y0 - 4.4;
  K.solid(K.fuse([K.wall(x, y, w, h, holes, 1, -1, .25), K.box(w, 2.6, 11, x, y1 + 1, -5.6, 1.2)]), K.enamel('#114a5c'), scene);
  K.solid(K.fuse([K.box(w - 1, .7, 9.6, x, y1 + 2.5, -5.4, .34)]), K.snowMat(), scene);
  K.solid(K.fuse([...[y0 + 1.1, y1 - .7].map(Y => K.box(w, .26, .3, x, Y, .1, .1)), ...holes.map(([a, b, c, d]) => K.rim(c, d, .42, .4, a, b, 0, .25))]), K.brass(), scene);
  K.solid(K.fuse([K.box(w, 1.6, 9, x, y0 - .9, -5, .3), K.box(w * 3, .5, .7, x, rail - 2.75, -1.6, .1), ...[.3, .7].map(k => K.box(9, 2, 5, x0 + w * k, y0 - 2.4, -4, .4))]), K.iron(), scene);
  const n = Math.max(2, Math.round(w / 24)), list = [...Array(n * 2)].map((_, i) => [x0 + w * ((i >> 1) + .5) / n + (i % 2 ? 3.4 : -3.4), rail, -1.4]), W = wheels(list); scene.add(W);
  const ground = K.solid(new THREE.PlaneGeometry(w * 3 + 200, 120).rotateX(-Math.PI / 2).translate(x, rail - 3, 0), K.snowMat(), scene); ground.castShadow = false;
  scene.add(K.pools(holes.map(([a, , c]) => [a, rail - 2.9, 7, c * 1.7, 22, '#ff9a42', .5]))); return W;
}
/** 창문만 반짝이며 멀리 달리는 기차. 앞머리가 x=0, 뒤로 n칸 */
export function farTrain(n, s = 1) {
  const G = new THREE.Group(), L = 13; G.add(new THREE.Mesh(K.fuse([...Array(n)].map((_, i) => K.box(L - .7, 4, 3, -14 - i * L, 2.4, 0, .5)).concat([K.box(4, 4.6, 3, -4.6, 2.6, 0, .4), K.tube(1.5, 1.5, 7, 1, 2.2, 0, [0, 0, Math.PI / 2]), K.tube(.4, .5, 1.6, 3, 4.4, 0)])), K.enamel('#0c2a38')));
  G.add(many(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial(), n * 5, (o, i, c) => { o.position.set(-9.4 - (i / 5 | 0) * L - (i % 5) * 2.2, 2.7, 1.56); c.set(i % 7 === 3 ? '#ffe0a0' : '#ffae52').multiplyScalar(2.6); return true; }));
  const h = K.halos([[4.8, 2.4, 1, 6, '#ffe2ac', 2.2], ...[...Array(n)].map((_, i) => [-14 - i * L, 2.6, 2, 8, '#ff9a42', .3])]); G.add(h); G.scale.setScalar(s); return G;
}
export { K, clamp, lerp };
