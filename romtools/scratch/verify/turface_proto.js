// 〔試作 475 まで用。477 で欄 nx・ny は無くなった〕試作：レイノスの建物の砲台が、付いている壁から決めた「撃つ側」（nx 右が＋・ny 上が＋）を、置く処理ごとに数える（検証 440 章）。原作は置く処理で決まる：CB1A 上、CB44 左、CB56 右、CB9E・CBAA 上、CC46 は $65AA
const { play } = require('../../../tests/world.js'), D = require('../../../assets/original/leynosdata.js').LEYNOS;
const WANT = { CB1A: '0,1', CB44: '-1,0', CB56: '1,0', CB9E: '0,1', CBAA: '0,1' };
for (const n of ['4b', '4c', '6b', '6c', '8c']) { let w; try { w = play('l:' + n, { enter: false }); } catch (e) { console.log(n, '始められない'); continue; } const s = w.st, C = {}, bad = [];
  for (const o of D[n].placed || []) { if (!WANT[o[2]]) continue; const x = s.X(o[0]), y = s.Y(o[1]), e = w.enemies.find(e => e.kind && Math.abs(e.x - x) < 1e-6 && Math.abs(e.y - y) < 1e-6); if (!e) { C[o[2] + ' 無い'] = (C[o[2] + ' 無い'] || 0) + 1; continue; }
    const k = o[2] + ' ' + e.nx + ',' + e.ny; C[k] = (C[k] || 0) + 1; if (e.nx + ',' + e.ny !== WANT[o[2]]) bad.push([o[0], o[1], o[2], e.nx + ',' + e.ny]); }
  console.log('l:' + n, JSON.stringify(C), '違う', bad.length, JSON.stringify(bad.slice(0, 12))); }
