// 칠판의 끝: 분필로 쓰는 편지, 밤하늘이 되는 칠판과 색분필 가루의 불꽃
import { look, mixV } from '../scenes.js';
import { COUNT, MIDNIGHT } from '../sky.js';
import { TAU, BEAT, lin, inOut, outCubic } from '../util.js';
import { THREE, clamp, lerp, sm, spot, pick2 } from './kit.js';
import { C, HUES, Ink, effort, frame } from './chalk-ink.js';
import { DIST, FW, U, xy, room, pin, land, puff, stick, block, boxOf } from './chalk-room.js';

// 8. 분필이 한 획씩 써 내려가는 편지. 바짝 따라가다가 물러나면 사진과 글이 한눈에 들어온다
export function letter(ctx) {
  const R = room(ctx, { seed: 37 }), { scene, cam } = R, { name, message, from, date } = ctx.data, art = new Ink(81), say = new Ink(82), [w0, w1] = pick2([.8, 7.3], [.5, 5.5]), X = xy(pick2(116, 96), 0)[0], mw = pick2(1000, 888), to = name ? `${name}에게` : '올해의 우리에게';
  const ph = pin(scene, ctx.pick(0), ...pick2([1512, 470, 650, 780], [540, 446, 940, 700]), { r: pick2(.03, -.02), at: pick2(.625, .3125), i: 4 }), { W: w, H: h } = ph.G.userData; art.draw(frame(w + 1.7, h + 1.7, .7), { x: ph.x, y: ph.y, rot: ph.r, w: .27, c: C.pink, at: ph.at + .1, dur: .6, hand: false }); puff(art, ph, C.pink);
  // 받는 사람, 편지, 보내는 사람이 획의 길이만큼 시간을 나눠 가진다
  const len = [effort(to), effort(message.replace(/\s+/g, ' ')), from ? effort(from + ' 씀') : 0], tot = len[0] + len[1] + len[2], T = w1 - w0, cut = [w0, w0 + T * Math.max(.08, len[0] / tot), w1 - (from ? T * Math.max(.05, len[2] / tot) : 0)], y0 = pick2(176, 948), low = pick2(from ? 850 : 960, from ? 1690 : 1800), rows = [];
  rows.push(['name', say.text(to, { x: X, y: xy(0, y0)[1], size: pick2(92, 92) * U, max: mw * U, at: cut[0], dur: cut[1] - cut[0] - .1, c: C.yellow, bold: 1.25 })]);
  const M = block(say, message, { x: X, y: xy(0, (y0 + 50 + low) / 2)[1], mid: true, size: pick2(84, 84), maxW: mw, maxH: low - y0 - 50, lead: 1.38, at: cut[1], dur: cut[2] - cut[1] - .06, c: C.white, bold: 1.16 }); rows.push(['message', M]);
  if (from) rows.push(['from', say.text(`${from} 씀`, { x: xy(pick2(1116, 984), 0)[0], y: xy(0, pick2(952, 1804))[1], size: 78 * U, max: 760 * U, align: 'right', at: cut[2], dur: w1 - cut[2], c: C.blue, bold: 1.2 })]);
  rows.push(['date', say.text(date, { x: pick2(ph.x, X), y: xy(0, pick2(966, 1804))[1], size: pick2(62, 60) * U, max: pick2(620, 330) * U, align: pick2('center', 'left'), at: w1 + .15, dur: .4, c: C.pink, bold: 1.2 })]);
  if (!TALL) [['heart', 1180, 930, 34, C.pink], ['spark', 1200, 110, 30, C.yellow], ['star', 1846, 930, 34, C.blue]].forEach(([n, x, y, s, c], i) => { const [a, b] = xy(x, y); art.draw(n, { x: a, y: b, s: s * U, w: .17, c, at: 1.25 + i * BEAT * 2, dur: .4, hand: false }); });
  scene.add(art.build(), say.build()); const s = stick(scene, say), [ya, yb] = [xy(0, y0)[1], M.y - (M.n - 1) * M.gap];
  return {
    scene, cam, prints: [ph.G.userData.m], spots: [spot(ph.G.userData.m, 0)], hide: [say.G], textAt: pick2(4, 3), ppt: proj => rows.map(([k, o]) => boxOf(proj, o, k)), update(t, Tm, plate) {
      R.tick(t); art.set(t); say.set(t); s.set(t, !plate); land(ph, t); const k = inOut(lin(w1 - pick2(3.2, 2.3), w1 + pick2(1.1, .9), t)), q = sm(cut[1], w1, t), y = lerp(ya, yb, q);
      look(cam, mixV([pick2(-7, 0) + q * 2, y - pick2(4, 2) + (1 - q) * pick2(0, 8), pick2(35, 62) - q * 2], [0, 0, DIST - sm(w1, w1 + 3, t)], k), mixV([pick2(-9, 0), y + pick2(-1, 9) * (1 - q), 0], [0, 0, 0], k), Tm, .7, lerp(-.035, 0, k)); return {};
    },
  };
}

// 9. 셋, 둘, 하나. 칠판이 밤하늘로 물들고 색분필 가루가 불꽃으로 터진다
export function finale(ctx) {
  const R = room(ctx, { seed: 41 }), { scene, cam, key, soft } = R, d = ctx.data, num = new Ink(91), sky = new Ink(92), yr = new Ink(93), say = new Ink(94), art = new Ink(95), M = MIDNIGHT, r = sky.r, big = pick2(620, 720) * U;
  // 카운트다운: 숫자마다 동그라미 하나가 돌고 다음 박에 지워진다
  ['3', '2', '1'].forEach((n, i) => { const at = i * BEAT, gone = at + BEAT + .1; num.text(n, { x: 0, y: -big * .33, size: big, align: 'center', at: at + .01, dur: .3, c: [C.pink, C.yellow, C.blue][i], bold: 1.3, gone }); num.draw('ring', { s: pick2(13.4, 15), w: .4, at: at + .02, dur: .5, gone, hand: false }); num.draw('burst', { s: pick2(17.5, 19), w: .3, k: .8, c: HUES[i], at: at + .06, dur: .3, gone, hand: false }); });
  num.text(d.year, { x: 0, y: -big * .16, size: big * .52, align: 'center', at: COUNT, dur: .3, c: C.white, bold: 1.3, gone: M + .1 }); num.add([[-big * .62, -.6], [big * .62, .8]], { at: COUNT + .34, dur: .16, w: .6, c: C.red, gone: M + .1 });
  // 새해: 한가운데 크게 쓰고, 사진이 붙을 때 제자리로 줄어든다
  const nz = pick2(9.6, 9.4); yr.text(d.next, { x: 0, y: -nz * .34, size: nz, align: 'center', at: M, dur: .55, c: C.yellow, bold: 1.5, ghost: '#ff8f6a' }); yr.draw('under', { x: 0, y: -nz * .62, s: nz * 1.15, w: .5, c: C.pink, at: M + .6, dur: .25 });
  // 불꽃 한 발: 사방으로 뻗는 분필 선과 그 끝에서 흩어지는 가루
  const boom = (px, py, R, at, c, c2) => { const [x, y] = xy(px, py), n = Math.round(R * 2.2), f = r() * TAU; for (let i = 0; i < n; i++) { const a = f + i / n * TAU, l = R * lerp(.8, 1.08, r()), q = i % 2 ? c : c2, p = k => [x + Math.cos(a) * l * k, y + Math.sin(a) * l * k - k * k * R * .1]; sky.add([.16, .4, .65, .9].map(p), { at: at + .02, dur: .3, w: lerp(.2, .34, R / 13), c: q, gone: at + lerp(1.1, 1.7, r()), hand: false, dust: 0 }); }
    for (let i = 0; i < R * 20; i++) { const a = r() * TAU, v = R * 2.6 * Math.sqrt(lerp(.08, 1, r())), haze = i % 16 === 0; sky.dust.add([x, y, .12], [Math.cos(a) * v, Math.sin(a) * v, 0], { at, life: lerp(1.1, 2.4, r()), size: haze ? lerp(1.6, 3, r()) : lerp(.1, .32, r() ** 2), g: 1.1, drag: 2.4, c: i % 3 ? c : c2, a: haze ? .13 : .95 }); }
    for (let i = 0; i < 26; i++) { const k = i / 25; sky.dust.add([x + (r() - .5) * .3, lerp(y - R * 2, y, k), .12], [(r() - .5) * .5, -.6, 0], { at: at - .5 + k * .5, life: .7, size: .16, g: 1, c, a: .8 }); } };
  const shots = pick2([[960, 520, 13, 0, 0, 1], [430, 330, 9.5, .3125, 2, 3], [1500, 340, 10, .625, 4, 0], [700, 760, 7, .9375, 5, 1], [1260, 780, 7.5, 1.25, 3, 2], [280, 700, 8, 1.5625, 1, 4], [1650, 720, 8, 1.875, 0, 5], [960, 250, 9, 2.1875, 2, 1], [470, 300, 8.5, 2.5, 4, 5], [860, 130, 4.4, 3.75, 1, 0], [90, 140, 5, 4.375, 2, 5], [1850, 960, 5, 5, 0, 1], [850, 940, 4.5, 5.625, 3, 2]], [[540, 860, 12, 0, 0, 1], [300, 460, 8.5, .3125, 2, 3], [800, 520, 9, .625, 4, 0], [260, 1240, 8, .9375, 5, 1], [820, 1300, 8.5, 1.25, 3, 2], [540, 300, 7.5, 1.5625, 1, 4], [300, 1560, 7, 1.875, 0, 5], [800, 1620, 7, 2.1875, 2, 1], [540, 1180, 8, 2.5, 4, 5], [90, 1190, 4, 3.75, 1, 0], [990, 1200, 4, 4.375, 2, 5], [110, 1820, 4.5, 5, 0, 1], [980, 1810, 4.5, 5.625, 3, 2]]);
  for (const [x, y, R, at, a, b] of shots) boom(x, y, R, M + at, HUES[a], HUES[b]);
  for (let i = 0; i < pick2(90, 80); i++) { const x = (r() - .5) * (FW + 2), y = (r() - .5) * pick2(32, 62), s = lerp(.05, .16, r() ** 2); art.add([[x - s, y], [x + s, y]], { at: M + .1 + r() * 1.4, dur: .05, w: s * 1.7, c: r() < .7 ? C.white : HUES[r() * 6 | 0], hand: false, dust: 0, k: .8 }); }
  // 마지막 사진과 인사. 글은 있는 것만 위에서부터 쌓는다
  const ph = pin(scene, ctx.pick(0), ...pick2([1366, 520, 940, 800], [540, 720, 950, 830]), { r: .02, at: M + 2.5, i: 1 }), { W: w, H: h } = ph.G.userData; art.draw(frame(w + 1.8, h + 1.8, .8), { x: ph.x, y: ph.y, rot: ph.r, w: .3, c: C.yellow, at: ph.at + .12, dur: .6, hand: false }); puff(art, ph, C.yellow);
  const rows = [['end', d.end, pick2(138, 128), 1.2, C.white, 5.35, 1.05], ['name', d.name, pick2(92, 92), 1.34, C.yellow, 6.45, .55], ['school', d.school, 60, 1.6, C.blue, 7.02, .45], ['date', d.date, 54, 1.66, C.pink, 7.5, .35]], on = rows.filter(q => q[1]), all = [...on, ...rows.filter(q => !q[1])], mx = pick2(720, 940), X = xy(pick2(104, 540), 0)[0]; let y = pick2(on.length < 3 ? 560 : 500, 1370);
  const T = all.map(([k, s, z, lead, c, at, dur], i) => { if (i) y += z * lead; const o = k === 'end' ? block(say, s, { x: X, y: xy(0, y)[1], size: z, maxW: mx, maxH: z * 1.3, lead: 1.14, align: pick2('left', 'center'), at, dur, c, bold: 1.35 }) : say.text(s, { x: X, y: xy(0, y)[1], size: z * U, max: mx * U, align: pick2('left', 'center'), at, dur, c, bold: 1.18 }); if (o.n > 1) y += o.gap / U * (o.n - 1); return [k, o]; });
  scene.add(num.build(), sky.build(), yr.build(), say.build(), art.build()); const s = stick(scene, num, yr, say), home = [...xy(...pick2([286, 226], [540, 176])), 0], small = pick2(.42, .5);
  const words = [num.G, yr.G, say.G];
  return {
    scene, cam, prints: [ph.G.userData.m], spots: [spot(ph.G.userData.m, 0)], hide: [say.G], textAt: 5.35, ppt: proj => T.map(([k, o]) => boxOf(proj, o, k)), update(t, Tm, plate) {
      R.tick(t); const q = this.quiet, n = sm(M - .1, M + 1.1, t); for (const i of [num, sky, yr, say, art]) i.set(t); for (const g of words) g.visible = !q; s.set(t, !plate && !q); land(ph, t); R.slate.uN.value = n; key.intensity = lerp(3.4, 1.7, n); key.color.set('#ffdcae').lerp(new THREE.Color('#fff0dc'), n); soft.intensity = lerp(1.5, 2.3, n);
      const m = inOut(lin(M + 1.75, M + 2.6, t)); yr.G.position.set(home[0] * m, home[1] * m, 0); yr.G.scale.setScalar(lerp(1, small, m));
      const beat = t < COUNT ? Math.exp(-(t % BEAT) * 7) : 0, k = inOut(lin(M - .1, M + 2.4, t)), hit = t >= M ? Math.exp(-(t - M) * 5) : 0; look(cam, mixV([0, -1, DIST * .86 - beat * 2.5], [0, 0, DIST - sm(5, 9.5, t) * .8], k), [0, 0, 0], Tm, .8 + hit * 2, lerp(.03, 0, k) * Math.cos(t * 2));
      return { flash: hit * .35, bloom: .16 + n * .1, fade: 1 - sm(9, 9.9, t) };
    },
  };
}
