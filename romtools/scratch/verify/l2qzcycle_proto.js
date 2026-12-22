// 試作で任務 7 の QZ の部品の銃が、1 組に何回撃つか・組の始まりの間・1 組目の始まりを数える（検証 379 章。実機は l2qzcycle.py・l2qzshots.py）
const S = require('../../../src/sim.js'), VS = require('../../../src/vscene.js'), { play } = require('../../../tests/world.js');
const w = play('l2:7'), s = w.st, m = w.m, L = {}, seen = new Set(); w.ghost = 1; let t0 = null;
for (let i = 0; i < 2600; i++) { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 60); VS.cam(w); VS.step(w, 1 / 60); m.hp = m.hpMax; if (!s.qzp || !s.qzp.length) continue; if (t0 == null) t0 = i;
  const c = {}; for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); const r = q.rec || '?'; c[r] = (c[r] || 0) + 1; } for (const e of s.act) if (e.h === 'msl' && !seen.has(e)) { seen.add(e); c.msl = (c.msl || 0) + 1; }
  for (const r in c) (L[r] = L[r] || []).push(i - t0); }
const G = { '060393E4': 40, msl: 40, '06039434': 40, '060393F8': 100, '0603940C': 100, '06039420': 40 };
console.log('難しさ', s.gl, '部品が出た f', t0); for (const r in L) { const g = G[r] || 40, B = []; for (const f of L[r]) { const b = B[B.length - 1]; if (b && f - b[b.length - 1] < g) b.push(f); else B.push([f]); } console.log(' ', r, B.slice(0, 6).map(b => '始め ' + b[0] + ' 撃った f ' + b.length + ' 間 ' + [...new Set(b.slice(1).map((v, i) => v - b[i]))].slice(0, 6)).join(' ／ ')); }
