// 팝업북 가운데 장면: 창문이 차례로 열리는 가을 집, 해 질 녘 언덕 위에 걸린 사진 줄
import { THREE, lerp, sm, rng, pick2, spot } from './kit.js';
import { BEAT, TAU } from '../util.js';
import { look } from '../scenes.js';
import { paper, poly, card, disc, star, petal, heart, cloud, ply, cutout, lock, fly, stage, book, pagePaint, dots, label, mount, tree, risers, notes, hill, drift } from './popup-paper.js';

const rect = (w, h, y = 0) => poly([[-w / 2, y], [w / 2, y], [w / 2, y + h], [-w / 2, y + h]]);

// 6. 종이집의 접이 덧창이 박자마다 접히며 일곱 장의 사진이 나온다
export function table(ctx) {
  const o = stage(ctx, { wall: '#1f1613', top: '#40291d', from: [-24, 46, 52], at: [0, pick2(12, 24), 0], angle: .6, k: 3.8, fill: '#ffd2a0' }), { scene, cam } = o, d = ctx.data, mat = paper(), up = risers(scene), note = notes(), B = BEAT;
  book(scene, { w: pick2(84, 38), d: pick2(40, 34), tall: 70, cloth: '#7a3324', draw: (g, a, b, i) => pagePaint(g, a, b, i, { ground: TALL && !i ? '#efc99a' : '#f3dfbf', line: '#b8653a', pattern: dots(TALL && !i ? '#e5b680' : '#e6c79b', 1.7, .14) }) }).set(pick2(Math.PI, 1.62));
  const C = pick2(4, 2), R = 8 / C, cw = pick2(12.7, 14.8), ch = pick2(12.3, 12.7), fw = C * cw + 1.2, Y0 = 1.5, fh = Y0 + R * ch + .5, r = rng(12);
  // 벽과 지붕
  const wall = [[rect(fw, fh), '#ecd0a6']], roof = pick2(8, 11); for (let y = 2.2; y < fh; y += 1.5) wall.push([rect(fw, .1), '#d6b083', { y, z: .16, d: .05 }]);
  wall.push([poly([[-fw / 2 - 1.8, 0], [fw / 2 + 1.8, 0], [fw * pick2(.4, .2), roof], [-fw * pick2(.4, .2), roof]]), '#96402a', { y: fh - .4, z: .2 }]);
  for (let j = 0; j < 4; j++) { const w = fw + 3 - j * pick2(2.2, 4.6), n = Math.round(w / 2), c = ['#b8522e', '#c9643a'][j % 2]; for (let i = 0; i < n; i++) wall.push([disc(1.08), c, { x: (i - (n - 1) / 2) * w / n, y: fh + .3 + j * 1.6, z: .7 - j * .09, d: .1, seg: 5 }]); }
  wall.push([rect(3.4, 7), '#8c4a34', { x: fw * .26, y: fh + 1, z: -.4 }], [rect(4.2, 1), '#f1dcb8', { x: fw * .26, y: fh + 7.6, z: -.3, d: .3 }], [rect(fw + 1, 1.2), '#8a9a78', { z: .2, d: .3 }]);
  const home = new THREE.Group(); up.add(home, 0, 0, 0, .5, { dur: .75, k: .03 });
  // 창 일곱 개와 문 하나
  const at = pick2([1, 2, 3, 4, 5, 6, 7.5], [.75, 1.5, 2.25, 3, 3.75, 4.5, 5.5]).map(b => b * B), cell = i => [(i % C - (C - 1) / 2) * cw, Y0 + (R - 1 - (i / C | 0)) * ch + .3];
  const win = at.map((a, i) => { const [x, y] = cell(i), cap = i < 4 && d.caps[i], foot = cap ? 2.4 : 0, m = mount(ctx.pick(i), cw - 2, ch - 1.1 - foot, mat, { b: .45, trim: ['#9c4a30', '#5f7a58', '#c98a3a', '#7c4a5a'][i % 4], d: .2 }), { w, h } = m.userData, y1 = y + foot + (ch - .9 - foot - h) / 2; m.position.set(x, y1, .5); home.add(m);
    if (cap) { const l = note.add(label(cap, mat, { font: 'pen', size: 1.75, maxW: cw - 3.6, ink: '#6a2f22', color: '#fff6e2', trim: '#c98a4a', px: .7, py: .12 }), `cap${i}`); l.position.y = l.userData.h / 2; up.add(l, x, y1 - .5 - l.userData.h, .75, a + B * .75, { to: home, dur: .3, k: .1 }); }
    return { a, x, y: y1 - .45, w: w + 1.1, h: h + .9, m }; });
  { const [x, y] = cell(7), h = ch - (d.date ? 3.9 : 1.6); wall.push([card(7.6, h + .7, 3.2, -.2), '#f6e6c6', { x, y, z: .2 }], [card(6.4, h, 2.8), '#5f7a58', { x, y, z: .4 }], [rect(.14, h - 1), '#486044', { x, y, z: .56, d: .06 }], [disc(.28), '#f2c566', { x: x + .8, y: y + h * .42, z: .6, seg: 6 }]); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; wall.push([petal(1.3, .5), ['#c8642e', '#e6a444', '#8a9a58'][i % 3], { x: x + Math.cos(a) * 1.25, y: y + h * .68 + Math.sin(a) * 1.25, r: a, z: .66 + i % 2 * .1, d: .08, seg: 4 }]); } wall.push([heart(.5), '#a8332c', { x, y: y + h * .68 - 1.3, z: .9, d: .1 }]);
    if (d.date) { const l = note.add(label(d.date, mat, { font: 'sans', size: 1.15, maxW: cw - 4, ink: '#fff6e2', color: '#8c3f2a', trim: '#f1dcb8', px: .8, py: .34, gap: .06 }), 'date'); l.position.set(x, y + ch - 2, .75); home.add(l); } }
  home.add(cutout(wall, mat));
  const n = 3, leaf = new THREE.InstancedMesh(ply([[poly([[0, 0], [1, 0], [1, 1], [0, 1]]), '#fff', { d: .1 }]]), paper({ side: 2 }), 14 * n), q = new THREE.Object3D(), tint = new THREE.Color(); leaf.castShadow = leaf.receiveShadow = true; leaf.frustumCulled = false; for (let i = 0; i < 14 * n; i++) leaf.setColorAt(i, tint.set([['#b8522e', '#d06c3e'], ['#5f7a58', '#7d9670'], ['#cf9440', '#e6b25a'], ['#7c4a5a', '#996474']][(i / n / 2 | 0) % 4][i % 2])); home.add(leaf);
  // 마당의 나무와 떨어지는 잎
  [-1, 1].forEach((s, i) => up.add(cutout(tree('autumn', 4 + i), mat), s * (fw / 2 + pick2(4.5, 1.6)), 0, pick2(-3, -5), B * (.5 + i / 2), { dur: .45 }).scale.setScalar(pick2(2, 1.7)));
  up.add(cutout([...Array(pick2(44, 24))].map((_, i, a) => [petal(1.2 + r() * .8, .6), ['#c8642e', '#e6a444', '#b8432c', '#f0c670'][i % 4], { x: (i / a.length - .5) * fw * 1.1, y: r() * .25, r: (r() - .5) * 2.4, z: (i % 4) * .3, d: .1, seg: 5 }]), mat), 0, 0, 1.6, B * 1.5, { dur: .35 });
  const fallen = drift(26, petal(1.1, .5), ['#c8642e', '#e6a444', '#b8432c', '#f0c670'], 9, [fw, pick2(34, 62), 6], { fall: 5 }); fallen.position.z = 7; scene.add(fallen);
  const keys = pick2([[0, [-10, 18.5, 0], 35, .12, -.22], [2.3, [9, 19, 0], 34, .08, .1], [4, [-2, 11, 0], 41, .1, -.05], [5.6, [0, 14.6, 0], 49.5, .05, .01], [7.5, [0, 14.6, 0], 48, .04, -.01]], [[0, [0, 42, 0], 52, .06, -.14], [1.3, [0, 38, 0], 52, .06, .08], [2.5, [0, 21, 0], 56, .08, -.05], [3.7, [0, 27.6, 0], 76, .04, .01], [5, [0, 27.6, 0], 74.5, .03, -.01]]);
  return { scene, cam, prints: win.map(a => a.m.userData.pic), spots: [...win.map((a, i) => spot(a.m.userData.pic, i)), ...note.spots], hide: note.hide, ppt: note.ppt, update(t, T) {
    up.run(t); fallen.userData.tick(t, 1 - sm(3, 4.4, t));
    win.forEach(({ a, x, y, w, h }, i) => { const v = lock(t, a, .5, .02), th = lerp(.03, 1.47, v), pw = w / 2 / n; for (const s of [0, 1]) { let px = 0, pz = 0; for (let j = 0; j < n; j++) { const e = j % 2 ? 1 : -1, sg = s ? -1 : 1; q.position.set(x + sg * (px - w / 2), y, .95 + pz); q.rotation.y = s ? Math.PI - e * th : e * th; q.scale.set(pw, h, 1); q.updateMatrix(); leaf.setMatrixAt((i * 2 + s) * n + j, q.matrix); px += pw * Math.cos(th); pz += -e * pw * Math.sin(th); } } }); leaf.instanceMatrix.needsUpdate = true;
    const D = fly(cam, keys, t, T); return { focus: D - .5, ap: 1.4 };
  } };
}

// 7. 해 질 녘 언덕 위로 색종이 깃발 줄이 걸리고, 사진이 접힌 채 매달렸다가 툭툭 펴진다
export function line(ctx) {
  const o = stage(ctx, { wall: '#1b1626', top: '#2f2836', from: [-22, 48, 50], at: [0, pick2(12, 34), 0], angle: .7, k: 3.7, fill: '#b9a8ff' }), { scene, cam, light } = o, d = ctx.data, mat = paper(), note = notes(), B = BEAT, r = rng(31), L0 = light.position.clone();
  // 겹겹이 겹친 언덕. 멀수록 옅다
  const RC = ['#d9aeb0', '#b796b6', '#8b83b2', '#6176a4', '#40588a', '#2c4070'], far = pick2(120, 62), base0 = pick2(-1, -2);
  scene.add(cutout([[rect(far, pick2(62, 96), -6), '#f4cfb2', { z: pick2(-34, -26) }], [disc(pick2(8.5, 7)), '#fbe7bd', { x: pick2(15, 5), y: pick2(23, 58), z: pick2(-33, -25), seg: 30 }], [disc(pick2(11, 9)), '#f8dab0', { x: pick2(15, 5), y: pick2(23, 58), z: pick2(-33.6, -25.6), seg: 30 }], ...[[-26, 24, 13], [-4, 29, 10], [38, 27, 14]].map(([x, y, w], i) => [cloud(pick2(w, w * .8)), '#fff1e2', { x: pick2(x, x * .28), y: pick2(y, y * 1.1 + 26 + i * 3), z: pick2(-31, -23.5), d: .3 }]), ...RC.map((c, i) => [hill(far, pick2(20 - i * 3.3, 46 - i * 8), pick2(2.6, 3.4), .1 + i * .018, i * 2.1), c, { y: base0, z: pick2(-29 + i * 3.8, -22 + i * 2.7), d: .3 }])], mat));
  const pines = []; for (let i = 0; i < pick2(20, 12); i++) { const k = i % 3; pines.push({ in: tree('pine', i), x: (r() - .5) * pick2(94, 34), y: pick2(6 - k * 3, 14 - k * 7) - 1, z: pick2(-17.4 + k * 3.8, -13.6 + k * 2.7), s: .55 + r() * .3 + k * .1 }); } scene.add(cutout(pines, mat));
  // 줄, 깃발, 사진
  const CS = ['#d9574e', '#f0b24e', '#f8eedb', '#4f8f8a', '#e58f8a'], rows = pick2([[31, 2.6], [15.6, 1.6]], [62.6, 48, 33.4, 18.8].map(y => [y, 1.4])), half = pick2(45, 20), y = (k, x) => rows[k][0] - rows[k][1] * (1 - (x / half) ** 2), N = pick2(44, 18);
  scene.add(cutout(rows.flatMap((_, k) => [[poly([...Array(61)].map((_, i) => { const x = (i / 60 * 2 - 1) * half; return [x, y(k, x)]; }).concat([...Array(61)].map((_, i) => { const x = (1 - i / 60 * 2) * half; return [x, y(k, x) - .14]; }))), '#f6e6cc', { d: .12 }], ...[...Array(N)].map((_, i) => { const x = ((i + .5) / N * 2 - 1) * half; return [poly([[-.82, 0], [.82, 0], [0, -2]]), CS[(i + k * 2) % 5], { x, y: y(k, x), z: -.12, d: .08 }]; })]), mat));
  for (const s of [-1, 1]) if (!TALL) scene.add(cutout([[rect(1.2, 35, -2), '#7a5148', { d: .5 }], [star(5, 2.1, .95), '#f0b24e', { y: 34, z: .5 }]], mat)), scene.children.at(-1).position.set(s * half, 0, 0);
  const hang = [...Array(8)].map((_, i) => { const row = pick2(i % 2, i >> 1), x = pick2(((i >> 1) - 1.5) * 15 + (i % 2 ? 7.5 : 0), i % 2 ? 8 : -8), m = mount(ctx.pick(i), pick2(14.2, 14.6), pick2(i % 2 && d.lineCaps[i >> 1] ? 10.6 : 12.6, 10.4), mat, { b: .5, trim: ['#d9574e', '#4f8f8a', '#f0b24e', '#6176a4'][(i * 3 + row) % 4] }), G = new THREE.Group(), h = m.userData.h; m.position.y = -h - .5; G.add(m, cutout([-1, 1].map(s => [card(.5, 1.5, .1), '#c98a4a', { x: s * m.userData.w * .3, y: -1.1, z: .1, d: .4 }]), mat)); G.position.set(x, y(row, x), .3); scene.add(G); return { G, m, h, x, row, at: i < pick2(3, 2) ? -9 : (i - pick2(2, 1)) * B / 2 + B * .5 }; });
  // 네 마디 글: 가로판은 아랫줄 사진 밑, 세로판은 두 사진 사이 아래
  const tags = d.lineCaps.map((s, i) => { if (!s) return; const u = hang[i * 2 + 1], l = note.add(label(s, mat, { font: 'pen', size: pick2(2, 2.2), maxW: pick2(11.6, 24), ink: '#fff6e2', color: ['#a83e3e', '#33706c', '#8a5a1e', '#40588a'][i], trim: '#fbeeda', px: .9, py: .16 }), `line${i}`), G = new THREE.Group(), v = l.userData.h; l.position.y = -v / 2; G.add(l); const low = TALL ? Math.max(u.h, hang[i * 2].h) + 1 : u.h + .9; G.position.set(TALL ? 0 : u.x, y(u.row, TALL ? 0 : u.x) - low, .7); if (TALL) G.position.y = y(u.row, 8) - low; scene.add(G); return { G, at: Math.max(.2, u.at + B / 2) }; }).filter(Boolean);
  const bird = [0, 1, 2].map(i => { const G = new THREE.Group(), wing = s => { const w = cutout([[poly([[0, -.5], [2.6 * s, .3], [2 * s, .9], [0, .6]]), '#fff6ea', { d: .06 }]], mat); G.add(w); return w; }; G.userData.w = [wing(1), wing(-1)]; G.add(cutout([[petal(2.2, .5), '#f8e4d2', { r: Math.PI / 2, x: 1, d: .2 }]], mat)); scene.add(G); return G; });
  return { scene, cam, prints: hang.map(a => a.m.userData.pic), spots: [...hang.map((a, i) => spot(a.m.userData.pic, i)), ...note.spots], hide: note.hide, ppt: note.ppt, update(t, T) {
    hang.forEach(({ G, at }, i) => { const v = lock(t, at, .45, .09); G.rotation.set((1 - v) * 1.9, 0, Math.sin(T * 1.25 + i * 1.7) * .018); }); tags.forEach(({ G, at }, i) => { const v = lock(t, at, .35, .1); G.visible = t > at - .35; G.rotation.set((1 - v) * 1.5, 0, Math.sin(T * 1.1 + i) * .012); });
    bird.forEach((G, i) => { const u = t * 5 + i * 4; G.position.set(pick2(-34 + u + i * 5, -16 + u), pick2(29.5, 64.5) + i * 1.7 + Math.sin(t * 2 + i) * .5, pick2(-9, -6)); G.userData.w.forEach((w, j) => { w.rotation.y = (j ? 1 : -1) * Math.sin(t * 11 + i) * .8; }); });
    // 가까이서 훑다가 멈춤 순간에 줄 전체가 들어오게 물러났다가 다시 다가간다
    const s = t - 2.6, D = pick2(56, 84) - pick2(.9, 2) * s * s; if (TALL) { const cy = 33 + (s < 0 ? -2.4 * s + 1.1 * s * s : -2.4 * s); look(cam, [Math.sin(t * .6) * 3, cy + 3, D], [0, cy, 0], T, .6); light.position.set(L0.x, L0.y + cy - 34, L0.z); light.target.position.set(0, cy, 0); } else { const cx = 7.8 + 3.2 * s + (s < 0 ? -2 : .3) * s * s; look(cam, [cx - 3 + t * 1.2, 16.4, D], [cx, 14.4, 0], T, .6); light.position.set(L0.x + cx, L0.y, L0.z); light.target.position.set(cx, 12, 0); }
    return { focus: D, ap: 1.8 };
  } };
}
