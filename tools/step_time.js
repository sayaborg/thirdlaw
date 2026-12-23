// 計算の重さ（設計の見直し 102）：面ごとに、原作の 1 f ぶんの計算（面の係と物理。描く時間は入らない）にかかる時間 ms の、中ほど・95%・99%・最大と、物の数の最大。
//  自機は無敵で、右へ軽く跳びながら 60 秒。画面が 60 分の 1 秒＝16.7 ms に間に合うかの目安（電話は PC の数倍かかる）
//  使い方：node tools/step_time.js [面 …]（無ければ全部。ほかの計算と同時に動かさない）。版を比べる時は ROOT=版の根（絶対の道）
const R = process.env.ROOT || require('path').resolve(__dirname, '..'), { play, frame } = require(R + '/tests/world.js'), G = require(R + '/src/game.js');
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(G.STAGES)) { const w = play(id, { enter: false }), s = w.st || {}, T = []; let n = 0; w.ghost = 1;
  for (let f = 0; f < 3600 && !s.lost && !s.clear; f++) { w.m.hp = w.m.hpMax; const t = process.hrtime.bigint();
    frame(w, { mx: 1, jump: f % 180 < 40, jumpPressed: f % 180 === 0 }); T.push(Number(process.hrtime.bigint() - t) / 1e6); n = Math.max(n, w.enemies.length); }
  T.sort((a, b) => a - b); const q = p => T[Math.min(T.length - 1, Math.floor(T.length * p))].toFixed(2); console.log([id, q(0.5), q(0.95), q(0.99), q(1), n].join(' | ')); }
