// 말랑이 꾸미기: 아이템 목록과 젤리 셈. 서버와 브라우저가 함께 쓴다.
// 번호(id)는 저장되는 값이라 바꾸거나 다시 쓰지 않는다. 새 아이템은 뒤에 이어 붙인다. 모형은 tools/blender/wear.py
export const SLOTS = ['머리', '얼굴', '등', '발자취'];
const L = (slot, l) => l.map(([id, key, name, cost, from]) => ({ id, key, name, cost, from, slot }));
export const ITEMS = [
  ...L(0, [
    [1, 'bunny', '토끼 귀', 20], [2, 'horn', '도깨비 뿔', 30, '말랑 분식집'], [3, 'cloud', '무지개 구름', 40, '바닥 무너지기'], [4, 'beanie', '털방울 모자', 40, '눈싸움 대작전'],
    [5, 'shroom', '버섯 모자', 50, '숲속 마을'], [6, 'gimbap', '김밥 모자', 50, '말랑 분식집'], [7, 'propel', '프로펠러 모자', 60, '꿀꺽 말랑이'], [8, 'cakehat', '딸기 케이크', 70, '마지막 한 마리'],
    [9, 'helmet', '카트 헬멧', 70, '말랑 카트'], [10, 'octohat', '아기 문어', 80, '대왕 문어 대소동'], [11, 'ghost', '유령 보자기', 90, '유령 저택 숨바꼭질'], [12, 'knight', '황금 투구', 120, '문 뚫고 달리기'],
  ]),
  ...L(1, [[13, 'glasses', '동그란 안경', 20], [14, 'sticker', '별 스티커', 20], [15, 'mustache', '멋쟁이 콧수염', 30], [16, 'patch', '해적 안대', 40], [17, 'starglass', '별 선글라스', 50]]),
  ...L(2, [[18, 'windup', '태엽', 40, '꿀꺽 말랑이'], [19, 'turtle', '거북 등딱지', 60], [20, 'butterfly', '나비 날개', 90, '숲속 마을'], [21, 'dragon', '꼬마 용 날개', 130]]),
  ...L(3, [[22, 'drop', '물방울', 40, '구르는 통 건너기'], [23, 'star', '별가루', 70, '꼬리 뺏기'], [24, 'rainbow', '무지개 젤리', 100]]),
];
export const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
export const GIFT = 20;                                  // 처음 온 친구에게 주는 젤리. 하나는 바로 얻을 수 있다
export const PER = 3, JOIN = 5;                          // 혼자 힘으로 맞힌 문제마다, 절반 넘게 풀었을 때

// 입은 것: [머리, 얼굴, 등, 발자취] 의 아이템 번호. 없으면 0. 아무것도 안 입었으면 null. has 를 주면 가진 것만 남긴다
export function cleanWear(v, has = null) {
  if (typeof v === 'string') v = v.split(',').map(Number); if (!Array.isArray(v)) return null;
  const r = SLOTS.map((_, s) => { const i = ITEM[v[s]]; return i && i.slot === s && (!has || has.includes(i.id)) ? i.id : 0; }); return r.some(Boolean) ? r : null;
}
export const listOf = s => String(s || '').split(',').map(Number).filter(n => ITEM[n]);       // ',1,7,' → [1, 7]
// 한 판에서 받는 젤리. log 는 [[고른 답, 걸린 시간], …], ans 는 정답 번호들
export function jellyOf(log, ans) { let ok = 0, n = 0; ans.forEach((a, i) => { const x = log[i]; if (x && x[0] >= 0) { n++; if (x[0] === a) ok++; } }); return ok * PER + (n * 2 >= ans.length && n ? JOIN : 0); }
// 로봇 친구들도 가끔 꾸미고 나온다
export function randomWear(rnd = Math.random) { if (rnd() > .55) return null; const one = (s, p) => { if (rnd() > p) return 0; const l = ITEMS.filter(i => i.slot === s); return l[Math.floor(rnd() * l.length)].id; }; return cleanWear([one(0, .8), one(1, .35), one(2, .3), one(3, .15)]); }
