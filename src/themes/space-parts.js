// 우주 컨셉의 소품: 빛 테두리를 두른 사진 창, 이름표, 별가루, 관측창, 혜성 꼬리
import { THREE, clamp, lerp, rng, F, mk, tex, pic, pick2, fitBox, many } from './kit.js';
import { TAU, drawCover, fitFont } from '../util.js';
import { strokesOf } from '../glyph.js';
import { geo, points, DOT, noiseTex } from './space-sky.js';
const HP = TALL ? 1920 : 1080, RAD = Math.PI / 180;

// ---------- 자리 잡기 ----------
/** 거리 d에서 화면 1픽셀이 차지하는 크기 */
export const unit = d => d * pick2(1.121 / 1920, .432 / 1080);
/** 화면의 픽셀 자리 → 거리 d에 놓인 판의 x, y */
export const place = (x, y, d) => [(x - pick2(960, 540)) * unit(d), (pick2(540, 960) - y) * unit(d)];
/** 고도 h(반지름의 배수)에서 본 지구. 지평선이 화면 가운데보다 e도 위에 온다 → 카메라에서 본 지구의 중심 */
export const globe = (R, h, e, roll = 0) => { const a = (e - Math.asin(1 / (1 + h)) / RAD) * RAD, y = Math.sin(a) * R * (1 + h), q = roll * RAD; return [-y * Math.sin(q), y * Math.cos(q), -Math.cos(a) * R * (1 + h)]; };
/** 오른쪽으로 az도, 위로 el도 방향 */
export const toward = (az, el) => [Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(az * RAD) * Math.cos(el * RAD)];
/** 고리 행성 장면의 t초에 카메라가 몇 번째 사진 앞에 있는지. 소리도 이 식에 맞춘다 */
export const flyby = t => { const H = pick2(6.2, 3.2), u = clamp(t / H); return lerp(.15, 6, lerp(u, .5 - .5 * Math.cos(Math.PI * u), .8)) + Math.max(0, t - H) * .08; };

// ---------- 사진 창 ----------
const RIM = `varying vec2 v; uniform vec2 s; uniform vec3 c; uniform float on, k, g; void main(){ vec2 a = abs(v), q = a-s; float d = length(max(q,0.))+min(max(q.x,q.y),0.), w = max(fwidth(d)*.9, g*.012), o = max(d,0.);
  float inside = 1.-smoothstep(-w,w,d), line = exp(-d*d/(w*w)), co = smoothstep(.62,1.,min(a.x/s.x, a.y/s.y)), halo = exp(-o/g*5.)*.13+exp(-o/g*16.)*.2; halo *= smoothstep(g,g*.5,o);
  gl_FragColor = vec4(c*(line*(.75+1.9*co)*k + halo*k*(1.-inside))*on + vec3(.006,.010,.020)*inside, inside*on); }`;
/** 우주에 떠 있는 사진 창. set(사진 밝기, 테두리 밝기)로 켠다 */
export function panel(p, mw, mh, { color = '#a9d2ff', k = 1, pad = .035 } = {}) {
  const [w, h] = fitBox(p, mw, mh), G = new THREE.Group(), m = pic(p, w, h, { shine: true }), b = Math.min(w, h) * pad, g = Math.min(w, h) * .42, U = { s: { value: new THREE.Vector2(w / 2 + b, h / 2 + b) }, c: { value: new THREE.Color(color) }, on: { value: 1 }, k: { value: k }, g: { value: g } };
  const rim = new THREE.Mesh(new THREE.PlaneGeometry(w + 2 * (b + g), h + 2 * (b + g)), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: RIM }));
  rim.position.z = -.06; G.add(rim, m); G.userData = { m, w, h, set(lum, glow = 1) { m.material.color.setScalar(lum); U.k.value = k * glow; U.on.value = clamp(lum * 4 + glow); G.visible = lum > .003 || glow > .003; } }; return G;
}

/** 공중에 뜬 글자 한 줄. 비어 있으면 빈 판만 남아 눌러서 쓸 수 있다. box(proj)는 PPT에 놓을 자리 */
export function label(key, s, w, h, { font = 'pen', color = '#fff6e4', size = .74, align = 'center', px = 38, back = .6 } = {}) {
  const [c, g] = mk(Math.ceil(w * px), Math.ceil(h * px)), W = c.width, H = c.height, z = fitFont(g, s || ' ', F[font], H * size, W * .94); g.font = F[font](z); if (s && back === 1) {
    const w = Math.min(W, g.measureText(s).width + H);
    g.fillStyle = 'rgba(3,6,18,.93)'; g.beginPath(); g.roundRect((W - w) / 2, 0, w, H, H / 2); g.fill();
  } else if (s) { const r = Math.min(W * .5, g.measureText(s).width * .5 + H * .5), q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(3,6,18,${back})`); q.addColorStop(.6, `rgba(3,6,18,${back * .8})`); q.addColorStop(1, 'rgba(3,6,18,0)'); g.save(); g.translate(align === 'left' ? r : W / 2, H / 2); g.scale(r, H * .5); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); } g.fillStyle = color; g.textAlign = align; g.shadowColor = 'rgba(3,6,18,.95)'; g.shadowBlur = H * .1; const x = align === 'left' ? W * .03 : W / 2; for (let i = 0; i < 2; i++) g.fillText(s, x, H / 2 + z * .33);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false })); m.renderOrder = 6;
  m.userData = { w, h, key, box(proj) { const at = (x, y) => { const q = m.localToWorld(new THREE.Vector3(x, y, 0)); return proj(q.x, q.y, q.z); }, [x0, y0] = at(-w / 2, h / 2), [x1, y1] = at(w / 2, -h / 2); return { k: key, s, x: x0, y: y0, w: x1 - x0, h: y1 - y0, font, size: z / H * (y1 - y0), align, color: color.slice(1).toUpperCase(), glow: 1 }; } }; return m;
}
export const labelSpot = m => ({ m, key: m.userData.key, w: m.userData.w, h: m.userData.h });

// ---------- 별가루 ----------
/** 소용돌이치던 별가루가 저마다 제자리로 모인다. items: { p 도착, r, a, y 처음 자리(반지름·각도·높이), c 색, z 크기, d 늦게 출발하는 정도 }. set(시각, 모인 정도, 흩어진 정도, 밝기) */
export function gather(items, { at = [0, 0, 0], tilt = [0, 0, 0], spin = 1, seed = 5 } = {}) {
  const n = items.length, P = new Float32Array(n * 3), O = new Float32Array(n * 3), C = new Float32Array(n * 3), Q = new Float32Array(n * 3), r = rng(seed); items.forEach((o, i) => { P.set(o.p, i * 3); O.set([o.r, o.a, o.y], i * 3); C.set(o.c, i * 3); Q.set([o.d, o.z, r()], i * 3); });
  const U = { t: { value: 0 }, u: { value: 0 }, v: { value: 0 }, a: { value: 1 }, o: { value: new THREE.Vector3(...at) }, M: { value: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt))) } };
  const m = points(geo(n, { position: [P, 3], from: [O, 3], col: [C, 3], q: [Q, 3] }), `attribute vec3 from, col, q; varying vec4 vC; uniform float px, t, u, v, a; uniform vec3 o; uniform mat3 M; void main(){
    float k = clamp(u*1.6-q.x*.6, 0., 1.); k = k*k*(3.-2.*k); float an = from.y+t*${spin.toFixed(2)}*9./(from.x+7.)+k*1.1, h = sin(q.z*91.), g = cos(q.z*57.);
    vec3 s = o+M*vec3(cos(an)*from.x, from.z, sin(an)*from.x), p = mix(s, position, k); p += vec3(h, g, sin(q.z*33.))*k*(1.-k)*7.; p += vec3(h*7., 3.+g*9., 6.*q.z)*v*(.4+q.z);
    vec4 e = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*e; float z = q.y*px*${(HP / 2).toFixed(1)}*projectionMatrix[1][1]/max(-e.z,.5)*(1.-.4*v), Z = clamp(z, 1.7, 42.*px); gl_PointSize = Z; vC = vec4(col*a*min(1.,z*z/(Z*Z))*(1.-smoothstep(.15,1.,v*(.7+.6*q.z)))*(.86+.14*sin(t*5.+q.z*70.)), 1.); }`, DOT, U);
  m.renderOrder = 3; m.userData.set = (t, u, v = 0, a = 1) => { U.t.value = t; U.u.value = u; U.v.value = v; U.a.value = a; m.visible = a > .003 && v < 1; }; return m;
}
/** 사진을 이루는 별가루. 점마다 사진에서 그 자리의 색을 가져온다 */
export function dusted(p, w, h, [x, y, z], seed, opt) {
  const nx = Math.round(Math.sqrt(pick2(15000, 13000) * w / h)), ny = Math.round(nx * h / w), [, g] = mk(nx, ny), r = rng(seed), step = w / nx; drawCover(g, p, 0, 0, nx, ny); const d = g.getImageData(0, 0, nx, ny).data, items = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = (j * nx + i) * 4, R = 2.5 + 30 * Math.sqrt(r()) ** 1.4, arm = (r() * 2 | 0) * Math.PI + Math.log(R) * 2.1 + (r() + r() - 1) * .95; items.push({ p: [x + (i + .5) / nx * w - w / 2, y + h / 2 - (j + .5) / ny * h, z], r: R, a: -arm, y: (r() + r() - 1) * 9 / (R * .5 + 2), c: [0, 1, 2].map(q => ((d[o + q] / 255) ** 2.2 * .78 + .012)), z: step * 2.35, d: clamp((i / nx) * .55 + r() * .45) }); }
  return gather(items, { seed, ...opt });
}
/** 고리를 이루던 빛 알갱이가 모여 쓰는 글자 */
export function lettered(text, { maxW, maxH, y = 0, z = 0, ring, seed = 8, gap = .2 }) {
  const r = rng(seed), all = strokesOf(text), pts = []; for (const c of all) for (const s of c.strokes) for (let i = 1; i < s.c.length; i++) { const [a, b] = [s.c[i - 1], s.c[i]]; pts.push([c.x + a[0], a[1], c.x + b[0], b[1]]); } if (!pts.length) return null;
  const xs = pts.flatMap(p => [p[0], p[2]]), ys = pts.flatMap(p => [p[1], p[3]]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), S = Math.min(maxW / Math.max(.2, x1 - x0), maxH / Math.max(.2, y1 - y0)), items = [], C = [[1.5, 1.02, .5], [1.5, 1.32, .95], [.72, 1.05, 1.6]];
  for (const [a, b, c, d] of pts) { const L = Math.hypot(c - a, d - b) * S, n = Math.max(1, Math.round(L / gap)); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const k = (i + r()) / n, e = j ? .30 : .08, X = (lerp(a, c, k) - (x0 + x1) / 2) * S, h = r(); items.push({ p: [X + (r() + r() - 1) * e * 1.6, y - (lerp(b, d, k) - (y0 + y1) / 2) * S + (r() + r() - 1) * e * 1.6, z + (r() - .5) * .6], r: ring + (r() + r() - 1) * .5, a: r() * TAU, y: (r() - .5) * .5, c: C[h < .5 ? 0 : h < .8 ? 1 : 2].map(v => v * (j ? .55 : 1.5)), z: j ? .28 : .46, d: clamp((X / maxW + .5) * .5 + r() * .5) }); } }
  return gather(items, { at: [0, y, z], tilt: [Math.PI / 2, 0, 0], spin: .5, seed });
}

// ---------- 관측창 ----------
/** 국제우주정거장의 돔 창. 가운데 둥근 창을 여섯 살이 받친다 */
export function cupola() {
  const G = new THREE.Group(), hull = new THREE.MeshStandardMaterial({ color: '#767c88', roughness: .5, metalness: .55 }), dark = new THREE.MeshStandardMaterial({ color: '#2a2e38', roughness: .7, metalness: .3 }), add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  const ring = (R, a, d, m, z) => { const o = add(new THREE.LatheGeometry([[R, -d], [R + a * .16, -d - .16], [R + a * .84, -d - .16], [R + a, -d], [R + a, d], [R + a * .84, d + .16], [R + a * .16, d + .16], [R, d], [R, -d]].map(p => new THREE.Vector2(...p)), 96), m); o.geometry.rotateX(Math.PI / 2); o.position.z = z; return o; };
  ring(7.1, 1.15, .5, hull, 0); ring(6.7, .42, .28, dark, -.1); ring(20.4, 2.6, 1, hull, 10.6); ring(19.7, .7, .5, dark, 10.2);
  const beam = new THREE.Shape(); beam.moveTo(-.78, -.55); beam.lineTo(-.6, .4); beam.lineTo(-.34, .62); beam.lineTo(.34, .62); beam.lineTo(.6, .4); beam.lineTo(.78, -.55); const L = Math.hypot(12.6, 10.2), bg = new THREE.ExtrudeGeometry(beam, { depth: L, bevelEnabled: false }), sg = new THREE.BoxGeometry(.34, .1, L * .86), M = new THREE.Matrix4(), S = new THREE.Matrix4();
  const lay = (o, i) => { const a = (i + .5) / 6 * TAU, p = new THREE.Vector3(Math.cos(a) * 8, Math.sin(a) * 8, .2), q = new THREE.Vector3(Math.cos(a) * 20.6, Math.sin(a) * 20.6, 10.4), z = q.clone().sub(p).normalize(), x = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0), y = new THREE.Vector3().crossVectors(z, x); M.makeBasis(x, y, z); o.quaternion.setFromRotationMatrix(M); o.position.copy(p); return { y, z }; };
  const beams = many(bg, hull, 6, (o, i) => { lay(o, i); }); beams.castShadow = beams.receiveShadow = true; const strip = many(sg, dark, 6, (o, i) => { const { y, z } = lay(o, i); o.position.addScaledVector(y, .64).addScaledVector(z, L / 2); }); G.add(beams, strip);
  const bolt = new THREE.CylinderGeometry(.13, .15, .16, 6); bolt.rotateX(Math.PI / 2); G.add(many(bolt, new THREE.MeshStandardMaterial({ color: '#b9bfca', roughness: .3, metalness: .9 }), 108, (o, i) => { if (i < 36) { const a = i / 36 * TAU; o.position.set(Math.cos(a) * 7.68, Math.sin(a) * 7.68, .7); } else { const j = i - 36, { y, z } = lay(o, j % 6), u = ((j / 6 | 0) >> 1) / 5, s = (j / 6 | 0) & 1 ? .46 : -.46; o.position.addScaledVector(y, .5).addScaledVector(z, 1.2 + u * (L - 2.6)); o.translateX(s); } })); return G;
}

// ---------- 혜성 ----------
/** 푸른 이온 꼬리와 금빛 먼지 꼬리. 머리가 원점에 있고 -x 쪽으로 L만큼 뻗는다 */
export function comet(L, H) {
  const U = { noise: { value: noiseTex() }, t: { value: 0 }, a: { value: 1 } }, g = new THREE.PlaneGeometry(L * 1.1, H * 2); g.translate(-L * .45, 0, 0);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 v; uniform sampler2D noise; uniform float t, a;
    float N(vec2 u, int c){ vec4 q = texture2D(noise, u); return c == 0 ? q.x : c == 1 ? q.y : c == 2 ? q.z : q.w; }
    void main(){ float x = -v.x/${L.toFixed(1)}, s = max(x, 0.), y = v.y/${H.toFixed(1)}; float f = t*.09;
      float wi = .018+s*.20, yi = (y-s*.10)/wi, wd = .02+s*.46, yd = (y+s*s*.42+s*.06)/wd;
      float ray = .30+1.3*pow(N(vec2(s*.55-f, yi*.16+.2),0)*.6+N(vec2(s*1.7-f*2.3, yi*.55),1)*.55, 2.2), fine = .5+1.1*N(vec2(s*3.2-f*3., yi*1.6),2);
      float dust = .45+1.*N(vec2(s*1.1-f*.7, yd*.22+.6),1), grain = .6+.8*N(vec2(s*5.-f*2., yd*1.3),3);
      vec3 c = vec3(.20,.52,1.)*exp(-yi*yi*1.5)*ray*fine*(1.1*exp(-s*1.7)+.10) + vec3(1.,.64,.30)*exp(-yd*yd*1.9)*dust*grain*.74*exp(-s*2.2);
      float r = length(vec2(v.x*(v.x > 0. ? 1.5 : .72), v.y)); c *= smoothstep(-.012,.02,x)*(1.-smoothstep(.72,1.,s))*smoothstep(1.,.7,abs(y)); c += vec3(.42,.78,1.)*(exp(-r*r*.10)*.9+exp(-r*.34)*.5) + vec3(1.)*exp(-r*r*1.6)*4.; gl_FragColor = vec4(c*a, 1.); }` })); m.frustumCulled = false; m.renderOrder = -4; m.userData.set = (t, k = 1) => { U.t.value = t; U.a.value = k; }; return m;
}
