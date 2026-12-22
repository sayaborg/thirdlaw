// 段階 6-1（武器の強さの確かめ）：3 作品の武器を実際に撃って、3 作品の「ふつうの敵」を何秒・何回の引き金で倒すかを測る。
//  node tools/ttk_table.js [的までの px（既定 100）]
//  的：止まって浮いている箱。ヴァルケンの敵メカ（耐久 72・当たり 32×80 px）、レイノスの敵の機体（2。0 を下回ると倒れるので 3）、レイノス2 の歩く機体（200・装甲の番号は既定の 4）。大きさはどれも 32×80 px にそろえる（光は通る長さで傷が決まる）
//  撃ち方：押し続ける武器は押し続け、押すたびの武器は 4 f おき、光は押し続ける（ヴァルケンの PUNCH は溜めのきく 36 f おき）。弾の数・込め直し・間は武器の決まりのまま
const S = require('../src/sim.js'), { play, frame } = require('../tests/world.js'), dist = +(process.argv[2] || 100), LIM = 60 * 20;
const FOE = { v: { hp: 72 }, l: { hp: 3 }, l2: { hp: 200, ar: 4 } };
const W = []; S.VWPN.name.forEach((n, k) => { for (const lv of [1, 3]) W.push(['v', n + ' L' + lv, () => { const a = S.valkenArms(); a.cur = k; a.lv[k] = lv; return a; }, k === 3 ? 36 : 0]); });
S.LWPN.name.forEach((n, id) => { if (n) W.push(['l', n, () => S.leynosArms([id]), 0]); }); for (const n in S.L2WPN) W.push(['l2', n, () => S.l2Arms([n]), S.L2WPN[n].hold || S.L2WPN[n].k === 'la' ? 0 : 4]);
const kill = (arms, tap, g) => { const w = play('t:flat'), m = w.m; w.ghost = 1; w.enemies.length = 0; m.wv = arms(); S.setGame(w, g); const aim = o => { const f = S.frame(m); frame(w, Object.assign({ mx: 0, aimX: m.x + 500, aimY: f.sho[1] }, o)); }; for (let f = 0; f < 60; f++) aim({});
  const near = /PUNCH/.test(S.kitOf(m).name(m.wv)) ? 30 : dist, mz = S.frame(m).muz, e = { type: 'fly', ext: 1, hp: FOE[g].hp, hp0: FOE[g].hp, ar: FOE[g].ar, hb: S.pxBoxes([32 * S.PXM, 80 * S.PXM], 1), x: mz[0] + (near + 16) * S.PXM, y: mz[1], ly: 1 }; w.enemies.push(e);
  let n = 0; for (let f = 0; f < LIM; f++) { const fire = tap ? f % tap < Math.min(2, tap / 2) : true; aim({ fire }); if (m.ev.includes('mg')) n++; if (e.hp <= 0) return (f / 60).toFixed(2); } return '—'; };
const one = process.argv[3]; console.log('的まで ' + dist + ' px（' + (dist * S.PXM).toFixed(0) + ' m）。倒すまでの秒\n\n| 作品 | 武器 | ヴァルケンの敵メカ | レイノスの機体 | レイノス2 の歩く機体 |\n|---|---|---|---|---|');
for (const [g, n, arms, tap] of W) if (!one || one === g) console.log(`| ${{ v: 'ヴァルケン', l: 'レイノス', l2: 'レイノス2' }[g]} | ${n} | ${['v', 'l', 'l2'].map(q => kill(arms, tap, q)).join(' | ')} |`);
