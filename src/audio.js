import { BEAT, BAR, SCENES, DURATION, rng, lerp } from './util.js';

// 음원 파일 없이 전부 합성한다. 피아노·스트링·베이스·드럼·셔터·필름 소리.
const SR = 48000, hz = m => 440 * 2 ** ((m - 69) / 12);

function pianoNote(ac, m) { // 배음별 감쇠와 약한 비조화성을 가진 피아노
  const f0 = hz(m), len = Math.floor(SR * lerp(4.6, 2.4, (m - 36) / 60)), b = ac.createBuffer(2, len, SR), r = rng(m * 13);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let n = 1; n <= 14; n++) {
      const f = f0 * n * Math.sqrt(1 + .00035 * n * n) * (1 + (ch ? 1 : -1) * .00035); if (f > 11000) break;
      const w = 2 * Math.PI * f / SR, k = 2 * Math.cos(w), ph = r() * 6.28, amp = Math.exp(-n * .52) * (n === 1 ? 1 : .9) * (Math.abs(Math.sin(n * Math.PI / 7.3)) * .8 + .2);
      const d1 = Math.exp(-(1.1 + n * .75 + m * .012) / SR), d2 = Math.exp(-(.45 + n * .3) / SR); let s1 = Math.sin(ph - w), s2 = Math.sin(ph - 2 * w), e1 = amp * .72, e2 = amp * .28;
      for (let i = 0; i < len; i++) { const s = k * s1 - s2; s2 = s1; s1 = s; d[i] += s * (e1 + e2); e1 *= d1; e2 *= d2; }
    }
    let lp = 0; for (let i = 0; i < 1400; i++) { lp += ((r() * 2 - 1) - lp) * .12; d[i] += lp * .22 * Math.exp(-i / 260); } // 해머
    for (let i = 0; i < 130; i++) d[i] *= i / 130; for (let i = 0; i < 6000; i++) d[len - 1 - i] *= i / 6000;
  }
  return b;
}
function noiseBuf(ac, sec, seed = 1) { const b = ac.createBuffer(1, SR * sec | 0, SR), d = b.getChannelData(0), r = rng(seed); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return b; }
function impulse(ac, sec) { const b = ac.createBuffer(2, SR * sec | 0, SR); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), r = rng(90 + c); let lp = 0; for (let i = 0; i < d.length; i++) { const k = i / d.length; lp += ((r() * 2 - 1) - lp) * lerp(.7, .12, k); d[i] = lp * Math.exp(-k * 6.2) * Math.min(1, i / 900); } } return b; }

// D장조. 뒤쪽 일곱 마디(편지 끝, 카운트다운, 새해)는 두 판이 똑같이 전래 선율 '올드 랭 사인'으로 끝난다
const CH = { G: [43, [59, 62, 67, 69]], A: [45, [57, 61, 64, 69]], Fs: [42, [57, 61, 64, 66]], Bm: [47, [59, 62, 66, 69]], D: [38, [57, 62, 66, 69]], Em: [40, [59, 62, 64, 67]], Asus: [45, [57, 62, 64, 69]] };
// [박, 길이, 음]. L1~L5는 올드 랭 사인(전래 민요), A~E는 새로 지은 가락
const M = {
  L1: [[0, 1.5, 74], [1.5, .5, 74], [2, 1, 74], [3, 1, 78]], L2: [[0, 1.5, 76], [1.5, .5, 74], [2, 1, 76], [3, 1, 78]], L3: [[0, 1.5, 74], [1.5, .5, 74], [2, 1, 78], [3, 1, 81]], L4: [[0, 3, 83]], L5: [[0, 1.5, 81], [1.5, .5, 78], [2, 1, 78], [3, 1, 74]],
  A: [[0, 1, 81], [1, .5, 78], [1.5, 1.5, 76], [3, 1, 78]], B: [[0, 1.5, 76], [1.5, .5, 73], [2, 2, 81]], C: [[0, 1, 83], [1, .5, 81], [1.5, 1.5, 78], [3, 1, 74]], D: [[0, 2, 79], [2, 1, 78], [3, 1, 76]], E: [[0, 1.5, 76], [1.5, .5, 78], [2, 2, 79]], up: [[3, 1, 69]], no: [],
};
const ARR = (TALL ? 'D:L1 A:L2 D:L3 G:L4 D:A A:B G:no Asus:up D:A A:B Bm:C G:D Asus:E Em:E Asus:up D:L1 A:L2 D:L3 G:L4 D:L5 A:L2 D:no'
  : 'D:L1 A:L2 D:L3 G:L4 Asus:up D:A A:B Bm:C G:no Em:no Asus:up D:A A:B Bm:C G:D D:A Asus:E Em:E G:D Asus:up D:L1 A:L2 D:L3 G:L4 D:L5 A:L2 D:no').split(' ').map(x => x.split(':'));
const SONG = ARR.map(x => x[0]);

// score: 컨셉이 가진 음악과 효과음. 없으면 필름 컨셉의 것을 쓴다
export async function renderAudio({ synth = true, score } = {}) {
  const ac = new OfflineAudioContext(2, Math.ceil(DURATION * SR), SR), S = Object.fromEntries(SCENES.map(s => [s.id, s.start]));
  const master = ac.createDynamicsCompressor(); master.threshold.value = -13; master.ratio.value = 3; master.attack.value = .008; master.release.value = .22;
  const out = ac.createGain(); out.gain.value = .92; out.gain.setValueAtTime(.92, DURATION - 1.6); out.gain.linearRampToValueAtTime(0, DURATION - .05); master.connect(out).connect(ac.destination);
  const mus = ac.createGain(), sfx = ac.createGain(), rev = ac.createConvolver(), wet = ac.createGain(); rev.buffer = impulse(ac, 3.2); wet.gain.value = .55; rev.connect(wet).connect(master); mus.connect(master); sfx.connect(master);
  const N = noiseBuf(ac, 4, 3), later = [], at = (t, f) => { later.push([Math.max(0, t), f]); }; // 소리는 울리기 직전에 만든다
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filt = (type, f, q, to) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; x.connect(to); return x; };
  const play = (buf, t, to, { rate = 1, off = 0, dur, loop } = {}) => { if (t < 0) { off -= t; t = 0; } const s = ac.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s.loop = !!loop; s.connect(to); dur ? s.start(t, off, dur) : s.start(t, off); return s; };
  const burst = (t, f, q, v, dec, to = sfx, type = 'bandpass') => { if (t < 0) return; at(t, () => { const g = gain(0, to); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + dec); play(N, t, filt(type, f, q, g), { off: (t * 1.37) % 3, dur: dec + .02 }); }); };
  const tone = (t, f0, f1, v, dec, to, type = 'sine') => at(t, () => { const o = ac.createOscillator(), g = gain(0, to); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dec * .5); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + dec); o.connect(g); o.start(t); o.stop(t + dec + .02); });

  if (score) score(kit({ ac, S, synth, mus, sfx, rev, N, at, gain, filt, play, burst, tone }));
  else { if (synth) {
    const cache = {}, r = rng(42), tone1 = filt('lowpass', 5200, .4, mus), send = gain(.5, rev);
    const piano = (t, m, v) => { if (t >= DURATION) return; const vv = v * lerp(.9, 1.1, r()), dt = (r() - .5) * .012; at(t - .02, () => { const g = gain(vv, tone1), p = ac.createStereoPanner(); p.pan.value = (m - 64) / 60; p.connect(g); g.connect(send); play(cache[m] ??= pianoNote(ac, m), Math.max(0, t + dt), p); }); };
    const bell = (t, m, v) => at(t, () => { for (const [k, a, d] of [[1, 1, 1.9], [3.01, .22, .7], [5.4, .1, .28]]) { const o = ac.createOscillator(), g = gain(0, mus), w = gain(.5, rev); o.frequency.value = hz(m) * k; g.connect(w); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .004); g.gain.exponentialRampToValueAtTime(.0002, t + d); o.connect(g); o.start(t); o.stop(Math.min(DURATION, t + d)); } });
    const COUNTBAR = Math.round(S.finale / BAR);
    const on = (b, ...ids) => ids.some(id => { const s = SCENES.find(x => x.id === id); return b * BAR >= s.start && b * BAR < s.end; }), full = b => b < SONG.length - 1 && b !== COUNTBAR && on(b, 'strip', 'cuts', 'table', 'line', 'finale'), soft = b => b === COUNTBAR || on(b, 'camera', 'darkroom', 'letter'), late = b => b * BAR >= S.cuts;
    SONG.forEach((name, b) => {
      const t = b * BAR, [bass, v] = CH[name], F = full(b), last = b === SONG.length - 1;
      piano(t, bass, F ? .34 : .26); if (F) piano(t, bass - 12 < 28 ? bass : bass - 12, .2);
      if (last) { [50, 57, 62, 66, 74].forEach((m, i) => piano(t + i * .09, m, .2)); }
      else { const pat = F ? [0, 2, 1, 3, 2, 1, 3, 2] : [0, 1, 2, 3]; pat.forEach((k, i) => piano(t + i * BAR / pat.length, v[k], (F ? .15 : .17) * (i % 2 ? .8 : 1))); }
      for (const [q, , m] of M[ARR[b][1]]) { const u = t + q * BEAT, box = on(b, 'camera', 'title'); if (box) bell(u, m + 12, .1); else { piano(u, m, soft(b) ? .25 : .3); if (F && late(b)) piano(u, m + 12, .1); if (b >= COUNTBAR - 3) bell(u, m + 12, .05); } }
      if (last) [74, 78, 81, 86, 90].forEach((m, i) => bell(t + .3 + i * .16, m, .06));
      if (F) for (let e = 0; e < 8; e++) for (const f of [6200, 8300]) burst(t + e * BEAT / 2, f, 9, e % 2 ? .05 : .085, .075, mus); // 썰매방울
      // 스트링 패드: 살짝 어긋난 톱니파 + 저역 필터
      const lv = F ? .021 : b < 1 ? .008 : .013; at(t, () => { const pf = filt('lowpass', F ? 1900 : 900, .3, mus), ps = gain(.8, rev); pf.connect(ps); pf.frequency.setValueAtTime(F ? 1300 : 600, t); pf.frequency.linearRampToValueAtTime(F ? 2300 : 1000, t + BAR);
      for (const m of [bass + 12, ...v]) for (const [det, pan] of [[-8, -.7], [7, .7]]) { const o = ac.createOscillator(), g = gain(0, pf), p = ac.createStereoPanner(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det + r() * 3; p.pan.value = pan; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + .7); g.gain.setValueAtTime(lv, t + BAR - .1); g.gain.linearRampToValueAtTime(0, Math.min(DURATION, t + BAR + .75)); o.connect(p).connect(g); o.start(t); o.stop(Math.min(DURATION, t + BAR + .8)); } });
      if (F) {
        for (let q = 0; q < 4; q++) { const bt = t + q * BEAT; at(bt, () => { const o = ac.createOscillator(), g = gain(0, mus); o.type = 'triangle'; o.frequency.value = hz(bass < 40 ? bass : bass - 12); g.gain.setValueAtTime(0, bt); g.gain.linearRampToValueAtTime(q % 2 ? .12 : .2, bt + .02); g.gain.exponentialRampToValueAtTime(.001, bt + BEAT * .95); o.connect(g); o.start(bt); o.stop(bt + BEAT); });
          if (q % 2 === 0) { tone(bt, 128, 44, .5, .32, mus); burst(bt, 2400, 1, .05, .02, mus); if (late(b) && q === 2) tone(bt + BEAT * .5, 120, 44, .28, .24, mus); } else { burst(bt, 1900, .7, .22, .17, mus); burst(bt, 1900, .7, .12, .3, rev); tone(bt, 210, 160, .11, .12, mus, 'triangle'); }
          for (let e = 0; e < 4; e++) burst(bt + e * BEAT / 4, 9000, .8, (e === 2 ? .055 : e ? .02 : .034), e === 2 ? .09 : .035, mus, 'highpass'); }
      }
    });
    for (const t of [S.strip, S.cuts, S.table, S.finale + BAR]) { burst(t, 5200, .3, .16, 2.1, mus, 'highpass'); burst(t, 5200, .3, .1, 1.4, rev, 'highpass'); }
    for (const t1 of [S.strip, S.cuts, S.finale + BAR]) { const t0 = t1 - BAR * .9, g = gain(0, mus), f = filt('bandpass', 500, .8, g); f.frequency.setValueAtTime(400, t0); f.frequency.exponentialRampToValueAtTime(6500, t1); g.gain.setValueAtTime(.0005, t0); g.gain.exponentialRampToValueAtTime(.14, t1 - .02); g.gain.linearRampToValueAtTime(0, t1); play(N, t0, f, { dur: BAR * .9 }); }
  }
  // ---- 효과음 ----
  const shutter = (t, v = 1) => { burst(t, 3400, 1.4, .75 * v, .028); burst(t + .012, 950, 1.2, .55 * v, .05); burst(t + .062, 2500, 1.3, .6 * v, .035); burst(t + .07, 480, 1, .4 * v, .07); burst(t + .062, 2500, 1, .16 * v, .1, rev); };
  const wind = t => { for (let i = 0; i < 9; i++) burst(t + i * .058 + i * i * .0012, 2700 + i * 130, 5, .3, .02); burst(t + .66, 1500, 1.5, .42, .05); burst(t + 1.0, 1900, 2, .22, .05); };
  const thud = (t, v = 1) => { burst(t, 700, .7, .34 * v, .07, sfx, 'lowpass'); burst(t + .004, 3000, .8, .14 * v, .04); };
  wind(TALL ? 1.85 : 3.7); shutter(S.title - .02, 1.25);
  if (TALL) for (const [d, v] of [[.45, .42], [.8, .55]]) { tone(S.title + d, 105, 38, v, .45, sfx); burst(S.title + d, 900, .6, v * .5, .09, sfx, 'lowpass'); } // 제목이 찍히는 순간
  const hiss = gain(.012, sfx), hp = filt('highpass', 2600, .3, hiss); play(N, 0, hp, { loop: true }); const rc = rng(17); for (let i = 0; i < 230; i++) burst(rc() * (DURATION - 1), 1800 + rc() * 4200, 2, .02 + rc() * .05, .006);
  for (let t = S.strip; t < S.darkroom - .3; t += 1 / 12) burst(t, 1500, 2.2, .075 * Math.min(1, (S.darkroom - t) / .8), .02); // 영사기
  const wf = filt('lowpass', 520, .8, gain(.06, sfx)); play(N, S.darkroom, wf, { loop: true, dur: S.cuts - S.darkroom - .1 }); for (let i = 0; i < 16; i++) { const t = S.darkroom + .4 + rc() * (TALL ? 3.5 : 6.2), f = 480 + rc() * 700; tone(t, f, f * 1.7, .035, .09, sfx); } burst(S.darkroom + (TALL ? 4.05 : 6.45), 2100, 2, .45, .03);
  for (const b of TALL ? [0, 1, 2, 2.5, 4, 5, 6, 6.5, 7, 8, 10, 10.5, 11] : [0, 1, 2, 4, 5, 6, 8, 8.5, 9, 9.5, 10]) shutter(S.cuts + b * BEAT, b ? .62 : .95); shutter(S.table - .02, .7);
  for (const b of TALL ? [0, .75, 1.5, 2.25, 3, 3.75, 5.5] : [0, 1, 2, 3, 4, 5, 7]) thud(S.table + b * BEAT, 1);
  const pr = rng(8); for (let t = S.letter + (TALL ? .35 : .55); t < S.letter + (TALL ? 5.5 : 7.05); t += .1 + pr() * .11) { const d = .05 + pr() * .09, g = gain(0, sfx); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 + pr() * .04, t + d * .4); g.gain.linearRampToValueAtTime(0, t + d); play(N, t, filt('bandpass', 3300 + pr() * 1800, 1.1, g), { off: pr() * 3, dur: d }); }
  // 3·2·1, 자정의 큰 종, 그리고 화면과 같은 박자로 터지는 불꽃
  for (const q of [0, 1, 2]) { tone(S.finale + q * BEAT, 1000, 990, .16, .12, sfx); burst(S.finale + q * BEAT, 2600, 2, .3, .03); }
  const toll = (t, v) => { for (const [k, a, d] of [[.5, .5, 7], [1, 1, 6], [1.19, .5, 4.5], [1.5, .3, 3.4], [2.01, .36, 2.8], [2.74, .2, 1.6], [3.76, .1, .9]]) if (t < DURATION) at(t, () => { const o = ac.createOscillator(), g = gain(0, mus), w = gain(.5, rev), e = Math.min(DURATION, t + d); g.connect(w); o.frequency.value = 146.83 * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .012); g.gain.exponentialRampToValueAtTime(.0003, t + d); o.connect(g); o.start(t); o.stop(e); }); };
  toll(S.finale + BAR, .2); toll(S.finale + BAR * 3, .13);
  const fr = rng(41), boom = (t, v) => { const p = ac.createStereoPanner(); p.pan.value = fr() * 1.4 - .7; p.connect(sfx); tone(t, 92 + fr() * 30, 34, .5 * v, .5, p); burst(t, 420, .5, .5 * v, .5, p, 'lowpass'); burst(t, 1200, .4, .12 * v, 1.1, rev); for (let i = 0; i < 16; i++) burst(t + .22 + fr() * .75, 3200 + fr() * 4200, 3, (.03 + fr() * .06) * v, .014, p); };
  { const t0 = S.finale + 1.7, g = gain(0, sfx), o = ac.createOscillator(); o.frequency.setValueAtTime(620, t0); o.frequency.exponentialRampToValueAtTime(2100, t0 + .72); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.035, t0 + .2); g.gain.linearRampToValueAtTime(0, t0 + .76); o.connect(g); o.start(t0); o.stop(t0 + .8); }
  boom(S.finale + BAR, 1); for (let t = BAR + BEAT; t < 8.2; t += BEAT) boom(S.finale + t, .34 + fr() * .2);
  shutter(S.finale + 4.4, .8); }

  later.sort((a, b) => a[0] - b[0]); let i = 0; const flush = until => { while (i < later.length && later[i][0] < until) later[i++][1](); }, STEP = 1.25, LEAD = .1;
  if (ac.suspend) { flush(STEP + LEAD); for (let t = STEP; t < DURATION; t += STEP) ac.suspend(t).then(() => { flush(t + STEP + LEAD); ac.resume(); }); } else flush(Infinity);
  const buf = await ac.startRendering(); let pk = 0; for (let c = 0; c < 2; c++) for (const v of buf.getChannelData(c)) pk = Math.max(pk, Math.abs(v));
  const k = !synth ? 1.5 : pk > 0 ? 1.38 * (score?.trim ?? 1) / pk : 1, lim = x => { const a = Math.abs(x); return a < .6 ? x : Math.sign(x) * (.6 + .28 * Math.tanh((a - .6) / .28)); }; for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = lim(d[i] * k); } return buf;
}

// 컨셉들이 함께 쓰는 악기. mus는 음악, sfx는 효과음 통로다. synth가 false면(내 음악을 고르면) 악기 쪽은 울리지 않는다
function kit(K) {
  const { ac, mus, rev, N, at, gain, filt, play, burst, tone, synth } = K, cache = {}, r = rng(42), soft = filt('lowpass', 5200, .4, mus), send = gain(.5, rev), end = t => Math.min(DURATION, t), if_ = f => (...a) => { if (synth && a[0] >= 0 && a[0] < DURATION) f(...a); };
  const osc = (t, f, type, v, atk, dec, to, det = 0, pan = 0) => at(t, () => { const o = ac.createOscillator(), g = gain(0, to), p = ac.createStereoPanner(); o.type = type; o.frequency.value = f; o.detune.value = det; p.pan.value = pan; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(.0002, t + dec); o.connect(p).connect(g); o.start(t); o.stop(end(t + dec + .02)); });
  const both = gain(1, mus), wet = gain(.5, rev); both.connect(wet);
  const ring = (t, f, v, parts, to = both) => { for (const [k, a, d] of parts) osc(t, f * k, 'sine', v * a, .004, d, to); };
  return { ...K, rng, hz, lerp, BEAT, BAR, DURATION, SCENES, r, osc, ring, both,
    piano: if_((t, m, v) => { const vv = v * lerp(.9, 1.1, r()), dt = (r() - .5) * .012; at(t - .02, () => { const g = gain(vv, soft), p = ac.createStereoPanner(); p.pan.value = (m - 64) / 60; p.connect(g); g.connect(send); play(cache[m] ??= pianoNote(ac, m), Math.max(0, t + dt), p); }); }),
    bell: if_((t, m, v) => ring(t, hz(m), v, [[1, 1, 1.9], [3.01, .22, .7], [5.4, .1, .28]])),
    mallet: if_((t, m, v) => ring(t, hz(m), v, [[1, 1, .55], [3.93, .28, .16], [9.2, .06, .05]])), // 실로폰·마림바
    pluck: if_((t, m, v, dec = 1.4) => { for (let n = 1; n <= 7; n++) osc(t, hz(m) * n * (1 + .0002 * n * n), 'sine', v * Math.abs(Math.sin(n * .72)) / n, .003, dec / (1 + (n - 1) * .42), both, 0, (m - 66) / 50); }), // 하프·기타
    flute: if_((t, m, v, len) => at(t, () => { const o = ac.createOscillator(), o2 = ac.createOscillator(), g = gain(0, both), vib = ac.createOscillator(), vg = ac.createGain(), h = gain(.16, g), e = end(t + len + .12); o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = hz(m); o2.frequency.value = hz(m) * 2; vib.frequency.value = 5.1; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(hz(m) * .006, t + Math.min(.5, len)); vib.connect(vg); vg.connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .06); g.gain.setValueAtTime(v, Math.max(t + .06, t + len - .06)); g.gain.linearRampToValueAtTime(0, e); o.connect(g); o2.connect(h); o.start(t); o2.start(t); vib.start(t); o.stop(e); o2.stop(e); vib.stop(e); })), // 휘파람·플루트
    pad: if_((t, len, notes, v, { f0 = 700, f1 = 1500, type = 'sawtooth', atk = .7 } = {}) => at(t, () => { const pf = filt('lowpass', f0, .3, both); pf.frequency.setValueAtTime(f0, t); pf.frequency.linearRampToValueAtTime(f1, t + len); for (const m of notes) for (const [det, pan] of [[-8, -.7], [7, .7]]) { const o = ac.createOscillator(), g = gain(0, pf), p = ac.createStereoPanner(), e = end(t + len + .75); o.type = type; o.frequency.value = hz(m); o.detune.value = det + r() * 3; p.pan.value = pan; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(atk, len * .6)); g.gain.setValueAtTime(v, t + len - .1); g.gain.linearRampToValueAtTime(0, e); o.connect(p).connect(g); o.start(t); o.stop(e); } })),
    bass: if_((t, m, v, len = BEAT * .95, type = 'triangle') => osc(t, hz(m), type, v, .02, len, mus)),
    kick: if_((t, v = .5) => { tone(t, 128, 44, v, .32, mus); burst(t, 2400, 1, v * .1, .02, mus); }),
    snare: if_((t, v = .22) => { burst(t, 1900, .7, v, .17, mus); burst(t, 1900, .7, v * .5, .3, rev); tone(t, 210, 160, v * .5, .12, mus, 'triangle'); }),
    hat: if_((t, v = .04, dec = .035) => burst(t, 9000, .8, v, dec, mus, 'highpass')),
    clap: if_((t, v = .2) => { for (const d of [0, .011, .024]) burst(t + d, 1500, 1.1, v, .09, mus); burst(t, 1500, 1, v * .5, .25, rev); }),
    sleigh: if_((t, v = .07) => { for (const f of [6200, 8300]) burst(t, f, 9, v, .075, mus); }),
    crash: if_((t, v = .16) => { burst(t, 5200, .3, v, 2.1, mus, 'highpass'); burst(t, 5200, .3, v * .6, 1.4, rev, 'highpass'); }),
    // 여기부터는 효과음. 내 음악을 골라도 울린다
    whoosh: (t0, t1, v = .14, f0 = 400, f1 = 6500, to = K.sfx) => at(t0, () => { const g = gain(0, to), f = filt('bandpass', f0, .8, g); f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t1); g.gain.setValueAtTime(.0005, t0); g.gain.exponentialRampToValueAtTime(v, lerp(t0, t1, .8)); g.gain.linearRampToValueAtTime(0, t1); play(N, t0, f, { off: t0 % 1, dur: Math.min(2.9, t1 - t0) }); }),
    hum: (t0, t1, v, f = 400, type = 'lowpass', q = .8) => at(t0, () => { const g = gain(0, K.sfx); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + Math.min(.6, (t1 - t0) / 3)); g.gain.setValueAtTime(v, t1 - Math.min(.6, (t1 - t0) / 3)); g.gain.linearRampToValueAtTime(0, t1); play(N, t0, filt(type, f, q, g), { loop: true, dur: t1 - t0 }); }), // 이어지는 배경 소리
    toll: (t, v, f = 146.83) => ring(t, f, v, [[.5, .5, 7], [1, 1, 6], [1.19, .5, 4.5], [1.5, .3, 3.4], [2.01, .36, 2.8], [2.74, .2, 1.6], [3.76, .1, .9]].map(([k, a, d]) => [k, a, Math.min(d, DURATION - t - .05)])),
    boom: (t, v) => { tone(t, 92 + r() * 30, 34, .5 * v, .5, K.sfx); burst(t, 420, .5, .5 * v, .5, K.sfx, 'lowpass'); burst(t, 1200, .4, .12 * v, 1.1, rev); for (let i = 0; i < 16; i++) burst(t + .22 + r() * .75, 3200 + r() * 4200, 3, (.03 + r() * .06) * v, .014); },
  };
}

// 남긴 장면만 마디 단위로 이어 붙이고, 사용자가 고른 음악이 있으면 함께 섞는다
// song: { buffer, start(초), vol(0..1), sfx(0..1) }. 곡이 영상보다 짧으면 시작 위치로 돌아가 1초 겹쳐 잇는다
export function mixdown(src, active, song = null) {
  const X = Math.round(.03 * SR), total = Math.round(active.reduce((n, s) => n + s.len, 0) * SR), out = new AudioBuffer({ length: total, numberOfChannels: 2, sampleRate: SR });
  for (let c = 0; c < 2; c++) {
    const S = src.getChannelData(c), D = out.getChannelData(c); let at = 0;
    active.forEach((s, i) => {
      const a = Math.round(s.start * SR), n = Math.round(s.len * SR), joinL = i ? active[i - 1].end === s.start : s.start === 0, joinR = active[i + 1]?.start === s.end, m = Math.min(n + (joinR ? 0 : X), total - at, S.length - a);
      for (let j = 0; j < m; j++) D[at + j] += S[a + j] * (!joinL && j < X ? j / X : 1) * (j >= n ? 1 - (j - n) / X : 1); at += n;
    });
    if (song) {
      const M = song.buffer.getChannelData(Math.min(c, song.buffer.numberOfChannels - 1)), L = M.length, from = Math.min(Math.round(song.start * SR), Math.max(0, L - SR)), n = L - from, xf = Math.min(SR, n >> 2), hop = n - xf, fi = .5 * SR, fo = 2.5 * SR;
      for (let j = 0; j < total; j++) {
        const lap = Math.floor(j / hop), u = j - lap * hop; let m = M[from + u] ?? 0; if (lap && u < xf) { const k = u / xf; m = m * Math.sqrt(k) + (M[from + hop + u] ?? 0) * Math.sqrt(1 - k); }
        const v = D[j] * song.sfx + m * song.vol * Math.min(1, j / fi, (total - j) / fo), a = Math.abs(v); D[j] = a < .7 ? v : Math.sign(v) * (.7 + .25 * Math.tanh((a - .7) / .25));
      }
    }
    if (active.at(-1).end < DURATION) { const f = 1.2 * SR; for (let j = 0; j < f; j++) D[total - 1 - j] *= j / f; }
  } return out;
}

// 화면에 그릴 파형. n칸마다 가장 큰 값(0..1)
export function peaks(buf, n) {
  const d = buf.getChannelData(0), k = d.length / n, out = new Float32Array(n); let top = 1e-6;
  for (let i = 0; i < n; i++) { const a = i * k | 0, b = Math.min(d.length, (i + 1) * k | 0), hop = Math.max(1, (b - a) / 200 | 0); let m = 0; for (let j = a; j < b; j += hop) m = Math.max(m, Math.abs(d[j])); out[i] = m; top = Math.max(top, m); }
  return out.map(v => v / top);
}
