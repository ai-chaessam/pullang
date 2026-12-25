// 처음 화면의 "혼자 해 보기": 학년과 맵만 고르면 되는 설정
import { UNITS } from './units.js';
// 혼자 할 때 나올 문제: 그 학년의 이번 학기 교과 문제를 모두 섞는다 (국어와 영어는 학기가 없다)
export const soloUnits = (grade, half) => UNITS.filter(u => u.grade === grade && u.sub !== '창체' && (!u.sem || u.sem === half)).map(u => u.id);
export const soloSettings = (map, grade, half) => ({ map, units: soloUnits(grade, half), first: true, count: 5, time: grade < 3 ? 30 : 20, mode: 'score', bots: 15, gimmick: true, listen: 'me' });
