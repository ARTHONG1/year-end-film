// 12월 31일 야간 급행. 레일 면 y=0, 연실문 z=0, 진행 방향 +Z.
import { THREE as T, sheet, tex, many, rng } from './kit.js';
import { tube, box, fuse, solid, glow, snowMat, halos } from './train-kit.js';

const half = Math.PI / 2, Z = [half, 0, 0], X = [0, 0, half], signs = [-1, 1];
const seq = (n, f) => Array.from({length:n}, (_, i) => f(i));
const bar = (w,h,d,x,y,z) => new T.BoxGeometry(w,h,d).translate(x,y,z);
const ring = (r,t,x,y,z,n=56) => new T.TorusGeometry(r,t,7,n).translate(x,y,z);
const pipe = (r,...pts) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))),pts.length*4,r,8);
const turn = (profile,n=48) => new T.LatheGeometry(profile.map(([r,h]) => new T.Vector2(r,h)),n);

// 같은 녹 자국이 색·거칠기·요철에 남도록 산화막을 한 번에 그린다.
function foundry() {
  const random = rng(1231), N = 512;
  const map = tex(sheet(N,N,g => {
    const im = g.createImageData(N,N);
    for (let y=0;y<N;y++) for (let x=0;x<N;x++) {
      const a = x*Math.PI/256, b = y*Math.PI/256;
      const grain = random()*34, stain = Math.sin(3*a+Math.sin(6*b))*Math.cos(5*b+Math.cos(7*a));
      const v = 182+grain+24*stain+9*Math.cos(21*a+Math.sin(b*8));
      im.data.set([v+7,v,v-3,255],(y*N+x)*4);
    }
    g.putImageData(im,0,0);
    for(let i=0;i<2300;i++) {
      g.fillStyle = i%5 ? '#241a1424' : '#fff6da4a';
      g.fillRect(random()*N,random()*N,random()*2+.2,random()**4*60+1);
    }
    for(let i=0;i<130;i++) {
      g.save(); g.translate(random()*N,random()*N); g.rotate(random()*3);
      g.fillStyle='#fff8e366'; g.fillRect(0,0,random()*38,.7); g.restore();
    }
  }),{repeat:[1,1],aniso:4});
  const metal = (color,metalness,roughness) => new T.MeshStandardMaterial({color,metalness,roughness,map,roughnessMap:map,bumpMap:map,bumpScale:.052});
  return { steel:metal('#525e69',.68,.62), black:metal('#242630',.46,.93), edge:metal('#bfc5c4',.75,.57),
    copper:metal('#c68648',.73,.69), red:metal('#a73826',.39,.83), green:metal('#194441',.34,.68) };
}

function numberPlate(G) {
  const map = tex(sheet(768,208,(g,w,h) => {
    g.fillStyle='#241918'; g.fillRect(0,0,w,h); g.strokeStyle='#e0af66'; g.lineWidth=9; g.strokeRect(12,12,w-24,h-24);
    g.textAlign='center'; g.font='bold 152px Georgia, serif';
    g.fillStyle='#090909'; g.fillText('12  31',w/2,162); g.fillStyle='#ffe3a5'; g.fillText('12  31',w/2,156);
    for(const x of [45,w-45]) { g.beginPath(); g.arc(x,h/2,12,0,Math.PI*2); g.fill(); }
  }));
  const m = solid(new T.PlaneGeometry(4.55,1.23), new T.MeshStandardMaterial({map,metalness:.24,roughness:.45,bumpMap:map,bumpScale:.16,emissive:'#5a3618',emissiveMap:map}),G);
  m.position.set(0,13.4,1.04);
}

// 렌즈 중심은 작은 필라멘트, 가장자리는 프리즘 반사경. 번짐과 광원은 별개다.
function lenses(G, lamps) {
  const mat = new T.ShaderMaterial({
    vertexShader:`varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p; void main(){float r=length(p); float grooves=.5+.5*cos(71.*r+sin(44.*p.x));
      float light=14.*exp(-r*r*10.)+(.45+grooves*.9+.35*cos(28.*atan(p.y,p.x)))*(1.-smoothstep(.83,1.,r));
      gl_FragColor=vec4(vec3(1.,.61,.235)*light+vec3(.13,.15,.16)*grooves,1.);}`
  });
  G.add(many(new T.CircleGeometry(1,48),mat,lamps.length,(o,i)=>{
    const [x,y,z,r]=lamps[i]; o.position.set(x,y,z); o.scale.setScalar(r);
  }));
  G.add(halos(lamps.map(([x,y,z,r])=>[x,y,z+.12,r*10,'#ffb65b',r*.37])));
}

// 동륜은 거리에 맞춰 회전하고 두 크랭크의 위상차는 90도. 피스톤 끝은 레일과 평행하게만 움직인다.
function gearing(G,M) {
  const axles = [-11,-18.4,-25.8,-33.2], r = 3.32;
  const wheel = fuse([ring(3.02,.32,0,0,0,40),ring(2.78,.11,0,0,.19,40),tube(.81,.8,.88,0,0,0,Z),
    ...seq(8,i=>bar(.24,5.8,.39,0,0,0).rotateZ(i*Math.PI/8)),
    bar(2.7,.68,.52,0,-2.29,0),bar(.68,1.98,.69,0,.96,0),tube(.46,.46,.92,0,1.72,0,Z)]);
  const rim = fuse([new T.CylinderGeometry(r,r,.75,48,1,true).rotateX(half),ring(3.22,.115,0,0,.34,48),tube(.24,.24,1.4,0,1.72,0,Z,8)]);
  const disks = [wheel,rim].map((g,i)=>many(g,i?M.edge:M.steel,8,()=>{}));
  for(const m of disks){m.castShadow=m.receiveShadow=true; G.add(m);}
  const rods = signs.map(s=>{
    const rod=solid(fuse([bar(.26,.43,22.2,5.12*s,0,-22.1),...axles.map(z=>tube(.5,.5,.48,5.12*s,0,z,X))]),M.edge,G);
    const crank = solid(box(.37,.57,10.6,0,0,0,.1),M.edge,G);
    const piston = solid(fuse([bar(.6,.91,1.55,0,0,0),tube(.21,.21,5,0,0,2.25,Z)]),M.steel,G);
    return {rod,crank,piston};
  });
  return d=>{
    const angle = d/r+.71;
    for(const disk of disks) disk.userData.set((o,i)=>{
      const j=i>>2,s=signs[j]; o.position.set(s*4.4,r,axles[i%4]); o.rotation.set(angle+j*half,s*half,0);
    });
    rods.forEach(({rod,crank,piston},j)=>{
      const a=angle+j*half, y=1.72*Math.cos(a), z=1.72*Math.sin(a), dz=Math.sqrt(10.6**2-y*y);
      rod.position.set(0,r+y,z); crank.position.set(5.55*signs[j],r+y/2,axles[1]+z+dz/2);
      crank.rotation.x=Math.atan2(y,dz); piston.position.set(signs[j]*5.55,r,axles[1]+z+dz);
    });
  };
}

function carriages(G,M) {
  const rand = rng(147), cars=[-82,-129,-176], windows=[];
  const hull = [bar(13.6,8.2,16,0,9,-51)], trim = [bar(14,1.2,16,0,4.8,-51)], frames=[];
  for(const z of cars){
    hull.push(box(14.2,13,45,0,11,z,.55)); trim.push(box(15,2.2,46,0,18,z,1),bar(13.8,1.1,45,0,4.2,z));
    for(const s of signs){
      for(const h of [8.8,15.8]) frames.push(bar(.16,.13,44,s*7.15,h,z));
      for(let i=0;i<9;i++){
        const a=z-18.8+4.7*i; windows.push([7.21*s,a]);
        trim.push(bar(.14,5.75,4.05,7.14*s,12.3,a),bar(.13,.15,3.9,s*7.31,13.45,a));
      }
      for(const a of [-18,-12,12,18]) trim.push(tube(2,2,1,s*4.4,2,z+a,X,14));
    }
  }
  solid(fuse(hull),M.green,G); solid(fuse(trim),M.black,G); solid(fuse(frames),M.copper,G);
  const pane = tex(sheet(96,144,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h); grad.addColorStop(0,'#b5783a'); grad.addColorStop(.26,'#fff2c1'); grad.addColorStop(1,'#824e30');
    g.fillStyle=grad; g.fillRect(0,0,w,h); g.fillStyle='#45261c8e';
    for(const x of [0,80])g.fillRect(x,0,16,h); g.fillRect(20,113,64,31);
  }));
  G.add(many(new T.PlaneGeometry(3.65,5.15),new T.MeshBasicMaterial({map:pane}),windows.length,(o,i,c)=>{
    const [x,z]=windows[i]; o.position.set(x,12.3,z); o.rotation.y=Math.sign(x)*half; c.setScalar(.16+rand()**.65*3.3); return true;
  }));
}

export function engine() {
  const G = new T.Group(), M=foundry(), Y=11.65, rivets=[], frost=[];
  const black=[], steel=[], edge=[], copper=[], red=[], green=[], glass=[];
  // 압연 판재의 단차와 연실문 단면. 선반으로 깎은 것처럼 반지름과 깊이를 따로 잡는다.
  steel.push(tube(5.25,5.29,30,0,Y,-15.7,Z,72),
    turn([[5.23,-1.8],[5.43,-1.7],[5.44,-.4],[5.35,-.14],[5.22,-.04],[4.8,-.04],[4.7,-.13],[0,-.13]],80).rotateX(half).translate(0,Y,0),
    turn([[4.46,-.2],[4.49,.12],[4.4,.25],[4.2,.38],[3.5,.52],[2,.66],[0,.73]],80).rotateX(half).translate(0,Y,0));
  black.push(ring(4.62,.17,0,Y,0),ring(5.28,.12,0,Y,-.31),bar(8,2.8,39,0,5.05,-18.6));
  edge.push(ring(4.34,.062,0,Y,.27),ring(5.27,.055,0,Y,-.05));
  for(const z of [-2.1,-7.8,-13.3,-18.8,-24.3,-29.8]){
    black.push(tube(5.39,5.39,.38,0,Y,z,Z,64)); edge.push(ring(5.37,.052,0,Y,z+.18));
    for(let i=0;i<34;i++){const a=i*Math.PI/17; rivets.push([5.34*Math.cos(a),Y+5.34*Math.sin(a),z,.115]);}
  }
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24, c=Math.cos(a), s=Math.sin(a); rivets.push([5.04*c,Y+5.04*s,-.005,.144]);
    if(i%4===2){
      black.push(bar(.98,.32,.34,4.58,0,.3).rotateZ(a).translate(0,Y,0));
      edge.push(tube(.21,.21,.45,4.75*c,Y+4.75*s,.49,Z,6));
    }
  }
  // 경첩, 잠금쇠, 명판
  for(const y of [Y-1.3,Y+1.3]){
    black.push(box(3.6,.43,.28,3.35,y,.59,.13),tube(.24,.24,1.12,4.93,y,.49));
    edge.push(tube(.13,.13,1.36,4.93,y,.49)); for(const x of [1.94,2.74,3.64]) rivets.push([x,y,.76,.13]);
  }
  black.push(tube(.79,.85,.75,0,Y-.24,.87,Z),box(4.8,1.45,.53,0,13.4,.75,.11));
  edge.push(ring(1.06,.105,0,Y-.24,1.49),tube(.3,.33,.83,0,Y-.24,1.39,Z,8),...seq(3,i=>bar(.12,2,.14,0,0,1.49).rotateZ(i*Math.PI/3).translate(0,Y-.24,0)));
  copper.push(ring(.72,.08,0,Y-.24,1.25),tube(.22,.22,.18,0,Y-.24,1.87,Z,6)); numberPlate(G);
  black.push(turn([[2,16],[2.1,16.8],[1.58,17.18],[1.39,17.54],[1.52,20.27],[1.88,20.52],[1.9,21],[1.7,21.15],[1.37,21.15],[1.25,20.97],[1.21,17],[0,17]]).translate(0,0,-4.9));
  edge.push(tube(1.56,1.56,.12,0,20.26,-4.9));
  for(const z of [-13,-23]){
    steel.push(turn([[2.6,16],[2.24,17],[1.86,17.23],[1.86,18.7],[1.71,19.1],[1.3,19.42],[.8,19.55],[0,19.58]]).translate(0,0,z));
    copper.push(tube(1.9,1.9,.12,0,18.69,z));
  }
  copper.push(tube(.33,.33,2.85,1.3,18,-18),tube(.52,.42,.35,1.3,19.43,-18));
  // 운전실의 안쪽 등과 돌출된 곡면 지붕
  green.push(box(14,6.2,11,0,9.35,-36.3,.2),bar(13.9,6,10.65,0,15.3,-36.3));
  black.push(box(15.8,.55,13,0,18.68,-36.3,.25),box(15.6,1.7,12.7,0,18.86,-36.3,.83));
  frost.push(box(14.8,.18,12,0,19.72,-36.3,.085));
  const lamps=[[0,17.5,.96,1.02]];
  for(const s of signs){
    for(const z of [-33.7,-38.1]){
      black.push(box(.4,5.3,4.1,7*s,15.39,z,.2),bar(.14,4.85,.14,7.3*s,15.39,z));
      glass.push(bar(.13,4.67,3.51,7.19*s,15.4,z));
    }
    glass.push(bar(2.1,4,.14,5.51*s,15.45,-30.94));
    green.push(bar(.27,.48,10.85,s*7.12,12.5,-36.2));
    black.push(bar(2.16,.52,34,6.09*s,7.19,-14.65),bar(.28,.81,33,6.87*s,6.7,-14.7));
    edge.push(bar(.14,.11,34,7.17*s,7.36,-14.65));
    for(let i=0;i<42;i++) rivets.push([7.04*s,6.72,1.18-i*.76,.1]);
    for(const z of [-2,-6,-10,-14,-18,-22,-26,-30]){
      steel.push(bar(1.2,.19,.19,5.67*s,12.6,z),bar(1.96,.58,.43,5.86*s,6.52,z));
      copper.push(tube(.165,.165,.27,6.13*s,12.6,z,Z,12));
    }
    edge.push(pipe(.113,[s*6.15,12.6,-31],[s*6.15,12.6,-3],[s*6.1,12.6,-1],[s*5.7,12.2,-.42],[s*5.56,11.4,-.42],[s*5.56,7.4,-.42]));
    for(const [y,x,r] of [[8.15,5.91,.21],[8.73,5.8,.13],[9.19,5.59,.09]]){
      (r<.2?copper:steel).push(tube(r,r,27,x*s,y,-17.75,Z,12));
      for(const z of [-28,-20,-12,-6]) edge.push(tube(r+.058,r+.058,.25,x*s,y,z,Z,10));
    }
    black.push(pipe(.46,[s*3.24,14.6,-6],[s*5.55,13.6,-6],[s*6.16,12.1,-6],[s*6.22,8,-6],[s*5.73,6.5,-5],[s*5.55,3.5,-4]),
      tube(1.55,1.55,4.7,s*5.55,3.32,-3.94,Z,36),bar(.89,1,16,3.48*s,3.8,-7));
    for(const z of [-6.21,-2.66,-1.7]) steel.push(tube(1.62,1.62,.2,s*5.55,3.32,z,Z,36));
    for(const z of [-3.3,-38.8]) steel.push(tube(1.79,1.79,.83,s*4.4,1.79,z,X,28));
    lamps.push([s*5.98,8.38,2.36,.49]);
    // 발판과 전면 난간, 완충기, 공기 호스
    edge.push(pipe(.11,[s*6.76,7.3,-2.83],[s*6.76,10,-2.83],[s*6.76,10.38,-2.57],[s*6.76,10.38,1.97],[s*6.76,10,2.3],[s*6.76,7.3,2.3]));
    for(const y of [2.04,3.7,5.35])steel.push(bar(1.05,.18,2.2,7*s,y,-40));
    black.push(tube(.86,1.01,1.42,s*4.78,4.94,3.9,Z),tube(1.14,1.14,.41,s*4.78,4.94,4.71,Z,32),
      pipe(.17,[s*2.65,5.2,3.3],[s*2.73,4.9,4.18],[s*2,2.63,4.66],[s*1.47,2.44,4.91],[s*1.17,3.22,5.26]));
    edge.push(ring(1.09,.063,s*4.78,4.94,4.88,32),tube(.28,.25,.54,s*1.17,3.2,5.26));
  }
  black.push(box(14.3,.54,4,0,7.15,1.15,.14),bar(13.6,1,3.3,0,6.46,1),bar(3,2.2,1.6,0,4.85,3.14),bar(1.33,1.18,2,0,4.81,4.8),box(1.95,1.51,1.17,.29,4.87,5.71,.26),bar(12.96,.36,.55,0,1,5.15));
  red.push(box(14.76,2.34,1.59,0,4.93,2.61,.12));
  for(let i=-8;i<=8;i++){
    steel.push(bar(.27,3.58,.38,0,0,0).rotateX(-.63).translate(i*.78,2.48,4.01));
    for(const y of [4.14,5.74]) rivets.push([.83*i,y,3.41,.135]);
  }
  for(const [x,y,z,r] of lamps){
    black.push(tube(1.3*r,1.36*r,1.91*r,x,y,z-r,Z,40),bar(r*1.3,1.65*r,r*1.3,x,y-r,z-r));
    edge.push(ring(r*1.19,.13*r,x,y,z-.06,40)); copper.push(ring(r,.071*r,x,y,z,40));
  }
  lenses(G,lamps);
  for(const [list,mat] of [[black,M.black],[steel,M.steel],[edge,M.edge],[red,M.red],[green,M.green],[copper,M.copper],[glass,glow('#ffad55',1.65)],[frost,snowMat()]]) solid(fuse(list,8),mat,G);
  const bolts=many(new T.SphereGeometry(1,6,4),M.edge,rivets.length,(o,i)=>{const [x,y,z,r]=rivets[i];o.position.set(x,y,z);o.scale.setScalar(r);});
  bolts.receiveShadow=true; G.add(bolts); carriages(G,M);
  G.userData = { roll:gearing(G,M), lamp:lamps[0].slice(0,3) }; return G;
}
