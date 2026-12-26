// 고르기 카드: 달밤의 설산 아래, 창마다 사진을 밝힌 밤기차가 다리를 건넌다
export default (g, w, h) => {
  const box = (x, y, a, b, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, a, b, r); g.fill(); }, disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const fade = (x0, y0, x1, y1, ...c) => { const f = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => f.addColorStop(i / (c.length - 1), v)); return f; }, glow = (x, y, r, c) => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, c); f.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const at = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, hill = (y, a, f, o, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 300); for (let x = 0; x <= 480; x += 6) g.lineTo(x, y - a * (Math.abs(Math.sin(x * f + o)) * .7 + Math.abs(Math.sin(x * f * 2.7 + o * 2)) * .3)); g.lineTo(480, 300); g.fill(); };
  g.scale(w / 480, h / 300); g.fillStyle = fade(0, 0, 0, 230, '#050d24', '#0b2a44', '#1f5a68'); g.fillRect(0, 0, 480, 300);
  for (let i = 0; i < 70; i++) disc(at(i, 1) * 480, at(i, 2) * 130, .5 + at(i, 3) * .8, `rgba(225,238,255,${.25 + at(i, 4) * .6})`);
  glow(382, 62, 120, '#9fd0e866'); disc(382, 62, 23, '#eef6ff'); disc(375, 56, 5, '#cfdfee'); disc(388, 69, 3.5, '#d3e2f0');
  hill(188, 84, .0125, .7, '#1c4258'); hill(196, 62, .019, 2.1, '#143246'); hill(204, 26, .031, 1.2, '#0c2233');
  // 강물과 비친 불빛
  g.fillStyle = fade(0, 204, 0, 300, '#12364a', '#050f1e'); g.fillRect(0, 204, 480, 96); g.fillStyle = '#cfe6f044'; for (let i = 0; i < 12; i++) g.fillRect(382 - 16 + at(i, 5) * 14, 210 + i * 7, 22 - i, 1.6);
  // 다리
  g.strokeStyle = '#071421'; g.lineWidth = 6; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(24 + i * 108, 252, 50, Math.PI, 0); g.stroke(); g.fillStyle = '#071421'; g.fillRect(-34 + i * 108, 200, 14, 74); } box(-5, 192, 490, 13, 0, '#0a1a29'); g.fillStyle = '#d5e7f2'; g.fillRect(0, 190.5, 480, 2.4);
  // 객차: 창마다 다른 사진
  const pic = [['#f7c873', '#e07a4a'], ['#8fc7c0', '#3f7f86'], ['#f0a58a', '#b9566a'], ['#a9c4ec', '#5877b4'], ['#f6e2b0', '#d39a4a'], ['#b8d79a', '#5b9462']];
  const coach = (x, n, o) => { const L = n * 47 + 12; box(x, 122, L, 62, 8, fade(0, 122, 0, 184, '#1d5a68', '#0f3a4e', '#0a2436')); box(x + 3, 118, L - 6, 8, 4, '#e3eef5'); g.fillStyle = '#d9a550'; g.fillRect(x, 132, L, 1.6); g.fillRect(x, 173, L, 2.2);
    for (let i = 0; i < n; i++) { const X = x + 9 + i * 47, [a, b] = pic[(i + o) % 6]; glow(X + 20, 154, 36, '#ffb75a55'); box(X, 137, 41, 32, 4, '#d9a550'); g.save(); g.beginPath(); g.roundRect(X + 2, 139, 37, 28, 2.5); g.clip(); g.fillStyle = fade(X, 139, X, 167, '#fff1cc', a); g.fillRect(X, 139, 41, 30); disc(X + 28, 147, 4, '#fffdf0'); g.fillStyle = b; g.beginPath(); g.moveTo(X, 168); g.lineTo(X + 13, 151); g.lineTo(X + 22, 161); g.lineTo(X + 30, 154); g.lineTo(X + 41, 168); g.fill(); g.restore(); }
    for (let i = 0; i < n; i++) { disc(X0(x, i), 187, 5.5, '#060f19'); disc(X0(x, i), 187, 2, '#b98a45'); g.fillStyle = pic[(i + o) % 6][0] + '38'; g.fillRect(x + 13 + i * 47, 214, 33, 44); } }; const X0 = (x, i) => x + 18 + i * 47;
  coach(-34, 3, 0); coach(124, 3, 3);
  // 기관차
  box(284, 118, 42, 68, 5, fade(0, 118, 0, 186, '#1d5a68', '#0a2436')); box(280, 113, 50, 8, 4, '#e3eef5'); box(293, 131, 24, 21, 3, '#ffcf7e'); box(322, 138, 98, 42, 16, fade(0, 138, 0, 180, '#2a6674', '#123c4e', '#071a28')); box(402, 134, 14, 50, 6, '#0a1c2a'); g.fillStyle = '#d9a550'; for (const x of [342, 366, 390]) g.fillRect(x, 138, 2.6, 42); box(388, 112, 15, 28, 3, '#0a1c2a'); box(384, 108, 23, 7, 3, '#d9a550'); g.fillStyle = '#d9a550'; g.beginPath(); g.ellipse(352, 138, 11, 9, 0, Math.PI, 0); g.fill();
  box(318, 178, 108, 8, 2, '#a5352b'); for (const x of [336, 362, 388]) { disc(x, 184, 10, '#060f19'); disc(x, 184, 7, '#1c4456'); disc(x, 184, 2.4, '#d9a550'); }
  // 앞을 비추는 등과 증기
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = fade(418, 0, 480, 0, '#ffdf9a99', '#ffcf7a11'); g.beginPath(); g.moveTo(418, 150); g.lineTo(480, 122); g.lineTo(480, 190); g.lineTo(418, 158); g.fill(); glow(419, 154, 44, '#ffe0a0cc'); g.restore(); disc(419, 154, 5.5, '#fffbe8');
  for (let i = 0; i < 15; i++) { const k = i / 14, x = 394 - k * 260, y = 102 - Math.sin(k * 1.9) * 46 + at(i, 6) * 10, r = 9 + k * 24; glow(x, y, r * 1.35, `#dfeaf2${Math.round((1 - k) * 105 + 14).toString(16).padStart(2, '0')}`); }
  for (let i = 0; i < 90; i++) disc(at(i, 7) * 480, at(i, 8) * 300, .7 + at(i, 9) ** 3 * 2.4, `rgba(240,247,255,${.35 + at(i, 10) * .5})`);
};
