// 検証 349：試作で、原作なら消えている所（物の居られる箱の外）にいる敵が、居つづけ・撃っているか。
//  使い方：node romtools/scratch/verify/offscreen_proto.js [面 ...]   （右へ歩き、ときどき跳ぶ。自機は倒れない）
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js');
const BOX = { v: [-48, 304, -32, 272], l: [-48, 368, -288, 464] };   // 原作の箱（画面の px）：ヴァルケン $83:9660・9670、レイノス $BBC4
const L = process.argv.slice(2).length ? process.argv.slice(2) : ['v:1', 'v:3', 'v:7', 'v:10', 'v:12', 'v:13', 'l:1', 'l:2', 'l:3', 'l:4a', 'l:5', 'l:6a', 'l:7a', 'l:7b', 'l:8a'];
for (const st of L) { let w; try { w = W.play(st, { enter: false }); } catch (e) { console.log(st, String(e).slice(0, 80)); continue; }
  const u = S.gameUnits(w.game), B = BOX[w.game], T = {}, seen = new Set(); let born = 0;
  for (let f = 0; f < 60 * 60; f++) { w.m.hp = 1e12;
    try { W.frame(w, { mx: f % 600 < 450 ? 1 : 0, my: 0, jump: f % 90 < 10, jumpPressed: f % 90 === 0, fire: false, aimX: null, aimY: null }); } catch (e) { console.log(st, 'f', f, String(e).slice(0, 90)); break; }
    const v = S.viewOf(w); if (!v) break;
    const at = q => [(q.x - v[0]) / u.px, (v[3] - q.y) / u.px], out = q => { const [x, y] = at(q); return x < B[0] || x >= B[1] || y < B[2] || y >= B[3]; };
    for (const e of w.enemies) if (e.hp > 0) { const k = e.k != null && typeof e.k !== 'object' ? e.type + '/' + e.k : e.type, t = T[k] = T[k] || { 居た: 0, 外: 0, 遠: 0 }; t.居た++; if (out(e)) { t.外++; const [x, y] = at(e); t.遠 = Math.max(t.遠, Math.round(Math.max(B[0] - x, x - B[1], B[2] - y, y - B[3]))); } }
    for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); born++; if (out(q)) { const [x, y] = at(q); let b = null, d = 1e9; for (const e of w.enemies) { const r = Math.hypot(e.x - q.x, e.y - q.y); if (r < d) { d = r; b = e; } } const k = '弾 ' + (b ? b.type : '?') + (q.box === null ? '（消えない弾）' : ''); T[k] = (T[k] || 0) + 1; } } }
  console.log(st, '敵の弾', born, JSON.stringify(Object.fromEntries(Object.entries(T).filter(([k, t]) => typeof t === 'number' || t.外)))); }
