import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mk, tex, rng, TAU, drawCover, F, lerp, clamp, fitFont } from './util.js';
import { GLSL_NOISE } from './post.js';

// ---------- 절차적 텍스처 ----------
function noise2(seed) {
  const r = rng(seed), P = new Uint8Array(512), G = new Float32Array(256); for (let i = 0; i < 256; i++) { P[i] = i; G[i] = r(); } for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0;[P[i], P[j]] = [P[j], P[i]]; } for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const v = (x, y) => G[P[P[x & 255] + (y & 255)]];
  const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return lerp(lerp(v(i, j), v(i + 1, j), a), lerp(v(i, j + 1), v(i + 1, j + 1), a), b); };
  return { n, f: (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * n(x, y); x *= 2.03; y *= 2.03; a *= .5; } return s; } };
}
let cache = {}; const once = (k, f) => cache[k] ??= f(); export const forgetProps = () => { cache = {}; }; // 그래픽 장치가 멈추면 그려 둔 무늬도 사라지므로 다시 그리게 한다
const pixels = (w, h, fn) => { const [c, g] = mk(w, h), d = g.createImageData(w, h); let i = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = fn(x, y); d.data[i++] = p[0]; d.data[i++] = p[1]; d.data[i++] = p[2]; d.data[i++] = 255; } g.putImageData(d, 0, 0); return c; };

export const woodMat = () => once('wood', () => {
  const { n, f } = noise2(7), S = 1024, B = new Float32Array(S * S);
  const col = pixels(S, S, (x, y) => {
    const pl = Math.floor(x / 256), u = (x % 256) / 256, X = x / 256 + pl * 9.7, Y = y / 1024 + pl * 3.1;
    const kd = ((u - .3 - .4 * n(pl * 5.1, 2.5)) * .9) ** 2 + ((y / 1024 - .3 - .4 * n(pl * 7.7, 4.5)) * 3.4) ** 2, knot = Math.exp(-kd * 700), warp = f(X * 1.3, Y * 2.2) * 2.4 + .34 * Math.exp(-kd * 34), ring = Math.sin((X * 5 + warp * 3.2) * 6.283) * .5 + .5, fib = n(x * .42 + pl * 50, y * .012) * .6 + n(x * .9, y * .03 + 9) * .4, gap = Math.min(u, 1 - u) < .007 ? .22 : 1;
    const k = (.42 + .3 * ring * f(X * 3, Y * 5) * 1.6 + .32 * fib + (n(pl * 3.3, 1.5) - .5) * .28) * gap * (1 - .5 * knot); B[y * S + x] = k; return [clamp(k * 176, 0, 255), clamp(k * 103, 0, 255), clamp(k * 60, 0, 255)];
  });
  const bmp = pixels(S, S, (x, y) => { const v = B[y * S + x] * 230; return [v, 255 - v * .62, v]; }), relief = tex(bmp, { srgb: false, repeat: [3, 3] }); // 빨강은 요철, 초록은 거칠기
  return new THREE.MeshPhysicalMaterial({ map: tex(col, { repeat: [3, 3], aniso: 16 }), bumpMap: relief, bumpScale: 1.6, roughnessMap: relief, roughness: .66, clearcoat: .22, clearcoatRoughness: .34 });
});
const leather = () => once('leather', () => { const r = rng(4), S = 512, pts = []; const N = 34; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push([(i + r()) / N, (j + r()) / N]); return tex(pixels(S, S, (x, y) => { const u = x / S * N, v = y / S * N, a = Math.floor(u), b = Math.floor(v); let d1 = 9, d2 = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = pts[((b + j + N) % N) * N + (a + i + N) % N], dx = (p[0] * N % 1) + a + i - u, dy = (p[1] * N % 1) + b + j - v, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } const e = clamp((Math.sqrt(d2) - Math.sqrt(d1)) * 3.2) * 215 + 20; return [e, e, e]; }), { srgb: false, repeat: [.34, .34] }); });
const brushed = () => once('brushed', () => { const { n } = noise2(31); return tex(pixels(512, 512, (x, y) => { const v = 150 + 70 * n(x * .02, y * 1.3) + 25 * n(x * .3, y * .9); return [v, v, v]; }), { srgb: false, repeat: [.3, .3] }); });
const paperBump = () => once('paper', () => { const { f } = noise2(12); return tex(pixels(512, 512, (x, y) => { const v = 90 + 130 * f(x * .16, y * .16); return [v, v, v]; }), { srgb: false, repeat: [2, 2] }); });
export const windowGobo = () => once('gobo', () => {
  const [c, g] = mk(1024, 1024), r = rng(19); g.fillStyle = '#0d0d10'; g.fillRect(0, 0, 1024, 1024); g.filter = 'blur(7px)';
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { g.fillStyle = '#fff'; g.fillRect(150 + i * 372, 60 + j * 308, 346, 284); }
  g.filter = 'blur(11px)'; g.fillStyle = 'rgba(8,10,12,.8)'; g.strokeStyle = 'rgba(8,10,12,.85)';
  for (let b = 0; b < 7; b++) { let x = 1000 - r() * 240, y = r() * 900, a = Math.PI + (r() - .5) * 1.2; for (let i = 0; i < 16; i++) { const X = x + Math.cos(a) * 34, Y = y + Math.sin(a) * 34; g.lineWidth = 9 - i * .45; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); x = X; y = Y; a += (r() - .5) * .5; for (const s of [-1, 1]) { g.save(); g.translate(x, y); g.rotate(a + s * (.7 + r() * .5)); g.beginPath(); g.ellipse(27, 0, 29, 10, 0, 0, TAU); g.fill(); g.restore(); } } }
  return tex(c);
});
export function envMap(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(.03, .026, .03);
  const panel = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ side: 2, uniforms: { c: { value: new THREE.Color(c).multiplyScalar(k * 1.3) } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform vec3 c; void main(){ vec2 e=smoothstep(vec2(0.),vec2(.2),v)*smoothstep(vec2(0.),vec2(.2),1.-v); gl_FragColor=vec4(c*(.2+.8*e.x*e.y)*(.7+.6*v.y),1.); }' })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) panel(3.1, 2.3, -9, 1 + j * 2.6, -2.5 + i * 3.5, '#ffd6a0', 11);
  panel(9, 3, 2, 10, 2, '#fff0dc', 2.2); panel(3, 8, 10, 2, 3, '#8fb4e8', 1.7); panel(.4, 9, 6.5, 2.5, 7, '#fff2de', 5); panel(7, .35, -3, 6.5, 8, '#ffe6c4', 4); panel(12, 5, 0, 1, 12, '#ffcfa0', .35); panel(20, 20, 0, -7, 0, '#3a2014', .6);
  // 좁은 스트립과 차가운 천창을 둬서 원통, 곡면, 모따기에 서로 다른 반사가 걸린다.
  panel(.28, 7, -5.2, 1, 8, '#fff7dd', 6); panel(.22, 6, -4.6, 1, 8, '#daeaff', 4);
  panel(8, 1.6, 1, 7, -8, '#acccff', 3.2); panel(7, 2, 0, -5, 6, '#d59666', .58);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .009).texture;
  p.dispose(); for (const m of s.children) { m.geometry.dispose(); m.material.dispose(); } return t;
}
export function sunLight(scene, { pos = [-34, 46, 16], at = [0, 0, 0], color = '#ffc98a', k = 7, angle = .52, gobo = true, size = 2048 } = {}) {
  const l = new THREE.SpotLight(color, k, 0, angle, .35, 0); l.position.set(...pos); l.target.position.set(...at); l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.radius = 3.5; l.shadow.bias = -.0004; l.shadow.normalBias = .03; l.shadow.camera.near = 8; l.shadow.camera.far = 190; if (gobo) l.map = windowGobo(); scene.add(l, l.target); return l;
}

// ---------- 인화지 ----------
export function printCanvas(p, { style = 'print', caption = '', stamp = '', W = 760 } = {}) {
  const port = p.aspect < 1.05, pol = style === 'polaroid', H = pol ? W * 1.22 : port ? W * 1.45 : W * .72, m = W * (pol ? .065 : .045), [c, g] = mk(W, Math.round(H)), r = rng(Math.round(p.aspect * 999) + W);
  g.fillStyle = pol ? '#f6f1e6' : '#fbf7ee'; g.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,90,50,${r() * .035})`; g.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3); }
  const pw = W - 2 * m, ph = pol ? pw : H - 2 * m; drawCover(g, p, m, m, pw, ph); g.strokeStyle = 'rgba(30,18,10,.35)'; g.lineWidth = 2; g.strokeRect(m, m, pw, ph);
  const s = g.createLinearGradient(0, 0, W, H); s.addColorStop(0, 'rgba(255,240,210,.10)'); s.addColorStop(.5, 'rgba(255,240,210,0)'); s.addColorStop(1, 'rgba(60,20,30,.12)'); g.fillStyle = s; g.fillRect(m, m, pw, ph);
  if (stamp && !pol) { g.font = F.sans(W * .043); g.textAlign = 'right'; g.shadowColor = '#ff4a10'; g.shadowBlur = 9; g.fillStyle = '#ffa04a'; g.fillText(stamp, W - m * 1.9, H - m * 1.95); g.shadowBlur = 0; }
  if (caption && pol) { g.fillStyle = '#33302f'; g.textAlign = 'center'; fitFont(g, caption, F.pen, W * .125, W * .84); g.save(); g.translate(W / 2, H * .935); g.rotate(-.02); g.fillText(caption, 0, 0); g.restore(); }
  return c;
}
export function printMesh(canvas, width, { curl = .4, seed = 1, gloss = .35 } = {}) {
  const a = canvas.width / canvas.height, h = width / a, g = new THREE.PlaneGeometry(width, h, 14, 18), P = g.attributes.position, r = rng(seed), k1 = (r() - .3) * curl, k2 = r() * curl, tw = (r() - .5) * curl;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) / width * 2, y = P.getY(i) / h * 2; P.setZ(i, k1 * x * x * .5 + k2 * y * y * .55 + tw * x * y * .5 + .03); } g.computeVertexNormals();
  const grp = new THREE.Group(), f = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: tex(canvas), roughness: .5, clearcoat: gloss, clearcoatRoughness: .2, bumpMap: paperBump(), bumpScale: .12 }));
  const b = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e9dfca', roughness: .85, side: THREE.BackSide })); f.castShadow = b.castShadow = true; f.receiveShadow = b.receiveShadow = true; grp.add(f, b); grp.userData = { w: width, h }; return grp;
}
export const paperMat = map => new THREE.MeshStandardMaterial({ map, roughness: .88, bumpMap: paperBump(), bumpScale: .5 });

// ---------- 필름카메라 ----------
export function filmCamera(year) {
  const G = new THREE.Group(), M = (g, m, x = 0, y = 0, z = 0, par = G) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  const chrome = new THREE.MeshPhysicalMaterial({ color: '#d0cfca', metalness: 1, anisotropy: .42, roughness: .36, roughnessMap: brushed(), bumpMap: brushed(), bumpScale: .13 }), shiny = new THREE.MeshStandardMaterial({ color: '#e8e2d8', metalness: 1, roughness: .14 }), black = new THREE.MeshPhysicalMaterial({ color: '#0b0b0d', metalness: .6, roughness: .36, clearcoat: .5, clearcoatRoughness: .25 }), skin = new THREE.MeshPhysicalMaterial({ color: '#17120f', roughness: .62, bumpMap: leather(), bumpScale: 2.6, clearcoat: .18, clearcoatRoughness: .5 });
  const glass = (c = '#0a0d16', ir = 1) => new THREE.MeshPhysicalMaterial({ color: c, metalness: .1, roughness: .03, clearcoat: 1, clearcoatRoughness: .02, iridescence: ir, iridescenceIOR: 1.7, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 420, envMapIntensity: 1.5 });
  M(new RoundedBoxGeometry(13.8, 5.4, 3.3, 8, 1.1), skin); M(new RoundedBoxGeometry(14, 2, 3.45, 8, .62), chrome, 0, 3.35); M(new RoundedBoxGeometry(14, .95, 3.45, 8, .4), chrome, 0, -2.95); M(new RoundedBoxGeometry(5, .8, 2.9, 8, .3), chrome, -.2, 4.45);
  for (const [x, w, h] of [[3.9, 2.1, 1.05], [-.2, 1.5, .62], [-3.6, .9, .7]]) { M(new RoundedBoxGeometry(w + .32, h + .32, .3, 4, .12), black, x, 3.4, 1.68); M(new RoundedBoxGeometry(w, h, .2, 4, .08), glass('#141a26', .6), x, 3.4, 1.8); }
  // 상판 다이얼
  const knurl = (r, h, n = 72) => { const s = new THREE.Shape(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU, R = r * (i % 2 ? 1 : .965); i ? s.lineTo(Math.cos(a) * R, Math.sin(a) * R) : s.moveTo(Math.cos(a) * R, Math.sin(a) * R); } const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .03, bevelThickness: .04, bevelSegments: 2 }); return g; };
  const top = (r, h, x, m = shiny, n) => { const o = M(knurl(r, h, n), m, x, 4.35, 0); o.rotation.x = -Math.PI / 2; return o; };
  top(1.02, .55, 3.4); top(1.0, .7, -5.2);
  { const [c, g] = mk(256, 256); g.fillStyle = '#17171a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f4ead8'; g.font = F.sans(24); g.textAlign = 'center'; ['1000', '500', '250', '125', '60', '30', '15', '8', '4', '2', '1', 'B'].forEach((s, i) => { g.save(); g.translate(128, 128); g.rotate(i / 12 * TAU); g.fillStyle = s === '125' ? '#ff7a3c' : '#f4ead8'; g.fillText(s, 0, -90); g.restore(); }); const d = M(new THREE.CircleGeometry(.96, 48), new THREE.MeshStandardMaterial({ map: tex(c), roughness: .45, metalness: .3 }), 3.4, 4.97, 0); d.rotation.x = -Math.PI / 2; }
  M(new THREE.CylinderGeometry(.52, .6, .3, 40), chrome, 5.15, 4.48); const button = M(new THREE.CylinderGeometry(.34, .34, .5, 40), shiny, 5.15, 4.75);
  const lever = new THREE.Group(); lever.position.set(5.15, 4.45, -.35); G.add(lever); M(new RoundedBoxGeometry(2.7, .16, .62, 4, .08), shiny, 1.0, 0, -.55, lever).rotation.y = .32; M(new RoundedBoxGeometry(.8, .3, .7, 4, .12), black, 2.2, 0, -.98, lever).rotation.y = .32;
  for (const s of [-1, 1]) M(new THREE.TorusGeometry(.32, .08, 12, 28), shiny, s * 7.12, 2.7, 0).rotation.y = Math.PI / 2;
  // 렌즈
  const L = new THREE.Group(); L.position.set(-.2, -.1, 1.6); G.add(L); const lathe = (pts, m) => { const o = M(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 96), m, 0, 0, 0, L); o.rotation.x = Math.PI / 2; return o; };
  lathe([[3.25, 0], [3.25, .32], [3.12, .42], [2.9, .42]], shiny); lathe([[2.92, .4], [2.92, .95], [2.85, 1.0]], black); { const o = M(knurl(2.98, .75, 90), black, 0, 0, 1.0, L); } lathe([[2.8, 1.75], [2.8, 2.15], [2.72, 2.2]], chrome); { M(knurl(2.72, .55, 60), black, 0, 0, 2.2, L); }
  lathe([[2.62, 2.75], [2.62, 3.4], [2.55, 3.52], [2.42, 3.52], [2.36, 3.4], [2.3, 3.1], [1.86, 2.75]], black);
  { const [c, g] = mk(1024, 1024), s = `YEAR END  1:1.4  f=50mm   ·   365 DAYS OF ${year}   ·   `; g.fillStyle = '#0d0d0f'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#efe6d4'; g.font = F.sans(52); g.textAlign = 'center';[...s].forEach((ch, i) => { g.save(); g.translate(512, 512); g.rotate(i / s.length * TAU); g.fillText(ch, 0, -424); g.restore(); }); const o = M(new THREE.RingGeometry(1.86, 2.36, 96), new THREE.MeshStandardMaterial({ map: tex(c), roughness: .42, metalness: .3 }), 0, 0, 3.0, L); }
  // 50 mm 경통: 회전하는 거리계, 황동 경계선, 앞쪽 필터 나사산과 안쪽 차광 홈
  {
    const [c, g] = mk(2048, 64); g.fillStyle = '#101114'; g.fillRect(0, 0, 2048, 64);
    g.textAlign = 'center'; g.font = '500 28px sans-serif';
    const scale = ['∞','15','10','7','5','4','3.5','3','2.5','2','1.8','1.5','1.2','1','.9','.8','.7'];
    scale.forEach((v,i) => {
      const x = 32 + 85*i; g.fillStyle = i===4 ? '#ff6928' : '#e2ddca'; g.fillText(v,x,32);
      g.fillRect(x-2,40,4,19); for (let j=1;j<5;j++) g.fillRect(x+17*j,49,2,10);
    });
    const ring = M(new THREE.CylinderGeometry(2.806,2.806,.35,128,1,true), new THREE.MeshStandardMaterial({map:tex(c),metalness:.45,roughness:.35}),0,0,1.95,L);
    ring.rotation.x = Math.PI/2; ring.rotateY(1.35);
    const gold = new THREE.MeshStandardMaterial({color:'#d4a15c',metalness:1,roughness:.24});
    for (const [r,z,a] of [[2.83,1.76,.024],[2.63,2.82,.026],[2.57,3.5,.017]]) M(new THREE.TorusGeometry(r,a,6,112),gold,0,0,z,L);
    const ribs = new THREE.InstancedMesh(new THREE.TorusGeometry(1,.007,5,112),black,12), obj = new THREE.Object3D();
    for (let i=0;i<12;i++) {
      const r = i<5 ? 2.32+.012*i : 1.53+.051*(i-5);
      obj.position.z = i<5 ? 3.20+.052*i : 2.02+.14*(i-5); obj.scale.set(r,r,2); obj.updateMatrix(); ribs.setMatrixAt(i,obj.matrix);
    }
    L.add(ribs);
  }
  const dome = (r, bulge, z, m) => { const R = (r * r + bulge * bulge) / (2 * bulge), g = new THREE.SphereGeometry(R, 64, 32, 0, TAU, 0, Math.asin(r / R)); g.rotateX(Math.PI / 2); g.translate(0, 0, bulge - R); return M(g, m, 0, 0, z, L); };
  lathe([[1.9, 2.95], [1.5, 1.9], [1.3, .9], [0, .85]], new THREE.MeshStandardMaterial({ color: '#060608', roughness: .6, side: 2 }));
  dome(1.25, .25, 1.0, glass('#120a1c', 1));
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0, transparent: true }), pupil = M(new THREE.CircleGeometry(1.32, 64), pupilMat, 0, 0, 1.45, L); pupil.castShadow = false;
  const blades = new THREE.Group(); blades.position.z = 1.55; L.add(blades); const bs = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(2.4, 0), new THREE.Vector2(2.4, 2.1), new THREE.Vector2(-.95, 2.1)]); const bm = new THREE.MeshStandardMaterial({ color: '#17171b', metalness: .85, roughness: .36, side: 2 }); for (let i = 0; i < 7; i++) { const b = new THREE.Group(); b.rotation.z = i / 7 * TAU; const m = M(new THREE.ShapeGeometry(bs), bm, 0, 0, i * .008, b); m.castShadow = false; blades.add(b); b.userData.m = m; }
  const front = dome(1.86, .42, 2.72, new THREE.MeshPhysicalMaterial({ color: '#05070c', transparent: true, opacity: .16, roughness: .02, clearcoat: 1, clearcoatRoughness: .01, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessMinimum: 200, iridescenceThicknessMaximum: 460, specularIntensity: 1, envMapIntensity: 2.6, depthWrite: false })); front.castShadow = false;
  // 코팅한 유리알마다 창이 한 번씩 비친다. 보는 방향이 바뀌면 저마다 다른 빠르기로 미끄러진다
  const glint = M(new THREE.CircleGeometry(1.84, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 p; varying vec3 d; void main(){ p = position.xy/1.84; vec4 w = modelMatrix*vec4(position,1.); d = cameraPosition-w.xyz; p = mat2(modelMatrix)*p; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec2 p; varying vec3 d;
    vec3 pane(float curve, vec3 tint, float k){ vec3 r = reflect(-normalize(d), normalize(vec3(p*curve, 1.))), W = normalize(vec3(-.5,.52,.7)), A = normalize(cross(vec3(0.,1.,0.), W)), B = cross(W, A); float f = dot(r, W); if(f < .05) return vec3(0.);
      vec2 q = vec2(dot(r,A), dot(r,B))/f, e = 1.-smoothstep(vec2(.30,.42),vec2(.34,.46),abs(q)); float bar = smoothstep(.018,.034,abs(q.x))*smoothstep(.018,.034,abs(abs(q.y)-.15)); return tint*k*e.x*e.y*(.12+.88*bar); }
    void main(){ float R = length(p); vec3 c = pane(.62, vec3(1.,.86,.68), .85)+pane(-.5, vec3(.62,.25,1.), .5)+pane(1.25, vec3(.2,.85,.6), .42)+pane(-1.05, vec3(1.,.42,.16), .4)+pane(2.3, vec3(.35,.5,1.), .5);
      // 코팅의 광로차가 보는 각도에 따라 바뀐다. 파장별 반사와 가장자리 프레넬.
      float cosI = clamp(dot(normalize(d),normalize(vec3(.47*p,1.))),0.,1.);
      float path = 2.*1.38*(315.+45.*R*R)*sqrt(.475+.525*cosI*cosI);
      vec3 coat = .5+.5*cos(path*6.283185/vec3(650.,530.,455.));
      c = c*(.72+.52*coat)+coat*(.012+.26*pow(1.-cosI,3.)+.046*pow(R,6.));
      c += mix(vec3(.32,.1,.5), vec3(.05,.3,.34), smoothstep(.55,1.,R))*pow(R,5.)*.2; gl_FragColor = vec4(c*(1.-smoothstep(.93,1.,R)), 1.); }` }), 0, 0, 2.98, L); glint.castShadow = glint.receiveShadow = false; glint.renderOrder = 3;
  // 좁아지는 조리개: open 0..1
  const iris = o => blades.children.forEach(b => { b.userData.m.position.x = -.5; b.userData.m.position.y = lerp(.06, 1.5, o); });
  return { G, L, lever, button, iris, pupilMat };
}
// ---------- 탁상달력 ----------
const MONTH = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'], TINT = ['#3f5f86', '#6d5a8c', '#4f8a5b', '#d9798c', '#3f9a78', '#2f8aa8', '#1f74b8', '#d9822e', '#b8742c', '#b5482c', '#7a5236', '#a8242c'];
function monthPage(year, m) { // 그해 그달의 실제 날짜로 그린다
  const W = 720, H = 600, [c, g] = mk(W, H); g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, W, H); g.fillStyle = TINT[m]; g.fillRect(0, 0, W, 176); g.fillStyle = '#fff8ea'; g.textAlign = 'left'; g.font = F.serif(150); g.fillText(String(m + 1), 34, 146); g.textAlign = 'right'; g.font = F.sans(44); g.fillText(MONTH[m], W - 34, 92); g.font = F.sans(34); g.fillText(String(year), W - 34, 142);
  const first = new Date(Number(year), m, 1).getDay(), days = new Date(Number(year), m + 1, 0).getDate(), X = d => 66 + (d % 7) * 98, Y = d => 262 + Math.floor(d / 7) * 60; g.textAlign = 'center'; g.font = F.sans(20); ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((s, i) => { g.fillStyle = i ? '#8d8272' : '#c0392b'; g.fillText(s, X(i), 210); }); g.font = F.sans(36);
  for (let d = 1; d <= days; d++) { const q = first + d - 1; g.fillStyle = q % 7 ? '#2c2825' : '#c0392b'; g.fillText(String(d), X(q), Y(q)); }
  if (m === 11) { const q = first + 30; g.strokeStyle = '#d4202c'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 44; i++) { const a = -2 + i / 44 * 6.9, k = 1 + i * .0045; g.lineTo(X(q) + Math.cos(a) * 41 * k, Y(q) - 13 + Math.sin(a) * 31 * k); } g.stroke(); } return tex(c);
}
/** 넘어가는 탁상달력. turn(0..1): 1월에서 12월까지. 밑면이 y=0이다 */
export function deskCalendar(year) {
  const G = new THREE.Group(), w = 9.6, h = 8, A = .3, top = h * Math.cos(A) + .25, card = new THREE.MeshStandardMaterial({ color: '#5a3a2c', roughness: .8 }), wire = new THREE.MeshStandardMaterial({ color: '#e6d3ac', metalness: 1, roughness: .25 });
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w + .5, h + .3, .12), card), P = new THREE.Group(); b.position.y = -h / 2 - .1; P.position.set(0, top, s * .1); P.rotation.x = -s * A; b.castShadow = b.receiveShadow = true; P.add(b); G.add(P); }
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + .5, .12, 2 * h * Math.sin(A)), card); base.position.y = .06; base.castShadow = true; G.add(base);
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(.34, .05, 8, 24), wire, 22), o = new THREE.Object3D(); for (let i = 0; i < 22; i++) { const q = (i - 10.5) * .42; o.position.set(q, top + .02, 0); o.rotation.set(0, Math.PI / 2, 0); o.updateMatrix(); rings.setMatrixAt(i, o.matrix); } rings.castShadow = true; G.add(rings);
  const N = 12, back = new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: .9, side: THREE.BackSide }), pages = [...Array(12)].map((_, m) => { const g = new THREE.PlaneGeometry(w, h, 1, N), f = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: monthPage(year, m), roughness: .85, bumpMap: paperBump(), bumpScale: .3 })), b = new THREE.Mesh(g, back), P = new THREE.Group(); f.castShadow = b.castShadow = f.receiveShadow = true; P.add(f, b); P.position.y = top; G.add(P); return { P, g }; });
  G.userData = { top, w, turn(k) { // 종이가 넘어갈 때는 뒤처지는 끝이 휜다
    pages.forEach(({ P, g }, m) => { const u = m === 11 ? 0 : clamp(k * 11 * .82 - m * .82 + (k >= 1 ? 1 : 0)), e = u * u * (3 - 2 * u), z = .2 + (11 - m) * .02, a = -A - e * (TAU - 2 * A), bend = Math.sin(e * Math.PI) * .95, q = g.attributes.position; let y = -.12, d = z * (1 - 2 * e);
      for (let r = 0; r <= N; r++) { const f = a + bend * (r / N) ** 1.4; for (const s of [0, 1]) q.setXYZ(r * 2 + s, (s - .5) * w, y, d); y -= Math.cos(f) * h / N; d -= Math.sin(f) * h / N; } q.needsUpdate = true; g.computeVertexNormals(); }); } }; G.userData.turn(0); return G;
}
// ---------- 겨울 책상 ----------
export function mug() {
  const G = new THREE.Group(), M = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); return o; }, glaze = new THREE.MeshPhysicalMaterial({ color: '#a83228', roughness: .32, clearcoat: .8, clearcoatRoughness: .18, side: 2 }), cream = new THREE.MeshPhysicalMaterial({ color: '#f3e8d2', roughness: .4, clearcoat: .6, side: 2 });
  M(new THREE.LatheGeometry([[0, 0], [2.35, 0], [2.6, .25], [2.72, 1.6], [2.75, 4.7], [2.68, 4.86]].map(p => new THREE.Vector2(...p)), 64), glaze); M(new THREE.LatheGeometry([[2.68, 4.86], [2.52, 4.8], [2.46, 3.4], [2.3, .5], [0, .4]].map(p => new THREE.Vector2(...p)), 64), cream);
  for (const y of [1.3, 1.7, 3.6]) M(new THREE.TorusGeometry(2.74, .05, 6, 64), cream).position.y = y; for (const o of G.children.slice(2)) o.rotation.x = Math.PI / 2; const hd = M(new THREE.TorusGeometry(1.25, .32, 14, 30, Math.PI), glaze); hd.rotation.z = -Math.PI / 2; hd.position.set(2.68, 2.5, 0);
  const coco = M(new THREE.CircleGeometry(2.48, 48), new THREE.MeshPhysicalMaterial({ color: '#4a2414', roughness: .28, clearcoat: .7 })); coco.rotation.x = -Math.PI / 2; coco.position.y = 4.2; const r = rng(6), soft = new THREE.MeshStandardMaterial({ color: '#fff4e4', roughness: .95 });
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r(), q = .5 + r() * 1.1, o = M(new RoundedBoxGeometry(.86, .62, .86, 4, .24), soft); o.position.set(Math.cos(a) * q, 4.36 + r() * .1, Math.sin(a) * q); o.rotation.set(r() * .3, r() * 3, r() * .3); } return G;
}
export function books(list) { // [가로, 두께, 깊이, 색, 틀어진 각]
  const G = new THREE.Group(), page = new THREE.MeshStandardMaterial({ color: '#e9dcc0', roughness: .95 }); let y = 0;
  for (const [w, t, d, c, r] of list) { const B = new THREE.Group(), cl = new THREE.MeshStandardMaterial({ color: c, roughness: .72, bumpMap: paperBump(), bumpScale: .5 }), add = (g, m, x, Y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, Y, z); o.castShadow = o.receiveShadow = true; B.add(o); }; add(new THREE.BoxGeometry(w - .3, t - .24, d - .3), page, 0, t / 2, -.05); for (const Y of [.07, t - .07]) add(new THREE.BoxGeometry(w, .14, d), cl, 0, Y, 0); add(new THREE.BoxGeometry(w, t, .14), cl, 0, t / 2, d / 2); B.position.y = y; B.rotation.y = r; G.add(B); y += t; } G.userData.h = y; return G;
}
/** 한 장씩 뜯어낸 일력. 1부터 31까지 숫자가 찍혀 있다 */
export function dayNotes(n, seed) {
  const map = once('days', () => { const [c, g] = mk(1024, 640), S = 128; for (let i = 0; i < 40; i++) { const x = i % 8 * S, y = (i >> 3) * S, d = i % 31 + 1, red = d % 7 === 0; g.fillStyle = '#fbf5e6'; g.fillRect(x, y, S, S); g.fillStyle = red ? '#c0392b' : '#3a5568'; g.fillRect(x, y, S, 20); g.fillStyle = red ? '#c0392b' : '#2c2825'; g.font = F.serif(74); g.textAlign = 'center'; g.fillText(String(d), x + 64, y + 100); } return tex(c); });
  const g = new THREE.PlaneGeometry(1.5, 1.7, 5, 5), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, (P.getY(i) - .85) ** 2 * .07 + P.getX(i) ** 2 * .06); g.computeVertexNormals(); const r = rng(seed), cell = new Float32Array(n * 2); for (let i = 0; i < n; i++) cell.set([r() * 8 | 0, r() * 5 | 0], i * 2); g.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 2));
  const mat = new THREE.MeshStandardMaterial({ map, roughness: .9, side: 2 }); mat.onBeforeCompile = s => { s.vertexShader = 'attribute vec2 cell;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = (uv+cell)/vec2(8.,5.);'); }; const m = new THREE.InstancedMesh(g, mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}
export function filmCan(year) {
  const G = new THREE.Group(), [c, g] = mk(512, 256); g.fillStyle = '#e8a21c'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#1b1712'; g.fillRect(0, 176, 512, 80); g.fillStyle = '#c23a22'; g.fillRect(0, 160, 512, 16); g.fillStyle = '#1b1712'; g.font = F.sans(88); g.fillText('YEAR 365', 24, 118); g.fillStyle = '#fff2d8'; g.font = F.sans(44); g.fillText(`12 MONTHS · ${year}`, 24, 232);
  const add = (ge, m, y) => { const o = new THREE.Mesh(ge, m); o.position.y = y; o.castShadow = o.receiveShadow = true; G.add(o); }, bk = new THREE.MeshStandardMaterial({ color: '#111', roughness: .4, metalness: .5 });
  add(new THREE.CylinderGeometry(1.25, 1.25, 3.9, 48, 1, true), new THREE.MeshPhysicalMaterial({ map: tex(c), roughness: .3, metalness: .35, clearcoat: .6 }), 1.95); for (const y of [0, 3.9]) add(new THREE.CylinderGeometry(1.32, 1.32, .22, 48), bk, y); add(new THREE.CylinderGeometry(.5, .5, .8, 24), bk, 4.25); return G;
}
// 금박 조각: 돌 때마다 번쩍인다
export function foil(n, seed) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.62, .4), new THREE.MeshStandardMaterial({ color: '#ffc65c', metalness: 1, roughness: .24, side: 2 }), n), r = rng(seed), c = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(['#ffffff', '#ffe0b0', '#ffc9a0'][r() * 3 | 0])); m.frustumCulled = false; return m;
}
export function dustPoints(n, box, seed, size = .35, color = '#ffd9a0', k = 2) {
  const r = rng(seed), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) p[i * 3 + j] = (r() - .5) * box[j]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const t = once('dot', () => { const [c, x] = mk(64, 64), l = x.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, '#fff'); l.addColorStop(.4, 'rgba(255,255,255,.6)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(0, 0, 64, 64); return tex(c); });
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size, map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(color).multiplyScalar(k) })); m.frustumCulled = false; return m;
}
// 창에서 비껴 드는 빛기둥. 먼지 낀 공기에 창살 무늬가 떠 보인다
export function shafts(w, h, { color = '#ffc27a', k = .3, slope = .62 } = {}) {
  const U = { time: { value: 0 }, k: { value: k }, c: { value: new THREE.Color(color) } }, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 v; uniform float time, k; uniform vec3 c; ${GLSL_NOISE}
    void main(){ float d = v.x + (v.y-1.)*${slope.toFixed(2)}, l = 1.-v.y, wide = .012+l*.03, s = 0.; for(int i=0;i<4;i++){ float a = .02+float(i)*.135+l*.05*float(i), b = a+.095+l*.03; s += smoothstep(a-wide, a+wide, d)*(1.-smoothstep(b-wide, b+wide, d))*(1.-.14*float(i)); }
      float air = .45+.8*fbm(vec2(d*5.+time*.03, v.y*2.4-time*.05)+3.); vec2 e = smoothstep(vec2(0.), vec2(.12), v)*smoothstep(vec2(0.), vec2(.12), 1.-v); gl_FragColor = vec4(c*s*air*exp(-l*1.5)*k*e.x*(.35+.65*e.y), 1.); }` }));
  m.userData.tick = t => { U.time.value = t; }; return m;
}
