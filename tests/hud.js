// 表示の言葉（検証 412 章。試作 450）：弾の残りと、自機への知らせ
const S = require('../src/sim.js'), rows = (k, w) => S.KITS[k].stock(w.m, w.m.wv, w).map(r => r.n + ' ' + r.t).join('　'); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + t); };
S.setWorld(S.G0); S.setSolids([[-1e4, 1e4, 0, -50]]); S.setEnemies([]);
const world = (g, wv) => { const w = S.newWorld(S.PSETS.player); S.setGame(w, g); w.m.wv = wv; S.fullHp(w, 100); return w; };
const run = (w, f, fire) => { for (let i = 0; i < f * 4; i++) S.step(w, { mx: 0, my: 0, aimX: w.m.x + 10, aimY: w.m.y, fire: !!fire }, 1 / 240); };
// レイノス2：銃は撃つと弾倉が減り、尽きると予備が 1 つ減って込め直しと出る
{ const w = world('l2', S.l2Arms(['MG-120', 'MSL.45-A', 'S-COBRA'])), hud = () => rows('l2', w), q = S.L2WPN['MG-120']; const h0 = hud(); say(h0.includes(' ' + q.mag + '/' + q.mag + ' 予備 ' + q.res) && !h0.includes('込め直し'), '始め：' + h0);
  let t = 0; while (!hud().includes('込め直し') && t < 600) { run(w, 1, 1); t++; } say(t < 600 && hud().includes(' 予備 ' + (q.res - 1)), t + ' f 撃つ：' + hud());
  run(w, q.rel + 2, 0); say(!hud().includes('込め直し'), '待つと消える：' + hud());
  say(hud().includes('MSL.45-A 12/12　') && hud().includes('S-COBRA この機体では使えない'), '手に持たない武器は後ろに並ぶ（予備は無い。砲の無い機体の S-COBRA は使えない）：' + hud()); }
// レイノス：込め直せる銃だけ、尽きると込め直しと出る
{ const w = world('l', S.leynosArms([1, 3])), hud = () => rows('l', w); say(hud().includes(' 20/20'), '始め：' + hud()); let t = 0; while (!hud().includes('込め直し') && t < 600) { run(w, 1, 1); t++; } say(t < 600, t + ' f 撃つ：' + hud()); }
// 耐久が少ない知らせ：原作の値の境（ヴァルケン 64/256、レイノス 7/16、レイノス2 12/64）
// 知らせの文（src/note.js。検証 302.3・464.2・465.3・466.3。試作 512）。原作の文の表は node では読まないので、こちらで書いた文で見る
const N = require('../src/note.js'), { play, frame, GM } = require('./world.js'), text = w => (N.shown(w) || { t: '' }).t, tick = w => { w.t += 1 / 60; N.step(w); };
for (const [g, n, d] of [['v', 63, 256], ['l', 7, 16], ['l2', 12, 64]]) { const at = k => { const w = world(g, null); S.fullHp(w, d); w.m.hp *= k / d; let s = ''; for (let f = 0; f < 256; f++) { tick(w); s = s || text(w); } return s.trim(); }, a = at(n), b = at(n + 1); say(a === '耐久が少ない' && b === '', g + '：' + n + '/' + d + ' で「' + a + '」、' + (n + 1) + '/' + d + ' で「' + b + '」'); }
{ const w = world('l2', null), m = w.m; m.hp = 1; tick(w); const a = text(w); const e = { hp: 1, alert: 1 }; w.enemies.push(e); tick(w); const b = text(w); e.hp = 0; let n = 0; while (text(w) === b && n < 99) { tick(w); n++; } const c = text(w); m.hot = 1; tick(w); const d = text(w); m.jump = 1; tick(w); const h = text(w);
  say(a === '耐久が少ない' && b === '誘導弾が来る' && n === 28 && c === a && d === a && h === '噴射が過熱', '新しい文が前の文を置きかえる：' + [a, b, c, d, h].join(' → ') + '（誘導弾の文は、無くなってから ' + n + ' f。原作 28）'); }
{ const len = t => { const w = world('v', null); N.ROWS.v.zz = { t }; S.note(w, 'zz'); let n = 0; while (w.note) { tick(w); n++; } delete N.ROWS.v.zz; return n; }, L = [12, 20, 22, 32].map(k => len('あ'.repeat(k))); say(L.join() === '181,253,271,361', '流れる文の長さ：12・20・22・32 字で ' + L.join('・') + ' f（原作 181・253・271・361）'); }
{ // レイノス2 の計器の文（試作 518。原作の値は検証 302.2 と l2lowpow.py）：傷の文は戻りを待つ間（64・112 f）、力の文は 64 目盛りの棒が境まで減った時
  const w = play('l2:1'), m = w.m, len = c => { w.note = null; S.loseJ(w, m.hpMax * 0.05); w.hurtCrit = c; w.hurtF = S.clockOf(w); let n = 0; const id = c ? 'crit' : 'hit'; for (let f = 0; f < 140; f++) { tick(w); if (w.note && w.note.id === id) n++; } return n; }, L = [len(0), len(1)], got = [];
  for (const p of [650, 480, 400, 330, 320, 165, 160, 130, 120, 100, 72, 60, 50, 40, 25, 10, 650, 480]) { m.wv.pow = p; w.note = null; tick(w); got.push(w.note ? text(w).trim() : '－'); }
  say(L.every((n, i) => Math.abs(n - [64, 112][i]) <= 2) && got.join('/') === ['－', '力の残り　75%', '－', '力の残り　50%', '－', '力の残り　25%', '－', '力が少ない', '－', '力が少ない', '力が少ない', '力が少ない', '－', '力が少ない', '－', '－', '－', '力の残り　75%'].join('/'), 'レイノス2 の文：傷 ' + L.join('・') + ' f（原作 62・110）、力 ' + got.join('・')); }
{ const w = play('v:0'), at = []; let was = null; for (let f = 1; f < 800; f++) { frame(w, {}); w.m.hp = w.m.hpMax; if (w.note && w.note.id !== was) at.push([w.note.id, f]); was = w.note && w.note.id; } say(at.join('/') === 'land,1/luck,583', 'ステージ1 の始まり：' + at.join('・') + ' f（原作 0・583）'); }
{ const w = world('v', S.valkenArms({ cur: 2, lv: [1, 0, 1, 1, 0], p: [4, 3, 4, 5, 5] })), a = w.m.wv; a.ms = 0; run(w, 20, 1); const x = text(w), k = w.note.t; w.note = null; run(w, 20, 1); const y = w.note; a.cur = 0; run(w, 60, 0); a.cur = 2; run(w, 60, 1); say(x.trim() === 'ミサイルが無い' && !y && w.note && w.note.id === 'dry', '残りの無いミサイルを撃つと「' + x.trim() + '」。持ちかえるまで 1 回だけ'); }
{ const w = world('v', S.valkenArms({ cur: 0, lv: [1, 0, 0, 1, 0], p: [2, 3, 4, 5, 5] })), got = k => { S.armsPick(w, k); return w.note.id + (w.note.arg || ''); }, r = [got('H'), got('P'), got('P'), got(1)]; say(r.join() === 'chipH,chipP,power,arm' + S.VWPN.name[1], '箱を取った文：' + r.join('・')); }
{ const w = world('l2', S.l2Arms(['MSL.45-A'])), q = w.m.wv.ws['MSL.45-A']; q.mag = q.res = 0; run(w, 4, 1); say(text(w) === '弾が無い', 'レイノス2：弾の無い武器を撃つと「' + text(w) + '」'); }
{ const w = play('v:5', { enter: false }), at = []; w.ghost = 1; let was = null; for (let f = 1; f < 3700 && !w.st.landT && !w.st.next && at.length < 2; f++) { frame(w, {}); const q = w.note; if (q && q.id === 'heat' && q !== was) at.push(w.st.clock); was = q; } say(at.length > 0 && at[0] === 3072 && (at[1] == null || at[1] === 3584), '場面 5：温度の警告は時計 ' + at.join('・') + '（原作 3072・3584）'); }
{ const w = play('v:8', { enter: false }), at = []; w.ghost = 1; let was = null; for (let f = 1; f < 3700 && !w.st.next; f++) { frame(w, {}); const q = w.note; if (q && q !== was) at.push(q.id + f); was = q; } say(at.join() === 'up3901,up61801,up123001,high3601', '場面 8：高さの知らせ ' + at.join('・') + '（原作 901・1801・3001・3601）'); }
{ const w = play('l:5', { enter: false }), hud = () => GM.STAGES['l:5'].mod.hud(w).pos; frame(w, {}); const a = hud(); const e = { type: 'lysuit', x: w.m.x + 50, y: w.m.y, hp: 0 }; S.felled(w, e); const b = hud(); w.downs = 120; say(!a.includes('倒した数') && b.includes('倒した数 1　') && hud().includes('倒した数 99'), 'レイノス 5 面目：倒した数は 0 の間は出ず、1 で「倒した数 1」、99 で止まる'); }
process.exit(bad ? 1 : 0);
