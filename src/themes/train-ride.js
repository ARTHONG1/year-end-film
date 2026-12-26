// 달리는 밤기차: 객차 창의 사진, 성에를 닦은 창, 박자에 맞춰 스치는 창
import { look, mixV, tall } from '../scenes.js';
import { lin, inOut, outCubic, outExpo, BEAT, F, fitFont } from '../util.js';
import { GLSL_NOISE } from '../post.js';
import { coverUV } from '../util.js';
import { THREE, sm, rng, pic, spot, fitBox, pick2, many, tex } from './kit.js';
import { K, CX, CY, unit, at, open, fx, spotLight, sun, framed, coach, lerp, clamp } from './train-view.js';

// 3. 기차 곁을 나란히 달리며 여덟 창을 지난다
export function strip(ctx) {
  const { scene, cam } = open(ctx, '#050d1a', .36), ps = [...Array(8)].map((_, i) => ctx.pick(i)), box = ps.map(p => fitBox(p, pick2(17.5, 16.5), pick2(14, 9.2), pick2(.66, .8))), GAP = 3.4; let x = 0;
  // 가로는 한 줄, 세로는 세 층으로 창을 낸 침대차
  const holes = box.map(([w, h], i) => { if (TALL) return [(i / 3 | 0) * 20, (1 - i % 3) * 11.4, w, h]; const c = x + w / 2; x += w + GAP; return [c, 0, w, h]; }), end = holes[7][0] + holes[7][2] / 2, wheel = coach(scene, holes, pick2(-9, -14), end + pick2(9, 12), pick2(-11, -18), pick2(9.6, 17.4));
  const ms = holes.map(([a, b, w, h], i) => { const m = pic(ps[i], w + .4, h + .4, { shine: true }); m.position.set(a, b, -1.05); m.userData.w = w; m.userData.h = h; scene.add(m); return m; }), room = new THREE.Mesh(K.fuse(holes.map(([a, b, w, h]) => new THREE.PlaneGeometry(w + 1, h + 1).translate(a, b, -1.6))), K.glow('#ffb25e', .35)); scene.add(room);
  const view = K.outside(560, 280, { hz: -.02, moon: pick2([.12, .2], [.1, .3]), spill: 0 }); view.position.z = -240; const snow = K.flurry(1000, [110, 60, 46], 31, { size: .15, wind: [-85, -7, 0], len: .022, k: .5 }); scene.add(view, snow);
  const posts = many(K.fuse([K.box(.7, 5, .7, 0, 0, 0, .1), K.box(1.1, .5, 1.1, 0, 2.6, 0, .2)]), K.wood('#8b7468'), 12, () => {}), py = pick2(-16.6, -23); scene.add(posts); sun(scene, '#8ab8ec', 1.7, [-20, 40, 46]); sun(scene, '#ffb56c', .7, [20, -10, 40]);
  // 멈추는 자리에서 세 장이 온전히 크게 보인다
  const L = holes[5][0] - holes[5][2] / 2, X0 = pick2(holes[0][0] - 4, -5.5), XH = pick2((L + end) / 2, 20), DH = pick2(Math.max(48, (end - L + 5) / 1.121), 46), stop = pick2(6, 3), hum = K.halos(holes.map(([a, b, w]) => [a, b, .6, w * .75, '#ff9a48', .22])); scene.add(hum);
  return {
    scene, cam, prints: ms, spots: ms.map((m, i) => spot(m, i)), update(t, T) {
      const k = .5 - .5 * Math.cos(Math.PI * lin(0, stop, t)), out = sm(stop + .25, pick2(8.4, 4.6), t), X = lerp(X0, XH, k) + out * pick2(5, 20), z = lerp(pick2(27, 48), DH, sm(.35, 1, k)) + out * pick2(12, 0), lean = (1 - sm(.5, 1, k)); wheel.userData.tick(T * 60); view.position.x = snow.position.x = X; snow.position.z = 24; snow.userData.tick(T); view.userData.U.s.value = T * .16 + X * .0012;
      posts.userData.set((o, i) => { o.position.set(X + ((((i * 21 - T * 85) % 252) + 252) % 252) - 126, py, 9); }); look(cam, [X - lean * 9, lerp(pick2(-6, -3), pick2(-1.2, 0), sm(0, .8, k)), z], [X + lean * 4, lerp(pick2(-1.5, 0), pick2(-1.2, 0), sm(0, .8, k)), 0], T, .9, lean * -.02); cam.position.y += Math.sin(T * 10.05) * .035; return fx({ bloom: .2 });
    },
  };
}

// 성에 낀 유리. g가 0에서 1로 가면 손이 지그재그로 닦아 내려간다
function frost(p, w, h, seed) {
  const U = { map: { value: p.tex ??= tex(p.canvas) }, g: { value: 0 }, a: { value: w / h }, s: { value: seed } }, geo = coverUV(new THREE.PlaneGeometry(w, h), p, w / h), m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `varying vec2 v, q; void main(){ v = uv; q = position.xy/vec2(${w.toFixed(3)}, ${h.toFixed(3)})+.5; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 v, q; uniform sampler2D map; uniform float g, a, s; ${GLSL_NOISE}
    vec2 P(float i){ return vec2(mod(i,2.) < .5 ? .06 : .94, 1.02-i*.148); }
    void main(){ vec2 r = vec2(q.x*a, q.y); float d = 9., n = fbm(r*9.+s); for(int j=0;j<7;j++){ float i = float(j), k = clamp(g*7.6-i, 0., 1.); if(k <= 0.) break; vec2 A = P(i), B = mix(A, P(i+1.), k); A.x *= a; B.x *= a; vec2 e = B-A; d = min(d, length(r-A-e*clamp(dot(r-A,e)/max(dot(e,e),1e-5), 0., 1.))); }
      float R = .125, wet = 1.-smoothstep(R-.030, R+.012, d+(n-.5)*.07); wet = max(wet, smoothstep(.86,1.,g)); if(wet > .995) discard;
      vec2 c = r*7.+vec2(fbm(r*3.+s), fbm(r*3.+s+9.))*2.6; float fern = pow(1.-abs(2.*vn(c)-1.), 6.)+.6*pow(1.-abs(2.*vn(c*2.6+4.)-1.), 7.), rim = 1.-smoothstep(.0,.55,min(min(q.x,1.-q.x)*a, min(q.y,1.-q.y))*1.8);
      // 성에 아래로 맺힌 물방울은 작은 볼록렌즈처럼 창밖을 굴절시킨다.
      vec2 cell = r*28., id = floor(cell), local = fract(cell)-.5;
      float size = .04+.26*pow(hash(id+s),3.);
      local += .28*(vec2(hash(id+5.),hash(id+9.))-.5); local.y *= .83;
      float dist = length(local)/size, drop = (1.-smoothstep(.82,1.,dist))*smoothstep(.32,.74,n);
      vec3 soft = texture2D(map, v-local*.035*drop, 6.-3.*drop).rgb; vec3 ice = soft*.42+vec3(.10,.19,.27)*(.55+.6*n)+vec3(.42,.58,.70)*fern*(.20+.65*rim); ice = mix(ice,soft*.7+.028,drop*.74);
      ice += drop*vec3(.65,.79,1.)*exp(-22.*dot(local/size-vec2(-.32,.43),local/size-vec2(-.32,.43)));
      float lip = smoothstep(0.,.5,wet)*(1.-smoothstep(.5,1.,wet)); gl_FragColor = vec4(ice+vec3(.55,.68,.78)*lip*.7, (1.-wet)*.985); }` })); m.renderOrder = 3; m.userData = { set: g => { U.g.value = g; } }; return m;
}

// 4. 성에 낀 창을 닦으면 사진이 나타난다
export function darkroom(ctx) {
  const { scene, cam } = open(ctx, '#0a0d14', .36), D = 48, u = unit(D), slow = pick2(1, 1.5), C = pick2([[505, 480], [1415, 480]], [[540, 500], [540, 1260]]), box = [0, 1].map(i => fitBox(ctx.pick(i), pick2(800, 920) * u, pick2(690, 660) * u)), ctr = C.map(([x, y]) => at(x, y, -D));
  const holes = ctr.map(([x, y], i) => [x, y, ...box[i]]); K.solid(K.fuse([K.wall(0, 0, pick2(84, 44), pick2(52, 66), holes, 1.4, -D - 1.2, .3)]), K.wood('#b8917c'), scene);
  K.solid(K.fuse([...holes.map(([x, y, w, h]) => K.rim(w, h, .55, .7, x, y, -D, .3)), ...holes.map(([x, y, w, h]) => K.box(w + 3, .7, 1.8, x, y - h / 2 - 1.1, -D + .9, .2)), ...(TALL ? [] : [K.tube(.24, .24, 90, 0, 690 / 2 * u + 3.6, -D + 1.6, [0, 0, Math.PI / 2])])]), K.brass(), scene);
  const ms = holes.map(([x, y, w, h], i) => { const m = pic(ctx.pick(i), w + .3, h + .3, { shine: true }); m.position.set(x, y, -D - .7); m.userData.w = w; m.userData.h = h; scene.add(m); return m; }), ice = holes.map(([x, y, w, h], i) => { const f = frost(ctx.pick(i), w + .3, h + .3, i * 13 + 2); f.position.set(x, y, -D - .5); scene.add(f); return f; });
  const drape = K.velvet('#5c1626'); for (const [x, y, w, h] of pick2([[34, -1, 9, 40], [-34, -1, 9, 40], [0, -1, 2.6, 40]].map(q => q), [[11.4, 0, 3, 60], [-11.4, 0, 3, 60]])) { const c = K.curtain(w, h, Math.max(2, Math.round(w / 2)), .55, drape); c.position.set(x, y, -D + 1.7); scene.add(c); }
  const view = K.outside(230, 130, { hz: -.02, moon: [.1, .22] }); view.position.z = -D - 70; scene.add(view);
  // 아래쪽 선반의 등과 찻잔
  const [sy] = [at(0, pick2(1010, 1800), -D + 4)[1]], shelf = K.solid(K.fuse([K.box(pick2(80, 40), .9, 9, 0, sy - .5, -D + 4, .3)]), K.wood(), scene), cup = K.tea(), lamp = K.lamp(5), s = pick2(.62, .5); shelf.receiveShadow = true; cup.scale.setScalar(s); lamp.scale.setScalar(s); cup.position.set(...at(pick2(1010, 760), 0, -D + 5).map((v, i) => i === 1 ? sy : v)); lamp.position.set(...at(pick2(905, 300), 0, -D + 5).map((v, i) => i === 1 ? sy : v)); scene.add(cup, lamp);
  const warm = K.halos([[lamp.position.x, sy + 5.4, -D + 6, 8, '#ff9a48', .5]]), mist = K.steam(8, 6, { spread: [.8, .1, .8], vel: [0, 2.2, 0], life: 2.6, size: [.7, 2.8], color: '#ffe9cf', k: .2 }); mist.position.set(cup.position.x, sy + 4.4, -D + 5); scene.add(warm, mist); spotLight(scene, { from: [-6, 26, -8], to: [0, -2, -D], color: '#ffc088', k: 3, angle: .7, near: 10, far: 90 }); const pass = sun(scene, '#ffd9a8', 0, [0, 10, 10]), bulb = new THREE.PointLight('#ff9c48', 90, 0, 1.7); bulb.position.set(lamp.position.x, sy + 5, -D + 9); scene.add(bulb);
  const near = i => [ctr[i][0] * .9, ctr[i][1] * pick2(.7, .9), pick2(-15, -14)];
  return {
    scene, cam, prints: ms, spots: ms.map((m, i) => spot(m, i)), update(t0, T) {
      const t = t0 * slow, a = inOut(lin(2.45, 3.5, t)), out = inOut(lin(5.4, 6.9, t)); ice[0].userData.set(inOut(lin(.45, 2.5, t)) * .3 + lin(.45, 2.5, t) * .7); ice[1].userData.set(lin(3.3, 5.3, t));
      const u = ((t / 2.5) % 1 + 1) % 1, glint = Math.exp(-(((u - .5) * 6) ** 2)); pass.intensity = glint * 1.6; pass.position.set(lerp(40, -40, u), 12, -D + 26); ms.forEach((m, i) => { const q = u * 2.4 - .7, x = i ? .6 : .2; m.material.color.setScalar(1 + .12 * Math.exp(-(((q - x) * 4) ** 2)) * (1 - out)); }); view.userData.U.s.value = T * .5; mist.userData.tick(T);
      const c = mixV(near(0), near(1), a); look(cam, mixV(c, [0, 0, 0], out), mixV([c[0] * 1.05, c[1] * 1.05, -D], [0, 0, -D], out), T, .8, lerp(Math.sin(t) * .012, 0, out)); cam.position.y += Math.sin(T * 10.05) * .02; return fx({ bloom: .2 });
    },
  };
}

// 5. 박자마다 스쳐 가는 창들
export function cuts(ctx) {
  const { scene, cam } = open(ctx, '#050c18', .4), D = 50, u = unit(D), all = [...Array(12)].map((_, i) => ctx.pick(i)), shots = [], spots = []; let n = 0;
  const view = K.outside(300, 160, { hz: -.04, moon: [.2, .28], spill: .4 }); view.position.z = -150; scene.add(view); sun(scene, '#ffd2a0', 2.2, [-20, 30, 30]); sun(scene, '#6aa4e8', 1.4, [30, 10, -30]);
  // 창밖을 가로지르는 등불의 궤적
  const r = rng(12), seeds = [...Array(150)].map(() => [r(), (r() - .5) * pick2(60, 90), -lerp(56, 130, r()), lerp(8, 34, r()), r()]), lines = many(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), seeds.length, () => {}); scene.add(lines);
  const trail = (run, k) => lines.userData.set((o, i, c) => { const [a, y, z, len, q] = seeds[i], span = 260; o.position.set((((a * span - run * (1 + q * .5)) % span) + span) % span - span / 2, y, z); o.scale.set(len * k, lerp(.05, .2, q), 1); c.set(q > .72 ? '#8fc0ff' : '#ffac58').multiplyScalar(lerp(.35, 1.5, q)); return true; });
  const pl = (i, w, h, x = 0, y = 0, lum = 1) => { const f = framed(all[i], w * u, h * u, { b: .42, depth: .5 }); f.position.set(x * u, -y * u, 0); f.userData.lum(lum); spots.push(spot(f.userData.m, i)); return f; };
  const shot = (a, b, list, move) => { const G = new THREE.Group(); G.add(...list); G.position.z = -D; G.visible = false; scene.add(G); shots.push({ a: a * BEAT, b: b * BEAT, G, move }); };
  const fit = (i, mw, mh) => fitBox(all[i], mw, mh);
  // 화면과 방향이 다른 사진은 앞뒤 창을 이어 붙여 화면을 채운다
  const one = (a, b, way) => { const i = n++, side = tall(all[i]) !== TALL, list = []; if (!side) list.push(pl(i, ...fit(i, pick2(1560, 940), pick2(940, 1560)))); else { const [w, h] = fit(i, pick2(900, 940), pick2(920, 660)); list.push(pl(i, w, h)); for (const s of [-1, 1]) { const j = (i + s + 12) % 12, [a, b] = fit(j, pick2(560, 860), pick2(640, 480)); list.push(pl(j, a, b, pick2(s * (w / 2 + a / 2 + 46), 0), pick2(0, s * (h / 2 + b / 2 + 46)), .5)); } }
    shot(a, b, list, (G, k, t) => { const q = outExpo(lin(0, .32, t)); G.position.set((1 - q) * way[0] * 62 - way[0] * k * .8, (1 - q) * way[1] * 40, -D - (1 - q) * way[2] * 70 + k * 1.4); G.rotation.set(0, (1 - q) * way[0] * .35, 0); }); };
  const three = (a, b) => { const list = [0, 1, 2].map(j => { const i = n++; return TALL ? pl(i, 960, 566, 0, (j - 1) * 606) : pl(i, 566, 820, (j - 1) * 606); }), home = list.map(f => f.position.clone()); shot(a, b, list, (G, k, t) => { list.forEach((f, j) => { const v = t - j * BEAT / 2, q = outExpo(lin(0, .3, v)); f.position.copy(home[j]); f.position[TALL ? 'x' : 'y'] += (1 - q) * (j % 2 ? -1 : 1) * 46; f.visible = v > -1e-4; f.userData.lum(1 + .7 * Math.exp(-Math.max(0, v) * 9)); }); G.position.z = -D + k * 1.2; }); };
  const wall = (a, b) => { const [nx, ny, cw, ch] = pick2([4, 3, 452, 332], [3, 4, 345, 455]), list = all.map((_, i) => pl(i, cw - 34, ch - 34, (i % nx - (nx - 1) / 2) * cw, ((i / nx | 0) - (ny - 1) / 2) * ch)); shot(a, b, list, (G, k, t) => { list.forEach((f, i) => { const s = (i % nx + (i / nx | 0) * 1.4) * .085, q = sm(s, s + .1, t); f.userData.lum(q * (1 + .9 * Math.exp(-Math.max(0, t - s) * 7)) + .05); }); G.position.set(lerp(2.4, 0, outCubic(k)), 0, -D * lerp(1.1, 1, outCubic(k))); G.rotation.y = lerp(-.16, 0, outCubic(k)); }); };
  one(0, 1, [0, 0, 1]); one(1, 2, [1, 0, 0]); three(2, 4); one(4, 5, [1, 0, 0]); one(5, 6, [-1, 0, 0]); wall(6, 8); one(8, 8.5, [1, 0, 0]); one(8.5, 9, [1, 0, 0]); one(9, 9.5, [-1, 0, 0]); one(9.5, 10, [0, 1, 0]); one(10, 12, [0, 0, 1]);
  const now = t => shots.findIndex(s => t >= s.a - 1e-4 && t < s.b - 1e-4), PX = pick2(1690, 860), PY = pick2(990, 1830), PW = 300, date = { k: 'date', s: ctx.data.date, font: 'sans', size: 36, fit: PW - 50, align: 'center', color: 'FFD9A0' };
  return {
    scene, cam, mosaic: all, spots, textAt: 0, textKey: () => 'date', ppt: () => [{ ...date, x: PX - PW / 2, y: PY - 34, w: PW, h: 68 }], update(t, T) {
      const i = now(t); let hit = 0, run = t * 90; shots.forEach((s, j) => { s.G.visible = j === i; if (t > s.a) run += (1 - Math.exp(-(t - s.a) * 6)) * 60; if (j === i) { s.move(s.G, (t - s.a) / (s.b - s.a), t - s.a); hit = Math.exp(-(t - s.a) * 10); } }); trail(run, 1 + hit * 2.4); view.userData.U.s.value = run * .012; look(cam, [0, 0, 0], [0, 0, -D], T, .7, Math.sin(t * 2) * .003); cam.position.x += Math.sin(t * 60) * hit * .1; return fx({ flash: hit * .04, ca: .6 + hit * 4, bloom: .2 });
    },
    text(g) { g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 18; g.fillStyle = '#0d2c3a'; g.beginPath(); g.roundRect(PX - PW / 2, PY - 34, PW, 68, 12); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#d9a355'; g.lineWidth = 3; g.beginPath(); g.roundRect(PX - PW / 2 + 6, PY - 28, PW - 12, 56, 8); g.stroke(); g.fillStyle = '#ffd9a0'; g.textAlign = 'center'; const z = fitFont(g, date.s, F.sans, 36, PW - 50); g.fillText(date.s, PX, PY + z * .36); g.restore(); },
    shade(g, k) { g.fillStyle = '#0d2c3a'; g.beginPath(); g.roundRect((PX - PW / 2) * k, (PY - 34) * k, PW * k, 68 * k, 12 * k); g.fill(); g.strokeStyle = '#d9a355'; g.lineWidth = 3 * k; g.beginPath(); g.roundRect((PX - PW / 2 + 6) * k, (PY - 28) * k, (PW - 12) * k, 56 * k, 8 * k); g.stroke(); },
  };
}
