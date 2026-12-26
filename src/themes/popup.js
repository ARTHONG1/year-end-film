// 팝업북: 책장을 넘기면 종이로 일어서는 한 해
import { camera, title, strip, darkroom, cuts } from './popup-spring.js';
import { table, line } from './popup-autumn.js';
import { letter, finale } from './popup-winter.js';
import { forgetPaper } from './popup-paper.js';
import score from './popup-score.js';

export default {
  id: 'popup', build: { camera, title, strip, darkroom, cuts, table, line, letter, finale }, forget: forgetPaper, score, clean: true, capWord: '창문 아래 이름표',
  cut: { title: 'page', strip: 'page', darkroom: 'page', cuts: 'flash', table: 'page', line: 'page', letter: 'page', finale: 'page' },
  hero: TALL ? [['camera', .3, 3.4], ['strip', .5, 4.6], ['line', .3, 4.6], ['finale', 3.2, 8.6]] : [['camera', .6, 5.5], ['strip', .8, 6.8], ['line', .3, 4.6], ['finale', 3.2, 8.6]],
  linger: { line: m => 1.6 * Math.sin(m * .3), strip: m => -(TALL ? .9 : 1.7) * (1 - Math.cos(m * .25)) },
  fx: { grain: .3, dust: 0, warm: .2, hal: .05, weave: .12, vig: .4, sat: 1.05, ca: .3 }, ppt: { back: '#2b2130', ink: 'FFF6E6', glow: '3A2028' },
  labels: { camera: '첫 장', title: '일어서는 제목', strip: '병풍책', darkroom: '돌림 그림', cuts: '넘기는 책장', table: '창문 집', line: '깃발 언덕', letter: '봉투 속 편지', finale: '종이 도시 불꽃' },
};
