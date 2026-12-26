// 고르기 카드: 해가 떠오르는 지구 위, 궤도를 따라 늘어선 사진들
import { rng, TAU, lerp } from '../../util.js';
export default (g, w, h) => {
  const r = rng(12), rad = (x, y, R, ...c) => { const s = g.createRadialGradient(x, y, 0, x, y, R); c.forEach(([k, v]) => s.addColorStop(k, v)); return s; }, fill = s => { g.fillStyle = s; g.fillRect(0, 0, 480, 300); }, disc = (x, y, R, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); };
  g.scale(w / 480, h / 300); const sky = g.createLinearGradient(0, 0, 0, 300); sky.addColorStop(0, '#050716'); sky.addColorStop(.6, '#0d1536'); sky.addColorStop(1, '#1b2a5c'); fill(sky);
  g.globalCompositeOperation = 'lighter'; for (const [x, y, R, c] of [[110, 60, 150, '#3a2a86'], [250, 30, 130, '#6b2f78'], [390, 90, 150, '#16407e'], [180, 110, 90, '#8a4a5c'], [330, 40, 70, '#a0605a']]) fill(rad(x, y, R, [0, c + 'aa'], [.5, c + '44'], [1, c + '00'])); // 성운
  for (let i = 0; i < 190; i++) { const x = r() * 480, y = r() * 230, b = r() ** 5; g.globalAlpha = .3 + b * .7; disc(x, y, .4 + b * 1.3, r() < .3 ? '#ffd9b0' : '#dbe8ff'); } g.globalAlpha = 1;
  // 고리 행성
  const ring = (a, b) => { g.save(); g.translate(92, 78); g.rotate(-.34); for (const [R, q, c] of [[55, 5, '#e8c9a088'], [48, 5, '#ffe6c4aa'], [41, 3, '#c79a7a77']]) { g.strokeStyle = c; g.lineWidth = q; g.beginPath(); g.ellipse(0, 0, R, R * .26, 0, a, b); g.stroke(); } g.restore(); };
  g.globalCompositeOperation = 'source-over'; ring(Math.PI, TAU); const ball = g.createLinearGradient(64, 52, 118, 104); ball.addColorStop(0, '#5a3a4c'); ball.addColorStop(.5, '#c98a68'); ball.addColorStop(1, '#ffe0b4'); disc(92, 78, 29, ball); g.save(); g.beginPath(); g.arc(92, 78, 29, 0, TAU); g.clip(); g.translate(92, 78); g.rotate(-.34); g.fillStyle = '#7a465044'; for (const [y, t] of [[-17, 5], [-6, 3], [4, 6], [16, 4]]) g.fillRect(-32, y, 64, t); g.restore(); ring(0, Math.PI);
  // 지구와 대기
  const X = 262, Y = 640, R = 400; g.globalCompositeOperation = 'lighter'; g.fillStyle = (() => { const s = g.createRadialGradient(X, Y, R - 4, X, Y, R + 58); s.addColorStop(0, '#8fd0ff'); s.addColorStop(.09, '#4a9bffcc'); s.addColorStop(.35, '#2a62e055'); s.addColorStop(1, '#1a3cc000'); return s; })(); g.beginPath(); g.arc(X, Y, R + 58, 0, TAU); g.fill();
  g.globalCompositeOperation = 'source-over'; g.save(); g.beginPath(); g.arc(X, Y, R, 0, TAU); g.clip(); fill('#071430'); g.fillStyle = (() => { const s = g.createRadialGradient(X, Y, R - 70, X, Y, R); s.addColorStop(0, '#0a1c4400'); s.addColorStop(1, '#3f8cf0aa'); return s; })(); g.fillRect(0, 0, 480, 300);
  for (let i = 0; i < 210; i++) { const c = i % 6, x = 40 + c * 78 + (r() + r() + r() - 1.5) * 52, y = 272 + (c % 2) * 10 + (r() + r() - 1) * 19; g.globalAlpha = .35 + r() * .65; disc(x, y, .5 + r() * .9, '#ffc777'); } g.globalAlpha = 1; g.restore();
  g.globalCompositeOperation = 'lighter'; fill(rad(388, 260, 170, [0, '#fff2d4'], [.05, '#ffd89acc'], [.2, '#ff9a5066'], [.55, '#ff6a4018'], [1, '#ff6a4000'])); g.globalCompositeOperation = 'source-over'; // 떠오르는 해
  // 궤도와 사진
  const at = k => { const a = lerp(Math.PI * 1.06, Math.PI * 1.965, k); return [250 + Math.cos(a) * 262, 262 + Math.sin(a) * 150]; }; g.strokeStyle = '#cfe4ffaa'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i <= 60; i++) g.lineTo(...at(i / 60)); g.stroke();
  [['#f4b860', '#e4704f', '#7a3f58', .20, 62], ['#8fd3e8', '#4f9bc4', '#2f6a58', .43, 84], ['#ffd1c0', '#ef8f86', '#8a4a72', .69, 76]].forEach(([a, b, c, k, W], i) => {
    const [x, y] = at(k), H = W * .68; g.save(); g.translate(x, y); g.rotate((k - .5) * .5); g.shadowColor = '#9fd0ff'; g.shadowBlur = 16 * w / 480; g.fillStyle = '#f3f8ff'; g.fillRect(-W / 2 - 2, -H / 2 - 2, W + 4, H + 4); g.shadowBlur = 0; g.beginPath(); g.rect(-W / 2, -H / 2, W, H); g.clip();
    const s = g.createLinearGradient(0, -H / 2, 0, H / 2); s.addColorStop(0, a); s.addColorStop(1, b); g.fillStyle = s; g.fillRect(-W / 2, -H / 2, W, H); disc((i - 1) * W * .2 + W * .14, -H * .14, H * .13, '#fff6dc'); g.fillStyle = c; g.beginPath(); g.moveTo(-W / 2, H / 2); g.lineTo(-W / 2, H * .22); g.lineTo(-W * .2, -H * .04); g.lineTo(W * .04, H * .2); g.lineTo(W * .24, H * .02); g.lineTo(W / 2, H * .24); g.lineTo(W / 2, H / 2); g.fill(); g.restore();
  });
  g.lineCap = 'round'; const m = g.createLinearGradient(420, 34, 352, 64); m.addColorStop(0, '#fff'); m.addColorStop(1, '#9fc8ff00'); g.strokeStyle = m; g.lineWidth = 2; g.beginPath(); g.moveTo(420, 34); g.lineTo(352, 64); g.stroke(); disc(420, 34, 2, '#fff'); // 별똥별
};
