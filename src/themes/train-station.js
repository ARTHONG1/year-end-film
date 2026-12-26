// 밤기차의 시작: 눈 내리는 승강장의 승차권, 넘어가는 출발 안내판
import { look, mixV } from '../scenes.js';
import { lin, inOut, outCubic, BEAT, F, fitFont, spaced } from '../util.js';
import { THREE, W, H, sm, rng, pic, spot, board, sheet, fitBox, pick2, many } from './kit.js';
import { K, CX, unit, at, open, fx, spotLight, sun, framed, engine, farTrain, stage, area, lerp } from './train-view.js';

// 1. 눈 내리는 승강장. 승차권 너머로 밤기차가 들어온다
export function camera(ctx) {
  const { scene, cam } = open(ctx, '#050d1a', .34), p = ctx.pick(0), D = pick2(32, 40), pos = [0, 0, 0], aim = pick2([0, 0, -60], [0, -15, -60]), S = stage(scene, pos, aim), HOLD = pick2(4.9, 2.6);
  const view = K.outside(480, 250, { hz: -.06, moon: pick2([-.3, .26], [-.13, .17]), spill: 0 }); view.position.set(0, 14, -330); scene.add(view);
  // 선로와 승강장
  const R = new THREE.Group(); R.position.set(...pick2([25, -14, -64], [5, -16, -92])); R.rotation.y = pick2(-.27, -.12); scene.add(R);
  K.solid(new THREE.PlaneGeometry(700, 460).rotateX(-Math.PI / 2).translate(0, -.8, -60), K.snowMat(), R).castShadow = false;
  K.solid(K.fuse([-4.4, 4.4].map(x => K.box(.7, .7, 320, x, -.35, -60, .1))), K.iron(), R); R.add(many(K.box(14, .5, 2, 0, -.7, 0, .1), K.wood('#6a5248'), 50, (o, i) => { o.position.z = 60 - i * 6; }));
  K.solid(K.fuse([K.box(70, 4, 320, -46.5, 1.2, -60, .3)]), K.enamel('#1c2c3a'), R); K.solid(K.fuse([K.box(68, .8, 320, -46.5, 3.5, -60, .38)]), K.snowMat(), R);
  const posts = [...Array(6)].map((_, i) => [i % 2 ? 17 : -15, i % 2 ? -.8 : 3.6, 6 - i * 26]); K.solid(K.fuse(posts.flatMap(([x, y, z]) => [K.tube(.32, .5, 21, x, y + 10.5, z), K.tube(1.1, 1.3, .8, x, y + .4, z), K.tube(.2, 1.7, 1.3, x, y + 24, z), K.tube(1.2, .8, .3, x, y + 20.9, z)])), K.iron(), R);
  R.add(new THREE.Mesh(K.fuse(posts.map(([x, y, z]) => K.tube(1.15, .85, 2.3, x, y + 22.2, z))), K.glow('#ffc37a', 4.5)), K.halos(posts.map(([x, y, z]) => [x, y + 22.2, z, 9, '#ff9d48', .55])), K.pools(posts.map(([x, y, z]) => [x, y + .45, z, 26, 26, '#ff9a42', .42])));
  // 기관차와 불 켜진 객차
  const E = engine(), side = Math.PI / 2, cars = [0, 1, 2].map(i => -66 - i * 47); R.add(E); K.solid(K.fuse(cars.flatMap(z => [K.box(15, 14, 45, 0, 11.4, z, 1.2), K.box(16, 1.4, 45.6, 0, 19, z, .6)])), K.enamel('#114a5c'), E);
  E.add(many(new THREE.PlaneGeometry(4.6, 5).rotateY(-side), K.glow('#ffffff', 1), 24, (o, i, c) => { o.position.set(-7.56, 13, cars[i / 8 | 0] - 18.4 + (i % 8) * 5.25); c.set('#ffb35c').multiplyScalar(2.2); return true; }));
  const beam = K.halos([[...E.userData.lamp.slice(0, 2), 4, 30, '#ffe0a8', 1.5], ...E.userData.low.map(([x, y]) => [x, y, 4, 9, '#ffc070', .9])]), ray = K.pools([[0, .1, 34, 20, 84, '#ffd9a0', .8]]); E.add(beam, ray);
  const puff = K.steam(26, 3, { spread: [1, 1, 1], vel: [-1.5, 11, -7], life: 2.6, size: [3, 17], k: .34 }), hiss = K.steam(30, 9, { spread: [15, 1, 6], vel: [0, 2.6, 6], life: 2.4, size: [3, 12], color: '#d6e2ee', k: .26 }); puff.position.set(0, 21, -6); hiss.position.set(0, 3, 2); E.add(puff, hiss);
  // 승차권
  const [pw, ph] = fitBox(p, 11.5, pick2(9.6, 8.6)), Q = K.ticket(p, ctx.data, pw, ph, TALL), G = new THREE.Group(), paper = board(Q.w, Q.h, Q.cv, { alpha: true, rough: .8 }), m = pic(p, pw, ph, { shine: true }), home = at(pick2(700, 540), pick2(560, 1190), -D); m.position.set(Q.px, Q.py, .06); G.add(paper, m); G.position.set(...home); S.add(G);
  spotLight(scene, { from: S.userData.to(-20, 22, 6), to: S.userData.to(...home), color: '#ffdcb0', k: 4.2, angle: .5, near: 12, far: 90 }); sun(scene, '#7fb0e6', 1.5, [-30, 50, -40]); sun(scene, '#5f8fc4', .5, [10, 20, 40]);
  const snow = K.flurry(1100, [130, 80, 130], 11, { size: .2, wind: [-9, -7, 3], len: .02, k: .8 }); snow.position.z = -72; scene.add(snow);
  const near = [home[0] + Q.date.x * .75, home[1] + Q.date.y * .8, -D + pick2(12, 15)];
  return {
    scene, cam, prints: [m], spots: [spot(m, 0), { m: paper, key: 'date', ...Q.date }], update(t, T) {
      const k = inOut(lin(.1, pick2(3.3, 1.9), t)), come = outCubic(lin(0, HOLD, t)), after = Math.max(0, t - HOLD), gust = sm(HOLD, HOLD + 2, t); E.position.z = lerp(-150, 0, come) + after * after * pick2(3.4, 4);
      beam.userData.set(() => this.showcase ? .17 + .05 * come : .55 + .45 * come + gust * .9); view.userData.U.s.value = 0; snow.userData.tick(T); puff.userData.tick(T); hiss.userData.tick(T, .1 + .2 * come); G.rotation.set(Math.sin(T * 1.1) * .012 - gust * .1, Math.sin(T * .8) * .035 + gust * .22, Math.sin(T * .7) * .008 + pick2(-.012, 0) + gust * .07); G.position.set(home[0], home[1] + Math.sin(T * .9) * .08, home[2]);
      // 선택 화면은 승차권 앞이 아니라 눈 오는 승강장에 카메라를 둔다.
      if (this.showcase) {
        G.visible = false;
        look(cam,[6, -2, -14],[19, -3, -72],T,.45,-.012);
        return fx({ bloom: .1, exposure: .72, hal: .05 });
      }
      look(cam, mixV(S.userData.to(...near), pos, k), mixV(S.userData.to(near[0], near[1], -D), aim, k), T, .7, lerp(-.05, 0, k)); return fx({ bloom: .24, exposure: 1 + gust * .25 });
    },
  };
}

// 2. 출발 안내판이 넘어가며 제목과 이름을 알린다
export function title(ctx) {
  const { scene, cam } = open(ctx, '#060f1c', .36), d = ctx.data, p = ctx.pick(0), D = 50, u = unit(D), B = pick2([80, 130, 1000, 800], [60, 960, 960, 830]), [bx, by] = at(B[0] + B[2] / 2, B[1] + B[3] / 2, -D), bw = B[2] * u, bh = B[3] * u;
  const back = new THREE.Group(); back.position.set(bx, by, -D); scene.add(back); K.solid(K.fuse([K.box(bw, bh, 2.2, 0, 0, -1.3, .5)]), K.enamel('#0b2230'), back); K.solid(K.fuse([K.rim(bw - .9, bh - .9, .5, .5, 0, 0, -.3, .4), K.box(bw - 1.6, .1, .2, 0, bh / 2 - 100 * u, 0, .05), ...[-.32, .32].map(x => K.tube(.22, .22, 24, x * bw, bh / 2 + 12, -1.2))]), K.brass(), back);
  const head = board(bw * .92, 74 * u, sheet(1400, 1400 * 74 * u / (bw * .92), (g, w, h) => { g.fillStyle = '#ffcf8c'; g.textAlign = 'center'; const z = h * .56; g.font = F.sans(z); spaced(g, 'NIGHT TRAIN', w * .3, h / 2 + z * .35, z * .28); g.fillText('12.31  >  1.1', w * .81, h / 2 + z * .35); }), { basic: true, alpha: true }); head.position.set(0, bh / 2 - 56 * u, .05); back.add(head);
  // 빈 글은 줄을 만들지 않고 남은 줄이 자리를 나눈다
  const all = [['big', d.big, 2.5, .3, 6], ['name', d.name, 1.35, BEAT * 1.6, 7], ['school', d.school, 1.05, BEAT * 2.6, 7], ['date', d.date, 1.05, BEAT * 3.6, 6]], rows = all.filter(r => r[1]), room = B[3] - 100 - 90, one = Math.min(room / rows.reduce((n, r) => n + r[2] + .22, 0), 158), inner = (B[2] - 90) * u; let y = bh / 2 - 100 * u - (B[3] - 100 - one * rows.reduce((n, r) => n + r[2] + .22, 0)) / 2 * u; const cells = [], zones = [];
  rows.forEach(([key, s, size, from, turns], i) => {
    const h = one * size * u, cy = y - one * (size + .22) * u / 2; y -= one * (size + .22) * u; const n = [...s].length, row = K.flapRow(s, 0, cy, inner, h, { from, step: Math.min(.07, 1.1 / n), turns, seed: i + 3, color: key === 'date' ? '#ffbe6a' : '#fff0d2' }), cw = row.w / n, more = Math.floor((inner - row.w) / 2 / cw + .02); cells.push(...row.cells); for (let j = 1; j <= more; j++) for (const q of [-1, 1]) cells.push({ x: q * (row.w / 2 + (j - .5) * cw), y: cy, w: cw * .94, h: row.h, seq: [[-1, ' ']] });
    zones.push({ m: back, key, s, x: 0, y: cy, w: row.w, h: row.h, size: Math.min(row.h * .74, cw * .86 * 1.05) });
  });
  const none = all.filter(r => !r[1]), flap = K.flaps(cells); flap.position.z = .05; back.add(flap);
  const [ox, oy, mw, mh] = pick2([1486, 530, 700, 800], [540, 490, 920, 760]), [pw, ph] = fitBox(p, mw, mh).map(v => v * u), photo = framed(p, pw, ph, { b: .6, depth: .7 }); photo.position.set(...at(ox, oy, -D)); scene.add(photo); K.solid(K.fuse([-.32, .32].map(x => K.tube(.16, .16, 24, x * pw, ph / 2 + 12.4, 0))), K.brass(), photo);
  // 뒤편 승강장: 기다리는 기차와 등불
  const view = K.outside(480, 250, { hz: -.08, moon: pick2([.06, .3], [.12, .36]), spill: 0 }); view.position.set(0, 14, -330); const wait = farTrain(8, pick2(3.3, 2.4)); wait.position.set(pick2(120, 70), pick2(-27, -31), -150); const lamps = K.halos([...Array(9)].map((_, i) => [(i - 4) * pick2(26, 12), pick2(16, 28) + (i % 2) * 3, -120 - (i % 3) * 14, 7, i % 2 ? '#ff9a48' : '#ffc27c', .8])), ground = K.solid(new THREE.PlaneGeometry(600, 240).rotateX(-Math.PI / 2).translate(0, pick2(-28, -32), -180), K.snowMat(), scene), pool = K.pools([...Array(9)].map((_, i) => [(i - 4) * pick2(26, 12), pick2(-27.6, -31.6), -112, 30, 60, '#ff9a42', .5])); ground.castShadow = false; scene.add(view, wait, lamps, pool);
  const fall = K.flurry(700, [90, 60, 90], 21, { size: .16, wind: [-5, -6, 1], len: .02, k: .55 }), mist = K.steam(20, 4, { spread: [90, 2, 20], vel: [4, 3, 0], life: 4, size: [8, 26], k: .16 }); fall.position.z = -100; mist.position.set(0, pick2(-24, -28), -100); scene.add(fall, mist);
  spotLight(scene, { from: [-14, 30, -8], to: [0, 0, -D], color: '#ffd2a0', k: 4.6, angle: .62, near: 12, far: 90 }); sun(scene, '#79ace4', 1.3, [30, 30, -20]);
  return {
    scene, cam, prints: [photo.userData.m], hide: [flap], spots: [spot(photo.userData.m, 0), ...zones.map(({ m, key, x, y, w, h }) => ({ m, key, x, y, w, h })), ...none.map(([key], i) => ({ m: back, key, x: (i - (none.length - 1) / 2) * bw * .24, y: -bh / 2 + 30 * u, w: bw * .22, h: 44 * u }))],
    ppt: proj => zones.map(z => { const b = area(back, proj, z.x, z.y, z.w, z.h); return { k: z.key, s: z.s, ...b, font: z.key === 'date' ? 'sans' : 'serif', size: b.h * z.size / z.h, fit: b.w, align: 'center', color: z.key === 'date' ? 'FFBE6A' : 'FFF0D2' }; }),
    update(t, T) {
      const k = outCubic(lin(0, 4.4, t)), on = t < BEAT ? .1 : t < BEAT + .08 ? .75 : t < BEAT + .16 ? .3 : 1; flap.userData.tick(t); photo.userData.lum(lerp(on, 1, sm(1, 1.3, t)) * (1 + .5 * Math.exp(-Math.max(0, t - BEAT - .16) * 5) * (t > BEAT + .16))); photo.rotation.z = Math.sin(T * .8) * .004; fall.userData.tick(T); mist.userData.tick(T); wait.position.x = pick2(120, 70) - T % 1000 * .4;
      look(cam, mixV(pick2([-13, 3, -17], [-3, -9, -17]), [0, 0, 0], k), mixV([bx, by + bh * .16, -D], [0, 0, -D], k), T, .7, lerp(-.03, 0, k)); return fx({ bloom: .2 });
    },
  };
}
