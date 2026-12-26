// 칠판: 저녁 교실의 칠판에 분필로 그리는 한 해
import { camera, title, strip, darkroom } from './chalk-open.js';
import { cuts, table, line } from './chalk-mid.js';
import { letter, finale } from './chalk-end.js';
import { forgetRoom } from './chalk-room.js';
import score from './chalk-score.js';

export default {
  id: 'chalk', build: { camera, title, strip, darkroom, cuts, table, line, letter, finale }, forget: forgetRoom, score, clean: true, capWord: '손칠판 글씨',
  cut: { title: 'chalk', strip: 'chalk', darkroom: 'chalk', cuts: 'flash', table: 'chalk', line: 'chalk', letter: 'chalk', finale: 'dip' },
  hero: TALL ? [['camera', .3, 3.9], ['line', .3, 4.6], ['strip', .7, 4.6], ['finale', 2.6, 8.4]] : [['camera', .5, 5.6], ['line', .3, 4.6], ['strip', 1, 6.4], ['finale', 2.6, 8.4]],
  linger: { line: m => 1.3 * Math.sin(m * .3), strip: m => -(TALL ? .8 : 1.6) * (1 - Math.cos(m * .25)) },
  fx: { grain: .4, dust: 0, warm: .5, hal: .08, weave: .2, vig: .42, ca: .4 }, ppt: { back: '#17352a', ink: 'F6F3E8', glow: '0B1D16' },
  labels: { camera: '달력의 마지막 날', title: '칠판에 쓴 제목', strip: '분필 기차', darkroom: '지우개 그림', cuts: '사진 벽', table: '손칠판', line: '분필 빨랫줄', letter: '칠판 편지', finale: '밤하늘 칠판' },
};
