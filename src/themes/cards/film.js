// 고르기 카드: 해 질 녘 창가의 필름 카메라와 풀려 나온 필름
export default (g, w, h) => {
  const k = w / 480, box = (x, y, a, b, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, a, b, r); g.fill(); }, disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const fade = (x0, y0, x1, y1, ...c) => { const f = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => f.addColorStop(i / (c.length - 1), v)); return f; };
  g.scale(k, h / 300); g.fillStyle = fade(0, 0, 0, 300, '#53240f', '#b9561d', '#f2a24a'); g.fillRect(0, 0, 480, 300);
  const sun = g.createRadialGradient(352, 118, 0, 352, 118, 210); sun.addColorStop(0, '#fff0c4'); sun.addColorStop(.16, '#ffd48acc'); sun.addColorStop(1, '#ff9a3c00'); g.fillStyle = sun; g.fillRect(0, 0, 480, 300);
  g.fillStyle = '#2f150b'; g.fillRect(232, 0, 9, 214); g.fillRect(0, 92, 480, 7); // 창살
  g.fillStyle = fade(0, 208, 0, 300, '#7a3d1b', '#34170a'); g.fillRect(0, 208, 480, 92); g.fillStyle = '#ffcf8a66'; g.fillRect(0, 208, 480, 2);
  // 필름: 책상 위로 풀려 나온다
  const cell = ['#f7c873', '#7fb0a8', '#e58a5b', '#9fb6d8', '#f0dfb8'], at = t => [196 + t * 300, 238 + Math.sin(t * 3.6 + .3) * 17 - t * 12];
  for (let i = 0; i < 5; i++) { const [x, y] = at(i / 5), [X, Y] = at((i + 1) / 5), a = Math.atan2(Y - y, X - x), L = Math.hypot(X - x, Y - y) + 1; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#1b0c06'; g.fillRect(0, -26, L, 56); for (let j = 0; j < 5; j++) { box(5 + j * L / 5, -22, 6, 6, 1.5, '#f3b567'); box(5 + j * L / 5, 20, 6, 6, 1.5, '#f3b567'); } box(4, -12, L - 8, 28, 2, cell[i]); g.fillStyle = '#0003'; g.beginPath(); g.moveTo(4, 16); g.lineTo(L * .4, -2); g.lineTo(L * .62, 9); g.lineTo(L * .78, 2); g.lineTo(L - 4, 16); g.fill(); g.restore(); }
  // 카메라
  g.fillStyle = '#0006'; g.beginPath(); g.ellipse(142, 262, 122, 12, 0, 0, 7); g.fill();
  box(64, 94, 34, 14, 4, '#c9b69a'); box(176, 90, 26, 18, 5, '#c9b69a'); box(108, 76, 60, 34, 6, fade(0, 76, 0, 110, '#efe0c4', '#a8947a'));
  box(34, 104, 210, 154, 14, fade(0, 104, 0, 258, '#e9d9bc', '#c3ad8c', '#8d765a')); box(34, 134, 210, 96, 0, fade(0, 134, 0, 230, '#38241a', '#1d110b')); box(198, 113, 30, 14, 3, '#fff2c9'); box(122, 84, 32, 16, 3, '#33231a');
  disc(139, 184, 63, '#120a06'); disc(139, 184, 58, fade(90, 130, 190, 240, '#d9c7a8', '#6d5a45')); disc(139, 184, 49, '#170d08'); const eye = g.createRadialGradient(126, 170, 2, 139, 184, 40); eye.addColorStop(0, '#ffd9a0'); eye.addColorStop(.3, '#b9602a'); eye.addColorStop(.72, '#3b1c2c'); eye.addColorStop(1, '#0c0608'); disc(139, 184, 39, eye); disc(122, 166, 9, '#fff6e0d9'); disc(154, 202, 4, '#ffdca699');
};
