import { tileAt, solidAt, layoutOf, SEA_Y, barAngle, barOn, rainDrop, RAIN_GAP, RAIN_FALL, RAIN_R, windAt } from './layout.js';
import * as Door from './door.js';
import * as Roll from './roll.js';
import * as Cake from './cake.js';
import * as Yard from './yard.js';
import * as Woods from './woods.js';
import * as Snow from './snow.js';
import * as Octo from './octo.js';
import * as Hide from './hide.js';
import * as Gulp from './gulp.js';
import * as Cook from './cook.js';
import * as Moon from './moon.js';
const COURSE = { door: Door, roll: Roll, last: Cake, tail: Yard, woods: Woods, snow: Snow, octo: Octo, hide: Hide, gulp: Gulp, cook: Cook, moon: Moon };           // 바닥 맵이 아닌 맵은 제 파일의 pre 와 post 로 움직인다

export const F = { DASH: 1, FROZEN: 2, GIANT: 4, FAST: 8, GHOST: 16, SWIM: 32, AIR: 64, AWAY: 128, SPLAT: 256 };
export const SENT = 127 | F.SPLAT;          // 기기가 스스로 알리는 상태
export const RADIUS = .7;

export const newBody = (x = 0, z = 0) => ({
  x, y: 0, z, vx: 0, vy: 0, vz: 0, r: Math.PI, ground: true, swim: false,
  dashT: 0, dashCd: 0, frozen: 0, giant: 0, fast: 0, side: -1,   // 서 있는 섬 번호, 가운데는 -1
  swimAt: 0, lastRain: -1, barCd: 0, splat: 0, done: 0, fu: 0, hole: 0, ev: [],
});

// b 를 dt 초만큼 움직인다. input: {x, z, jump, dash}
export function step(b, input, rd, now, dt) {
  const L = layoutOf(rd), M = COURSE[rd.map];
  b.dashT -= dt; b.dashCd -= dt; b.frozen -= dt; b.giant -= dt; b.fast -= dt; b.barCd -= dt;
  if (b.swim && M?.swim?.(b, input, rd, now, dt)) return;             // 볼풀에서도 할 일이 있는 맵
  if (b.swim) {                                    // 바다에 둥둥
    b.vx *= .96; b.vz *= .96; b.x += b.vx * dt; b.z += b.vz * dt;
    b.y += (SEA_Y - .25 - b.y) * Math.min(1, dt * 5);
    const canBack = rd.map === 'door' || (rd.map === 'roll' && rd.phase === 'lock') || (rd.map === 'last' && rd.phase === 'reveal') || ['lobby', 'intro', 'think', 'decide', 'end'].includes(rd.phase);
    if (canBack && now - b.swimAt > 1100) respawn(b, rd, now);
    return;
  }
  if (M && !(input = M.pre(b, input, rd, now, dt))) return;
  const stuck = b.frozen > 0;
  let ix = stuck ? 0 : input.x, iz = stuck ? 0 : input.z;
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  const max = b.fast > 0 ? 9.6 : b.giant > 0 ? 5.6 : 6.6 * (input.sp ?? 1);
  const ice = !M && rd.gimmick === 'ice' && (rd.phase === 'decide' || rd.phase === 'lock');
  if (il > .12) b.r = Math.atan2(ix, iz);
  if (b.dashT <= 0) {
    const a = (b.ground ? input.grip ?? (ice ? 1.7 : 11) : 4.2) * dt;
    const k = Math.min(1, a);
    b.vx += (ix * max - b.vx) * k; b.vz += (iz * max + (input.carry || 0) - b.vz) * k;
  }
  if (input.dash && b.dashCd <= 0 && !stuck) {
    b.dashT = .2; b.dashCd = 1.1; b.vx = Math.sin(b.r) * 14.5; b.vz = Math.cos(b.r) * 14.5; b.ev.push('dash');
  }
  if (input.jump && b.ground && !stuck) { b.vy = 9; b.ground = false; b.ev.push('jump'); }
  const w = windAt(rd, now);
  if (w && b.giant <= 0) b.vx += w * 15 * dt * (b.ground ? 1 : 1.3);

  b.vy -= (input.g ?? 25) * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (M) { M.post(b, rd, now, dt); return sink(b, now); }

  // 잠긴 뒤에는 고른 섬에서 나갈 수 없다
  if ((rd.phase === 'lock' || rd.phase === 'reveal') && b.y > -1 && b.side >= 0) {
    const c = L.centers[b.side], dx = b.x - c.x, dz = b.z - c.z, d = Math.hypot(dx, dz), max = L.R - .3;
    if (d > max) { b.x = c.x + dx / d * max; b.z = c.z + dz / d * max; const out = (b.vx * dx + b.vz * dz) / d; if (out > 0) { b.vx -= dx / d * out; b.vz -= dz / d * out; } }
  }

  if (barOn(rd, now) && b.y > -.6) L.centers.forEach((o, k) => {
    const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz);
    if (b.barCd <= 0 && d < L.bar + .4 && b.y < .75) {
      const a = barAngle(rd, now, k), c = Math.cos(a), sn = Math.sin(a);
      if (Math.abs(-dx * sn + dz * c) < RADIUS * .55 + .28) {
        const dir = (k % 2 ? 1 : -1) * (d < .5 ? 1 : Math.sign(dx * c + dz * sn));
        const p = b.giant > 0 ? 4 : 7 + d;
        b.vx = -sn * dir * p + (dx / (d || 1)) * 2; b.vz = c * dir * p + (dz / (d || 1)) * 2; b.vy = 6; b.ground = false; b.barCd = .7; b.ev.push('bonk');
      }
    }
    if (d < .95 && b.y < 2) { b.x = o.x + (dx / (d || 1)) * .95; b.z = o.z + (dz / (d || 1)) * .95; }
  });
  if (rd.gimmick === 'rain' && rd.phase === 'decide') {
    const i = Math.floor((now - rd.decideAt - 1500 - RAIN_FALL) / RAIN_GAP);
    if (i >= 0 && i > b.lastRain) {
      b.lastRain = i; const p = rainDrop(rd, i), dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz);
      if (d < RAIN_R && b.y < 1.5 && b.y > -.6 && b.giant <= 0) {
        if (d < .9) { b.frozen = 1.3; b.vx = b.vz = 0; b.ev.push('freeze'); }
        else { b.vx = dx / d * 9; b.vz = dz / d * 9; b.vy = 5; b.ground = false; b.ev.push('bonk'); }
      }
    }
  } else b.lastRain = -1;

  // 바닥
  const g = tileAt(L, b.x, b.z);
  if (g < 0 && (rd.phase === 'intro' || rd.phase === 'think') && b.y < .1) return respawn(b, rd, now);   // 섬 모양이 바뀌면 다시 모인다
  const solid = solidAt(g, rd, now);
  if (solid && b.y <= 0 && b.y > -.7 && b.vy <= 0) {
    if (!b.ground) b.ev.push('land');
    b.y = 0; b.vy = 0; b.ground = true;
    if (rd.phase !== 'lock' && rd.phase !== 'reveal') b.side = L.tiles[g].zone;
  } else if (b.y < -.02 || !solid) b.ground = false;
  sink(b, now);
}
function sink(b, now) {
  if (b.y < SEA_Y - .3) { b.swim = true; b.swimAt = now; b.vy = 0; b.vx *= .4; b.vz *= .4; b.frozen = 0; b.ev.push('splash'); }
}

export function respawn(b, rd, now, side = b.side) {
  if (rd.map === 'door') return Door.respawnDoor(b, rd); if (rd.map === 'roll') return Roll.respawnRoll(b, rd); if (rd.map === 'last') return Cake.respawnCake(b, rd); if (rd.map === 'tail') return Yard.respawnYard(b, rd); if (rd.map === 'snow') return Snow.respawnSnow(b, rd); if (rd.map === 'octo') return Octo.respawnOcto(b, rd); if (rd.map === 'hide') return Hide.respawnHide(b, rd); if (rd.map === 'gulp') return Gulp.respawnGulp(b, rd); if (rd.map === 'cook') return Cook.respawnCook(b, rd); if (rd.map === 'moon') return Moon.respawnMoon(b, rd); if (rd.map === 'woods') return Woods.respawnWoods(b);
  const L = layoutOf(rd), c = L.centers[side] || { x: 0, z: 0 }, w = L.centers[side] ? L.R * 1.1 : 3;
  let x = c.x, z = c.z;
  for (let k = 0; k < 16; k++) {
    x = c.x + (Math.random() - .5) * w; z = c.z + (Math.random() - .5) * w;
    if (solidAt(tileAt(L, x, z), rd, now + 2500)) break;
  }
  Object.assign(b, { x, z, y: 9, vx: 0, vy: 0, vz: 0, swim: false, ground: false, frozen: 0, dashT: 0 }); b.ev.push('respawn');
}

export function flagsOf(b, ghost) {
  return (b.dashT > 0 ? F.DASH : 0) | (b.frozen > 0 ? F.FROZEN : 0) | (b.giant > 0 ? F.GIANT : 0) | (b.fast > 0 ? F.FAST : 0) | (ghost ? F.GHOST : 0) | (b.swim ? F.SWIM : 0) | (b.splat > 0 ? F.SPLAT : (!b.ground || b.slide) && !b.swim ? F.AIR : 0);
}
