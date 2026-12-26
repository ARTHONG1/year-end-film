// 필름이 아닌 컨셉들이 함께 쓰는 도우미
import * as THREE from 'three';
import { mk, tex, clamp, lerp, sm, coverUV, F, rng } from '../util.js';
export const W = TALL ? 1080 : 1920, H = TALL ? 1920 : 1080;
/** 가로판·세로판에서 값 고르기 */
export const pick2 = (wide, high) => TALL ? high : wide;
/** 사진 비율을 지키면서 칸(mw×mh)에 들어가는 크기. 너무 길쭉한 사진은 조금 잘라 낸다 */
export const fitBox = (p, mw, mh, lo = .66, hi = 1.6) => { const a = clamp(p.aspect, lo, hi); return a > mw / mh ? [mw, mw / a] : [mh * a, mh]; };
/** 테두리 없는 사진 한 장. lit이면 장면의 빛과 그림자를 받는다. seg를 주면 휘거나 접을 수 있게 나눈다. PPT에서는 같은 자리에 바꿀 수 있는 사진으로 놓인다 */
export function pic(p, w, h, { shine = false, k = 1, seg = [1, 1], rough = .8, style = 'bare', caption = '' } = {}) {
  const map = p.tex ??= tex(p.canvas), mat = shine ? new THREE.MeshBasicMaterial({ map, side: 2 }) : new THREE.MeshStandardMaterial({ map, roughness: rough, side: 2 }); mat.color.setScalar(k);
  const m = new THREE.Mesh(coverUV(new THREE.PlaneGeometry(w, h, ...seg), p, w / h), mat); m.castShadow = m.receiveShadow = !shine; m.userData = { w, h, ppt: { p, style, caption } }; return m;
}
/** 화면에서 눌러 바꿀 자리 */
export const spot = (m, slot) => ({ m, slot, w: m.userData.w, h: m.userData.h });
/** 편지처럼 여러 줄인 글을 칸에 맞춘다. 줄바꿈과 단어를 지키고, 넘치면 글자를 줄인다 → { z, lines } */
export function wrap(g, text, font, size, maxW, maxH, lead = 1.5, min = 14, step = .94) {
  const fold = (z, source) => {
    g.font = font(z); const out = [];
    for (const para of source.split('\n')) {
      let line = '';
      for (const word of para.split(/(\s+)/)) {
        if (g.measureText(line + word).width <= maxW) { line += word; continue; }
        if (line.trim()) out.push(line.trim()); line = '';
        for (const ch of word.trim()) {
          if (line && g.measureText(line + ch).width > maxW) { out.push(line); line = ''; }
          line += ch;
        }
      }
      out.push(line.trim());
    }
    return out;
  };
  // 줄바꿈이 너무 많아 서명과 겹칠 때만 화면에서 문단을 이어 쓴다. 원문은 수정하지 않는다.
  for (const source of [text, text.replace(/\s*\n\s*/g, ' ')]) {
    let z = size, lines = fold(z, source);
    while (z > min && lines.length * z * lead > maxH) { z *= step; lines = fold(z, source); }
    if (lines.length * z * lead <= maxH || !source.includes('\n')) return { z: Math.min(z, maxH / (lines.length * lead)), lines };
  }
}
/** 매 프레임 그리지 않도록 그림을 한 번만 그려 둔다. draw(g, w, h) */
export const sheet = (w, h, draw) => { const [c, g] = mk(Math.ceil(w), Math.ceil(h)); draw(g, w, h); return c; };
/** 캔버스를 텍스처로 입힌 판 */
export function board(w, h, canvas, { basic = false, alpha = false, rough = .9, color = '#fff', seg = [1, 1], ...o } = {}) { const map = tex(canvas), M = basic ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, ...seg), new M({ map, color, side: 2, ...(!basic && { roughness: rough }), ...(alpha && (basic ? { transparent: true, depthWrite: false } : { alphaTest: .5 })), ...o })); if (!basic) m.castShadow = m.receiveShadow = true; m.userData = { w, h }; return m; }
/** 여러 개를 한 번에 그린다. f(o, i, color) */
export function many(geo, mat, n, f) { const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(), c = new THREE.Color(); let tint = false; m.userData.set = f => { for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); c.set('#fff'); if (f(o, i, c)) { m.setColorAt(i, c); tint = true; } o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; if (tint) m.instanceColor.needsUpdate = true; }; m.userData.set(f); m.frustumCulled = false; return m; }
export { THREE, clamp, lerp, sm, rng, F, mk, tex };
