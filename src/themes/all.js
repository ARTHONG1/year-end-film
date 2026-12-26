// 컨셉마다 장면을 만드는 코드
import film from './film.js'; import chalk from './chalk.js'; import popup from './popup.js'; import train from './train.js'; import space from './space.js';
import { known } from './list.js';
const ALL = { film, chalk, popup, train, space };
export const themeOf = id => ALL[known(id)];
