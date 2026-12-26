// 밤기차의 시작: 눈 내리는 승강장의 승차권, 넘어가는 출발 안내판
import { look, mixV } from '../scenes.js';
import { lin, inOut, outCubic, BEAT, F, fitFont, spaced } from '../util.js';
import { THREE, W, H, sm, rng, pic, spot, board, sheet, fitBox, pick2 } from './kit.js';
import { K, CX, unit, at, open, fx, spotLight, sun, framed, farTrain, stage, area, lerp } from './train-view.js';

import { engine } from './train-engine.js';
import { platform } from './train-platform.js';

// 1. 눈 내리는 승강장. 승차권 너머로 밤기차가 들어온다
export function camera(ctx) {
  const { scene, cam } = open(ctx, '#050d1a', .39), p = ctx.pick(0), D = pick2(32, 40), pos = [0, 0, 0], aim = pick2([0, 0, -60], [0, -15, -60]), S = stage(scene, pos, aim), HOLD = pick2(4.9, 2.6);
  const R = new THREE.Group(); R.position.set(...pick2([22,-14,-62],[3,-18,-79])); R.rotation.y = pick2(.29,.25); scene.add(R);
  const E = engine(); R.add(E);
  const mist = platform(scene,R,E);
  const puff = K.steam(34,3,{spread:[1.3,1,1.4],vel:[-2.5,7,-9],life:3.1,size:[3.6,21],color:'#9dacbd',k:.32});
  puff.position.set(0,20.45,-4.9); E.add(puff);
  const jets = [-1,1].map(s=>{
    const jet = K.steam(18,9+s,{spread:[1.4,1,2],vel:[s*2.1,1.8,3.6],life:2.7,size:[1.2,10],color:s<0?'#ffddb2':'#bbd6f5',k:.23});
    jet.position.set(5.65*s,2.35,-1.8); E.add(jet); return jet;
  });
  const world = (x,y,z) => R.localToWorld(new THREE.Vector3(x,y,z)).toArray();
  const depth = obj => obj.getWorldPosition(new THREE.Vector3()).sub(cam.position).dot(cam.getWorldDirection(new THREE.Vector3()));
  // 승차권
  const [pw, ph] = fitBox(p, 11.5, pick2(9.6, 8.6)), Q = K.ticket(p, ctx.data, pw, ph, TALL), G = new THREE.Group(), paper = board(Q.w, Q.h, Q.cv, { alpha: true, rough: .8 }), m = pic(p, pw, ph, { shine: true }), home = at(pick2(700, 540), pick2(560, 1320), -D); m.position.set(Q.px, Q.py, .06); G.add(paper, m); G.position.set(...home); S.add(G);
  const paperLight = spotLight(scene, { from: S.userData.to(-20, 22, 6), to: S.userData.to(...home), color: '#ffdcb0', k: 4.2, angle: .5, near: 12, far: 90 });
  paperLight.distance=68;
  const fill = sun(scene,'#a0cafa',.82,[-7,10,33]);
  const snow=K.flurry(2350,[150,69,158],11,{size:.144,wind:[-3.4,-5.3,1.2],len:.013,k:.58});snow.position.z=-36;R.add(snow);
  const near = [home[0] + Q.date.x * .75, home[1] + Q.date.y * .8, -D + pick2(12, 15)];
  return {
    scene, cam, prints: [m], spots: [spot(m, 0), { m: paper, key: 'date', ...Q.date }], update(t, T) {
      const k = inOut(lin(.1, pick2(3.3, 1.9), t)), come = outCubic(lin(0, HOLD, t)), after = Math.max(0, t - HOLD), gust = sm(HOLD, HOLD + 2, t);
      E.position.z = this.showcase ? -3.4*Math.exp(-.39*T) : lerp(-150,0,come)+after*after*pick2(3.4,4);
      E.userData.roll(E.position.z); snow.userData.tick(T); mist.userData.tick(T); puff.userData.tick(T);
      jets.forEach((j,i)=>j.userData.tick(T,.12+.11*(.5+.5*Math.sin(2.4*T+i))));
      G.visible = paperLight.visible = !this.showcase;
      fill.intensity = this.showcase ? .82 : .82+gust*1.47;
      if (this.showcase) {
        const a=Math.sin(T*.19);
        look(cam,world(-29-3*a,8.8+.76*a,30-2*a),world(-2,10,-12+a),T,.32,-.009);
        return fx({ap:.34,focus:depth(E)+3.6,ao:.8,bloom:.093,hal:.08,exposure:.87,sat:1.06});
      }
      G.rotation.set(Math.sin(T * 1.1) * .012 - gust * .1, Math.sin(T * .8) * .035 + gust * .22, Math.sin(T * .7) * .008 + pick2(-.012, 0) + gust * .07);
      // 편집·발표 대표 프레임까지는 표를 고정하고 그 다음에만 선로로 다가간다.
      const push = sm(HOLD+.32,HOLD+2.06,t), lower = sm(HOLD+.31,HOLD+1.38,t);
      G.position.set(home[0],home[1]+Math.sin(T*.9)*.08-32*lower,home[2]);
      const eye = world(pick2(-26,-21),7.8,pick2(32,45)+E.position.z*.8);
      const target = world(-.4,10,E.position.z-pick2(7,1.3));
      look(cam,mixV(S.userData.to(...near),mixV(pos,eye,push),k),mixV(S.userData.to(near[0],near[1],-D),mixV(aim,target,push),k),T,.7,lerp(-.05,0,k));
      const rack=sm(HOLD+.1,HOLD+1.04,t);
      return fx({ap:lerp(.84,.15,k)+push*.24,focus:lerp(depth(G),depth(E),rack),ao:.7,bloom:.1,hal:.07,exposure:.96-.05*push});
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
