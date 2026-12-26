// 팝업북의 음악과 소리: 태엽 오르골과 첼레스타, 통통 튀는 현 뜯기, 나무토막 장단, 가벼운 플루트. 소리는 종이가 서고 넘어가는 순간에 맞춘다
import { barsOf } from './score.js';

// 사장조. [바탕음, 받침 화음, 오르골이 도는 여덟 음]
const CH = {
  G: [43, [59, 62, 67], [67, 74, 71, 74, 79, 74, 71, 74]], C: [48, [60, 64, 67], [67, 72, 76, 72, 79, 76, 72, 76]], D: [50, [57, 62, 66], [66, 69, 74, 69, 78, 74, 69, 74]], Em: [40, [59, 64, 67], [67, 71, 76, 71, 79, 76, 71, 76]],
  Am: [45, [60, 64, 69], [69, 72, 76, 72, 81, 76, 72, 76]], Bm: [47, [59, 62, 66], [66, 71, 74, 71, 78, 74, 71, 74]], Ds: [50, [57, 62, 67], [67, 69, 74, 69, 79, 74, 69, 74]],
};
// 가락 [박, 길이, 음]
const M = {
  a: [[0, .5, 74], [.5, .5, 79], [1, 1, 83], [2, .5, 81], [2.5, .5, 79], [3, 1, 76]], b: [[0, .5, 74], [.5, .5, 76], [1, 1, 79], [2, 2, 81]], c: [[0, .5, 76], [.5, .5, 79], [1, 1, 84], [2, .5, 83], [2.5, .5, 81], [3, 1, 79]], d: [[0, 1, 78], [1, .5, 81], [1.5, .5, 79], [2, 2, 74]],
  e: [[0, 1.5, 83], [1.5, .5, 81], [2, 1, 79], [3, 1, 76]], f: [[0, 1, 72], [1, 1, 76], [2, 1.5, 81], [3.5, .5, 79]], g: [[0, 1, 79], [1, 1, 81], [2, 2, 78]], h: [[0, .5, 86], [.5, .5, 83], [1, 1, 79], [2, .5, 81], [2.5, .5, 83], [3, 1, 81]], z: [[0, 3, 79]], up: [[2, .5, 74], [2.5, .5, 76], [3, .5, 78], [3.5, .5, 81]], no: [],
};
// 장면마다 [화음:가락 …, 세기]. 세기 0 태엽 오르골만, 1 받침과 현, 2 나무토막 장단, 3 가득
const PLAN = {
  camera: [TALL ? 'G:a Ds:up' : 'G:a C:c Ds:up', 0], title: ['G:a Em:e', 2], strip: [TALL ? 'C:c D:d' : 'C:c G:a D:d', 2], darkroom: [TALL ? 'Am:f Ds:g' : 'Em:e Am:f Ds:g', 1], cuts: ['G:h C:c D:b', 3],
  table: [TALL ? 'Em:e D:d' : 'Em:e C:c D:d', 2], line: ['Am:f Ds:g', 2], letter: [TALL ? 'G:a C:f Ds:g' : 'G:a Bm:e C:f Ds:g', 1], finale: ['Ds:no G:h C:c G:z', 3],
};

export default K => {
  const { S, N, BEAT, BAR, DURATION, rng, lerp, bell, pluck, mallet, flute, pad, bass, kick, hat, sleigh, crash, whoosh, hum, toll, boom, tone, burst, rev, sfx, gain, filt, play } = K, r = rng(77), B = BEAT;
  // ---- 음악 ----
  /** 오르골 빗살 한 개: 맑은 종소리에 짧은 나무 울림을 얹는다 */
  const box = (t, m, v) => { bell(t, m, v); mallet(t, m, v * .55); };
  for (const [id, [plan, lv]] of Object.entries(PLAN)) { const [b0] = barsOf(id); plan.split(' ').forEach((x, i) => {
    const [ch, mo] = x.split(':'), [root, notes, arp] = CH[ch], t = (b0 + i) * BAR, fin = id === 'finale', count = fin && !i, last = fin && i === 3, L = count ? 0 : lv, soft = id === 'letter';
    if (!count) arp.forEach((m, j) => { if (!last || j < 5) box(t + j * B / 2 * (last ? 1.15 : 1), m + (L ? 0 : 12), (j % 4 ? .030 : .046) * (soft ? .8 : L ? 1 : 1.25) * lerp(.85, 1.15, r())); });
    if (L || count) pad(t, BAR, notes, count ? .016 : lerp(.007, .015, L / 3), { f0: 500 + L * 120, f1: count ? 2400 : 900 + L * 350, type: 'triangle', atk: .8 });
    for (const [b, len, m] of M[mo]) { const u = t + b * B; box(u, m + 12, L ? .075 : .085); if (L) flute(u, m, soft ? .026 : L > 2 ? .046 : .036, len * B * .92); if (L > 2) pluck(u, m, .07, .7); }
    if (L) { pluck(t, root, .30, 1.6); pluck(t + B * 2, root + (ch === 'D' || ch === 'Ds' ? -5 : 7), .22, 1.3); bass(t, root - (root > 45 ? 12 : 0), .11, B * 1.6, 'sine'); }
    if (L && !last) for (const q of L > 1 ? [1, 1.5, 3, 3.5] : [1, 3]) notes.forEach((m, j) => pluck(t + q * B + j * .012, m, (q % 1 ? .045 : .085) * (soft ? .7 : 1), .5));
    if (L > 1 && !last) { for (const [q, m, v] of [[0, 79, .07], [.75, 86, .035], [1.5, 86, .05], [2, 79, .06], [3, 86, .05], [3.5, 91, .035]]) mallet(t + q * B, m + 5, v); kick(t, L > 2 ? .34 : .2); kick(t + B * 2, L > 2 ? .28 : .14); }
    if (L > 2 && !last) for (let j = 0; j < 8; j++) { sleigh(t + j * B / 2, j % 2 ? .022 : .038); hat(t + (j + .5) * B / 2, .010); }
    if (last) notes.concat(notes[0] + 24, notes[2] + 24).forEach((m, j) => pluck(t + j * .07, m, .16, 2.4));
  }); }
  crash(S.title, .05); crash(S.cuts, .08); crash(S.finale + BAR, .13);
  for (let j = 0; j < 8; j++) mallet(S.cuts - B * (1 - j / 8), 74 + j * 2, .025 + j * .006); // 책장이 넘어가기 직전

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
};
