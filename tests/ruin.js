// やられた自機の壊れ方（検証 556.1。試作 602。sim.js の ruin）：ヴァルケンは 67 f 待って 1 度にばらばら、レイノスはすぐから 5 回で残骸が残る、レイノス2 はすぐから 12 f おきに 13 回で、体は 50 f で消える。爆発は 1 回ごとに、その時の体の所に出る（検証 560.1）。耐久が戻れば元の姿。node tests/ruin.js
const S = require('../src/sim.js'), GM = require('../src/game.js'), { play, frame } = require('./world.js'); let ng = 0;
for (const [id, n, at, last, gone, shed] of [['v:13', 1, 67, 67, 67, 1], ['l:2', 15, 0, 56, null, 0], ['l2:1', 13, 0, 144, 50, 0]]) { const w = play(id, { enter: false }), m = w.m; for (let f = 0; f < 60; f++) frame(w, {});
  const old = new Set(w.blasts), C = []; let g = null, s = 0, c0 = null; m.hp = 0;
  for (let f = 0; f < 180; f++) { frame(w, {}); m.hp = 0; if (c0 == null) c0 = m.downC; for (const b of w.blasts) if (!old.has(b) && Math.hypot(b.x - m.x, b.y - m.y) < 8) { old.add(b); C.push(b.c - c0); } if (g == null && m.gone) g = f; if (w.loose.some(o => o.shed && o.shed.of.self)) s = 1; }
  m.hp = m.hpMax; frame(w, {}); const ok = C.length === n && Math.abs(Math.min(...C) - at) <= 1 && Math.max(...C) === last && (gone == null ? g == null : Math.abs(g - gone) <= 2) && s === shed && !m.gone && m.downC == null;
  console.log((ok ? 'ok  ' : 'NG  ') + id + '：爆発 ' + C.length + ' つ（' + Math.min(...C) + '〜' + Math.max(...C) + ' f）、体が消えるのは ' + (g == null ? '無し' : g + ' f') + '、ばらばら ' + !!s); if (!ok) ng = 1; }
// 宙で倒れて落ちる間も、爆発は体に付いて来るか
for (const id of ['l:2', 'l2:1']) { const w = play(id, { enter: false }), m = w.m; for (let f = 0; f < 60; f++) frame(w, {}); m.y += 12; const old = new Set(w.blasts); let far = 0, fall = 0; const y0 = m.y; m.hp = 0; const px = S.GAME_U[w.game].px;
  for (let f = 0; f < 100; f++) { frame(w, {}); m.hp = 0; for (const b of w.blasts) if (!old.has(b)) { old.add(b); far = Math.max(far, Math.hypot(b.x - m.x, b.y - m.y) / px); } } fall = (y0 - m.y) / px;
  const ok = fall > 30 && far < 16; console.log((ok ? 'ok  ' : 'NG  ') + id + '：' + fall.toFixed(0) + ' px 落ちる間、出た爆発と体の離れは ' + far.toFixed(0) + ' px まで'); if (!ok) ng = 1; }
// 失敗の見せ方（検証 560・561。GAMES の欄 lose）：消え始める f・消えきる f・白いか・曲の替わる f。やられた時（dead）と、ほかの失敗（lost）
for (const [id, how, a0, b0, wh, song, c0] of [['v:13', 'dead', 67, 131, true, '', 67], ['v:11', 'lost', 0, 64, true, '', 0], ['l:2', 'dead', 194, 210, false, 'l_lose', 0], ['l:1', 'lost', 194, 210, false, 'l_lose', 0], ['l2:1', 'dead', 50, 210, false, '', 0], ['l2:4', 'lost', 50, 210, false, '', 0]]) {
  const w = play(id, { enter: false }), m = w.m, G = GM.STAGES[id], was = G.bgm(w); for (let f = 0; f < 60; f++) { frame(w, {}); m.hp = m.hpMax; } let a = null, b = null, c = null, white = null;
  for (let f = 0; f <= 212 && !(w.over && w.over.t > 210); f++) { if (how === 'dead') m.hp = 0; else { w.st.lost = '試し'; m.hp = m.hpMax; } frame(w, {}); const d = GM.dimOf(w), t = w.over.t; if (d > 0 && a == null) { a = t; white = GM.white(w); } if (d >= 255 && b == null) b = t; if (c == null && G.bgm(w) !== was) { c = t; if (G.bgm(w) !== song) c = -9; } }
  const ok = Math.abs(a - a0) <= 2 && b != null && Math.abs(b - b0) <= 2 && white === wh && c != null && Math.abs(c - c0) <= 2; console.log((ok ? 'ok  ' : 'NG  ') + id + '（' + (how === 'dead' ? 'やられた' : 'ほかの失敗') + '）：画面は ' + Math.round(a) + '〜' + Math.round(b) + ' f で' + (white ? '白く' : '黒く') + 'なる（決まり ' + a0 + '〜' + b0 + '）、曲は ' + (c == null ? '替わらない' : Math.round(c) + ' f で「' + (song || '止まる') + '」')); if (!ok) ng = 1; }
process.exit(ng);
