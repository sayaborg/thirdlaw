// 試作で、面を自動の操縦（tools/playthrough.js）で動かす間に置かれた飾り（sim.js の fleck）を、絵の名前ごとに数える（検証 505）。使い方：node fleckcount_proto.js v:7 [上限 f]
const S = require('../../../src/sim.js'), C = {}, f0 = S.fleck; S.fleck = (w, pic, ...a) => { C[pic] = (C[pic] || 0) + 1; return f0(w, pic, ...a); };
process.on('exit', () => console.log(process.argv[2], '飾り', JSON.stringify(C)));
require('../../../tools/playthrough.js');
