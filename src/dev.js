import { paint } from './demo.js';
import theme from '#theme'; import { Film } from './film.js'; import { SCENES } from './util.js';
window.SCENES = SCENES;
window.boot = async (only) => { const f = new Film(document.querySelector('canvas'), theme), ph = []; for (const i of only ?? [1,2,3,4,5,6,7,8,9,10,11,12]) { const c = paint(String(i).padStart(2, '0')); ph.push({ canvas: c, aspect: c.width / c.height, fx: .5, fy: .42 }); }
  let k = 0; const lists = {}; for (const s of SCENES) lists[s.id] = s.id === 'title' ? [ph[0]] : s.id === 'finale' ? [ph.at(-1)] : Array.from({ length: s.slots }, () => ph[k++ % ph.length]);
  await f.load({ list: id => lists[id], data: { name: '우리 가족', school: '열두 달의 기록', year: '2026', next: '2027', date: "'26 12 31", from: '하늘', message: '별일 없던 하루들이\n사진 속에 모여\n한 해가 되었네.\n함께라서 참 따뜻했어.\n새해에도 잘 부탁해!', big: '올 한 해', end: '새해 복 많이 받아', caps: ['참 좋았던 날', '우리 함께', '고마워', '우리 가족'], lineCaps: ['올해도 수고했어', '많이 웃었지', '새해에도 함께', '사랑해'] } }); window.film = f; return ph.map(p => p.aspect.toFixed(2)); };
window.shot = (T, o) => { film.render(T, o); return film.canvas.toDataURL('image/jpeg', .9); };
