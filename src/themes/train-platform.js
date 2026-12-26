// 승강장·선로. 그림자가 닿는 바닥과 하늘의 수평선 색을 맞춘다.
import { THREE as T, rng, many, sheet, tex, board } from './kit.js';
import { tube, box, fuse, solid, iron, glow, halos, pools, steam, wood } from './train-kit.js';
import { GLSL_NOISE } from '../post.js';
const bar = (w,h,d,x,y,z) => new T.BoxGeometry(w,h,d).translate(x,y,z);
const material = (color,roughness,metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});

function sky(scene) {
  scene.fog = new T.Fog('#415874',38,181);
  const sky = new T.Mesh(new T.SphereGeometry(355,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir; void main(){dir=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:`varying vec3 dir; ${GLSL_NOISE}
    void main(){vec3 ray=normalize(dir); vec2 p=vec2(atan(ray.x,-ray.z),ray.y);
      float cloud=fbm(p*vec2(3.,10.)+3.); vec3 c=mix(vec3(.075,.16,.265), vec3(.006,.015,.037),smoothstep(.04,.52,p.y+.25*cloud));
      c+=vec3(.13,.155,.19)*smoothstep(.46,.86,cloud);
      for(int j=0;j<3;j++){
        float i=float(j), x=p.x*4.+19.*i, h=.15-.064*i+.19*(fbm(vec2(x,2.))-.42);
        float tree=vn(vec2(63.*x,2.))*.042+vn(vec2(163.*x,2.))*.018;
        c=mix(c,vec3(.019,.049,.091)*(2.2-i*.87),1.-smoothstep(h+tree-.006,h+tree,p.y));
      }
      c=mix(c,vec3(.053,.097,.175),.75*exp(-abs(p.y)*15.));gl_FragColor=vec4(c,1.);}`
  })); sky.frustumCulled=false; sky.renderOrder=-2; scene.add(sky);
}

function track(R,random) {
  const snow = new T.PlaneGeometry(340,380,114,128).rotateX(-Math.PI/2).translate(0,0,-49);
  const p = snow.attributes.position, colors=[];
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),z=p.getZ(i),v=random(),dirty=Math.min(1,Math.max(0,(x-6)/5));
    p.setY(i,-1.07+.15*v+dirty*(.66+.42*Math.sin(z*.17+x*.41)*v+.4*random()));
    const c=.14+.1*v+dirty*.42; colors.push(c*.77,c*.88,c);
  }
  snow.setAttribute('color',new T.Float32BufferAttribute(colors,3)); snow.computeVertexNormals();
  const dust = tex(sheet(256,256,g=>{g.fillStyle='#999'; g.fillRect(0,0,256,256); for(let i=0;i<17000;i++){g.fillStyle=random()>.5?'#40383488':'#fff9';g.fillRect(random()*256,random()*256,random()*4,random()*4);}}),{repeat:[26,30],aniso:4});
  const ground = new T.MeshStandardMaterial({vertexColors:true,roughness:.93,bumpMap:dust,bumpScale:.21,roughnessMap:dust});
  solid(snow,ground,R).castShadow=false;
  const rail=[], head=[],clips=[bar(15,.37,1.46,0,-.74,0)];
  for(const x of [-4.4,4.4]){
    rail.push(bar(.86,.12,330,x,-.53,-60),bar(.25,.52,330,x,-.29,-60));
    head.push(box(.48,.22,330,x,-.11,-60,.06));
    for(const s of [-1,1]) clips.push(bar(.32,.19,.85,x+s*.43,-.43,0),tube(.14,.14,.21,x+s*.5,-.3,0,null,6));
  }
  solid(fuse(rail),iron(),R); solid(fuse(head),material('#acafa9',.24,.87),R);
  const ties=many(fuse(clips),wood('#574e44'),85,(o,i)=>{o.position.z=97-i*3.8; o.rotation.y=(random()-.5)*.03;});
  const gravel=many(new T.IcosahedronGeometry(1),material('#dee5e8',.91),1300,(o,i,c)=>{
    const x=(random()-.5)*25;
    o.position.set(x,Math.abs(x)>8?-.53:-.94,52-random()*165); o.scale.set(.25+.45*random(),.16+.3*random(),.23+.5*random());
    o.rotation.set(random(),random(),random()); c.setScalar(Math.abs(x)>8?.62+random()*.32:.06+.21*random());return true;
  });
  ties.receiveShadow=gravel.receiveShadow=true; R.add(ties,gravel);
}

function canopy(R,random) {
  const ironwork=[],bulbs=[],glints=[],light=[],timber=[],wires=[];
  const stone=material('#52575a',.68), frost=material('#b9cbd3',.8);
  solid(bar(39,2.4,300,-33,.06,-67),stone,R).castShadow=false;
  const slabs=many(bar(3,.37,5.94,-15,1.43,0),frost,50,(o,i,c)=>{o.position.z=79-i*6;c.setScalar(.53+.39*random());return true;});
  slabs.receiveShadow=true; R.add(slabs);
  solid(bar(.28,.035,300,-17,1.28,-67),material('#bc954b',.67),R).castShadow=false;
  timber.push(bar(27,.45,205,-26,24.75,-90));
  for(let i=0;i<12;i++)ironwork.push(bar(.19,.51,205,-13.2-i*2.32,24.37,-90));
  for(let i=0;i<8;i++){
    const z=-4-i*25;
    ironwork.push(tube(.41,.56,22,-24,12.67,z),tube(.79,.92,2.7,-24,2.68,z),tube(.86,.58,1.6,-24,21.6,z),bar(26,.69,.57,-26,23.7,z));
    for(const s of [-1,1]){
      ironwork.push(bar(.39,10,.39,0,0,0).rotateZ(-s*.82).translate(-24+s*3.64,20,z));
      for(const y of [4.1,19,22.7])ironwork.push(tube(.69,.69,.25,-24,y,z));
    }
    for(const x of [-17,-33]){
      ironwork.push(tube(.085,.085,3.5,x,22,z),tube(.34,1.58,1.04,x,20.2,z),tube(1.62,1.62,.14,x,19.67,z));
      bulbs.push(tube(1.42,.47,.57,x,19.32,z));glints.push([x,19,z,11,'#ffac5c',.52]);light.push([x,1.64,z,19,23,'#ffad64',.19]);
    }
    // 맞은편 승강장 전신주와 늘어진 전선
    const x=33,z0=18-i*34;
    timber.push(tube(.29,.48,26,x,12,z0),bar(6.8,.41,.54,x,22.6,z0));
    for(const a of [-2.9,0,2.9]){
      ironwork.push(tube(.22,.18,.72,x+a,23,z0));
      const line=new T.QuadraticBezierCurve3(new T.Vector3(x+a,23.38,z0),new T.Vector3(x+a,19+a*.3,z0-17),new T.Vector3(x+a,23.38,z0-34));
      wires.push(new T.TubeGeometry(line,10,.054,4));
    }
    const X=51+random()*7;
    timber.push(bar(13,12,26,X,5,z0),bar(17,1,28,X,11.45,z0));
    for(let j=0;j<6;j++) if(random()>.27){
      const Z=z0-10+j*4;
      bulbs.push(bar(.18,3.2,1.7,X-6.5,6,Z)); glints.push([X-6.8,6,Z,7,'#fd9954',.17]);
    }
  }
  solid(fuse(ironwork),material('#304040',.47,.4),R); solid(fuse(timber),wood('#45332b'),R);
  solid(fuse(wires),iron(),R).castShadow=false;
  R.add(new T.Mesh(fuse(bulbs),new T.MeshBasicMaterial({color:new T.Color('#ffb56b').multiplyScalar(2.6)})),halos(glints),pools(light));
  const sign=board(4,5,sheet(256,320,g=>{g.fillStyle='#10232a';g.fillRect(0,0,256,320);g.strokeStyle=g.fillStyle='#f6e4b7';g.lineWidth=6;g.strokeRect(8,8,240,304);g.font='bold 223px Georgia';g.textAlign='center';g.fillText('1',128,230);}));
  sign.position.set(-21,18.5,-4);sign.rotation.y=.24;R.add(sign); solid(bar(3.2,.14,.3,-22.5,20.95,-4),iron(),R);
}

// 전조등의 빛은 공기 속에서 점차 옅어지고, 실제 스포트라이트가 선로를 훑는다.
function beam(E) {
  const [x,y,z]=E.userData.lamp;
  const g=new T.CylinderGeometry(1,12,62,36,1,true).translate(0,-31,0).rotateX(-Math.PI/2);
  const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,side:T.BackSide,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec3 p; varying vec3 localEye; void main(){p=position; localEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p; varying vec3 localEye; void main(){
      vec3 d=normalize(localEye-p); float t=max(0.,-dot(p.xy,d.xy)/max(.001,dot(d.xy,d.xy))); vec3 q=p+t*d;
      float z=max(0.,q.z),r=length(q.xy)/(1.+.177*z);
      float a=exp(-r*r*3.)*exp(-z*.078)*smoothstep(-1.,2.,q.z)*(1.-smoothstep(36.,60.,z));
      gl_FragColor=vec4(vec3(1.,.67,.32)*a*.21,1.);}`
  }));
  m.position.set(x,y,z);m.rotation.x=.18;E.add(m);
  const l=new T.SpotLight('#ffdb9c',3400,104,.24,.87,2);l.position.set(x,y,z+.2);l.target.position.set(0,3,63); E.add(l,l.target);
}

export function platform(scene,R,E) {
  const random=rng(3101); sky(scene);track(R,random);canopy(R,random);beam(E);
  const rim=new T.DirectionalLight('#9ac9ff',2.65);rim.position.set(27,49,-38);rim.target.position.set(0,4,-7);
  Object.assign(rim.shadow.camera,{left:-42,right:42,top:39,bottom:-39,near:2,far:145});rim.shadow.camera.updateProjectionMatrix();
  rim.castShadow=true;rim.shadow.mapSize.set(1536,1536);rim.shadow.normalBias=.052;rim.shadow.bias=-.00028;rim.shadow.radius=2;R.add(rim,rim.target);
  const lamp=(x,y,z,power)=>{const l=new T.PointLight('#ffba78',power,58,2);l.position.set(x,y,z);R.add(l);};
  lamp(-17,18.75,-4,830); lamp(-17,18.75,-29,650); lamp(13,15.8,14,810);
  const lampPost=[tube(.21,.32,16,13,7,14),tube(.65,.85,1.8,13,.64,14),tube(.33,1.2,1,13,17.55,14),tube(.93,.68,.36,13,15,14)];
  for(const x of [-.62,.62])for(const z of [-.62,.62])lampPost.push(bar(.09,2.14,.09,13+x,16,14+z));
  solid(fuse(lampPost),iron(),R); R.add(new T.Mesh(bar(1.22,1.85,1.22,13,16,14),glow('#ffc178',4)),halos([[13,16,14,12,'#ffac54',.53]]));
  const mist=steam(36,27,{spread:[100,5,86],vel:[-5,.72,-1],size:[11,33],life:6,color:'#b2c9da',k:.12});
  mist.position.set(6,1,-25);R.add(mist);return mist;
}
