import { recess } from './recess.js';
import { flyby } from './space-parts.js';
export default function space(K) {
  recess(K, 'space');
  const { S, N, BEAT, BAR, DURATION, rng, lerp, whoosh, hum, toll, boom, tone, burst, rev, sfx, gain, filt, play } = K, r = rng(64);
  // ---- 효과음 ----
  const kS = TALL ? 1.7 : 1, thump = (t, v) => { tone(t, 150, 38, .5 * v, .3, sfx); burst(t, 1800, .7, .20 * v, .09); burst(t, 3200, .6, .10 * v, .4, rev); };
  /** 유리알 같은 반짝임 한 알 */
  const spark = (t, f, v, len = .22) => { tone(t, f, f * .998, v, len, sfx); tone(t, f * 2.76, f * 2.75, v * .25, len * .4, sfx); };
  /** 지지직거리는 짧은 교신음 */
  const radio = (t, v = 1) => { burst(t, 2100, 1.6, .06 * v, .16); [1320, 1760, 1320].forEach((f, i) => tone(t + .05 + i * .085, f, f, .028 * v, .06, sfx)); burst(t + .34, 2600, 2, .04 * v, .07); };
  hum(0, S.title, .16, 120); hum(0, S.title, .012, 900, 'bandpass', 3); radio(.5); radio(TALL ? 2.1 : 3.4, .8); for (let i = 0; i < 9; i++) spark((.9 + i * .42) / kS, [1175, 1480, 1760, 2217, 2349][i * 2 % 5], .012 + i * .0012, .5); whoosh(5.4 / kS, S.title + .05, .16, 160, 5200);
  boom(S.title, .55); hum(S.title, S.strip, .10, 90); whoosh(S.title + .9, S.title + 1.7, .035, 5200, 1400); whoosh(S.title + 3.1, S.title + 3.9, .03, 5200, 1500);
  const warp = t => { whoosh(t - .55, t + .12, .15, 220, 7000); whoosh(t, t + .7, .07, 3800, 260); tone(t, 88, 34, .30, .5, sfx); }; for (const id of ['strip', 'darkroom', 'cuts', 'line', 'letter', 'finale']) warp(S[id]);
  for (let t = .3, j = Math.ceil(flyby(.3)); t < S.darkroom - S.strip - .4; t += 1 / 48) if (flyby(t) >= j) { whoosh(S.strip + t - .28, S.strip + t + .3, .06, 900, 300); spark(S.strip + t, 880 * 2 ** ([0, 2, 7, 9, 12, 14, 19][j % 7] / 12), .022, .5); j++; } // 사진 곁을 지날 때
  const kD = TALL ? 4 / 3 : 1; for (const i of [0, 1]) { const a = S.darkroom + (.1 + i * 2.25) / kD, z = S.darkroom + (2.5 + i * 2.5) / kD; for (let j = 0; j < 46; j++) { const u = Math.sqrt(r()); spark(lerp(a, z, u), lerp(900, 3600, u) * lerp(.8, 1.25, r()), .003 + u * .006, .09); } whoosh(a + (z - a) * .4, z, .06, 700, 5200); for (const [m, d] of [[86, 0], [90, .05], [93, .1]]) spark(z + d, 440 * 2 ** ((m - 69) / 12), .032, 1.1); tone(z, 120, 46, .22, .35, sfx); } // 별가루가 모여 사진이 되는 순간
  for (const b of [0, 1, 2, 2.5, 3, 4, 5, 6, 8, 8.5, 9, 9.5, 10]) { thump(S.cuts + b * BEAT, b % 1 ? .6 : b ? .75 : 1); if (b) whoosh(S.cuts + b * BEAT - .16, S.cuts + b * BEAT + .03, .06, 900, 6000); } for (let i = 0; i < 12; i++) spark(S.cuts + 6 * BEAT + i * .042, 1200 + i * 130, .014, .12);
  boom(S.table, .3); [74, 76, 78, 81, 83, 86, 90].forEach((m, i) => { const t = S.table + i * BEAT * (TALL ? .75 : 1), f = 440 * 2 ** ((m - 69) / 12); spark(t, f, .06, 1.2); spark(t + .01, f * 2, .02, .7); tone(t, 105, 52, .14, .16, sfx); if (i < 6) whoosh(t + .12, t + BEAT * .72, .018, 2600, 5200); }); // 별이 하나씩 켜지고 선이 이어진다
  hum(S.line, S.letter, .055, 620, 'bandpass', .5); hum(S.line + .2, S.letter, .02, 3400, 'bandpass', .6); for (let i = 0; i < 40; i++) spark(S.line + .3 + r() * 4.2, 2000 + r() * 2600, .004 + r() * .006, .1);
  const [w0, w1] = TALL ? [.4, 5.5] : [.5, 7.1]; hum(S.letter, S.finale, .06, 110); for (let t = S.letter + w0; t < S.letter + w1; t += .09 + r() * .12) { const d = .05 + r() * .09; burst(t, 3600 + r() * 2200, 1.4, .020 + r() * .02, d); if (r() < .3) spark(t, 1760 + r() * 1800, .006, .14); } spark(S.letter + w1 + .1, 1760, .03, 1.2); radio(S.letter + w1 + .6, .5); // 빛으로 쓰는 글씨
  // 셋·둘·하나, 궤도가 닫히는 자정, 새해로 모이는 별가루
  const F = S.finale, mid = F + BAR; for (const i of [0, 1, 2]) { tone(F + i * BEAT, 988, 986, .15, .16, sfx); spark(F + i * BEAT, 1976, .03, .4); tone(F + i * BEAT, 90, 48, .3, .22, sfx); } whoosh(F + 1.5, mid + .02, .16, 180, 7000); boom(mid, 1); toll(mid, .16, 146.83); toll(F + BAR * 3, .10, 146.83);
  for (let i = 0; i < 60; i++) { const u = r(); spark(mid + u * 1.15, lerp(1100, 3500, u) * lerp(.8, 1.2, r()), .004 + u * .006, .12); } for (const t of [3.75, 4.375, 5, 6.25, 7.5]) { whoosh(F + t, F + t + .8, .035, 5200, 1300); spark(F + t, 2349, .02, .6); } whoosh(F + 4.3, F + 5.2, .07, 400, 3600); hum(mid, DURATION - .8, .09, 90);
  const air = gain(.007, sfx); play(N, 0, filt('lowpass', 900, .3, air), { loop: true });
}
