// 창가 자리와 지나는 역: 접이식 탁자 위의 사진들, 승강장에 걸린 사진과 역 이름판
import { look, mixV } from '../scenes.js';
import { lin, inOut, outCubic, outBack, BEAT, F, fitFont } from '../util.js';
import { THREE, sm, spot, fitBox, pick2, many, board, sheet, rng } from './kit.js';
import { K, CX, unit, at, open, fx, sun, stage, area, words, framed, lerp } from './train-view.js';

// 6. 창가 탁자에 박자마다 사진이 한 장씩 놓인다
export function table(ctx) {
  const { scene, cam } = open(ctx, '#0b0a10', .34), d = ctx.data, back = pick2(-22, -26), front = pick2(22, 30), E = pick2([0, 50, 30], [0, 62, 34]), A = pick2([0, 0, -3.7], [0, 0, -1.8]);
  const room = K.cabin(scene, { half: pick2(44, 21), back, front, teaAt: pick2([27, 0, -16], [10.5, 0, -20.5]), lampAt: pick2([-28, 0, -17], [-10.5, 0, -21]), moon: pick2([.2, .24], [.05, .2]) }), eye = stage(scene, E, A);
  /** 마지막 화면의 (px, py)에 놓인 탁자 위의 점과 그 자리의 픽셀 크기 */
  const on = (px, py) => { const [x, y, z] = eye.userData.to(...at(px, py, -1)), k = E[1] / (E[1] - y); return { x: E[0] + (x - E[0]) * k, z: E[2] + (z - E[2]) * k, u: unit(k), lay: E[1] / Math.hypot(E[1], E[2] - (E[2] + (z - E[2]) * k)) }; };
  const seats = pick2([[262, 398, 400, 330], [728, 392, 420, 330], [1194, 398, 420, 330], [1658, 392, 400, 330], [330, 800, 500, 420], [862, 806, 500, 420], [1380, 800, 480, 420]], [[290, 545, 460, 350], [790, 552, 460, 350], [290, 925, 470, 350], [790, 932, 470, 350], [285, 1312, 480, 360], [795, 1318, 480, 360], [300, 1700, 480, 350]]);
  const turn = [-.035, .03, -.02, .04, .035, -.03, .025], step = pick2(1, .75) * BEAT, cards = seats.map(([px, py, w, h], i) => { const s = on(px, py), note = i < 4, c = K.card(ctx.pick(i), w * s.u, h * s.u / s.lay, { caption: d.caps[i] || '', note, seed: i + 5, curl: .22, W: pick2(860, 760) }), G = new THREE.Group(); c.rotation.set(-Math.PI / 2, 0, turn[i]); G.add(c); scene.add(G); return { G, c, s, at: BEAT * .5 + i * step }; });
  // 날짜가 찍힌 작은 표
  const [tx, ty, tw] = pick2([1742, 852, 270], [800, 1700, 380]), s = on(tx, ty), w = tw * s.u, h = w * .56, tag = board(w, h, sheet(760, 760 * .56, (g, W, H) => {
    g.fillStyle = '#f1e2c2'; g.beginPath(); g.roundRect(0, 0, W, H, 26); g.fill(); g.strokeStyle = '#a63a2b'; g.lineWidth = 7; g.strokeRect(26, 26, W - 52, H - 52); g.fillStyle = '#16304a'; g.textAlign = 'center'; fitFont(g, 'NIGHT TRAIN', F.sans, 58, W * .74); g.fillText('NIGHT TRAIN', W / 2, 118); g.fillRect(70, 146, W - 140, 5); g.fillStyle = '#a63a2b'; const z = d.date ? fitFont(g, d.date, F.sans, 128, W * .8) : 0; if (d.date) g.fillText(d.date, W / 2, 232 + z * .35); g.fillStyle = '#16304a'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(90 + i * (W - 180) / 8, H - 58, 7, 0, 7); g.fill(); }
  }), { alpha: true, rough: .85 }); tag.rotation.set(-Math.PI / 2, 0, -.06); tag.position.set(s.x, .05, s.z); scene.add(tag);
  const E0 = pick2([13, 15, 27], [3, 20, 24]), A0 = pick2([-3, 5, -20], [0, 7, -22]), far = pick2(5.6, 3.7);
  return {
    scene, cam, prints: cards.map(o => o.c), spots: [...cards.flatMap((o, i) => K.press(o.c, i, i < 4 && 'cap' + i)), { m: tag, key: 'date', x: 0, y: 0, w, h }], update(t, T) {
      room.tick(T, T); cards.forEach(({ G, s, at }, i) => { const q = lin(at - .42, at, t), e = q * q * (3 - 2 * q); G.visible = q > 0; G.position.set(s.x + (1 - e) * pick2(9, 4) * (i % 2 ? 1 : -1), .06 + i * .012 + (1 - e) * 15 + Math.sin(Math.min(1, Math.max(0, (t - at) / .18)) * Math.PI) * .16, s.z + (1 - e) * 12); G.rotation.set((1 - e) * -.5, (1 - e) * (i % 2 ? -.7 : .7), 0); });
      const k = inOut(lin(.3, far, t)); look(cam, mixV(E0, E, k), mixV(A0, A, k), T, .5, lerp(.02, 0, k)); cam.position.y += Math.sin(T * 10.05) * .02; return fx({ bloom: .16 });
    },
  };
}
