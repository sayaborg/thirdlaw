'use strict';
// 知らせの係：計器の下に出る短い文（検証 302.3・464.2・465.3）。会話の係（src/talk.js）とは別で、出ている間もゲームは止まらない。3 作品に共通。
//  世界の欄 w.note ＝ { id：表 ROWS の行の名前, t：出てからの f, arg：文の後ろに足す言葉 }。出るのは 1 つで、新しい文は前の文をすぐ置きかえる。
//  出来事は sim.js の note(w, 行の名前) で書く。今の状態から決まる物と、面の時計で出る物は、下の表の行が決め、step が書く。
//  原作の文は assets/original/text/valken_notes.json（番地 → 文。romtools/valken_notes.py）から引く。無い版と試験では、こちらで書いた文 t を出す。
const NOTE = (function () {
  const node = typeof module !== 'undefined' && module.exports;
  const A = node ? require('./sim.js') : { GAME_U, hpN, note, clockOf, hurting };
  // 行の欄：
  //  key 原作の文の番地。t こちらで書いた文。bad 警告（赤で出す）
  //  n 出ている f。無ければ、窓 WIN 字の中を右から左へ送る文（下の life）
  //  when(w) 真の間、every f ごと（無ければ毎 f）に出す。idle ほかの文が出ている間は出さない
  //  at { 面の名前: 面の時計 f }：その時に 1 回出す
  //  fall { of(w) 量, to [境…], arg(境) 後ろに足す言葉 }：量が減って境に着いた f に出す
  const low = { t: '耐久が少ない', bad: 1, n: 1, idle: 1, when: w => w.m.hp > 0 && w.m.hp <= w.m.hpMax * A.GAME_U[w.game].warn };
  const ALL = { low, hot: { t: '噴射が過熱', bad: 1, n: 47, when: w => w.m.hot && w.m.jump },   // 過熱している間に、噴射を押すと出る
    msl: { t: '誘導弾が来る', bad: 1, n: 28, when: w => w.enemies.some(e => e.alert && e.hp > 0) } };   // 物の欄 alert
  const powBar = w => { const a = w.m.wv || {}; return Math.floor(a.pow / (a.fit || {}).pow * 64); };
  const ROWS = {
    g: { door: { t: '下を押すと、扉に入る', n: 1, when: w => w.st && w.st.sign && !w.st.sign.hide } },   // 扉の▽の印が出ている間
    // ヴァルケン（出す道具 $84:E22A、処理 $82:EC2D。プ＋実）
    v: { ...ALL, low: { key: 'A796', t: low.t, bad: 1, idle: 1, every: 256, when: w => w.m.hp > 0 && A.hpN(w) < 64 },   // $82:93B8：耐久 1〜63
      hot: { t: '噴射を使い切った', bad: 1, n: 1, idle: 1, when: w => w.m.hot || w.m.fuel <= 0 },   // 計器の「OVH」（$82:93A3。検証 466.2）
      land: { key: 'A65E', t: '着地を待て' }, luck: { key: 'A6CE', t: '幸運を祈る', at: { 'v:0': 583, 'v:2': 109 } },
      pod: { key: 'A5EE', t: '噴射器が近づいている' }, podOff: { key: 'A61C', t: '噴射器を切り離した' },
      heat: { key: 'A680', t: '警告　温度が限りを超えた', bad: 1 },
      up3: { key: 'A7DA', t: '高さ 3000 フィート', at: { 'v:8': 901 } }, up6: { key: 'A7F4', t: '高さ 6000 フィート', at: { 'v:8': 1801 } }, up12: { key: 'A80E', t: '高さ 12000 フィート', at: { 'v:8': 3001 } }, high: { key: 'A828', t: '高すぎる　高すぎる　高すぎる', bad: 1, at: { 'v:8': 3601 } },
      chipH: { key: 'A6E8', t: '耐久の箱' }, chipP: { key: 'A702', t: '武器の強化の箱' }, power: { key: 'A768', t: '武器が強くなった' },
      arm: { t: '新しい武器' },   // 原作は、ミサイル（$81:A740）のほかはどの武器でもレーザーの文（$81:A71C）を出す。試作は、取った武器の名前を後ろに足す【案】
      dry: { key: 'A7C0', t: 'ミサイルが無い' } },
    l: ALL,
    // レイノス2 の計器の文（検証 302.2・302.3。プ＋実。力の文は $06027A4A〜・表 $0602A71B と romtools/scratch/verify/l2lowpow.py）：傷の文は耐久の戻りを待つ間、力の文は 64 目盛りの棒が境まで減った時
    l2: { hit: { t: '損傷', bad: 1, n: 1, idle: 1, when: w => w.m.hp > 0 && A.hurting(w) === 1 }, crit: { t: '大きな損傷', bad: 1, n: 1, idle: 1, when: w => w.m.hp > 0 && A.hurting(w) === 2 }, ...ALL, dry: { t: '弾が無い', n: 47 },
      powLow: { t: '力が少ない', bad: 1, n: 27, fall: { of: powBar, to: [12, 10, 7, 5, 3] } }, pow: { t: '力の残り', n: 81, fall: { of: powBar, to: [48, 32, 16], arg: q => q / 64 * 100 + '%' } } } };
  const book = () => (typeof VKNOTE !== 'undefined' && VKNOTE) || {};
  const WIN = 12, HOLD = 60, STEP = 9, TAIL = 121;   // 送り方：HOLD f 止まり、STEP f に 1 字ずつ左へ送り、最後の字が窓に入ってから TAIL f で消える
  const rowOf = w => ROWS[w.game][w.note.id];
  const words = w => { const r = rowOf(w); return ((book()[r.key] || r.t) + (w.note.arg ? '　' + w.note.arg : '')); };
  const long = w => Math.max(WIN, words(w).length), life = w => rowOf(w).n || HOLD + STEP * (long(w) - WIN) + TAIL;
  // 原作の 1 f：出ている文の時を進め、状態と時計で出る文を書く。毎拍呼ばれ、面の時計 f が進んだ拍だけ動く
  function step(w) { const R = ROWS[w.game], f = A.clockOf(w); if (!R || w.noteF === f) return; w.noteF = f; if (w.note && !R[w.note.id]) w.note = null;   /* その作品に無い文 */ if (w.note && ++w.note.t >= life(w)) w.note = null;
    for (const id in R) { const r = R[id]; if (r.fall) { const v = r.fall.of(w), F = w.noteV = w.noteV || {}, q = r.fall.to.find(b => F[id] > b && v <= b); F[id] = v; if (q != null) A.note(w, id, r.fall.arg && r.fall.arg(q)); }
      else if (r.at ? r.at[w.stage] === f : r.when && f % (r.every || 1) === 0 && !(r.idle && w.note) && r.when(w)) A.note(w, id); } }
  // 画面に今出す文と、警告かどうか。無ければ null
  function shown(w) { if (!w.note || !rowOf(w)) return null; const r = rowOf(w), T = words(w), t = w.note.t; if (r.n) return { t: T, bad: !!r.bad };
    const i = t < HOLD ? 0 : Math.min(long(w) - WIN + 1, 1 + Math.floor((t - HOLD) / STEP)); return { t: T.slice(i, i + WIN), bad: !!r.bad }; }
  const api = { ROWS, step, shown, life };
  if (node) module.exports = api;
  return api;
})();
