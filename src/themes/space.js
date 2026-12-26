// 우주여행: 한 해는 해를 한 바퀴 도는 길. 관측창에서 떠나 궤도와 별자리를 지나, 자정에 새해가 뜨는 지구로 돌아온다
import { base, look, V, mixV, tall } from '../scenes.js';
import { script } from '../glyph.js';
import { COUNT, MIDNIGHT } from '../sky.js';
import { TAU, BEAT, lin, outCubic, outExpo, inOut, spaced, spacedL, fitFont } from '../util.js';
import { THREE, clamp, lerp, sm, rng, F, mk, tex, wrap, spot, pick2, sheet } from './kit.js';
import { cosmos, stars, wire, glow, streaks, facing, forgetSky } from './space-sky.js';
import { flyby, unit, place, globe, toward, panel, label, labelSpot, dusted, lettered, cupola, comet } from './space-parts.js';
import score from './space-score.js';

const CX = pick2(960, 540), INK = '#fff6e4', ICE = '#bfe0ff';
/** 하늘과 별까지 갖춘 장면. sky는 cosmos의 값 */
const open = (ctx, sky, { n = 2600, seed = 3, envK = .4, k = 1 } = {}) => { const B = base(ctx, { fov: pick2(35, 42), clear: '#02030a', envK }), s = cosmos(sky), st = stars(n, seed, { sky: s, k }); B.scene.add(s, st); return { ...B, U: s.userData.U, tick(t) { s.userData.U.time.value = t; st.userData.U.t.value = t; } }; };
/** 카메라 아래 지구를 돌려, 앞쪽 지평선까지 가는 길의 ahead도 자리에 그 도시가 오게 한다. 북쪽은 왼쪽이라 앞은 해 뜨는 동쪽이다 */
const over = (pc, lon, lat, ahead) => { const up = V(...pc).negate().normalize(), f = V(0, 0, -1).addScaledVector(up, up.z).normalize(), a = ahead * Math.PI / 180; return facing(lon, lat, up.multiplyScalar(Math.cos(a)).addScaledVector(f, Math.sin(a)).toArray(), [-1, 0, 0]); };
/** 화면의 (x, y) 픽셀 자리에 거리 d로 놓는다 */
const put = (o, x, y, d) => { const [a, b] = place(x, y, d); o.position.set(a, b, -d); return o; };
const framed = (p, w, h, d, o) => panel(p, w * unit(d), h * unit(d), o);
const fx = o => ({ ap: 0, focus: 50, ...o });

// ---------- 화면 위의 글 ----------
/** 위에서부터 쌓는 글. 빈 글은 자리를 차지하지 않고 맨 아래에 눌러 쓸 칸만 남긴다. rows: { k, s, font, size, fit, gap, lead, at, color } */
function stack(rows, x, y, align) { let Y = y; const on = rows.filter(r => r.s), off = rows.filter(r => !r.s); return [...on, ...off].map((r, i) => { Y += i ? r.size * (r.lead ?? 1.5) : 0; return { ...r, x, y: Y, align }; }); }
function write(g, rows, t) { // 그림자 있는 큰 글씨는 느려서 줄마다 한 번만 그려 두고 옮겨 찍는다
  for (const r of rows) {
    const a = r.s ? sm(r.at, r.at + .9, t) : 0; if (!a) continue;
    if (!r.pic) { const gap = r.gap ?? 0, P = 70, [c, k] = mk(Math.ceil(r.fit + 2 * P), Math.ceil(r.size * 1.5 + 2 * P)), mid = r.align === 'center', z = fitFont(k, r.s, F[r.font], r.size, r.fit, gap / r.size), q = gap * z / r.size, x = mid ? c.width / 2 : P, y = P + Math.ceil(r.size); k.shadowColor = 'rgba(2,5,18,.9)'; k.shadowBlur = 26; k.font = F[r.font](z); k.fillStyle = r.color ?? INK; k.textAlign = r.align; if (!q) k.fillText(r.s, x, y); else (mid ? spaced : spacedL)(k, r.s, x, y, q); r.pic = { c, x, y }; }
    g.globalAlpha = a; g.drawImage(r.pic.c, Math.round(r.x - r.pic.x), r.y + (1 - outCubic(a)) * 26 - r.pic.y);
  }
}
const boxes = rows => rows.map(({ k, s, x, y, size, fit, font, gap, align, color = INK }) => ({ k, s, x: align === 'center' ? x - fit / 2 - 20 : x, y: y - size, w: fit + 40, h: size * 1.32, font, size, fit, gap, align, color: color.slice(1).toUpperCase(), glow: 1 }));
/** 글 뒤에 까는 부드러운 어둠 */
const veil = (g, x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const s = g.createRadialGradient(0, 0, 0, 0, 0, 1); s.addColorStop(0, `rgba(3,6,20,${a})`); s.addColorStop(.55, `rgba(3,6,20,${a * .8})`); s.addColorStop(1, 'rgba(3,6,20,0)'); g.fillStyle = s; g.fillRect(-1, -1, 2, 2); g.restore(); };
/** 하늘을 가로지르는 별똥별. set(시각) */
const meteor = (at, a, b, d, w = 3) => { const p = put(new THREE.Object3D(), ...a, d).position, q = put(new THREE.Object3D(), ...b, d).position, m = wire([...Array(20)].map((_, i) => p.clone().lerp(q, i / 19)), { w, k: 2.2, head: 5, color: '#dcebff', test: true, order: -3 }); m.userData.tick = t => { const u = (t - at) / .8; m.userData.from(clamp(u * 1.35 - .5)); m.userData.set(clamp(u * 1.35), u > 0 && u < 1 ? 2.2 * (1 - u * u) : 0); }; return m; };

// 1. 관측창 앞에 떠다니는 첫 사진
function camera(ctx) {
  const Z = pick2(27, 40), D = pick2(15, 20), e = pick2(1.5, 5), R = 600, pc = globe(R, .065, e, pick2(9, 7)); pc[2] += Z;
  const { scene, cam, U, tick } = open(ctx, { kind: 'earth', pc, R, rot: over(pc, 129, 36.4, 13), neb: .5, off: [.3, .1], sunK: 1, city: 1.25, cloud: .8, aur: .28 }, { envK: .1 }); scene.add(cupola());
  const sun = new THREE.DirectionalLight('#ffd9ae', 0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 160 }); sun.shadow.bias = -.002; const sky = new THREE.HemisphereLight('#1c2748', '#4f8fe6', .5), lamp = new THREE.PointLight('#ffc890', 130, 60, 1.6); lamp.position.set(-9, 8, Z - 6); scene.add(sun, sky, lamp);
  const ph = framed(ctx.pick(0), pick2(880, 850), pick2(660, 800), D, { color: '#ffe3bf', k: .7 }), [hx, hy] = place(pick2(1290, 540), pick2(490, 1190), D), cap = label('date', ctx.data.date, 7, .9, { font: 'sans', color: '#fff3da', size: .65, px: 90, back: 1 }); cap.position.set(0, -ph.userData.h / 2 - .75, .02); ph.add(cap); scene.add(ph); const S = pick2(1, 1.7);
  return {
    scene, cam, prints: [ph.userData.m], hide: [cap], spots: [spot(ph.userData.m, 0), labelSpot(cap)], ppt: proj => [cap.userData.box(proj)], update(t0, T) {
      const t = t0 * S, k = inOut(lin(0, 5, t)), go = sm(5.5, 7.7, t), up = sm(.6, 5.6, t), dir = toward(pick2(-10, -4), e + lerp(-4.2, .75, up)); tick(t); U.sun.value.set(...dir); U.sunK.value = up; sun.position.set(...dir.map(v => v * 80)); sun.intensity = 5.5 * up; sky.intensity = lerp(.35, 1.5, up);
      look(cam, mixV(mixV([-2.4, -1, Z + 5.5], [0, 0, Z], k), [-.5, .4, pick2(6, 8)], go * go), mixV([lerp(-1.2, 0, k), 0, 0], [-1.4, .3, -12], go), T, .9, lerp(-.05, 0, k));
      const c = outCubic(lin(.3, 4.4, t)); ph.position.set(hx + (1 - c) * 5 + go * go * 5, hy - (1 - c) * 4.6 + Math.sin(T * .9) * .07, Z - D + (1 - c) * 3); ph.rotation.set((1 - c) * 1.5 + Math.sin(T * .7) * .025, (1 - c) * -2.3 + Math.sin(T * .55) * .05, (1 - c) * .8 - .025 + Math.sin(T * .5) * .012); ph.userData.set(lerp(.5, 1, sm(1, 3.4, t)), lerp(.3, 1, up)); cap.material.opacity = sm(3, 3.9, t);
      if (this.showcase) ph.visible = false; // 패널 밝기 갱신이 끝난 뒤 사진만 가린다.
      return fx({ fade: sm(0, 1.1, t), bloom: .2, sun: dir.map(v => v * 380), rays: .2 * up, flare: .3 * up });
    },
  };
}

// 2. 지구의 가장자리에서 뜨는 해, 첫 사진과 제목
function title(ctx) {
  const e = pick2(-10.5, -16.5), R = 600, pc = globe(R, .07, e, pick2(-5, -3)), d = ctx.data, { scene, cam, U, tick } = open(ctx, { kind: 'earth', pc, R, rot: over(pc, 127, 36, 11), neb: .75, off: [.62, .3], c1: '#1b3f96', c2: '#6a3a9c', city: 1.2, cloud: .85, aur: .4 }), D = 50;
  const ph = put(framed(ctx.pick(0), pick2(960, 960), pick2(700, 860), D, { color: '#ffe6c4' }), pick2(1360, 540), pick2(430, 560), D), at = ph.position.clone(); scene.add(ph); const m1 = meteor(.9, [260, 120], [900, 330], 300), m2 = meteor(3.1, [pick2(1000, 1000), 40], [pick2(420, 200), 260], 300, 2); scene.add(m1, m2);
  const X = pick2(118, 540), rows = stack([{ k: 'date', s: `ONE TRIP AROUND THE SUN   ${d.year}`, font: 'sans', size: 31, fit: 680, gap: 5, at: .5, color: '#ffd9a0' }, { k: 'big', s: d.big, font: 'serif', size: pick2(250, 250), fit: pick2(690, 900), lead: 1.12, at: .8 }, { k: 'name', s: d.name, font: 'pen', size: pick2(118, 124), fit: pick2(690, 880), lead: 1.25, at: 1.5 }, { k: 'school', s: d.school, font: 'serif', size: 40, fit: pick2(640, 820), gap: 5, lead: 2, at: 2 }], X, pick2(300, 1130), pick2('left', 'center')).concat({ k: 'date', s: d.date, font: 'sans', size: 36, fit: 300, gap: 3, at: 2.4, color: '#ffd9a0', x: pick2(118, 540), y: pick2(960, 1760), align: pick2('left', 'center') });
  return {
    scene, cam, prints: [ph.userData.m], spots: [spot(ph.userData.m, 0)], textAt: 1.6, textKey: t => t > 3.35 ? 'end' : '', update(t, T) {
      const up = outCubic(lin(0, 4.6, t)), dir = toward(pick2(13, 10), e + lerp(-1.6, 1.1, up)); tick(t); U.sun.value.set(...dir); U.sunK.value = up; m1.userData.tick(t); m2.userData.tick(t); const c = outExpo(lin(0, 2.2, t));
      ph.position.set(at.x, at.y - (1 - c) * 5, at.z - (1 - c) * 26); ph.rotation.set(0, pick2(-.05, 0) - (1 - c) * .5 + Math.sin(T * .5) * .015, 0); ph.userData.set(1, 1.1); look(cam, [lerp(-1, 0, up), lerp(-.8, 0, up), lerp(3, 0, up)], [0, 0, -50], T, .7);
      return fx({ bloom: .2, sun: dir.map(v => v * 380), flare: .25 * up, rays: .16 * up });
    },
    shade(g, k) { TALL ? veil(g, 500, 1470, 860, 600, .8 * k) : veil(g, 380, 560, 860, 720, .7 * k); }, text(g, t) { this.shade(g, sm(.2, 1.3, t)); write(g, rows, t); }, ppt: () => boxes(rows),
  };
}

// 3. 고리 행성을 도는 사진들. 세로판은 고리를 세워 위에서 아래로 난다
function strip(ctx) {
  const O = 100, D = pick2(44, 51), dA = pick2(.163, .128), turn = (x, y, z) => TALL ? [y, -x, z] : [x, y, z], ang = i => (i - 3.5) * dA, tilt = pick2(.24, .30), sun = turn(-.86, .34, .42);
  const { scene, cam, tick } = open(ctx, { kind: 'giant', pc: [0, 0, 0], R: 34, ring: [45, 91], ax: turn(.08, Math.cos(tilt), Math.sin(tilt)), c1: '#1d2f7a', c2: '#c98f66', c3: '#f2d2a6', neb: .55, off: [.1, .55], sun, amb: .015 }, { n: 3000, seed: 9 });
  const ps = [...Array(8)].map((_, i) => { const p = panel(ctx.pick(i), pick2(15.2, 17.4), pick2(14.4, 11.6), { color: i % 2 ? '#ffe0b4' : ICE }), a = ang(i), y = pick2(i % 2 ? .9 : -.5, i % 2 ? .8 : -.8); p.position.set(...turn(Math.sin(a) * O, y + 1, Math.cos(a) * O)); p.rotation.set(TALL ? a : 0, TALL ? 0 : a, 0); scene.add(p); return p; });
  const orbit = wire([...Array(140)].map((_, i) => { const a = lerp(-1.3, 1.3, i / 139); return V(...turn(Math.sin(a) * O * .99, 1, Math.cos(a) * O * .99)); }), { w: 2, color: '#ffdca8', k: 1.1 }), beads = [...Array(3)].map((_, i) => { const b = glow(2.4, i ? '#ffd9a0' : '#bfe0ff', { spike: .5 }); scene.add(b); return b; }); scene.add(orbit); const H = pick2(6.2, 3.2);
  return {
    scene, cam, prints: ps.map(p => p.userData.m), spots: ps.map((p, i) => spot(p.userData.m, i)), update(t, T) {
      const u = lin(0, H, t), c = flyby(t), a = ang(c), near = lerp(D * .72, D, sm(0, 1.2, t)); tick(t);
      look(cam, turn(Math.sin(a) * (O + near), lerp(7, pick2(3.5, 2), sm(0, 2.5, t)), Math.cos(a) * (O + near)), turn(Math.sin(a) * O, 1, Math.cos(a) * O), T, .7, TALL ? 0 : lerp(-.07, 0, u));
      ps.forEach((p, i) => { const on = clamp(1.7 - Math.abs(i - c) * .45), hit = Math.exp(-Math.abs(i - c) * 3); p.userData.set(lerp(.55, 1, sm(0, .8, on)), .8 + hit * .9); }); orbit.userData.set(1, 1.1); beads.forEach((b, i) => { const q = a + (((T * .16 + i * .37) % 1) - .5) * .7; b.position.set(...turn(Math.sin(q) * O * .985, 1, Math.cos(q) * O * .985)); b.userData.set(.9); });
      return fx({ bloom: .2 });
    },
  };
}

// 4. 별가루가 모여 사진이 되는 성운
function darkroom(ctx) {
  const { scene, cam, U, tick } = open(ctx, { neb: 1.25, off: [.18, .72], c1: '#17408f', c2: '#8a3a86', c3: '#ffb077' }, { n: 2800, seed: 21 }), D = 60, at = [[pick2(505, 540), pick2(520, 510)], [pick2(1415, 540), pick2(560, 1400)]];
  const it = at.map(([x, y], i) => { const p = put(framed(ctx.pick(i), pick2(830, 940), pick2(800, 800), D, { color: i ? '#ffd9b0' : ICE }), x, y, D), o = p.position, dust = dusted(ctx.pick(i), p.userData.w, p.userData.h, o.toArray(), 40 + i, { at: o.toArray(), tilt: [.9 - i * .4, 0, i ? -.5 : .4], spin: .55 }), core = glow(16, i ? '#ffc890' : '#a8ccff', { k: 0 }); core.position.copy(o); scene.add(p, dust, core); return { p, dust, core, o }; });
  return {
    scene, cam, prints: it.map(o => o.p.userData.m), spots: it.map((o, i) => spot(o.p.userData.m, i)), update(t0, T) {
      const t = t0 * pick2(1, 4 / 3); tick(t); U.off.value.set(.18 + t * .004, .72); it.forEach(({ p, dust, core }, i) => { const s = i * 2.5, done = 2.5 + s, u = lin(.1 + s * .9, done, t), k = sm(done - .35, done + .15, t), v = lin(done - .1, done + 1.2, t); dust.userData.set(t, u, v, sm(s - .5, s + .4, t + .5) * (i ? 1 : .4 + .6 * sm(0, .6, t))); p.userData.set(k * (1 + .5 * Math.exp(-Math.max(0, t - done) * 4)), k * (1 + 1.6 * Math.exp(-Math.max(0, t - done) * 3))); core.userData.set(.55 * sm(s - .3, s + .8, t) * (1 - sm(done - .9, done, t)), 16); });
      const a = it[0].o, b = it[1].o, f = inOut(lin(2.5, 3.9, t)), out = inOut(lin(5, 6.3, t)), q = lerp(a.x, b.x, f), r = lerp(a.y, b.y, f), z = pick2(-17, -9), dolly = lerp(3, 0, sm(0, 2.4, t)); look(cam, mixV([q * .92, r * .92, z + dolly], [0, 0, 0], out), mixV([q, r, -D], [0, 0, -D], out), T, .8, Math.sin(t * .5) * .02 * (1 - out));
      return fx({ bloom: .22 });
    },
  };
}

// 5. 별빛 속으로 뛰어드는 열두 장
function cuts(ctx) {
  const { scene, cam, U, tick } = open(ctx, { neb: .5, off: [.8, .1], c1: '#1a46a8', c2: '#5a3aa8', c3: '#a8c8ff' }, { n: 900, seed: 33 }), D = 50, all = [...Array(12)].map((_, i) => ctx.pick(i)), shots = [], spots = [], lanes = streaks(560, 7, { r0: pick2(31, 23), r1: 95, w: .11, k: 1.5 }); scene.add(lanes); let n = 0;
  const pl = (i, w, h, x = 0, y = 0, lum = 1) => { const p = put(framed(all[i], w, h, D, { color: i % 3 ? ICE : '#ffe0b4' }), CX + x, pick2(540, 960) + y, D); p.position.z = 0; p.userData.set(lum, 1.1); spots.push(spot(p.userData.m, i)); return p; };
  const shot = (a, b, list, move) => { const G = new THREE.Group(); G.add(...list); G.position.z = -D; G.visible = false; scene.add(G); shots.push({ a: a * BEAT, b: b * BEAT, G, list, move }); };
  // 화면과 방향이 다른 사진은 앞뒤 사진을 곁에 세워 화면을 채운다
  const one = (a, b, way) => { const i = n++, side = tall(all[i]) !== TALL, S = pick2(585, 560), list = [pl(i, pick2(side ? 700 : 1700, side ? 1000 : 960), pick2(side ? 960 : 940, side ? 660 : 1660))]; if (side) for (const s of [-1, 1]) list.push(pl((i + s + 12) % 12, pick2(480, 760), pick2(700, 460), pick2(s * (S + 40), 0), pick2(0, s * (S + 20)), .5));
    shot(a, b, list, (G, k, t) => { const q = outExpo(lin(0, .34, t)); G.position.set((1 - q) * way[0] * 40, (1 - q) * way[1] * 24, -D - (1 - q) * 90 + k * 1.1); G.rotation.set(0, (1 - q) * way[0] * -.7, (1 - q) * way[2]); }); };
  const three = (a, b) => { const list = [0, 1, 2].map(j => { const i = n++; return TALL ? pl(i, 980, 580, 0, (j - 1) * 610) : pl(i, 580, 840, (j - 1) * 615, 0); }), base = list.map(p => p.position.clone()); shot(a, b, list, (G, k, t) => list.forEach((p, j) => { const q = outExpo(lin(j * BEAT / 2, j * BEAT / 2 + .4, t)); p.position.copy(base[j]); p.position.z = -(1 - q) * 160 + k; p.visible = q > 0; p.rotation.y = (1 - q) * (1 - j) * .9; })); };
  const wall = (a, b) => { const [nx, ny, cw, ch] = pick2([4, 3, 452, 332], [3, 4, 345, 455]), list = all.map((_, i) => pl(i, cw - 26, ch - 26, (i % nx - (nx - 1) / 2) * cw, ((i / nx | 0) - (ny - 1) / 2) * ch)); shot(a, b, list, (G, k, t) => { list.forEach((p, i) => { const q = sm(i * .042, i * .042 + .16, t); p.userData.set(q * (1 + .8 * (1 - sm(0, .35, t - i * .042))), q * (1 + 2 * (1 - q))); }); G.position.z = -D * lerp(1.12, 1.0, outCubic(k)); G.rotation.z = lerp(-.06, 0, outCubic(k)); }); };
  one(0, 1, [0, 0, .5]); one(1, 2, [1, 0, 0]); three(2, 4); one(4, 5, [-1, 0, 0]); one(5, 6, [0, 1, 0]); wall(6, 8); one(8, 8.5, [1, 0, 0]); one(8.5, 9, [-1, 0, 0]); one(9, 9.5, [0, 1, 0]); one(9.5, 10, [0, -1, 0]); one(10, 12, [0, 0, -.4]);
  const now = t => shots.findIndex(s => t >= s.a - 1e-4 && t < s.b - 1e-4), M = 64, [L, Y] = pick2([96, 1012], [96, 1838]), RX = pick2(1824, 984), date = { k: 'date', s: ctx.data.date, font: 'sans', size: 32, fit: 300, x: RX, y: Y, align: 'right', color: '#ffd9a0' };
  return {
    scene, cam, mosaic: all, spots, textAt: 0, textKey: t => 's' + now(t), ppt: () => [{ ...date, x: RX - 330, y: Y - 34, w: 330, h: 46, color: 'FFD9A0', fit: 300 }], update(t, T) {
      const at = now(t); let hit = 0; shots.forEach((s, i) => { s.G.visible = i === at; if (i === at) { s.move(s.G, (t - s.a) / (s.b - s.a), t - s.a); hit = Math.exp(-(t - s.a) * 11); } }); tick(t); U.off.value.set(.8 + t * .02, .1); let run = 0; for (const s of shots) if (t > s.a) run += (1 - Math.exp(-(t - s.a) * 5)) * 46; lanes.userData.set(t * 70 + run, 5 + hit * 46, .8 + hit * .6); look(cam, [0, 0, 0], [0, 0, -D], T, .8, Math.sin(t * 2) * .004);
      return fx({ flash: hit * .045, ca: .6 + hit * 5, bloom: .2 });
    },
    text(g, t) { // 계기판: 모서리 눈금과 지나온 날
      const i = now(t), day = Math.round(lerp(31, 365, i / (shots.length - 1))), [W, H] = pick2([1920, 1080], [1080, 1920]); g.strokeStyle = 'rgba(200,226,255,.85)'; g.lineWidth = 3; for (const [x, y, a, b] of [[M, M, 1, 1], [W - M, M, -1, 1], [M, H - M + 26, 1, -1], [W - M, H - M + 26, -1, -1]]) { g.beginPath(); g.moveTo(x + a * 54, y); g.lineTo(x, y); g.lineTo(x, y + b * 54); g.stroke(); }
      const plate = (s, right) => { if (!s) return; g.font = F.sans(32); const w = g.measureText(s).width; g.fillStyle = 'rgba(4,8,24,.9)'; g.beginPath(); g.roundRect(right ? RX - w - 20 : L - 20, Y - 36, w + 40, 50, 25); g.fill(); g.fillStyle = '#ffd9a0'; g.textAlign = right ? 'right' : 'left'; g.fillText(s, right ? RX : L, Y); }; plate(`DAY ${String(day).padStart(3, '0')} / 365`); plate(ctx.data.date, true);
    },
  };
}

// 6. 일곱 장의 북두칠성
function table(ctx) {
  const { scene, cam, tick } = open(ctx, { neb: .75, off: [.42, .9], c1: '#1a4a9c', c2: '#4b3a9c', c3: '#8fd8ff' }, { n: 3400, seed: 51, k: 1.1 }), d = ctx.data, S = pick2(425, 480), HH = pick2(276, 310);
  const pos = pick2([[274, 218, 62], [716, 300, 57], [846, 726, 60], [1236, 334, 55], [1682, 226, 62], [1672, 806, 58], [1262, 806, 61]], [[282, 240, 62], [796, 400, 57], [282, 640, 60], [796, 800, 58], [282, 1040, 61], [796, 1200, 57], [282, 1440, 60]]);
  const ps = pos.map(([x, y, D], i) => { const p = put(framed(ctx.pick(i), S, HH, D, { color: i % 2 ? '#ffe2ba' : ICE }), x, y, D), s = glow(9, i % 2 ? '#ffdcae' : '#c4dcff', { k: 0, spike: 1.1 }); s.position.copy(p.position).setZ(-D + .6); if (i < 4) { const u = unit(D), c = label('cap' + i, d.caps[i], S * u * .88, 74 * u, { px: 34 }); c.position.set(0, -p.userData.h / 2 - 48 * u, .1); p.add(c); p.userData.cap = c; } scene.add(p, s); return Object.assign(p, { star: s, home: p.position.clone() }); });
  const date = put(label('date', d.date, 9.5, 2, { font: 'sans', color: '#ffd9a0', size: .62, px: 60 }), pick2(270, 796), pick2(930, 1580), 58), links = (TALL ? [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] : [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]]).map(([a, b]) => { const p = ps[a].home, q = ps[b].home, w = wire([...Array(24)].map((_, i) => p.clone().lerp(q, i / 23)), { w: 2.6, color: '#cfe6ff', k: 1.7, head: 5, order: 1 }); w.position.z = -.5; scene.add(w); return w; }), caps = ps.slice(0, 4).map(p => p.userData.cap); scene.add(date); const mets = [meteor(1.6, [1500, 40], [700, 420], 320, 2.5), meteor(4.4, [200, 500], [900, 900], 320, 2.5)]; scene.add(...mets);
  return {
    scene, cam, prints: ps.map(p => p.userData.m), hide: [...caps, date], spots: [...ps.map((p, i) => spot(p.userData.m, i)), ...caps.map(labelSpot), labelSpot(date)], ppt: proj => [...caps, date].map(c => c.userData.box(proj)), update(t0, T) {
      const t = t0 * pick2(1, 4 / 3), when = i => i * BEAT, i = clamp(lin(when(0), when(6), t) * 6, 0, 6), j = Math.min(5, Math.floor(i)), f = sm(0, 1, i - j), a = ps[j].home, b = ps[j + 1].home, out = inOut(lin(3.4, 5.6, t)); tick(t); mets.forEach(m => m.userData.tick(t));
      ps.forEach((p, i) => { const u = t - when(i), k = outExpo(lin(0, .9, u)); p.userData.set(k * (1 + .5 * Math.exp(-Math.max(0, u) * 5)), k * (1 + 1.4 * Math.exp(-Math.max(0, u) * 3))); p.scale.setScalar(lerp(.25, 1, k)); p.position.y = p.home.y + Math.sin(T * .6 + i * 1.7) * .06; p.rotation.set(0, Math.sin(T * .5 + i) * .025, Math.sin(T * .4 + i * 2) * .008); p.star.userData.set(u < -.3 ? 0 : sm(-.3, 0, u) * Math.exp(-Math.max(0, u) * 2.2) * 2.4, 9); if (p.userData.cap) p.userData.cap.material.opacity = sm(.4, 1, u); }); links.forEach((w, i) => w.userData.set(lin(when(i) + .12, when(i + 1), t), 1.7)); date.material.opacity = sm(5, 5.8, t);
      look(cam, mixV([lerp(a.x, b.x, f) * .72, lerp(a.y, b.y, f) * .72, pick2(-22, -14)], [0, 0, 0], out), mixV([lerp(a.x, b.x, f) * .86, lerp(a.y, b.y, f) * .86, -58], [0, 0, -58], out), T, .8, (1 - out) * .03); return fx({ bloom: .2 });
    },
  };
}

// 7. 혜성의 꼬리를 따라가는 사진과 한마디
function line(ctx) {
  const { scene, cam, U, tick } = open(ctx, { neb: .8, off: [.95, .4], c1: '#123f86', c2: '#2f4aa8', c3: '#ffc490' }, { n: 2800, seed: 71 }), D = pick2(56, 60), GAP = pick2(10.4, 14.6), along = (x, y, z) => TALL ? [y, -x, z] : [x, y, z];
  const tail = comet(150, 17), HX = 7 * GAP + pick2(17, 15); tail.position.set(...along(HX, pick2(-7.5, 5), -9)); tail.rotation.z = TALL ? -Math.PI / 2 : 0; scene.add(tail);
  const ps = [...Array(8)].map((_, i) => { const p = panel(ctx.pick(i), pick2(18.2, 18.6), pick2(11.8, 11.6), { color: i % 2 ? '#ffe0b4' : ICE }), odd = i % 2, home = V(...along(i * GAP, pick2(odd ? -7.7 : 8.2, odd ? 2.5 : -2.5), pick2(odd ? 1 : 0, 0))); p.position.copy(home); if (!odd) { const c = label('line' + i / 2, ctx.data.lineCaps[i / 2], pick2(15.4, 17), 2.3, { px: 34, back: .93 }); c.position.set(0, -p.userData.h / 2 - 1.5, .2); p.add(c); p.userData.cap = c; } scene.add(p); return Object.assign(p, { home }); }), caps = ps.filter(p => p.userData.cap).map(p => p.userData.cap);
  const A = pick2(1.7, .95), B = pick2(5.95, 6.88), bits = streaks(150, 17, { r0: 3, r1: 30, depth: 150, w: .05, k: .9 }), wind = new THREE.Group(); bits.rotation.y = Math.PI / 2; wind.add(bits);
  return {
    scene, cam, prints: ps.map(p => p.userData.m), hide: caps, spots: [...ps.map((p, i) => spot(p.userData.m, i)), ...caps.map(labelSpot)], ppt: proj => caps.map(c => c.userData.box(proj)).filter(b => b.x > -20 && b.x + b.w < pick2(1940, 1100) && b.y > 0 && b.y + b.h < pick2(1080, 1920)), update(t, T) {
      const x = lerp(A, B, .5 - .5 * Math.cos(Math.PI * clamp(t / 5 * .94 + .03))) * GAP; tick(t); U.off.value.set(.95 + x * .0012, .4); tail.userData.set(t + 4, 1);
      ps.forEach((p, i) => { p.position.y = p.home.y + Math.sin(T * 1.1 + i * 1.3) * .12; p.rotation.set(Math.sin(T * .8 + i) * .018, Math.sin(T * .6 + i * .8) * .05, Math.sin(T * .7 + i * 1.9) * .01); p.userData.set(1, 1); }); look(cam, along(x - pick2(3, 0), .4, D), along(x, .1, 0), T, 1, .012 * Math.sin(t)); return fx({ bloom: .2 });
    },
  };
}

// 8. 궤도에서 보내는 편지. 빛으로 창에 쓴다
function letter(ctx) {
  const e = pick2(-6, -13), R = 600, pc = globe(R, .1, e, pick2(-12, -7)), { scene, cam, U, tick } = open(ctx, { kind: 'earth', pc, R, neb: .7, off: [.5, .5], city: 1.1, cloud: .9, sun: toward(pick2(52, 40), pick2(7, 4)), aur: .3 }, { n: 2200, seed: 81 }), D = 40, u = unit(D);
  const [W, H] = pick2([1560, 1240], [1400, 1420]), PW = pick2(1130, 960) * u, PH = PW * H / W, [PX, PY] = place(pick2(665, 540), pick2(530, 1290), D), [cv, g] = mk(W, H), M = 96, { message, name, from, date } = ctx.data, top = pick2(300, 290), room = H - top - (from ? 190 : 90);
  const { z, lines } = wrap(g, message, F.pen, 104, W - 2 * M, room, 1.26), gap = z * 1.26, y0 = top + z * .3 + Math.max(0, room - lines.length * gap) * .35, to = name ? `${name}에게` : '올해의 우리에게', GAP = 380; let tot = 0;
  const rows = [{ s: to, x: M, y: 168, z: 100 }, ...lines.map((s, i) => ({ s, x: M, y: y0 + i * gap, z })), ...(from ? [{ s: `${from} 씀`, y: H - 80, z: 84 }] : [])].filter(o => o.s); rows.forEach(o => { o.z = fitFont(g, o.s, F.pen, o.z, W - 2 * M); g.font = F.pen(o.z); o.x ??= W - M - g.measureText(o.s).width; o.sc = script(g, o.s, o.z); o.len = o.sc.total * o.z; o.a = tot; tot += o.len + GAP; }); tot -= GAP;
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { s: { value: new THREE.Vector2(PW / 2, PH / 2) }, on: { value: 1 } }, vertexShader: `varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 v; uniform vec2 s; uniform float on; void main(){ vec2 q = abs(v)-s+.9; float d = length(max(q,0.))+min(max(q.x,q.y),0.)-.8, w = fwidth(d), l = 1.-smoothstep(0.,w*1.6,abs(d+.05)); float a = 1.-smoothstep(-w,w,d); vec3 c = vec3(.010,.020,.052)+vec3(.05,.09,.17)*smoothstep(s.y*.2,s.y*1.2,v.y+v.x*.25)*.35; gl_FragColor = vec4(c+vec3(.45,.68,1.)*l*.9, max(a*.80, l*.9*a)*on); }` })); pane.position.set(PX, PY, -D - .1); pane.renderOrder = 1;
  const map = tex(cv), ink = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); ink.material.color.setRGB(1.25, 1.18, 1.02); ink.position.set(PX, PY, -D); ink.renderOrder = 3; const tip = glow(1.5, '#ffe2b0', { spike: .8 }); scene.add(pane, ink, tip);
  let last = -1; const draw = p => { const d = p * tot; if (d === last) return; g.clearRect(0, 0, W, H); g.fillStyle = '#fff4dc'; for (const o of rows) if (d > o.a) o.sc.draw(g, o.x, o.y, -1, (d - o.a) / o.z); map.needsUpdate = true; last = d; }; // 덧칠하면 앞뒤로 옮길 때 가장자리가 달라져서 늘 처음부터 긋는다
  const wx = x => (x / W - .5) * PW + PX, wy = y => (.5 - y / H) * PH + PY, tipAt = d => { let i = rows.length - 1; while (i > 0 && d < rows[i].a) i--; const o = rows[i], k = d - o.a, at = (o, d) => { const [x, y] = o.sc.at(d / o.z); return [o.x + x, o.y + y]; }; if (k <= o.len || !rows[i + 1]) return at(o, clamp(k, 0, o.len)); const e = sm(0, GAP, k - o.len); return mixV(at(o, o.len), at(rows[i + 1], 0), e); };
  const ph = put(framed(ctx.pick(0), pick2(560, 920), pick2(720, 560), D, { color: '#ffe3bd' }), pick2(1556, 540), pick2(490, 400), D), cap = label('date', date, 9, 1.3, { font: 'sans', color: '#fff3da', size: .62, px: 60, back: 1 }), py = ph.position.y; cap.position.set(0, -ph.userData.h / 2 - 1.15, .1); ph.add(cap); scene.add(ph); const [T0, T1, T2] = pick2([.5, 7.1, 8.8], [.4, 5.5, 6.9]);
  return {
    scene, cam, prints: [ph.userData.m], hide: [cap], spots: [spot(ph.userData.m, 0)], textAt: 0, update(t, T, plate) {
      const p = lin(T0, T1, t), d = p * tot, [x, y] = tipAt(d), k = inOut(lin(T1 - 1.7, T2, t)), near = pick2(5, 5); tick(t); U.rot.value.copy(over(pc, 121 + t * .9, 33, 12)); draw(plate ? 0 : p); tip.position.set(wx(x), wy(y), -D + .2); tip.userData.set(sm(T0 - .3, T0, t) * (1 - sm(T1, T1 + .5, t)) * .9);
      let cx = 0, cy = 0; for (let i = -6; i <= 6; i++) { const a = tipAt(clamp(d + i / 6 * tot * .09, 0, tot)); cx += wx(a[0]) / 13; cy += wy(a[1]) / 13; } const nx = lerp(PX, cx, pick2(.3, .12)) + pick2(3, 0), ny = lerp(PY, cy, pick2(.25, .6)) * .8; look(cam, mixV([nx * .8, ny * .8, -near], [0, 0, 0], k), mixV([nx, ny, -D], [0, 0, -D], k), T, .8, lerp(.025, 0, k)); ph.position.y = py + Math.sin(T * .7) * .06; ph.rotation.set(0, pick2(-.04, 0) + Math.sin(T * .5) * .02, 0); ph.userData.set(1, 1); cap.material.opacity = 1; return fx({ bloom: .24 });
    },
    ppt(proj) { const at = (x, y) => proj(wx(x), wy(y), -D), [ax, ay] = at(0, 0), s = (at(W, 0)[0] - ax) / W, box = (k, str, x, y, w, h, size, more) => ({ k, s: str, x: ax + x * s, y: ay + y * s, w: w * s, h: h * s, font: 'pen', size: size * s, color: 'FFF4DC', ...more }); return [box('name', to, M - 14, 64, W - 2 * M + 28, 140, rows[0].z), box('message', lines.join('\n'), M - 14, y0 - z * 1.02, W - 2 * M + 28, lines.length * gap + 20, z, { lead: gap * s, valign: 'top' }), ...(from ? [box('from', `${from} 씀`, W * .3, H - 172, W * .7 - M + 14, 130, rows.at(-1).z, { align: 'right' })] : []), cap.userData.box(proj)]; },
  };
}

// 9. 궤도가 닫히는 자정, 새해의 해돋이
function finale(ctx) {
  const e = pick2(-9.5, -17), R = 600, pc = globe(R, .075, e, 0), d0 = ctx.data, { scene, cam, U, tick } = open(ctx, { kind: 'earth', pc, R, rot: over(pc, 128, 36.2, 12), neb: .5, off: [.25, .85], c1: '#1b3f96', c2: '#5a3a9c', city: 1.3, cloud: .75 }, { n: 3200, seed: 91 }), D = 60, u = unit(D), RR = 320 * u, CY = pick2(440, 760), cy = place(CX, CY, D)[1];
  const at = a => V(Math.sin(a) * RR, cy + Math.cos(a) * RR, -D), path = [...Array(181)].map((_, i) => at(i / 180 * TAU)), rail = wire(path, { w: 2, color: '#7fa8e0', k: .5, head: 0 }), ring = wire(path, { w: 5, color: '#ffe0ae', k: 2.2, head: 4, order: 3 }), months = [...Array(12)].map((_, i) => { const m = glow(1.1, '#cfe4ff', { k: 0 }); m.position.copy(at(i / 12 * TAU)); scene.add(m); return m; }), home = glow(4.5, '#8fc4ff', { spike: .7 }), burst = glow(40, '#ffdca8', { k: 0, spike: .6 }); burst.position.set(0, cy, -D - 1); scene.add(rail, ring, home, burst);
  const year = lettered(String(d0.next), { maxW: pick2(1180, 900) * u, maxH: pick2(420, 400) * u, y: cy, z: -D, ring: RR, gap: pick2(.17, .13) }); if (year) scene.add(year); const mets = [[3.75, [300, 60], [900, 300]], [4.375, [1500, 40], [900, 360]], [5, [700, 30], [200, 330]], [6.25, [1700, 60], [1150, 260]], [7.5, [900, 40], [1500, 250]]].map(([a, p, q]) => meteor(a, [p[0] * pick2(1, .56), p[1]], [q[0] * pick2(1, .56), q[1]], 320, 2.6)); scene.add(...mets);
  const ph = put(framed(ctx.pick(0), pick2(860, 940), pick2(740, 860), 50, { color: '#ffe6c2' }), pick2(530, 540), pick2(480, 610), 50), hold = ph.position.clone(); scene.add(ph); const X = pick2(1420, 540), F0 = pick2(820, 940), rows = stack([{ k: 'end', s: d0.end, font: 'pen', size: 176, fit: F0, at: 5.6 }, { k: 'name', s: d0.name, font: 'serif', size: 54, fit: F0 - 80, gap: 6, lead: 2, at: 6.3 }, { k: 'school', s: d0.school, font: 'serif', size: 36, fit: F0 - 100, gap: 4, lead: 1.9, at: 6.6 }, { k: 'date', s: `GOODBYE ${d0.year}   ·   HELLO ${d0.next}`, font: 'sans', size: 36, fit: F0 - 60, gap: 5, lead: 2.3, at: 6.9, color: '#ffd9a0' }], X, pick2(430, 1220), 'center');
  const num = [...Array(3)].map((_, i) => sheet(560, 560, g => { g.fillStyle = INK; g.shadowColor = 'rgba(120,180,255,.75)'; g.shadowBlur = 44; g.textAlign = 'center'; g.font = F.serif(400); g.fillText(String(3 - i), 280, 424); }));
  return {
    scene, cam, prints: [ph.userData.m], spots: [spot(ph.userData.m, 0)], textAt: 6.2, textKey(t) { return this.quiet || (t > 2.1 && t < 4.9) ? 'none' : t > 7.9 ? 'end' : ''; }, update(t, T) {
      const q = !this.quiet, up = sm(MIDNIGHT - .5, 7.4, t), hit = t < MIDNIGHT ? 0 : Math.exp(-(t - MIDNIGHT) * 4.5), dir = toward(pick2(lerp(2, 5.5, up), 3), e + lerp(-3.6, 1.6, t < MIDNIGHT ? up : lerp(up, 1, .25 * sm(MIDNIGHT, MIDNIGHT + .5, t)))); tick(t); U.sun.value.set(...dir); U.sunK.value = sm(MIDNIGHT - .3, 4, t); mets.forEach(m => m.userData.tick(t));
      const k = clamp(t / MIDNIGHT), off = 1 - sm(MIDNIGHT, MIDNIGHT + .5, t), a = k * TAU; rail.userData.set(1, q ? .5 * off * sm(0, .3, t) : 0); ring.userData.set(k, q ? 2.2 * off * (1 + hit * 2) : 0); home.position.copy(at(a)); home.userData.set(q ? off : 0); months.forEach((m, i) => m.userData.set(q ? off * (k * 12 >= i ? 1.3 : .35) * sm(0, .3, t) : 0)); burst.userData.set(q ? hit * 1.5 : hit * .5, 40);
      if (year) { year.userData.set(t, lin(MIDNIGHT - .05, 3.6, t), lin(4.5, 5.9, t), q ? sm(MIDNIGHT - .1, MIDNIGHT + .1, t) * 1.25 : 0); }
      const c = outExpo(lin(4.4, 6.5, t)); ph.visible = t > 4.4; ph.position.set(hold.x, hold.y - (1 - c) * 9, hold.z - (1 - c) * 120); ph.rotation.set(0, pick2(.05, 0) + (1 - c) * 1.1 + Math.sin(T * .5) * .015, 0); ph.userData.set(sm(4.4, 5, t), sm(4.4, 5, t) * 1.1); look(cam, [0, lerp(-.8, 0, sm(0, 4, t)), lerp(4, 0, t / 9)], [0, 0, -D], T, .7);
      return fx({ bloom: .2, flash: hit * .07, sun: dir.map(v => v * 380), flare: .25 * U.sunK.value, rays: .16 * U.sunK.value, fade: 1 - sm(9, 9.9, t) });
    },
    shade(g, k) { TALL ? veil(g, 540, 1300, 900, 520, .72 * k) : veil(g, X, 530, 720, 520, .74 * k); },
    text(g, t) { if (t < 4.9) { if (this.quiet || t > COUNT + .15) return; const i = Math.min(2, Math.floor(t / BEAT)), v = t - i * BEAT, s = 1 + .22 * Math.exp(-v * 9); g.globalAlpha = sm(0, .06, v) * (1 - sm(COUNT - .02, COUNT + .15, t)); g.translate(CX, CY); g.scale(s, s); g.drawImage(num[i], -280, -280); return; } if (this.quiet) return; this.shade(g, sm(4.9, 6.2, t)); write(g, rows, t); }, ppt: () => boxes(rows),
  };
}

export default {
  id: 'space', build: { camera, title, strip, darkroom, cuts, table, line, letter, finale }, forget: forgetSky, score, clean: true, capWord: '별 이름',
  cut: { title: 'flash', strip: 'warp', darkroom: 'warp', cuts: 'warp', table: 'flash', line: 'warp', letter: 'warp', finale: 'warp' },
  hero: TALL ? [['camera', .3, 3.4], ['strip', .5, 4.6], ['line', .3, 4.6], ['finale', 3.2, 8.6]] : [['camera', .6, 5.5], ['strip', .8, 6.8], ['line', .3, 4.6], ['finale', 3.2, 8.6]],
  linger: { line: m => 1.9 * Math.sin(m * .3), strip: m => -(TALL ? .9 : 1.7) * (1 - Math.cos(m * .25)) },
  fx: { grain: .4, dust: 0, warm: .15, hal: .07, weave: .15, vig: .42, sat: 1.05, ca: .6 }, ppt: { back: '#040818', ink: 'FFF6E4', glow: '1E4C9A' },
  labels: { camera: '관측창', title: '해돋이 타이틀', strip: '고리 행성', darkroom: '별가루', cuts: '별빛 도약', table: '북두칠성', line: '혜성 꼬리', letter: '궤도 편지', finale: '새해 해돋이' },
};
