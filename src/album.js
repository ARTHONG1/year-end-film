// 우리 반 미니어처 사진관. 좌표 원점은 사진 중앙, 짧은 변은 1000.
// 얼굴과 소품은 가운데, 양옆과 위아래는 액자에 잘려도 되는 여백이다.
import { mk, rng, F } from './util.js';
const paintbox = ['#f85e48','#2d93be','#ffc337','#31ac88','#8369c8','#ed7381','#3562aa'];
const milk = '#fff6dc', ink = '#302337', sky = '#71d3ee';
export function album(n) {
  const portrait = [2,4,5,7,9,11].includes(n), w = portrait ? 1200 : 1800, h = portrait ? 1800 : 1200;
  const [canvas,g] = mk(w,h), rand = rng(491+n*143), pick = a => a[Math.floor(rand()*a.length)];
  g.translate(w/2,h/2); g.scale(1.2,1.2); g.lineCap=g.lineJoin='round';
  const at = (x,y,s,a,fn) => { g.save(); g.translate(x,y); g.rotate(a); g.scale(s,s); fn(); g.restore(); };
  const stops = (f,...colors) => { colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c)); return f; };
  const grad = (y,z,...c) => stops(g.createLinearGradient(0,y,0,z),...c);
  const light = (x,y,r,...c) => stops(g.createRadialGradient(x,y,0,x,y,r),...c);
  function oval(x,y,a,b,c,rot=0) { g.beginPath(); g.ellipse(x,y,a,b,rot,0,2*Math.PI); g.fillStyle=c; g.fill(); }
  function box(x,y,a,b,c,r=0) { g.beginPath(); g.roundRect(x,y,a,b,r); g.fillStyle=c; g.fill(); }
  function line(c,d,...xy) { g.beginPath(); g.moveTo(xy[0],xy[1]); for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]); g.strokeStyle=c; g.lineWidth=d; g.stroke(); }
  function shape(path,c,d=0) { const p=new Path2D(path); if(d){g.lineWidth=d; g.strokeStyle=c;g.stroke(p);}else{g.fillStyle=c;g.fill(p);} }
  function text(str,x,y,z,c=milk) { g.fillStyle=c; g.font=F.pen(z); g.textAlign='center'; g.fillText(str,x,y); }
  function haze(x,y,r,c) { oval(x,y,r,r,light(x,y,r,c,c.slice(0,7)+'00')); }
  function shadow(x,y,a,b) { at(x,y,1,0,()=>{g.scale(1,b/a); haze(0,0,a,'#25133275');}); }
  function spark(x,y,s,c=milk) { at(x,y,s,0,()=>shape('M0 -24 Q3 -2 17 0 Q3 2 0 24 Q-3 2 -17 0 Q-3 -2 0 -24',c)); }
  function pennants(y) {
    for(let i=-9;i<=9;i++) at(i*91,y-i*i*2.9,1,-i*.064,()=>{
      line(milk,4,-48,0,48,0); shape('M-38 2 L0 91 38 2Z','#4e263224');
      shape('M-38 1 L0 83 38 1Z',paintbox[(i+10)%7]); line('#ffffff80',3,-32,7,31,7);
    });
  }
  // 머리와 몸, 손의 앞뒤 순서를 나눠서 활짝 뛰거나 손을 흔드는 자세를 만든다.
  function child(id,x,y,size,pose='wave',tilt=0) {
    at(x,y,size,tilt,()=>{
      const color=paintbox[id%7], hair=['#392832','#62372a','#25263a','#492e2c'][id%4];
      const skin=['#ffce9e','#e79c68','#ffd2aa','#c27a54','#ffbb83'][id%5], deep=['#d57b58','#b96242','#e0835c','#994c37','#d5694a'][id%5];
      const jump=pose==='jump', run=pose==='run', winter=n===11, long=id%4===1;
      if(long) box(-110,-54,220,209,ink,80);
      for(const side of [-1,1]) {
        const f=side*(run?93:jump?88:47), z=jump||run&&side===1?240:302;
        line('#29344e',54,side*33,182,side*(run?65:36),241,f,z);
        line('#fff1cf',33,f,z-4,f,z+16); box(f-36+side*8,z+6,72,40,color,19); box(f-37+side*8,z+30,74,13,milk,7);
        const raised=jump||pose==='wave'&&side>0||pose==='cheer';
        const ax=side*(raised?153:run?128:106), ay=raised?-56:run?(side>0?156:42):175;
        line(ink+'55',56,side*57,108,ax,ay+5); line(color,55,side*57,104,ax,ay);
        line('#ffffff47',10,side*65,92,ax-6,ay-3);
        oval(ax,ay,27,27,light(ax-9,ay-10,36,skin,deep)); oval(ax-side*19,ay-6,11,15,skin);
        if(raised) for(let j=-1;j<=1;j++) line(skin,13,ax+j*12,ay-8,ax+j*18,ay-29+(j===0?-6:0));
      }
      box(-81,64,162,153,light(-54,107,160,color,color,ink),46);
      box(-78,185,156,25,color,11); line('#fff6e282',6,-69,196,69,196);
      if(id%3===0) for(let j=0;j<2;j++) line(milk,9,-72,138+j*19,72,138+j*19);
      else {box(-25,119,50,48,'#fff6dece',14); spark(0,143,.8,color);}
      if(winter) {box(-82,76,164,37,milk,17); box(26,100,33,71,milk,11);}
      shadow(4,89,90,27);
      at(0,0,1,(id%5-2)*.049,()=>{
        if(id%4===3) for(const s of [-1,1]) {oval(s*96,-47,45,49,hair); oval(s*87,-64,23,18,color);}
        oval(0,-21,111,109,light(-49,-86,148,hair,ink));
        for(const s of [-1,1]) oval(96*s,20,20,25,deep);
        oval(0,0,101,94,light(-37,-33,141,'#ffe2b9',skin,skin,deep));
        for(const s of [-1,1]) {
          oval(61*s,41,24,14,'#f1444352'); oval(54*s,37,7,4,'#fff1d470');
          if((id+n)%3===0 || jump) at(s*40,13,1,0,()=>shape('M-13 4 Q0 -16 13 4',ink,7));
          else {oval(s*39,12,9,14,ink); oval(s*39-2,6,3,4,'#fff');}
          if(id%6===2) {g.beginPath();g.arc(40*s,14,31,0,2*Math.PI);g.strokeStyle='#35334c';g.lineWidth=5;g.stroke();line(ink,4,-8,12,8,12);}
        }
        if(id%3===1&&!jump)shape('M-17 49 Q0 64 17 46','#792f34',5);
        else {shape('M-23 42 Q0 47 23 41 Q18 71 0 70 Q-17 69 -23 42','#7a3038');oval(0,62,12,5,'#fa8279');}
        const locks=light(-48,-91,124,'#ae7651',hair,ink);
        shape(id%2?'M-103 11 Q-122 -110 -4 -126 Q111 -124 104 21 Q47 1 20 -61 Q-13 -5 -103 11':'M-104 23 Q-128 -113 -6 -128 Q112 -128 104 12 L71 -30 L53 -13 L26 -39 L-7 -21 L-11 -42 Q-70 -17 -88 -20Z',locks);
        shape('M-88 -65 Q-55 -118 11 -112','#ffde9f42',7);
        if(winter||run) {box(-105,-116,210,66,color,33);box(-111,-76,222,30,winter?milk:ink,15);if(winter)oval(0,-131,28,28,milk);}
        else if(long) {oval(-78,-55,26,10,'#ffdc63',-.65); oval(-65,-41,20,7,milk,-.65);}
      });
    });
  }
  function confetti(count,colors=paintbox) {
    for(let i=0;i<count;i++) {
      const x=rand()*1500-750,y=rand()*1500-750;
      if(Math.abs(x)<320&&Math.abs(y)<205) continue;
      at(x,y,.42+rand(),rand()*6,()=>box(-6,-13,12,26,pick(colors),4));
    }
  }
  function classroom() {
    box(-760,-760,1520,1520,grad(-520,380,'#efbd7b','#ffebbe','#784631'));
    for(let x=-750;x<750;x+=58) box(x,135,54,645,grad(135,600,'#ac7046','#ffe0a5'));
    box(-556,-433,1112,604,'#77492c',14); box(-545,-420,1090,574,'#dfa563',7);
    box(-525,-400,1050,530,light(-313,-298,804,'#4c917d','#205850','#12393d'));
    for(let j=0;j<76;j++) line('#dcffe608',rand()*26+4,rand()*900-450,rand()*445-350,rand()*900-450,rand()*460-360);
    box(-552,126,1104,19,'#fff4c8'); box(385,94,94,32,ink,7); box(304,117,61,9,milk,4);
    for(let i=-2;i<=2;i++) {
      const x=i*350; box(x-26,298,52,468,ink);box(x-147,253,294,192,'#b06935',21);box(x-147,244,294,183,'#f7bf75',21);
    }
    for(const x of [-752,578]) {
      box(x,-581,174,727,milk); box(x+10,-565,155,685,grad(-550,120,sky,milk));
      for(let i=0;i<4;i++)box(x,-451+i*160,174,12,milk);
    }
    pennants(-337);spark(-404,-187,1.35);spark(377,-224,.94);spark(407,-184,.56);
  }
  function outside() {
    const winter=n===11, spring=n===2;
    box(-760,-760,1520,1520,grad(-625,170,winter?'#5472ae':'#1388c8',winter?'#deb5ca':sky,'#fffbe2'));
    for(let i=0;i<11;i++) {
      const x=rand()*1500-750, y=rand()*590-700;
      for(let j=0;j<10;j++)oval(x+rand()*250,y-rand()*66,95,43,'#fffdf755');
    }
    for(let i=0;i<17;i++) oval(-800+i*100,82,245,76+rand()*165,'#548fa275');
    box(-480,-178,960,330,'#f0b686');box(-500,-186,1000,30,milk);
    for(let i=-5;i<=5;i++)for(let j=0;j<3;j++) {
      box(i*83-37,-142+j*91,74,69,milk);box(i*83-31,-134+j*91,62,56,grad(-134+j*91,-78+j*91,'#235676','#b2e9e9'));
      box(i*83,-134+j*91,4,56,milk);
    }
    box(-105,-248,210,396,'#ffe2af'); box(-121,-255,242,20,'#c9634b',4);
    oval(0,-177,51,51,'#81483c'); oval(0,-177,43,43,milk);line(ink,6,0,-204,0,-177,24,-170);
    box(-65,5,130,142,'#3d5964');
    for(let s of [-1,1])for(let i=0;i<4;i++) {
      const x=s*(330+i*127), y=-36-i*85;
      line('#523837',44,x,196,x,y-15,x+s*83,y-197);
      for(let j=0;j<112;j++) {
        const a=rand()*6.28,d=rand()*223;
        oval(x+Math.cos(a)*d,y-91+Math.sin(a)*d*.83,23+rand()*67,23+rand()*46,
          pick(spring?['#e48099','#ffbdcd','#ffe3ea','#fff0ec']:winter?['#5c7790','#b0c9db','#fff9ef']:n===8?['#c75233','#f59936','#ffc14a']:['#448672','#79ad4b','#bddc54']));
      }
    }
    box(-760,137,1520,650,grad(137,612,...(winter?['#fffdfc','#a2c1dc']:n===3?['#e8ab73','#b14839']:['#c5dd51','#369e70'])));
    if(n===3) { for(let i=0;i<5;i++) line(milk,3+i*2,-760,153+i*111,760,153+i*111); pennants(-305); }
    if(n===12) pennants(-309);
  }
  function desk() {
    box(-750,170,1500,600,grad(170,650,'#ffe4a5','#c48043'));
    for(let i=0;i<109;i++) {let x=rand()*1750-1050,y=171+rand()*600;line('#7e42241c',rand()*7,x,y,x+rand()*415,y);}
    shadow(0,280,660,116);
  }
  function book(x,y,angle) {
    at(x,y,1,angle,()=>{
      box(-164,-82,328,188,pick(paintbox),18);
      for(const s of [-1,1])at(s*75,0,1,s*.09,()=>{
        box(-76,-92,152,174,grad(-92,82,milk,'#ffeace'),10);
        for(let j=-3;j<=3;j++)line('#9563486e',4,-53,j*19,49,j*19);
      });
    });
  }
  if([1,4,5,7,10].includes(n)) classroom();
  else if(n===6||n===9) {
    box(-760,-760,1520,1520,grad(-460,390,'#0d1643','#663c97',n===9?'#fb9151':'#f06469'));
    for(let i=0;i<420;i++) oval(rand()*1500-750,rand()*1170-750,rand()*3+1,2,milk);
  } else outside();
  switch(n) {
    case 1: // 첫날의 칠판
      text('만나서 반가워!',0,-170,125);shape('M-292 -143 Q-14 -172 268 -145','#ffe09d',7);
      for(let i=-2;i<=2;i++) { shadow(i*250,389,179,39); child(2+i,i*250,17+Math.abs(i)*26,.94,i===0?'cheer':i%2?'wave':'stand',i*.075); } break;
    case 2: // 꽃길 등교
      for(const s of [-1,1]) { shadow(s*155,392,180,37);child(s+4,s*154,-43,1.3,s<0?'wave':'jump',s*.12); }
      confetti(202,['#ffb3be','#ffe7ed',milk]);break;
    case 3: // 계주
      for(const i of [-1,1,0]) {const x=i*378;shadow(x,349,213,31);child(i+6,x,i*62-62,i===0?1.15:.94,'run',.18);}
      line('#ffa51f',29,-169,-34,-120,25);shape('M-760 144 Q-303 249 0 164 T760 124','#ef3547',32);break;
    case 4: // 미술 모둠
      text('우리들의 색',0,-204,98); child(1,-154,-35,1.16,'wave',-.15);child(2,138,-44,1.15,'stand',.16);desk();
      at(-43,320,1,-.16,()=>{box(-216,-116,432,242,milk,7);for(let i=0;i<5;i++)shape('M-140 71 Q0 -202 140 71',paintbox[i],56-i*12);box(-130,69,260,34,milk);});
      for(let i=0;i<6;i++)at(247+i*26,315,1,.29,()=>{box(-10,-94,20,199,paintbox[i],6);box(-10,53,20,11,milk);});break;
    case 5: // 과학 실험
      text('꼬마 과학자',0,-251,91);child(8,0,-51,1.48,'cheer',-.08);desk();
      for(let i=-1;i<=1;i++)at(220*i,212+Math.abs(i)*52,i===0?1:.69,0,()=>{
        shape('M-35 -120 L-35 -8 L-126 140 Q-144 175 -104 175 L104 175 Q144 175 126 140 L35 -8 L35 -120Z','#efffffbd');
        shape('M-45 28 Q0 48 45 28 L113 141 Q120 160 104 160 L-104 160 Q-120 160 -113 141Z',paintbox[i+2]);
        line(milk,15,-44,-120,44,-120);line('#ffffffae',12,-42,38,-97,135);
        for(let j=0;j<11;j++){const x=(rand()-.5)*96,y=86-rand()*274;oval(x,y,11,11,'#ffffff87');oval(x-4,y-3,3,3,'#fff');}
      });break;
    case 6: // 학예회
      for(const s of [-1,1]) {at(465*s,-481,1,.72*s,()=>shape('M-44 0 L44 0 249 1175 -252 1175Z','#ffeaa347'));haze(465*s,-440,310,'#ffca71da');}
      box(-750,252,1500,519,grad(252,512,'#ff9f63','#661e3c'));text('우리들의 무대',0,-264,108);
      for(let i=-2;i<=2;i++){const x=260*i;shadow(x,306,171,32);child(6+i,x,-44,.97,'jump',i*.13);}
      for(let i=-1;i<=1;i++){line(ink,12,260*i,314,260*i,52);oval(260*i,52,21,28,ink);line(ink,11,260*i-44,314,260*i+44,314);}
      confetti(95);break;
    case 7: // 독서 시간
      for(let i=-2;i<2;i++) {for(let j=-16;j<=16;j++){const t=75+rand()*62;box(32*j,i*143-t,31,t,pick(paintbox),4);box(32*j+2,i*143-27,26,7,milk);}box(-532,i*143,1064,13,'#d48f4f');}
      child(2,4,-39,1.55,'stand',-.13);desk();book(0,256,.022);book(-380,341,-.42);book(348,403,.31);break;
    case 8: // 가을 소풍
      shape('M-425 173 L424 173 783 570 -809 570Z',milk);
      for(let i=-6;i<=6;i++)line('#ed584763',52,i*73,180,i*127,536);
      for(let j=0;j<4;j++)line('#ed58476e',34,-447-j*70,212+96*j,447+j*70,212+96*j);
      for(let j=-1;j<=1;j++)child(4+j,j*285,-71,1.04,j?'wave':'cheer',j*.14);
      box(-218,241,436,135,'#9b5232',32);box(-214,222,428,132,milk,32);
      for(let i=0;i<6;i++){const x=-163+i*65;oval(x,284,32,36,ink);oval(x,276,26,27,milk);oval(x,276,14,13,paintbox[i%3]);} break;
    case 9: // 별 관찰
      haze(176,-368,222,'#ffbc547e'); oval(176,-368,91,91,'#ffedb5');
      line('#fbf4ff91',3,-346,-410,-220,-389,-134,-437,-25,-357,41,-251);
      for(const a of [[-346,-410],[-220,-389],[-134,-437],[-25,-357],[41,-251]])spark(...a,1.1);
      oval(0,688,1132,526,'#162442'); child(5,-175,-22,1.07,'stand',-.19);child(3,183,19,1.13,'wave',.18);
      for(const i of [-1,0,1])line(ink,19,0,91,i*155,408);
      at(0,62,1,-.85,()=>{box(-137,-29,321,58,ink,15);box(-79,-48,301,96,grad(-48,48,milk,'#9991ae'),7);box(177,-61,45,122,ink,9);}); break;
    case 10: // 롤링페이퍼
      text('우리 반에게',0,-206,112);child(4,-266,-12,1.3,'wave',-.14);child(9,260,-6,1.36,'wave',.1);desk();
      at(-8,208,1,-.09,()=>{box(-258,-182,522,396,'#89483850',6);box(-264,-193,521,395,milk,5);for(let j=-2;j<=2;j++)line('#89b0ca73',2,-225,58*j+27,222,58*j+27);text('친구야,',-76,-48,80,ink);text('고마워!',11,70,106,'#d0443c');spark(152,-70,1.8,'#fca726');});break;
    case 11: // 첫눈
      for(const s of [-1,1])child(s+1,s*223,-57,1.16,'wave',s*.21);
      shadow(0,397,247,54);
      for(const [y,r] of [[276,142],[90,104]]) oval(0,y,r,r,light(-64,y-48,182,'#fff',milk,'#adc8eb'));
      box(-99,152,198,45,'#e72d45',22);box(23,178,46,103,'#ab2743',19);for(const s of [-1,1])oval(s*37,71,9,11,ink);shape('M-14 86 L-4 112 68 98Z','#ff772c');
      for(let i=0;i<372;i++) {const r=rand()**4*10+1;oval(rand()*1000-500,rand()*1500-750,r,r,'#ffffffc4');}break;
    case 12: // 마지막 단체 사진
      for(let j=0;j<3;j++)for(let i=0;i<8-j;i++) {const x=(i-(7-j)/2)*(172+j*19);child(j*8+i,x,-123+j*164+x*x*.000078,.68+j*.08,j===0?'cheer':i%3?'stand':'wave',x*.00032);}
      confetti(153);break;
  }
  g.globalCompositeOperation='screen';haze(-498,-426,777,'#ffd18265');haze(527,347,456,'#ff69672b');
  for(let j=0;j<23;j++){const x=pick([-1,1])*(371+rand()*340);oval(x,rand()*1400-700,rand()*54,rand()*54,'#fffedc26');}
  g.globalCompositeOperation='source-over';box(-760,-760,1520,1520,light(0,0,953,'#26143200','#26143200','#24143d42'));
  // 동일한 작은 은염 입자 타일을 반복해 다시 열어도 같은 인화 질감이 남는다.
  const [tile,ctx]=mk(192,192), noise=ctx.createImageData(192,192);
  for(let i=0;i<noise.data.length;i+=4){noise.data.fill(rand()>.5?255:0,i,i+3);noise.data[i+3]=rand()*19;}
  ctx.putImageData(noise,0,0);g.resetTransform();g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(0,0,w,h);
  return canvas;
}
