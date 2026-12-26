import { LIST, known, cards } from './themes/list.js';
import { themeOf } from './themes/all.js';
import { Film } from './film.js';
import { forgetProps } from './props.js';
import { paint } from './demo.js';
import { SCENES } from './util.js';

const $ = id => document.getElementById(id), canvas = $('preview'), motion = $('motion'), root = document.documentElement;
const scene = SCENES.find(s => s.id === 'camera'), reduce = matchMedia('(prefers-reduced-motion: reduce)');
// 각 도입부에서 피사체에 초점이 맞는 구간. 실제 영화의 장면 하나만 올린다.
const windows = { film:[5.12,.33], chalk:[5.1,.55], popup:[4.76,.67], train:[4.72,0], space:[4.65,.85] };
let film, active, wanted, raf, paused = reduce.matches, last = 0, age = 0, slow = 0, low = false, lost = false, restore = false;
const mark = cards($('themes'), id => { history.replaceState(null, '', '#' + id); show(id); });
function show(id) {
  const item = LIST.find(x => x.id === id);
  mark(id); $('now').textContent = item.line; $('edition').textContent = `0${LIST.indexOf(item)+1} / ${item.title}`;
  root.style.setProperty('--accent', item.tone);
  for (const k of ['wide','tall']) $(k).href = `${k}/#${id}`;
  if (wanted === id) return;
  wanted = id; if (lost) return; canvas.classList.remove('on'); $('status').hidden = false; delete root.dataset.preview;
  start();
}
function start() {
  cancelAnimationFrame(raf); last = 0;
  if (!document.hidden && !lost) raf = requestAnimationFrame(() => { raf = requestAnimationFrame(frame); });
}
function init() {
  if (!canvas.getContext('webgl2', { alpha:false, preserveDrawingBuffer:true, powerPreference:'high-performance' })) throw Error('WebGL2');
  film = new Film(canvas, themeOf(wanted));
  const day = new Date(), year = day.getFullYear() - (day.getMonth() < 2 ? 1 : 0);
  film.deck = { list:() => film.deck.photos, data:{ year:String(year), next:String(year+1), date:`'${String(year).slice(-2)} 12 31`, name:'우리 가족', school:'열두 달의 기록' } };
}
function frame(now) {
  try {
    if (!film) init();
    // 렌더러의 복구 이벤트가 끝난 뒤 첫 프레임에서 환경맵과 무늬를 다시 만든다.
    if (restore) { forgetProps(); film.theme.forget?.(); film.setup(); restore = false; }
    if (active !== wanted) {
      film.drop(scene.id); film.theme.forget?.(); film.theme = themeOf(wanted);
      const c = paint(({chalk:'04',popup:'02',train:'03',space:'09'})[wanted] ?? '01');
      film.deck.photos = [{canvas:c, aspect:c.width/c.height, fx:.5, fy:.42}];
      film.build(scene.id); film.scenes[scene.id].showcase = true;
      active = wanted; age = slow = 0; low = false;
    }
    const delta = last ? now-last : 0;
    if (last && delta < 1000/24-1) { raf = requestAnimationFrame(frame); return; }
    slow = delta > 76 ? slow+1 : Math.max(0,slow-.25); if (slow >= 5) low = true;
    last = now; age += Math.min(delta,100)*.001;
    const [mid, span] = windows[active], t = mid + span * Math.sin(age * .43);
    const w = 16 * Math.ceil(Math.min(paused ? 1920 : low ? 800 : 1440, Math.max(720,canvas.clientWidth * devicePixelRatio))/16);
    film.frame(scene,t,active==='train' ? age : t,{ w,h:w*9/16,sub:paused ? 4 : 1,taps:paused ? 36 : low ? 14 : 24,quiet:true,peek:[.38*Math.sin(age*.33),.15*Math.cos(age*.37)] });
    if (lost) return;
    canvas.classList.add('on'); $('status').hidden = true; root.dataset.preview = active; motion.hidden = false;
    if (!paused) raf = requestAnimationFrame(frame);
  } catch (e) {
    console.warn('3D 미리보기',e); unavailable();
  }
}
function unavailable() {
  cancelAnimationFrame(raf); canvas.classList.remove('on'); motion.hidden = true; $('status').hidden = false;
  $('status').textContent = lost ? '3D 화면 복구 중…' : '3D 미리보기에 WebGL 2가 필요합니다'; root.dataset.preview = 'fallback';
}
function setPause(on) {
  paused = on; motion.setAttribute('aria-label', on ? '미리보기 재생' : '미리보기 멈춤');
  motion.querySelector('path').setAttribute('d',on ? 'M3 1L15 8 3 15Z' : 'M3 1h3v14H3zM10 1h3v14h-3z');
  start();
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; unavailable(); });
canvas.addEventListener('webglcontextrestored', () => { lost = false; active = null; restore = !!film; start(); });
motion.onclick = () => setPause(!paused); reduce.onchange = () => setPause(reduce.matches);
document.addEventListener('visibilitychange',start); addEventListener('resize',start);
const read = () => show(known(location.hash.slice(1))); read(); setPause(paused); addEventListener('hashchange',read); root.dataset.ready = '1';
