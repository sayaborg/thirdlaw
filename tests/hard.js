// 弾が当たって消えるのに傷を受けない物（欄 hard。検証 569）を、全部の面から拾う。原作でも撃たれる箱を持つと確かめた物だけが下の表にある。
//  表に無い物が出たら、原作の箱を見る：箱があれば、わけを添えて表に足す。箱が空なら欄 thru（弾が抜ける）にする
//  面の動かし方：自機を近くの物の左右へ順に運び、傷を受ける物は STAY f で倒して次へ進む
const S = require('../src/sim.js'), { play, frame, put, GM } = require('./world.js');
const N = 6000, STAY = 90, SP = 10, RG = 700, WHY = {
  'v gun1': 'ステージ1 のボスの砲が壊れて上へ去り、戻るまで（箱を替える命令が無い。検証 478）',
  'v boss1pod': 'ステージ1 のボスの上の物が離れて落ちる間（種類 0x18、ひな形 $83:9A2A に箱）',
  'v vdeck': '母艦の甲板。足で立てる当たりで、弾も止める【案】',
  'v drop': 'ステージ3 の天井から落ちる物（種類 0x44。検証 569.2）',
  'v suit': '場面 6 の一騎打ちの相手が去る間（箱を替える命令が無い。検証 478）',
  'v v10run': '場面 10 の走る腕（箱 $83:B840）',
  'v v16haz': '場面 16 の決まった物（種類 0x70、ひな形 $83:F320 に箱）',
  'v v12hover': '場面 12・13 の浮く機体の残骸（$82:D69F は箱を替えない）',
  'v v17part': '場面 17 の芯・胸・切れた腕（検証 568・569.2）',
  'l lymech': '6c の番人が右へ飛び去る間（$3C56 は箱の番号を替えない）',
  'l lyrival': '8b の相手が去る間（$5230 は箱の番号を替えない）',
};
const seen = {}; let ng = 0;
for (const id of Object.keys(GM.STAGES)) { if (id[0] === 't' || GM.STAGES[id].has === false) continue;
  const w = play(id, { enter: false }), PX = S.gameUnits(GM.STAGES[id].game).px, at = new Map(); let tgt = null, side = 1; w.ghost = true;
  for (let f = 0; f < N && !(w.st && w.st.clear); f++) { w.m.hp = 1e9; if (w.st) w.st.lost = null;
    for (const e of w.enemies.concat((w.st && w.st.act) || [])) if (e.hard && e.hp > 0) { const k = GM.STAGES[id].game + ' ' + e.type; (seen[k] = seen[k] || new Set()).add(id); }
    if (!tgt || tgt.hp <= 0 || !w.enemies.includes(tgt) || f - at.get(tgt) > STAY) { if (tgt && tgt.hp > 0 && !tgt.ally && !tgt.hard && !S.isThru(tgt)) tgt.hp = 0;
      tgt = w.enemies.filter(e => isFinite(e.x) && e.hp > 0 && !at.has(e) && Math.abs(e.x - w.m.x) < RG * PX).sort((a, b) => Math.abs(a.x - w.m.x) - Math.abs(b.x - w.m.x))[0]; if (tgt) { at.set(tgt, f); side = -side; } }
    const q = tgt || { x: w.m.x + 200 * PX, y: w.m.y }, c = (d) => S.clamp(d, -SP * PX, SP * PX); put(w, w.m.x + c(q.x + (tgt ? side * 90 * PX : 0) - w.m.x), w.m.y + c(q.y - w.m.y)); w.m.vx = w.m.vy = 0; frame(w, {}); } }
for (const k of Object.keys(seen)) if (!WHY[k]) { ng = 1; console.log('NG  表に無い、傷を受けない物：' + k + '（' + [...seen[k]].join('・') + '）'); }
console.log((ng ? 'NG' : 'ok') + '  傷を受けない物 ' + Object.keys(seen).length + ' 種類は、どれも原作で撃たれる箱を持つ。この動かし方で出なかった物：' + (Object.keys(WHY).filter(k => !seen[k]).join('、') || 'なし'));
process.exit(ng);
