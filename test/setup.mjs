// 시험할 때는 방이 문제 은행에서 바로 뽑게 한다 (진짜로는 src/worker.js 가 넣어 준다)
import { GameRoom } from '../public/js/core/game.js';
import { pickQuestions } from '../src/quiz/bank.js';
GameRoom.deal = pickQuestions;
