// D1 표. 첫 요청 때 저절로 만들어진다.
import { GIFT } from '../public/js/core/wear.js';
const TABLES = [
  'CREATE TABLE IF NOT EXISTS visits (day TEXT PRIMARY KEY, n INTEGER NOT NULL)',
  // 선생님: 구글이 준 번호만 둔다. 이름과 이메일은 저장하지 않는다
  'CREATE TABLE IF NOT EXISTS teachers (id INTEGER PRIMARY KEY, sub TEXT NOT NULL UNIQUE, at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, teacher INTEGER NOT NULL, exp INTEGER NOT NULL) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS classes (id INTEGER PRIMARY KEY, teacher INTEGER NOT NULL, name TEXT NOT NULL, code TEXT NOT NULL UNIQUE, open INTEGER NOT NULL DEFAULT 1, room TEXT, room_at INTEGER, at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS classes_teacher ON classes (teacher)',
  // 학생: 번호와 별명만 둔다. 진짜 이름은 여기에 없다. key 는 내 QR 에 들어가는 열쇠
  'CREATE TABLE IF NOT EXISTS students (id INTEGER PRIMARY KEY, class INTEGER NOT NULL, no INTEGER NOT NULL, nick TEXT NOT NULL, kind TEXT NOT NULL, hue INTEGER NOT NULL, key TEXT NOT NULL UNIQUE, at INTEGER NOT NULL, UNIQUE (class, no))',
  // 진짜 이름을 잠근 것. 선생님 기기에서 이름 비밀번호로 잠가 보내고, 서버는 비밀번호를 받지 않는다(core/vault.js). proof 는 맞는 번호인지 보는 표시, fails 와 until 은 여러 번 틀리면 막는 데 쓴다
  'CREATE TABLE IF NOT EXISTS vaults (teacher INTEGER PRIMARY KEY, kid TEXT NOT NULL, salt TEXT NOT NULL, wrap TEXT NOT NULL, proof TEXT NOT NULL, fails INTEGER NOT NULL DEFAULT 0, until INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS rolls (class INTEGER PRIMARY KEY, box TEXT NOT NULL, at INTEGER NOT NULL)',
  // 꾸미기: 모은 젤리, 가진 아이템(',1,7,'), 입은 것('1,0,20,0'). 아이템 번호는 core/wear.js
  "CREATE TABLE IF NOT EXISTS closets (student INTEGER PRIMARY KEY, jelly INTEGER NOT NULL, got TEXT NOT NULL DEFAULT ',', wear TEXT NOT NULL DEFAULT '')",
  // 선생님이 직접 만든 퀴즈. qs 는 [{ q, c, a, why }] (core/own.js)
  'CREATE TABLE IF NOT EXISTS quizzes (id INTEGER PRIMARY KEY, teacher INTEGER NOT NULL, name TEXT NOT NULL, n INTEGER NOT NULL, qs TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS quizzes_teacher ON quizzes (teacher, at)',
  // 라이브러리에 나눈 퀴즈. 내용은 quizzes 에 있고 여기에는 별명과 학년, 과목만 둔다. live 0 은 그만 나눈 것, hidden 1 은 신고가 모여 숨긴 것
  'CREATE TABLE IF NOT EXISTS shelf (quiz INTEGER PRIMARY KEY, teacher INTEGER NOT NULL, nick TEXT NOT NULL, grade INTEGER NOT NULL, sub TEXT NOT NULL, uses INTEGER NOT NULL DEFAULT 0, live INTEGER NOT NULL DEFAULT 1, hidden INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS shelf_uses ON shelf (live, hidden, uses, at)',
  'CREATE TABLE IF NOT EXISTS flags (quiz INTEGER NOT NULL, teacher INTEGER NOT NULL, why INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (quiz, teacher)) WITHOUT ROWID',
  // 숲속 마을이 열려 있는 반과 닫는 때
  'CREATE TABLE IF NOT EXISTS woods (class INTEGER PRIMARY KEY, until INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS lessons (id TEXT PRIMARY KEY, class INTEGER NOT NULL, at INTEGER NOT NULL, title TEXT NOT NULL, total INTEGER NOT NULL, qs TEXT NOT NULL, n INTEGER NOT NULL, ok INTEGER NOT NULL) WITHOUT ROWID',
  'CREATE INDEX IF NOT EXISTS lessons_class ON lessons (class, at)',
  // 한 학생의 한 수업이 한 줄. ans 는 [[고른 답, 걸린 밀리초], ...]
  'CREATE TABLE IF NOT EXISTS results (lesson TEXT NOT NULL, student INTEGER NOT NULL, ans TEXT NOT NULL, ok INTEGER NOT NULL, score INTEGER NOT NULL, PRIMARY KEY (lesson, student)) WITHOUT ROWID',
  // 수업이 끝난 뒤 학생이 혼자 다시 맞힌 문제 번호('0,3'). 0 이 첫 문제다 (src/redo.js)
  'CREATE TABLE IF NOT EXISTS reviews (lesson TEXT NOT NULL, student INTEGER NOT NULL, done TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (lesson, student)) WITHOUT ROWID',
];
const GOT = `INSERT INTO closets (student, jelly) SELECT id, ${GIFT} + ?3 FROM students WHERE id = ?2 AND class = ?4 AND NOT EXISTS (SELECT 1 FROM results WHERE lesson = ?1 AND student = ?2) ON CONFLICT (student) DO UPDATE SET jelly = jelly + ?3`;
let ready;
export async function db(env) {
  try { ready ??= env.DB.batch(TABLES.map(t => env.DB.prepare(t))); await ready; } catch (e) { ready = undefined; throw e; }
  return env.DB;
}
export const KEEP = 365 * 86400e3;           // 수업 기록은 1년 뒤에 지운다
export const LIFE = 6 * 3600e3;              // 방은 6시간 뒤에 사라진다
const dropLessons = (d, where, ...v) => [...['results', 'reviews'].map(t => d.prepare(`DELETE FROM ${t} WHERE lesson IN (SELECT id FROM lessons WHERE ${where})`).bind(...v)), d.prepare(`DELETE FROM lessons WHERE ${where}`).bind(...v)];
export const dropClasses = (d, where, ...v) => [...dropLessons(d, `class IN (SELECT id FROM classes WHERE ${where})`, ...v), d.prepare(`DELETE FROM closets WHERE student IN (SELECT id FROM students WHERE class IN (SELECT id FROM classes WHERE ${where}))`).bind(...v), ...['students', 'woods', 'rolls'].map(t => d.prepare(`DELETE FROM ${t} WHERE class IN (SELECT id FROM classes WHERE ${where})`).bind(...v)), d.prepare(`DELETE FROM classes WHERE ${where}`).bind(...v)];
export async function sweep(env) { const d = await db(env), now = Date.now(); await d.batch([...dropLessons(d, 'at < ?1', now - KEEP), d.prepare('DELETE FROM sessions WHERE exp < ?1').bind(now)]); }

// 한 판이 끝나면 방이 부른다. 같은 판을 두 번 보내도 한 번만 남는다
export async function saveLesson(env, cls, r) {
  const d = await db(env); if (!r.rows.length || !await d.prepare('SELECT 1 FROM classes WHERE id = ?1').bind(cls).first()) return;
  await d.batch([
    d.prepare('INSERT OR IGNORE INTO lessons (id, class, at, title, total, qs, n, ok) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)').bind(r.id, cls, r.at, r.title, r.total, JSON.stringify(r.qs), r.rows.length, r.rows.reduce((s, x) => s + x.ok, 0)),
    // 젤리는 같은 수업에서 한 번만 준다(그 학생의 기록이 아직 없을 때)
    ...r.rows.filter(x => x.jelly > 0).map(x => d.prepare(GOT).bind(r.id, x.sid, x.jelly, cls)),
    // 수업하는 사이에 지운 학생은 남기지 않는다
    ...r.rows.map(x => d.prepare('INSERT OR IGNORE INTO results (lesson, student, ans, ok, score) SELECT ?1, id, ?3, ?4, ?5 FROM students WHERE id = ?2 AND class = ?6').bind(r.id, x.sid, JSON.stringify(x.ans), x.ok, x.score, cls)),
  ]);
}
