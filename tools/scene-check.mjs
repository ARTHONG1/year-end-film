// npm run dev 실행 후 node tools/scene-check.mjs [컨셉…] — 가로·세로 장면과 화면 편집 위치 회귀 검사
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, URL0 } from './pw.mjs';
import { bundle } from './bundle.mjs';

const themes = process.argv.length > 2 ? process.argv.slice(2) : ['film', 'chalk', 'popup', 'train', 'space'];
const out = '.shots/scenes'; mkdirSync(out, { recursive: true });
const browser = await launch();
const issues = [];
async function inspect(tall) {
  await boot();
  const opt = { w: tall ? 270 : 480, h: tall ? 480 : 270, sub: 1, taps: 24 };
  const ctx = Object.assign(document.createElement('canvas'), { width: 72, height: 72 }).getContext('2d', { willReadFrequently: true });
  const errors = [], notes = [], levels = [], signatures = new Set();
  const sample = () => {
    ctx.drawImage(film.canvas, 0, 0, 72, 72);
    const px = ctx.getImageData(0, 0, 72, 72).data, a = [];
    for (let i = 0; i < px.length; i += 4) a.push((px[i] * 2 + px[i + 1] * 7 + px[i + 2]) / 10);
    return a;
  };
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const diff = (a, b) => mean(a.map((x, i) => Math.abs(x - b[i])));
  const coverage = q => {
    const [x, y] = [0, 1].map(i => q.pts.map(p => p[i]));
    const span = a => Math.max(...a) - Math.min(...a);
    const inside = a => Math.max(0, Math.min(1, Math.max(...a)) - Math.max(0, Math.min(...a)));
    return inside(x) * inside(y) / Math.max(1e-8, span(x) * span(y));
  };
  let total = 0;
  for (const { id, slots, start, len, hold } of SCENES) {
    film.still(id, opt); const still = sample(), v = mean(still);
    levels.push(Math.round(v)); signatures.add(still.join());
    if (Math.sqrt(mean(still.map(x => (x - v) ** 2))) < 4) errors.push(`${id}: 단색 대표 화면`);
    const frames = [.8, len / 2, len - .8].map(t => { film.render(start + t, opt); return sample(); });
    if (frames.every(a => diff(a, frames[0]) < .1)) errors.push(`${id}: 정지`);
    const best = new Map();
    for (let t = 0; t < len; t += .125) for (const q of film.spots(id, t)) {
      const k = q.key ?? q.slot, f = coverage(q);
      if (!Number.isFinite(f)) errors.push(`${id}/${k}: 좌표`);
      best.set(k, Math.max(best.get(k) ?? 0, f));
    }
    for (let i = 0; i < slots; i++) {
      const t = film.best(id, { slot: i });
      const f = Math.max(0, ...film.spots(id, t).filter(q => q.slot === i).map(coverage));
      if (f < .6) errors.push(`${id}/${i}: 선택 위치 ${f.toFixed(2)} (최대 ${best.get(i)})`);
      total++;
    }
    for (const [k, f] of best) if (f < .9) notes.push(`${id}/${k} ${f.toFixed(2)}`);
    film.still(id, opt, hold); const delta = diff(still, sample());
    if (delta > 3) errors.push(`${id}: 되감기 차이 ${delta.toFixed(2)}`);
  }
  if (signatures.size !== 9) errors.push('장면 중복');
  const photo = film.deck.list('title')[0]; film.deck.list = () => [photo];
  for (const n of [0, 1]) {
    Object.assign(film.deck.data, { name: '우리'.repeat(n * 10), school: '추억'.repeat(n * 12), from: '친구'.repeat(n * 10), message: '봄날의 추억\n'.repeat(n * 57) });
    await film.rebuild(SCENES.map(s => s.id));
    for (const { id } of SCENES) {
      film.still(id, opt); const a = sample();
      if (Math.max(...a) - Math.min(...a) < 10) errors.push(`${id}: 사진 한 장 + 글 ${n}`);
    }
  }
  return { total, levels, notes, errors };
}
try {
  for (const theme of themes) for (const tall of [false, true]) {
    const name = `${theme}-${tall ? 'tall' : 'wide'}`, base = `${out}/${name}`;
    await bundle('src/dev.js', { format: 'esm', outfile: `${base}.js`, theme, tall });
    writeFileSync(`${base}.html`, `<!doctype html><meta charset=utf-8><link rel=icon href="data:,"><canvas></canvas><script type=module src="${name}.js"></script>`);
    const p = await browser.newPage();
    p.on('pageerror', e => issues.push([name, e.message]));
    p.on('console', m => { if (['error', 'warning'].includes(m.type())) issues.push([name, m.text().slice(0, 250)]); });
    await p.goto(URL0 + base + '.html'); await p.waitForFunction(() => window.boot);
    const r = await p.evaluate(inspect, tall); await p.close();
    console.log(name, r.total, r.levels.join(','), ...r.notes);
    if (r.errors.length) issues.push([name, ...r.errors]);
  }
} finally { await browser.close(); }
if (issues.length) { console.error(issues); process.exitCode = 1; } else console.log('모두 통과');
