// 고를 수 있는 컨셉. 첫 화면도 이 목록을 쓰므로 3D 코드는 여기서 부르지 않는다
import film from './cards/film.js'; import chalk from './cards/chalk.js'; import popup from './cards/popup.js'; import train from './cards/train.js'; import space from './cards/space.js';
import { inked } from '../glyph.js';
export const LIST = [
  { id: 'film', name: '필름 카메라', line: '필름과 암실, 인화지로 돌아보는 한 해', card: film },
  { id: 'chalk', name: '칠판', line: '교실 칠판에 분필로 그리는 한 해', card: chalk },
  { id: 'popup', name: '팝업북', line: '책장을 넘기면 종이로 일어서는 한 해', card: popup },
  { id: 'train', name: '밤기차', line: '눈 내리는 밤을 달려 새해에 닿는 기차', card: train },
  { id: 'space', name: '우주여행', line: '사진이 별이 되는 우주를 지나는 여행', card: space },
];
export const known = id => LIST.some(x => x.id === id) ? id : 'film'; // 컨셉이 없던 때 저장한 작업은 필름으로 연다
/** 컨셉 그림 한 장 */
export function art(card, w, h) { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), draw = () => { const g = inked(c.getContext('2d')); g.save(); card(g, w, h); g.restore(); }; draw(); c.addEventListener('contextrestored', draw); return c; }
/** 컨셉 카드를 채운다. more면 설명도 적는다. 돌려주는 함수로 지금 고른 것과 준비된 정도(0..1)를 표시한다 */
export function cards(ul, choose, more = false) {
  const all = LIST.map(({ id, name, line, card }) => {
    const c = art(card, 480, 300), b = Object.assign(document.createElement('button'), { type: 'button', onclick: () => choose(id) }), li = document.createElement('li'), s = document.createElement('span'), bar = document.createElement('i'); b.dataset.theme = id; s.textContent = name; b.append(c, bar, s); if (more) b.append(Object.assign(document.createElement('small'), { textContent: line })); li.append(b); return [id, b, bar, li];
  }); ul.replaceChildren(...all.map(a => a[3]));
  return (now, k = 0) => { for (const [id, b, bar] of all) { b.setAttribute('aria-pressed', id === now); bar.style.transform = `scaleX(${id === now ? k : 0})`; } };
}
