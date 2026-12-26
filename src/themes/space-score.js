// 우주여행의 음악과 소리: 넓은 패드와 종소리 아르페지오, 느리고 묵직한 북. 다섯 음 위로 뛰어올랐다가 내려앉는 새 가락이 여행 내내 돌아온다
import { barsOf } from './score.js';
import { flyby } from './space-parts.js';

// 바탕음, 패드, 아르페지오
const CH = {
  D: [38, [57, 62, 66, 69], [62, 69, 74, 76, 78, 76, 74, 69]], Bm: [35, [59, 62, 66, 69], [59, 66, 71, 74, 78, 74, 71, 66]], G: [43, [55, 62, 66, 71], [62, 67, 71, 74, 78, 74, 71, 67]],
  A: [45, [57, 61, 64, 71], [61, 64, 69, 71, 76, 71, 69, 64]], As: [45, [57, 62, 64, 69], [62, 64, 69, 74, 76, 74, 69, 64]], Em: [40, [55, 62, 64, 71], [64, 67, 71, 74, 79, 74, 71, 67]],
};
// 가락 [박, 길이, 음]
const M = {
  a: [[0, 1.5, 74], [1.5, .5, 81], [2, 2, 78]], b: [[0, 1.5, 76], [1.5, .5, 83], [2, 2, 81]], c: [[0, 1, 78], [1, 1, 83], [2, 1.5, 81], [3.5, .5, 78]], d: [[0, 1.5, 79], [1.5, .5, 78], [2, 2, 74]],
  e: [[0, 1, 76], [1, 1, 78], [2, 2, 79]], f: [[0, 1.5, 81], [1.5, .5, 86], [2, 2, 85]], g: [[0, 3, 76]], z: [[0, 4, 86]], up: [[2, 1, 69], [3, 1, 73]], no: [],
};
// 장면마다 [화음:가락 …, 세기]. 세기 0 패드만, 1 아르페지오와 피아노, 2 느린 북, 3 가득
const PLAN = {
  camera: [TALL ? 'D:no As:up' : 'D:no G:no As:up', 0], title: ['D:a A:b', 2], strip: [TALL ? 'Bm:c G:d' : 'Bm:c G:d A:b', 2], darkroom: [TALL ? 'Em:e As:g' : 'Em:e G:d As:g', 1], cuts: ['D:a A:b Bm:f', 3],
  table: [TALL ? 'G:d A:b' : 'G:d D:a A:b', 2], line: ['Em:e As:g', 2], letter: [TALL ? 'D:a Bm:c As:g' : 'D:a Bm:c G:d As:g', 1], finale: ['As:no D:a G:d D:z', 3],
};

export default K => {
  const { S, N, BEAT, BAR, DURATION, rng, lerp, piano, bell, pad, bass, kick, snare, hat, crash, flute, whoosh, hum, toll, boom, tone, burst, rev, sfx, gain, filt, play } = K, r = rng(64);
  // ---- 음악 ----
  for (const [id, [plan, lv]] of Object.entries(PLAN)) { const [b0] = barsOf(id); plan.split(' ').forEach((x, i) => {
    const [ch, mo] = x.split(':'), [root, notes, arp] = CH[ch], t = (b0 + i) * BAR, count = id === 'finale' && !i, last = id === 'finale' && i === 3, L = count ? 0 : lv, soft = id === 'letter';
    pad(t, BAR, notes, lerp(.020, .030, L / 3), { f0: 420 + L * 160, f1: count ? 2600 : 800 + L * 420, atk: 1 }); pad(t, BAR, [notes[0] + 12, notes[2] + 12], .009, { f0: 1200, f1: 2400, type: 'triangle', atk: 1.2 });
    bass(t, root, L ? .20 : .13, BAR * .98, 'sine'); if (L > 1 && !last) { bass(t + BEAT * 1.5, root + 12, .10, BEAT * .5); bass(t + BEAT * 2, root, .16, BEAT * 1.9, 'sine'); }
    if (L && !last) for (let j = 0; j < 8; j++) bell(t + j * BEAT / 2, arp[j] + 12, (j % 4 ? .017 : .026) * (soft ? .7 : 1) * lerp(.85, 1.15, r())); else for (const [q, j] of last ? [[0, 0], [.5, 2], [1, 3], [1.5, 4]] : [[1, 4], [2.5, 2]]) bell(t + q * BEAT, arp[j] + 12, .026);
    for (const [b, len, m] of M[mo]) { piano(t + b * BEAT, m, soft ? .30 : L > 2 ? .34 : .27); if (len > 1) piano(t + b * BEAT, m - 12, .11); if (L > 2) { flute(t + b * BEAT, m, .030, len * BEAT * .95); piano(t + b * BEAT, m + 12, .10); } }
    if (L) { piano(t, root + 12, .16); piano(t + BEAT * 2, notes[1], .10); }
    if (L > 1 && !last) { kick(t, .5); kick(t + BEAT * 2.5, .28); snare(t + BEAT * 2, L > 2 ? .15 : .08); for (let j = 1; j < 8; j += L > 2 ? 1 : 2) hat(t + j * BEAT / 2, j % 2 ? .020 : .012); } if (L > 2 && !last) { kick(t + BEAT, .26); kick(t + BEAT * 3, .3); snare(t + BEAT * 3.75, .06); }
  }); }
  crash(S.title, .10); crash(S.cuts, .12); crash(S.finale + BAR, .16);
  for (let i = 0; i < 8; i++) snare(S.cuts - BEAT * (1 - i / 8), .02 + i * .009); // 도약 직전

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
};
