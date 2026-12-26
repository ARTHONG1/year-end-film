// ‘다음 역은 아침’ — 레일의 겹박자 위에서 긴 호흡으로 연주하는 곡
import { BARS, inScene } from './score.js';
export default function train(k) {
  const { S, BAR, BEAT, piano, bass, pad, kick, flute, bell, burst, tone, sfx } = k;
  const harmony = [[38,50,57,60,65,69], [34,53,57,62,65,69], [41,53,60,65,67,69], [36,55,60,62,64,67],
    [43,55,58,62,65,70], [45,52,57,60,64,69], [34,53,58,62,65,70], [36,55,58,60,64,67]];
  const phrases = [[[0,69,2.2],[2.5,72,.9],[3.5,74,.4]], [[0,77,1.3],[1.5,74,2.15]],
    [[.5,72,1.3],[2,69,1.2],[3.5,67,.44]], [[0,64,1.6],[2.5,67,1.38]],
    [[0,70,1.25],[1.5,74,1.25],[3,77,.85]], [[0,76,2.6],[3,72,.9]],
    [[0,74,1.3],[1.5,70,.8],[2.5,65,1.4]], [[.5,67,1.7],[2.5,64,1.3]]];
  for (let i=0; i<BARS; i++) {
    const t = i*BAR, left = BARS-i, quiet = inScene(i,'camera','letter','darkroom'), count = left===4;
    const h = left<=5 ? [2,3,6,3,4][left-1] : i%8, c = harmony[h];
    pad(t,BAR,[c[0]+12,...c.slice(1,5)],count?.008:quiet?.014:.021,{f0:480,f1:quiet?900:1850,atk:.52});
    piano(t,c[0],.32); bass(t,c[0],.2,1.86,'sine');
    if (count) continue;
    if (left===1) { [53,60,65,69,72,77].forEach((n,j) => piano(t+j*.081,n,.29)); bell(t+.62,81,.06); break; }
    const rhythm = quiet ? [1,3,4,2] : [1,2,4,3,1,3,5,4];
    rhythm.forEach((v,j) => piano(t+j*BAR/rhythm.length,c[v],j%2?.13:.18));
    for (const [q,m,n] of phrases[h]) {
      const a = t+q*BEAT; piano(a,m,.24);
      if (!quiet) flute(a,m,.085,n*BEAT); else bell(a,m+12,.037);
      if (left<4) bell(a,m+12,.055);
    }
    if (!quiet) { kick(t,.29); kick(t+BEAT*2,.24); bass(t+BEAT*2,c[0]+7,.165); }
    if (i>0 && left>4) for (let j=0;j<4;j++) {
      const a=t+j*BEAT, v=quiet?.042:.09;
      for (const dt of [0,.12]) { tone(a+dt,145,83,v,.104,sfx); burst(a+dt,1200,1.2,v,.08); }
    }
  }
  k.hum(.1,S.finale,.22,237); k.hum(1,S.strip,.04,3200,'bandpass');
  for (const t of [S.strip,S.darkroom,S.table,S.line,S.letter]) k.whoosh(t-.48,t+.55,.17,1770,230);
  for (let j=0;j<3;j++) { tone(S.finale+j*BEAT,720,695,.13,.22,sfx); burst(S.finale+j*BEAT,2010,1,.18,.042); }
  k.whoosh(S.finale+1.48,S.finale+BAR,.22,480,4400);
  k.crash(S.finale+BAR,.12); [65,72,77].forEach((n,i)=>bell(S.finale+BAR+i*.32,n,.105));
}
train.trim = .63; // 다른 컨셉으로 바꿀 때 체감 음량 맞추기
