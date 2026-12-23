// 카트 길의 모양을 블렌더에 넘긴다.  node tools/blender/kart-path.mjs > path.json
import { N, L, WALL, LANE, GAP, RAMP, CAVE, road, ground } from '../../public/js/core/kart.js';
const rows = Array.from({ length: N }, (_, i) => { const s = i * L / N, r = road(s), g = ground(s, 0); return [r.x, r.y, r.z, r.r, r.b, g < -50 ? null : g - r.y]; });
const [a, b] = GAP, edge = [a - .02, b + .02].map(s => { const r = road(s); return [s, r.x, r.y, r.z, r.r, r.b, ground(s, 0) - r.y]; });
console.log(JSON.stringify({ N, L, WALL, LANE, GAP, RAMP, CAVE, rows, edge }));
