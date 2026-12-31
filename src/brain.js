// 行動の脚本：原作の敵の頭脳を、原作の表のまま動かす係。ガンハザード（$C4:758C・$C1:EBC3）の脚本を assets/original/gunhazardbrain.js から読む。docs/GUNHAZARD.md の「敵の頭脳」。
// 脚本は「どちらへ行きたいか・跳ぶか・撃つか」だけを決め、体は機体と同じ物理が動かす。1 f に、条件の列を上から見て、今の態の命令を 1 つ行う。
const BRAIN = (function () {
  const node = typeof module !== 'undefined', B = (node ? require('./data.js') : DATA).GHBRAIN;
  const s16 = v => (v > 32767 ? v - 65536 : v), ALL = 255, STAY = 1, HERE = 2, LEG = 90, KNEEL = 17, RISE = 16;   // ALL：条件の列を最後まで見る。命令の返す値：STAY 次の f も同じ命令、HERE 命令が自分で行き先を決めた。無ければ次の命令へ。LEG：脚で踏みこんで足が離れるまで待つ限り f（原作は 1 f で跳ぶ）。KNEEL・RISE：しゃがみ終わるまでと、立ち終わるまでの f（読 $C1:F7F8・F821。実 17 と 16）。盾の箱は、しゃがみ始めてから立ち始めるまでの 50 f 出ている
  // 頭の中身。go 動いてよい、dir 行く向き、fast 速い動き、auto 撃ち続ける [主, 副]、look 自機を向くか（0 なら行く向き）、goal 行きたい所（画面の左端から px）、home 置き場の横（湧いた敵は null）
  // go：進んでいるか。出たばかりの敵は進んでいて（体の状態 $34 の 8000 は「止まれ」の命令で立つ。読 $C1:F75B）、脚本を替えても前のまま
  const every = (gap, rank) => gap + 10 - (rank >> 1);   // 撃ち続ける時の間 f（読 $C4:73E1）。gap は武器の間
  const start = (id, dir, home = null, go = 1) => ({ id, home, dir, go, fast: 0, auto: [0, 0], cd: [0, 0], look: 0, goal: 0, jump: 0, down: 0, duck: 0, gone: 0, level: 0, burn: 0, sink: 0, hold: 0, f: 0, ...first(id) });
  const first = id => ({ at: B.scripts[id][0], i: 0, f: 0, till: ALL });
  const go = (b, at) => { b.at = at; b.i = 0; b.f = 0; return HERE; };
  const swap = (b, id) => { b.id = id; b.back = null; b.sole = 0; Object.assign(b, first(id)); return HERE; };
  const head = (b, o, x) => { b.dir = x < o.x ? -1 : 1; return Math.abs(x - o.x); };
  const land = o => !o.air && !(o.sea !== null && o.self.br.burn), mark = (b, v, on) => { if (v & 0x200) b.auto[0] = on; if (v & 0x100) b.auto[1] = on; };
  // 体の様子 o（gunhazard.js の body）：x・y 画面の px（x は今の速さから止まる所、at は今いる所。行き先と比べるのは x、離れすぎ・画面の外を見るのは at。y は足もと。sy は物の位置）、tx・ty・tface 相手の所と向き、air 宙、vy 上へ正、wall 行く向きの壁、ramp その壁が急な坂（原作は歩いて登るので、跳び越える間も元の命令の時を進める。止めると、坂のたびに行き過ぎる）、thin 降りられる床の上、low 残りの耐久の割合、hurt この f に傷を受けた、order 面の段取りが引かせる、t 出てからの f、phase 面の段取りの段、dice(n) 0〜n−1
  // 探照灯で探すヘリ（読 $C4:7E54）：横 side px に地形があれば離れて昇る。灯の真下 at の列を step px ずつ steps 回下へ見て、地形があれば、その over px 上まで高さを合わせ、自機がいれば（rest f に 1 度）ロケットを呼ぶ。どちらも無ければ降りる
  const LAMP = { side: 80, at: -32, step: 16, steps: 9, over: 128, climb: 4, low: 252, push: 0x1800, rest: 120 };
  function scout(b, o) { b.go = 1; const L = LAMP, side = o.solid(-L.side, 0) ? 1 : o.solid(L.side, 0) ? -1 : 0; b.push = side * L.push; if (side) { b.level -= L.climb; return 0; }
    if (b.heat > 0) b.heat--; let way = 1; for (let k = 1; k <= L.steps; k++) { const y = k * L.step; if (o.solid(L.at, y)) { way = o.sy + y - L.over < b.level ? -1 : 1; break; } if (!b.heat && o.spot(L.at, y)) { o.strike(L.at, y); b.heat = L.rest; } }
    b.level = Math.min(L.low, b.level + way * L.climb); return 0; }
  const DEEP = 32;   // 泳ぐ機体が、水面から下に保つ深さ px（読 $C4:7B6B）
  const SNIPE = { side: 24, at: 4, up: 64, low: 112, near: 6 };   // 読 $C1:FD13：画面の端から目標まで、横がそろったと見る幅（中にいる間は行くのをやめる）、相手より何 px 上か（横の間の半分を足す）、これより低くなる時は撃たずに次へ、撃ってよい縦の差
  const COND = {
    face: b => { b.look = 1; }, faceHero: b => { b.look = 2; }, hero: b => { b.sole = 1; },   // hero：割りふりによらず、自機を狙う（読 $C4:7979）
    faceGo: b => { b.look = 0; }, end: () => HERE, skip: () => 0, hover(b) { b.go = 1; },   // hover：床から浮いて進む体の係（$C4:7A10）。いつも行く向きへ動く
   
    ordered: (b, o) => o.order, wall: (b, o) => o.wall && land(o), block: (b, o) => o.wall, weak: (b, o) => o.low <= 0.25, half: (b, o) => o.low <= 0.5, rage: (b, o) => o.low <= 0.5 && !b.raged && (b.raged = b.fast = 1), spent: (b, o) => o.low <= 0, hurt: (b, o) => o.hurt, hurtBeat: (b, o) => o.hurt && o.t & 256,
    closer: (b, o, n) => Math.abs(o.tx - o.x) < n,
    strayed: (b, o, n) => b.home !== null && Math.abs(b.home - o.cam - o.at) >= n && (b.dir = b.home - o.cam < o.at ? -1 : 1),   // 離れすぎた時だけ、置き場の方へ向く（読 $C4:7BAE）
    offscreen(b, o, n) { const m = s16(n); if (o.at > -24 - m && o.at < 280 + m) return 0; b.dir = o.at < 128 ? 1 : -1; return 1; },
    phase: (b, o, n) => o.phase >= n, stateIs: (b, o, n) => (n === 11 ? o.low <= 0 : n === 0 && land(o)),   // 体の状態（欄 $34 の下 4 bit。読 $C1:EBCD・$C4:777A）：0 床にいる、11 耐久が尽きた
    foot: (b, o) => land(o), high: (b, o) => o.ty - o.y < -64,
    low(b, o) { if (land(o)) b.sink = !(o.t & 63) && o.thin && !(o.tvy > 0) && o.ty - o.y >= 24; else b.sink = 0; return o.sy >= 208; },   // 画面の下の端に近い。ついでに、下の相手へは、すり抜け足場を降りる（相手が昇っている間は待つ。読 $C4:7ACD）
    bared: (b, o) => b.broke,   // 体に付いた別の物（面 4-4 のボスの回転翼）が壊れて無い（読 $C4:7BE3）
    faceMate(b, o, key) { const q = o.marks[key]; b.look = 0; b.turn = q ? Math.sign(q.x - o.self.x) : 0; },   // 印に入っている相手の側を向く（読 $C4:78E5）
    scout, drift(b, o, n) { if (!(o.t & 63)) b.level = (n - 192 + o.dice(16)) * 4; if (o.roof) b.level = Math.min(b.level + 60, 252); else if (o.graze) b.level -= 4; },   // 浮く高さを、64 f ごとに n から 60 px の幅のどこかへ替える。天井に触れた f は 60 px 下げ、床に触れている間は 1 f に 4 px ずつ上げる（読 $C4:7817〜7833。252 は原作の値の限り）
    behind: (b, o) => !(o.t & 63) && Math.abs(o.tx - o.at) >= 24 && (o.tx < o.at ? -1 : 1) !== o.face,   // 64 f ごとに見て、相手が背の側へ 24 px より離れている（読 $C4:7984）
    behindFoot: (b, o) => land(o) && COND.behind(b, o),   // 同じ事を、立っているか歩いている間だけ見る（$C4:7990）
    // 水の中の機体（読 $C4:7B32・7B48）。dry：水の外か、相手が水面より上なら成り立つ。水の中では泳ぎ（浮いて level の高さを保つ）、水面から DEEP px より上へは出ない
    wet: (b, o) => o.sea !== null, dry(b, o) { b.burn = o.sea === null ? 0 : 1; if (o.sea === null || o.sea >= o.hmid) return 1; b.level = Math.max(b.level, o.sea + DEEP); return 0; },
    wetFast(b, o) { b.fast = o.sea === null ? 0 : 1; },   // 水の中ではいつも速い動き、水の外では並の動き（読 $C4:7B89）
    leftOff: (b, o, n) => o.at <= s16(n) - 32,   // 画面の左へ大きく外れた（読 $C4:7745）
    script: (b, o, id) => swap(b, id), goto: (b, o, at) => go(b, at),
    call(b, o, at) { b.back = { id: b.id, at: b.at, i: b.i, f: b.f, till: b.till, run: o.ramp }; b.id = null; return go(b, at); } };
  const fall = (b, o) => { if (b.down) { if (land(o) && b.f < 30) return STAY; b.down = 0; return HERE; } if (o.thin && o.y - o.ty < -10) { b.down = 1; return STAY; } };   // 足場から下の相手の方へ降りる。HERE：降りた
  const AWAY = ['dirX', 'toward', 'leap'];   // 跳ぶ命令の次にあれば、横へ跳ぶ命令（読 $C1:ED8C・ED09 など）。無ければ真上へ跳ぶ（b.sheer）：原作の体は、踏みこむ間に横の速さが 0 まで落ち、宙では横に押されない（測：面 4-4 のボス）
  //  跳ぶ命令の次が「相手の側を向く」なら、踏みこむ前に向く：原作は跳んだ f に横の速さがその向きに替わるが、ここの体は踏みこみに時間がかかり、その間も前の向きへ走ってしまう
  const settled = (b, o, go) => { b.go = go; b.burn = 0; if (!land(o)) return STAY; b.sheer = 0; return 0; };   // 進む・止まるは、跳んだり落ちたりしている間は、着地まで次の命令へ移らない（読 $C1:F712・F75B、体の状態 $34 の 0080）。噴いて浮いている体は、噴くのをやめて降りる（旗 $2E の 0080 を消す）
  const side = (b, o, x, y) => { b.leap = [s16(x), -s16(y)]; head(b, o, o.tx); if (b.leap[0] < 0) b.dir = -b.dir; }, hop = (b, o, gap, x, y, any) => { b.leap = [x, -s16(y) - o.dice(any + 1)]; head(b, o, o.tx - Math.sign(o.tx - o.at) * gap); };   // hop：相手の gap px 手前へ、横 x で跳ぶ。跳ぶ速さは any までのくじで弱まる（読 $C1:ECC8）
  // side：跳びかかる（読 $C1:ED09）：定義の跳ぶ速さの代わりに、leap の [横, 縦] 1/256 px／f で跳ぶ。横は相手の側へ、負なら反対の側へ。向きは、踏みこみ始めに決める
  const ACT = {
    skip() {}, sound(b, o, v) { o.sound((v & 255).toString(16).padStart(2, '0')); } /* 効果音の頼み */, move(b, o) { b.duck = 0; return settled(b, o, 1); }, stop: (b, o) => settled(b, o, 0), dash(b) { b.go = 1; } /* 体の係を、ダッシュの物に替える（読 $C1:F746）。止まっていても動きだす */, wait: (b, o, n) => (b.f < n ? STAY : 0),
    jump(b, o) { b.jump = land(o) && !o.hover && b.f < LEG ? 1 : 0; const next = (list(b)[b.i + 1] || [])[0]; b.sheer = AWAY.includes(next) ? 0 : 1; if (next === 'toward' && b.f === 1) ACT.toward(b, o); const n = list(b).slice(b.i + 1).find(q => q[0] !== 'dirX' && q[0] !== 'toward'); if (n && n[0] === 'lift') b.up = -s16(n[1]); if (n && n[0] === 'leap' && (b.f === 1 || !b.leap)) (n.length > 3 ? hop : side)(b, o, ...n.slice(1)); if (b.jump) return STAY; }, falling: (b, o) => (!land(o) && o.vy > 0 ? STAY : 0),
    dirX(b) { b.go = 1; b.sheer = 0; }, toward(b, o) { b.dir = Math.sign(o.hx - o.x) || b.dir; }, leap(b) { b.go = 1; b.sheer = 0; b.hop = b.dir; } /* hop：跳びかかった向き。宙で向き直っても、体はそのまま飛ぶ */, lift() {},   // lift：定義の跳ぶ速さの代わりに、この速さで真上へ跳ぶ（読 $C1:ED35）。横は歩く速さのまま
    goal(b, o, v) { b.goal = s16(v); }, goalAny(b, o) { b.goal = o.dice(256); },
    range(b, o, far, slack) { const x = o.tx + (o.tx > o.x ? -far : far); b.goal = x < 16 ? 16 * (o.nth + 1) : x >= 240 ? 240 - 16 * o.nth : x; return head(b, o, b.goal) < slack ? 0 : STAY; },   // 間合いを取る。画面の端に掛かる時は、何番目の敵かで 16 px ずつ内へずらし、重ならないように立つ（読 $C1:F176）
    // 目標へ動く。着けば次へ。test：これが成り立つまでは、着いてもそこで止まって待ち、次へ移らない（読 $C1:F372）
    // 噴射で浮いている間は、壁に当たれば、着いたと見て次へ（読 $C1:F2F7）
    reach(b, o, n = 8, test, v) { if (!test && b.burn && o.bump) return 0; const here = head(b, o, b.goal) <= n; if (!test) { b.go = 1; return here ? 0 : STAY; } const now = SEEN[test](o, s16(v), b); b.go = now || !here ? 1 : 0; return now ? 0 : STAY; },
    reachAt(b, o, n) { const gap = b.goal - o.cam - o.x; if (b.f === 1) b.side = Math.sign(gap); b.dir = Math.sign(gap) || b.dir; return Math.abs(gap) < n || Math.sign(gap) !== b.side ? 0 : STAY; },   // 目標が、画面ではなく世界の横 px の時（読 $C1:F315）。通りすぎても着いたと見る
    beside(b, o, far, n) { b.goal = o.tx + (o.tx > o.x ? -far : far); return head(b, o, b.goal) < n ? 0 : STAY; },   // 相手の、自分に近い側の far px 横まで寄る（読 $C1:F1AF）
    besideHero(b, o, far, n) { b.goal = o.hx + (o.hx > o.x ? -far : far); return head(b, o, b.goal) < n ? 0 : STAY; },   // 同じ事を、いつも自機に（読 $C1:F171）
    near(b, o) { const x = Math.abs(o.hx - o.x); return x >= NEAR[0] && x < NEAR[1] && Math.abs(o.hy - o.y) < NEAR[2] ? 0 : STAY; },   // 相手がすぐそばへ来るまで待つ（読 $C1:F1DE）
    reachIn(b, o, n) { const now = b.f >= n; b.go = now || head(b, o, b.goal) > 8 ? 1 : 0; return now ? 0 : STAY; },   // 目標の辺りに n f 居る。早く着いても、そこで止まって待つ（読 $C1:F3D3。測：面 8-5 のボス）
    sway(b, o, n) { if (!(b.f - 1 & 8)) b.goal = o.tx - o.tface * n; return head(b, o, b.goal) < 16 ? 0 : STAY; },   // 相手の後ろへ回りこむ
    swayFront: (b, o, n) => ACT.sway(b, o, -n), away(b, o) { b.dir = Math.sign(o.x - o.tx) || -b.dir; },   // 相手の前へ寄る・相手と反対の側を向く（読 $C1:F421・EDFA）
    auto(b) { b.auto[0] = 1; }, cease(b) { b.auto[0] = 0; }, auto2(b) { b.auto[1] = 1; }, cease2(b) { b.auto[1] = 0; },
    set(b, o, v) { mark(b, v, 1); if (v & 0x8000) o.shoot(0); if (v & 0x4000) o.shoot(1); }, unset(b, o, v) { mark(b, v, 0); }, level(b, o, v) { b.level = (v & 255) * 4 - 768; },   // 欄 $2E：0200・0100 は撃ち続ける（主・副）、8000・4000 は 1 発（主・副）。level：床から浮く高さ px（$C1:EC61）
    // 面で共有する印（番地ごと。読 $C1:F0EC・F510・F5C9・F5B4）：n 以上なら行く・1 足す・自分を入れる・空にする。levelDice：下 8 bit までのくじ＋上 8 bit の高さ。levelMate：印 1CEE に入っている仲間の 16 px 下に並ぶ。居なければくじ、段 15 からは相手の高さ（読 $C1:EEBF）
    ifMark(b, o, key, n, at) { if ((o.marks[key] || 0) >= n) return go(b, at); }, bump(b, o, key) { o.marks[key] = (o.marks[key] || 0) + 1; }, hail(b, o, key) { o.marks[key] = o.self; }, clear(b, o, key) { o.marks[key] = 0; },
    levelDice(b, o, v) { b.level = ((v >> 8) + o.dice(v & 255)) * 4 - 768; }, levelMate(b, o) { const q = o.marks['1CEE']; if (o.phase >= 15) b.level = o.tmid; else if (q && q.hp > 0) b.level = o.midOf(q) + 16; else ACT.levelAny(b, o); },
    goalBy(b, o, n) { b.goal = o.at + s16(n); },   // 今いる所から横へ n px の、画面の横（$C1:EE67）
    goalHere(b, o, n) { b.goal = o.cam + o.at + s16(n); },   // 今いる所から横へ n px の、世界の横（読 $C1:EE43。reachAt と組で使う）
    levelFoe(b, o) { b.level = o.tmid; }, levelHero(b, o) { b.level = o.hmid; }, about(b, o) { o.about(); }, die(b, o) { o.die(); return STAY; },   // 相手と同じ高さへ・振り向く姿（定義の ＋22）を始める・耐久を 0 にする（読 $C1:EEE4・F7ED・F6C2）
    levelAny(b, o) { b.level = (198 + o.dice(48)) * 4 - 768; }, levelHere(b, o) { b.level = o.mid; }, levelBy(b, o, n) { b.level = o.hmid + s16(n); },   // 今の高さ・相手の高さから n px 下に保つ（読 $C1:EEFB・EED4）
    task: (b, o, id, pic) => { if (o.task(id, pic, b.f)) return STAY; if (id === 'C812') b.go = 1; return 0; },   // 立って撃つ・殴る係 C812 が終わると、止まる旗も消えて歩きへ戻る（測：$34 が 9100 → 8486 → 1100）。 係を替える（読 $C1:F915）：殴る・蹴り下ろすなど、脚本の外の 1 つの動き。体の側（gunhazard.js の MOVES）が、終わるまで真を返す
    ifWet(b, o, at) { if (o.sea !== null) return go(b, at); },   // 水の中なら行く（読 $C1:F099）
    burn(b) { b.burn = 1; }, fly(b) { b.burn = 2; b.go = 1; }, coast(b) { b.burn = 0; },   // 噴射で level の高さを保つ。burn：宙にいる間だけ、fly：床からも飛び立つ
    flag(b, o, v) { if (v & 16) b.fast = 1; if (v & 256) b.hold = 1; if (v & 2048) b.bay = 1; }, unflag(b, o, v) { if (v & 16) b.fast = 0; if (v & 256) b.hold = 0; }, put(b, o, field, v) { if (field === 0x36) o.dial(v); },   // 欄 $36：砲の向き（1 周が 0x10000）。旗 0100（hold）の間は、相手を追って回さない
    brace(b) { b.brace = 1; b.go = 0; },   // 座りこむ（読 $C1:F889）。脚本は待たずに進む。姿は体の側が見る
    fast(b) { b.fast = 1; }, slow(b) { b.fast = 0; },
    downElse(b, o, at) { const r = fall(b, o); return r === HERE ? go(b, at) : r; }, down(b, o) { return fall(b, o) === STAY ? STAY : 0; },
    markY(b, o) { b.y = o.wy; }, ifSameY(b, o, at) { if (!land(o)) return STAY; if (Math.abs(o.wy - b.y) < 4) return go(b, at); },
    fire(b, o) { o.shoot(0); }, fire2(b, o) { o.shoot(1); }, volley(b, o) { o.shoot(1); }, burst(b, o, v) { if (b.f >= v >> 8) return 0; if (!(b.f & v & 255)) o.shoot(0); return STAY; },
    until: (b, o) => (land(o) ? 0 : STAY), while: (b, o) => (land(o) ? 0 : STAY), crouch(b) { b.duck = 1; return b.f < KNEEL ? STAY : 0; }, rise(b) { if (b.f) b.duck = 0; if (b.f < RISE + 1) return STAY; b.go = 1; },   // 立ち終わると止まる旗が消え、前に動いていた向きへまた歩く（読 $C1:C992 が ＋34 を書き直す）
    drop(b, o, def, id) { o.drop(def, id); }, crowd(b, o, n, at) { if (o.crowd() >= n) return go(b, at); },   // drop：別の敵を放す。crowd：敵が n 体以上なら行く
    flip(b) { b.dir = -b.dir; }, awayNear(b, o) { b.dir = o.x < 128 ? -1 : 1; }, awayRight(b) { b.dir = 1; }, stay: () => STAY, gone(b) { b.gone = 1; return STAY; }, left(b) { b.gone = 2; return STAY; },
    ifMine(b, o, lo, hi, at) { if (o.hx >= lo && o.hx < hi) return go(b, at); },   // 相手が画面の横 lo〜hi にいれば行く（読 $C1:F0A3）
    ifMineY(b, o, lo, hi, at) { if (o.hmid >= lo && o.hmid < hi) return go(b, at); },   // 相手が画面の縦 lo〜hi にいれば行く（読 $C1:F0BD）
    ifState(b, o, n, at) { if (n & 0x8000 ? o.tman : n === 4 && o.tguard) return go(b, at); }, ifFire(b, o, keys, at) { if (o.tfire) return go(b, at); }, ifFaced(b, o, at) { if ((o.tx - o.x) * o.tface < 0) return go(b, at); },   // 相手の体の状態（4 盾を構えている、負なら機体を降りた人）・自機が撃っているか・相手がこちらを向いているか（読 $C1:EFC2・F009・F01B）
    still(b) { b.still = 1; }, free(b) { b.still = 0; }, lock(b) { b.lock = 1; }, unlock(b) { b.lock = 0; }, turnL(b) { b.turn = -1; }, turnR(b) { b.turn = 1; }, mask(b, o, v) { if (v & 0x4000) b.turn = -1; }, unmask(b, o, v) { if (v & 0x4000) b.turn = 1; },   // mask・unmask：性質（欄 $0A）の印を立てる・消す。4000 は左を向く印（読 $C1:F4EE・F4E6）
      // 宙に浮く体の印：still 進まない、lock 向きを固める、turn この向きへ向き直る（読 $C1:F550・F548・F560・F558・F500・F508）。体の側が見る
    shut(b, o, n) { o.shut(n ? 0 : 1); }, bare(b, o) { o.shut(0); },   // 残りの耐久を n にする・定義の値に戻す（読 $C1:EF2C・EF39）。0 の間は傷つかない。n の値は、面の段取りの側が入れる
    await: (b, o, n) => (o.waits(n) ? STAY : 0), advance(b, o) { o.advance(); },   // 面の段取りの段が n になるまで待つ・段を 1 つ進める（読 $C1:F578・F519）。段を数えていない面では、待たずに進む
    ifClear(b, o, field, bit, at) { if (!b.broke) return go(b, at); },   // 欄 $2E の旗 1000（付いた物が壊れた）が立っていなければ行く（読 $C1:EF96）
    // 相手の反対側へ回り、斜め下に見下ろす高さになった所で、3 つ目の武器を 1 発（読 $C1:FD13）
    snipe(b, o) { const Q = SNIPE; b.goal = o.hx >= 128 ? Q.side : 256 - Q.side; b.go = head(b, o, b.goal) > Q.at ? 1 : 0; if (b.go) return STAY; const y = o.hmid - Q.up - Math.abs(o.hx - b.goal) / 2; if (y >= Q.low) { b.go = 1; return; } b.level = y; if (Math.abs(o.sy - b.level) > Q.near) return STAY; b.go = 1; o.shoot(2); },
    say(b, o, id) { if (b.f === 1 && !o.say(id)) return; if (!o.talking()) return 0; head(b, o, b.goal); return STAY; }, hush(b, o) { if (!o.talking()) return 0; head(b, o, b.goal); return STAY; },   // 会話を始める・終わるまで待つ（読 $C1:F933・EDC7）。原作は会話の間、時が止まる。ここでは止まらないので、始めた時も終わるまで待ち、待つ間は目標の横に留まる
    rank: (b, o, id) => { if (o.over) return swap(b, id); }, script: (b, o, id) => swap(b, id), goto: (b, o, at) => go(b, at),   // rank：自機の主武器の段が、この敵の段より上なら、強い脚本に替わる（読 $C1:F089）
    lot(b, o, ...L) { let r = o.dice(256); for (const [t, at] of L) if ((r -= t) < 0) return go(b, at); } };
  const PHASE = 0xF3BE, NEAR = [8, 72, 40];   // near：横の近い・遠い限りと、縦の限り px
  const SEEN = { 0xF398: (o, v) => o.at + o.cam < v, 0xF3A5: (o, v) => o.at + o.cam >= v, 0xF3C5: (o, v) => o.sy >= v && o.sy < 192, 0xF3B2: () => false, 0xF3B4: (o, v, b) => b.f >= v, 0xF3BE: (o, v) => o.phase >= v };   // reach の test：面の横が v より左・右、画面の縦が v〜192、いつまでも成り立たない（割りこみで抜ける）、v f たつ、面の段が v
  const list = b => B.scripts[b.id || b.back.id][2][b.at], onView = o => o.at >= 0 && o.at < 256 && o.sy >= 0 && o.sy < 256;
  function think(b, o) {
    let n = 0; if (b.id) for (let L = B.scripts[b.id][1], i = 0; i < L.length;) { if (++n >= b.till) break; const [op, ...a] = L[i++]; if (!COND[op](b, o, ...a)) { i++; continue; }
      const [then, ...q] = L[i] || ['end']; COND[then](b, o, ...q); if (then === 'goto') b.till = n; break; }   // 成り立った条件より下の条件は、行き先の態が終わるまで見ない
    while (b.i >= list(b).length) { if (b.back) { Object.assign(b, b.back); b.back = null; } else { go(b, B.scripts[b.id][0]); b.till = ALL; } }   // 態の終わり：割りこみなら元の命令へ、でなければ初めの態へ
    b.f++; if (b.back && b.back.run) b.back.f++; b.jump = 0; if (land(o) && b.f === 1) b.leap = b.up = b.hop = null; const [op, ...a] = list(b)[b.i], r = ACT[op](b, o, ...a); if (r !== STAY && r !== HERE) { b.i++; b.f = 0; }
    for (const k of [0, 1]) if (b.auto[k] && b.gap[k] && (k || onView(o)) && --b.cd[k] < 0) { b.cd[k] = every(b.gap[k], o.rank) - 1; o.shoot(k); }   // every の 10 − 段/2：強い段ほど、わずかに早く撃つ。主の銃の間は、画面の中にいる時だけ数える。副の銃の間と、脚本が名ざしで撃つ命令は、外にいても進み、旗だけが残る（読 $C4:73E1・$C4:7415）。弾が出るのは画面の中に入ってから（src/gunhazard.js の mayFire）
    return b; }
  // 湧く敵：画面の左上がある範囲の表を引く。枠が空いている間だけ、4 f のうち 3 f で数え、間がたつと 1 体。種類は重みのくじで、外れたらすぐ引き直す。返す値 [定義, 出る側, 脚本, 強さの段]
  function wave(q, name, cam, alive, f, dice) { const z = B.waves[name][1].find(([l, r, t, b]) => cam[0] >= l && cam[0] < r && cam[1] >= t && cam[1] < b); if (!z) return null; if (q.z !== z) { q.z = z; q.n = z[5]; }
    if (alive >= z[4] || !(f & 3) || --q.n >= 0) return null; let r = dice(256); for (const [def, side, id, w, rank] of z[6]) if ((r -= w) < 0) { q.n = z[5]; return [def, side, id, rank]; } q.n = 0; return null; }
  return { start, every, think, wave, quota: name => B.waves[name][2], level: name => B.waves[name][0] /* 面の強さの段 */, foes: B && B.foes, posts: B && B.posts, boxes: B && B.boxes, traps: B && B.traps, guns: B && B.guns /* 回る砲台 */, seats: B && B.seats /* 腕の付け根 */, crews: B && B.crews, cast: B && B.cast };
})();
if (typeof module !== 'undefined') module.exports = BRAIN;
