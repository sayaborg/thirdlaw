'use strict';
// 操縦者（物の欄 pilot）が使う共通の部品：近い相手を選ぶ・間に地形が無いか・決めた所へ歩く・相手へ撃つ。僚機（src/wing.js）と、こちらで作った任務の味方と敵が使う。
//  どこに居るか、だれを、いつ撃つかは、それぞれの操縦者が決める。長さは、書いてない限り m。
const PILOTS = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : SIM;
  const SEE = 0.56;   // 間の地形を見る細かさ（ヴァルケンの地図の 4 px）
  const bodyOf = e => (e.w ? e.w.m : e);   // 物の体。体の無い物（車など）は、その物の所
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // L のうち、点 p に一番近い物。居なければ undefined
  const nearest = (L, p) => { let best, d = Infinity; for (const e of L) { const v = dist(bodyOf(e), p); if (v < d) { d = v; best = e; } } return best; };
  // a と b の間に、地形が無いか
  const open = (a, b) => { const n = Math.ceil(dist(a, b) / SEE); for (let k = 1; k < n; k++) if (A.solidAt(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n)) return false; return true; };
  // a から q を撃つと、撃ってはいけない物（欄 spare。燃料のタンクなど）に当たりうるか：q を通り過ぎた先も、地形に当たるまで PAST m 見る。撃ってはいけない物は地形を兼ねることがあるので、先に見る
  const PAST = 40, risky = (w, a, q) => { const L = w.enemies.filter(e => e.spare && e.hp > 0), d = dist(a, q) || 1, x = (q.x - a.x) / d * SEE, y = (q.y - a.y) / d * SEE; if (L.length) for (let k = 1; k < (d + PAST) / SEE; k++) { const X = a.x + x * k, Y = a.y + y * k; if (L.some(e => A.hitEn(e, X, Y))) return true; if (A.solidAt(X, Y)) return false; } return false; };
  // 段を越える途中で、今の勢いでは上に届かないか：宙に居て、行く先 AHEAD の、足もとから体のまん中までに地形がある。その間は噴く。このまま昇れる高さで足もとが越えるなら、噴かない（低い段で噴くと高く上がり過ぎて遅れる）
  const AHEAD = 1.5, climbing = (em, go) => {
    if (!go || !A.inAir(em)) return false; const y0 = A.footAt(em), x = em.x + go * AHEAD; let top = null; for (let y = y0 + 0.1; y < em.y; y += SEE) if (A.solidAt(x, y)) top = y;
    return top != null && (top + SEE >= em.y || y0 + Math.max(0, em.vy) ** 2 / (2 * A.getG()) < top); };
  // 上がる入力：床の上では脚で跳び（leap）、宙では噴く（burn）
  const rise = (em, leap, burn) => (A.inAir(em) ? { jump: burn, throttle: burn ? 1 : undefined } : { jump: leap });
  // 横 to へ歩く入力。「今止まろうとしたら止まる所」（haltX）で比べるので、行き過ぎない。near：これより近ければ立ち止まる、run：これより遠ければダッシュ（無ければ歩くだけ）、foe：見ている相手の点（無ければ、進む向きを見る）、look：相手が居なくて立ち止まっている時に見る向き
  function walk(em, to, { near, run = Infinity, foe, look = em.facing }) {
    const d = to - A.haltX(em), go = Math.abs(d) < near ? 0 : Math.sign(d);
    return { mx: go, dash: Math.abs(d) > run, ...rise(em, A.walled(em, go), climbing(em, go)), ax: foe ? foe.x : em.x + (go || look) * 10, ay: foe ? foe.y : em.y };
  }
  // 点 to [x, y] へ飛ぶ入力（噴射で浮く機体。sim.js の欄 flies）。v：横・縦の速さの上限 m/s。めざす点を、その速さから止まりきれる長さより先へは置かないので、上限を超えない。地形は避ける（chaseWay）。foe・look は walk と同じ
  function fly(em, to, v, { foe, look = em.facing }) {
    const at = i => { const c = [em.x, em.y][i], d = to[i] - c, r = v[i] ** 2 / A.brakeAcc(em, i, Math.sign(d) || 1); return c + Math.max(-r, Math.min(r, d)); }, go = to[0] - em.x;
    return { ...A.chaseWay(em, [0, 0], [at(0), at(1)]), ax: foe ? foe.x : em.x + (Math.abs(go) > 1 ? Math.sign(go) : look) * 10, ay: foe ? foe.y : em.y };
  }
  // 1 f ごとに呼ぶ：撃つ間を数え、相手 q が居て間が空けば撃つ。K：muz 体のまん中から弾の出る所まで px、v 弾の速さ px/f、dmg 威力、gap 撃つ間 f。弾は、撃った物が味方なら味方の弾
  function gun(w, e, q, K) {
    if (e.cd > 0) e.cd--; if (!q || e.cd > 0) return;
    const m = bodyOf(e), t = bodyOf(q), d = dist(t, m) || 1, x = (t.x - m.x) / d, y = (t.y - m.y) / d, r = K.muz * A.gameUnits(w.game).px;
    A.foeShot(w, m.x + x * r, m.y + y * r, x * K.v, y * K.v, K.dmg, { by: e, ...(e.ally ? { own: 1 } : null) }); e.cd = K.gap;
  }
  // 前を行く機体 m の通った道 T：STEP ごとに、体の所と、床に立っていたか、その時の速さ v。跳んだ所もそのまま覚える。同じ大きさの機体が通れた所なので、付いて行く機体も通れる
  const STEP = 2, KEPT = 300;
  function mark(T, m) { const q = T[T.length - 1]; if (!(q && dist(q, m) < STEP)) { T.push({ x: m.x, y: m.y, on: A.planted(m), v: Math.hypot(m.vx, m.vy) }); if (T.length > KEPT) T.shift(); } }
  // その道をたどる入力。道の終わりまで床続きなら null（まっすぐ歩けばよい）。M.at：今めざす点（たどり始める前は、空にしておく）。間に地形の無い、一番近い点から始め、着くか、次の点の側へ過ぎていたら、次の点へ。床の上の道は走り、ほかは飛ぶ。飛ぶ時は、道の上で REACH 秒だけ先の点を、前の機体がそこを通った速さの HASTE 倍（CLIMB m/s より遅くはしない）で追う。同じ速さでは、開いた間が詰まらない
  const REACH = 0.6, CLIMB = 6, HASTE = 1.4;
  function trace(em, T, M) {
    if (!T.includes(M.at)) M.at = nearest(T.filter(q => open(em, q)), em) || nearest(T, em);
    const n = T.length - 1; let k = T.indexOf(M.at); while (k < n && (dist(T[k], em) < STEP || (em.x - T[k].x) * (T[k + 1].x - T[k].x) + (em.y - T[k].y) * (T[k + 1].y - T[k].y) > 0)) k++;
    M.at = T[k]; const flat = (q, p) => q.on && Math.abs(q.y - p.y) < STEP / 2, run = A.planted(em) && flat(T[k], em), v = Math.max(CLIMB, T[k].v * HASTE); while (k < n && (run ? flat(T[k + 1], T[k]) : dist(T[k], em) < REACH * v)) k++;
    const q = T[k], d = dist(q, em) || 1; if (run) return k === n ? null : walk(em, q.x, { near: STEP / 2, run: 0 });
    if (q.y < em.y - STEP / 2 && A.planted(em) && em.feet.every(f => f.st === 'AIR' || A.thinAt(f.x, f.y, 1))) return { mx: 0, crouch: true, jump: true, ax: em.x + em.facing * 10, ay: em.y };   // 道が下へ続く：すり抜ける足場から降りる
    const u = k < n ? v / d : 0; return { ...A.chaseWay(em, [(q.x - em.x) * u, (q.y - em.y) * u], [q.x, q.y]), ax: em.x + (Math.sign(q.x - em.x) || em.facing) * 10, ay: em.y };
  }
  const api = { bodyOf, dist, nearest, open, risky, rise, walk, fly, mark, trace, gun };
  if (node) module.exports = api; return api;
})();
