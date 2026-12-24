// 検証 575：レイノス・レイノス2 の面だけを動かし、①種類の表 KINDS の行のどの欄が、どの作品の物に読まれたか ②sim.js の「ヴァルケンの値（PXM・VWPN・V で始まる表）を使う行」のうち、実行された関数はどれか、を並べる。
// 使い方：node romtools/scratch/verify/gameleak_proto.js [面 …]（省くと l と l2 の全部）
const insp = require('inspector'), S = new insp.Session(), fs = require('fs'); S.connect(); const post = (m, p) => { let r; S.post(m, p, (e, q) => { if (e) throw e; r = q; }); return r; };
const A = require('../../../src/sim.js'), GM = require('../../../src/game.js'), { play, frame, put } = require('../../../tests/world.js');
let on = ''; const seen = {};
for (const [k, row] of Object.entries(A.KINDS)) for (const f of Object.keys(row)) { const v = row[f]; Object.defineProperty(row, f, { get() { if (on) { const L = new Error().stack.split('\n').slice(2, 4).map(q => (q.match(/at (?:Object\.)?([^ ]+) .*?([^/]+):(\d+):\d+/) || []).slice(1).join(':')).join('<'); const id = k + '.' + f + ' ' + L; (seen[id] = seen[id] || new Set()).add(on); } return v; }, enumerable: true }); }
post('Profiler.enable'); post('Profiler.startPreciseCoverage', { callCount: true, detailed: true });
const ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(GM.STAGES).filter(q => /^l2?:/.test(q)); const worlds = ids.map(id => [id, play(id, { enter: false })]);
post('Profiler.takePreciseCoverage');
for (const [id, w] of worlds) { on = id.split(':')[0]; const s = w.st, age = new Map(); if (w.game) A.setGame ? A.setGame(w, w.game) : 0;
  for (let f = 0; f < 2400; f++) { w.m.hp = w.m.hpMax; if (s) s.lost = null; if (s && s.W && f % 60 === 59) try { put(w, s.X((f * 6) % s.W), s.Y(200 + (f / 60 % 5 | 0) * 80)); } catch (e) {}
    try { frame(w, { mx: f % 200 < 120 ? 1 : 0, fire: f % 40 < 20, aimX: w.m.x + 30, aimY: w.m.y + 5, jump: f % 170 < 30 }); } catch (e) { console.log(id, f, e.message); break; }
    for (const e of w.enemies.concat(s && s.act || [])) if (e.hp > 0 && !e.ally) { const a = (age.get(e) || 0) + 1; age.set(e, a); if (a === 200) { e.hp = 0; try { A.felled(w, e); } catch (q) {} } } } }
on = ''; const cov = post('Profiler.takePreciseCoverage').result.find(q => /src\/sim\.js$/.test(q.url)), src = fs.readFileSync(require.resolve('../../../src/sim.js'), 'utf8');
console.log('① KINDS の欄を読んだ所（作品）'); for (const [k, v] of Object.entries(seen).sort()) console.log('  ' + k + ' … ' + [...v].join(','));
const un = []; for (const fn of cov.functions) for (const r of fn.ranges) un.push([r.startOffset, r.endOffset, r.count]); const count = at => { let b = null; for (const r of un) if (r[0] <= at && at < r[1] && (!b || r[1] - r[0] <= b[1] - b[0])) b = r; return b ? b[2] : 0; };
console.log('② 実行された、ヴァルケンの値を使う行'); const lines = {}; for (const m of src.matchAll(/\b(PXM|VWPN|VAIM|VLAND|VCAR|VBL|VPTS|ITEM|NEAR|GUN_SEE|MG|e7d3|vAim|vMuz|VDIE)\b/g)) { const ls = src.lastIndexOf('\n', m.index) + 1, txt = src.slice(ls, src.indexOf('\n', m.index)); if (/^\s*\/\//.test(txt) || /\/\/.*$/.test(src.slice(ls, m.index))) continue; if (count(m.index) > 0) { const n = src.slice(0, m.index).split('\n').length; (lines[n] = lines[n] || [new Set(), 0, txt])[0].add(m[1]); lines[n][1] = Math.max(lines[n][1], count(m.index)); } }
for (const [n, [q, c, t]] of Object.entries(lines)) console.log('  ' + n + ' ' + [...q].join(',') + ' ×' + c + ' ' + t.trim().slice(0, 150));
