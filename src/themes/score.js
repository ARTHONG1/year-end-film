// 자정까지 이어지는 마디 뼈대: 장면이 어느 마디에 있는지 묻는 도우미
import { SCENES, BAR } from '../util.js';
export const BARS = TALL ? 22 : 27;
export const barsOf = id => { const s = SCENES.find(x => x.id === id); return [Math.round(s.start / BAR), Math.round(s.end / BAR)]; };
export const inScene = (b, ...ids) => ids.some(id => { const [a, z] = barsOf(id); return b >= a && b < z; });
