'use strict';
// 僚機：自機と一緒に出て、付いてきて戦い、危なくなると引く味方の機体。どの作品のどの面からも使う（面の表の欄 wing）。設計と理由は docs/WINGMAN.md。
//  体は自機と同じ機体・武器・物理（src/ride.js の、考えの側に体を渡す仕組み）。ここが持つのは、だれが乗るか（WHO）、役割（ROLE）、考え（pilot）の 3 つ。長さは m、時間は秒。
const WING = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : SIM, RD = node ? require('./ride.js') : RIDE, PL = node ? require('./pilot.js') : PILOTS, TK = node ? require('./talk.js') : TALK;
  // 役割：lead 戦う時に自機より敵の側へ出る長さ（負なら、いつも自機より後ろに居る）、gap 前に出ても、相手とこれだけは間を空ける、back 自機の後ろに居てよい長さ（敵がいない間は、後ろ back から前 lead までの中なら動かない）、half 残りの耐久がこの割合を切ると、戦う時も自機の後ろへ下がる、near 立ち止まる幅、far ここまで離れたら、撃ちながら追いつくのが先、sight 撃つ相手を探す広さ、rounds 持って出る弾の数、low 残りの耐久がこの割合を切ると引く（ガンハザードの原作の決まり）
  //  lead は使い捨ての試しで効き目が一番あった値、rounds は原作の並の僚機（段 1）の値。どちらも遊んで直す【案】
  //  name：選ぶ欄に出す呼び名。unit：弾の代わりに使う物の呼び名（画面の文）。mend：直す役（撃たない。sight 0）。docs/GUNHAZARD.md の「修理」。自機の耐久が at 以下になると寄り、reach まで来て、2 機とも止まっていれば、しゃがんで time 秒、1 秒に rate（耐久の単位）ずつ直す。離れている間は直らない。その後 rest 秒休む。rounds は直せる量の合計。値は原作（間・量・割合は読・測）、reach と lead・back（いつも自機の 2〜2.8 m 後ろ）は原作の 18 ± 2 px と 20〜25 px に近い値【案】
  const ROLE = { line: { name: '前衛', lead: 7, gap: 9, back: 6, near: 1.2, far: 13, sight: 28, rounds: 300, half: 0.5, low: 0.25 },
    // 砲：自機の後ろから重い弾を撃つ。身軽：自機から離れて動く。爆薬：前へ出て、lob の角度へ投げる。盾：いつも自機の前（右）に立ち、敵が居る間だけ盾を張る（guard）。盾の仕事の量は、張っている秒。立つ所は原作で測った所から（docs/GUNHAZARD.md の「僚機」）【案】
    cannon: { name: '砲', lead: 0, gap: 12, back: 5, near: 2.5, far: 13, sight: 28, rounds: 62, half: 0.5, low: 0.25 },
    scout: { name: '遊撃', lead: 16, gap: 6, back: 5, near: 1.2, far: 18, sight: 28, rounds: 210, half: 0.4, low: 0.25 },
    blast: { name: '爆薬', lead: 10, gap: 7, back: 4, near: 1.2, far: 13, sight: 14, rounds: 42, half: 0.5, low: 0.25, lob: Math.PI / 4, unit: '爆雷' },
    ward: { name: '盾', lead: 4.6, gap: 0, back: -4, near: 0.4, far: 13, sight: 28, rounds: 240, half: 0, low: 0.25, guard: 1, unit: '盾' },
    // 航空：噴いて浮いたまま付いてくる（fly：up 自機より上に居る高さ、v 横・縦の速さの上限 m/s）。相手の真上（drop：横の幅）に来ると、2 つ目の武器に替えて落とす。高さと速さは原作で測った値（自機の 55 px 上、2・1 px/f）
    air: { name: '航空', lead: 7.4, gap: 0, back: 7, near: 1.2, far: 16, sight: 28, rounds: 180, half: 0.4, low: 0.25, fly: { up: 7.7, v: [16.8, 8.4] }, drop: 1.5 },
    // 索敵：戦わずに自機のそばを走り、居る間はレーダーが出る（scan）。使って減る物は無い
    scan: { name: '索敵', lead: 4, gap: 0, back: 2, near: 1, far: 13, sight: 0, rounds: 1, half: 0, low: 0.25, unit: '', scan: 1 },
    // 支援砲撃：体は出ず、遠くの艦が撃つ（call）。照準が敵へ寄り（lag：速さの目標 ＝ 残り ÷ lag f）、near まで重なると 1 発撃つ。前の弾が消えて wait 秒たつまで、次は撃たない（読 $C1:9C43）。空の開けていない所の敵には届かない
    guns: { name: '支援砲撃', sight: 36, rounds: 10, call: { arm: 'cs', lag: 16, near: 0.56, wait: 58 / 60 } },
    mend: { name: '修理', lead: -2, gap: 0, back: 2.8, near: 0.4, far: 13, sight: 0, rounds: 750, half: 0.5, low: 0.25, unit: '修理', mend: { at: 0.5, reach: 3.2, time: 3.8, rate: 60, rest: 10 } } };
  // 乗る人：from 出撃前に選べるようになる最初の面（ガンハザード。原作で艦に乗る会話の次の面。読 `$C3:65A5` を呼ぶ所）、mech 機体（game.js の表 MECHS の名前）、skin 機体の色違い（絵の名前 skin_<skin>_…。無ければ自機と同じ色）、arms 武器の一式を作る（LV：自機の主武器の段。ヴァルケンは終わりに近い任務なので、VULCAN はレベル 2）、face 会話の顔、crew 脱出した時の人（src/ride.js の表 CREW）、lines 言うこと（こちらで書いた文【案】。無い行では何も言わない）
  const WHO = {
    harman: { name: 'ハーマン', mech: 'v', arms: () => A.valkenArms(), role: 'line', game: 'v', face: 'v_e6', lines: {} },   // 台詞は原作の会話だけ。任務 1 の面でだけ出て、失うことが無い（面の欄 home）ので、crew は要らない
    kurtz: { name: 'カーツ', mech: 'v', arms: () => A.valkenArms({ cur: 0, lv: [2, 0, 0, 1, 0], p: [8, 3, 4, 5, 5] }), role: 'line', crew: 'kurtz', game: 'v', face: 'v_e4', lines: { join: '隊長の前を受け持ちます', rest: '機体がまだ戻りません。今回は艦に残ります。隊長、お気をつけて', hurt: '機体がもちません。引きます。先へ行ってください', empty: '弾が尽きました。引きます。先へ行ってください', lost: '脱出しました。私は無事です。拾えなければ、先へ行ってください', saved: '助かりました。後ろに乗せてもらいます' } },
    // クラーク：原作の並の機体（ハービーG の色違い。docs/GUNHAZARD.md の「僚機」）。言うことは、どの人も原作の無線の文（`$C5:E6FD`〜`$F134`）。rest と saved は、原作に無い場面なので、こちらの文【案】
    clark: { name: 'クラーク', from: 'g:3-1', mech: 'g', arms: LV => A.ghArms(['cn' + LV]), role: 'line', crew: 'mate', skin: 'ghclark', game: 'g', face: 'g_0c', lines: { join: '自分が、進路を切り開きましょう', rest: '機体の修理が、まだ終わりません。今回は艦に残ります', hurt: '機体にかなりのダメージを受けてしまいました。撤退します', empty: '弾薬がつきたようです。撤退します', lost: 'これ以上は、機体がもちません。脱出します！', saved: '助かりました。後ろに乗せてもらいます' } } };
  // エミル：補給機。自機の機体の表には無いので、体と絵をここに持つ（body：game.js の MECHS と同じ形、pic・cy：1 枚の絵の機体の絵と、足もとから絵のまん中まで px。絵のコマは gunhazard.js の POSE）
  WHO.emil = { name: 'エミル', from: 'g:3-7', body: { pset: 'ghmend', hp: 300 }, look: { type: 'ghmend', pic: 'ghmend', cy: 23 * 0.14 }, arms: () => null, role: 'mend', crew: 'emil', game: 'g', face: 'g_0d', lines: { join: 'あぶなくなったら、ぼくが回復させます', rest: '機体の修理が、まだ終わりません。今回は艦に残ります', hurt: 'このままでは危ない……。す……すみません、先に戻ります', empty: 'リペアエネルギーが、底をつきました……', lost: 'コ、コクピットに火が！　脱出しますっ！', saved: 'ありがとうございます。後ろに乗せてください' } };
  // ジウザリー：レイノスの隊の仲間。任務 3 の終わりで別れる（原作）ので、その前の任務 1・2 に出る。原作の言葉は別れの時だけなので、ここの文はこちらで書いた物【案】。絵は原作の撃つ味方の機体
  WHO.giuza = { name: 'ジウザリー', body: { pset: 'leynos', hp: 16 }, look: { type: 'lyallyd', art: 'lyallyd', cy: 16 * 0.125, stay: 1 }, arms: () => A.leynosArms([1]), role: 'line', crew: 'giuza', game: 'l', lines: { join: '前に出る。後ろは頼むぞ', rest: '機体がまだ直らない。今回は基地に残る', hurt: 'もう機体がもたない。先に戻る', empty: '弾が尽きた。先に戻る', lost: '機体を捨てた。おれは無事だ。拾えなければ、先へ行け', saved: '助かった。後ろに乗せてもらう' } };
  // 隊長：レイノスの隊の隊長。最後の任務で主人公に後を託す（原作）ので、その前まで居る。ここの文はこちらで書いた物【案】。絵は原作の撃つ味方の機体
  WHO.chief = { ...WHO.giuza, name: '隊長', body: { pset: 'leynos', hp: 24 }, crew: 'chief', lines: { rest: '機体の修理が終わらん。今回は任せる', hurt: '機体がもたん。下がる。あとは一人で当てろ', empty: '弾が尽きた。下がる。あとは一人で当てろ', lost: '機体を捨てた。おれは無事だ。続けろ', saved: '助かった。後ろに乗せてもらう' } };
  const RIDE_ON = '助かった。後ろに乗せてもらう';
  WHO.ruven = { name: 'ルヴェン', from: 'g:4-4', away: ['g:7-7'], body: { pset: 'ghrvn', hp: 375 }, look: { type: 'ghrvn', pic: 'ghrvn', cy: 20 * 0.14 }, arms: LV => A.ghArms(['cb' + LV]), role: 'blast', crew: 'ruven', game: 'g', face: 'g_12', lines: { join: 'きさまらの機体など、一発でスクラップだ！', rest: 'おれの機体は、まだ修理中だ。今回は艦に残る', hurt: 'ちっ！　おれとしたことが……。すまん、先にもどるぜ', empty: 'くそっ！　爆雷がつきたぜ', lost: 'くそっ！　ダメージが大きすぎる。脱出するぜ！', saved: RIDE_ON } };
  WHO.axel = { name: 'アクセル', from: 'g:6-7', body: { pset: 'ghaxm', hp: 375 }, look: { type: 'ghaxm', pic: 'ghaxm', cy: 20 * 0.14 }, arms: LV => A.ghArms(['cm' + LV]), role: 'scout', crew: 'mate', game: 'g', face: 'g_1a', lines: { join: 'よっしゃあ！　いっちょ、やるかあ！', rest: 'おいらの機体、まだ直らねえんだ。今回は艦に残るよ', hurt: 'もう、もどらなきゃならねえなんて……ちきしょう！', empty: 'おいらとした事が……弾切れだ！！', lost: '爆発しちまうっ！　だ、脱出っ！', saved: '助かったあ！　後ろに乗せてくれ' } };
  WHO.sakata = { name: 'サカタ', from: 'g:7-12', body: { pset: 'ghsak', hp: 150 }, look: { type: 'ghsak', pic: 'ghsak', cy: 28 * 0.14 }, arms: () => null, role: 'ward', crew: 'mate', game: 'g', face: 'g_16', lines: { join: 'わしの防御はカンペキだ。おそれる物などない！', rest: 'わしの機体は、まだ直っておらん。今回は艦に残るぞ', hurt: 'わしはまだまだ行けるが……。まあ、ここは下がろう', empty: 'シールドエネルギーが、つきてしまったわい', lost: 'ぬかった！　背面からの攻撃を、受けすぎたわい', saved: '助かったわい。後ろに乗せてもらうぞ' } };
  WHO.luke = { name: 'ルーク', from: 'g:8-5', body: { pset: 'ghluk', hp: 375 }, look: { type: 'ghluk', pic: 'ghluk', cy: 24 * 0.14 }, arms: LV => A.ghArms(['cc' + LV]), role: 'cannon', crew: 'mate', game: 'g', face: 'g_3e', lines: { join: 'お前には、カリを返さねばならんのでな', rest: '私の機体は、まだ直らん。今回は艦に残る', hurt: 'す……すまん。無念だ……', empty: 'くそっ！　この私が、戦場で弾薬切れをおこすとは！', lost: 'くそっ！　この私が、機体をすてねばならんとは！', saved: RIDE_ON } };
  WHO.anita = { name: 'アニタ', from: 'g:9-2', body: { pset: 'ghant', hp: 225 }, look: { type: 'ghant', pic: 'ghant', cy: 11 * 0.14 }, arms: LV => A.ghArms(['ca' + LV, 'cd' + LV]), role: 'air', crew: 'anita', game: 'g', face: 'g_1e', lines: { join: '空中戦なら、まかせてください', rest: '私の機体は、まだ直っていません。今回は艦に残ります', hurt: 'ごめんなさい……。あとは、頼みます', empty: '弾薬をすべて、撃ちつくしてしまいました', lost: 'これ以上は、もたない……。脱出します！', saved: 'ありがとう。後ろに乗せてください' } };
  // カゲミツ：サカタの作った自動の機械（RD98 景光）。乗る人が居ないので、壊れたら脱出する人も居ない（crew 無し）
  WHO.kage = { name: 'カゲミツ', from: 'g:7-12', body: { pset: 'ghkage', hp: 250 }, look: { type: 'ghkage', pic: 'ghkage', cy: 9 * 0.14 }, arms: () => null, role: 'scan', game: 'g', face: 'g_83', lines: { join: 'ピポパ', rest: 'ピー……', hurt: 'ポ・ポピ？', lost: 'ポパー！' } };
  // ブレンダ：キャリアの艦長。言うことは原作の無線の文（`$C5:DF5D`〜・`$C5:E622`〜）。deaf：砲弾の届かない所に居る時
  WHO.brenda = { name: 'ブレンダ', from: 'g:2-1', role: 'guns', game: 'g', face: 'g_05', lines: { join: '（通信）私が　上空からサポートするわ', empty: '（通信）弾切れよ　これ以上の支援はできないわ', deaf: '（通信）だめよ！　あなたが今いる所へは　砲弾がとどかないわ！' } };
  // ビショップ：面 7-1 で味方につく傭兵。機体は敵として出る時と同じ（gunhazard.js の UNIT の bis）。言うことは面の会話にある
  WHO.bishop = { name: 'ビショップ', body: { pset: 'ghbis', hp: 300 }, look: { type: 'ghbis', pic: 'ghbis', cy: 19 * 0.14 }, arms: () => A.ghArms(['vg1']), role: 'line', game: 'g', face: 'g_41', lines: {} };
  const KEEP = 5, SAME = 15, HOLD = 1.5, OUT = 9, CALL = 8, REACH = 0.8;   // 相手選びの重み（m に直した損得）：KEEP 今の相手は替えない、SAME 自機がねらっている相手は譲る。HOLD：選び直すまでの秒。OUT：画面の外へこれだけ出たら、引き終わり。CALL：脱出した人が、止まった自機へ走り出す近さ。REACH：そこまで行けば乗れる近さ【案】
  const view = w => { const s = w.st; return [s.X(s.camL), s.X(s.camL + s.vw)]; };
  const foes = w => w.enemies.filter(e => e.hp > 0 && !e.ally && !e.meek && !e.hard && !e.deco && !e.hide && !e.child && !A.isThru(e) && isFinite(e.x));
  // 自機がねらっている相手：照準の線に一番近い物
  function marked(m, L) { let best = null, d = 0.3; for (const e of L) { const a = Math.atan2(e.y - m.y, e.x - m.x) - m.aim, r = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (r < d) { d = r; best = e; } } return best; }
  // 撃つ相手：見えていて、画面の中に居る敵のうち、近い物。自機の相手とは分ける
  function choose(w, e, em, R, can = q => PL.open(em, q) && !PL.risky(w, em, q)) {
    const [l, r] = view(w), L = foes(w).filter(q => q.x > l && q.x < r && PL.dist(q, em) < R.sight), mine = e === w.wing ? marked(w.m, L) : null;   // 自機が自分で戦う時（game.js の actor）は、譲る相手がいない
    let best = null, bs = Infinity; for (const q of L) { const v = PL.dist(q, em) + (q === mine ? SAME : 0) - (q === e.foe ? KEEP : 0); if (v < bs && can(q)) { bs = v; best = q; } }
    return best;
  }
  // 引く向き：画面の端までの間に居る敵が少ない側。同じなら、来た方（左）
  const away = (w, em) => { const L = foes(w), [l, r] = view(w), n = s => L.filter(q => (q.x - em.x) * s > 0 && q.x > l - OUT && q.x < r + OUT).length; return n(1) < n(-1) ? 1 : -1; };
  // 直す：寄る間と、しゃがんで直す間の指図。直さない時は null。使った量は、撃った弾と同じ欄 spent に足す
  function mend(w, e, em, dt) {
    const m = w.m, Q = e.role.mend, d = m.x - em.x, near = Math.abs(d) < Q.reach && Math.abs(A.footAt(m) - A.footAt(em)) < 1, face = { ax: m.x, ay: em.y }; e.idle = Math.max(0, (e.idle || 0) - dt);
    if (!(e.fix > 0)) { e.fix = 0; if (e.idle || m.crew || !(e.wing.rounds > 0) || m.hp > m.hpMax * Q.at) return null; if (!near || !RD.firm(em) || !RD.firm(m)) return near ? { mx: 0, ...face } : null; e.fix = Q.time; }
    e.fix -= dt; if (e.fix <= 0) e.idle = Q.rest;
    if (near) { const n = Math.min(Q.rate * dt, e.wing.rounds, (m.hpMax - m.hp) / w.dmgJ); m.hp += n * w.dmgJ; e.spent = (e.spent || 0) + n; }
    return { mx: 0, crouch: true, ...face };
  }
  // 盾を張る：狙う相手が居る間。張った秒を、撃った弾と同じ欄 spent に足す
  const ward = (e, em, f, dt) => { if (!e.role.guard) return null; em.guardUp = !!f && e.wing.rounds > 0; if (em.guardUp) e.spent = (e.spent || 0) + dt; return { fire: false }; };
  // 居る所は、自機と自分の「今止まろうとしたら止まる所」（haltX）どうしで比べる。走っている間も間が開かない。自機の止まる所は far より先とは見ない（宙では止まれず、はるか先になるので、僚機が自機を置いて先へ飛び出す）
  function pilot(w, e, em, dt) {
    const m = w.m, R = e.role, q = e.wing; if (!(m.hp > 0)) { e.foe = null; return RD.still(w, e, em); }
    const fix = R.mend && !q.out && mend(w, e, em, dt); if (fix) return fix;
    if (!e.foe || !(e.foe.hp > 0) || (e.think = (e.think || 0) - dt) <= 0) { e.think = HOLD; e.foe = q.rounds > 0 ? choose(w, e, em, R) : null; if (q.out) e.exit = w.mates.way || away(w, em); }
    PL.mark(e.path = e.path || [], m);   // lost：遅れていて、進めずに止まっている（held 秒）か、自機の真上・真下の別の段に居る。まっすぐ走っては追いつけないので、自機の通った道を、床に立てる所へ出るまでたどる
    const f = e.foe, side = f ? Math.sign(f.x - m.x) || 1 : 0, bold = q.hp > R.half, x = A.haltX(em), X = m.x + Math.max(-R.far, Math.min(R.far, A.haltX(m) - m.x)), far = Math.abs(em.x - m.x), level = R.fly ? PL.open(em, m) : !A.planted(m) || Math.abs(A.footAt(m) - A.footAt(em)) < 4, late = e.late = far > R.far || !level || e.late && far > Math.abs(R.lead) + 2 * R.near, to = q.out ? em.x + e.exit * 2 * OUT : f && !late ? X + side * (bold ? Math.max(-R.back, Math.min(R.lead, Math.abs(f.x - m.x) - R.gap)) : -R.back) : Math.min(X + R.lead, Math.max(X - R.back, x)), lost = late && !q.out && (e.lost && !A.planted(em) || !level && far < 2 * R.near || e.held > 0.5), way = lost ? PL.trace(em, e.path, e) : null, P = way ? { ...way, ...(f && { ax: f.x, ay: f.y }) } : R.fly ? PL.fly(em, [to, m.y + R.fly.up], R.fly.v, { foe: f, look: m.facing }) : PL.walk(em, to, { near: R.near, foe: f, look: m.facing }), go = P.mx, over = !!(f && R.drop) && Math.abs(f.x - em.x) < R.drop && f.y < em.y; if (R.drop) em.wv.cur = over ? 1 : 0;
    e.lost = !!way; if (!way) e.at = null;
    e.held = go && Math.abs(em.vx) < 1 ? (e.held || 0) + dt : 0;
    return { ...P, dash: q.out || late, jump: P.jump || em.boost && em.vy > 0 && A.solidAt(em.x + go * 1.5, em.y - 1), fire: !!f, ...ward(e, em, f, dt), ...(over && { ax: em.x, ay: em.y - 10 }), ...(f && R.lob && { ax: em.x + Math.cos(R.lob) * side * 10, ay: em.y + Math.sin(R.lob) * 10 }) };
  }
  // 連れて来た人が、話の中で艦へ戻る会話 → だれか（プ：romtools/gunhazard_between.py の VARIED）。面の表の欄 home と違い、傷ついて引く決まりは替わらない
  const PART = { '7-1:go': who => who === 'axel', '9-2:genos': who => who === 'luke', '11-4:lift': () => true };
  // いま一緒に戦っている人の名（引いた後・機体を失った後は無し）
  const beside = w => w.wing && !w.wing.gone && !w.wing.wing.out ? w.mates.who : null;
  const tell = (w, e, k) => { e.say = e.who.lines[k]; }, speak = (w, K, text) => TK.tell(w.st, K.game, [{ who: K.face, text: K.name + '：' + text }]);
  // この任務を休んでいるか
  const resting = w => { const q = w.mates && w.carry.wing && w.carry.wing[w.mates.who]; return !!q && q.out === 'rest'; };
  // 出撃前に選べる人：面の並び order（任務の順）で、面 id までに艦に乗っている人（欄 away の面では、話の中で別の所に居る）。飛ぶ面 aloft へは、機体では付いて来ない（測：原作も出ない）
  const aboard = (order, id, aloft) => Object.keys(WHO).filter(k => WHO[k].from && (!aloft || ROLE[WHO[k].role].call) && !(WHO[k].away || []).includes(id) && order.indexOf(WHO[k].from) >= 0 && order.indexOf(WHO[k].from) <= order.indexOf(id));
  // 出る所（地図の横 px）：面の表か、面の欄 wingAt。選んで連れて来た人（欄 along）は、原作と同じで自機の居る所。自機が人として歩いている間は出ない。後から出る時は、画面の左の外から来る
  const spot = (w, Q) => { if (!Q.along) return Q.at ?? w.st.wingAt; if (w.m.crew) { Q.late = 1; return null; } return Q.late ? w.st.camL - 24 : w.st.mx(w.m.x); };
  // 出る：機体を、spot の床に置く。MECHS：機体の表
  function join(w, Q, q, MECHS) {
    const K = WHO[Q.who], x = w.st.X(spot(w, Q)), e = RD.mech(w, K.mech, K.body || MECHS[K.mech], K.arms(RD.gunLv(w.m)), x, A.groundAt(x, w.m.y + 3), { pilot, role: ROLE[K.role], who: K, wing: q, tag: K.name, ...K.look }); e.w.m.skin = K.skin;
    e.hp = e.hp0 * q.hp; if (!q.met) { q.met = 1; tell(w, e, 'join'); } return e;
  }
  // 脱出した人：伏せて待ち、自機がそばで止まると走ってくる。敵は人をねらわず、伏せた人の上を弾が通る（欄 thru）。名前のある仲間は、ここでは死なない（docs/WINGMAN.md）
  const come = (w, em) => RD.firm(w.m) && !w.m.crew && Math.abs(w.m.x - em.x) < CALL && Math.abs(A.groundAt(w.m.x, w.m.y) - A.groundAt(em.x, em.y)) < 3;
  const manPilot = (w, e, em) => { const d = w.m.x - em.x, go = come(w, em) && Math.abs(d) > REACH / 2; return { mx: go ? Math.sign(d) : 0, crouch: !go, ax: em.x + (Math.sign(d) || 1) * 10, ay: em.y }; };
  const bail = (w, e) => { if (!e.who.crew) return null; const m = e.w.m, y = A.groundAt(m.x, m.y + 1); return isFinite(y) ? RD.member(w, e.who.crew, m.x, y, { pilot: manPilot, thru: 1, tag: e.who.name }) : null; };
  // 拾えたか：人が、止まっている自機の足もとに着いた
  const picked = (w, man) => come(w, man.w.m) && Math.abs(w.m.x - man.w.m.x) < REACH;
  // 任務の始め：前の任務の様子 all から、次の任務 id の始めの様子を作る。拾えなかった仲間は、次の任務を 1 つ休む。拾われた・自分で引いた仲間は、満ちて戻る。同じ任務のやり直しでは、始めた時の様子に戻る
  const muster = (all, id) => Object.fromEntries(Object.entries(all || {}).filter(([, q]) => q.at !== id ? q.out === 'lost' : q.rest).map(([k]) => [k, { hp: 0, rounds: 0, out: 'rest', rest: 1, at: id }]));
  // 支援砲撃の 1 拍：e は体の無い僚機（gone）。照準 at は世界の所、v は速さ（m／f）
  function shell(w, e, dt) {
    const s = w.st, m = w.m, q = e.wing, C = e.role.call, k = 60 * dt, top = s.Y(s.camT), mid = [s.X(s.camL + s.vw / 2), s.Y(s.camT + 112)], from = p => A.callFrom(p.x, p.y, [s.X(s.camL), top]), seen = f => { const p = PL.bodyOf(f); return p.y < top && p.y > s.Y(s.camT + 224) && from(p); };
    if (e.say && !(s.msgT > 0)) { speak(w, e.who, e.say); e.say = ''; }
    if (m.crew || !(m.hp > 0) || q.out && !e.shot) { e.at = null; return; }
    e.t += dt; if (e.shot) { if (w.shots.includes(e.shot) || e.t < C.wait) return; e.shot = null; e.foe = null; if (!(q.rounds > 0)) { q.out = 'empty'; tell(w, e, 'empty'); return; } }
    if (!e.foe || !(e.foe.hp > 0) || (e.think -= dt) <= 0) { e.think = HOLD; e.foe = choose(w, e, m, e.role, seen); if (!e.foe && !q.deaf && choose(w, e, m, e.role, () => true)) { q.deaf = 1; tell(w, e, 'deaf'); } }
    if (!e.foe) { e.at = null; return; } if (!e.at) { e.at = mid; e.v = [0, 0]; }
    const to = PL.bodyOf(e.foe), d = [to.x - e.at[0], to.y - e.at[1]]; e.v = e.v.map((v, i) => v + (d[i] / C.lag - v) * Math.min(1, k / 2)); e.at = e.at.map((a, i) => a + e.v[i] * k);
    const gun = d.every(v => Math.abs(v) < C.near) && from({ x: e.at[0], y: e.at[1] }); if (gun) { e.shot = A.callShot(w, C.arm + RD.gunLv(m), gun); e.t = 0; q.rounds--; }
  }
  // 1 拍。Q：面の表の欄 wing { who, at, home, way }。way：引く向き（1 右・−1 左。無ければ敵の少ない側）。home：原作の会話が帰る時を決めている人は、その会話まで失わない（原作の筋。弾が尽きても付いてくる。引く境目まで傷つくと、画面の外へ下がって身を隠し、弾が当たらない。会話は無線で届く）。面をまたぐ様子 q は w.carry.wing[who]：hp 耐久の割合、rounds 残りの弾、out 引いた・会話で帰った・脱出した・拾われた・休み、at どの任務の様子か
  function step(w, Q, MECHS) {
    if (!Q || !w.st || w.enter) return;   // 自機が動けるようになってから。先に艦から出る所は、始まりの動きの絵が見せる
    const all = w.carry.wing || (w.carry.wing = {}), q = all[Q.who] || (all[Q.who] = { hp: 1, rounds: ROLE[WHO[Q.who].role].rounds, out: '', at: w.carry.task });
    if (ROLE[WHO[Q.who].role].call) { const K = WHO[Q.who]; if (!w.wing) { w.wing = { who: K, role: ROLE[K.role], wing: q, gone: 1, t: 0, think: 0 }; if (!q.met) { q.met = 1; tell(w, w.wing, 'join'); } } shell(w, w.wing, 1 / 60); return; }
    if (!w.wing && spot(w, Q) == null) return;
    if (!w.wing) { if (resting(w) && !q.met && !(w.st.msgT > 0)) { q.met = 1; speak(w, WHO[Q.who], WHO[Q.who].lines.rest); } if (q.out) return; w.wing = join(w, Q, q, MECHS); w.wing.fired = 0; }
    const e = w.wing, em = e.w.m; if (e.say && !(w.st.msgT > 0)) { speak(w, e.who, e.say); e.say = ''; }
    if (e.man && picked(w, e.man)) { w.enemies.splice(w.enemies.indexOf(e.man), 1); e.man = null; q.out = 'saved'; tell(w, e, 'saved'); w.m.ev.push(['ride']); }
    if (e.gone) return;
    q.rounds -= (e.spent || 0) - e.fired; e.fired = e.spent || 0; q.hp = Math.max(0, e.hp / e.hp0);
    if (Q.home && q.hp <= e.role.low) { e.hp = Math.max(e.hp, 1); e.thru = 1; }
    if (!(e.hp > 0)) { q.out = 'lost'; e.gone = 1; e.man = bail(w, e); tell(w, e, 'lost'); return; }
    if (!q.out && (q.hp <= e.role.low || q.rounds <= 0 && !Q.home)) { q.out = q.hp <= e.role.low ? 'hurt' : 'empty'; e.think = 0; tell(w, e, q.out); }
    const heard = [].concat(w.st.told), bid = Q.home && heard.includes(Q.home) || heard.some(id => PART[id] && PART[id](Q.who)); if (bid) e.order = 1; if (e.order && !q.out && !(bid && TK.talking(w.st))) { q.out = 'home'; e.think = 0; }   // 帰れと言われた会話が終わったら帰る
    if (q.out) { const [l, r] = view(w); if (em.x < l - OUT || em.x > r + OUT) { e.gone = 1; w.enemies.splice(w.enemies.indexOf(e), 1); } }
  }
  // 画面の文：だれが、残りの耐久と弾はどれだけか
  const status = w => { const e = w.wing; if (!e) return resting(w) ? '　' + WHO[w.mates.who].name + '機 休み' : ''; const q = e.wing; if (e.role.call) return '　' + e.role.name + ' ' + (q.out ? '弾切れ' : '残り ' + q.rounds + ' 発'); const d = Math.round((e.man || e).w.m.x - w.m.x); return '　' + e.who.name + '機 ' + (q.out === 'saved' ? '乗員を収容' : e.man ? '脱出。乗員は' + (d > 0 ? '前方 ' : '後方 ') + Math.abs(d) + ' m' : q.out === 'lost' ? (e.who.crew ? '脱出' : '大破') : e.gone ? '後退した' : q.out ? '後退中' : '耐久 ' + Math.ceil(q.hp * 100) + '%' + (e.role.unit === '' ? '' : '　' + (e.role.unit || '弾') + ' ' + Math.max(0, Math.ceil(q.rounds))) + (Math.abs(d) > e.role.far ? (d > 0 ? '　前方 ' : '　後方 ') + Math.abs(d) + ' m' : '')); };
  // レーダーを持つ僚機が、そばに居るか
  const scan = w => { const e = w.wing; return !!(e && !e.gone && e.role.scan); };
  // 印を付ける物：戦っている僚機か、拾われるのを待つ人
  const shown = w => { const e = w.wing; return e && (e.man || !e.gone && e) || null; };
  // 支援砲撃の照準：今の所（8 f おきに点滅する）
  const mark = w => { const e = w.wing; return e && e.at && e.role.call && (w.st.f & 8) ? e.at : null; };
  const api = { ROLE, mark, WHO, CALL, beside, step, status, shown, scan, resting, muster, choose, aboard };
  if (node) module.exports = api; return api;
})();
