// 필름 카메라: 창가의 카메라에서 시작해 필름·암실·인화지를 지나 새해 불꽃으로 끝난다
import { BUILD as WIDE, forgetScenes as forgetWide } from '../scenes.js';
import { BUILD as HIGH, forgetScenes as forgetHigh } from '../scenes-tall.js';
export default {
  id: 'film', build: TALL ? HIGH : WIDE, forget: TALL ? forgetHigh : forgetWide,
  cut: { title: 'flash', strip: 'burn', darkroom: 'dip', cuts: 'flash', table: 'flash', line: 'leak', letter: 'leak', finale: 'burn' },
  hero: TALL ? [['camera', .3, 3.9], ['line', .3, 4.6], ['strip', .7, 4.8], ['finale', 1.7, 5.4]] : [['camera', .5, 5.4], ['line', .3, 4.6], ['strip', 1, 5.4], ['finale', 1.7, 4.4]],
  linger: { line: m => 2.1 * Math.sin(m * .3), strip: m => -(TALL ? 1.2 : 2.2) * (1 - Math.cos(m * .25)) },
};
