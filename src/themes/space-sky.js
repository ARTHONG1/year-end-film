// 우주 컨셉의 하늘: 성운·별·지구·고리 행성·빛줄기. 행성은 면을 나누지 않고 화면의 점마다 식으로 풀어 테두리가 매끈하다
import { THREE, clamp, lerp, rng } from './kit.js';
import { TAU } from '../util.js';
const V = (...a) => new THREE.Vector3(...a), HP = TALL ? 1920 : 1080;
let store = {}; const once = (k, f) => store[k] ??= f(); export const forgetSky = () => { store = {}; };
const data = (d, w, h) => { const t = new THREE.DataTexture(d, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };

// 이어 붙여도 티가 나지 않는 여섯 겹 구름 무늬. 셰이더는 이것을 몇 번 읽는 것만으로 성운과 구름을 만든다
export const noiseTex = () => once('noise', () => {
  const S = 512, d = new Uint8Array(S * S * 4), sum = new Float32Array(S * S);
  for (let c = 0; c < 4; c++) {
    sum.fill(0); const r = rng(31 + c * 7);
    for (let o = 0, P = 4, a = .5; o < 6; o++, P *= 2, a *= .54) {
      const L = Float32Array.from({ length: P * P }, r), n = S / P; for (let y = 0; y < S; y++) { const v = y / n, j = v | 0, f = v - j, fy = f * f * (3 - 2 * f), A = j * P, B = (j + 1) % P * P; for (let x = 0; x < S; x++) { const u = x / n, i = u | 0, g = u - i, fx = g * g * (3 - 2 * g), i2 = (i + 1) % P, p = L[A + i], q = L[B + i], t = p + (L[A + i2] - p) * fx; sum[y * S + x] += a * (t + (q + (L[B + i2] - q) * fx - t) * fy - .5); } }
    }
    for (let i = 0; i < S * S; i++) d[i * 4 + c] = clamp(.5 + sum[i] * 1.25) * 255;
  } return data(d, S, S);
});

// ---------- 지구 ----------
// 손으로 옮긴 해안선(경도, 위도). 거친 윤곽에 무늬를 더해 가까이서도 또렷한 해안이 된다
const LAND = `-6,36 10,37 11,33 20,32 25,32 32,31 34,28 37,21 43,12 51,12 48,5 41,-2 39,-8 40,-15 35,-20 35,-25 31,-30 26,-34 19,-35 17,-29 14,-22 12,-16 13,-8 9,-1 9,4 4,6 -4,5 -8,4 -13,9 -17,14 -16,20 -13,27 -9,32
-9,37 -9,43 -2,43 -1,46 -4,48 2,51 5,53 8,54 8,57 11,56 11,54 20,54 22,57 24,59 30,60 23,60 21,62 25,65 22,66 17,61 18,59 14,55 11,59 6,58 5,62 12,67 20,70 28,71 41,67 40,64 44,66 46,68 54,68 60,69 68,68 68,72 73,72 80,73 90,75 104,77 113,73 125,73 140,72 160,70 170,69 180,68 180,65 178,62 170,60 163,58 162,55 157,51 156,57 163,61 155,59 143,59 136,54 141,53 140,48 135,43.5 131,42.7 129.7,41.2 127.5,39.6 129.4,37 129.3,35.2 126.5,34.3 126.3,37 125,38 125,39.6 121.5,39 122,40.7 118,39 119,37.4 122.5,37 119.3,35 121.8,31.5 121.5,28 118,24.3 113.5,22.2 110,21 108,21.5 106,18.5 109,13 106.5,10 105,9 102,12.5 100.5,13.4 99.5,10 103.5,2 103.4,1.4 100.5,4 98.5,8 97.5,16 94.5,16 92,21.5 89,22 86,20.5 80,15 80,11.5 77.5,8 73,16.5 72.5,21 69,22 67,25 61,25 57,26.5 52,28 48.5,30 50,27 51.5,25 56,26 59.5,22.5 55,17.5 45,13 43,14 39,21 35,28 34.5,31.5 36,36.5 31,36.5 27,37 26.5,40 23.5,40.5 23.5,37 21.5,37 19.5,41.5 13.5,45.5 12.5,44 18.3,40 16,38 10.5,43 8.5,44.3 3.5,43.3 0,39.5 -2,36.8 -5.5,36
-5,50 1,51 0,53 -2,56 -3,58.5 -6,57.5 -3,54.5 -5,52|-10,52 -6,52.3 -6,55 -9.5,54.2|-24,65.5 -18,66.3 -14,65 -19,63.4 -23,64
130,33.8 132,33.5 131.3,31.3 130.2,31.3|131,34.3 133,35.5 136,36 137,37.3 139,38.5 140,41 141.5,41.3 142,39.5 141,38 140.8,35.7 139,34.8 136.5,34 135.5,33.5 135,34.6|132.5,33.8 134.5,34.3 134,33.3 133,32.8|140,42 141.7,45.4 145.3,43.3 143.3,42 141,42.6|142,54 143.5,50 143,46.5 142,46.5|126.1,33.6 127,33.6 127,33.1 126.1,33.1
121.5,25.2 121,22 120.1,23|108.7,19.2 110.5,20 110.5,18.5 109,18.3|120.5,18.5 122.2,18.4 121.6,15 124,13 120.7,13.8|122,7 125.5,9.6 126.4,7 125.4,5.7|109,1.5 113,3.5 117,7 119,5 117.5,1 116,-4 111,-3.3|95.5,5.6 99,3.3 104,-2 105.8,-5.8 102,-4 98.5,1.5|105.3,-6.3 110.5,-6.5 114.4,-7.8 114,-8.6 107,-7.6|119.5,-5 120,.5 125,1.5 121,-1 123,-5|131,-1 135,-1.5 141,-2.6 147,-6 150.5,-10.5 145,-8 141,-9 138,-8 133,-4
114,-22 114,-34.5 118,-35 124,-33 131,-31.5 136,-35 140,-38 146,-39 150,-37.5 153,-31 153,-25 146,-19 142.5,-10.8 141,-16.5 139,-17.5 136,-12 131,-11.5 129,-15 124,-16.5 121,-19.5|145,-41 148,-41 147,-43.5|173,-35 178,-38 175,-41.5 173,-39.5|173,-41 174,-42 170.5,-46 167,-46|49.5,-12.5 50,-16 47,-25 44,-24 44.5,-16.5|80,9.5 81.8,7 80.3,6
-168,65.8 -162,70 -156,71.3 -140,69.6 -128,70 -115,68 -108,68 -95,69 -94,72 -86,70 -82,68 -87,64.5 -94,60 -92,57 -82,55 -80,51.3 -79,54.5 -77,57 -78,62.3 -70,61 -65,58.7 -61,56 -56,52 -60,50 -66,50 -64,48.5 -61,45.5 -66,44 -70,43.5 -70,41.5 -74,40.5 -76,35.2 -81,31.5 -80,26 -82,27.5 -84,30 -90,29.3 -97,27.5 -97.5,22 -94.5,18.2 -91,19 -90,21.3 -87,21.3 -88.5,16 -83.5,15 -83.5,10.5 -79.5,9.4 -77.5,8.5 -80,7.5 -85,10 -87.5,13 -94,16.2 -99,16.7 -105.5,20.3 -109,26 -114.5,31 -110,23.5 -112,26.5 -117,32.5 -121,35 -124,40 -124,48 -130,54.5 -138,59.3 -148,60.5 -152,59.5 -158,56.5 -164,54.7 -158,58.6 -162,59.5 -165,62
-80,73.5 -70,71 -62,66.5 -66,62.5 -73,64.5 -78,70|-117,73 -105,73 -102,69 -115,69.3|-90,77 -78,76.5 -62,82.5 -85,82.5|-73,78.5 -60,82 -32,83.5 -18,79 -22,70.5 -40,65 -43.5,60 -51,63 -54,69 -58,75.5|-84.5,22 -80,23 -74.5,20.2 -77.5,20|-74,19.8 -69,18.8 -73,18.2
-77.5,8.5 -72,12 -62,10.5 -52,5 -50,0 -44,-2.5 -35,-6 -35,-9 -39,-14 -41,-22 -48,-26 -53.5,-33.5 -57,-36 -62,-39 -65,-42 -66,-47 -69,-51 -68,-55 -74,-51 -74,-43 -73,-37 -71,-30 -70,-18.5 -76,-14 -81,-5.5 -80,-1 -77.5,4
-180,-78 -150,-77 -100,-73 -75,-72 -60,-64 -60,-75 -30,-77 0,-70 50,-67 100,-66 140,-67 170,-72 180,-78 180,-90 -180,-90`;
const SEA = '28,42 31,46.5 38,47 41.5,41.7 35,42 31,41.2|47,45 53,46.5 53,40 54,37 49.5,37.5 49.5,41';
const DRY = '10,23,30,9 47,22,13,9 60,33,14,6 75,40,15,6 103,42,14,5 132,-25,15,8 -112,33,9,7 20,-24,8,6 -69,-24,4,9'; // 사막: 경도, 위도, 반지름 둘
const CITY = '127.1,37.5,1.5,1 129,35.4,1.1,.9 127.2,36.2,1.3,.5 126.9,35.1,.8,.7 128.6,35.9,.8,.8 139.6,35.7,1.7,1 137,35.1,1.2,.8 135.4,34.6,1.2,1 130.6,33.5,1,.7 141.3,43,.7,.6 140.8,38.2,.7,.5 116.4,39.8,2,.9 117.4,39,1.2,.7 121.2,31.3,2.4,1 119,32.2,2,.6 120.3,36.2,1,.6 117,36.6,2.5,.5 114,34.7,2.6,.45 113.4,22.9,1.7,1 104.2,30.6,1.7,.6 123.4,41.8,1.2,.55 126.6,45.7,1,.5 121.3,24.6,1,.9 121,14.6,1,.8 106.7,10.8,.9,.7 105.8,21,.9,.6 100.6,13.8,1.2,.9 103.8,1.4,.9,1 107,-6.4,1.4,.8 77.2,28.6,1.8,.9 73,19.1,1.3,.8 88.4,22.7,1.3,.7 77.6,13,1.1,.7 80.2,13,.8,.6 78,24,8,.2 67,24.9,.9,.7 74.3,31.5,1.3,.7 51.4,35.7,1,.8 55.2,25.1,1.2,1 46.7,24.7,1,.8 31.2,30.2,1.2,1 31.6,27,.8,.5 35,32,.9,.9 29,41,1,.9 37.6,55.8,1.4,1 30.4,59.9,1,.8 2.4,48.9,1.2,1 -.1,51.5,1.3,1 -1.8,53,1.4,.7 5.5,51.6,2.2,.9 9.3,45.3,1.7,.8 13.4,52.5,1,.7 10,50,6,.24 -3.7,40.4,1,.9 2.1,41.4,.8,.8 -9,38.8,.8,.7 12.5,41.9,.9,.8 21,52.2,1,.6 3.4,6.6,1,.7 28,-26.1,1.2,.8 -74,40.8,1.7,1 -77,39,1.5,.9 -71.1,42.4,1,.8 -87.8,41.8,1.5,1 -83,42.4,1.2,.8 -84.4,33.8,1.4,.8 -80.3,26.2,.9,.9 -82,35,8,.22 -95.4,29.8,1.2,.9 -97,32.8,1.4,.9 -118,34,1.5,1 -122.2,37.7,1.1,.9 -122.3,47.5,.9,.7 -112,33.5,1,.8 -99.1,19.4,1.3,1 -46.6,-23.5,1.6,1 -43.3,-22.8,1,.9 -58.5,-34.6,1.3,1 -70.7,-33.4,.9,.8 -74.1,4.6,.9,.8 151,-33.8,1,.9 145,-37.8,1,.9 153,-27.5,.8,.7'; // 도시: 경도, 위도, 크기, 밝기
const earthTex = () => once('earth', () => {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), X = l => (+l + 180) / 360 * W, Y = l => (90 - l) / 180 * H; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
  const poly = (s, col) => { g.fillStyle = col; for (const one of s.split(/[|\n]/)) { g.beginPath(); for (const p of one.trim().split(' ')) { const [a, b] = p.split(','); g.lineTo(X(a), Y(+b)); } g.fill(); } }; poly(LAND, '#f00'); g.globalCompositeOperation = 'source-over'; poly(SEA, '#000'); g.globalCompositeOperation = 'lighter';
  const blob = (lon, lat, rx, ry, ch, k) => { g.save(); g.translate(X(lon), Y(lat)); g.scale(rx * W / 360, ry * H / 180); const s = g.createRadialGradient(0, 0, 0, 0, 0, 1), v = Math.round(k * 255), col = a => ch ? `rgba(0,0,${v},${a})` : `rgba(0,${v},0,${a})`; s.addColorStop(0, col(1)); s.addColorStop(.45, col(.45)); s.addColorStop(1, col(0)); g.fillStyle = s; g.fillRect(-1, -1, 2, 2); g.restore(); };
  for (const s of DRY.split(' ')) { const [a, b, x, y] = s.split(',').map(Number); blob(a, b, x, y, 0, .9); } for (const s of CITY.split(' ')) { const [a, b, z, k] = s.split(',').map(Number); blob(a, b, z * 1.6, z * 1.35, 1, k); }
  const px = g.getImageData(0, 0, W, H).data, d = new Uint8Array(W * H * 4), a = new Float32Array(W * H), b = new Float32Array(W * H); for (let i = 0; i < W * H; i++) a[i] = px[i * 4];
  for (let n = 0; n < 2; n++) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W; b[o + x] = (a[o + (x + W - 1) % W] + a[o + x] + a[o + (x + 1) % W]) / 3; } for (let y = 0; y < H; y++) { const u = Math.max(0, y - 1) * W, m = y * W, l = Math.min(H - 1, y + 1) * W; for (let x = 0; x < W; x++) a[m + x] = (b[u + x] + b[m + x] + b[l + x]) / 3; } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, o = (H - 1 - y) * W + x; d[o * 4] = a[i]; d[o * 4 + 1] = px[i * 4 + 1]; d[o * 4 + 2] = px[i * 4 + 2]; d[o * 4 + 3] = 255; } return data(d, W, H);
});
/** 세계 좌표의 to 방향에 경도·위도 지점이 오고, north 쪽이 북쪽이 되게 돌리는 행렬 */
export function facing(lon, lat, to, north) {
  const a = lon / 360 * TAU, b = lat / 360 * TAU, l0 = V(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)), l1 = V(0, 1, 0).addScaledVector(l0, -l0.y).normalize(), l2 = V().crossVectors(l1, l0).negate(), w0 = V(...to).normalize(), n = V(...north), w1 = n.addScaledVector(w0, -n.dot(w0)).normalize(), w2 = V().crossVectors(w1, w0);
  const L = new THREE.Matrix4().makeBasis(l0, l1, l2), W = new THREE.Matrix4().makeBasis(w0, w1, w2).transpose(); return new THREE.Matrix3().setFromMatrix4(L.multiply(W));
}

const SKY = `varying vec3 vD; uniform sampler2D noise, map; uniform vec3 sun, pc, c1, c2, c3, ax; uniform mat3 rot; uniform float R, time, neb, sunK, amb, city, cloud, air, aur; uniform vec2 off, ring;
vec4 N(vec2 u){ return texture2D(noise, u); }
// 성운: 결을 비틀어 겹친 구름과 그 사이의 어두운 먼지 띠
vec3 sky(vec3 d){
  vec2 u = d.xy/(1.3-d.z)*1.25+off, w = N(u*.31+.1).xy-.5; float a = N(u*.46+w*.34+time*.0006).x, b = N(u*1.05-w*.42+.37).y, f = N(u*2.6+w*.7).z, g = N(u*7.1+w).w;
  float m = smoothstep(.42,.92,a*.72+b*.36), lane = smoothstep(.50,.74,b*.72+f*.32), fil = pow(clamp(1.-abs(b-.52)*5.,0.,1.),3.)*(.35+f);
  vec3 c = mix(c1, c2, smoothstep(.35,.75,b))*m*(.42+.9*f*f) + c3*(m*m*fil*1.25 + pow(m*f,3.)*1.2); c *= (1.-.72*lane*m)*(.82+.36*g);
  c = c*neb*.8 + c1*.012*neb; float s = max(dot(d, sun), 0.);
  return c + sunK*(vec3(1.,.93,.82)*(smoothstep(.99972,.99984,s)*26. + pow(s,5200.)*7.) + vec3(1.,.74,.44)*pow(s,420.)*.6 + vec3(.75,.5,.38)*pow(s,60.)*.035); }
#ifdef GIANT
float dens(float r){ float k = (r-ring.x)/(ring.y-ring.x), e = smoothstep(0.,.03,k)*(1.-smoothstep(.965,1.,k)); return e*(.18+1.1*smoothstep(.25,.75,N(vec2(k*.9,.31)).x)*(.45+.8*N(vec2(k*5.3,.77)).y))*(1.-.93*smoothstep(.0,.012,k-.615)*(1.-smoothstep(.055,.067,k-.615))); }
#endif
void main(){
  vec3 rd = normalize(vD), oc = cameraPosition-pc, col = sky(rd); float b = dot(oc, rd), q = dot(oc, oc), near = sqrt(max(0., q-b*b)), px = max(fwidth(near), R*1e-5), hit = b < 0. ? 1.-smoothstep(R-px, R, near) : 0.;
#ifdef EARTH
  if(b < 0.){ // 대기: 시선이 지표를 스치는 높이로 푼다
    vec3 T = normalize(oc-rd*b); float h = max(0., near-R)/R, l = dot(T, sun), day = smoothstep(-.24,.34,l), low = smoothstep(-.32,.02,l)*(1.-smoothstep(.05,.42,l)), fw = max(dot(rd, sun), 0.);
    vec3 blue = mix(vec3(.10,.30,1.), vec3(.36,.68,1.), exp(-h*110.)), dawn = mix(vec3(1.,.30,.10), vec3(1.,.70,.34), exp(-h*150.));
    vec3 A = blue*day*(.70*exp(-h*170.)+.022*exp(-h*38.)) + dawn*low*(.8*exp(-h*200.)) + blue*low*.3*exp(-h*95.); A *= 1. + 1.4*pow(fw,60.) + 6.*pow(fw,500.);
    A += vec3(.10,.42,.22)*(.05*exp(-pow((h-.021)*190.,2.))+.010*exp(-h*70.))*(1.-day)*city; // 밤 쪽을 두르는 얇은 대기광
    if(aur > 0.){ vec3 e = rot*T; float an = atan(e.z, e.x), cur = pow(N(vec2(an*2.1+time*.004, .2+time*.003)).x, 3.)*3.2, fine = .45+N(vec2(an*31.+time*.01, .6)).y; A += aur*(1.-day)*cur*fine*(vec3(.10,1.,.48)*exp(-pow((h-.028)*70.,2.)) + vec3(.55,.16,.85)*exp(-pow((h-.056)*46.,2.))*.6); }
    col = col*(1.-.75*exp(-h*150.)*day) + A*air; }
  if(hit > 0.){
    float t = -b-sqrt(max(0., R*R-near*near)); vec3 n = normalize(oc+rd*t), e = rot*n; float lat = asin(clamp(e.y,-1.,1.))/3.14159, lon = atan(e.z, e.x)/6.28318; vec2 uv = vec2(lon+.5, lat+.5), u2 = vec2(fract(uv.x+.5)-.5, uv.y), dx = dFdx(uv), dy = dFdy(uv), ex = dFdx(u2), ey = dFdy(u2); if(abs(dx.x) > abs(ex.x)) dx = ex; if(abs(dy.x) > abs(ey.x)) dy = ey;
    vec2 g = vec2(uv.x*2., uv.y); vec4 n1 = textureGrad(noise, g*6., dx*12., dy*12.), n2 = textureGrad(noise, g*31., dx*62., dy*62.), n3 = textureGrad(noise, g*127., dx*254., dy*254.);
    vec4 m = textureGrad(map, uv+(n2.xy-.5)*.0021, dx, dy); float field = m.r+(n2.x-.5)*.34+(n3.y-.5)*.16, land = smoothstep(.46,.54,field), ice = smoothstep(.345,.40,abs(lat)+(n1.y-.5)*.09), shelf = smoothstep(.08,.46,field);
    vec3 green = mix(vec3(.030,.066,.022), vec3(.082,.094,.036), n2.z), sand = mix(vec3(.30,.20,.105), vec3(.40,.30,.18), n2.y), ground = mix(green, sand, clamp(m.g*1.5+(n1.z-.5)*.9,0.,1.)); ground = mix(ground, vec3(.62,.66,.70), ice)*(.72+.6*n3.x);
    vec3 sea = mix(vec3(.006,.022,.068), vec3(.012,.085,.12), shelf*shelf); sea = mix(sea, vec3(.55,.62,.68), ice*smoothstep(.40,.44,abs(lat)));
    // 구름: 소용돌이 결을 두 번 비틀어 만든다
    vec2 cg = g*vec2(3.,4.)+vec2(time*.0016,0.); vec2 cw = textureGrad(noise, cg*.5, dx*3., dy*2.).zw-.5; vec2 cu = cg+cw*vec2(.46,.34); float c1n = textureGrad(noise, cu, dx*6., dy*4.).x, c2n = textureGrad(noise, cu*vec2(5.,4.)+cw, dx*30., dy*16.).y, c3n = textureGrad(noise, cu*vec2(19.,16.), dx*114., dy*64.).z;
    float cl = smoothstep(.50,.80,c1n*.78+c2n*.30+(c3n-.5)*.16+.03*cloud)*cloud, sh = smoothstep(.50,.80,textureGrad(noise, cu+.012*(rot*sun).xz, dx*6., dy*4.).x*.78+c2n*.30)*cloud;
    float l = dot(n, sun), day = smoothstep(-.10,.24,l), lit = max(0., l)*.42, vz = max(0., dot(n, -rd));
    vec3 sunC = mix(vec3(1.5,.62,.24), vec3(1.72,1.62,1.48), smoothstep(.02,.34,l)), s = mix(sea, ground, land)*(1.-.45*sh); s = mix(s, vec3(.80,.83,.87)*(.62+.5*c2n), cl); vec3 c = s*sunC*(lit*1.25+.05*day);
    // 햇빛 방향의 구름 높이차와 높은 권운. 지평선에서는 시선이 긴 대기층을 통과한다.
    vec2 drift = (rot*sun).xz;
    float neighbor = textureGrad(noise,cu*vec2(5.,4.)+cw+.041*drift,dx*30.,dy*16.).y;
    float high = textureGrad(noise,cu*vec2(8.,24.)+cw+.025*time,dx*48.,dy*96.).w;
    float veil = smoothstep(.58,.85,high*.48+c1n*.52)*cloud;
    c *= 1.+cl*clamp(1.2*(c2n-neighbor),-.32,.32);
    c += sunC*(veil*.14+cl*(1.-cl)*.17)*day*(.15+lit);
    float sparkle = max(0.,dot(reflect(rd,n),sun)), water = (1.-land)*(1.-cl)*(1.-ice)*day;
    c += sunC*water*(.24*pow(sparkle,24.)+.8*pow(sparkle,186.)*(.46+n3.w));
    vec3 depth = vec3(.013,.036,.085)*air/max(.065,vz+.025);
    vec3 transmission = exp(-depth);
    c = c*transmission + (1.-transmission)*vec3(.13,.28,.57)*day*(.42+lit);
    c += vec3(1.,.35,.085)*cloud*cl*exp(-abs(l)*22.)*.085*sunK;
    // 밤의 도시: 밀도 지도에 고운 알갱이를 뿌려 길과 마을처럼 보이게 한다
    float ngt = 1.-smoothstep(-.16,.08,l); vec2 L = uv*vec2(2048.,1024.), li = floor(L), lf = fract(L)-.5; vec4 lh = texture2D(noise, (li+.5)/512.*vec2(7.,5.)); float fw = clamp(length(dx)*2048.*.5,0.,1.); float grain = mix(smoothstep(.62,.16,length(lf+(lh.xy-.5)*.7))*smoothstep(.36,.8,lh.z)*2.3, .55, fw);
    float dn = m.b*(.35+1.4*n3.z)*smoothstep(.3,.62,field+.12), few = smoothstep(.60,.80,n2.w)*smoothstep(.55,.85,n1.w)*.12*land*(1.-ice)*(1.-m.g);
    c += city*ngt*(1.-.8*cl)*(vec3(1.,.66,.30)*(dn*(grain*1.7+dn*.45)+few*grain*1.2) + vec3(1.,.9,.72)*dn*dn*dn*1.6);
    c += vec3(.0030,.0055,.0130)*(1.-day)*(.6+cl*1.8)*city; // 달빛을 받은 구름
    float rim = pow(1.-vz, 5.), dl = smoothstep(-.2,.3,l); c = mix(c, vec3(.045,.135,.40)*(.25+.95*dl)*dl, clamp(rim*.8+.03,0.,1.)*dl*air) + vec3(1.,.42,.14)*rim*smoothstep(-.3,-.02,l)*(1.-smoothstep(.0,.3,l))*.40*(1.+2.*pow(max(dot(rd,sun),0.),60.))*air; c += vec3(.05,.20,.12)*pow(1.-vz,6.)*(1.-day)*.14*city;
    col = mix(col, c, hit); }
#endif
#ifdef GIANT
  float tp = -b-sqrt(max(0., R*R-near*near)); vec3 e2 = normalize(cross(ax, vec3(.31,.2,.93))), e3 = cross(ax, e2);
  if(hit > 0.){ vec3 P = oc+rd*tp, n = P/R; float y = dot(n, ax), an = atan(dot(n,e2), dot(n,e3))/6.28318, w = N(vec2(an*3.+time*.004, y*1.1)).x-.5, w2 = N(vec2(an*9.-time*.006, y*4.)).y-.5, v = y+w*.050+w2*.030; float b1 = N(vec2(.13+w2*.02, v*.62)).x, b2 = N(vec2(.61, v*2.1+w2*.02)).y;
    vec3 c = mix(c2, c3, smoothstep(.28,.72,b1))*(.60+.75*b2); c = mix(c, vec3(1.,.93,.82)*.85, smoothstep(.60,.86,b1*.7+b2*.35)*.62); c *= 1.-.45*smoothstep(.7,1.,abs(y)); float l = dot(n, sun), sh = 1.; float ts = -dot(P, ax)/dot(sun, ax); if(ts > 0.) sh = 1.-.82*min(1., dens(length(P+sun*ts)));
    c *= vec3(.50,.46,.41)*smoothstep(-.06,.75,l)*sh + amb; c += c2*pow(1.-max(0., dot(n,-rd)),3.)*smoothstep(-.35,.4,l)*.4; col = mix(col, c, hit); }
  else if(b < 0.) col += c2*exp(-(near-R)/R*46.)*smoothstep(-.3,.5,dot(normalize(oc-rd*b), sun))*.2;
  float dn = dot(rd, ax), tr = -dot(oc, ax)/dn; if(tr > 0. && (hit < .5 || tr < tp)){ vec3 P = oc+rd*tr; float r = length(P), k = dens(r), bs = dot(P, sun), sd = bs < 0. ? smoothstep(R*.985, R*1.02, length(P-sun*bs)) : 1.; float gr = .72+.6*N(vec2(dot(P,e2),dot(P,e3))*.045).z; vec3 c = mix(c3, vec3(1.,.94,.84), .45+.4*N(vec2((r-ring.x)*.05,.5)).z)*(.012+.17*sd)*gr*(.55+1.5*pow(max(dot(rd,sun),0.),5.)); col = mix(col, c, min(.96, k)*smoothstep(ring.x*.98,ring.x,r)); }
#endif
  gl_FragColor = vec4(col, 1.); }`;
/** 하늘 전체. kind: earth(지구) giant(고리 행성) none(성운만). 값은 userData.U로 바꾼다 */
export function cosmos({ kind = 'none', c1 = '#1b3a8c', c2 = '#7a3a9a', c3 = '#ffb487', neb = 1, off = [0, 0], sun = [0, 0, -1], sunK = 0, pc = [0, 0, 900], R = 1, rot, city = 1, cloud = 1, air = 1, amb = .02, aur = 0, ring = [1, 2], ax = [0, 1, 0] } = {}) {
  const u = value => ({ value }), U = { noise: u(noiseTex()), map: u(kind === 'earth' ? earthTex() : null), c1: u(new THREE.Color(c1)), c2: u(new THREE.Color(c2)), c3: u(new THREE.Color(c3)), neb: u(neb), off: u(new THREE.Vector2(...off)), sun: u(V(...sun).normalize()), sunK: u(sunK), pc: u(V(...pc)), R: u(R), rot: u(rot ?? new THREE.Matrix3()), city: u(city), cloud: u(cloud), air: u(air), amb: u(amb), aur: u(aur), ring: u(new THREE.Vector2(...ring)), ax: u(V(...ax).normalize()), time: u(0) };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, defines: kind === 'none' ? {} : { [kind.toUpperCase()]: 1 }, depthTest: false, depthWrite: false, fragmentShader: SKY, vertexShader: `varying vec3 vD; void main(){ vec3 d = vec3((position.x+projectionMatrix[2][0])/projectionMatrix[0][0], (position.y+projectionMatrix[2][1])/projectionMatrix[1][1], -1.); vD = transpose(mat3(viewMatrix))*d; gl_Position = vec4(position.xy, .99999, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = -10; m.userData.U = U; return m;
}

// ---------- 점과 선 ----------
const sized = (m, U) => { m.frustumCulled = false; m.onBeforeRender = r => { U.px.value = (r.getRenderTarget()?.height ?? r.domElement.height) / HP; m.material.uniformsNeedUpdate = true; }; return m; };
export const geo = (n, o) => { const g = new THREE.BufferGeometry(); for (const [k, [a, s]] of Object.entries(o)) g.setAttribute(k, new THREE.BufferAttribute(a, s)); g.setDrawRange(0, n); return g; };
export const points = (g, vs, fs, U, opt = {}) => { U.px = { value: 1 }; return sized(new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...opt })), U); };
export const DOT = `varying vec4 vC; void main(){ float d = length(gl_PointCoord-.5)*2.; if(d > 1.) discard; gl_FragColor = vec4(vC.rgb*(exp(-d*d*4.5)*(1.-d*d)), 1.); }`;
/** 멀고 가까운 별. 앞의 별이 더 빨리 흘러 깊이가 느껴진다. sky를 주면 그 행성 뒤의 별은 가린다 */
export function stars(n, seed, { near = 70, far = 390, k = 1, sky, band = .45 } = {}) {
  const r = rng(seed), P = new Float32Array(n * 3), Q = new Float32Array(n * 4), T = [[1, .78, .56], [1, .93, .84], [.95, .97, 1], [.70, .82, 1]], bx = V(.35, .9, .2).normalize();
  for (let i = 0; i < n; i++) { const v = V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(); if (r() < band) v.addScaledVector(bx, -v.dot(bx) * .86).normalize(); v.multiplyScalar(lerp(near, far, Math.cbrt(r()))); P.set([v.x, v.y, v.z], i * 3); const b = r() ** 7, c = T[r() * 4 | 0]; Q.set([...c.map(x => x * (.32 + b * 5.5) * k), 2.1 + b * 5.2 + r() * .7], i * 4); }
  const U = { t: { value: 0 }, dim: { value: 1 }, pc: sky?.userData.U.pc ?? { value: V(0, 0, 9e3) }, R: sky?.userData.U.R ?? { value: 1 } };
  const m = points(geo(n, { position: [P, 3], q: [Q, 4] }), `attribute vec4 q; varying vec4 vC; uniform float px, t, R, dim; uniform vec3 pc; void main(){ vec3 d = normalize(position-cameraPosition), o = cameraPosition-pc; float b = dot(o,d), far = sqrt(max(0.,dot(o,o)-b*b)), hide = b < 0. ? smoothstep(R*1.004, R*1.03, far) : 1.; float s = q.w*px, z = max(s, 1.7); gl_PointSize = z; vC = vec4(q.rgb*hide*dim*(s*s)/(z*z)*(.82+.18*sin(t*2.3+q.w*80.)), 1.); gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); if(hide*dim < .01) gl_Position = vec4(2.,2.,2.,1.); }`, DOT, U); m.renderOrder = -8; m.userData.U = U; return m;
}
/** 굵기가 화면에서 일정한 빛의 선. set(어디까지, 밝기)로 그어진다. w는 1080 높이 기준 픽셀 */
export function wire(pts, { w = 2, color = '#bfe0ff', k = 1.4, head = 2, order = 2, test = true } = {}) {
  const n = pts.length, P = new Float32Array(n * 6), T = new Float32Array(n * 6), S = new Float32Array(n * 4), I = []; let L = 0; const at = pts.map((p, i) => L += i ? p.distanceTo(pts[i - 1]) : 0);
  for (let i = 0; i < n; i++) { const d = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); for (const j of [0, 1]) { P.set(pts[i].toArray(), (i * 2 + j) * 3); T.set(d.toArray(), (i * 2 + j) * 3); S.set([j * 2 - 1, at[i] / L], (i * 2 + j) * 2); } if (i) { const a = i * 2 - 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const U = { u: { value: 1 }, a: { value: k }, c: { value: new THREE.Color(color) }, from: { value: 0 } }, g = geo(I.length, { position: [P, 3], tn: [T, 3], su: [S, 2] }); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, depthTest: test, side: 2, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 tn; attribute vec2 su; varying vec2 v; void main(){ v = su; mat4 M = projectionMatrix*modelViewMatrix; vec4 a = M*vec4(position,1.), b = M*vec4(position+tn*.4,1.); vec2 s = vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.), d = normalize((b.xy/b.w-a.xy/a.w)*s+1e-6); a.xy += vec2(-d.y,d.x)/s*su.x*${(w * 4 * 2 / HP).toFixed(5)}*a.w; gl_Position = a; }`,
    fragmentShader: `varying vec2 v; uniform float u, a, from; uniform vec3 c; void main(){ if(v.y > u || v.y < from) discard; float d = v.x*v.x; gl_FragColor = vec4(c*a*(exp(-d*22.)+.20*exp(-d*4.)*(1.-d))*(1.+${head.toFixed(1)}*exp(-(u-v.y)*60.)*step(u,.9999)), 1.); }` })); m.frustumCulled = false; m.renderOrder = order; m.userData = { set(u, a = k) { U.u.value = u; U.a.value = a; m.visible = u > 0 && a > 0; }, from(x) { U.from.value = x; } }; return m;
}
/** 언제나 카메라를 보는 빛무리. spike를 주면 망원경 사진처럼 네 갈래로 뻗는다 */
export function glow(size, color, { k = 1, spike = 0, order = 4, test = true } = {}) {
  const U = { c: { value: new THREE.Color(color) }, k: { value: k }, z: { value: size } }, m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, depthTest: test, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 v; uniform float z; void main(){ v = position.xy; vec4 p = modelViewMatrix*vec4(0.,0.,0.,1.); p.xy += position.xy*z; gl_Position = projectionMatrix*p; }`,
    fragmentShader: `varying vec2 v; uniform vec3 c; uniform float k; void main(){ float r = length(v), e = 1.-smoothstep(.6,1.,r); vec2 a = abs(v); float s = ${spike ? `(exp(-a.y*70.)*exp(-a.x*5.)+exp(-a.x*70.)*exp(-a.y*5.))*${spike.toFixed(2)}` : '0.'}; gl_FragColor = vec4((c*(exp(-r*r*18.)*.55+exp(-r*4.6)*.30+s) + vec3(1.)*exp(-r*r*420.)*2.6)*k*e, 1.); }` })); m.frustumCulled = false; m.renderOrder = order; m.userData = { U, set(k, z = size) { U.k.value = k; U.z.value = z; m.visible = k > .002; } }; return m;
}
/** 앞으로 달릴 때 옆으로 늘어나는 별빛. set(지나온 거리, 길이, 밝기) */
export function streaks(n, seed, { r0 = 9, r1 = 70, depth = 260, w = .07, k = 1 } = {}) {
  const r = rng(seed), P = new Float32Array(n * 12), Q = new Float32Array(n * 12), C = new Float32Array(n * 12), I = []; for (let i = 0; i < n; i++) { const a = r() * TAU, R = lerp(r0, r1, Math.sqrt(r())), z = r() * depth, h = r(), b = lerp(.25, 1.6, r() ** 3) * k, c = h < .55 ? [.62, .80, 1] : h < .85 ? [1, .97, .92] : [1, .74, .50]; for (let j = 0; j < 4; j++) { P.set([Math.cos(a) * R, Math.sin(a) * R, z], (i * 4 + j) * 3); Q.set([j & 1 ? 1 : -1, j >> 1, lerp(.6, 1.5, r())], (i * 4 + j) * 3); C.set(c.map(x => x * b), (i * 4 + j) * 3); } const o = i * 4; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const U = { d: { value: 0 }, len: { value: 1 }, a: { value: 1 } }, g = geo(I.length, { position: [P, 3], q: [Q, 3], col: [C, 3] }); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 q, col; varying vec3 vC; varying vec2 v; uniform float d, len; void main(){ float z = mod(position.z+d, ${depth.toFixed(1)}); vec3 p = vec3(position.xy, z-${(depth - 50).toFixed(1)}-q.y*len); vec2 t = normalize(vec2(-position.y, position.x)); p.xy += t*q.x*${w.toFixed(3)}*(1.+max(0.,40.-p.z)*.012); v = vec2(q.x, q.y); vC = col*smoothstep(0.,40.,z)*smoothstep(48.,26.,p.z); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `varying vec3 vC; varying vec2 v; uniform float a; void main(){ gl_FragColor = vec4(vC*a*(1.-v.x*v.x)*pow(1.-v.y,1.6), 1.); }` })); m.frustumCulled = false; m.renderOrder = -6; m.userData.set = (d, len, a = 1) => { U.d.value = d; U.len.value = len; U.a.value = a; m.visible = a > .003; }; return m;
}
