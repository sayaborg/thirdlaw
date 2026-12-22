// すり抜け足場（設計の見直し 73）：上から来た機体は、倒れていても、脚が畳まれていても支える。下からは通り抜け、途中で落ちれば下へ戻る。下＋ジャンプで降りられる。node tests/thin_floor.js
const S = require('../src/sim.js'), DT = 1 / 240; let bad = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) { bad++; process.exitCode = 1; } };
let r = 1; const R = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x80000000;
for (const k of ['valken', 'leynos', 'l2']) {
  // 1. 低い天井の下で跳び続ける（頭を打って脚が畳まれたり、倒れたりする）
  let thru = 0; const N = 60; for (let q = 0; q < N; q++) { r = q * 7919 + 1; S.setSolids([[-1e4, 1e4, 0, -1, 1], [-1e4, 1e4, 20 + R() * 6, 12 + R() * 3], [-1e4, 1e4, -30, -50]]); const w = S.newWorld(S.PSETS[k]), m = w.m;
    for (let i = 0; i < 8 / DT; i++) { const t = i % 480; S.step(w, { mx: 0.6 * (q % 3 - 1), jump: t < 30 + (q * 7) % 200, jumpPressed: t === 0, aimX: m.x + 20, aimY: m.y }, DT); if (m.y < -3) { thru++; break; } } }
  say(thru === 0, `${k}：低い天井の下で跳ぶ ${N} 通りのうち、足場を抜けて落ちた ${thru}`);
  // 2. 足場の 1〜14 m 下から噴いて昇り、噴くのをやめる：胴の途中で引っかからない（止まったら、足場の上か下の床に足で立っている）
  let hang = 0, up = 0; for (let q = 0; q < N; q++) { const H = 8 + q * 0.2; S.setSolids([[-1e4, 1e4, H, H - 1, 1], [-1e4, 1e4, 0, -50]]); const w = S.newWorld(S.PSETS[k]), m = w.m, n = 40 + (q * 37) % 200;
    for (let i = 0; i < 12 / DT; i++) S.step(w, { mx: 0, jump: i >= 240 && i < 240 + n, jumpPressed: i === 240, aimX: m.x + 20, aimY: m.y }, DT);
    const f = Math.min(m.feet[0].y, m.feet[1].y); if (!m.feet.every(g => g.st === 'ST') || Math.min(Math.abs(f), Math.abs(f - H)) > 0.1) hang++; else if (f > 1) up++; }
  say(hang === 0 && up > 0 && up < N, `${k}：下から昇る ${N} 通り：上に立った ${up}・下へ戻った ${N - up - hang}・途中で止まった ${hang}`);
  // 3. 下＋ジャンプで降りる
  { S.setSolids([[-1e4, 1e4, 0, -1, 1], [-1e4, 1e4, -30, -50]]); const w = S.newWorld(S.PSETS[k]), m = w.m; for (let i = 0; i < 6 / DT; i++) S.step(w, { mx: 0, crouch: i >= 240 && i < 300, jump: i >= 280 && i < 300, jumpPressed: i === 280, aimX: m.x + 20, aimY: m.y }, DT); const f = Math.min(m.feet[0].y, m.feet[1].y); say(Math.abs(f + 30) < 0.1, `${k}：下＋ジャンプで降りる：足は ${f.toFixed(1)} m（下の床 −30）`); } }
S.setSolids([[-1e6, 1e6, 0, -50]]); console.log(bad ? 'NG' : 'ok');
