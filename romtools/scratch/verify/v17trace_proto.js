// 試作：場面 17 の部品の動き・弾・口・倒したあと（検証 460 章。実機は v17trace.py）。自機を根もとから (84, 164) に留める。使い方：node v17trace_proto.js
const { play, GM } = require('../../../tests/world.js'); const w = play('v:17', { enter: false }), s = w.st, m = w.m, PX = require('../../../src/sim.js').PXM; const rx = 64, ry = 1312; let g = -1, ph = null, cph = null, seen = new Set(), t0 = 0, broke = 0, lock = 0, dead = 0, tilt = null;
const rel = e => `${(s.mx(e.x) - rx).toFixed(0)} ${(s.my(e.y) - ry).toFixed(0)}`;
for (let f = 0; f < 5200; f++) { for (let i = 0; i < 4; i++) GM.tick(w, {}); if (!s.lift) continue; g++; m.x = s.X(rx + 84); m.y = s.Y(ry + 164); m.vx = m.vy = 0; const h = m.hpMax - m.hp; if (h > 0 && !dead) console.log('f', g, '自機の傷', (h / w.dmgJ).toFixed(0)); m.hp = m.hpMax;
  if (s.arm.ph !== ph) { ph = s.arm.ph; console.log('f', g, '腕 状態', ph, '数え', s.arm.t, '根もとから', rel(s.arm)); } if (s.core.ph !== cph) { cph = s.core.ph; console.log('f', g, '口', cph, rel(s.core)); }
  for (const q of w.shots) if (!seen.has(q)) { seen.add(q); console.log('f', g, '弾', rel(q), '速さ', (q.vx / PX / 60).toFixed(2), (-q.vy / PX / 60).toFixed(2), q.f17 != null ? '飛ぶ弾' : ''); }
  if (g === 700) { s.gun.hp = 0; console.log('f', g, '砲を壊す'); } if (s.low >= 1 && !lock) { lock = 1; s.lock.hp = 0; console.log('f', g, '胸を壊す', s.low); } if (cph === 2 && g > 1900 && !dead) { dead = g; s.core.hp = 0; s.core.keep = 0; console.log('f', g, '芯を倒す'); }
  if (dead && (s.ending || w.over)) { console.log('倒してから結末まで', g - dead); break; } }
