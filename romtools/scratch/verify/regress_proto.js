// 試作の 2 つの版で、遊びに関わる数値が変わっていないかを比べるための一覧を出す（検証 492 章）。使い方：[ROOT=前の版の根] node regress_proto.js arms | foes [f 数]　→ 2 つの出力を diff する
//  arms：3 作品の全部の武器（ヴァルケンは 5 種類 × レベル 1〜3）を 1200 f 撃ち続け、自分の弾の数・始めの 12 発の f・1 発の傷（J）と運動量・始めの速さを出す。撃ち終わりの一式の残りも
//  SEED=f：始めに何もせず待つ f（乱数と拍子をずらし、版の中のばらつきを見る）
//  foes：全部の面で、出た敵・味方・物を、種類ごとの数と始めの耐久の並びで出す。自機は見えない手で右下へ流す（どの版でも同じ動き）
const ROOT = require('path').resolve(process.env.ROOT || __dirname + '/../../..'), A = require(ROOT + '/src/sim.js'), { play, frame, GM } = require(ROOT + '/tests/world.js'), N = +process.argv[3] || 1200, r = (v, n = 3) => typeof v === 'number' && isFinite(v) ? +v.toPrecision(n) : v;
function fire(name, stage, prep) { const w = play(stage, { enter: false }), m = w.m; prep(m); const seen = new WeakSet(w.shots), born = [], kinds = {}; w.enemies.length = 0;
  for (let f = 0; f < N; f++) { m.hp = m.hpMax; w.enemies.length = 0; frame(w, { fire: true, firePressed: f === 0, aimX: m.x + 30, aimY: m.y, ax: m.x + 30, ay: m.y });
    for (const q of w.shots) { if (seen.has(q) || !(q.own || q.mine)) continue; seen.add(q); born.push(f); const k = JSON.stringify(Object.fromEntries(Object.entries(q).filter(([k, v]) => typeof v === 'number' && /^(dmg|J|p|pw|hr|ar|life|kE|e)$/.test(k)).map(([k, v]) => [k, r(v)]))); kinds[k] = (kinds[k] || 0) + 1; } }
  const a = m.wv; console.log(name, '弾', born.length, '始め', born.slice(0, 12).join(' '), '弾の値', JSON.stringify(kinds), '残り', JSON.stringify(a.ws ? Object.fromEntries(Object.entries(a.ws).map(([k, v]) => [k, [v.mag, v.res]])) : [a.mag, a.ms, a.np, a.n, r(a.la)])); }
if (process.argv[2] === 'arms') {
  A.VWPN.name.forEach((n, k) => { for (const L of [1, 2, 3]) fire('v ' + n + ' L' + L, 'v:10', m => { const a = m.wv; a.lv = [1, 1, 1, 1, 1]; a.lv[k] = L; a.cur = a.use = k; }); });
  A.LWPN.name.forEach((n, k) => { if (k) fire('l ' + n, 'l:1', m => { m.wv = A.leynosArms([k]); }); });
  for (const n of Object.keys(A.L2WPN)) if (A.L2WPN[n] && A.L2WPN[n].mag != null) fire('l2 ' + n, 'l2:1', m => { m.wv = A.l2Arms([n]); });
} else for (const id of Object.keys(GM.STAGES)) { if (id[0] === 't') continue; let w; try { w = play(id, { enter: false }); } catch (e) { console.log(id, '×', e.message); continue; } const seen = new WeakSet(), C = {}; w.ghost = true; for (let f = 0; f < (+process.env.SEED || 0); f++) frame(w, {});
  for (let f = 0; f < N; f++) { const m = w.m; m.hp = 1e12; const dx = 3 * .14, dy = Math.sin(f / 200) * .2; m.x += dx; m.y += dy; for (const q of m.feet) { q.x += dx; q.y += dy; } m.vx = m.vy = 0; w.sides = w.sideS = null; try { frame(w, {}); } catch (e) { console.log(id, f, '例外', e.message); break; }
    for (const e of new Set([...w.enemies, ...(w.st && w.st.act || [])])) { if (seen.has(e)) continue; seen.add(e); const k = e.type + ':' + (e.h ?? e.k7 ?? e.k ?? ''), q = C[k] = C[k] || { n: 0, hp: new Set() }; q.n++; q.hp.add(r(e.hp0 ?? e.hp, 4)); } }
  for (const k of Object.keys(C).sort()) console.log(id, k, '数', C[k].n, '耐久', [...C[k].hp].join('/')); }
