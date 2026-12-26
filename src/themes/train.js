// 밤기차: 한 해의 마지막 밤, 12월 31일에서 1월 1일로 달리는 기차
import { camera, title } from './train-station.js';
import { strip, darkroom, cuts } from './train-ride.js';
import { forget } from './train-kit.js';
import { table } from './train-cabin.js';
import { line, letter, finale } from './train-arrival.js';
import score from './train-score.js';

export default {
  id: 'train', build: { camera, title, strip, darkroom, cuts, table, line, letter, finale }, forget, score, clean: true, capWord: '사진 여백',
  cut: { title: 'flash', strip: 'tunnel', darkroom: 'tunnel', cuts: 'tunnel', table: 'tunnel', line: 'tunnel', letter: 'tunnel', finale: 'flash' },
  hero: TALL ? [['camera', .4, 3.4], ['strip', .5, 3.2], ['finale', 3.2, 8.6]] : [['camera', .8, 5.5], ['strip', .8, 6.2], ['finale', 3.2, 8.6]],
  linger: { strip: m => -(TALL ? .9 : 1.7) * (1 - Math.cos(m * .25)) },
  fx: { grain: .4, dust: 0, warm: .2, hal: .1, weave: .2, vig: .4, sat: 1.04, ca: .4 }, ppt: { back: '#061018', ink: 'FFF1D6', glow: '9A5A1E' },
  labels: { camera: '승차권', title: '안내판 타이틀', strip: '객차 창', darkroom: '성에 낀 창', cuts: '스치는 창', table: '창가 탁자', line: '지나는 역', letter: '여행 편지', finale: '새해 도착' },
};
