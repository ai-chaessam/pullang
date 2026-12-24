// 숲속 마을의 자리와 미끄럼틀 길을 core/woods.js 에서 뽑아 woods.py 에 넘긴다
import * as W from '../../public/js/core/woods.js';
const n = 90; process.stdout.write(JSON.stringify({ TREE: W.TREE, FIELD: W.FIELD, slide: Array.from({ length: n + 1 }, (_, i) => { const p = W.slideAt(W.SLIDE.L * i / n); return [p.x, p.y, p.z, p.r, W.ground(p.x, p.z)]; }) }));
