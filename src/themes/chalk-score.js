import { recess } from './recess.js';
export default function chalk(k) {
  recess(k, 'chalk');
  const { S, BAR, BEAT, bell, burst, tone, sfx } = k;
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
