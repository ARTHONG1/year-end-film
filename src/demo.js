import { CLASS } from './classroom.js';
import { album } from './album.js';
// 이전 작업에 들어 있는 예시 사진 12장. 사진 파일 없이 앱을 열 때 그 자리에서 그린다.
import { F, mk } from './util.js';
let seed = 1;
const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + (b - a) * R();
const TAU = Math.PI * 2;
const lin = (g, x0, y0, x1, y1, st) => { const l = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([p, c]) => l.addColorStop(p, c)); return l; };
const rad = (g, x, y, r, st) => { const l = g.createRadialGradient(x, y, 0, x, y, r); st.forEach(([p, c]) => l.addColorStop(p, c)); return l; };
const glow = (g, x, y, r, c, a = 1, op = 'screen') => { g.save(); g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = rad(g, x, y, r, [[0, c], [.25, c.replace(/[\d.]+\)$/, '.45)')], [.55, c.replace(/[\d.]+\)$/, '.12)')], [1, c.replace(/[\d.]+\)$/, '0)')]]); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); };

// 가장자리가 부드러운 원. 작은 도형마다 흐림 필터를 거는 것보다 훨씬 빠르다
const soft = (g, x, y, r, b, c) => { const z = r + b, h = c + '00'; g.fillStyle = rad(g, x, y, z, [[0, c], [Math.max(0, (r - b) / z), c], [r / z, c + '80'], [1, h]]); g.beginPath(); g.arc(x, y, z, 0, TAU); g.fill(); };
// 구름 한 겹. 4분의 1 크기에서 프랙탈 잡음으로 두께를 구하고, 해가 있는 쪽 두께와 비교해 밝은 면과 그늘을 나눈다
const hx = c => [1, 3, 5].map(i => parseInt(c.length < 5 ? c[(i + 1) / 2].repeat(2) : c.slice(i, i + 2), 16));
function noise() {
  const G = new Float32Array(65536); for (let i = 0; i < 65536; i++) G[i] = R();
  const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), p = (j & 255) << 8, q = (j + 1 & 255) << 8, u = i & 255, v = i + 1 & 255; return (G[p + u] * (1 - a) + G[p + v] * a) * (1 - b) + (G[q + u] * (1 - a) + G[q + v] * a) * b; };
  return (x, y, o = 5) => { let s = 0, a = .5; for (; o--; a *= .5) { s += a * n(x, y); x = x * 2.03 + 11.3; y = y * 2.03 + 4.7; } return s; };
}
function clouds(g, w, h, y0, y1, col, n, a = .5, blur = 14, sun = [.6, .4]) {
  const W = w >> 2, H = h >> 2, [c, x] = mk(W, H), d = x.createImageData(W, H), f = noise(), k = 4.2 / Math.max(W, H), thr = .6 - Math.min(n, 20) * .009, soft = .1 + blur * .005, C = hx(col), S = C.map((v, i) => v * [.6, .6, .74][i]), T = new Float32Array(W * H);
  const smooth = (p, q, v) => { v = Math.min(1, Math.max(0, (v - p) / (q - p))); return v * v * (3 - 2 * v); };
  const top = Math.max(0, Math.floor((y0 - .1) * H)), bot = Math.min(H, Math.ceil((y1 + .1) * H));
  for (let y = top; y < bot; y++) { const v = y / H, band = smooth(y0 - .1, y0 + .06, v) * (1 - smooth(y1 - .08, y1 + .1, v)); for (let X = 0; X < W; X++) { const u = X * k, z = y * k * 2.5, q = f(u * .8 + 30, z * .8, 2); T[y * W + X] = smooth(thr, thr + soft * 2, f(u + q * 1.5, z + q * .8)) * band; } }
  for (let y = top; y < bot; y++) for (let X = 0; X < W; X++) {
    const t = T[y * W + X]; if (t < .004) continue; const dx = sun[0] * W - X, dy = sun[1] * H - y, L = Math.hypot(dx, dy) || 1;
    let o = 0; for (const e of [5, 12, 22]) { const px = Math.min(W - 1, Math.max(0, Math.round(X + dx / L * e))), py = Math.min(H - 1, Math.max(0, Math.round(y + dy / L * e))); o += T[py * W + px]; }
    const lit = Math.exp(-o * .55) * 1.05 + .28 * (1 - t), i = (y * W + X) * 4; for (let j = 0; j < 3; j++) d.data[i + j] = Math.min(255, S[j] + (C[j] * 1.06 - S[j]) * lit); d.data[i + 3] = t * 255;
  }
  x.putImageData(d, 0, 0); g.save(); g.globalAlpha = Math.min(1, a + .08); g.imageSmoothingQuality = 'high'; g.filter = `blur(${1.5 + blur * .12}px)`; g.drawImage(c, 0, 0, w, h); g.restore();
}
const shade = (c, k) => `rgb(${hx(c).map(v => Math.max(0, Math.min(255, v * k | 0)))})`;
// 코트를 입은 뒷모습. 단위: 키 = 1
function person(g, X, Y, H, o = {}) {
  const { la = 12, ra = 12, hair = 'short', hat = null, gown = '#26304a', scarf = null, lean = 0, walk = .0, skin = '#8d5a41', skirt = false, hold = null, blur = 0, rim = 'rgba(255,196,120,1)', rimA = 1, W, Ht, sway = 0, ground = true, cast = 0 } = o;
  const ox = Math.max(0, Math.floor(X - H * .74)), oy = Math.max(0, Math.floor(Y - H * 1.38)), bw = Math.max(1, Math.min(W, Math.ceil(X + H * .74)) - ox), bh = Math.max(1, Math.min(Ht, Math.ceil(Y + H * .12)) - oy); // 인물 둘레만큼만 쓴다
  const [c, x] = mk(bw, bh), pose = x => { x.translate(X - ox, Y - oy); x.rotate(lean); x.scale(H, -H); x.lineCap = 'round'; x.lineJoin = 'round'; }; pose(x);
  // 다리
  const leg = (sx, off, lift) => { x.strokeStyle = skirt ? skin : '#10111a'; x.lineWidth = skirt ? .036 : .058; x.beginPath(); x.moveTo(sx, .34); x.quadraticCurveTo(sx + off * .3, .17, sx + off, .03 + lift); x.stroke(); x.fillStyle = '#0a0a0e'; x.beginPath(); x.ellipse(sx + off, .018 + lift, .032, .02, 0, 0, TAU); x.fill(); };
  leg(-.045, -.01 - walk, walk * .35); leg(.045, .01 + walk * .4, 0);
  // 소매
  const arm = (s, deg) => {
    const a = deg * Math.PI / 180, dx = Math.sin(a) * s, dy = -Math.cos(a), sx = s * .098, sy = .775, L = .3, nx = -dy, ny = dx;
    const ex = sx + dx * L, ey = sy + dy * L, w0 = .036, w1 = .066, hang = deg > 60 ? .055 : .015;
    x.strokeStyle = skin; x.lineWidth = .026; x.beginPath(); x.moveTo(ex - dx * .06, ey - dy * .06); x.lineTo(ex + dx * .055, ey + dy * .055); x.stroke();
    x.fillStyle = skin; x.beginPath(); x.ellipse(ex + dx * .075, ey + dy * .075, .02, .027, -a * s, 0, TAU); x.fill();
    x.fillStyle = gown; x.beginPath(); x.moveTo(sx - nx * w0, sy - ny * w0); x.lineTo(sx + nx * w0, sy + ny * w0);
    x.quadraticCurveTo(sx + dx * L * .5 + nx * .045, sy + dy * L * .5 + ny * .045, ex + nx * w1, ey + ny * w1 - (ny < 0 ? hang : 0));
    x.lineTo(ex - nx * w1, ey - ny * w1 - (ny > 0 ? hang : 0)); x.quadraticCurveTo(sx + dx * L * .5 - nx * .045, sy + dy * L * .5 - ny * .045, sx - nx * w0, sy - ny * w0); x.fill();
    return [ex + dx * .08, ey + dy * .08];
  };
  const hl = arm(-1, la), hr = arm(1, ra);
  // 가운
  x.fillStyle = lin(x, -.17, 0, .17, 0, [[0, shade(gown, .45)], [.3, gown], [.55, shade(gown, 1.35)], [.75, gown], [1, shade(gown, .4)]]);
  x.beginPath(); x.moveTo(-.04, .835); x.quadraticCurveTo(-.1, .822, -.125, .775); x.quadraticCurveTo(-.118, .55, -.168 + sway, .235);
  x.quadraticCurveTo(-.09 + sway, .205, -.03 + sway, .222); x.quadraticCurveTo(.05 + sway, .2, .168 + sway, .238); x.quadraticCurveTo(.118, .55, .125, .775); x.quadraticCurveTo(.1, .822, .04, .835); x.closePath(); x.fill();
  x.save(); x.clip(); // 어깨에서 떨어지는 천의 주름: 넓고 흐린 그늘 위에 가는 빛
  const [fc, f] = mk(bw, bh); pose(f);
  for (let i = -5; i <= 5; i++) { const b = i * .027 + rr(-.006, .006) + sway, top = rr(.6, .76), wd = rr(.010, .021); f.strokeStyle = 'rgba(2,3,10,.62)'; f.lineWidth = wd; f.beginPath(); f.moveTo(i * .016, top); f.quadraticCurveTo(i * .021, .45, b, .2); f.stroke(); f.strokeStyle = 'rgba(132,146,205,.30)'; f.lineWidth = wd * .55; f.beginPath(); f.moveTo(i * .016 + .009, top - .03); f.quadraticCurveTo(i * .021 + .012, .45, b + .014, .2); f.stroke(); }
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.filter = `blur(${Math.max(.8, H * .0042)}px)`; x.drawImage(fc, 0, 0); x.restore();
  x.fillStyle = lin(x, 0, .84, 0, .2, [[0, 'rgba(150,160,210,.20)'], [.35, 'rgba(90,100,150,0)'], [1, 'rgba(0,0,0,.38)']]); x.fillRect(-.3, .15, .6, .75); x.restore();
  // 목·머리
  x.fillStyle = skin; x.fillRect(-.024, .82, .048, .05);
  const hc = lin(x, -.06, 0, .06, 0, [[0, '#120b09'], [.6, '#2c1a13'], [1, '#160d0a']]);
  x.fillStyle = skin; x.beginPath(); x.ellipse(-.053, .9, .009, .015, 0, 0, TAU); x.ellipse(.053, .9, .009, .015, 0, 0, TAU); x.fill();
  x.fillStyle = hc; x.beginPath(); x.ellipse(0, .912, .053, .064, 0, 0, TAU); x.fill();
  if (hair === 'long') { x.beginPath(); x.moveTo(-.055, .92); x.bezierCurveTo(-.078, .82, -.07, .74, -.05, .7); x.quadraticCurveTo(0, .675, .05, .7); x.bezierCurveTo(.07, .74, .078, .82, .055, .92); x.fill(); }
  if (hair === 'pony') { x.beginPath(); x.moveTo(-.02, .92); x.bezierCurveTo(-.05, .83, -.025, .76, .012, .715); x.bezierCurveTo(.035, .78, .04, .85, .02, .92); x.fill(); }
  if (hair === 'bun') { x.beginPath(); x.arc(0, .872, .03, 0, TAU); x.fill(); }
  if (hair === 'bob') { x.beginPath(); x.moveTo(-.056, .93); x.bezierCurveTo(-.076, .87, -.07, .835, -.058, .825); x.quadraticCurveTo(0, .815, .058, .825); x.bezierCurveTo(.07, .835, .076, .87, .056, .93); x.fill(); }
  { const low = { long: .7, bob: .83, pony: .74 }[hair] ?? .862, wd = hair === 'long' ? .056 : hair === 'bob' ? .058 : hair === 'pony' ? .02 : .044; x.lineWidth = .0022; for (let i = 0; i < 34; i++) { const u = rr(-1, 1), sh = Math.exp(-((u - .35) ** 2) * 7); x.strokeStyle = R() < .5 ? `rgba(196,138,96,${.10 + .3 * sh})` : 'rgba(6,3,2,.35)'; x.beginPath(); x.moveTo(u * .036, .955); x.bezierCurveTo(u * .058, .91, u * wd * 1.15, (low + .9) / 2, u * wd, low + rr(.004, .02)); x.stroke(); } } // 머릿결
  if (scarf) { x.fillStyle = lin(x, -.08, 0, .08, 0, [[0, shade(scarf, .6)], [.45, shade(scarf, 1.15)], [1, shade(scarf, .6)]]); x.beginPath(); x.ellipse(0, .838, .07, .026, 0, 0, TAU); x.fill(); x.save(); x.translate(.035, .83); x.rotate(.07); x.fillRect(-.02, -.19, .04, .19); x.strokeStyle = shade(scarf, .5); x.lineWidth = .004; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(-.018 + i * .007, -.19); x.lineTo(-.018 + i * .007, -.208); x.stroke(); } x.restore(); }
  if (hat) { x.fillStyle = lin(x, -.06, 0, .06, 0, [[0, shade(hat, .55)], [.45, shade(hat, 1.2)], [1, shade(hat, .55)]]); x.beginPath(); x.moveTo(-.059, .925); x.bezierCurveTo(-.062, 1.005, .062, 1.005, .059, .925); x.fill(); x.fillStyle = shade(hat, .8); x.fillRect(-.062, .915, .124, .024); x.fillStyle = '#efe6d6'; x.beginPath(); x.arc(0, .995, .02, 0, TAU); x.fill(); }
  if (hold) hold(x, hl, hr);
  // 역광 림라이트
  const [r, q] = mk(bw, bh); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'destination-out'; q.filter = `blur(${Math.max(1.5, H * .0075)}px)`; q.drawImage(c, 0, H * .006); q.drawImage(c, 0, H * .006); q.filter = 'none';
  q.globalCompositeOperation = 'source-in'; q.fillStyle = rim; q.fillRect(0, 0, bw, bh);
  if (ground) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(22,12,18,.62)'; g.filter = `blur(${H * .012}px)`; g.beginPath(); g.ellipse(X, Y - H * .008, H * .13, H * .014, 0, 0, TAU); g.fill(); // 발밑 그늘과 해 반대쪽으로 눕는 긴 그림자
    g.globalAlpha = .55; g.filter = `blur(${H * .02}px)`; g.fillStyle = lin(g, 0, Y, 0, Y + H * .34, [[0, 'rgba(18,10,18,.75)'], [1, 'rgba(18,10,18,0)']]); g.beginPath(); g.moveTo(X - H * .07, Y - H * .01); g.lineTo(X + H * .07, Y - H * .01); g.lineTo(X + H * (.17 + cast), Y + H * .34); g.lineTo(X + H * (cast - .17), Y + H * .34); g.fill(); g.restore(); }
  g.save(); if (blur) g.filter = `blur(${blur}px)`; g.drawImage(c, ox, oy); g.globalCompositeOperation = 'screen'; g.globalAlpha = rimA; g.drawImage(r, ox, oy); g.globalAlpha = rimA * .6; g.filter = `blur(${H * .012 + blur}px)`; g.drawImage(r, ox, oy); g.restore();
}
function flower(g, x, y, r, col, kind) {
  g.save(); g.translate(x, y); g.rotate(R() * TAU);
  const n = kind === 'rose' ? 26 : 13;
  for (let i = 0; i < n; i++) {
    const k = i / n, a = i * 2.39996, d = r * (kind === 'rose' ? (1 - k) * .62 : .52), pr = r * (kind === 'rose' ? .52 - k * .3 : .36);
    g.save(); g.rotate(a); g.translate(d, 0);
    const L = col[2] + (kind === 'rose' ? k * -14 : rr(-5, 5));
    g.fillStyle = rad(g, -pr * .4, 0, pr * 1.5, [[0, `hsl(${col[0]},${col[1]}%,${L - 18}%)`], [.55, `hsl(${col[0]},${col[1]}%,${L}%)`], [1, `hsl(${col[0]},${col[1]}%,${Math.min(97, L + 11)}%)`]]);
    const body = g.fillStyle, e = r * .1, z = pr + e; g.save(); g.scale(1, .84); g.fillStyle = rad(g, 0, 0, z, [[0, 'rgba(60,10,20,.45)'], [Math.max(0, (pr - e) / z), 'rgba(60,10,20,.42)'], [pr / z, 'rgba(60,10,20,.2)'], [1, 'rgba(60,10,20,0)']]); g.beginPath(); g.arc(0, 0, z, 0, TAU); g.fill(); g.restore(); g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, pr, pr * .82, 0, 0, TAU); g.fill(); g.restore();
  }
  if (kind !== 'rose') { g.fillStyle = '#d8a02c'; for (let i = 0; i < 40; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r * .24; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r * .035, 0, TAU); g.fill(); } }
  g.restore();
}
function bouquet(g, x, y, s, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = lin(g, -s, 0, s, 0, [[0, '#d9c3a3'], [.5, '#fff3dc'], [1, '#bfa27c']]);
  g.beginPath(); g.moveTo(-s * .95, -s * .3); g.lineTo(-s * .1, s * 1.5); g.lineTo(s * .1, s * 1.5); g.lineTo(s * .95, -s * .3); g.quadraticCurveTo(0, s * .3, -s * .95, -s * .3); g.fill();
  for (let i = 0; i < 22; i++) { const a = R() * TAU; g.fillStyle = `hsl(${rr(85, 130)},${rr(20, 40)}%,${rr(22, 42)}%)`; g.save(); g.rotate(a); g.beginPath(); g.ellipse(s * .85, 0, s * .32, s * .1, 0, 0, TAU); g.fill(); g.restore(); }
  const cs = [[350, 62, 80], [8, 72, 74], [42, 70, 90], [335, 45, 68], [30, 60, 86]];
  for (let i = 0; i < 24; i++) { const a = i * 2.4, d = Math.sqrt((24 - i) / 24) * s * .76; flower(g, Math.cos(a) * d, Math.sin(a) * d * .8 - s * .15, s * rr(.23, .33), cs[i % 5], i % 3 ? 'rose' : 'daisy'); }
  g.fillStyle = '#c8566a'; g.beginPath(); g.ellipse(-s * .16, s * .98, s * .2, s * .09, .4, 0, TAU); g.ellipse(s * .16, s * .98, s * .2, s * .09, -.4, 0, TAU); g.fill();
  g.restore();
}
function grass(g, w, h, y, c0, c1, n = 2600, H = .03) {
  g.fillStyle = lin(g, 0, y, 0, h, [[0, c0], [1, c1]]); g.fillRect(0, y, w, h - y);
  for (let i = 0; i < n; i++) { const k = i / n, yy = y + (h - y) * k, L = h * H * (.2 + k); const x = R() * w; g.strokeStyle = R() < .35 ? `rgba(255,205,120,${.28 * (1 - k * .6)})` : `rgba(10,14,8,${.2 + k * .3})`; g.lineWidth = 1 + k * 2.4; g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + rr(-.2, .2) * L, yy - L * .6, x + rr(-.6, .6) * L, yy - L); g.stroke(); }
}
function tree(g, x, y, s, col, leaf, n = 420) {
  const br = (x, y, a, l, w, d) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + .2) * l * .5, y + Math.sin(a + .2) * l * .5, x2, y2); g.stroke(); if (d > 0) for (let i = 0; i < 3; i++) br(x2, y2, a + rr(-.65, .65), l * rr(.62, .85), w * .62, d - 1); else pts.push([x2, y2]); };
  const pts = []; br(x, y, -Math.PI / 2 + rr(-.08, .08), s * .32, s * .045, 4);
  for (let i = 0; i < n; i++) { const p = pts[R() * pts.length | 0], r = s * rr(.008, .034); g.fillStyle = leaf(); g.globalAlpha = rr(.35, .95); g.beginPath(); g.ellipse(p[0] + rr(-1, 1) * s * .1, p[1] + rr(-1, 1) * s * .09, r, r * .75, R() * 3, 0, TAU); g.fill(); } g.globalAlpha = 1;
}
// 밝고 어두운 점이 섞인 필름 입자 무늬
let speckle = null; export const forgetDemo = () => { speckle = null; };
function speckles() { const [c, g] = mk(256, 256), d = g.createImageData(256, 256), a = d.data; for (let i = 0; i < a.length; i += 4) { const n = Math.random() + Math.random() - 1; a[i] = a[i + 1] = a[i + 2] = n > 0 ? 255 : 0; a[i + 3] = Math.abs(n) * 26; } g.putImageData(d, 0, 0); return c; }
function finish(g, w, h, o = {}) {
  const { warm = .12, vig = .45, grain = 9, bloom = .34 } = o;
  { const [s, q] = mk(w >> 3, h >> 3); q.imageSmoothingQuality = 'high'; q.filter = 'blur(5px) contrast(1.35) brightness(.8)'; q.drawImage(g.canvas, 0, 0, w >> 3, h >> 3); g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = bloom; g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, w, h); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .3; g.drawImage(s, 0, 0, w, h); g.restore(); } // 밝은 곳이 부드럽게 번진다
  g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = `rgba(255,170,90,${warm * 2})`; g.fillRect(0, 0, w, h); g.restore();
  g.fillStyle = (() => { const l = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .4, w / 2, h / 2, Math.hypot(w, h) * .56); l.addColorStop(0, 'rgba(12,4,8,0)'); l.addColorStop(1, `rgba(12,4,8,${vig})`); return l; })(); g.fillRect(0, 0, w, h);
g.save(); g.globalAlpha = grain / 13; g.translate(-(Math.random() * 256 | 0), -(Math.random() * 256 | 0)); g.fillStyle = g.createPattern(speckle ??= speckles(), 'repeat'); g.fillRect(0, 0, w + 256, h + 256); g.restore();
}
// 해에서 퍼지는 빛줄기
function rays(g, w, h, sx, sy, col, a = .2) { const L = Math.hypot(w, h); g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(14px)'; for (let i = 0; i < 26; i++) { const t = i / 26 * TAU + rr(-.1, .1), d = rr(.012, .05); g.globalAlpha = a * rr(.25, 1); g.fillStyle = rad(g, sx, sy, L * rr(.45, .9), [[0, col], [1, col.replace(/[\d.]+\)$/, '0)')]]); g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(t - d) * L, sy + Math.sin(t - d) * L); g.lineTo(sx + Math.cos(t + d) * L, sy + Math.sin(t + d) * L); g.fill(); } g.restore(); }
const sunset = (g, w, h, hz, sx, sy) => {
  g.fillStyle = lin(g, 0, 0, 0, h * hz, [[0, '#33416e'], [.28, '#7d6590'], [.52, '#d98273'], [.76, '#f8b265'], [1, '#ffe0a0']]); g.fillRect(0, 0, w, h);
  const S = [sx / w, sy / h]; clouds(g, w, h, .02, hz * .6, '#a07a9a', 11, .6, 20, S); clouds(g, w, h, .1, hz * .88, '#ffb989', 13, .8, 10, S); clouds(g, w, h, hz * .5, hz * .97, '#ffe6b4', 7, .55, 8, S); rays(g, w, h, sx, sy, 'rgba(255,214,150,1)', .16);
  glow(g, sx, sy, w * 1.05, 'rgba(255,160,80,1)', .8); glow(g, sx, sy, w * .4, 'rgba(255,225,160,1)', 1); g.fillStyle = '#fffbe9'; g.beginPath(); g.arc(sx, sy, w * .045, 0, TAU); g.fill();
};
const hills = (g, w, h, y, col, amp, f) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y - amp * (.5 + .5 * Math.sin(x * f + y) * Math.sin(x * f * .37 + 2)) - R() * 3); g.lineTo(w, h); g.fill(); };
const flare = (g, w, h, sx, sy) => { for (const [k, r, c, a] of [[.35, .05, 'rgba(255,190,120,1)', .22], [.7, .025, 'rgba(160,255,200,1)', .2], [1.25, .09, 'rgba(255,140,120,1)', .16], [1.6, .04, 'rgba(150,180,255,1)', .22]]) { const x = sx + (w / 2 - sx) * k * 1.2, y = sy + (h / 2 - sy) * k * 1.2; g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = a; g.fillStyle = c; g.filter = 'blur(5px)'; g.beginPath(); g.arc(x, y, w * r, 0, TAU); g.fill(); g.restore(); } };

// 물결: 해 아래로 갈수록 반짝임이 모인다
function sea(g, w, h, y, y1, c0, c1, sx, glint, n = 1100) {
  g.fillStyle = lin(g, 0, y, 0, y1, [[0, c0], [1, c1]]); g.fillRect(0, y, w, y1 - y); g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const k = R() ** 1.5, yy = y + (y1 - y) * k, near = R() < .62, x = near ? sx + rr(-1, 1) * w * (.05 + .26 * k) : R() * w, L = w * (.006 + .045 * k) * rr(.4, 1.3); g.strokeStyle = near ? glint : R() < .5 ? c0 : 'rgba(10,20,40,.35)'; g.globalAlpha = near ? rr(.25, .95) : rr(.1, .4); g.lineWidth = 1 + k * 4; g.beginPath(); g.moveTo(x - L, yy); g.quadraticCurveTo(x, yy + rr(-2, 2) * (1 + k * 2), x + L, yy); g.stroke(); } g.restore();
}
function snowfall(g, w, h, n, big = 9) { for (let i = 0; i < n; i++) { const s = rr(1.4, big); g.save(); g.globalAlpha = rr(.35, .95); soft(g, R() * w, R() * h, s, s > big * .6 ? s * .9 : 2, '#ffffff'); g.restore(); } }
// 전나무. 층층이 처진 가지를 아래에서 위로 쌓는다
function fir(g, x, y, s, c0, c1, snow = 0) {
  g.fillStyle = '#2b1d16'; g.fillRect(x - s * .025, y - s * .08, s * .05, s * .09);
  for (let j = 0; j < 15; j++) { const k = j / 14, yy = y - s * (.06 + .86 * k), W = s * .34 * (1 - k * .94), n = 20 - j;
    for (let i = 0; i <= n; i++) for (let m = 0; m < 3; m++) { const u = (i / n * 2 - 1) + rr(-.06, .06), ex = x + u * W, ey = yy + s * .045 * (1 - Math.abs(u) * .3) + rr(-4, 4), lit = .5 + u * .35 + rr(-.25, .25); g.strokeStyle = R() < snow ? `rgba(235,243,255,${rr(.4, .9)})` : lit > .5 ? c1 : c0; g.lineWidth = s * rr(.004, .011); g.lineCap = 'round'; g.beginPath(); g.moveTo(x + u * W * .25, yy - s * .05); g.quadraticCurveTo(x + u * W * .7, yy - s * .03, ex, ey); g.stroke(); } }
}
const spark = (g, x, y, r, c) => { glow(g, x, y, r * 7, c, .75); g.fillStyle = '#fffdf2'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const COAT = ['#7a2f35', '#c8a271', '#2d4a66', '#5c6b4a', '#d9d0c0', '#3a3550', '#a85a3a'], SCARF = ['#e6dcc6', '#b23a3f', '#d8a03c', '#8fb0c4'];

const P = {
  '01'(w = 1200, h = 1800) { // 1월, 새해 첫 해돋이
    const [c, g] = mk(w, h); sunset(g, w, h, .62, w * .6, h * .55); hills(g, w, h, h * .622, '#6d5a78', 34, .006); sea(g, w, h, h * .62, h * .83, '#f0a878', '#2c3f5e', w * .6, '#fff0c8', 1500);
    g.fillStyle = lin(g, 0, h * .82, 0, h, [[0, '#b98a6a'], [.2, '#7b5a4c'], [1, '#2a1e22']]); g.beginPath(); g.moveTo(0, h * .84); for (let x = 0; x <= w; x += 20) g.lineTo(x, h * (.832 + .008 * Math.sin(x * .009))); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.save(); g.strokeStyle = 'rgba(255,244,226,.85)'; g.lineWidth = 9; g.filter = 'blur(2px)'; g.beginPath(); for (let x = 0; x <= w; x += 20) g.lineTo(x, h * (.832 + .008 * Math.sin(x * .009))); g.stroke(); g.restore();
    person(g, w * .43, h * .95, h * .54, { W: w, Ht: h, la: 148, ra: 152, hair: 'long', gown: '#8a3238', scarf: '#efe4d0', skirt: false, hat: '#e9dcc4' });
    glow(g, w * .6, h * .55, w * .8, 'rgba(255,170,90,1)', .42); flare(g, w, h, w * .6, h * .5); finish(g, w, h); return c;
  },
  '02'(w = 1800, h = 1200) { // 8월, 바닷가에서 다 같이 점프
    const [c, g] = mk(w, h); sunset(g, w, h, .62, w * .5, h * .54); sea(g, w, h, h * .62, h * .8, '#f6b27c', '#3a5674', w * .5, '#fff2cf', 1500);
    g.fillStyle = lin(g, 0, h * .79, 0, h, [[0, '#e2b27e'], [.3, '#a8754f'], [1, '#4a3029']]); g.fillRect(0, h * .795, w, h * .21); g.save(); g.fillStyle = 'rgba(255,246,230,.8)'; g.filter = 'blur(4px)'; g.fillRect(0, h * .79, w, 9); g.restore();
    const hs = ['long', 'short', 'bob', 'short', 'pony', 'short', 'bun'], top = ['#d9544d', '#2f6f8f', '#f0c25a', '#e8e2d4', '#4f8a6b', '#33415f', '#e58a6a'];
    for (let i = 0; i < 7; i++) { const x = w * (.14 + i * .12), up = h * [.05, .1, .07, .13, .06, .11, .05][i]; g.save(); g.filter = 'blur(9px)'; g.fillStyle = 'rgba(50,24,22,.5)'; g.beginPath(); g.ellipse(x, h * .945, w * .035, h * .012, 0, 0, TAU); g.fill(); g.restore(); person(g, x, h * .94 - up, h * rr(.48, .53), { W: w, Ht: h, ground: false, la: rr(140, 168), ra: rr(140, 168), hair: hs[i], skirt: true, walk: rr(.05, .12), lean: rr(-.09, .09), gown: top[i], sway: rr(-.02, .02) }); }
    glow(g, w * .5, h * .54, w * .55, 'rgba(255,175,95,1)', .5); flare(g, w, h, w * .56, h * .3); finish(g, w, h); return c;
  },
  '03'(w = 1200, h = 1800) { // 7월, 비 오는 밤거리와 빨간 우산
    const [c, g] = mk(w, h), Y = h * .74; g.fillStyle = lin(g, 0, 0, 0, Y, [[0, '#101a30'], [.6, '#2b3556'], [1, '#6a5262']]); g.fillRect(0, 0, w, h);
    const q = (x0, x1, y0, col) => { g.fillStyle = col; g.fillRect(x0, y0, x1 - x0, Y - y0); };
    for (let i = 5; i >= 0; i--) for (const s of [-1, 1]) { const z = 1 / (1 + i * .5), a = w * (.5 + s * .5 * z), b = w * (.5 + s * .62 * z * 1.6), y0 = Y - h * .74 * z * rr(.85, 1.1); q(Math.min(a, b), Math.max(a, b), y0, `rgb(${22 + i * 9},${26 + i * 8},${44 + i * 10})`); for (let k = 0; k < 16; k++) { g.fillStyle = `rgba(255,${190 + R() * 50 | 0},${120 + R() * 60 | 0},${rr(.15, .8)})`; const m = rr(0, 1); g.fillRect(a + s * m * w * .4 * z, y0 + rr(.06, .7) * (Y - y0), w * .035 * z, h * .018 * z); } g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(6px)'; g.fillStyle = ['#ff5f6d', '#5fd0ff', '#ffc65c', '#8cf0b0'][(i + (s > 0 ? 2 : 0)) % 4]; g.globalAlpha = .8; g.fillRect(a + s * w * .03 * z, Y - h * .3 * z, w * .06 * z, h * .16 * z); g.restore(); }
    for (let i = 0; i < 60; i++) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = rr(.18, .6); soft(g, w * (.5 + rr(-1, 1) * .42), Y - h * rr(.01, .2), rr(10, 38), 6, ['#ffcf86', '#ff8a70', '#8fd0ff', '#fff0cc'][i % 4]); g.restore(); }
    glow(g, w * .5, Y - h * .06, w * .5, 'rgba(255,205,150,1)', .75);
    person(g, w * .5, h * .87, h * .5, { W: w, Ht: h, ground: false, la: 14, ra: 48, hair: 'bob', skirt: true, walk: .03, gown: '#d8b98a', rim: 'rgba(255,215,170,1)', hold: (x, l, r) => { const cx = .05, cy = 1.0; x.strokeStyle = '#20242e'; x.lineWidth = .009; x.beginPath(); x.moveTo(r[0], r[1]); x.lineTo(cx, cy + .1); x.stroke(); x.fillStyle = lin(x, -.28, 0, .38, 0, [[0, '#7d151d'], [.45, '#e0393f'], [1, '#8a1820']]); x.beginPath(); x.moveTo(cx - .33, cy - .06); x.bezierCurveTo(cx - .28, cy + .2, cx + .28, cy + .2, cx + .33, cy - .06); for (let i = 0; i < 6; i++) x.quadraticCurveTo(cx + .33 - (i + .5) * .11, cy - .015, cx + .33 - (i + 1) * .11, cy - .06); x.fill(); x.strokeStyle = 'rgba(70,6,12,.6)'; x.lineWidth = .004; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(cx, cy + .135); x.quadraticCurveTo(cx + (i - 3) * .09, cy + .08, cx + (i - 3) * .11, cy - .06); x.stroke(); } } });
    { const [t, x] = mk(w, h); x.translate(0, h * .87 * 2); x.scale(1, -1); x.drawImage(c, 0, 0); const [m, y] = mk(w, h); y.fillStyle = lin(y, 0, Y, 0, h, [[0, '#4b4356'], [1, '#0c1020']]); y.fillRect(0, Y, w, h - Y); y.globalAlpha = .62; y.filter = 'blur(7px)'; y.drawImage(t, 0, h * .87, w, h * .13, 0, h * .87, w, h * .13); y.filter = 'blur(12px)'; for (let i = 0; i < 40; i++) { y.globalAlpha = rr(.1, .45); y.fillStyle = ['#ffcf86', '#ff6a70', '#6fc8ff', '#fff0cc'][i % 4]; y.fillRect(R() * w, Y + rr(0, .05) * h, rr(8, 40), h * rr(.05, .22)); } const [f, z] = mk(w, h); z.drawImage(m, 0, 0); z.globalCompositeOperation = 'destination-out'; person(z, w * .5, h * .87, h * .5, { W: w, Ht: h, ground: false, la: 14, ra: 48, hair: 'bob', skirt: true, walk: .03, rimA: 0 }); g.drawImage(f, 0, 0); }
    g.save(); g.strokeStyle = 'rgba(214,228,255,.32)'; for (let i = 0; i < 420; i++) { const x = R() * w, y = R() * h, L = rr(18, 70); g.lineWidth = rr(.8, 2.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x - L * .1, y + L); g.stroke(); } for (let i = 0; i < 70; i++) { const k = R(); g.beginPath(); g.ellipse(R() * w, h * (.77 + .22 * k), 8 + 26 * k, 2 + 6 * k, 0, 0, TAU); g.stroke(); } g.restore();
    finish(g, w, h, { vig: .5, warm: .05 }); return c;
  },
  '04'(w = 1200, h = 1800) { // 4월, 벚꽃길을 걷는 두 사람
    const [c, g] = mk(w, h); g.fillStyle = lin(g, 0, 0, 0, h, [[0, '#c4d4e6'], [.4, '#ffe9dd'], [.62, '#fff1d8'], [1, '#b89a86']]); g.fillRect(0, 0, w, h);
    glow(g, w * .5, h * .5, w * .8, 'rgba(255,236,200,1)', .9);
    const pk = () => `hsl(${rr(338, 356)},${rr(55, 85)}%,${rr(76, 95)}%)`;
    for (let i = 5; i >= 0; i--) { const z = 1 / (1 + i * .5), y = h * (.6 + .24 * z); const [t, x] = mk(w, h); tree(x, w * (.5 - .56 * z), y, h * .62 * z + 90, `rgb(${70 + i * 16},${48 + i * 16},${50 + i * 16})`, pk, 1100); tree(x, w * (.5 + .56 * z), y, h * .62 * z + 90, `rgb(${70 + i * 16},${48 + i * 16},${50 + i * 16})`, pk, 1100); g.save(); g.filter = `blur(${i === 0 ? 5 : i * .8}px)`; g.globalAlpha = 1 - i * .07; g.drawImage(t, 0, 0); g.restore(); }
    g.fillStyle = lin(g, 0, h * .64, 0, h, [[0, '#f6dcc6'], [1, '#8b6e63']]); g.beginPath(); g.moveTo(w * .47, h * .645); g.lineTo(w * .53, h * .645); g.lineTo(w * 1.15, h); g.lineTo(w * -.15, h); g.fill();
    for (let i = 0; i < 1500; i++) { const k = R(), y = h * (.65 + .35 * k * k + .0), s = 2 + 9 * k * k; g.fillStyle = pk(); g.globalAlpha = rr(.4, .95); g.beginPath(); g.ellipse(R() * w, y, s, s * .45, R(), 0, TAU); g.fill(); } g.globalAlpha = 1;
    g.save(); g.filter = 'blur(14px)'; g.fillStyle = 'rgba(70,35,50,.5)'; g.beginPath(); g.ellipse(w * .5, h * .89, w * .27, h * .018, 0, 0, TAU); g.fill(); g.restore();
    person(g, w * .385, h * .885, h * .45, { W: w, Ht: h, la: 18, ra: 34, hair: 'long', skirt: true, walk: .03, rim: 'rgba(255,240,215,1)', gown: '#c9ae8e' });
    person(g, w * .61, h * .885, h * .48, { W: w, Ht: h, la: 32, ra: 14, hair: 'short', walk: -.03, rim: 'rgba(255,240,215,1)', gown: '#34507a', hold: (x, l, r) => { x.save(); x.translate(r[0], r[1]); x.scale(1, -1); bouquet(x, 0, -.02, .06, 2.9); x.restore(); } });
    for (let i = 0; i < 130; i++) { const s = rr(3, 13); g.save(); g.filter = s > 9 ? 'blur(3px)' : 'none'; g.fillStyle = pk(); g.translate(R() * w, R() * h); g.rotate(R() * 6); g.beginPath(); g.ellipse(0, 0, s, s * .55, 0, 0, TAU); g.fill(); g.restore(); }
    glow(g, w * .5, h * .45, w * .9, 'rgba(255,225,190,1)', .3); finish(g, w, h, { warm: .06, vig: .28 }); return c;
  },
  '05'(w = 1200, h = 1800) { // 5월, 불을 켠 생일 케이크
    const [c, g] = mk(w, h); g.fillStyle = lin(g, 0, 0, 0, h, [[0, '#2a1820'], [.6, '#5a3328'], [1, '#2a1612']]); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = rr(.1, .5); soft(g, R() * w, R() * h * .55, rr(18, 80), 8, ['#ffb562', '#ff8f70', '#ffe2a8', '#c98cff'][i % 4]); g.restore(); }
    g.fillStyle = lin(g, 0, h * .74, 0, h, [[0, '#a56a3e'], [1, '#3a1f12']]); g.fillRect(0, h * .74, w, h * .26); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(50,22,8,${rr(.08, .3)})`; g.lineWidth = rr(1, 5); const y = h * rr(.745, 1); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rr(-9, 9), w * .7, y + rr(-9, 9), w, y); g.stroke(); }
    const cx = w * .5, tier = (y, r, H, c0, c1) => { const e = r * .2; g.fillStyle = lin(g, cx - r, 0, cx + r, 0, [[0, shade(c0, .55)], [.35, c0], [.6, shade(c0, 1.05)], [1, shade(c0, .5)]]); g.beginPath(); g.moveTo(cx - r, y - H); g.lineTo(cx - r, y); g.ellipse(cx, y, r, e, 0, Math.PI, 0, true); g.lineTo(cx + r, y - H); g.fill(); g.fillStyle = lin(g, cx - r, 0, cx + r, 0, [[0, shade(c1, .8)], [.5, c1], [1, shade(c1, .72)]]); g.beginPath(); g.ellipse(cx, y - H, r, e, 0, 0, TAU); g.fill(); for (let i = 0; i <= 22; i++) { const a = Math.PI * i / 22; soft(g, cx + Math.cos(a) * r * .97, y - H + Math.sin(a) * e, r * .062, 3, c1); soft(g, cx + Math.cos(a) * r * .99, y + Math.sin(a) * e - 4, r * .055, 3, shade(c1, .8).replace(/rgb\((\d+),(\d+),(\d+)\)/, (_, a, b, d) => '#' + [a, b, d].map(v => (+v).toString(16).padStart(2, '0')).join(''))); } };
    g.save(); g.filter = 'blur(18px)'; g.fillStyle = 'rgba(20,8,4,.7)'; g.beginPath(); g.ellipse(cx, h * .85, w * .42, h * .04, 0, 0, TAU); g.fill(); g.restore();
    g.fillStyle = lin(g, w * .1, 0, w * .9, 0, [[0, '#b9b2a6'], [.4, '#fffaf0'], [1, '#8d8478']]); g.beginPath(); g.ellipse(cx, h * .83, w * .41, h * .052, 0, 0, TAU); g.fill();
    tier(h * .815, w * .33, h * .13, '#f3dccb', '#fff6ea'); tier(h * .672, w * .22, h * .1, '#e9a9a4', '#fff1ea');
    for (let i = 0; i < 9; i++) { const a = Math.PI * (.06 + i * .11), x = cx + Math.cos(a) * w * .275, y = h * .69 + Math.sin(a) * w * .05; soft(g, x, y, w * .026, 3, '#b3232c'); soft(g, x - 8, y - 9, w * .006, 3, '#ffc9c0'); }
    for (let i = 0; i < 7; i++) { const x = cx + (i - 3) * w * .052, y = h * .572 + (i % 2 ? 1 : -1) * h * .009, H = h * .085; g.fillStyle = lin(g, x - 9, 0, x + 9, 0, [[0, '#c9606a'], [.4, '#fff4ea'], [1, '#c98a80']]); g.fillRect(x - 8, y - H, 16, H); g.strokeStyle = '#2a1510'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - H); g.lineTo(x, y - H - 14); g.stroke(); glow(g, x, y - H - 34, w * .16, 'rgba(255,180,90,1)', .7); g.fillStyle = lin(g, 0, y - H - 66, 0, y - H - 6, [[0, '#fff3c4'], [.6, '#ffc65a'], [1, '#ff8a3a']]); g.beginPath(); g.moveTo(x, y - H - 70); g.quadraticCurveTo(x + 18, y - H - 26, x, y - H - 6); g.quadraticCurveTo(x - 18, y - H - 26, x, y - H - 70); g.fill(); }
    glow(g, cx, h * .46, w * .95, 'rgba(255,175,95,1)', .55); finish(g, w, h, { vig: .5 }); return c;
  },
  '06'(w = 1800, h = 1200) { // 8월, 파란 바다와 돛단배
    const [c, g] = mk(w, h); g.fillStyle = lin(g, 0, 0, 0, h * .6, [[0, '#2f77b8'], [.6, '#86bfe0'], [1, '#e2f0ef']]); g.fillRect(0, 0, w, h); clouds(g, w, h, .12, .62, '#ffffff', 15, .95, 10, [.85, .08]); glow(g, w * .85, h * .08, w * .6, 'rgba(255,244,215,1)', .95);
    hills(g, w, h, h * .585, '#6f98b0', 34, .004); sea(g, w, h, h * .58, h * .86, '#7cc4d2', '#1b6f96', w * .72, '#f4ffff', 2200);
    for (const [x, y, s] of [[.3, .64, 1], [.58, .605, .45], [.83, .6, .32]]) { const S = h * .26 * s, X = w * x, Y = h * y; g.fillStyle = lin(g, X - S * .3, 0, X + S * .4, 0, [[0, '#dfe8ec'], [.6, '#ffffff']]); g.beginPath(); g.moveTo(X, Y - S * .08); g.lineTo(X, Y - S); g.quadraticCurveTo(X + S * .34, Y - S * .5, X + S * .42, Y - S * .12); g.fill(); g.beginPath(); g.moveTo(X - S * .04, Y - S * .1); g.lineTo(X - S * .04, Y - S * .86); g.quadraticCurveTo(X - S * .24, Y - S * .4, X - S * .3, Y - S * .12); g.fill(); g.fillStyle = '#a63a34'; g.beginPath(); g.moveTo(X - S * .36, Y - S * .07); g.lineTo(X + S * .46, Y - S * .07); g.quadraticCurveTo(X + S * .34, Y + S * .05, X + S * .2, Y + S * .05); g.lineTo(X - S * .22, Y + S * .05); g.fill(); }
    g.fillStyle = lin(g, 0, h * .84, 0, h, [[0, '#f5e0b4'], [1, '#cfa873']]); g.beginPath(); g.moveTo(0, h * .9); g.quadraticCurveTo(w * .5, h * .82, w, h * .87); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.save(); g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 13; g.filter = 'blur(3px)'; g.beginPath(); g.moveTo(0, h * .9); g.quadraticCurveTo(w * .5, h * .82, w, h * .87); g.stroke(); g.restore();
    for (let i = 0; i < 7; i++) { const x = w * rr(.12, .75), y = h * rr(.1, .4), s = rr(12, 32); g.strokeStyle = '#39505f'; g.lineWidth = s * .13; g.beginPath(); g.moveTo(x - s, y - s * .3); g.quadraticCurveTo(x - s * .4, y - s * .55, x, y); g.quadraticCurveTo(x + s * .4, y - s * .55, x + s, y - s * .3); g.stroke(); }
    flare(g, w, h, w * .85, h * .08); finish(g, w, h, { warm: .08, vig: .25 }); return c;
  },
  '07'(w = 1200, h = 1800) { // 6월, 품에 안은 꽃다발
    const [c, g] = mk(w, h); g.fillStyle = lin(g, 0, 0, w, h, [[0, '#6c7a4e'], [.5, '#c79a5c'], [1, '#3d3423']]); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const r = rr(30, 120); g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = rr(.08, .4); soft(g, R() * w, R() * h * .85, r, 6, ['#ffd48a', '#ffb27a', '#e6f0a8', '#fff0cc'][i % 4]); g.restore(); }
    g.save(); g.filter = 'blur(2px)'; g.fillStyle = '#e6d6bd'; g.beginPath(); g.moveTo(w * .02, h); g.quadraticCurveTo(w * .12, h * .72, w * .4, h * .68); g.lineTo(w * .66, h * .68); g.quadraticCurveTo(w * .95, h * .74, w, h); g.fill(); g.restore();
    bouquet(g, w * .5, h * .47, w * .43, .04); g.fillStyle = '#b57a5b'; for (let i = 0; i < 4; i++) { g.save(); g.translate(w * .5, h * (.775 + i * .021)); g.rotate(-.12); g.fillStyle = lin(g, 0, -20, 0, 24, [[0, '#dca27f'], [1, '#8f583f']]); g.beginPath(); g.ellipse(0, 0, w * .085, h * .013, 0, 0, TAU); g.fill(); g.restore(); }
    glow(g, w * .1, h * .05, w * 1.1, 'rgba(255,205,130,1)', .75); finish(g, w, h, { vig: .5 }); return c;
  },
  '08'(w = 1200, h = 1800) { // 10월, 단풍 든 산 위의 셋
    const [c, g] = mk(w, h); g.fillStyle = lin(g, 0, 0, 0, h * .6, [[0, '#5f97c2'], [.6, '#c6dbe0'], [1, '#ffe8c2']]); g.fillRect(0, 0, w, h); clouds(g, w, h, .0, .4, '#ffffff', 13, .9, 10, [.9, .2]); glow(g, w * .9, h * .2, w * .9, 'rgba(255,225,165,1)', .85);
    [['#a9b6c2', .44, 150, .005], ['#a08f94', .5, 130, .007], ['#a56d52', .56, 110, .009]].forEach(([col, y, a, f]) => { hills(g, w, h, h * y, col, a, f); g.save(); g.filter = 'blur(26px)'; g.fillStyle = 'rgba(255,236,210,.45)'; g.fillRect(-50, h * (y + .03), w + 100, h * .035); g.restore(); });
    for (let i = 0; i < 2600; i++) { const k = R(), y = h * (.6 + .27 * k), r = 5 + 20 * k; g.fillStyle = `hsl(${[8, 18, 30, 44, 78][R() * 5 | 0] + rr(-5, 5)},${rr(55, 82)}%,${rr(26, 56)}%)`; g.globalAlpha = .9; g.beginPath(); g.ellipse(R() * w, y, r, r * .8, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = lin(g, 0, h * .86, 0, h, [[0, '#a2917c'], [1, '#3b322d']]); g.beginPath(); g.moveTo(0, h * .93); for (const [x, y] of [[.1, .9], [.24, .885], [.45, .875], [.66, .88], [.83, .89], [1, .925]]) g.lineTo(w * x, h * y); g.lineTo(w, h); g.lineTo(0, h); g.fill(); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(30,22,18,${rr(.1, .4)})`; g.lineWidth = rr(1, 5); const x = R() * w, y = h * rr(.9, 1); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-90, 90), y + rr(-10, 50)); g.stroke(); }
    const o = { W: w, Ht: h, rim: 'rgba(255,232,185,1)' }; person(g, w * .24, h * .945, h * .42, { ...o, la: 140, ra: 78, hair: 'bob', gown: '#c8503c' }); person(g, w * .76, h * .945, h * .425, { ...o, la: 78, ra: 145, hair: 'pony', gown: '#d9a23a' }); person(g, w * .5, h * .95, h * .46, { ...o, la: 80, ra: 80, hair: 'short', gown: '#2f5570', hat: '#3d5a4a' });
    glow(g, w * .95, h * .2, w * .9, 'rgba(255,215,150,1)', .35); flare(g, w, h, w * .95, h * .16); finish(g, w, h, { vig: .3 }); return c;
  },
  '09'(w = 1800, h = 1200) { // 9월, 별이 쏟아지는 캠핑
    const [c, g] = mk(w, h); g.fillStyle = lin(g, 0, 0, 0, h * .75, [[0, '#0a1230'], [.6, '#26345f'], [1, '#7a5a72']]); g.fillRect(0, 0, w, h);
    g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(50px)'; g.strokeStyle = 'rgba(150,160,230,.38)'; g.lineWidth = 170; g.beginPath(); g.moveTo(w * .1, -80); g.quadraticCurveTo(w * .5, h * .25, w * 1.02, h * .3); g.stroke(); g.restore(); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,${235 + R() * 20 | 0},${215 + R() * 40 | 0},${rr(.2, 1)})`; g.beginPath(); g.arc(R() * w, R() * h * .66, rr(.6, 2.8) * (R() < .05 ? 1.7 : 1), 0, TAU); g.fill(); }
    hills(g, w, h, h * .7, '#2c2f52', 90, .004); for (let i = 0; i < 26; i++) fir(g, w * (i / 25) + rr(-20, 20), h * .79, h * rr(.2, .42) * (Math.abs(i / 25 - .5) + .5), '#0b1220', '#1a2838'); grass(g, w, h, h * .775, '#3a3330', '#0a0a10', 2200, .03);
    const tx = w * .34, ty = h * .9; glow(g, tx, ty - h * .12, w * .34, 'rgba(255,170,80,1)', .75); g.fillStyle = lin(g, tx - w * .17, 0, tx + w * .2, 0, [[0, '#c9702c'], [.5, '#ffd58a'], [1, '#c0602a']]); g.beginPath(); g.moveTo(tx - w * .18, ty); g.quadraticCurveTo(tx - w * .06, ty - h * .16, tx, ty - h * .34); g.quadraticCurveTo(tx + w * .06, ty - h * .16, tx + w * .18, ty); g.fill(); g.fillStyle = '#5a2a14'; g.beginPath(); g.moveTo(tx - w * .045, ty); g.quadraticCurveTo(tx - w * .01, ty - h * .12, tx, ty - h * .25); g.quadraticCurveTo(tx + w * .01, ty - h * .12, tx + w * .045, ty); g.fill(); glow(g, tx, ty - h * .05, w * .07, 'rgba(255,220,150,1)', 1); g.strokeStyle = 'rgba(90,40,16,.7)'; g.lineWidth = 4; for (const k of [-.11, .11]) { g.beginPath(); g.moveTo(tx, ty - h * .34); g.quadraticCurveTo(tx + w * k * .4, ty - h * .14, tx + w * k, ty); g.stroke(); }
    const fx = w * .66, fy = h * .92; glow(g, fx, fy - h * .06, w * .32, 'rgba(255,140,60,1)', .95); g.strokeStyle = '#3a2116'; g.lineWidth = 20; g.lineCap = 'round'; for (const a of [-.35, .3, 0]) { g.beginPath(); g.moveTo(fx - 85, fy + a * 60); g.lineTo(fx + 85, fy - a * 60); g.stroke(); } for (let i = 0; i < 22; i++) { const x = fx + rr(-52, 52), H = h * rr(.07, .19) * (1 - Math.abs(x - fx) / 80); g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(3px)'; g.fillStyle = lin(g, 0, fy, 0, fy - H, [[0, 'rgba(255,235,170,.95)'], [.4, 'rgba(255,160,60,.8)'], [1, 'rgba(255,70,20,0)']]); g.beginPath(); g.moveTo(x - 20, fy); g.quadraticCurveTo(x - 14, fy - H * .5, x + rr(-14, 14), fy - H); g.quadraticCurveTo(x + 16, fy - H * .5, x + 20, fy); g.fill(); g.restore(); } for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,${150 + R() * 80 | 0},80,${rr(.3, 1)})`; g.beginPath(); g.arc(fx + rr(-90, 110), fy - h * rr(.1, .55), rr(1, 3.5), 0, TAU); g.fill(); }
    const o = { W: w, Ht: h, rim: 'rgba(255,165,90,1)' }; person(g, w * .54, h * .965, h * .4, { ...o, la: 16, ra: 60, hair: 'long', gown: '#3d4a68', hat: '#a8443c' }); person(g, w * .8, h * .965, h * .43, { ...o, la: 58, ra: 14, hair: 'short', gown: '#5a4638' }); person(g, w * .9, h * .965, h * .38, { ...o, la: 20, ra: 20, hair: 'bun', gown: '#6b3a44' });
    let last; for (let i = 0; i <= 22; i++) { const k = i / 22, x = w * k, y = h * (.2 + .16 * (1 - (2 * ((k * 2) % 1) - 1) ** 2)); if (i) { g.strokeStyle = 'rgba(20,16,20,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(...last); g.lineTo(x, y); g.stroke(); } last = [x, y]; spark(g, x, y, 6, 'rgba(255,200,110,1)'); }
    finish(g, w, h, { vig: .42 }); return c;
  },
  '10'(w = 1200, h = 1800) { // 12월, 불 켠 크리스마스트리
    const [c, g] = mk(w, h); g.fillStyle = lin(g, 0, 0, w, h, [[0, '#6a4636'], [.5, '#8a5a40'], [1, '#3a221c']]); g.fillRect(0, 0, w, h);
    g.fillStyle = '#e9dcc8'; g.fillRect(w * .04, h * .08, w * .36, h * .42); g.fillStyle = lin(g, 0, h * .09, 0, h * .5, [[0, '#16244a'], [1, '#5a6a98']]); g.fillRect(w * .06, h * .092, w * .32, h * .396); g.save(); g.beginPath(); g.rect(w * .06, h * .092, w * .32, h * .396); g.clip(); for (let i = 0; i < 150; i++) soft(g, w * rr(.06, .38), h * rr(.09, .49), rr(1.5, 7), 2, '#f4f8ff'); g.restore(); g.fillStyle = '#e9dcc8'; g.fillRect(w * .213, h * .09, w * .014, h * .4); g.fillRect(w * .06, h * .285, w * .32, h * .009); g.fillStyle = '#f6ecdb'; g.fillRect(w * .02, h * .495, w * .4, h * .016);
    g.fillStyle = lin(g, 0, h * .84, 0, h, [[0, '#8a5432'], [1, '#2e1810']]); g.fillRect(0, h * .84, w, h * .16); glow(g, w * .58, h * .5, w * .75, 'rgba(255,190,110,1)', .7);
    g.save(); g.filter = 'blur(16px)'; g.fillStyle = 'rgba(16,6,4,.65)'; g.beginPath(); g.ellipse(w * .58, h * .905, w * .42, h * .028, 0, 0, TAU); g.fill(); g.restore();
    fir(g, w * .58, h * .9, h * .76, '#12301f', '#2f6a41', .02); fir(g, w * .58, h * .9, h * .75, '#1a4029', '#3f7d4e', .02);
    const on = f => { const k = R() ** 1.25, y = h * (.855 - .6 * k), W = h * .255 * (1 - k * .93); return f(w * .58 + rr(-1, 1) * W, y); };
    for (let i = 0; i < 46; i++) on((x, y) => { const r = rr(13, 25), col = ['#c0262e', '#d8a53a', '#e9e3d6', '#2f6f9a'][i % 4]; g.fillStyle = (() => { const l = g.createRadialGradient(x - r * .35, y - r * .4, 0, x, y, r); l.addColorStop(0, '#fff6e8'); l.addColorStop(.25, col); l.addColorStop(1, shade(col, .4)); return l; })(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); });
    for (let i = 0; i < 150; i++) on((x, y) => spark(g, x, y, rr(2.5, 5), 'rgba(255,205,120,1)'));
    g.save(); g.translate(w * .58, h * .155); glow(g, 0, 0, w * .26, 'rgba(255,220,130,1)', 1); g.fillStyle = '#ffe9a8'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 22 : 54; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore();
    for (const [x, y, W, H, col, rb] of [[.2, .93, .2, .085, '#a3262c', '#f0dcae'], [.42, .955, .17, .06, '#e8dcc4', '#a3262c'], [.78, .935, .23, .095, '#2f5a48', '#e2b450'], [.93, .965, .16, .06, '#d3a24a', '#fff2da']]) { const X = w * (x - W / 2), Y = h * (y - H), ww = w * W, hh = h * H; g.fillStyle = lin(g, X, 0, X + ww, 0, [[0, shade(col, 1.1)], [1, shade(col, .55)]]); g.fillRect(X, Y, ww, hh); g.fillStyle = shade(col, 1.3); g.fillRect(X - 6, Y, ww + 12, hh * .2); g.fillStyle = rb; g.fillRect(X + ww * .44, Y, ww * .12, hh); g.beginPath(); g.ellipse(X + ww * .4, Y - 9, ww * .13, 16, .35, 0, TAU); g.ellipse(X + ww * .6, Y - 9, ww * .13, 16, -.35, 0, TAU); g.fill(); }
    finish(g, w, h, { vig: .42 }); return c;
  },
  '11'(w = 1200, h = 1800) { // 11월, 강가의 불꽃놀이
    const [c, g] = mk(w, h); g.fillStyle = lin(g, 0, 0, 0, h, [[0, '#0a0f2a'], [.6, '#2b2350'], [1, '#6a3b52']]); g.fillRect(0, 0, w, h);
    const fw = (x, y, r, hue) => { for (let i = 0; i < 100; i++) { const a = i / 100 * TAU + rr(-.03, .03), L = r * rr(.75, 1.04); g.save(); g.globalCompositeOperation = 'screen'; g.strokeStyle = lin(g, x, y, x + Math.cos(a) * L, y + Math.sin(a) * L + r * .1, [[0, `hsla(${hue},90%,85%,0)`], [.4, `hsla(${hue},95%,72%,.5)`], [1, `hsla(${hue + 15},100%,88%,1)`]]); g.lineWidth = rr(1.5, 4); g.beginPath(); g.moveTo(x + Math.cos(a) * r * .1, y + Math.sin(a) * r * .1); g.quadraticCurveTo(x + Math.cos(a) * L * .7, y + Math.sin(a) * L * .7, x + Math.cos(a) * L, y + Math.sin(a) * L + r * .1); g.stroke(); g.restore(); } glow(g, x, y, r * 1.6, `hsla(${hue},90%,65%,1)`, .5); };
    fw(w * .33, h * .22, w * .33, 38); fw(w * .75, h * .33, w * .26, 345); fw(w * .58, h * .1, w * .17, 200);
    for (let i = 0; i < 170; i++) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = rr(.2, .8); soft(g, R() * w, h * rr(.6, .72), rr(4, 20), 4, ['#ffc56e', '#ff9068', '#ffe9b8', '#8fb8ff'][i % 4]); g.restore(); }
    grass(g, w, h, h * .73, '#2a1d2c', '#07060b', 1600); const o = { W: w, Ht: h, rim: 'rgba(255,190,130,1)' };
    person(g, w * .36, h * .96, h * .43, { ...o, la: 16, ra: 60, hair: 'long', gown: '#7a3a3e', scarf: '#e6dcc6' }); person(g, w * .63, h * .96, h * .46, { ...o, la: 62, ra: 155, hair: 'short', gown: '#2c3a58', hat: '#c8a24e' });
    finish(g, w, h, { vig: .4, grain: 13 }); return c;
  },
  '12'(w = 1800, h = 1200) { // 12월, 첫눈 오는 날 다 함께
    const [c, g] = mk(w, h); g.fillStyle = lin(g, 0, 0, 0, h * .7, [[0, '#4a5f8c'], [.5, '#a894b0'], [.8, '#f3b796'], [1, '#ffdcae']]); g.fillRect(0, 0, w, h); clouds(g, w, h, .02, .5, '#e7c3c8', 12, .7, 16, [.6, .55]); glow(g, w * .6, h * .56, w * .7, 'rgba(255,200,140,1)', .9);
    hills(g, w, h, h * .66, '#a7a0c0', 70, .004); for (let i = 0; i < 24; i++) fir(g, w * (i / 23) + rr(-24, 24), h * .73, h * rr(.16, .34) * (Math.abs(i / 23 - .5) * 1.1 + .5), '#2c3d50', '#4d6674', .4);
    g.fillStyle = lin(g, 0, h * .69, 0, h, [[0, '#ffe9d6'], [.35, '#d9d6ea'], [1, '#8d9cc4']]); g.beginPath(); g.moveTo(0, h * .72); g.bezierCurveTo(w * .3, h * .69, w * .65, h * .74, w, h * .7); g.lineTo(w, h); g.lineTo(0, h); g.fill(); for (let i = 0; i < 260; i++) { const k = R(); g.fillStyle = R() < .5 ? 'rgba(255,255,255,.5)' : 'rgba(110,120,175,.18)'; g.beginPath(); g.ellipse(R() * w, h * (.74 + .26 * k), 20 + 90 * k, 2 + 6 * k, 0, 0, TAU); g.fill(); }
    const hs = ['bob', 'short', 'long', 'short', 'pony', 'short', 'long']; for (let i = 0; i < 7; i++) person(g, w * (.17 + i * .11), h * .945 + rr(-6, 6), h * [.5, .56, .52, .6, .4, .57, .51][i], { W: w, Ht: h, la: i === 0 ? 150 : 74, ra: i === 6 ? 150 : 74, hair: hs[i], gown: COAT[i], scarf: SCARF[i % 4], hat: i % 2 ? null : ['#b23a3f', '', '#e9dcc4', '', '#d8a03c', '', '#5a7a8c'][i], lean: rr(-.02, .02), rim: 'rgba(255,215,170,1)' });
    { const X = w * .925, Y = h * .945; for (const [y, r] of [[0, .085], [-.125, .06], [-.215, .042]]) { const rr2 = h * r, yy = Y + h * y - rr2 * .8; g.fillStyle = rad(g, X - rr2 * .3, yy - rr2 * .3, rr2 * 1.5, [[0, '#ffffff'], [.6, '#dfe0f0'], [1, '#97a2c8']]); g.beginPath(); g.arc(X, yy, rr2, 0, TAU); g.fill(); } g.fillStyle = '#b23a3f'; g.fillRect(X - h * .045, Y - h * .235, h * .09, h * .022); g.fillRect(X + h * .012, Y - h * .235, h * .022, h * .08); const fy = Y - h * .25; g.fillStyle = '#20202a'; for (const k of [-1, 1]) { g.beginPath(); g.arc(X + k * h * .013, fy - h * .01, 5, 0, TAU); g.fill(); } g.fillStyle = '#e07a2c'; g.beginPath(); g.moveTo(X, fy - 5); g.lineTo(X - h * .035, fy + 5); g.lineTo(X, fy + 7); g.fill(); }
    snowfall(g, w, h, 520, 10); glow(g, w * .6, h * .56, w * .6, 'rgba(255,190,130,1)', .35); finish(g, w, h, { vig: .3 }); return c;
  },
};
export const DEMO = CLASS;
export const isDemo = id => CLASS.includes(id) || Object.hasOwn(P, id);
export const paint = id => { if (CLASS.includes(id)) return album(CLASS.indexOf(id)+1); seed = 1000 + Number(id) * 77; return P[id](); };
