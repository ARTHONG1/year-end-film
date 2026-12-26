import { CLASS, example, filmText } from './classroom.js';
import { paint } from './demo.js';
import theme from '#theme'; import { Film } from './film.js'; import { SCENES } from './util.js';
window.SCENES = SCENES;
window.boot = async (only) => { const f = new Film(document.querySelector('canvas'), theme), ph = []; for (const i of only ?? [1,2,3,4,5,6,7,8,9,10,11,12]) { const c = paint(CLASS[i-1]); ph.push({ canvas: c, aspect: c.width / c.height, fx: .5, fy: .42 }); }
  let k = 0; const lists = {}; for (const s of SCENES) lists[s.id] = s.id === 'title' ? [ph[0]] : s.id === 'finale' ? [ph.at(-1)] : Array.from({ length: s.slots }, () => ph[k++ % ph.length]);
  await f.load({ list: id => lists[id], data: filmText({...example,date:'2026-12-31'}) }); window.film = f; return ph.map(p => p.aspect.toFixed(2)); };
window.shot = (T, o) => { film.render(T, o); return film.canvas.toDataURL('image/jpeg', .9); };
