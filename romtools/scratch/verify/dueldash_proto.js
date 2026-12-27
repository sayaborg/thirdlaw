// 任務 3 の試合の相手 5 人が、滑る段（dash）で計画の速さに付いていけるか。使い方：node dueldash_proto.js [種の数 4]
//  出す値：滑る段が始まってから 30・60・90 f の計画と体の速さ px／f（中央値）、体を計画へ置き直した拍、倒れた拍の割合
const A = require('../../../src/sim.js'), { play, frame, sow } = require('../../../tests/world.js'), K = +process.argv[2] || 4, px = A.gameUnits('l2').px, med = a => a.length ? a.sort((p, q) => p - q)[a.length >> 1].toFixed(2) : '-';
for (let r = 0; r < 5; r++) { const at = { 30: [[], []], 60: [[], []], 90: [[], []] }; let pull = 0, down = 0, n = 0, runs = 0, top = 0, topP = 0, dir = 0;
  for (let k = 1; k <= K; k++) { const w = play('l2:3', { enter: false }), s = w.st; w.ghost = 1; s.round = r; sow(w, k * 7919); let run = 0, d0 = 0;
    for (let f = 0; f < 3600; f++) { frame(w, { aimX: w.m.x + 10, aimY: w.m.y }); w.m.hp = w.m.hpMax; w.shots = w.shots.filter(o => o.own); const e = s.foe; if (!e || !e.w) continue; e.hp = e.hp0 = 1e9; const q = e.plan, b = e.w.m; if (!q) continue; n++; if (q.pull) pull++; if (b.fallen) down++;
      const go = q.ph === 'dash', d = Math.sign(q.vx); if (!go || run && d !== d0) { run = 0; if (!go) continue; } if (!run) runs++; run++; d0 = d; const vb = b.vx / px / 60 * d, vp = Math.abs(q.vx); top = Math.max(top, vb); topP = Math.max(topP, vp); if (at[run]) { at[run][0].push(vp); at[run][1].push(vb); } } }
  console.log(`${r + 1} 人目：滑る段 ${runs} 回、` + Object.entries(at).map(([f, [p, b]]) => `${f} f 計画 ${med(p)}・体 ${med(b)}`).join('、') + `、最高 計画 ${topP.toFixed(2)}・体 ${top.toFixed(2)}、置き直し ${(100 * pull / n).toFixed(1)}%、倒れている ${(100 * down / n).toFixed(1)}%`); }
