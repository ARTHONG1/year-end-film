import { recess } from './recess.js';
export default function popup(K) {
  recess(K, 'popup');
  const { S, N, BEAT, BAR, DURATION, rng, lerp, whoosh, hum, toll, boom, tone, burst, rev, sfx, gain, filt, play } = K, r = rng(77), B = BEAT;
  // ---- 효과음 ----
  /** 종이가 접히며 스치는 소리. 결이 거친 잡음 알갱이를 촘촘히 뿌린다 */
  const rustle = (a, z, v, n = Math.ceil((z - a) * 42)) => { for (let i = 0; i < n; i++) { const u = (i + r()) / n, w = Math.sin(Math.PI * Math.min(1, u * 1.08)); burst(lerp(a, z, u), 1700 + r() * 5200, .8 + r() * 1.4, v * w * (.4 + r() * .8), .02 + r() * .045); } };
  /** 접힌 종이가 펴지며 딱 서는 소리: 스침, 접힌 선이 튕기는 딱, 두꺼운 종이의 통 */
  const pop = (t, v = 1, f = 1) => { rustle(t - .2, t, .07 * v, 9); burst(t, 2600 * f, 1.8, .34 * v, .03); burst(t + .006, 900 * f, 2.4, .26 * v, .06); tone(t, 330 * f, 170 * f, .13 * v, .09, sfx, 'triangle'); burst(t, 2200, .8, .05 * v, .22, rev); };
  /** 큰 책장 한 장이 넘어간다 */
  const turn = (t, v = 1) => { whoosh(t - .5, t + .16, .11 * v, 380, 4200); rustle(t - .46, t + .3, .055 * v); whoosh(t + .1, t + .58, .06 * v, 3400, 500); burst(t + .56, 480, .7, .26 * v, .12, sfx, 'lowpass'); burst(t + .56, 2400, .9, .09 * v, .07); };
  /** 나무 톱니가 한 칸 걸리는 소리 */
  const tick = (t, v = 1, f = 1) => { burst(t, 3400 * f, 5, .20 * v, .014); tone(t, 1250 * f, 900 * f, .035 * v, .03, sfx, 'triangle'); };
  for (const id of ['title', 'strip', 'darkroom', 'table', 'line', 'letter', 'finale']) turn(S[id], id === 'finale' ? .7 : 1);
  // 천 표지가 열리고 첫 사진과 풍경이 선다
  { const [a, z, T0] = TALL ? [.3, 1.7, 1.875] : [.9, 3.2, 3.75]; for (let i = 0; i < 7; i++) tick(.12 + i * a / 8, .5, .8); whoosh(a, z, .08, 240, 1500); rustle(a + .1, z, .035); burst(z, 300, .7, .42, .16, sfx, 'lowpass'); tone(z, 130, 62, .22, .2, sfx); for (const [d, v] of [[-1, .55], [-.5, .5], [0, 1], [.5, .5], [1, .5], [1.25, .35], [1.5, .35]]) pop(T0 + d * B, v, d ? 1.15 + d * .1 : .8); }
  // 부챗살, 사진, 제목 글자, 이름표
  rustle(S.title + 1.5 * B - .7, S.title + 1.5 * B, .06); pop(S.title + 1.5 * B, .5, .9); pop(S.title + 2 * B, .8, .8); pop(S.title + 2.5 * B, .45); for (let i = 0; i < 4; i++) pop(S.title + (3 + i / 2) * B, .85, .9 + i * .09); pop(S.title + 6 * B, .6, 1.2); for (const q of [6.5, 7]) pop(S.title + q * B, .4, 1.4);
  for (const q of TALL ? [1, 1.5, 2, 2.5, 3.5, 4] : [2, 3, 5, 6, 8]) { rustle(S.strip + q * B - .45, S.strip + q * B, .07); pop(S.strip + q * B, .8, .85); } // 병풍 한 폭
  // 손잡이를 당기면 톱니가 돌고 살이 뒤집힌다
  { const q = TALL ? [2, 2.5, 3, 3.5] : [3, 4, 5, 6], D = S.darkroom; q.forEach((b, j) => { const t = D + b * B; for (let i = 0; i < 6; i++) tick(t - .38 + i * .062, .7, 1 + j * .06); for (let i = 0; i < 3; i++) burst(t - .06 + i * .026, 1900 + i * 500, 2.2, .20, .035); pop(t, .55, .95 + j * .06); }); const [a, z] = TALL ? [4, 5] : [7, 8]; whoosh(D + a * B, D + z * B, .06, 500, 1700); pop(D + (TALL ? 6 : 9) * B, .8, .8); }
  for (const b of [0, 1, 2, 2.5, 3, 4, 5, 6, 8, 8.5, 9, 9.5, 10]) { const t = S.cuts + b * B; if (b) whoosh(t - .15, t + .02, .07, 900, 5200); pop(t, b % 1 ? .8 : 1.1, .85 + (b % 3) * .1); tone(t, 140, 52, .18, .14, sfx); } for (let i = 0; i < 12; i++) tick(S.cuts + 6 * B + .1 + i * .05, .9, 1 + i * .04); // 문 열두 개
  // 집이 서고 덧창이 차례로 열린다
  pop(S.table + .5, 1, .7); (TALL ? [.75, 1.5, 2.25, 3, 3.75, 4.5, 5.5] : [1, 2, 3, 4, 5, 6, 7.5]).forEach((b, i) => { const t = S.table + b * B; for (let j = 0; j < 3; j++) burst(t - .3 + j * .1, 1500 + j * 420, 1.6, .16, .05); pop(t, .75, 1 + i * .04); if (i < 4) tick(t + B * .75, .5, 1.3); });
  hum(S.line, S.letter, .03, 520, 'bandpass', .5); for (let i = TALL ? 2 : 3; i < 8; i++) pop(S.line + (.5 + (i - (TALL ? 1 : 2)) / 2) * B, .55, 1.1 + i * .04); for (let i = 0; i < 10; i++) rustle(S.line + .3 + i * .44, S.line + .5 + i * .44, .018, 5); // 언덕의 바람과 깃발
  // 봉투가 열리고 편지지가 미끄러져 나와 깃펜이 사각거린다
  { const L = S.letter, [s, w0, w1] = TALL ? [.55, .65, 5.5] : [.7, .8, 7.1]; pop(L + .3, .45, .9); whoosh(L + .05, L + s, .07, 1500, 3800); rustle(L + .08, L + s, .05); for (let t = L + w0; t < L + w1; t += .085 + r() * .11) burst(t, 3100 + r() * 2300, 1.3, .045 + r() * .035, .045 + r() * .08); whoosh(L + w1 + .1, L + w1 + .8, .03, 2400, 900); }
  // 셋·둘·하나, 자정에 층층이 펴지는 부채 불꽃, 사진과 인사말
  const F = S.finale, mid = F + BAR; for (const i of [0, 1, 2]) { pop(F + i * B, 1, .8 + i * .1); tone(F + i * B, 784, 782, .13, .18, sfx); } whoosh(F + 1.6, mid + .02, .13, 220, 5200); boom(mid, .8); toll(mid, .13, 196); toll(F + BAR * 3, .08, 196);
  (TALL ? [2.5, 3.125, 3.75, 4.375, 5, 5.625] : [2.5, 3.125, 3.75, 4.375, 5, 5.625, 6.25]).forEach((q, i) => { rustle(F + q, F + q + .5, i ? .06 : .09); if (i) { tone(F + q, 120, 44, .24, .3, sfx); pop(F + q, .5, .9); } for (let j = 0; j < 5; j++) tone(F + q + .1 + j * .06, 1568 * [1, 1.25, 1.5, 2, 2.5][j], 1560 * [1, 1.25, 1.5, 2, 2.5][j], .013, .35, sfx); });
  for (let i = 0; i < 4; i++) pop(mid + .06 + i * B / 4, .5, 1 + i * .1); for (const [q, v] of [[5.3125, .7], [6.5625, .4], [6.875, .4]]) pop(F + q, v, 1.1);
  const air = gain(.005, sfx); play(N, 0, filt('lowpass', 700, .3, air), { loop: true });
}
