// 말랑이의 색. 색은 열 가지를 함께 쓰고, 몇 마리는 대표 색만 제 색으로 바꿔 입는다 (카피바라의 주황 자리는 갈색)
import { BEST_HUE } from './game.js';
export const COLORS = ['#f4483c', '#ffb730', '#f7d51d', '#7ccb35', '#1fbd96', '#3da5f5', '#5a6cf0', '#ff86b4', '#a052dc', '#fbeee0'];
const COAT = { cheese: '#ffc836', fox: '#ff9130', axol: '#ff9cc0', capy: '#c99464', shark: '#5f9fe6' };
export const coat = (kind, hue) => COAT[kind] && hue === BEST_HUE[kind] ? COAT[kind] : COLORS[hue] || COLORS[0];
// 고른 색까지 입은 그림. 대표 색은 img/k-종류.webp, 나머지 색은 img/h/종류-색.webp (둘 다 tools/icons/kinds.mjs 가 찍는다)
export const face = (kind, hue) => BEST_HUE[kind] === undefined ? 'img/k-star.webp' : hue === BEST_HUE[kind] || !COLORS[hue] ? `img/k-${kind}.webp` : `img/h/${kind}-${hue}.webp`;
