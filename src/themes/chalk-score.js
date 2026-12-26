// ‘종이 치기 전에’ — 짧은 나무 건반과 한 박자 늦게 대답하는 피아노
import { BARS, inScene } from './score.js';
export default function chalk(k) {
  const { S, BAR, BEAT, piano, pluck, mallet, bass, bell, pad, kick, clap, hat, burst, tone, sfx } = k;
  const chords = [[41,53,60,64,69,72], [40,55,60,64,67,72], [38,53,57,60,65,69], [43,55,59,62,69,71],
    [45,57,60,64,67,72], [40,55,59,64,67,71], [41,53,57,60,67,69], [36,55,60,64,67,72]];
  const calls = [[[0,3],[.75,5],[1.5,4],[2.5,2],[3.5,3]], [[0,4],[1.5,3],[2,5],[3,4]],
    [[.5,2],[1,3],[1.75,5],[2.5,4]], [[0,3],[1,2],[2.5,4],[3,3]]];
  for (let i = 0; i < BARS; i++) {
    const t = i * BAR, left = BARS - i, count = left === 4, last = left === 1;
    const c = chords[left <= 5 ? [7,3,0,7,3][left-1] : i % 8];
    const quiet = inScene(i,'camera','letter','darkroom'), dance = !quiet && !count && !last;
    if (count) { piano(t,48,.34); pad(t, BAR, c.slice(1,5), .012); continue; }
    bass(t,c[0],dance ? .23 : .16,1.24); piano(t,c[0]+12,.24);
    if (last) { c.slice(1).forEach((n,j) => { piano(t+j*.065,n,.25); bell(t+.22+j*.13,n+12,.05); }); break; }
    if (!quiet || i>1) pad(t,BAR,c.slice(1,5),quiet ? .008 : .014,{ f1: 1100 });
    const pattern = quiet ? [1,3,2,4] : [1,3,2,4,1,2,4,3];
    pattern.forEach((n,j) => pluck(t+j*BAR/pattern.length,c[n], j%2 ? .072 : .122, .95));
    for (const [beat, n] of calls[(i+(i>9 ? 2 : 0))%4]) {
      const at = t+beat*BEAT, pitch = c[n]+(n<4 ? 12 : 0);
      if (quiet) piano(at,pitch,.23);
      else { mallet(at,pitch,.125); piano(at+.022,pitch,.21); if (left<=3) bell(at,pitch+12,.042); }
    }
    if (dance) {
      for (let q=0;q<4;q++) {
        const a = t+q*BEAT;
        if (q%2) clap(a,.115); else kick(a,.33);
        hat(a+BEAT*.55,.041,.08);
      }
      bass(t+2*BEAT,c[0]+7,.18); pluck(t+3.5*BEAT,c[2]+12,.076);
    }
  }
  // 분필이 닿았다 떨어지는 소리, 지우개, 사진을 붙이는 소리
  const tap = (t,v) => { burst(t,2800,1.4,v,.055); tone(t,680,395,v*.44,.052,sfx); };
  for (const t of [S.camera+.35,S.title+.22,S.line+.25,S.letter+.6]) {
    for (let j=0;j<9;j++) { const a=t+j*.154; if (j%3===0) tap(a,.16); burst(a+.02,1650+j%4*280,1,.074,.115); }
  }
  for (let j=0;j<7;j++) k.whoosh(S.darkroom+j*.48, S.darkroom+j*.48+.39,.105,600,1850);
  for (let j=0;j<12;j++) tap(S.cuts+j*BEAT,.21);
  for (let j=0;j<7;j++) tap(S.table+(.5+j*(TALL?.75:1))*BEAT,.22);
  for (let j=0;j<3;j++) tap(S.finale+j*BEAT,.32);
  [72,76,79,84].forEach((m,i) => bell(S.finale+BAR+i*.18,m,.115));
  k.crash(S.finale+BAR,.11);
}
chalk.trim = .66; // 다른 컨셉으로 바꿀 때 체감 음량 맞추기
