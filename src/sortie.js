'use strict';
// こちらで作る任務（原作に無い面）の共通の部品：場面の表の行を作る・会話・だれがどこに居るか・その作品の原作の敵を出す。
//  任務のファイルが書くのは、段（phases）・出る物・言葉だけ。長さは、書いてない限り地図の px。
//  段：名前 → { step(s, w) 1 f ごとの仕事。次の段へ進む時は s.ph を書きかえる, goal(s, w) 次にする事（画面の左上。{ text, to } か null） }。始めは 1 つ目の段
//  終わり：win(s) で達成、end(s) で面を終える（会話が終わってから呼ぶ）
const SORTIE = (function () {
  const node = typeof module !== 'undefined', V = node ? require('./vscene.js') : VS, PL = node ? require('./pilot.js') : PILOTS, L = node ? require('./leynos1.js') : L1;
  const { A, T, SCN } = V.kit, K = L.kit;
  // 作品ごとの、原作の敵の動かし方：ready 面の始めに、敵の処理が読む欄を入れる（mission：原作の何番目の面の強さか）、step 1 f 分。レイノスの欄の意味は src/leynos.js の init
  const FOES = { l: { ready: (s, w, mission) => Object.assign(s, { luck: w.carry, rate: 0, bonus: 0, nd: 1, beat: K.GRADE[w.grade].beat[K.BEAT[mission]] }), step: (s, w) => K.units(w, s) },
    l2: { ready: s => { s.gl = 3; }, step: (s, w) => { for (const e of w.enemies) V.kit.l2t.l2react(e); } } };   // レイノス2：撃たれた反応を数える（数え終わるまで、次の傷は入らない）
  // ヴァルケンの原作の敵の機体：種類（原作の場面 7 の 36、場面 12 の 68）→ 耐久と銃の組
  const VGUN = { ally: { muz: 16, v: 6, dmg: 14, gap: 18 }, foe: { muz: 16, v: 2.5, gap: 36 } };   // 引き金で撃つヴァルケンの機体：muz 銃口まで px、v 弾の速さ px/f、gap 次を撃つまで f。敵の威力は、種類の表のまま
  const VSUIT = { 0x36: { hp: 240, gun: 'A093' }, 0x68: { hp: 600, gun: 'C3B2' } };
  const RULES = ['hurt', 'harm', 'arm', 'grip'];   // 地図を借りる原作の場面から受けつぐ、傷と足もとの決まり（場面の表の欄。レイノス2）
  function of(game) {
    const { px: PX, fps: FPS } = A.gameUnits(game), F = FOES[game];
    const live = E => E.filter(e => e.hp > 0), foes = w => live(w.enemies).filter(e => !e.ally && !A.isThru(e));
    const ground = (s, x) => A.groundAt(s.X(x), s.Y(0));                                             // 地図の横 x の、地面の高さ m
    const far = (a, b) => PL.dist(a, b) / PX, seen = (s, p, r = 10) => { const x = s.mx(p.x) - s.camL, y = s.my(p.y) - s.camT; return x > -r && x < s.vw + r && y > -r && y < s.vh + r; };
    const say = (s, ...Q) => T.tell(s, game, Q.map(text => ({ text })));                              // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
    const tell = (s, ...Q) => T.tell(s, game, Q.map(([who, text]) => ({ who: game + '_' + who, text })));   // 顔の絵のある会話。who：原作の顔の番号（ヴァルケン：ed ジェイク、e4 カーツ、e6 ハーマン、d5 クレア）
    // レイノスの敵を、画面の外の側 side（1 右・−1 左）の地面に出す。飛ぶ物は地面から上 up へ
    const come = (w, s, kind, side, up) => { const x = A.clamp(s.camL + (side > 0 ? s.vw + 24 : -24), 20, s.W - 20), y = ground(s, x); return K.spawn(w, s, kind, { x: s.X(x), y: y + (up || 2) * PX }); };
    // ヴァルケンの敵の機体を、横 x の、縦 y から見下ろした床に置く。o：考え pilot と、任務が使う欄。考えの返す fire が引き金で、撃つ先は ax・ay（種類の表の機体は、引き金だけでは弾が出ない）
    const suit = (s, w, k, x, y, o) => { const at = s.X(x), K = VSUIT[k], e = { type: 'suit', pset: 'v' + k, x: at, y: A.groundAt(at, s.Y(y)), ...A.hpOf('v', K.hp), ...A.vKind(k), k7: k, sub: 0, off: A.vOff(w.enemies.length), age: 0, foe: 1, blip: 1, gun: A.VARM[K.gun], ...o }, think = o && o.pilot; if (think) e.pilot = (w2, q, em, dt) => { const r = think(w2, q, em, dt); q.trig = r.fire ? { x: r.ax, y: r.ay } : null; return r; }; w.enemies.push(e); return e; };
    const shots = w => { for (const e of w.enemies) if (e.type === 'suit' && e.trig !== undefined) PL.gun(w, e, e.hp > 0 ? e.trig : null, e.ally ? VGUN.ally : { ...VGUN.foe, dmg: e.gun.dmg }); };
    // 場面の表の行を作る。Q：n 場面の番号, id 面の名前, name, map 地図の番号（src/data.js の場面の番号。レイノスは無し）, land(D) 地図の中身, start [横, 縦], like 敵の強さを借りる原作の面, lim [左, 右] 画面の限り, eye, phases, begin(s, w), tick(s, w), input, status。配置と会話は、原作の物を使わない
    function add(Q) {
      const first = Object.keys(Q.phases)[0];
      SCN[Q.n] = { game, id: Q.id, ...(Q.map != null && { map: Q.map, ...Object.fromEntries(RULES.filter(k => SCN[Q.map] && SCN[Q.map][k]).map(k => [k, SCN[Q.map][k]])) }), eye: Q.eye, ...(Q.grains && { grains: Q.grains }), goal: 1, input: Q.input, status: Q.status,
        data: D => ({ ...Q.land(D), name: Q.name, start: Q.start, objs: [], placed: [], dlg: [] }),
        start(s, w) { if (Q.lim) [s.lim[0], s.lim[1]] = Q.lim; s.ph = first; if (F) F.ready(s, w, Q.like); Q.begin(s, w); },
        tick(s, w) { if (F) F.step(s, w); if (Q.tick) Q.tick(s, w); shots(w); Q.phases[s.ph].step(s, w); w.enemies = w.enemies.filter(e => e.hp > 0 || e.keep); },
        aim: (s, w) => { const g = Q.phases[s.ph].goal; return g ? g(s, w) : null; } };
    }
    return { PX, FPS, live, foes, ground, far, seen, say, tell, come, suit, add, win: s => { s.result = 'win'; }, end: s => { s.ending = SCN[s.n].id.split(':')[1]; } };
  }
  const api = { of };
  if (node) module.exports = api; return api;
})();
