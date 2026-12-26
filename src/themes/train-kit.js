// 밤기차의 재료: 나무·황동·벨벳, 창밖 풍경, 눈보라, 증기, 불빛, 플랩 안내판, 객실
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { THREE, rng, F, mk, tex, clamp, lerp, many, sheet, pick2 } from './kit.js';
import { GLSL_NOISE } from '../post.js';
import { TAU, drawCover, fitFont } from '../util.js';
import * as P from '../props.js';

let cache = {}; const once = (k, f) => cache[k] ??= f(); export const forget = () => { cache = {}; };
export const FOV = pick2(35, 42);
const S = THREE.MeshStandardMaterial, PH = THREE.MeshPhysicalMaterial;

// ---------- 재질 ----------
const grain = () => once('grain', () => { // 결이 가로로 흐르고 사방으로 이어지는 마호가니
  const N = 512, [c, g] = mk(N, N), d = g.createImageData(N, N), r = rng(7), fine = [...Array(N)].map(r), wide = fine.map((_, i) => { let s = 0; for (let j = -9; j <= 9; j++) s += fine[(i * 3 + j + N * 9) % N]; return s / 19; });
  for (let x = 0, w; x < N; x++) { const a = x / N * TAU; w = 9 * Math.sin(a + 1) + 5 * Math.sin(a * 2 + 4) + 2 * Math.sin(a * 5); for (let y = 0; y < N; y++) { const u = y + w * (1 + .5 * Math.sin(y / N * TAU)), i = Math.floor(u), f = u - i, at = (q, i) => q[((i % N) + N) % N], v = .34 + .55 * lerp(at(wide, i), at(wide, i + 1), f) + .3 * lerp(at(fine, i), at(fine, i + 1), f) * (.7 + .3 * Math.sin(a * 9 + y)); d.data.set([v * 178, v * 88, v * 50, 255], (y * N + x) * 4); } }
  g.putImageData(d, 0, 0); return tex(c, { repeat: [1, 1] });
});
// R: 표면 높이, G: 거칠기. 선반 자국 위에 손때와 불규칙한 홈을 겹친다.
const wear = () => once('wear', () => {
  const N = 256, [c,g] = mk(N,N), r = rng(737), d = g.createImageData(N,N);
  for (let y=0;y<N;y++) {
    const groove = r()**6;
    for (let x=0;x<N;x++) {
      const a = x/N*TAU, b = y/N*TAU;
      const patch = Math.sin(a*3+Math.sin(4*b))*Math.sin(2*b+Math.sin(5*a));
      d.data.set([124+18*r()-27*groove+5*patch,194+30*patch+24*r()+16*groove,0,255],4*(x+y*N));
    }
  }
  g.putImageData(d,0,0); return tex(c,{srgb:false,repeat:[2,2]});
});
export const wood = (color = '#ffffff') => once('wood' + color, () => new PH({ map: grain(), bumpMap:grain(), bumpScale:.36, color, roughness: .42, clearcoat: .55, clearcoatRoughness: .22 }));
export const brass = () => once('brass', () => new S({ color: '#e2ab62', metalness: 1, roughness: .36, roughnessMap:wear(), bumpMap:wear(), bumpScale:.08 }));
export const iron = () => once('iron', () => new S({ color: '#191f28', metalness: .78, roughness: .53, roughnessMap:wear(), bumpMap:wear(), bumpScale:.16 }));
export const enamel = (color = '#0d2a3e') => once('enamel' + color, () => new PH({ color, roughness: .34, metalness: .2, clearcoat: .9, clearcoatRoughness: .22, clearcoatRoughnessMap:wear() }));
export const velvet = (color = '#0f4a4e') => once('velvet' + color, () => new PH({ color, roughness: .95, sheen: 1, sheenRoughness: .38, sheenColor: new THREE.Color(color).multiplyScalar(2.6), side: 2 }));
export const snowMat = () => once('snow', () => new S({ color: '#b9cbdc', roughness: .92 }));
export const glow = (color, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), fog: false });

// ---------- 형태 ----------
// 나뭇결이 늘어나지 않게 실제 크기로 무늬를 입힌다
const worldUV = (g, s = 14) => { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); c >= a && c >= b ? uv.setXY(i, x / s, y / s) : b >= a ? uv.setXY(i, x / s, z / s) : uv.setXY(i, z / s, y / s); } return g; };
export const fuse = (list, s) => worldUV(mergeGeometries(list.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); q.clearGroups(); return q; })), s);
export const box = (w, h, d, x = 0, y = 0, z = 0, r = .12, rot) => { const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot))); return g.translate(x, y, z); };
export const tube = (r0, r1, h, x = 0, y = 0, z = 0, rot, n = 20) => { const g = new THREE.CylinderGeometry(r0, r1, h, n); if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot))); return g.translate(x, y, z); };
export const solid = (geo, mat, scene) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; scene?.add(m); return m; };
const rr = (s, x, y, w, h, r) => { const a = x - w / 2, b = y - h / 2; s.moveTo(a + r, b); s.lineTo(a + w - r, b); s.quadraticCurveTo(a + w, b, a + w, b + r); s.lineTo(a + w, b + h - r); s.quadraticCurveTo(a + w, b + h, a + w - r, b + h); s.lineTo(a + r, b + h); s.quadraticCurveTo(a, b + h, a, b + h - r); s.lineTo(a, b + r); s.quadraticCurveTo(a, b, a + r, b); return s; };
const cutOut = (s, holes, depth, bevel = .12) => new THREE.ExtrudeGeometry((s.holes.push(...holes), s), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 });
/** 창틀 하나. 안쪽이 w×h */
export const rim = (w, h, b, depth, x = 0, y = 0, z = 0, r = .8) => cutOut(rr(new THREE.Shape(), x, y, w + 2 * b, h + 2 * b, r + b), [rr(new THREE.Path(), x, y, w, h, r)], depth, Math.min(.12, b / 3)).translate(0, 0, z);
/** 창 구멍이 뚫린 벽. holes: [x, y, w, h] */
export const wall = (x, y, w, h, holes, depth, z = 0, r = .8) => cutOut(rr(new THREE.Shape(), x, y, w, h, .05), holes.map(([a, b, c, d]) => rr(new THREE.Path(), a, b, c, d, r)), depth, 0).translate(0, 0, z);
/** 주름 잡힌 커튼 */
export function curtain(w, h, folds, amp, mat) { const g = new THREE.PlaneGeometry(w, h, folds * 8, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + .5, v = p.getY(i) / h + .5; p.setZ(i, Math.sin(u * folds * TAU + Math.sin(v * 3) * .5) * amp * (.75 + .25 * v)); } g.computeVertexNormals(); return solid(g, mat); }

// ---------- 창밖 풍경 ----------
/** 달밤의 설산과 숲과 마을. U.s는 달려온 거리(판 높이의 배수) */
export function outside(w, h, { hz = -.12, moon = [.3, .3], k = 1, spill = .5 } = {}) {
  const U = { s: { value: 0 }, k: { value: k }, hz: { value: hz }, g: { value: spill }, m: { value: new THREE.Vector2(...moon) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: U, vertexShader: `varying vec2 v; void main(){ v = position.xy/${h.toFixed(2)}; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 v; uniform float s, k, hz, g; uniform vec2 m; ${GLSL_NOISE}
    float ridge(float x, float o){ return vn(vec2(x,o))*.6+vn(vec2(x*2.7,o+5.))*.28+vn(vec2(x*7.,o+9.))*.12; }
    float pine(vec2 p, float n, float lo, float hi, float seed, float soft){ float a = 0.; for(int j=0;j<2;j++){ float o = float(j)*.5, i = floor(p.x*n+o), f = abs(fract(p.x*n+o)-.5)*2., H = mix(lo,hi,hash(vec2(i,seed+o))), y = p.y/H, w = (1.-y)*(.5+.5*(1.-fract(y*5.)))*.92; a = max(a, step(0.,y)*step(y,1.)*smoothstep(w+soft,w-soft,f)*step(.12,hash(vec2(i,seed+o+3.)))); } return a; }
    void main(){ vec2 p = v; float h = p.y-hz;
      vec3 c = mix(vec3(.055,.175,.235), vec3(.013,.042,.105), smoothstep(0.,.34,h)); c = mix(c, vec3(.004,.012,.042), smoothstep(.2,.85,h));
      vec2 q = p*34., i = floor(q), f = fract(q)-.5; float r0 = hash(i+3.); c += vec3(.85,.93,1.)*step(.86,r0)*exp(-dot(f,f)*90.)*pow(fract(r0*57.),2.)*1.5*smoothstep(.12,.4,h);
      float cl = fbm(vec2(p.x*2.2+s*.004, p.y*7.)); c = mix(c, vec3(.05,.10,.15), smoothstep(.5,.8,cl)*.55*smoothstep(.02,.2,h));
      float d = length(p-m); c += vec3(.92,.96,1.)*smoothstep(.047,.043,d)*(1.15+.4*vn((p-m)*46.)) + vec3(.16,.27,.38)*exp(-d*5.5) + vec3(.35,.45,.55)*exp(-d*26.);
      float x = p.x+s*.015, r = .05+.27*ridge(x*1.7,1.), lit = fbm(vec2(x*15.+h*9., h*17.)), sn = smoothstep(.3,.7, h/r+.9*(lit-.5));
      c = mix(c, mix(vec3(.020,.056,.088), vec3(.17,.27,.37), sn)*(.7+.6*lit), smoothstep(.002,-.002,h-r)); c += vec3(.05,.115,.14)*exp(-abs(h)*13.);
      x = p.x+s*.07; r = .012+.085*ridge(x*2.3,4.); float a = max(step(h,r), pine(vec2(x,h-r), 26., .035, .085, 3., .08)); c = mix(c, mix(vec3(.010,.029,.043), vec3(.075,.135,.18), smoothstep(-.005,-.05,h-r)), a);
      float vi = floor(x*4.); for(int j=0;j<4;j++){ vec2 e = vec2(fract(x*4.)-.2-.4*hash(vec2(vi,2.))-float(j)*.055, (h-r*.45+.012*hash(vec2(vi,float(j))))*4.); c += vec3(3.4,1.6,.5)*step(.42,hash(vec2(vi,8.)))*step(.25,hash(vec2(vi,float(j)+11.)))*(exp(-dot(e,e)*3200.)+.1*exp(-dot(e,e)*220.)); }
      x = p.x+s*.26; r = -.075+.06*ridge(x*1.3,9.); a = step(h,r); float sh = vn(vec2(x*5., (h-r)*38.)); vec3 field = mix(vec3(.05,.10,.145), vec3(.13,.21,.285), sh*smoothstep(0.,-.12,h-r)); c = mix(c, field, a);
      a = pine(vec2(x,h-r+.004), 6.5, .10, .25, 21., .07); c = mix(c, vec3(.006,.018,.028)+vec3(.05,.085,.11)*smoothstep(.55,.9,vn(vec2(x*60.,h*70.)))*.8, a);
      x = p.x+s; float far = step(.45,hash(vec2(floor(x*1.1),5.))); a = pine(vec2(x,h+.26), 1.1, .34, .62, 31., .10)*far; c = mix(c, vec3(.004,.012,.020), a*.96);
      float po = smoothstep(.012,.007,abs(fract(x*.42)-.5)/.42*.42)*step(h,.34); c = mix(c, vec3(.008,.014,.02), po*.9);
      float win = .35+.65*smoothstep(-.3,.5,sin(p.x*13.)); c += g*vec3(.62,.33,.11)*smoothstep(-.04,-.36,h)*win*(.6+.5*sh);
      gl_FragColor = vec4(c*k, 1.); }` })); m.userData.U = U; return m;
}

// ---------- 눈·증기·불빛 ----------
const quads = (n, o) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); for (const [k, [a, s]] of Object.entries(o)) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s)); g.instanceCount = n; return g; };
/** 바람에 날리는 눈. 빠를수록 길게 늘어난다. tick(시각) */
export function flurry(n, dim, seed, { size = .16, wind = [-30, -4, 0], len = .02, color = '#e4efff', k = .9 } = {}) {
  const r = rng(seed), O = new Float32Array(n * 3), Q = new Float32Array(n * 3), v3 = a => `vec3(${a.map(x => x.toFixed(3)).join(',')})`; for (let i = 0; i < n; i++) { O.set(dim.map(d => (r() - .5) * d), i * 3); Q.set([lerp(.7, 1.3, r()), size * lerp(.5, 1.6, r() ** 2), r()], i * 3); }
  const U = { t: { value: 0 }, c: { value: new THREE.Color(color) } }, m = new THREE.Mesh(quads(n, { o: [O, 3], q: [Q, 3] }), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `attribute vec3 o, q; varying vec2 v; varying float a; uniform float t; void main(){ vec3 B = ${v3(dim)}, W = ${v3(wind)}, p = o+W*q.x*t; p.x += sin(t*1.3+q.z*40.)*.6; p = mod(p+B*.5, B)-B*.5; vec4 e = modelViewMatrix*vec4(p,1.); vec2 w = (modelViewMatrix*vec4(W*q.x,0.)).xy*${len.toFixed(4)}; float L = length(w); vec2 d = L > .001 ? w/L : vec2(1.,0.); v = position.xy*2.; e.xy += d*position.x*(q.y+L)+vec2(-d.y,d.x)*position.y*q.y; a = (.35+.65*q.z)*smoothstep(4.,12.,-e.z)*q.y/(q.y+L*.45); gl_Position = projectionMatrix*e; }`, fragmentShader: `varying vec2 v; varying float a; uniform vec3 c; void main(){ float d = 1.-dot(v,v); if(d < 0.) discard; gl_FragColor = vec4(c, d*a*${k.toFixed(2)}); }` }));
  m.frustumCulled = false; m.renderOrder = 6; m.userData.tick = t => { U.t.value = t; }; return m;
}
/** 피어오르는 증기. tick(시각, 진하기) */
export function steam(n, seed, { spread = [2, 1, 2], vel = [0, 4, 0], life = 2.6, size = [1.5, 7], color = '#b8cfe0', k = .3 } = {}) {
  const r = rng(seed), O = new Float32Array(n * 3), Q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { O.set(spread.map(d => (r() - .5) * d), i * 3); Q.set([i / n + r() * .02, r(), r()], i * 3); }
  const U = { t: { value: 0 }, k: { value: k }, c: { value: new THREE.Color(color) }, w: { value: new THREE.Vector3(...vel) } }, m = new THREE.Mesh(quads(n, { o: [O, 3], q: [Q, 3] }), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `attribute vec3 o, q; varying vec2 v; varying float a, s; uniform float t; uniform vec3 w; void main(){ float g = fract(t/${life.toFixed(2)}+q.x); vec3 p = o+w*${life.toFixed(2)}*g*(.7+.6*q.y); p.x += sin(g*5.+q.z*6.3)*g*1.6; p.z += cos(g*4.+q.y*6.3)*g*1.2; vec4 e = modelViewMatrix*vec4(p,1.); float z = mix(${size[0].toFixed(2)}, ${size[1].toFixed(2)}, sqrt(g)), b = q.z*6.3+g*.8; v = position.xy*2.; e.xy += mat2(cos(b),-sin(b),sin(b),cos(b))*position.xy*z; a = smoothstep(0.,.12,g)*pow(1.-g,1.5)*smoothstep(2.,9.,-e.z); s = q.z*30.; gl_Position = projectionMatrix*e; }`, fragmentShader: `varying vec2 v; varying float a, s; uniform float k; uniform vec3 c; ${GLSL_NOISE} void main(){ float d = 1.-length(v); if(d < 0.) discard; float curl=vn(v*2.6+s); float density=vn(v*5.6+vec2(curl*1.7,s))*.37+curl*.63;
    gl_FragColor=vec4(c*(.62+.62*density),smoothstep(.05,.74,d+.6*(density-.5))*(.23+1.15*density)*a*k); }` }));
  m.frustumCulled = false; m.renderOrder = 4; m.userData = { U, tick(t, v = k) { U.t.value = t; U.k.value = v; } }; return m;
}
/** 번지는 불빛 여러 개. list: [x, y, z, 반지름, 색, 세기]. set(i => 0..1) */
export function halos(list) {
  const n = list.length, A = new Float32Array(n * 4), C = new Float32Array(n * 3), c = new THREE.Color(), geo = quads(n, { o: [A, 4], c: [C, 3] }), m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 o; attribute vec3 c; varying vec2 v; varying vec3 k; void main(){ vec4 e = modelViewMatrix*vec4(o.xyz,1.); e.xy += position.xy*2.*o.w; v = position.xy*2.; k = c; gl_Position = projectionMatrix*e; }`, fragmentShader: `varying vec2 v; varying vec3 k; void main(){ float d = length(v); if(d > 1.) discard; gl_FragColor = vec4(k*(exp(-d*d*7.)*.5+exp(-d*d*60.)*1.2)*(1.-d)*(1.-d), 1.); }` }));
  m.userData.set = f => { list.forEach(([x, y, z, r, color, k], i) => { A.set([x, y, z, r], i * 4); c.set(color).multiplyScalar(k * f(i)); C.set([c.r, c.g, c.b], i * 3); }); geo.attributes.c.needsUpdate = true; }; m.userData.set(() => 1); m.frustumCulled = false; m.renderOrder = 3; return m;
}
/** 바닥에 고인 불빛. list: [x, y, z, 폭, 길이, 색, 세기] */
export function pools(list) { const m = many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 v; varying vec3 c; void main(){ v = uv*2.-1.; c = instanceColor; gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 v; varying vec3 c; void main(){ float d = dot(v,v); gl_FragColor = vec4(c*exp(-d*3.)*max(0.,1.-d), 1.); }` }), list.length, (o, i, c) => { const [x, y, z, w, l, color, k] = list[i]; o.position.set(x, y, z); o.scale.set(w, 1, l); c.set(color).multiplyScalar(k); return true; }); m.renderOrder = 2; return m; }

// ---------- 종이 ----------
/** 여백이 있는 사진 카드. 글이 있으면 아래 여백에 손글씨로 적는다. 칸(mw×mh)에 맞춘다 */
export function card(p, mw, mh, { caption = '', note = false, seed = 1, curl = .4, W = 900 } = {}) {
  const a = clamp(p.aspect, note ? .86 : .68, 1.5), hw = note ? 1.22 / a : .91 / a + .09, w = Math.min(mw, mh / hw), H = Math.round(W * hw), m = W * (note ? .065 : .045), pw = W - 2 * m, ph = note ? pw / a : H - 2 * m, r = rng(seed);
  const cv = sheet(W, H, g => { g.fillStyle = '#f8f1e2'; g.fillRect(0, 0, W, H); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(120,90,50,${r() * .04})`; g.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * 3); } drawCover(g, p, m, m, pw, ph); g.strokeStyle = 'rgba(20,30,46,.35)'; g.lineWidth = 2; g.strokeRect(m, m, pw, ph); if (caption) { g.fillStyle = '#1d2c44'; g.textAlign = 'center'; const z = fitFont(g, caption, F.pen, Math.min(W * .125, (H - m - ph) * .72), W * .86); g.fillText(caption, W / 2, (m + ph + H) / 2 + z * .3); } });
  const o = P.printMesh(cv, w, { seed, curl, gloss: .2 }); o.userData.ppt = { p, style: note ? 'polaroid' : 'print', caption }; return o;
}
/** 화면에서 누를 사진과 그 아래 글 */
export const press = (m, slot, key) => { const { w, h } = m.userData; return [{ m, slot, w, h }, ...(key ? [{ m, key, x: 0, y: -h / 2 + w * .1, w: w * .92, h: w * .17 }] : [])]; };
/** 승차권의 글 쪽. 올해에서 새해로 가는 밤기차 */
function fare(g, d, x, y, w, h) {
  const ink = '#16304a', red = '#b23a2c', u = Math.min(w / 8.4, h / 8.4), cx = x + w / 2; g.textAlign = 'center'; g.fillStyle = ink; const head = 'NIGHT TRAIN'; g.font = F.sans(u * .72); { const gap = u * .2, n = [...head], tw = g.measureText(head).width + gap * (n.length - 1); let X = cx - tw / 2; g.textAlign = 'left'; for (const c of n) { g.fillText(c, X, y + u * .95); X += g.measureText(c).width + gap; } }
  g.fillRect(x, y + u * 1.5, w, u * .06); g.fillRect(x, y + u * 1.64, w, u * .02); g.textAlign = 'center';
  const z = fitFont(g, d.year, F.serif, u * 2.05, w * .38), Y = y + u * 3.85; g.fillText(d.year, x + w * .2, Y); g.fillStyle = red; g.fillText(d.next, x + w * .8, Y); g.strokeStyle = ink; g.lineWidth = u * .09; g.lineCap = g.lineJoin = 'round'; g.beginPath(); const a = Y - z * .34, q = w * .06; g.moveTo(cx - q, a); g.lineTo(cx + q, a); g.moveTo(cx + q * .45, a - q * .5); g.lineTo(cx + q, a); g.lineTo(cx + q * .45, a + q * .5); g.stroke();
  g.fillStyle = ink; g.font = F.sans(u * .56); g.fillText('12.31  23:59', x + w * .22, Y + u); g.fillText('1.1  00:00', x + w * .8, Y + u); g.fillRect(x, Y + u * 1.45, w, u * .02);
  const by = Y + u * 1.85; g.strokeStyle = g.fillStyle = red; g.lineWidth = u * .07; g.beginPath(); g.roundRect(x, by, w * .56, u * 1.25, u * .2); g.stroke(); fitFont(g, d.date, F.sans, u * .8, w * .48); g.fillText(d.date, x + w * .28, by + u * .92);
  g.fillStyle = ink; const r = rng(365); for (let X = x + w * .64; X < x + w;) { const b = u * (.03 + r() * .1); if (X + b > x + w) break; g.fillRect(X, by, b, u * 1.25); X += b + u * (.05 + r() * .09); } return [x + w * .28, by + u * .62, w * .56, u * 1.25];
}
/** 승차권 한 장. 사진 옆(가로)이나 아래(세로)에 글. date는 날짜가 찍힌 자리 */
export function ticket(p, d, pw, ph, high = false) {
  const m = .75, side = 8.6, w = high ? Math.max(pw + 2 * m, 13) : pw + side + 3 * m, h = high ? ph + 8.8 + 2.6 * m : Math.max(ph + 2 * m, 9.2), K = Math.min(100, 2000 / Math.max(w, h)), N = 11; let hit;
  const cv = sheet(w * K, h * K, (g, W, H) => { g.fillStyle = '#f3e7cc'; g.fillRect(0, 0, W, H); g.lineWidth = 1.5; for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(52,112,122,${i % 2 ? .13 : .08})`; g.beginPath(); for (let x = 0; x <= W; x += 14) g.lineTo(x, H * (i + .5) / 26 + Math.sin(x / W * 19 + i * .7) * H * .035); g.stroke(); } g.strokeStyle = '#16304a'; g.lineWidth = K * .05; g.strokeRect(K * .32, K * .32, W - K * .64, H - K * .64);
    hit = high ? fare(g, d, m * 1.5 * K, (ph + 1.75 * m) * K, W - 3 * m * K, 8.6 * K) : fare(g, d, (pw + 2 * m) * K, (h / 2 - 3.9) * K, side * K, 8.6 * K); g.globalCompositeOperation = 'destination-out'; const bite = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    for (let i = 0; i <= N * 2; i++) if (high) { bite(W * i / N / 2, 0, K * .16); bite(W * i / N / 2, H, K * .16); } else { bite(0, H * i / N / 2, K * .16); bite(W, H * i / N / 2, K * .16); } });
  return { w, h, cv, px: high ? 0 : -w / 2 + m + pw / 2, py: high ? h / 2 - m - ph / 2 : 0, date: { x: hit[0] / K - w / 2, y: h / 2 - hit[1] / K, w: hit[2] / K, h: hit[3] / K } };
}

// ---------- 플랩 안내판 ----------
const FILL = '봄여름가을겨울밤기차역눈길달별새해ABDEHKMNRSTXYZ0123456789';
/** 넘어가는 글자판. cells: { x, y, z, w, h, seq: [[시각, 글자], …], color } */
export function flaps(cells) {
  const set = [...new Set([' ', ...cells.flatMap(c => c.seq.map(s => s[1]))])], cols = Math.ceil(Math.sqrt(set.length * 1.3)), rows = Math.ceil(set.length / cols), gw = Math.floor(Math.min(200, 2040 / cols)), gh = Math.floor(gw / .74), n = cells.length * 3, A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 3), col = new THREE.Color();
  const map = tex(sheet(cols * gw, rows * gh, g => { g.fillStyle = '#000'; g.fillRect(0, 0, cols * gw, rows * gh); g.fillStyle = '#fff'; g.textAlign = 'center'; set.forEach((ch, i) => { const f = /[ -~]/.test(ch) ? F.sans : F.serif, z = fitFont(g, ch, f, gh * .74, gw * .86); g.fillText(ch, (i % cols + .5) * gw, ((i / cols | 0) + .5) * gh + z * .36); }); }), { srgb: false });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('a', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('c', new THREE.InstancedBufferAttribute(C, 3)); g.instanceCount = n;
  cells.forEach((c, i) => { col.set(c.color ?? '#ffe8bf'); for (let j = 0; j < 3; j++) { A.set([c.x, c.y, (c.z ?? 0) + (j === 2 ? .04 : 0), 0], (i * 3 + j) * 4); B.set([c.w, c.h, 0, 0], (i * 3 + j) * 4); C.set([col.r, col.g, col.b], (i * 3 + j) * 3); } });
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, uniforms: { map: { value: map }, k: { value: 1 } }, vertexShader: `attribute vec4 a, b; attribute vec3 c; varying vec2 u, s; varying vec3 t; varying float l, id; void main(){ bool low = b.w > .5; u = vec2(position.x+.5, low ? .5-.5*position.y : .5+.5*position.y); s = b.xy; t = c; id = b.z; l = .5+.5*abs(cos(a.w)); vec3 p = a.xyz+vec3(position.x*b.x, cos(a.w)*position.y*b.y*.5, sin(a.w)*position.y*b.y*.5); gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 u, s; varying vec3 t; varying float l, id; uniform sampler2D map; uniform float k; void main(){ vec2 q = abs((u-.5)*s)-(s*.5-s.x*.07); float r = length(max(q,0.))-s.x*.045, y = abs(u.y-.5)*s.y; if(r > 0. || y < s.y*.007) discard; vec3 b = mix(vec3(.017,.024,.034), vec3(.055,.068,.085), smoothstep(0.,.5,u.y > .5 ? u.y-.5 : u.y))*l; b += vec3(.10,.11,.12)*smoothstep(s.y*.022,s.y*.010,y)*l; vec2 e = vec2(mod(id,${cols}.), floor(id/${cols}.)); float a = texture2D(map, vec2((e.x+u.x)/${cols}., 1.-(e.y+1.-u.y)/${rows}.)).r; gl_FragColor = vec4(mix(b, t*l*k, smoothstep(.2,.7,a)), 1.); }` }));
  const id = ch => set.indexOf(ch), D = .1; m.frustumCulled = false; m.userData = { map, tick(t) { cells.forEach((c, i) => { let j = 0; while (j < c.seq.length - 1 && c.seq[j + 1][0] <= t) j++; const u = j ? clamp((t - c.seq[j][0]) / D) : 1, now = id(c.seq[j][1]), was = j ? id(c.seq[j - 1][1]) : now, a = u * u * Math.PI, o = i * 12, w = (q, ang, ch, low) => { A[o + q * 4 + 3] = ang; B[o + q * 4 + 2] = ch; B[o + q * 4 + 3] = low; }; w(0, 0, now, 0); w(1, Math.PI, u < 1 ? was : now, 1); a < Math.PI / 2 ? w(2, a, was, 0) : w(2, a, now, 1); }); g.attributes.a.needsUpdate = g.attributes.b.needsUpdate = true; } }; m.userData.tick(0); return m;
}
/** 한 줄을 칸으로 나눈다. from부터 몇 번 넘어가다 제 글자에서 멈춘다 */
export function flapRow(text, cx, cy, maxW, maxH, { from = .3, step = .06, turns = 6, seed = 1, z = 0, color, gap = .06 } = {}) {
  const ch = [...text], n = ch.length, w = Math.min(maxW / n, maxH * .74), r = rng(seed); return { w: w * n, h: w / .74, cells: ch.map((c, i) => { const k = turns + (r() * 3 | 0), t0 = from + i * step; return { x: cx + (i - (n - 1) / 2) * w, y: cy, z, w: w * (1 - gap), h: w / .74, color, seq: [[-1, ' '], ...[...Array(k)].map((_, j) => [t0 + j * .115, FILL[r() * FILL.length | 0]]), [t0 + k * .115, c]] }; }) };
}

// ---------- 소품 ----------
/** 여행 가방 */
export function suitcase(w, h, d) {
  const G = new THREE.Group(), hide = new PH({ color: '#7a3d1e', roughness: .5, clearcoat: .3, clearcoatRoughness: .4 }), dark = new S({ color: '#3a1c0e', roughness: .6 }); solid(box(w, h, d, 0, h / 2, 0, .9), hide, G); solid(fuse([box(w + .12, .22, d + .12, 0, h * .6, 0, .1), ...[-.3, .3].map(x => box(1.5, h + .16, d + .16, x * w, h / 2, 0, .3))]), dark, G);
  const cs = []; for (const x of [-1, 1]) for (const y of [0, 1]) for (const z of [-1, 1]) cs.push(box(1.7, 1.5, 1.7, x * (w / 2 - .75), y * h + (y ? -.65 : .65), z * (d / 2 - .75), .8)); solid(fuse([...cs, ...[-.3, .3].map(x => box(1.0, 1.1, .3, x * w, h * .6, d / 2 + .12, .12))]), brass(), G); return G;
}
/** 황동 손잡이 틀에 든 뜨거운 차 한 잔 */
export function tea() {
  const G = new THREE.Group(), glass = new PH({ color: '#dfeef2', transparent: true, opacity: .26, roughness: .04, clearcoat: 1, depthWrite: false, side: 2 }), liquid = new PH({ color: '#a8480f', emissive: '#7a2c05', emissiveIntensity: .8, roughness: .12, clearcoat: 1 });
  solid(tube(2.02, 1.86, 5, 0, 3.2, 0, 0, 32), liquid, G); const t = solid(new THREE.CylinderGeometry(2.2, 2, 6.6, 36, 1, true).translate(0, 4, 0), glass, G); t.castShadow = false;
  const bars = [...Array(18)].map((_, i) => box(.13, 2.9, .1, Math.cos(i / 18 * TAU) * 2.27, 2.2, Math.sin(i / 18 * TAU) * 2.27, .04, [0, -i / 18 * TAU, i % 2 ? .3 : -.3])); solid(fuse([tube(2.4, 2.55, .45, 0, .25, 0, 0, 36), ...[.7, 3.7].map(y => new THREE.TorusGeometry(2.3, .15, 8, 40).rotateX(Math.PI / 2).translate(0, y, 0)), new THREE.TorusGeometry(1.35, .19, 8, 28).translate(3.5, 2.3, 0), ...bars, tube(.09, .09, 7, .9, 6, .2, [0, 0, -.2], 8)]), brass(), G); return G;
}
/** 주름 갓을 쓴 탁상 등 */
export function lamp(k = 5) {
  const G = new THREE.Group(); solid(fuse([tube(1.9, 2.3, .6, 0, .3, 0, 0, 32), tube(.28, .4, 7, 0, 3.9, 0, 0, 16), new THREE.SphereGeometry(.62, 18, 12).translate(0, 1.5, 0), tube(1.5, 1.5, .18, 0, 11, 0, 0, 24)]), brass(), G);
  const g = new THREE.CylinderGeometry(1.7, 3.7, 4.4, 72, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 + (i % 2 ? .035 : -.035); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = (p.getY(i) < 0 ? 1.25 : .5) * (i % 2 ? 1 : .72); c.set([v, v, v], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb45a').multiplyScalar(k * .4), vertexColors: true, side: 2 })); m.position.y = 8.8; G.add(m); return G;
}
/** 창가 자리: 접이식 탁자, 창, 커튼, 등과 찻잔. 탁자 윗면이 y=0이고 창은 뒤쪽 z=back에 있다 */
export function cabin(scene, { half, back, front, sill = 2.6, winH = 26, teaAt, lampAt, warm = 1, shadow = 1024, moon = [.18, .2] }) {
  solid(fuse([box(half * 2, 1.2, front - back - 1.2, 0, -.6, (front + back) / 2 + .6, .5)]), wood(), scene); solid(fuse([box(half * 2 + .5, .5, .5, 0, -.35, front, .2), ...[-1, 1].map(s => box(.5, .5, front - back, s * half, -.35, (front + back) / 2, .2))]), brass(), scene);
  const W = half * 2 - 5, y = sill + winH / 2, big = half * 2 + 46; solid(fuse([wall(0, 9, big, 58, [[0, y, W, winH]], 1.6, back - 1.6, 2.4), box(W + 3, .9, 3, 0, sill - .5, back + .7, .3)]), wood('#c9a08a'), scene); solid(fuse([rim(W, winH, .55, .7, 0, y, back, 2.4), box(.5, winH, .5, 0, y, back - .8, .15), tube(.28, .28, W + 14, 0, sill + winH + 1.4, back + 1.6, [0, 0, Math.PI / 2], 12)]), brass(), scene);
  const view = outside(230, 120, { hz: -.02, moon }); view.position.set(0, y + 6, back - 70); scene.add(view); for (const s of [-1, 1]) { const c = curtain(8.5, winH + 3, 4, .75, velvet('#5c1626')); c.position.set(s * (W / 2 + .6), y, back + 1.6); scene.add(c); }
  const T = tea(), L = lamp(); T.position.set(...teaAt); L.position.set(...lampAt); scene.add(T, L); const puff = steam(9, 5, { spread: [1.4, .2, 1.4], vel: [0, 3, 0], life: 2.8, size: [1.2, 4.6], color: '#ffe9cf', k: .16 }); puff.position.set(teaAt[0], teaAt[1] + 6.8, teaAt[2]); scene.add(puff);
  const key = new THREE.SpotLight('#ffbe7c', 5.2 * warm, 0, .74, .6, 0); key.position.set(lampAt[0] * 1.35, 50, lampAt[2] + 12); key.target.position.set(0, 0, (front + back) / 2 + 3); key.castShadow = true; key.shadow.mapSize.set(shadow, shadow); key.shadow.radius = 5; key.shadow.bias = -.0005; key.shadow.normalBias = .04; key.shadow.camera.near = 12; key.shadow.camera.far = 130; const bulb = new THREE.PointLight('#ff9c48', 260, 0, 1.7); bulb.position.set(lampAt[0], lampAt[1] + 8, lampAt[2] + 1.5); const moonL = new THREE.DirectionalLight('#7fb4e6', 1.1); moonL.position.set(-14, 26, -30); const pass = new THREE.DirectionalLight('#ffd9a8', 0); scene.add(key, key.target, bulb, moonL, pass);
  const ghost = halos([[lampAt[0] * .8, sill + 9, back - 3, 9, '#ff9a48', .5], [lampAt[0], lampAt[1] + 8.4, lampAt[2] + 1, 12, '#ff9a48', .55]]); scene.add(ghost);
  // 창밖 등불이 지날 때마다 따뜻한 빛이 탁자를 훑는다
  return { view, tick(t, T0) { view.userData.U.s.value = T0 * .55; puff.userData.tick(t); const u = ((t / 2.5) % 1 + 1) % 1, a = Math.exp(-(((u - .5) * 6) ** 2)); pass.intensity = a * 1.1; pass.position.set(lerp(44, -44, u), 24, -26); } };
}
export { P };
