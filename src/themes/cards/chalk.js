// 고르기 카드: 노을이 비껴 드는 칠판, 자석으로 붙인 사진과 분필 그림
import { rng } from '../../util.js';
export default (g, w, h) => {
  const r = rng(7), fade = (x0, y0, x1, y1, ...c) => { const f = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => f.addColorStop(i / (c.length - 1), v)); return f; };
  const box = (x, y, a, b, q, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, a, b, q); g.fill(); };
  // 분필 선: 조금씩 어긋난 세 겹을 겹쳐 거친 결을 낸다
  const chalk = (pts, c, z = 3) => { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; for (let k = 0; k < 3; k++) { g.globalAlpha = k ? .4 : .85; g.lineWidth = z * (k ? .5 : .8); g.setLineDash(k ? [1.5 + k, 2.2] : []); g.beginPath(); for (const [x, y] of pts) g.lineTo(x + (r() - .5) * z * .5, y + (r() - .5) * z * .5); g.stroke(); } g.setLineDash([]); g.globalAlpha = 1; };
  const ring = (x, y, a, b = a, f = -1.6, n = 30, turn = 6.7) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(f + i / n * turn) * a, y + Math.sin(f + i / n * turn) * b]);
  const star = (x, y, s) => Array.from({ length: 6 }, (_, i) => [x + Math.sin(i * 2.513) * s, y - Math.cos(i * 2.513) * s]), rays = (x, y, a, b, n, c) => { for (let i = 0; i < n; i++) { const q = i / n * 6.283 + .2; chalk([[x + Math.cos(q) * a, y + Math.sin(q) * a], [x + Math.cos(q) * b, y + Math.sin(q) * b]], c, 2.6); } };
  g.scale(w / 480, h / 300); g.fillStyle = fade(0, 0, 480, 0, '#c39a62', '#7d5632'); g.fillRect(0, 0, 480, 300);
  box(12, 12, 456, 262, 5, fade(0, 0, 480, 300, '#b27a43', '#5f3820')); box(22, 22, 436, 238, 2, fade(0, 20, 480, 260, '#2f6b52', '#1f4c3c', '#143328'));
  g.save(); g.beginPath(); g.rect(22, 22, 436, 238); g.clip();
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(226,236,224,${.012 + r() * .022})`; g.beginPath(); g.ellipse(r() * 480, 30 + r() * 230, 60 + r() * 90, 5 + r() * 14, -.12 + r() * .1, 0, 7); g.fill(); }
  g.fillStyle = '#ffd08a26'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = 40 + i * 118 + j * 34, y = 26 + j * 112; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 104, y); g.lineTo(x + 136, y + 104); g.lineTo(x + 32, y + 104); g.fill(); } // 창에서 드는 노을
  // 분필로 그린 깃발 줄과 별, 불꽃, 기찻길
  const rope = x => 40 + 20 * Math.sin((x - 22) / 436 * Math.PI), tint = ['#ffe07a', '#ff9db0', '#8fd0ff', '#a6e89a', '#ffb46b']; chalk(Array.from({ length: 23 }, (_, i) => [22 + i * 19.8, rope(22 + i * 19.8)]), '#f4f1e4', 2.4);
  for (let i = 0; i < 11; i++) { const x = 44 + i * 39, y = rope(x), c = tint[i % 5]; g.fillStyle = c; g.globalAlpha = .32; g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x + 10, y); g.lineTo(x, y + 20); g.fill(); chalk([[x - 10, y], [x, y + 20], [x + 10, y]], c, 2.4); }
  chalk(star(300, 104, 15), '#ffe07a', 3); chalk(star(426, 196, 10), '#8fd0ff', 2.6); chalk(star(52, 186, 9), '#ff9db0', 2.6); rays(378, 122, 10, 34, 13, '#ff9db0'); rays(378, 122, 40, 48, 13, '#ffe07a'); chalk(ring(330, 180, 15, 12), '#f4f1e4', 2.4);
  for (const y of [232, 243]) chalk([[22, y], [160, y - 2], [320, y + 1], [458, y - 1]], '#e9efe6', 2.4); for (let x = 32; x < 456; x += 17) chalk([[x, 228], [x - 4, 248]], '#e9efe6', 2);
  g.restore();
  // 자석으로 붙인 사진
  const photo = (x, y, a, b, rot, sky, hill, m) => { g.save(); g.translate(x, y); g.rotate(rot); g.shadowColor = '#0009'; g.shadowBlur = 12; g.shadowOffsetX = 5; g.shadowOffsetY = 7; box(-a / 2, -b / 2, a, b, 1.5, '#fbf6ea'); g.shadowColor = 'transparent'; g.fillStyle = fade(0, -b / 2, 0, b / 2, ...sky); g.fillRect(-a / 2 + 5, -b / 2 + 5, a - 10, b - 10); g.save(); g.beginPath(); g.rect(-a / 2 + 5, -b / 2 + 5, a - 10, b - 10); g.clip(); g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(a * .2, -b * .13, 9, 0, 7); g.fill(); g.fillStyle = hill; g.beginPath(); g.ellipse(-a * .2, b * .56, a * .5, b * .42, 0, 0, 7); g.ellipse(a * .32, b * .6, a * .4, b * .34, 0, 0, 7); g.fill(); g.restore(); g.shadowColor = '#0007'; g.shadowBlur = 5; g.shadowOffsetX = 2; g.shadowOffsetY = 3; g.fillStyle = m; g.beginPath(); g.arc(0, -b / 2 + 4, 7, 0, 7); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = '#fff8'; g.beginPath(); g.arc(-2, -b / 2 + 2, 2.4, 0, 7); g.fill(); g.restore(); };
  photo(146, 144, 142, 106, -.05, ['#f7b56b', '#f9dca6'], '#4f8a78', '#e2564a'); photo(300, 178, 66, 82, .06, ['#7fb6dc', '#dcefee'], '#d98a5c', '#f0b93c'); photo(414, 158, 62, 62, -.06, ['#c9a5e0', '#fbd3c4'], '#5d6ea8', '#3f8fd0');
  // 분필 받침과 분필
  g.fillStyle = '#0005'; g.fillRect(12, 262, 456, 8); box(4, 266, 472, 17, 3, fade(0, 266, 0, 283, '#d09a5c', '#7a4a28')); [['#fbf8ee', 60, 40], ['#ffe07a', 112, 30], ['#ff9db0', 152, 34], ['#8fd0ff', 350, 32]].forEach(([c, x, l]) => { box(x, 258, l, 9, 3.5, c); g.fillStyle = '#0002'; g.fillRect(x + 2, 264, l - 4, 2.5); }); box(398, 250, 48, 17, 3, '#4b4f55'); box(398, 246, 48, 9, 3, '#c98d50');
};
