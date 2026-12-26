// 운동장과 교실을 오가는 다섯 곡. 화면 한 마디(60프레임)를 6박으로 나누면
// 144 BPM, 1박에 정확히 10프레임이다. 숫자는 장음계의 도수, 점은 쉼표.
import { barsOf } from './score.js';
const tunes = {
  film:  { root:62, swing:.04, chords:'1645', hook:['3..55.62.5..','6.5.32..3.1.','4.6.8..6.53.','2..5.76.5...'] },
  chalk: { root:60, swing:.13, chords:'1451', hook:['5.35..8.76..','6..4.6.89.6.','5.2.57..9.7.','8...53.2.3..'] },
  popup: { root:55, swing:.23, chords:'4165', hook:['6.8..64.3.4.','5..3.58..95.','3.6.86.3..2.','2..5.7.5.2..'] },
  train: { root:65, swing:.08, chords:'1564', hook:['3..2.1.35.3.','2.5..7.52...','6.5.3..12.3.','4..6.5.4.2..'] },
  space: { root:62, swing:0, chords:'6415', hook:['6..358..6.5.','4.6..8.9..6.','8.5.3..5.8..','7..95..2.5..'] }
};
const scale = [0,2,4,5,7,9,11];
// 저음·밀집 화음·편지용 답가. 자리바꿈으로 반주가 가락을 뛰어넘지 않게 한다.
const backing = {
  1:[0, [0,4,7,14], '3...5..2..1.'], 2:[2,[0,2,5,9], '4..3..2..6..'],
  4:[5, [0,5,9,12], '6...5.4..3..'], 5:[7,[-1,2,7,9], '2...5..7.5..'],
  6:[9, [0,4,7,9], '3..5..6...3.']
};
export function recess(k,id) {
  if (!k.synth) return;
  const { BAR, piano, pluck, mallet, bell, pad, bass, kick, hat, snare, clap, crash, flute, osc, hz, both }=k;
  const {root,swing,hook,chords}=tunes[id], r=k.rng(539+root), pulse=BAR/6;
  const pitch=d=>root+scale[(d-1)%7]+12*Math.floor((d-1)/7);
  const film=id==='film', chalk=id==='chalk', paper=id==='popup', rail=id==='train', space=id==='space';
  // 주제를 제시하고, 운동장에서는 같은 후렴을 확장한 뒤 편지에서 악기를 걷는다.
  const hookBar=i=>[+chords[i],hook[i]];
  const parts={
    camera:[hookBar(0),hookBar(1),[5,'2..57..9.7..']],
    title:[[1,'8..5.3..2.3.'],[5,'5.2.5..7.9..']],
    strip:[hookBar(2),hookBar(3),[1,'8..3.5.3.1..']],
    darkroom:[[4],[2],[5,'2..5..7.9...']],
    cuts:[hookBar(0),hookBar(1),hookBar(2)],
    table:[hookBar(3),[4,'6..8.96..54.'],[5,'5.2..5.79.7.']],
    line:[[1,'8..5.3.58.9.'],[5,'7.5..2.57...']],
    letter:[[4],[1],[2],[5]],
    finale:[[5,'............'],[1,'8..3.5.8.9..'],[5,'7.9..75..2.5'],[1,'8...........']]
  };
  for(const [name,part] of Object.entries(parts)) {
    const [start,end]=barsOf(name);
    for(let i=start;i<end;i++) {
      const j=i-start, [chord,line]=part[j], [base,voicing,answer]=backing[chord];
      const intro=name==='camera', letter=name==='letter', bridge=name==='darkroom', quiet=letter||bridge;
      const finale=name==='finale', count=finale&&!j, last=finale&&j===3, dance=name==='cuts'||name==='line'||finale;
      const t=i*BAR, when=q=>t+pulse*(q+(q%1===.5?swing*.5:0)), notes=voicing.map(v=>root+v);
      let low=root+base-24; if(low<34)low+=12; if(low>48)low-=12;
      const energy=letter?.64:bridge?.75:intro?.87:dance?1.09:1;
      if(count) {
        pad(t,BAR-.2,notes,.032,{f0:490,f1:2600});
        for(let a=0;a<8;a++)snare(t+BAR-pulse*(2-a/4),.032+.014*a);continue;
      }
      // 손목을 번갈아 치는 짧은 업스트로크와 옥타브 베이스.
      if(space||rail||film||quiet||last) pad(t,BAR-.15,notes,.026*energy,{f0:540,f1:space?2210:1140,atk:.28});
      for(const q of last?[0]:quiet?[0,3]:rail?[0,1.5,3,4.5,5.5]:[0,1.5,2.5,4,5.5]) {
        const m=low+(q===1.5?12:q===4||q===4.5?7:0);
        bass(when(q),m,.29*energy,q===0?1.16:.63);
        osc(when(q),hz(m)*2,'sine',.059*energy,.009,.38,both);
      }
      const strokes=quiet||last?[0]:rail?[0,1.5,3,4.5]:paper?[0,2,3.5,5]:[0,1.5,2.5,3.5,5];
      for(const q of strokes) {
        const up=q%1!==0;
        for(let a=0;a<4;a++) {
          const m=notes[up?3-a:a], hit=when(q)+a*(up?.009:.014), v=(up?.047:.071)*energy;
          if(film||quiet||last) piano(hit,m,v*1.29);
          else if(space)osc(hit,hz(m),'triangle',v*.72,.025,.52,both,a-2,a%2?.63:-.63);
          else pluck(hit,m,v,up?.36:.89);
        }
      }
      if(!last&&!letter) {
        for(let q=0;q<6;q++) {
          const a=when(q);
          if(q===0||(!quiet&&q%2===0)) kick(a,.37*energy);
          if(!quiet&&q%2===1){clap(a+.007,.134*energy);snare(a,rail?.162:.094);}
          if(!quiet||q%2===1) hat(when(q+.5),(.052+r()*.024)*energy,q===5?.142:.081);
          if(dance||rail)hat(a,.036,.048);
          if(space||paper||bridge) {
            const m=notes[[0,2,1,3,2,1][q]]+12;
            if(space)pluck(when(q+.5),m,.054,.82);else mallet(when(q+.5),m,.034);
          }
        }
        if(dance&&j===0)crash(t,.099);
        if(i===end-1&&(bridge||intro||name==='table'))for(let a=0;a<4;a++)snare(when(5+a*.25),.05+.021*a);
      }
      // 가락은 곡마다 다른 주법. 다음 음까지의 간격에 따라 호흡과 감쇠를 다르게 한다.
      const phrase=line??answer;
      for(let a=0;a<phrase.length;a++) {
        if(phrase[a]==='.')continue;
        const m=pitch(+phrase[a]), hit=when(a/2), v=(a%4===0?1:.85)*energy*(.95+r()*.1);
        const spaceToNext=phrase.slice(a+1).search(/[1-9]/), ticks=spaceToNext<0?phrase.length-a:spaceToNext+1;
        const len=Math.min(1.14,pulse*ticks*.43);
        if(letter||film||rail||last)piano(hit,m,.31*v);
        if(chalk||paper)mallet(hit,m,.14*v);
        if(paper||rail)pluck(hit,m,.096*v,.92);
        if(!letter&&(space||chalk||rail||dance))flute(hit+.008,m,(space?.115:.076)*v,len);
        if(space||last||(!quiet&&ticks>2))bell(hit+.012,m+12,.039*v);
        if(last||dance&&a===0)piano(hit+.021,m-12,.144);
      }
    }
  }
}
