// 저녁 교실: 나무 틀 칠판, 분필 받침, 지우개, 자석과 종이테이프로 붙인 사진
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { THREE, W, H, F, mk, tex, rng, lerp, clamp, sm, pick2, fitBox, pic, many, wrap } from './kit.js';
import { lin } from '../util.js';
import { base } from '../scenes.js';
import { woodMat, dustPoints } from '../props.js';
import { GLSL_NOISE } from '../post.js';
import { C, hand, effort } from './chalk-ink.js';

// 거리 DIST에서 화면에 담기는 크기(FW×FH)와 칠판 크기. 두 판 모두 1칸이 약 32픽셀이다
export const DIST = pick2(50, 80), FW = pick2(56, 34.5), FH = pick2(31.5, 61.4), BW = pick2(61, 38), BH = pick2(34.6, 66);
/** 화면 한 픽셀(1920×1080 또는 1080×1920 기준)의 크기, 화면 좌표를 칠판 좌표로 */
export const U = FW / W, xy = (px, py) => [(px - W / 2) * U, (H / 2 - py) * U];
const PIN = ['#e2453c', '#f2b430', '#2f86d6', '#35a36b', '#f07fa0', '#8d6be0'];

/** 칠판의 면. night는 밤하늘로 물드는 정도. wipe를 주면 지우개가 지나간 자리가 걷힌다 */
export function slate({ seed = 0, wipe } = {}) {
  const U = { uN: { value: 0 }, uS: { value: seed }, uT: { value: -9 }, ...(wipe && { wA: { value: new THREE.Vector4(wipe.x0, wipe.x1, wipe.top, wipe.row) }, wB: { value: new THREE.Vector3(wipe.at, wipe.step, wipe.dur) } }) }, m = new THREE.MeshStandardMaterial({ roughness: .8, transparent: !!wipe, side: wipe ? 2 : 0 }); m.userData.U = U; m.customProgramCacheKey = () => 'slate' + !!wipe;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec2 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = (modelMatrix*vec4(position,1.)).xy;');
    s.fragmentShader = `varying vec2 vP; uniform float uN, uS, uT; ${wipe ? 'uniform vec4 wA; uniform vec3 wB;' : ''} ${GLSL_NOISE}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float n = fbm(vP*.07+uS), w = fbm(vec2(vP.x*.045+n*1.5, vP.y*.24+vP.x*.03)+uS*1.7), streak = vn(vec2(vP.x*.09+n*2., vP.y*2.1+vP.x*.25)+uS*3.), fine = .5*vn(vP*vec2(2.4,16.))+.5*vn(vP*11.);
      vec3 g = mix(vec3(.017,.060,.043), vec3(.034,.105,.076), n); g += vec3(.050,.064,.055)*(smoothstep(.40,.78,w)*.6+streak*streak*.42*smoothstep(.3,.62,n))*(.5+fine);
      // 지우개가 원을 그리며 밀어낸 분진과 눌려 매끈해진 부분은 빛을 다르게 받는다.
      float arc = length((vP-vec2(-15.+uS,34.))*vec2(.66,1.));
      float swath = vn(vec2(arc*1.65,vP.x*.09)) * smoothstep(.36,.71,w);
      float powder = clamp(.54*swath+.28*streak+.18*fine,0.,1.);
      g += vec3(.068,.075,.07)*pow(powder,2.)*(.4+.9*fine);
      g = mix(g, mix(vec3(.010,.016,.050), vec3(.030,.034,.105), n)+vec3(.020,.022,.045)*smoothstep(.42,.8,w), uN); diffuseColor.rgb = g*(.9+.2*fine);
      ${wipe ? `float j = clamp(floor((wA.z-vP.y+(fine-.5)*.5)/wA.w), 0., 3.), u = (vP.x-wA.x)/(wA.y-wA.x); if(mod(j,2.) > .5) u = 1.-u;
      float s = uT-(wB.x+j*wB.y+u*wB.z)+(n-.5)*.12, film = exp(-max(s,0.)*2.6)*(.35+.65*streak)*(.4+.8*fine)*.8, on = 1.-smoothstep(0.,.05,s);
      diffuseColor.rgb = mix(vec3(.72,.74,.70), diffuseColor.rgb, on); diffuseColor.a = max(on, film*step(0.,s)); if(diffuseColor.a < .01) discard;` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(.51,.96,powder);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 pits = vec2(dFdx(fine),dFdy(fine)); normal = normalize(normal + vec3(pits*.24,0.));`); };
  return m;
}
/** 지우개가 (x, y)를 지나는 때. 셰이더의 계산과 같다 */
export const wipedAt = ({ x0, x1, top, row, at, step, dur }) => (x, y) => { const j = clamp(Math.floor((top - y) / row), 0, 3), u = (x - x0) / (x1 - x0); return at + j * step + (j % 2 ? 1 - u : u) * dur; };

const plank = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = w > h ? p.getX(i) : p.getY(i), b = (w > h ? p.getY(i) : p.getX(i)) + p.getZ(i); u.setXY(i, b / 62 + .11 + y * .003, a / 96); } g.translate(x, y, z); return g; };
let gobo = null; export const forgetRoom = () => { gobo?.dispose(); gobo = null; }; // 창살 그림자는 한 번만 그린다
const pane = () => gobo ??= (() => { const [c, g] = mk(512, 512); g.fillStyle = '#6d6a72'; g.fillRect(0, 0, 512, 512); g.filter = 'blur(3.2px)'; g.fillStyle = '#fff'; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) g.fillRect(20 + i * 162, 14 + j * 126, 148, 112);
  // 유리창 가까이에 있는 잎들만 선명하게 남는다.
  const r = rng(338); g.fillStyle = 'rgba(35,46,55,.39)';
  for (let i=0;i<46;i++) {
    const x = r()*570, y = r()*180 + 295 - .32*x;
    g.filter = `blur(${3+r()*6}px)`; g.beginPath();
    for (let j=0;j<6;j++) { const a=r()*6.28; g.moveTo(x,y); g.ellipse(x+20*Math.cos(a),y+24*Math.sin(a),15,5,a,0,6.29); }
    g.fill();
  }
  return tex(c); })();

/** 칠판이 걸린 교실 한 벽. view: 틀이 화면에 들어오는 장면이면 틀과 받침까지 만든다 */
export function room(ctx, { envK = .46, sun = 3.6, sunC = '#ffdcae', fill = 1.5, fillC = '#e6ebff', rim = true, seed = 0, w = BW, h = BH, x = 0, y = 0, motes = true, desk = false, clear = '#1a120c' } = {}) {
  const { scene, cam } = base(ctx, { fov: pick2(35, 42), clear, envK }), mat = desk ? woodMat() : slate({ seed }), b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); b.position.set(x, y, 0); b.receiveShadow = true; scene.add(b);
  const key = new THREE.SpotLight(sunC, sun, 0, pick2(.56, .5), .5, 0), S = key.shadow; key.position.set(...pick2([-42, 24, 54], [-46, 34, 84])); key.map = pane(); key.castShadow = true; S.mapSize.set(2048, 2048); S.radius = 4; S.bias = -.0005; S.normalBias = .04; S.camera.near = 20; S.camera.far = 170; scene.add(key, key.target);
  const soft = new THREE.DirectionalLight(fillC, fill); soft.position.set(16, 10, 40); scene.add(soft); let dust = null;
  if (rim) {
    const a = w / 2, t = h / 2, wall = new THREE.Mesh(new THREE.PlaneGeometry(260, 220), new THREE.MeshStandardMaterial({ color: '#a98e6a', roughness: .95 })); wall.position.z = -1.3; wall.receiveShadow = true; scene.add(wall);
    const wood = new THREE.Mesh(mergeGeometries([plank(w + 3.2, 1.6, 1.7, x, y + t + .8, 0), plank(1.6, h, 1.7, x - a - .8, y, 0), plank(1.6, h, 1.7, x + a + .8, y, 0), plank(w + 3.2, 1.6, 1.7, x, y - t - .8, 0), plank(w + 3.2, .5, 4.6, x, y - t - .4, 2.6), plank(w + 3.2, .9, .5, x, y - t - .1, 4.9)]), woodMat()); wood.castShadow = wood.receiveShadow = true; scene.add(wood);
    const r = rng(seed + 5), cols = [C.white, C.yellow, C.pink, C.blue, C.white, C.green, C.orange, C.white, C.violet], sticks = many(new THREE.CylinderGeometry(.4, .4, 1, 14), new THREE.MeshStandardMaterial({ roughness: .95 }), 9, (o, i, c) => { o.position.set(x - a * .8 + i * a * .15 + r() * 1.4, y - t + .28, 2.4 + r() * 1.3); o.rotation.set(0, (r() - .5) * .5, Math.PI / 2); o.scale.y = lerp(1.6, 4.4, r()); c.set(cols[i]); return true; }); sticks.castShadow = sticks.receiveShadow = true; scene.add(sticks);
    const er = eraser(3, 6); er.position.set(x + a * .72, y - t + .1 + 1.2, 2.8); er.rotation.set(-Math.PI / 2, 0, Math.PI / 2 - .12); er.scale.setScalar(.8); scene.add(er);
  }
  if (motes) { dust = dustPoints(pick2(170, 150), pick2([64, 36, 26], [40, 66, 34]), seed + 3, .17, '#ffdfae', .9); dust.position.set(x, y, 16); scene.add(dust); }
  return { scene, cam, board: b, slate: mat.userData.U, key, soft, tick: t => { if (dust) { dust.position.y = y + Math.sin(t * .23) * 1.2 - t * .12; dust.rotation.y = Math.sin(t * .1) * .06; } } };
}
/** 칠판지우개. 닦는 면이 칠판(z=0)에 닿는다 */
export function eraser(w = 4, h = 8) {
  const G = new THREE.Group(), put = (g, m, z) => { const o = new THREE.Mesh(g, m); o.position.z = z; o.castShadow = o.receiveShadow = true; G.add(o); };
  put(new RoundedBoxGeometry(w, h, 1.3, 3, .25), new THREE.MeshStandardMaterial({ color: '#4c5058', roughness: 1 }), .65); put(new RoundedBoxGeometry(w * .98, h * .99, 1, 4, .4), new THREE.MeshPhysicalMaterial({ color: '#c78643', roughness: .5, clearcoat: .4 }), 1.75);
  put(new RoundedBoxGeometry(w * .5, h * .56, .06, 2, .03), new THREE.MeshStandardMaterial({ color: '#f1e4c6', roughness: .8 }), 2.27); return G;
}
/** 칠판에 붙인 사진 한 장: 흰 테두리 종이, 자석이나 종이테이프. 아래쪽은 살짝 들떠 그림자가 번진다 */
export function card(p, mw, mh, { pin = 'magnet', i = 0, lift = .8, edge = .5 } = {}) {
  const [w, h] = fitBox(p, mw - edge * 2, mh - edge * 2), G = new THREE.Group(), bend = (g, z) => { const q = g.attributes.position; for (let k = 0; k < q.count; k++) { const v = .5 - q.getY(k) / h; q.setZ(k, z + lift * v * v); } g.computeVertexNormals(); return g; };
  const m = pic(p, w, h, { seg: [1, 8], rough: .62 }); bend(m.geometry, .2); m.castShadow = false; const back = new THREE.Mesh(bend(new THREE.PlaneGeometry(w + edge * 2, h + edge * 2, 1, 8), .15), new THREE.MeshStandardMaterial({ color: '#f7f2e6', roughness: .85, side: 2 })); back.castShadow = back.receiveShadow = true; G.add(back, m);
  const top = h / 2 + edge * .35, pins = [];
  if (pin === 'magnet') { const wide = w > h * 1.15, g = new THREE.CylinderGeometry(.62, .7, .5, 28), hat = new THREE.MeshPhysicalMaterial({ color: PIN[i % 6], roughness: .3, clearcoat: .8, clearcoatRoughness: .2 }); for (const s of wide ? [-1, 1] : [0]) { const o = new THREE.Mesh(g, hat); o.rotation.x = Math.PI / 2; o.position.set(s * (w / 2 - .5), top, .45); o.castShadow = true; G.add(o); pins.push(o); } }
  else if (pin === 'clip') { const g = mergeGeometries([new THREE.BoxGeometry(.42, 2.2, .3).translate(0, 0, .16), new THREE.BoxGeometry(.42, 2.2, .3).translate(0, 0, .5), new THREE.BoxGeometry(.62, .2, .8).translate(0, .15, .33)]), mt = new THREE.MeshStandardMaterial({ color: '#e0b277', roughness: .7 }); for (const q of [-1, 1]) { const o = new THREE.Mesh(g, mt); o.position.set(q * w * .3, top + .5, .15); o.castShadow = true; G.add(o); pins.push(o); } }
  else { const s = new THREE.Shape(), a = 1.7, b = .55; s.moveTo(-a, b); for (let k = 0; k <= 6; k++) s.lineTo(a + (k % 2 ? .14 : 0), b - k * b / 3); for (let k = 0; k <= 6; k++) s.lineTo(-a - (k % 2 ? .14 : 0), -b + k * b / 3); const g = new THREE.ShapeGeometry(s), mt = new THREE.MeshStandardMaterial({ color: ['#f3e3a6', '#f5b9c1', '#b7dcf2', '#c5e6b6'][i % 4], roughness: .7, transparent: true, opacity: .86, side: 2 }); for (const q of [-1, 1]) { const o = new THREE.Mesh(g, mt); o.position.set(q * (w / 2 + edge * .2), top - .1, .3); o.rotation.z = -q * .72; o.receiveShadow = true; G.add(o); pins.push(o); } }
  G.userData = { m, w, h, W: w + edge * 2, H: h + edge * 2, pins, z: pins[0].position.z }; return G;
}
/** 화면 좌표(px, py)에 사진 한 장을 놓는다. mw×mh는 칸의 크기(픽셀), to를 주면 칠판 좌표를 그대로 쓴다 */
export function pin(scene, p, px, py, mw, mh, { r = 0, at = -9, i = 0, s = 1, pin: how, to, ...more } = {}) { const G = card(p, mw * U, mh * U, { pin: how, i, ...more }), [x, y] = to ?? xy(px, py); scene.add(G); return { G, x, y, r, at, s }; }
/** 나무 틀을 두른 손칠판. 사진과 글을 함께 담는다 */
export function mini(w, h, face) {
  const G = new THREE.Group(), a = w / 2, b = h / 2, wood = new THREE.Mesh(mergeGeometries([plank(w, .7, 1, 0, b - .35, .5), plank(w, .7, 1, 0, .35 - b, .5), plank(.7, h - 1.4, 1, .35 - a, 0, .5), plank(.7, h - 1.4, 1, a - .35, 0, .5)]), woodMat()), f = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.2, h - 1.2), face); wood.material.color?.set('#ffe2b4'); f.position.z = .5; wood.castShadow = wood.receiveShadow = f.castShadow = f.receiveShadow = true; G.add(wood, f); G.userData = { W: w, H: h, pins: [], z: 0 }; return G;
}
/** 사진이 날아와 제 박자에 붙는다. o: { G, x, y, r, at, s } */
export function land(o, t, far = 20) {
  const k = lin(o.at - .36, o.at, t), e = k * k * k, s = t - o.at, b = s > 0 ? Math.exp(-s * 9) * Math.sin(s * 32) : 0, q = o.s ?? 1; o.G.visible = k > 0; o.G.position.set(o.x + (1 - e) * 6 * q, o.y - (1 - e) * 4, (1 - e) * far); o.G.rotation.set((e - 1) * .7 + b * .05, (1 - e) * .6 * q, o.r + (1 - e) * .5 * q + b * .008);
  const c = lin(o.at - .02, o.at + .12, t); for (const n of o.G.userData.pins) { n.position.z = o.G.userData.z + (1 - c) * 5; n.visible = c > 0; }
}
/** 사진이 붙을 때 테두리에서 이는 분필 가루 */
export const puff = (ink, o, c = C.white) => { const { W, H } = o.G.userData, r = ink.r; for (let i = 0; i < 26; i++) { const a = r() * 6.283, x = Math.cos(a), y = Math.sin(a), k = Math.min(W / 2 / Math.abs(x), H / 2 / Math.abs(y)), v = lerp(2, 7, r()); ink.dust.add([o.x + x * k, o.y + y * k, .3], [x * v, y * v, r() * 2], { at: o.at, life: lerp(.5, 1.1, r()), size: i % 4 ? lerp(.08, .2, r()) : 1.5, drag: 4, g: 1.5, c, a: i % 4 ? .7 : .12 }); } };
/** 획을 따라다니는 분필 한 자루. 색은 지금 긋는 색을 따른다 */
export function stick(scene, ...inks) {
  const H = hand(...inks), G = new THREE.Group(), L = 4.4, g = mergeGeometries([new THREE.CylinderGeometry(.42, .42, L, 20).translate(0, L / 2 + .3, 0), new THREE.CylinderGeometry(.42, .24, .3, 20).translate(0, .15, 0)]), mat = new THREE.MeshStandardMaterial({ roughness: .95 }), m = new THREE.Mesh(g, mat); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(.5, -.62, .7).normalize()); m.castShadow = true; G.add(m); scene.add(G); const c = new THREE.Color();
  return { H, tip: H.tip, set(t, on = true) { const away = 1 - sm(H.from - .4, H.from, t) + sm(H.to, H.to + .45, t), [x, y, up] = H.tip(t), busy = away ? 0 : 1; G.visible = on && away < 1; if (!G.visible) return; G.position.set(x + away * 11, y - away * 13, .12 + up + away * 9); G.rotation.z = Math.sin(t * 19) * .03 * busy; mat.color.copy(c.set(H.color(t + .05))); } };
}
/** 칸에 맞춰 여러 줄로 쓰는 글. 크기와 칸은 화면 픽셀, (x, y)는 첫 줄의 칠판 좌표. mid면 y가 글 덩이의 가운데 */
export function block(ink, s, { x, y, size, maxW, maxH, lead = 1.3, mid = false, at = 0, dur = 1, align = 'left', ...o }) {
  const { z: q, lines } = wrap(mk(8, 8)[1], s, F.pen, size, maxW, maxH, lead), z = q * U, gap = z * lead, len = lines.map(l => effort(l) + .3), tot = len.reduce((a, b) => a + b, 0); if (mid) y += (lines.length - 1) * gap / 2 - z * .33; let a = 0;
  lines.forEach((l, i) => { if (l) ink.text(l, { ...o, x, y: y - i * gap, size: z, max: maxW * U * 1.02, align, at: at + dur * a / tot, dur: dur * len[i] / tot * .96 }); a += len[i]; });
  return { s: lines.join('\n'), n: lines.length, ax: x, y, z, gap, max: maxW * U, align, c: o.c ?? C.white, from: at, to: at + dur };
}
/** 칠판에 쓴 글을 화면 좌표의 글상자로 바꾼다(PPT와 눌러 고칠 자리) */
export const boxOf = (proj, T, k, more = {}) => { const [x, y] = proj(T.ax, T.y, 0), s = proj(T.ax + 1, T.y, 0)[0] - x, w = Math.min(T.max, FW) * s, z = T.z * s, n = T.n ?? 1; return { k, s: T.s, x: T.align === 'center' ? x - w / 2 : T.align === 'right' ? x - w : x, y: y - z, w, h: z * 1.4 + (n - 1) * (T.gap ?? 0) * s, font: 'pen', size: z, align: T.align, color: new THREE.Color(T.c).getHexString().toUpperCase(), ...(n > 1 && { lead: T.gap * s, valign: 'top' }), ...more }; };
