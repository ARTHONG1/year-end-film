// 고르기 카드: 어두운 탁자 위에 펼친 팝업북. 언덕과 집과 나무가 층층이 서고 종이 달이 뜬다
import { rng } from '../../util.js';
export default (g, w, h) => {
  const T = Math.PI * 2, r = rng(7); g.scale(w / 480, h / 300);
  const fade = (x0, y0, x1, y1, ...c) => { const f = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => f.addColorStop(i / (c.length - 1), v)); return f; };
  const path = p => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  // 오린 종이 한 장: 그림자, 자른 면, 앞면
  const cut = (draw, c, d = 5) => { g.save(); g.shadowColor = 'rgba(12,6,20,.5)'; g.shadowBlur = d * 2.4; g.shadowOffsetX = d; g.shadowOffsetY = d * .7; g.fillStyle = '#fff8ea'; draw(); g.fill(); g.restore(); g.save(); g.translate(1.5, 1.3); g.fillStyle = c; draw(); g.fill(); g.restore(); };
  g.fillStyle = fade(0, 0, 0, 300, '#141226', '#2a2142', '#3a2633'); g.fillRect(0, 0, 480, 300);
  const lamp = g.createRadialGradient(214, 118, 10, 214, 128, 260); lamp.addColorStop(0, '#ffdba6aa'); lamp.addColorStop(.5, '#d58a6a3a'); lamp.addColorStop(1, '#00000000'); g.fillStyle = lamp; g.fillRect(0, 0, 480, 300);
  // 책
  g.fillStyle = '#0007'; g.beginPath(); g.ellipse(246, 270, 226, 20, 0, 0, T); g.fill();
  path([[20, 266], [70, 196], [410, 196], [460, 266], [456, 276], [24, 276]]); g.fillStyle = '#8f2f33'; g.fill();
  for (const s of [-1, 1]) { path([[240, 200], [240 + s * 162, 194], [240 + s * 208, 260], [240, 268]]); g.fillStyle = fade(240, 0, 240 + s * 208, 0, '#b99f86', '#f4e6d0', '#fff6e4'); g.fill(); path([[240, 268], [240 + s * 208, 260], [240 + s * 208, 266], [240, 275]]); g.fillStyle = '#d8c4a6'; g.fill(); }
  // 달과 구름
  cut(() => { g.beginPath(); g.arc(330, 64, 31, 0, T); }, '#ffe0a0', 6);
  const cloud = (x, y, k) => cut(() => { g.beginPath(); g.moveTo(x - 34 * k, y); g.arc(x - 24 * k, y - 9 * k, 10 * k, 2.2, 4.9); g.arc(x - 4 * k, y - 18 * k, 16 * k, 3.6, 6); g.arc(x + 20 * k, y - 10 * k, 11 * k, 4.4, 7.6); g.closePath(); }, '#f7ede4', 4); cloud(364, 88, 1); cloud(104, 66, 1.15);
  // 뒤에서 앞으로 선 언덕
  const hill = (y, a, f, q, c) => cut(() => { g.beginPath(); g.moveTo(72, 226); for (let x = 72; x <= 408; x += 6) g.lineTo(x, y - a * Math.sin(x * f + q) - a * .5 * Math.sin(x * f * 2.3 + q)); g.lineTo(408, 226); g.closePath(); }, c);
  hill(150, 17, .02, 0, '#5a6f9c'); hill(172, 14, .024, 2, '#7f9f9a');
  const pine = (x, y, k, c) => cut(() => { g.beginPath(); for (let i = 0; i < 3; i++) { const b = y - i * 15 * k, a = (17 - i * 4) * k; g.moveTo(x - a, b); g.lineTo(x + a, b); g.lineTo(x, b - 25 * k); g.closePath(); } }, c, 4);
  pine(112, 214, 1.25, '#3f6f62'); pine(146, 222, .95, '#578a74'); pine(382, 216, 1.15, '#3f6f62');
  const house = (x, y, a, b, wall, roof) => { cut(() => { g.beginPath(); g.rect(x, y - b, a, b); }, wall); cut(() => path([[x - 6, y - b], [x + a / 2, y - b - a * .5], [x + a + 6, y - b]]), roof, 4); for (let j = 0; j * 21 < b - 18; j++) for (let i = 0; i * 17 < a - 14; i++) { g.fillStyle = r() < .8 ? '#ffd27d' : '#a98e86'; g.fillRect(x + 7 + i * 17, y - b + 9 + j * 21, 9, 12); } };
  house(176, 226, 44, 62, '#f3dcc0', '#c4533d'); house(288, 228, 40, 48, '#f6e6d2', '#3e5f86'); house(226, 236, 54, 88, '#fbeedb', '#d98a3a'); pine(330, 236, 1, '#6d9c7c');
  // 접힌 앞쪽의 꽃과 끈
  for (const [x, y, s, c] of [[86, 240, 9, '#e58f8a'], [108, 250, 7, '#f3bd6b'], [372, 247, 9, '#e58f8a'], [398, 239, 7, '#f7e3d6'], [184, 250, 7, '#f3bd6b']]) { cut(() => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * T; g.moveTo(x + Math.cos(a) * s * .6, y + Math.sin(a) * s * .6); g.arc(x + Math.cos(a) * s * .6, y + Math.sin(a) * s * .6, s * .52, 0, T); } }, c, 2.5); g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(x + 1.5, y + 1.3, s * .3, 0, T); g.fill(); }
  for (let i = 0; i < 16; i++) { const x = r() * 480, y = r() * 130, s = 1 + r() * 1.6; g.fillStyle = `rgba(255,232,190,${.25 + r() * .5})`; g.beginPath(); g.arc(x, y, s, 0, T); g.fill(); }
};
