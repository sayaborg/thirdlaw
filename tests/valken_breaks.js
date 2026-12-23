// ヴァルケン：壊すと地図のますが書きかわる物（検証 371.1・407 章。試作 443）。node tests/valken_breaks.js
const S = require('../src/sim.js'), D = require('../src/data.js'), { play, put, frame } = require('./world.js');
const say = (ok, t) => { console.log((ok ? '✓ ' : '✗ ') + t); if (!ok) process.exitCode = 1; };
const solid = (s, x, y) => S.solidAt(s.X(x), s.Y(y)) || S.thinAt(s.X(x), s.Y(y)) ? 1 : 0;
// 物 e を倒して、書きかえが終わるまで進める
const fell = (w, e) => { e.hp = 0; S.felled(w, e); let f = 0; for (; f < 400 && w.st.jobs.length; f++) { w.m.hp = w.m.hpMax; frame(w, {}); } return f; };
{ // ステージ1：足場の上の砲台 9 台（副番号 4）を壊すと、足場に 48 px の穴。ほかの 28 台は絵だけ
  const w = play('v:0', { enter: false }), s = w.st; w.ghost = 1; const G = w.enemies.filter(e => e.type === 'turret'), hole = []; let n = 0, bad = 0, f = 0;
  for (const e of G) { const rows = e.brk[0].rows.filter(c => c[3]), a = rows.map(c => solid(s, c[0] + 8, c[1])), before = s.cur, p0 = s.patches.length; f = Math.max(f, fell(w, e)); const b = rows.map(c => solid(s, c[0] + 8, c[1]));
    if (s.patches.length - p0 !== e.brk[0].rows.length) bad++; if (rows.length) { hole.push(Math.round(s.mx(e.x))); if (a.join('') !== '111' || b.join('') !== '000') bad++; } else { n++; if (s.cur !== before) bad++; } }
  say(!bad && hole.join() === '2568,3064,3192,3608,3816,4312,4600,5016,5176' && n === 28, 'ステージ1：足場に穴が空く砲台 ' + hole.length + ' 台（横 ' + hole.join('・') + '）、絵だけが替わる砲台 ' + n + ' 台、長くて ' + f + ' f'); }
{ // 場面 7：樽は 15 ます（いちばん下の段は床の絵になる）。砲は絵だけ
  const s0 = D.VSCENES[7], n = { b: 0, g: 0 }; let ok = true; for (const [i, r] of Object.entries(s0.brk)) { const k = s0.objs[i][0], c = r.filter(q => q[3]).length; n[k ? 'g' : 'b']++; if (k ? r.length !== 4 || c : r.length !== 15 || c !== 15) ok = false; }
  say(ok && n.b === 18 && n.g === 8, '場面 7：樽 ' + n.b + ' 本はどれも 15 ますの当たりが消える。砲 ' + n.g + ' 門は絵だけ'); }
{ // 場面 11：砲台 9 個は 4 ますの絵だけ
  const w = play('v:11', { enter: false }), s = w.st, before = s.cur, G = w.enemies.filter(e => e.type === 'v11bat'); for (const e of G) fell(w, e); say(G.length === 9 && s.patches.length === 36 && s.cur === before, '場面 11：壊せる砲台 ' + G.length + ' 個、書きかわる絵 ' + s.patches.length + ' ます、当たりは変わらない'); }
