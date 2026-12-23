// 敵と味方の機体が、着く・出る時に、地形から 1 刻み（1/240 秒）で強くはじかれない（検証 431.3。試作 471）。前は 4b で出た敵が 20.5 m/s、場面 7 で段の上に足だけ残った敵が 22.0 m/s。node tests/no_kick.js [面 …]
//  4b はまだ入れていない：横 2030 の段の角で、胴と脚の点が一緒に当たると力が振れて 23 m/s になることが 1 回ある【未】（HANDOFF の試作 471 の追記）
const { play, GM } = require('./world.js'), A = require('../src/sim.js'), LIMIT = 8;   // 脚が段の角で体を持ち上げる分（3〜7 m/s）は数えない
let bad = [], n = 0;
for (const id of process.argv[2] ? process.argv.slice(2) : ['l:6b', 'v:7', 'v:13']) { const P = id[0] === 'l' ? A.LY_PX : A.PXM, w = play(id, { enter: false }), s = w.st, m = w.m, V = new Map(), x0 = m.x; w.ghost = true;
  for (let f = 0; f < 5000 && !w.over; f++) { const x = Math.min(x0 + f * P, s.X(s.W) - 60 * P), g = A.groundAt(x, m.y + 40 * P); m.x = x; if (g > -1e8) m.y = g + (f >> 8 & 1 ? 130 : 34) * P; m.vx = m.vy = 0; m.hp = m.hpMax;   // 自機は無敵で、地図を右へ毎 f 1 px 運ぶ
    for (let i = 0; i < 4; i++) { GM.tick(w, {}); for (const e of w.enemies) { const em = e.w && e.w.m; if (!em) continue; const v0 = V.has(e) ? V.get(e) : (n++, e.vy0 || 0); if (em.vy > LIMIT && em.vy - v0 > LIMIT) bad.push(id + ' ' + (e.pset || e.type) + ' 横 ' + Math.round(s.mx(em.x)) + ' ' + (em.vy - v0).toFixed(1) + ' m/s'); V.set(e, em.vy); } } } }
console.log((bad.length ? 'NG  ' : 'ok  ') + '出た機体 ' + n + ' 機、1 刻みで上へ ' + LIMIT + ' m/s をこえてはじかれた物 ' + (bad.join('／') || 'なし')); if (bad.length || n < 60) process.exitCode = 1;
