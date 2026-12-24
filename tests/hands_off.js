// 操縦が切れる所と、勝手に進む画面での操縦（設計の見直し 144・145。検証 556・557）
const { play, frame, GM } = require('./world.js'), S = require('../src/sim.js');
let bad = 0; const say = (ok, t) => { if (!ok) bad = 1; console.log((ok ? 'ok  ' : 'NG  ') + t); };
const run = (w, n, pad, each) => { for (let f = 0; f < n; f++) { w.enemies = []; w.shots = w.shots.filter(b => b.own); frame(w, pad); if (each) each(f); } };
// やられたら操縦が切れ、力を出す物が全部止まる：押し続けても、撃たない・跳ばない・噴かない。体は低くなって止まる。やられた出来事は 1 回だけ
for (const n of ['v:13', 'l:1', 'l2:1']) { const w = play(n, { enter: false }), m = w.m; run(w, 120, {}); const y0 = m.y - S.groundAt(m.x, m.y); m.hp = 0; let dead = 0, fired = 0, up = 0, boost = 0; const was = w.shots.length;
  run(w, 200, { mx: 1, jump: true, fire: true, aimX: m.x + 30, aimY: m.y }, () => { fired = Math.max(fired, w.shots.length - was); up = Math.max(up, m.vy); if (m.boost) boost = 1; dead += m.ev.filter(e => e[0] === 'dead').length; });
  const y1 = m.y - S.groundAt(m.x, m.y); say(fired <= 0 && up < 4 /* 床でのはね返り。跳ぶ速さは 8 以上 */ && !boost && dead <= 1 && y1 < y0 - 1 && Math.hypot(m.vx, m.vy) < 0.3, `${n}：やられたあと、胴の高さ ${y0.toFixed(1)} → ${y1.toFixed(1)} m、撃った弾 ${Math.max(0, fired)}、上への速さ ${up.toFixed(1)}`); }
{ const w = play('v:2', { enter: false }), m = w.m; run(w, 30, {}); S.shiftV(w, 5 - m.vx, -m.vy); m.hp = 0; run(w, 30, { mx: -1 }); say(Math.abs(m.vx - 5) < 0.2, `v:2：重さの無い所では、やられた時の速さ 5 のまま流れる（${m.vx.toFixed(2)} m/s）`); }
// 勝手に進む画面：左右のボタンは画面に対する速さを頼む。放せば同じ所に居て、押し続ければ画面の端で止まる
const [L, R] = S.GAME_U.v.stop;
for (const n of ['v:9', 'v:16']) for (const [name, mx, at] of [['なし', 0, 128], ['左', -1, L], ['右', 1, R]]) { const w = play(n), s = w.st, m = w.m; let t = 0, fell = 0; for (let f = 0; f < 2400 && t < 700; f++) { m.hp = m.hpMax; s.todo = []; w.enemies = []; w.shots = []; frame(w, s.auto && t > 60 ? { mx } : {}); if (s.auto) { t++; if (m.fallen) fell++; } }
  const x = s.mx(m.x) - s.camL; say(t >= 700 && !fell && Math.abs(x - at) < 6, `${n}：${name} → 画面の横 ${x.toFixed(0)}（ねらい ${at}）、倒れない ${!fell}`); }
// 面の始まりの、操作が効かない間（場面 14・15 は 13 f）
for (const n of ['v:14', 'v:15']) { const w = play(n); let f = 0, shot = 0; for (; f < 60 && w.enter; f++) { w.enemies = []; frame(w, { fire: true, jump: true, aimX: w.m.x + 30, aimY: w.m.y }); if (w.enter && w.shots.some(b => b.own)) shot = 1; } say(Math.abs(f - 13) <= 1 && !shot, `${n}：${f} f で操作が効きはじめる（原作 13）`); }
// レイノス2 任務 7：最後の敵が尽きて 240 f で操縦が切れ、止まる
{ const w = play('l2:7', { enter: false }), s = w.st, m = w.m; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); frame(w, {}); s.qz.hp = 0; s.qz.die = { ...s.qz.die, len: 1 }; let f = 0; for (; f < 900 && !s.hold; f++) frame(w, { mx: 1 }); const v0 = m.vx; for (let i = 0; i < 400; i++) frame(w, { mx: 1 }); say(f > 240 && f < 420 && Math.abs(m.vx) < 0.5 && v0 > 1, `l2:7：${f} f で操縦が切れ、右を押したままでも速さ ${v0.toFixed(1)} → ${m.vx.toFixed(1)} m/s`); }
process.exit(bad);
