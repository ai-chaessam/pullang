import { tileAt, solidAt, TILES, SIDE_X, SEA_Y, MID_X, BAR_LEN, barAngle, barOn, rainDrop, RAIN_GAP, RAIN_FALL, RAIN_R, windAt } from './layout.js';

export const F = { DASH: 1, FROZEN: 2, GIANT: 4, FAST: 8, GHOST: 16, SWIM: 32, AIR: 64, AWAY: 128 };
export const RADIUS = .62;

export const newBody = (x = 0, z = 0) => ({
  x, y: 0, z, vx: 0, vy: 0, vz: 0, r: Math.PI, ground: true, swim: false,
  dashT: 0, dashCd: 0, frozen: 0, giant: 0, fast: 0, side: x < -MID_X ? 'O' : x > MID_X ? 'X' : null,
  swimAt: 0, lastRain: -1, barCd: 0, ev: [],
});

// b 를 dt 초만큼 움직인다. input: {x, z, jump, dash}
export function step(b, input, rd, now, dt) {
  b.dashT -= dt; b.dashCd -= dt; b.frozen -= dt; b.giant -= dt; b.fast -= dt; b.barCd -= dt;
  if (b.swim) {                                    // 바다에 둥둥
    b.vx *= .96; b.vz *= .96; b.x += b.vx * dt; b.z += b.vz * dt;
    b.y += (SEA_Y - .25 - b.y) * Math.min(1, dt * 5);
    const canBack = rd.phase === 'lobby' || rd.phase === 'decide' || rd.phase === 'intro' || rd.phase === 'end';
    if (canBack && now - b.swimAt > 1100) respawn(b, rd, now);
    return;
  }
  const stuck = b.frozen > 0;
  let ix = stuck ? 0 : input.x, iz = stuck ? 0 : input.z;
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  const max = b.fast > 0 ? 9.6 : b.giant > 0 ? 5.6 : 6.6;
  const ice = rd.gimmick === 'ice' && (rd.phase === 'decide' || rd.phase === 'lock');
  if (il > .12) b.r = Math.atan2(ix, iz);
  if (b.dashT <= 0) {
    const a = (b.ground ? (ice ? 1.7 : 11) : 4.2) * dt;
    const k = Math.min(1, a);
    b.vx += (ix * max - b.vx) * k; b.vz += (iz * max - b.vz) * k;
  }
  if (input.dash && b.dashCd <= 0 && !stuck) {
    b.dashT = .2; b.dashCd = 1.1; b.vx = Math.sin(b.r) * 14.5; b.vz = Math.cos(b.r) * 14.5; b.ev.push('dash');
  }
  if (input.jump && b.ground && !stuck) { b.vy = 9; b.ground = false; b.ev.push('jump'); }
  const w = windAt(rd, now);
  if (w && b.giant <= 0) b.vx += w * 15 * dt * (b.ground ? 1 : 1.3);

  b.vy -= 25 * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;

  // 잠긴 뒤에는 반대쪽으로 건너갈 수 없다
  if ((rd.phase === 'lock' || rd.phase === 'reveal') && b.y > -1 && b.side) {
    const s = b.side === 'O' ? -1 : 1;
    if (b.x * s < MID_X + .1 && b.x * s > -MID_X) { b.x = s * (MID_X + .1); if (b.vx * s < 0) b.vx = 0; }
  }

  if (barOn(rd, now) && b.barCd <= 0 && b.y > -.6) for (const s of [-1, 1]) {
    const dx = b.x - s * SIDE_X, dz = b.z, d = Math.hypot(dx, dz);
    if (d < BAR_LEN + .4 && b.y < .75) {
      const a = barAngle(rd, now, s), c = Math.cos(a), sn = Math.sin(a);
      if (Math.abs(-dx * sn + dz * c) < RADIUS * .55 + .28) {
        const dir = s * (d < .5 ? 1 : Math.sign(dx * c + dz * sn));
        const p = b.giant > 0 ? 4 : 7 + d;
        b.vx = -sn * dir * p + (dx / (d || 1)) * 2; b.vz = c * dir * p + (dz / (d || 1)) * 2; b.vy = 6; b.ground = false; b.barCd = .7; b.ev.push('bonk');
      }
    }
    if (d < .95 && b.y < 2) { b.x = s * SIDE_X + (dx / (d || 1)) * .95; b.z = (dz / (d || 1)) * .95; }
  }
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
  const g = tileAt(b.x, b.z);
  const solid = solidAt(g, rd, now);
  if (solid && b.y <= 0 && b.y > -.7 && b.vy <= 0) {
    if (!b.ground) b.ev.push('land');
    b.y = 0; b.vy = 0; b.ground = true;
    const z = TILES[g].zone;
    if (rd.phase !== 'lock' && rd.phase !== 'reveal') b.side = z === 'M' ? null : z;
  } else if (b.y < -.02 || !solid) b.ground = false;
  if (b.y < SEA_Y - .3) { b.swim = true; b.swimAt = now; b.vy = 0; b.vx *= .4; b.vz *= .4; b.frozen = 0; b.ev.push('splash'); }
}

export function respawn(b, rd, now, side = b.side) {
  const s = side === 'O' ? -SIDE_X : side === 'X' ? SIDE_X : 0;
  let x = 0, z = 0;
  for (let k = 0; k < 12; k++) {
    x = s + (Math.random() - .5) * (s ? 7 : 2.4); z = (Math.random() - .5) * 6;
    if (solidAt(tileAt(x, z), rd, now + 2500)) break;
  }
  Object.assign(b, { x, z, y: 9, vx: 0, vy: 0, vz: 0, swim: false, ground: false, frozen: 0, dashT: 0 }); b.ev.push('respawn');
}

export function flagsOf(b, ghost) {
  return (b.dashT > 0 ? F.DASH : 0) | (b.frozen > 0 ? F.FROZEN : 0) | (b.giant > 0 ? F.GIANT : 0) | (b.fast > 0 ? F.FAST : 0) | (ghost ? F.GHOST : 0) | (b.swim ? F.SWIM : 0) | (!b.ground && !b.swim ? F.AIR : 0);
}
