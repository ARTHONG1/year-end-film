// 칠판의 앞부분: 달력, 제목, 분필 기찻길, 지우개가 드러내는 사진
import { look, mixV } from '../scenes.js';
import { lin, inOut, outCubic } from '../util.js';
import { THREE, clamp, lerp, sm, spot, pick2 } from './kit.js';
import { C, Ink, frame } from './chalk-ink.js';
import { DIST, FW, FH, U, xy, room, slate, wipedAt, eraser, pin, land, puff, stick, boxOf } from './chalk-room.js';

/** 그 해 12월 1일의 요일(0은 일요일) */
const firstDay = y => (y + (y >> 2) - Math.floor(y / 100) + Math.floor(y / 400) + 5) % 7;

// 1. 노을이 드는 칠판. 달력의 마지막 날에 동그라미를 치고 물러나면 첫 사진이 붙는다
export function camera(ctx) {
  const R = room(ctx, { seed: 1 }), { scene, cam, key } = R, d = ctx.data, K = pick2({ x: [.3125, .9375], ring: [1.5625, .85], pull: [2.1, 4.9], land: 3.125, frame: [3.3, .8], date: [4.05, .8] }, { x: [-2, .3], ring: [.72, .55], pull: [.95, 2.45], land: 1.875, frame: [1.9, .4], date: [2, .55] });
  const bg = new Ink(11), pen = new Ink(12), say = new Ink(13), old = { at: -3, dur: .5, hand: false, dust: 0 };
  // 달력
  const [gx, gy, cw, ch] = pick2([110, 372, 104, 88], [90, 1392, 128.6, 68]), off = firstDay(+d.year || 2026), rows = Math.ceil((off + 31) / 7), cell = n => { const i = off + n - 1; return xy(gx + (i % 7 + .5) * cw, gy + ((i / 7 | 0) + .5) * ch); };
  bg.text('12월', { x: xy(gx, 0)[0], y: xy(0, gy - pick2(104, 92))[1], size: pick2(150, 130) * U, c: C.yellow, bold: 1.3, ...old }); bg.draw('flake', { x: xy(gx + pick2(395, 340), 0)[0], y: xy(0, gy - pick2(152, 132))[1], s: 1.3, w: .16, c: C.blue, ...old });
  for (let i = 0; i <= 7; i++) bg.add([xy(gx + i * cw, gy - 6), xy(gx + i * cw + 2, gy + rows * ch + 6)], { ...old, w: .12, k: .7 }); for (let j = 0; j <= rows; j++) bg.add([xy(gx - 6, gy + j * ch), xy(gx + 7 * cw + 6, gy + j * ch + 2)], { ...old, w: .12, k: .7 });
  [...'일월화수목금토'].forEach((s, i) => { const [x, y] = xy(gx + (i + .5) * cw, gy - 22); bg.text(s, { x, y, size: 44 * U, align: 'center', c: i ? i === 6 ? C.blue : C.white : C.pink, ...old }); });
  const cross = (ink, n, o) => { const [x, y] = cell(n), a = cw * .33 * U, b = ch * .32 * U; ink.draw([[[-a, b], [a, -b]], [[a * .9, b], [-a, -b * .9]]], { x, y, w: .17, c: C.green, ...o }); };
  for (let n = 1; n <= 31; n++) { const [x, y] = cell(n); bg.text(String(n), { x, y: y - ch * .19 * U, size: ch * .56 * U, align: 'center', c: n === 31 ? C.yellow : C.white, bold: n === 31 ? 1.5 : 1.1, ...old }); if (n < 29) cross(bg, n, old); }
  K.x.forEach((at, i) => cross(pen, 29 + i, at < 0 ? old : { at, dur: .36 })); const [cx, cy] = cell(31); pen.draw('loop', { x: cx, y: cy, s: cw * .56 * U, w: .27, c: C.pink, at: K.ring[0], dur: K.ring[1] });
  // 사진
  const ph = pin(scene, ctx.pick(0), ...pick2([1385, 470, 930, 760], [540, 640, 960, 1000]), { r: -.022, at: K.land, i: 0, s: 1 }), { W: w, H: h } = ph.G.userData; pen.draw(frame(w + 1.7, h + 1.7, .7), { x: ph.x, y: ph.y, rot: ph.r, w: .26, c: C.yellow, at: K.frame[0], dur: K.frame[1] }); puff(pen, ph, C.white);
  const T = say.text(d.date, { x: ph.x, y: xy(0, pick2(990, 140))[1], size: pick2(96, 100) * U, max: 760 * U, align: 'center', at: K.date[0], dur: K.date[1], c: C.white, bold: 1.25 });
  scene.add(bg.build(), pen.build(), say.build()); const s = stick(scene, pen, say), end = [...pick2([0, 0], [0, 0]), DIST];
  return {
    scene, cam, prints: [ph.G.userData.m], spots: [spot(ph.G.userData.m, 0)], hide: [say.G], textAt: K.date[0], ppt: proj => [boxOf(proj, T, 'date')], update(t, Tm, plate) {
      R.tick(t); for (const i of [bg, pen, say]) i.set(t); s.set(t, !plate); land(ph, t); const k = inOut(lin(...K.pull, t)), g = sm(0, pick2(4.5, 2.4), t), z = pick2(17, 30);
      look(cam, mixV([cx - 6 + g * 2, cy - 7, z - g * 1.5], [end[0], end[1], end[2] - sm(K.pull[1], pick2(8, 6), t) * 2], k), mixV([cx - pick2(3, 1), cy + 1.2, 0], [0, 0, 0], k), Tm, .8, lerp(-.05, 0, k)); key.intensity = lerp(1.6, 3.6, g);
      return { fade: sm(0, .9, t) };
    },
  };
}

// 2. 큰 글씨로 쓰는 제목과 첫 사진
export function title(ctx) {
  const R = room(ctx, { seed: 4 }), { scene, cam } = R, d = ctx.data, art = new Ink(21), say = new Ink(22), L = pick2(true, false);
  const ph = pin(scene, ctx.pick(0), ...pick2([1375, 500, 940, 800], [540, 560, 960, 880]), { r: .03, at: 1.25, i: 2, s: 1 }), { W: w, H: h } = ph.G.userData; puff(art, ph, C.yellow);
  // 글은 있는 것만 위에서부터 쌓고, 빈 글은 아래에 눌러 쓸 자리만 둔다
  const rows = [['big', d.big, 230, 1, C.white, .45, 1.5], ['name', d.name, pick2(120, 116), 1.42, C.yellow, 2.15, .85], ['school', d.school, 66, 1.62, C.blue, 3.05, .75], ['date', d.date, 56, 1.8, C.pink, 3.85, .5]], on = rows.filter(r => r[1]), all = [...on, ...rows.filter(r => !r[1])];
  let y = pick2(on.length < 3 ? 520 : 420, 1270), under = null; const X = xy(pick2(110, 540), 0)[0], T = all.map(([k, s, z, lead, c, at, dur], i) => { if (i) y += z * lead; const o = say.text(s, { x: X, y: xy(0, y)[1], size: z * U, max: pick2(700, 920) * U, align: L ? 'left' : 'center', at, dur, c, bold: k === 'big' ? 1.35 : 1.15, ...(k === 'big' && { ghost: '#e0708a' }) }); if (k === 'big' && s) { under = o; y += 34; } return [k, o]; });
  if (under) art.draw('under', { x: under.x + under.w / 2, y: under.y - 1.5, s: under.w / 2 + .5, w: .38, c: C.pink, at: 1.9, dur: .3 });
  art.draw(frame(w + 1.8, h + 1.8, .8), { x: ph.x, y: ph.y, rot: ph.r, w: .3, c: C.blue, at: 1.4, dur: .7 });
  const deco = pick2([['sun', 205, 150, 62, C.yellow], ['heart', 420, 130, 40, C.pink], ['star', 610, 165, 44, C.blue], ['flower', 770, 905, 52, C.orange], ['spark', 860, 300, 36, C.white], ['sprout', 850, 760, 50, C.green], ['note', 1840, 960, 40, C.violet], ['cloud', 640, 1000, 56, C.white]], [['sun', 130, 1100, 48, C.yellow], ['heart', 960, 1110, 40, C.pink], ['star', 110, 1330, 40, C.blue], ['flower', 170, 1790, 50, C.orange], ['sprout', 910, 1790, 52, C.green], ['spark', 985, 1350, 36, C.white]]);
  deco.forEach(([n, x, y, s, c], i) => { const [a, b] = xy(x, y); art.draw(n, { x: a, y: b, s: s * U, w: .17, c, at: 1.875 + i * .3125, dur: .4, rot: (i % 3 - 1) * .12, hand: false }); });
  scene.add(art.build(), say.build()); const s = stick(scene, say);
  return {
    scene, cam, prints: [ph.G.userData.m], spots: [spot(ph.G.userData.m, 0)], hide: [say.G], textAt: 1, ppt: proj => T.map(([k, o]) => boxOf(proj, o, k)), update(t, Tm, plate) {
      R.tick(t); art.set(t); say.set(t); s.set(t, !plate); land(ph, t); const k = outCubic(lin(0, 4.4, t)); look(cam, mixV(pick2([-15, -5, 36], [-9, -14, 62]), [0, 0, DIST - sm(4, 5.6, t)], k), mixV(pick2([-9, 1, 0], [0, -9, 0]), [0, 0, 0], k), Tm, .7, lerp(.03, 0, k)); return {};
    },
  };
}

// 3. 긴 칠판을 따라 달리는 분필 기차. 봄부터 겨울까지 사진 여덟 장을 잇는다
export function strip(ctx) {
  const N = 8, gap = pick2(23.5, 21), len = (N - 1) * gap, step = pick2(.5859, .3516), mid = len / 2, R = room(ctx, { seed: 9, rim: false, motes: false, w: pick2(len + 90, 60), h: pick2(46, len + 90), x: pick2(mid, 0), y: pick2(0, mid) }), { scene, cam, key } = R, art = new Ink(31), train = new Ink(32, { dust: 0 }), smoke = new Ink(33);
  key.map = null; key.intensity = 2.7; const P = (u, v) => pick2([u, v], [v, u]), hue = i => [C.green, C.yellow, C.orange, C.blue][i >> 1];
  const ph = [...Array(N)].map((_, i) => pin(scene, ctx.pick(i), 0, 0, ...pick2([700, 640], [850, 610]), { r: [-.035, .028, .02, -.03][i % 4], at: .3 + i * step, i, s: i % 2 ? -1 : 1, pin: i % 2 ? 'tape' : 'magnet', to: P(i * gap, pick2(i % 2 ? 3.9 : 1.9, -3)) }));
  // 기찻길: 두 줄의 철로와 침목. 기차가 닿기 전에 앞서 그려진다
  const rail = u => pick2(-10.9, 13.4) + Math.sin(u * .11) * .55, when = u => u / gap * step - .35, A = -40, Z = len + 42;
  for (const o of [-.75, .75]) for (let u = A; u < Z; u += 8) art.add([...Array(9)].map((_, i) => P(u + i, rail(u + i) + o)), { at: when(u), dur: step * 8 / gap, w: .2, hand: false }); for (let u = A; u < Z; u += 1.9) art.add([P(u, rail(u) - 1.25), P(u + .2, rail(u) + 1.25)], { at: when(u) + .04, dur: .08, w: .24, k: .8, c: '#d9b48c', hand: false });
  const deco = [['sprout', 'flower'], ['sun', 'umbrella'], ['leaf', 'cloud'], ['flake', 'tree']];
  ph.forEach((o, i) => { const { W: w, H: h } = o.G.userData, at = o.at + .08; art.draw(frame(w + 1.5, h + 1.5, .6), { x: o.x, y: o.y, rot: o.r, w: .24, c: hue(i), at, dur: .4, hand: false }); puff(art, o, hue(i)); const [a, b] = deco[i >> 1], n = i % 2 ? b : a; for (const [q, s] of [[.5, 1.7], [.34, .8]]) { const [x, y] = pick2([(i + q) * gap, i % 2 ? 12.6 - (q < .5 ? 2 : 0) : 12.4], [q < .5 ? 12.4 : 13, (i + q) * gap + 8]); if (pick2(true, q > .4)) art.draw(n, { x: pick2(x, -13.6), y: pick2(y, (i + .5) * gap), s: pick2(s, 1.3), w: .16, c: hue(i), at: at + .1, dur: .35, hand: false }); } });
  // 기차: 몸통을 색분필로 칠하고 창을 낸다. 진행 방향이 x축
  const box = (x, w, h, c, y = .55) => { const q = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]; train.fill(q, { gap: .3, w: .42, k: .75, c, at: -9, dur: .1 }); train.add(q, { at: -9, dur: .1, w: .2, hand: false }); }, wheel = x => { train.draw('ring', { x, y: .35, s: .58, w: .2, at: -9, hand: false }); };
  box(0, 5.2, 2, C.red); box(-.2, 2.1, 3.7, C.red); train.fill([[.3, 2.7], [1.4, 2.7], [1.4, 3.7], [.3, 3.7]], { gap: .22, w: .3, k: 1, c: C.yellow, at: -9, dur: .1 }); box(3.7, .8, 1.2, C.yellow, 2.55); [.8, 2.6, 4.3].forEach(wheel); [C.blue, C.green].forEach((c, i) => { const x = -6.2 - i * 5.9; box(x, 5, 2.4, c); train.add([[x + 5, 1], [x + 5.9, 1]], { at: -9, dur: .1, w: .2, hand: false }); for (const q of [.6, 2, 3.4]) train.fill([[x + q, 1.6], [x + q + .9, 1.6], [x + q + .9, 2.5], [x + q, 2.5]], { gap: .22, w: .3, k: 1, c: C.yellow, at: -9, dur: .1 }); wheel(x + 1.1); wheel(x + 3.9); });
  const run = t => lerp(-14, len + pick2(-3, 6), clamp((t - .1) / pick2(6.1, 3.4)) ** pick2(1.05, 1)) + Math.max(0, t - pick2(6.2, 3.5)) * 3, r = smoke.r; for (let i = 0; i < pick2(120, 80); i++) { const t = i * pick2(.06, .06), u = run(t) + 4.1; smoke.dust.add([...P(u, rail(u) + pick2(4.4, -.5)), .5], [(r() - .5) * 1.4, 1.2 + r() * 1.6, r()], { at: t, life: lerp(1, 1.9, r()), size: lerp(.7, 1.5, r()), g: 0, a: .2 }); }
  scene.add(art.build(), train.build(), smoke.build()); train.mesh.renderOrder = 4; const last = (N - 2) * gap;
  return {
    scene, cam, prints: ph.map(o => o.G.userData.m), spots: ph.map((o, i) => spot(o.G.userData.m, i)), update(t, Tm) {
      for (const o of ph) land(o, t); for (const i of [art, smoke]) i.set(t); train.set(1); const u = run(t), n = Math.floor(t * 12); train.G.position.set(...P(u, rail(u)), .05 + (n % 2) * .01); train.G.rotation.z = pick2(Math.cos(u * .11) * .06, Math.PI / 2 - Math.cos(u * .11) * .06) + (n % 3 - 1) * .006; if (TALL) train.G.scale.y = -1;
      const q = lin(0, pick2(5.9, 3.05), t), k = lerp(q, sm(0, 1, q), .75), c = lerp(gap * pick2(.45, .1), last, k) + Math.max(0, t - pick2(5.9, 3.05)) * .6, far = sm(.62, 1, q), z = pick2(lerp(43, 64, far), lerp(72, 84, far)), tilt = Math.sin(Math.PI * clamp(q * 1.05)) * pick2(11, 14);
      look(cam, [...pick2([c - tilt, .6], [0, c - tilt]), z], [...pick2([c + tilt * .25, .6], [0, c + tilt * .25]), 0], Tm, .6, 0); key.position.set(...pick2([c - 40, 26, 54], [-46, c + 34, 84])); key.target.position.set(...pick2([c, 0, 0], [0, c, 0])); return {};
    },
  };
}

// 4. 분필로 그린 그림을 지우개로 닦아 내면 그 자리에 진짜 사진이 있다
export function darkroom(ctx) {
  const K = pick2({ at: 2.5, step: .9375, dur: .86, deco: 6.25 }, { at: 1.5625, step: .64, dur: .6, deco: 4.06 }), w = FW + 14, row = (FH + 4) / 4, wipe = { x0: -w / 2, x1: w / 2, top: row * 2, row, at: K.at, step: K.step, dur: K.dur }, gone = wipedAt(wipe), R = room(ctx, { seed: 14 }), { scene, cam } = R;
  const ph = [0, 1].map(i => pin(scene, ctx.pick(i), ...pick2([[500, 520, 830, 800], [1425, 555, 830, 800]], [[520, 500, 940, 800], [565, 1410, 940, 800]])[i], { r: [-.03, .028][i], at: -9, i: i * 3 + 1, s: 1, pin: i ? 'tape' : 'magnet' })), top = slate({ seed: 15, wipe }), veil = new THREE.Mesh(new THREE.PlaneGeometry(w + 2, FH + 8), top); veil.position.z = 1.35; veil.renderOrder = 3; veil.receiveShadow = true; scene.add(veil);
  // 덮인 칠판 위의 밑그림. 지우개가 지나는 순간에 함께 지워진다
  const sketch = new Ink(41, { z: 1.45 }), art = new Ink(42), a = pick2(.55, .5), each = (K.at - a - .15) / 2, wiped = (x, y) => gone(x, y) + .2;
  ph.forEach((o, i) => { const { W: w, H: h } = o.G.userData, at = a + i * each, c = [C.yellow, C.pink][i]; sketch.draw(frame(w, h, .8), { x: o.x, y: o.y, rot: o.r, w: .32, c, at, dur: each * .4, gone: wiped }); sketch.draw('picture', { x: o.x, y: o.y, rot: o.r, s: Math.min(w, h) * .4, w: .3, c: C.white, at: at + each * .42, dur: each * .5, gone: wiped }); });
  const er = eraser(pick2(5, 6), row * 1.02); scene.add(er); const r = sketch.r, place = t => { const s = clamp(t - K.at, -.5, K.step * 3 + K.dur + .6), j = clamp(Math.floor(s / K.step), 0, 3), q = s - j * K.step, u = clamp(q / K.dur, j ? 0 : -.4, j === 3 ? 1.5 : 1), go = j < 3 ? sm(K.dur, K.step, q) : 0, x = j % 2 ? 1 - u : u; return [lerp(wipe.x0, wipe.x1, x), wipe.top - row * (j + .5 + go), go]; };
  for (let i = 0; i < pick2(620, 460); i++) { const t = K.at + r() * (K.step * 3 + K.dur), [x, y] = place(t); if (Math.abs(x) > FW / 2 + 2) continue; const big = i % 9 === 0; sketch.dust.add([x + (r() - .5) * 3, y + (r() - .5) * row, 1.8], [(r() - .5) * 3, -r() * 2, r() * 2.6], { at: t, life: lerp(.8, 1.9, r()), size: big ? lerp(1.2, 2.4, r()) : lerp(.08, .24, r()), g: big ? .4 : 3.4, drag: 1, a: big ? .1 : .75 }); }
  ph.forEach((o, i) => { const { W: w, H: h } = o.G.userData, at = K.deco + i * pick2(.3125, .16); art.draw(frame(w + 1.7, h + 1.7, .7), { x: o.x, y: o.y, rot: o.r, w: .28, c: [C.blue, C.green][i], at, dur: pick2(.4, .25), hand: false }); const X = pick2([-1, 1][i], [1, -1][i]); art.draw('pop', { x: clamp(o.x + X * (w / 2 + .6), -FW / 2 + 2.6, FW / 2 - 2.6), y: o.y + h / 2 + pick2(1.3, 1.6), s: 1.9, w: .24, c: C.yellow, at: at + .1, dur: .25, hand: false }); });
  scene.add(sketch.build(), art.build()); sketch.mesh.renderOrder = 4; const s = stick(scene, sketch);
  return {
    scene, cam, prints: ph.map(o => o.G.userData.m), spots: ph.map((o, i) => spot(o.G.userData.m, i)), update(t, Tm, plate) {
      R.tick(t); top.userData.U.uT.value = t; sketch.set(t); art.set(t); s.set(t, !plate); for (const o of ph) land(o, t); const [x, y, go] = place(t); er.position.set(x, y, 1.4 + Math.sin(Math.PI * go) * 1.6); er.rotation.z = Math.sin(t * 9) * .035; er.visible = t > K.at - .5 && t < K.at + K.step * 3 + K.dur + .5; veil.visible = t < K.at + K.step * 3 + K.dur + 2.5;
      const k = inOut(lin(0, pick2(6.4, 4.2), t)); look(cam, mixV(pick2([13, -5, 41], [8, -12, 68]), [0, 0, DIST], k), mixV(pick2([5, -1, 0], [1, -4, 0]), [0, 0, 0], k), Tm, .7, lerp(-.02, 0, k)); return {};
    },
  };
}
