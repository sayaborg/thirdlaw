// 試作で、面を自動の操縦（tools/playthrough.js）で動かす間に置かれた飾り（世界の並び w.loose）を、絵の名前ごとに数える（検証 505・506）。使い方：node fleckcount_proto.js v:7 [上限 f]
//  505 では sim.js の fleck を外から包んだので、sim.js の中から出る物（薬莢 l2case・かけら l2chunk）が数に入らなかった。506 で w.loose を毎拍見る形に直した。絵の名前の無い物（壊れた機体など）は「他」
const GM = require('../../../src/game.js'), C = {}, seen = new WeakSet(), t0 = GM.tick;
GM.tick = (w, i) => { const r = t0(w, i); for (const k of w.loose || []) if (!seen.has(k)) { seen.add(k); C[k.pic || '他'] = (C[k.pic || '他'] || 0) + 1; } return r; };
process.on('exit', () => console.log(process.argv[2], '飾り', JSON.stringify(C)));
require('../../../tools/playthrough.js');
