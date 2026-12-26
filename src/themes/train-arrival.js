// 마지막 네 정거장, 차창에 비친 편지, 동이 트는 종착역
import { F, BEAT, BAR, fitFont } from '../util.js';
import { THREE, spot, fitBox, pick2, board, sheet, wrap, sm, rng } from './kit.js';
import { K, CX, CY, at, unit, open, fx, sun, framed, words, farTrain, write, boxes } from './train-view.js';

// 사진의 크기와 글상자 위치는 같은 1080p 좌표를 쓴다. 먼 산과 눈은 서로 다른 속도로 흐른다.
function night(ctx, speed) {
  const {scene, cam} = open(ctx, '#060e1b', .56);
  const vista = K.outside(360, 215, {moon:pick2([.29,.205],[.09,.28]), hz:-.09, spill:.15});
  vista.position.z = -245;
  const snow = K.flurry(1150,[148,114,65],73,{wind:[-speed*39-2,-5,1],size:.135,len:.012,k:.77});
  snow.position.z = -92;
  scene.add(vista,snow); sun(scene,'#ffce97',2.4,[-14,38,24]);
  const lamps = K.halos(Array.from({length:17},(_,i)=>[(i-8)*9, -23+Math.cos(i*.7)*2,-105,6,'#ffbf73',.85]));
  scene.add(lamps);
  return {scene,cam,tick(t,T) {
    vista.userData.U.s.value = speed*t; snow.userData.tick(T);
    lamps.position.x = -9*((t*speed*4)%1);
    cam.position.set(.06*Math.sin(T*1.3), .035*Math.sin(T*4), .36*Math.sin(t*.6));
    cam.rotation.set(0,0,.0015*Math.sin(T*2));
  }};
}
const D=46, u=unit(D);
function mount(scene,p,x,y,w,h) {
  const [a,b] = fitBox(p,w*u,h*u);
  const g = framed(p,a,b,{b:12*u,depth:.26});
  g.position.set(...at(x,y,-D)); scene.add(g); return g;
}

// 사진 두 장과 한 줄이 한 역. 승강장 표지들이 앞뒤로 돌아서며 멈춘다.
export function line(ctx) {
  const {scene,cam,tick} = night(ctx,.19), prints=[], spots=[], hide=[];
  const step=pick2(457,440), width=pick2(396,407), h=pick2(322,332);
  const stations = ctx.data.lineCaps.map((s,i)=>{
    const x=CX+step*(TALL ? (i%2)-.5 : i-1.5), y=TALL ? 510+899*(i>>1) : 525;
    const g=new THREE.Group(); scene.add(g);
    K.solid(K.box((width+32)*u,(h*2+151)*u,.4,0,0,-.57),K.enamel(),g);
    for (const side of [-1,1]) K.solid(K.box(.13,17,.13,side*width*u*.41,9,-.73),K.brass(),g);
    for(let j=0;j<2;j++) {
      const slot=i*2+j, c=mount(g,ctx.pick(slot),CX,CY+(j-.5)*(h+104),width-22,h-16);
      c.position.z=0; const m=c.userData.m; prints.push(m); spots.push(spot(m,slot));
    }
    const m=words('line'+i,s,(width-18)*u,86*u,{size:.65,px:1.5/u});
    g.add(m); hide.push(m); spots.push(m.userData.spot);
    return {g,m,pos:at(x,y,-D)};
  });
  return {scene,cam,prints,spots,hide,ppt:proj=>stations.map(q=>q.m.userData.box(proj)),update(t,T){
    tick(t,T);
    stations.forEach(({g,pos},i)=>{
      const a=1-sm(.06+i*.31,1.19+i*.31,t), b=sm(4.01+i*.12,5.13+i*.12,t);
      g.position.set(pos[0]+(a-b)*u*pick2(658,344),pos[1],pos[2]-8*(a+b));
      g.rotation.set(.018*Math.sin(T*2+i),1.16*(a-b),0);
    });
    return fx({bloom:.14});
  }};
}

// 장면에 편지지를 한 번만 그리고, 글은 줄 단위로 드러낸다. PPT에서는 별도 텍스트로 남긴다.
export function letter(ctx) {
  const {scene,cam,tick}=night(ctx,.29), d=ctx.data;
  const [cx,cy,w,h]=pick2([1324,540,974,860],[540,1287,944,1060]);
  const frame=mount(scene,ctx.pick(0),pick2(435,540),pick2(543,390),pick2(675,908),pick2(826,610));
  const m=frame.userData.m, a=cx-w/2, b=cy-h/2;
  const paper=board(w*u,h*u,sheet(w,h,(g,W,H)=>{
    const wash=g.createLinearGradient(0,0,W,H); wash.addColorStop(0,'#fff4d9'); wash.addColorStop(.6,'#ffebc6'); wash.addColorStop(1,'#e7cca3');
    g.fillStyle=wash; g.fillRect(0,0,W,H); const r=rng(88);
    g.fillStyle='#9f725119'; for(let i=0;i<22000;i++)g.fillRect(r()*W,r()*H,1+r()*2,1);
    for (let j=0;j<4;j++) { g.save(); g.translate(j%2?W:0,j>1?H:0); g.rotate([0,Math.PI/2,-Math.PI/2,Math.PI][j]);
      for(let x=7;x<(j===1||j===2?H:W)-30;x+=45){g.fillStyle=x%2?'#9e4339':'#214762'; g.fillRect(x,6,29,10);} g.restore(); }
    g.strokeStyle='#9b572a80'; g.lineWidth=2; g.strokeRect(27,27,W-54,H-54);
    for (const y of [144,H-148]) { g.beginPath(); g.moveTo(70,y); g.lineTo(W-70,y); g.stroke(); }
    g.strokeStyle='#b036286b'; g.lineWidth=4;
    for (const r of [47,55]) {g.beginPath();g.arc(W-112,89,r,0,Math.PI*2);g.stroke();}
    g.fillStyle='#9d342b';g.textAlign='center';g.font=F.sans(25);g.fillText(d.year,W-112,97);
  }),{basic:true});
  paper.position.set(...at(cx,cy,-D)); scene.add(paper);
  const g=sheet(8,8,()=>{}).getContext('2d');
  const {z,lines}=wrap(g,d.message,F.pen,78,w-146,h-354,1.33);
  const row=(k,s,x,y,width,size,font='pen',align='left')=>({k,s,x,y,w:width,h:size*1.38,size,font,align,fit:width,color:'27374A'});
  const rows=[row('name',d.name?d.name+'에게':'',a+72,b+52,w-266,57,'serif'),
    {...row('message',lines.join('\n'),a+73,cy-lines.length*z*1.33/2,w-146,z),h:lines.length*z*1.33,fit:0,lead:z*1.33},
    row('from',d.from,a+300,b+h-121,w-375,56,'pen','right'),row('date',d.date,a+72,b+h-108,208,35,'sans')];
  const finish=pick2(6.4,5.1);
  return {scene,cam,prints:[m],spots:[spot(m,0)],textAt:.7,ppt:()=>rows,textKey:t=>t>finish+.7?'done':null,
    text(g,t){
      g.fillStyle='#27374a';
      for(const r of rows){
        if(!r.s)continue;
        if(r.k==='message') {
          g.font=F.pen(z); g.textAlign='left';
          lines.forEach((s,i)=>{g.globalAlpha=sm(0,.46,t-.9-i*(finish-1)/lines.length);g.fillText(s,r.x,r.y+(i+.78)*r.lead,r.w);});
        } else {
          const v=fitFont(g,r.s,F[r.font],r.size,r.fit); g.font=F[r.font](v);g.textAlign=r.align;
          g.globalAlpha=r.k==='from'?sm(finish-.32,finish+.6,t):sm(.42,1.12,t);
          g.fillText(r.s,r.x+(r.align==='right'?r.w:0),r.y+r.h*.5+v*.35,r.w);
        }
      }
    },update(t,T){tick(t,T); frame.rotation.z=-.033+.01*Math.sin(T); frame.rotation.y=-.42*(1-sm(0,1.45,t));
      paper.position.z=-D-12*(1-sm(0,.66,t)); return fx({bloom:.075});}};
}

// 마지막 시계의 초침이 12시에 닿으면, 설산 너머로 해가 뜬다.
export function finale(ctx) {
  const {scene,cam,tick}=night(ctx,.042), d=ctx.data;
  const frame=mount(scene,ctx.pick(0),pick2(1410,540),pick2(470,1210),pick2(799,888),pick2(715,640));
  const m=frame.userData.m, x=pick2(507,540), y=pick2(328,310), fw=pick2(812,928);
  const train=farTrain(9,1.84), rail=K.solid(K.box(185,.8,3),K.iron(),scene);
  rail.position.set(0,-unit(78)*pick2(408,772),-78); scene.add(train);
  const dawn = new THREE.Mesh(new THREE.PlaneGeometry(315,175),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{rise:{value:0}},
    vertexShader:`varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec2 v; uniform float rise;
      void main(){vec2 p=v-vec2(${TALL?'11.':'-52.'},-33.+rise*16.); float r=length(p);
      float f=exp(-r*.06);float disc=1.-smoothstep(5.1,5.35,r);
      float a=smoothstep(-34.,-25.,v.y)*smoothstep(0.,.42,rise);
      gl_FragColor=vec4(vec3(.55,.095,.045)+vec3(1.15,.7,.18)*f+vec3(2.,1.6,.7)*disc,a*min(1.,disc+f*.87+.24*exp(-abs(p.y)*.055)));}`
  })); dawn.position.z=-190; scene.add(dawn);
  const rows=[[null,d.next,0,200,2.58],['end',d.end,157,86,3.07],['name',d.name,273,68,3.52],['school',d.school,358,46,3.98],['date',d.date,433,38,4.3]].map(([k,s,dy,size,a],i)=>({k,s,x,y:y+dy,size,at:a,fit:fw,font:i===1?'pen':i===2?'serif':'sans',align:'center',color:i===0||i===4?'#ffcf83':'#fff5df'}));
  const dial=sheet(600,600,(g)=>{
    g.translate(300,300);g.fillStyle='#061521';g.strokeStyle='#f1bd73';g.lineWidth=8;
    g.beginPath();g.arc(0,0,284,0,Math.PI*2);g.fill();g.stroke();
    for(let j=0;j<60;j++){g.fillStyle=j%5?'#67838c':'#ffe3a7';g.fillRect(-3,-258,6,j%5?10:31);g.rotate(Math.PI/30);}
  });
  return {scene,cam,prints:[m],spots:[spot(m,0)],textAt:3,ppt:()=>boxes(rows),textKey:t=>t>5.13?'arrived':null,
    text(g,t){
      if(t< BAR){
        g.save();g.globalAlpha=1-sm(2.04,BAR,t);g.translate(CX,CY);g.drawImage(dial,-300,-300);
        g.save();g.rotate(-Math.PI*.5*(1-sm(0,2.36,t)));g.fillStyle='#ff9d51';g.fillRect(-4,-240,8,78);g.restore();
        g.fillStyle='#ffe9bf';g.font=F.sans(246);g.textAlign='center';g.fillText(String(Math.max(1,3-Math.floor(t/BEAT))),0,81);g.restore();
      } else write(g,rows,t);
    },update(t,T){
      tick(t,T); const a=sm(2.32,4.29,t);
      dawn.material.uniforms.rise.value=sm(2.1,8.7,t);
      train.position.set(-54+128*sm(0,11.3,t),rail.position.y+.4,-78);
      frame.visible=t>2.32;frame.position.z=-D-42*(1-a); frame.rotation.y=(1-a)*1.44;
      return fx({flash:.54*Math.exp(-Math.abs(t-BAR)*7),bloom:.18,fade:1-sm(9.08,9.98,t)});
    }};
}
