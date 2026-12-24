// 試作：レイノスの跳ねる敵（$3060）が、出てから居なくなるまでの f と、去った側を、種を替えて数える（検証 630 章。実機は ly5lots.py：1038 f で右）。撃たれず、自機は動かない
// 使い方：node lyhoplife_proto.js [種の数 12] [面 l:5] [種類 lyhop]。環境変数 SRC＝別の版の置き場（src と tests と assets がある所）
const R = process.env.SRC || require('path').resolve(__dirname, '../../..'), { play, frame, put } = require(R + '/tests/world.js'), N = +process.argv[2] || 12, id = process.argv[3] || 'l:5', out = [], TY = process.argv[4] || 'lyhop';
for (let z = 1; z <= N; z++) { const w = play(id, { enter: false }), s = w.st, m = w.m; s.seed = z * 7919; if (s.luck) s.luck.seed = z * 7919; if (s.wait) put(w, s.wait.x, m.y); const born = new Map();
  for (let f = 0; f < 5000 && out.length < z * 4; f++) { m.hp = m.hpMax; frame(w, {}); for (const e of w.enemies) if (e.type === TY) { if (!born.has(e)) born.set(e, [f, 0]); if (e.hp > 0) e.hp = Math.max(e.hp, e.hp0 || 0); born.get(e)[1] = Math.round(s.mx(e.x) - s.camL); }
    for (const [e, b] of born) if (!w.enemies.includes(e) || e.gone) { born.delete(e); out.push([f - b[0], b[1]]); } } }
out.sort((a, b) => a[0] - b[0]); const q = p => out.length ? out[Math.min(out.length - 1, Math.floor(out.length * p))][0] : '-';
console.log(id, '機', out.length, '居た f 小', q(0), '4 分の 1', q(.25), '中央', q(.5), '4 分の 3', q(.75), '大', q(1), '左へ出た', out.filter(o => o[1] < 100).length, '右へ', out.filter(o => o[1] > 220).length);
