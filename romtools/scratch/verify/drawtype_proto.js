// 検証 586：585 章の形（型ごとの描き方 DRAW が、物の絵の欄 art より先に引かれる）が、ほかの型にも無いかを見る。全部の面を動かし、DRAW にある型の物が持つ絵の欄を数える。 node drawtype_proto.js [f 数]
const fs = require('fs'), S = require('../../../src/sim.js'), GM = require('../../../src/game.js'), { play, frame } = require('../../../tests/world.js');
const src = fs.readFileSync(__dirname + '/../../../src/page.html', 'utf8'), i = src.indexOf('const DRAW'), body = src.slice(i, src.indexOf('const drawEnemy', i) > 0 ? src.indexOf('const drawEnemy', i) : i + 20000);
const T = [...body.matchAll(/^\s{4,8}([A-Za-z_]\w*): /gm)].map(m => m[1]), N = +(process.argv[2] || 1500), seen = {};
for (const id of Object.keys(GM.STAGES).filter(k => !/^t:/.test(k))) { const w = play(id, { enter: false }); for (let f = 0; f < N; f++) { w.m.hp = w.m.hpMax || w.m.hp; frame(w, { right: f % 240 < 180, jump: f % 90 < 25 }); if (f % 10 === 0) for (const e of w.enemies.concat(w.deco || [])) if (T.includes(e.type)) { const k = e.type + ' art=' + e.art + ' vart=' + e.vart + ' name=' + (e.name || ''); (seen[k] = seen[k] || new Set()).add(id); } } }
console.log(T.length, T.join(' ')); for (const k in seen) console.log(k, [...seen[k]].join(','));
