// 自機の弾で壊せる物は、得点（ヴァルケン・レイノス2）と装甲の番号（レイノス2）を持つか（検証 587.4 の 4・588.2）。全部の面を歩いて（world.js の roam）、出た物を見る。
//  得点の欄 pts が無い物が出たら、原作でその物が得点を足すかを見る：足すなら点の表に行を書く。足さないと確かめた物だけを、わけを添えて下の表に足す。装甲の番号の無い物は、いつも誤り
//  レイノスの面は、試作が得点を持たないので見ない。ガンハザードの面も、原作の点は経験値で、試作は育成を持たない（段は出撃前に選ぶ）ので見ない
const S = require('../src/sim.js'), { roam, GM } = require('./world.js');
const WHY = {
  'v brock': 'ステージ2 のボスの岩（$82:B1F8 は数えだけで、得点 0。検証 338・362）',
  'v bpod': 'ステージ2 のボスのポッド（得点 0。実）',
  'v suit v88': '場面 6 の一騎打ちの相手（倒れずに飛び去る。得点なし。検証 361）',
  'v v11boss': '場面 11 の飛ぶボス（得点は入らない。検証 577.2）',
  'l2 l2part': 'レイノス2 の R15・R18 の部品（壊れても点と量を足す命令 $06032764 が無い。検証 586）',
  'l2 l2qzc r23c': 'QZ の体の絵を持つ物体 99（点と量を足すのは芯 100 と砲 12 個だけ。検証 586.2）',
};
const seen = {}, bare = {}; let ng = 0;
const add = (T, k, id) => (T[k] = T[k] || new Set()).add(id), say = (T, k) => k + '（' + [...T[k]].join('・') + '）';
for (const id of Object.keys(GM.STAGES)) { const g = GM.STAGES[id].game; if (id[0] === 't' || 'lg'.includes(g) || GM.STAGES[id].has === false) continue;
  roam(id, w => { for (const e of w.enemies) { if (e.hard || e.ally || e.pass || !(e.hp > 0) || S.isThru(e)) continue;
    const k = [g, e.type, e.h, e.pset].filter(x => x).join(' '); if (e.pts == null) add(seen, k, id); if (w.armOf && !w.armOf(e)) add(bare, k, id); } }); }
for (const k of Object.keys(seen)) if (!WHY[k]) { ng = 1; console.log('NG  得点の行の無い物：' + say(seen, k)); }
for (const k of Object.keys(bare)) { ng = 1; console.log('NG  装甲の番号の無い物：' + say(bare, k)); }
console.log((ng ? 'NG' : 'ok') + '  壊せる物は、得点と装甲の番号を持つ。得点なしと確かめた物 ' + Object.keys(seen).length + ' 種類。この歩き方で出なかった物：' + (Object.keys(WHY).filter(k => !seen[k]).join('、') || 'なし'));
process.exit(ng);
