// 첫 화면: 컨셉을 고르고 가로와 세로 가운데 하나로 들어간다
import { script, inked } from './glyph.js';
import { LIST, known, art, cards } from './themes/list.js';

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 간판 글씨
{
  const g = inked($('sign').getContext('2d')), z = 1480 / script(g, '연말 필름', 100).width * 100, word = script(g, '연말 필름', z); $('sign').height = Math.ceil(z * 1.16); g.fillStyle = '#fff3dc';
  let at = 0; const ink = () => { const to = calm ? 1.001 : at + .016; word.draw(g, 20, z * .9, at * word.total, Math.min(1.001, to) * word.total); at = to; if (at < 1) requestAnimationFrame(ink); }; ink();
}

// 고른 컨셉을 크게 보여 주고, 두 앱으로 가는 주소에 적는다. 앱에서 돌아오면 그 컨셉이 골라져 있다
const big = {}, mark = cards($('themes'), id => { history.replaceState(null, '', '#' + id); show(id); }, true);
function show(id) {
  const x = LIST.find(x => x.id === id); if (!big[id]) { $('art').append(big[id] = art(x.card, 1440, 900)); big[id].offsetWidth; } // 놓인 뒤에 켜야 서서히 나타난다
  for (const k in big) big[k].classList.toggle('on', k === id); mark(id); $('now').textContent = x.line; for (const k of ['wide', 'tall']) $(k).href = `${k}/#${id}`;
}
const read = () => show(known(location.hash.slice(1))); read(); addEventListener('hashchange', read); document.documentElement.dataset.ready = '1';
