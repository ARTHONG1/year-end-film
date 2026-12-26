// 칠판의 가운데: 박자마다 옮겨 다니는 사진 벽, 선생님 책상 위 손칠판, 분필로 그린 빨랫줄
import { look, mixV } from '../scenes.js';
import { lin, inOut, outExpo, BEAT } from '../util.js';
import { THREE, clamp, lerp, sm, rng, spot, pick2, many } from './kit.js';
import { C, HUES, Ink, frame } from './chalk-ink.js';
import { DIST, U, xy, room, slate, eraser, card, pin, mini, land, puff, block, boxOf } from './chalk-room.js';

// 5. 칠판을 가득 채운 열두 장. 박자마다 한 장씩 다가가 분필로 두르고, 마지막에 물러나 모두 보여 준다
export function cuts(ctx) {
  const R = room(ctx, { seed: 21 }), { scene, cam, key } = R, art = new Ink(51), say = new Ink(52), n = 12, all = [...Array(n)].map((_, i) => ctx.pick(i)), at = [0, 1, 2, 2.5, 3, 4, 5, 5.5, 6, 6.5, 7, 7.5].map(b => b * BEAT), out = 8 * BEAT; key.intensity = 2.9;
  const cols = pick2(4, 3), ph = all.map((p, i) => pin(scene, p, ...pick2([245 + i % 4 * 477, 176 + (i / 4 | 0) * 312], [196 + i % 3 * 344, 262 + (i / 3 | 0) * 414]), ...pick2([396, 270], [308, 364]), { r: [-.02, .016, .01, -.014, .02][i % 5], i, pin: i % 3 === 1 ? 'tape' : 'magnet', edge: .32 }));
  ph.forEach((o, i) => { const { W: w, H: h } = o.G.userData, c = HUES[i % 6], x = i % cols === cols - 1 ? -1 : 1; art.draw(frame(w + .9, h + .9, .3), { x: o.x, y: o.y, rot: o.r, w: .2, c, at: at[i] + .04, dur: .26 }); art.draw('pop', { x: o.x + x * (w / 2 + .5), y: o.y + h / 2 + .5, s: 1.25, w: .17, c: HUES[(i + 2) % 6], at: at[i] + .1, dur: .16 }); puff(art, { ...o, at: at[i] }, c); });
  const T = say.text(ctx.data.date, { x: xy(pick2(1840, 1010), 0)[0], y: xy(0, pick2(1036, 1822))[1], size: pick2(64, 84) * U, max: 560 * U, align: 'right', at: out + .7, dur: .55, c: C.yellow, bold: 1.25 });
  art.draw('wave', { x: xy(pick2(760, 400), 0)[0], y: xy(0, pick2(1016, 1800))[1], s: pick2(19, 9), w: .24, c: C.pink, at: out + .4, dur: .5 }); scene.add(art.build(), say.build());
  // 다가가는 방향 [좌우, 위아래, 기울기, 처음 거리, 끝 거리]
  const way = [[-.42, -.12, -.05, 1.22, 1], [.45, .1, .06, 1, 1.12], [0, .32, -.03, 1.3, 1.02], [-.5, .05, .09, 1.05, .98], [.3, -.3, -.08, 1.12, .98], [-.2, .2, .04, .96, 1.14], [.5, -.05, -.05, 1.25, 1], [-.35, -.25, .1, 1.04, .98], [.2, .3, -.1, 1.06, 1], [-.5, .12, .06, 1.04, .99], [.42, .14, -.07, 1.05, .98], [0, -.2, .04, 1.1, 1]];
  return {
    scene, cam, mosaic: all, spots: ph.map((o, i) => spot(o.G.userData.m, i)), hide: [say.G], textAt: out + .7, ppt: proj => [boxOf(proj, T, 'date')], update(t, Tm) {
      R.tick(t); art.set(t); say.set(t); let i = 0; while (i < n - 1 && t >= at[i + 1] - 1e-4) i++; const far = t >= out - 1e-4, age = t - (far ? out : at[i]), hit = Math.exp(-age * 15);
      ph.forEach((o, j) => { land(o, t); const s = t - at[j]; o.G.scale.setScalar(s > 0 ? 1 + .055 * Math.exp(-s * 8) * Math.cos(s * 22) : 1); });
      if (far) { const k = outExpo(lin(0, 1.5, age)), o = ph[5]; look(cam, mixV([o.x + 4, o.y - 5, pick2(17, 27)], [0, 0, DIST - .5 * age], k), mixV([o.x, o.y, 0], [0, 0, 0], k), Tm, .7, lerp(.14, 0, k)); }
      else { const o = ph[i], { W: w, H: h } = o.G.userData, [a, b, roll, z0, z1] = way[i], q = lin(0, (i < n - 1 ? at[i + 1] : out) - at[i], age), d = Math.max(...pick2([w / .78, h / .5], [w / .37, h / .5])) * lerp(z0, z1, outExpo(q * .7) * .75 + q * .25), sway = (q - .5) * .09; look(cam, [o.x + Math.sin(a + sway) * d, o.y + Math.sin(b) * d, Math.cos(a) * Math.cos(b) * d], [o.x, o.y, .3], Tm, .8, roll * (1 - q * .4)); }
      return { flash: hit * (far ? .3 : .16), ca: 1 + hit * 2 };
    },
  };
}

// 6. 선생님 책상. 손칠판 넷에 사진과 분필 글씨, 사이사이에 인화지 세 장
export function table(ctx) {
  const R = room(ctx, { seed: 25, desk: true, rim: false, w: 230, h: 230, envK: .5, sun: 3.4 }), { scene, cam } = R, d = ctx.data, face = slate({ seed: 26 }), r = rng(77), step = pick2(BEAT, .375), t0 = pick2(.3125, .25);
  // [가운데 x, y, 기울기]. 앞의 넷이 글이 있는 손칠판
  const spotsAt = pick2([[268, 292, -.03], [1212, 288, .025], [500, 806, .022], [1420, 806, -.028], [742, 262, .045], [1682, 270, -.04], [962, 800, -.03]], [[284, 366, -.022], [796, 372, .024], [286, 1326, .02], [796, 1330, -.024], [190, 846, .04], [540, 852, -.02], [890, 846, .03]]), order = pick2([0, 4, 1, 5, 2, 6, 3], [0, 1, 4, 5, 6, 2, 3]), [bw, bh, sh] = pick2([432, 496, 116], [488, 580, 136]);
  const inks = [], items = spotsAt.map(([px, py, rot], i) => {
    const [x, y] = xy(px, py), at = t0 + order.indexOf(i) * step, s = i % 2 ? 1 : -1; if (i > 3) { const o = pin(scene, ctx.pick(i), px, py, ...pick2([400, 420], [326, 330]), { r: rot, at, i, s, edge: .45, lift: .35 }); o.G.userData.pins.forEach(p => p.removeFromParent()); o.G.userData.pins = []; return { ...o, m: o.G.userData.m }; }
    const G = mini(bw * U, bh * U, face), ph = card(ctx.pick(i), (bw - 60) * U, (bh - sh - 52) * U, { pin: 'tape', i, lift: .25, edge: .3 }), ink = new Ink(60 + i, { dust: 0 }), low = -bh / 2 * U + (sh / 2 + 26) * U; ph.position.set(0, (sh / 2 + 2) * U, .5); ph.rotation.z = -rot * .6; G.add(ph); scene.add(G);
    const T = block(ink, d.caps[i], { x: 0, y: low, mid: true, size: pick2(66, 76), maxW: bw - 66, maxH: sh, lead: 1.12, align: 'center', at: at + .32, dur: pick2(.8, .55), c: [C.white, C.yellow, C.pink, C.blue][i], bold: 1.2 }); const g = ink.build(); g.position.z = .5; G.add(g); inks.push(ink); return { G, x, y, r: rot, at, s, m: ph.userData.m, T, g };
  });
  // 날짜를 적은 작은 손칠판, 굴러다니는 분필과 지우개
  const dw = pick2(300, 560), day = mini(dw * U, pick2(150, 170) * U, face), di = new Ink(66, { dust: 0 }), DT = block(di, d.date, { x: 0, y: 0, mid: true, size: pick2(62, 96), maxW: dw - 64, maxH: pick2(90, 110), lead: 1, align: 'center', at: pick2(5.1, 3.35), dur: .5, c: C.yellow, bold: 1.25 }), dg = di.build(), dp = pick2([1740, 960], [540, 1748]); dg.position.z = .5; day.add(dg); scene.add(day); const D = { G: day, x: xy(...dp)[0], y: xy(...dp)[1], r: -.02, at: pick2(4.6875, 2.95), s: 1 };
  const lie = pick2([[1716, 640, .5], [1800, 700, -.9], [968, 540, 1.45], [86, 660, .3], [120, 900, 1.2]], [[120, 1712, .5], [205, 1810, -.7], [950, 1700, 1.1], [930, 1830, -.2], [545, 1070, 1.5]]), cols = [C.pink, C.white, C.yellow, C.blue, C.green], sticks = many(new THREE.CylinderGeometry(.42, .42, 1, 16), new THREE.MeshStandardMaterial({ roughness: .95 }), 5, (o, i, c) => { const [x, y] = xy(lie[i][0], lie[i][1]); o.position.set(x, y, .42); o.rotation.z = lie[i][2] + Math.PI / 2; o.scale.y = lerp(2, 3.6, r()); c.set(cols[i]); return true; }); sticks.castShadow = sticks.receiveShadow = true; scene.add(sticks);
  if (!TALL) { const e = eraser(3, 6); e.scale.setScalar(.72); e.position.set(...xy(60, 1010), 0); e.rotation.z = 1.2; scene.add(e); }
  const v = new THREE.Vector3(), from = G => proj => (x, y, z) => { v.set(x, y, z + .5); G.localToWorld(v); return proj(v.x, v.y, v.z); }, a0 = items[0], end = pick2(5.6, 3.6);
  return {
    scene, cam, prints: items.map(o => o.m), spots: items.map((o, i) => spot(o.m, i)), hide: [...items.flatMap(o => o.g ?? []), dg], textAt: t0 + step, ppt: proj => { scene.updateMatrixWorld(true); return [...items.slice(0, 4).map((o, i) => boxOf(from(o.G)(proj), o.T, 'cap' + i)), boxOf(from(day)(proj), DT, 'date')]; }, update(t, Tm) {
      R.tick(t); for (const o of [...items, D]) land(o, t, 26); for (const i of inks) i.set(t); di.set(t); const k = inOut(lin(.1, end, t));
      look(cam, mixV([a0.x + pick2(9, 5), a0.y - pick2(17, 26), pick2(27, 42)], [0, 0, DIST + .6 - sm(end - 1, end + 3, t) * .9], k), mixV([a0.x + pick2(5, 3), a0.y - 1, 0], [0, 0, 0], k), Tm, .8, lerp(.07, 0, k)); return { ao: .8 };
    },
  };
}

// 7. 분필로 그은 빨랫줄에 나무집게로 넌 사진 여덟 장
export function line(ctx) {
  const gap = pick2(466, 520) * U, R = room(ctx, { seed: 31, rim: false, w: gap * 8 + 60, h: pick2(46, 74) }), { scene, cam, key } = R, d = ctx.data, art = new Ink(71), say = new Ink(72); key.map = null; key.intensity = 2.8;
  // 줄마다 처진 모양. 앞의 넷이 멈추는 순간 한 화면에 들어온다
  const ropes = pick2([168], [196, 1040]).map(y => xy(0, y)[1]), sag = u => Math.abs(Math.sin(u / gap * Math.PI)) * -.5, seat = pick2([-1.5, -.5, .5, 1.5, -3.5, -2.5, 2.5, 3.5].map(k => [k, 0]), [[-.5, 0], [.5, 0], [-.5, 1], [.5, 1], [-1.5, 0], [-1.5, 1], [1.5, 0], [1.5, 1]]), A = -gap * 4.6, Z = gap * 4.6;
  ropes.forEach((y, j) => { for (let u = A; u < Z; u += 6) art.add([...Array(7)].map((_, i) => [u + i, y + sag(u + i)]), { at: (u - A) / (Z - A) * 1.5 - .7 + j * .15, dur: .1, w: .24, c: C.white, hand: false }); });
  const hung = seat.map(([k, j], i) => { const o = pin(scene, ctx.pick(i), 0, 0, ...pick2([424, 580], [484, 610]), { r: 0, i, pin: 'clip', to: [0, 0], lift: 1.1 }), x = k * gap, y = ropes[j] + sag(x) - .3, P = new THREE.Group(); P.position.set(x, y, 0); scene.add(P); P.add(o.G); o.G.position.set(0, -o.G.userData.H / 2, 0); return { P, m: o.G.userData.m, H: o.G.userData.H, x, y, i }; });
  const T = [0, 1, 2, 3].map(i => { const h = hung[i], low = pick2(xy(0, 884)[1], ropes[seat[i][1]] - 684 * U); return block(say, d.lineCaps[i], { x: h.x, y: low, mid: true, size: pick2(72, 74), maxW: pick2(420, 470), maxH: 108, lead: 1.1, align: 'center', at: .45 + i * .46, dur: .4, c: [C.yellow, C.pink, C.blue, C.green][i], bold: 1.25 }); });
  // 줄 위의 가랜드와 바탕 그림
  const fl = (u, y, c, at) => { const a = 1.25, b = 1.9; art.fill([[u - a, y], [u + a, y], [u, y - b]], { gap: .42, w: .5, k: .7, c, at, dur: .12 }); art.add([[u - a, y], [u, y - b], [u + a, y]], { at, dur: .12, w: .16, c, hand: false, dust: 0 }); }, top = xy(0, pick2(38, 56))[1];
  for (let i = 0, u = A; u < Z; u += 3.1, i++) fl(u, top + Math.sin(u * .22) * .35, HUES[i % 6], (u - A) / (Z - A) * 1.6 - .8); if (!TALL) for (let i = -4; i <= 4; i++) art.draw(['star', 'heart', 'flower', 'spark'][(i + 8) % 4], { x: i * gap, y: xy(0, 1000)[1], s: 1.05, w: .17, c: HUES[(i + 7) % 6], at: .3 + (i + 4) * .12, dur: .3, hand: false }); else for (const [i, j] of [[-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) art.draw(['star', 'heart', 'spark'][(i + j + 4) % 3], { x: i * gap, y: ropes[j] - 780 * U, s: .8, w: .17, c: HUES[(i + j * 2 + 3) % 6], at: .4 + (i + 1) * .3, dur: .3, hand: false });
  scene.add(art.build(), say.build());
  return {
    scene, cam, prints: hung.map(o => o.m), spots: hung.map(o => spot(o.m, o.i)), hide: [say.G], textAt: 1.2, ppt: proj => T.map((o, i) => boxOf(proj, o, 'line' + i)), update(t, Tm) {
      R.tick(t); art.set(t); say.set(t); for (const o of hung) { const a = Math.sin(t * 1.9 + o.i * 1.3) * .014 + .05 * Math.exp(-t * 1.1) * Math.sin(t * 6 + o.i); o.P.rotation.z = a; o.P.rotation.x = -.02 + Math.sin(t * 1.4 + o.i * 2) * .012; }
      const q = clamp((t - 2.6) / (t < 2.6 ? 2.1 : 1.9), -1, 1), x = pick2(30, 17) * (.22 * q + .78 * q ** 3), tilt = clamp(q, -1, 1); look(cam, [x - tilt * pick2(9, 7), -Math.abs(q) * 2, DIST - 4 * Math.abs(q) ** 1.5], [x + tilt * 4, 0, 0], Tm, .8, -tilt * .025); key.position.x = pick2(-42, -46) + x; key.target.position.x = x; return {};
    },
  };
}
