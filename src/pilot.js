'use strict';
// 操縦者（物の欄 pilot）が使う共通の部品：近い相手を選ぶ・間に地形が無いか・決めた所へ歩く・相手へ撃つ。僚機（src/wing.js）と、こちらで作った任務の味方と敵が使う。
//  どこに居るか、だれを、いつ撃つかは、それぞれの操縦者が決める。長さは、書いてない限り m。
const PILOTS = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { solidAt, haltX, walled, inAir, footAt, foeShot, gameUnits };
  const SEE = 0.56;   // 間の地形を見る細かさ（ヴァルケンの地図の 4 px）
  const bodyOf = e => (e.w ? e.w.m : e);   // 物の体。体の無い物（車など）は、その物の所
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // L のうち、点 p に一番近い物。居なければ undefined
  const nearest = (L, p) => { let best, d = Infinity; for (const e of L) { const v = dist(bodyOf(e), p); if (v < d) { d = v; best = e; } } return best; };
  // a と b の間に、地形が無いか
  const open = (a, b) => { const n = Math.ceil(dist(a, b) / SEE); for (let k = 1; k < n; k++) if (A.solidAt(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n)) return false; return true; };
  // 段を越える途中か：宙に居て、行く先 AHEAD に、足もとから体のまん中までの地形がある。その間は噴く
  const AHEAD = 1.5, climbing = (em, go) => { if (!go || !A.inAir(em)) return false; const y0 = A.footAt(em) + 0.1, x = em.x + go * AHEAD; for (let y = y0; y < em.y; y += SEE) if (A.solidAt(x, y)) return true; return false; };
  // 上がる入力：床の上では脚で跳び（leap）、宙では噴く（burn）
  const rise = (em, leap, burn) => (A.inAir(em) ? { jump: burn, throttle: burn ? 1 : undefined } : { jump: leap });
  // 横 to へ歩く入力。「今止まろうとしたら止まる所」（haltX）で比べるので、行き過ぎない。near：これより近ければ立ち止まる、run：これより遠ければダッシュ（無ければ歩くだけ）、foe：見ている相手の点（無ければ、進む向きを見る）、look：相手が居なくて立ち止まっている時に見る向き
  function walk(em, to, { near, run = Infinity, foe, look = em.facing }) {
    const d = to - A.haltX(em), go = Math.abs(d) < near ? 0 : Math.sign(d);
    return { mx: go, dash: Math.abs(d) > run, ...rise(em, A.walled(em, go), climbing(em, go)), ax: foe ? foe.x : em.x + (go || look) * 10, ay: foe ? foe.y : em.y };
  }
  // 1 f ごとに呼ぶ：撃つ間を数え、相手 q が居て間が空けば撃つ。K：muz 体のまん中から弾の出る所まで px、v 弾の速さ px/f、dmg 威力、gap 撃つ間 f。弾は、撃った物が味方なら味方の弾
  function gun(w, e, q, K) {
    if (e.cd > 0) e.cd--; if (!q || e.cd > 0) return;
    const m = bodyOf(e), t = bodyOf(q), d = dist(t, m) || 1, x = (t.x - m.x) / d, y = (t.y - m.y) / d, r = K.muz * A.gameUnits(w.game).px;
    A.foeShot(w, m.x + x * r, m.y + y * r, x * K.v, y * K.v, K.dmg, { by: e, ...(e.ally ? { own: 1 } : null) }); e.cd = K.gap;
  }
  const api = { bodyOf, dist, nearest, open, rise, walk, gun };
  if (node) module.exports = api; return api;
})();
