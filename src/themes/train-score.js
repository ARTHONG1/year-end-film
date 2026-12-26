import { recess } from './recess.js';
export default function train(k) {
  recess(k, 'train');
  const { S, BAR, BEAT, bell, burst, tone, sfx } = k;
  // 레일 이음매의 겹박자는 배경음악을 교체해도 남는다.
  for(let a=BAR; a<S.finale; a+=BEAT) {
    const v=a<S.title || a>=S.letter ? .036 : .068;
    for (const dt of [0,.12]) { tone(a+dt,145,83,v,.104,sfx); burst(a+dt,1200,1.2,v,.08); }
  }
  k.hum(.1,S.finale,.22,237); k.hum(1,S.strip,.04,3200,'bandpass');
  for (const t of [S.strip,S.darkroom,S.table,S.line,S.letter]) k.whoosh(t-.48,t+.55,.17,1770,230);
  for (let j=0;j<3;j++) { tone(S.finale+j*BEAT,720,695,.13,.22,sfx); burst(S.finale+j*BEAT,2010,1,.18,.042); }
  k.whoosh(S.finale+1.48,S.finale+BAR,.22,480,4400);
  k.crash(S.finale+BAR,.12); [65,72,77].forEach((n,i)=>bell(S.finale+BAR+i*.32,n,.105));
}
