// 遊びの決まり：面の表 STAGES・機体の表 MECHS・作品の表 GAMES・ミッションの表 MISSIONS と、世界の作り方（makeWorld・applyMech）。
// 画面（src/page.html）は描き方・入力・表示だけを持ち、遊びの決まりはここから引く（段階 3。設計の見直し 2 回目の g）。
// 画面で選ぶ値（重力の倍率・噴射の強さ・機体・敵の武器・レイノス2 の武器）は、引数 opt で受け取る（このファイルは画面の部品を見ない）。
const GM = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : SIM;
  const ST1 = node ? require('./stage1.js') : { stage1Enemies, stage1Marks };
  const M = node ? { S1B: require('./stage1boss.js'), S2: require('./stage2.js'), S3: require('./stage3.js'), L1: require('./leynos1.js'), LS: require('./leynos.js'), VS: require('./vscene.js'), GH: require('./gunhazard.js') } : { S1B, S2, S3, L1, LS, VS, GH };   // 面の進行の係
  const AR = (node ? require('./data.js') : DATA).L2ARMOR;   // レイノス2 の装甲の表（l2scene.js の頭の注。盾の行は表 L2SHIELD の番号。守り p の行は [1000 − 6p, 400p]）
  const TK = node ? require('./talk.js') : TALK;   // 会話の係
  const RD = node ? require('./ride.js') : RIDE;   // 機体の乗り降り
  const WG = node ? require('./wing.js') : WING;   // 僚機
  const PL = node ? require('./pilot.js') : PILOTS;   // 操縦者の共通の部品
  const NT = node ? require('./note.js') : NOTE;   // 知らせの係
  const { wayV, wayLen } = node ? require('./vmove.js') : VMOVE;   // ヴァルケンの空の重さ px/f²（原作の値）
  const CV = node ? require('./cam.js') : CAM;   // 画面の送りと拡大縮小
  const FL = node ? require('./field.js') : FLD;   // 面の地図（一時停止の小さい地図）
  const { S1B: s1b, S2: s2, S3: s3, L1: l1, LS: ls, VS: vs, GH: gh } = M;
  const PX = A.gameUnits('v').px;   // ステージ1 と試験場の 1 px の長さ（ヴァルケン）
  const S1EN = ST1.stage1Enemies(PX), S1MARKS = ST1.stage1Marks(PX);   // ステージ1 の敵と物（原作の配置表から。stage1.js）
  const LYGROUND = [[-400, 400, 0, -10, 0]]; // [左, 右, 上面, 下面, 片面か]
  const FIELD = [[18, 24, 26, 20, 0], [34, 44, 16, 9, 0], [-30, -22, 30, 14, 0], [60, 64, 40, 2, 0], [-10, 6, 2, -2, 0], [-70, -66, 60, -20, 0], [90, 94, 60, -20, 0], [-70, 94, 64, 60, 0], [-70, 94, -20, -24, 0]]; // 試験場の箱 [x0, x1, 上, 下]（m）。外枠つき
  // ── 機体の表（画面の「機体」の欄の値 → 機体）。ユーザーの決定 2026-12-04：機体を選んで、どの面にも出られる。武器は機体の作品の物。耐久力は面の単位に直して機体の比を保つ ──
  //  game：機体の作品（武器の一式）。pset：値の組。hpJ：耐久力 [J]（ユーザーの決定 2026-12-04：J でそろえる。weapon-scale-proposal 11 章）：
  //  ヴァルケン 256（威力 1 ＝ バルカンの 1 あたり）＝ 669 kJ、レイノス 16（1 ＝ バルカン 18）＝ 753 kJ、レイノス2 700（傷 1 ＝ L2K）＝ 1266 kJ。別の作品の面では、機体の J ÷ 面の作品の自機の J を倍率にする
  //  name：画面の名前。hp：耐久力（作品の単位。原作）。art：関節で描く部品の絵（page.html の MECH_ART の行）。pic：1 枚の絵（胴の向きに回す）。どちらも無い機体はヴァルケンの自機の部品の絵
  const MECHS = { v: { game: 'v', name: 'AS-117A ヴァルケン', pset: 'valken', hp: 256 }, l: { game: 'l', name: 'AS-5E3 レイノス', pset: 'leynos', hp: 16, art: 'leynos' }, l2: { game: 'l2', name: 'AS-7ES レイノス2', pset: 'l2', hp: 700, art: 'l2b1' } };
  const mechJ = k => MECHS[k].hp * A.GAME_U[MECHS[k].game].hit * A.DMGJ;   // 機体の耐久力 [J]
  for (const n in A.L2BODY) if (n !== '1') MECHS['l2b' + n] = { game: 'l2', body: n, name: A.L2BODY[n][0], pset: 'l2b' + n, hp: A.L2BODY[n][2], art: 'l2b' + n };   // レイノス2 の機体 8 機（段階 4-2。試作 194）。耐久力は HIT POINT（解析 04）を同じ単位で。番号 1（LEYNOS 2）は今までの l2
  for (const n in A.GHBODY) MECHS[n === '1' ? 'g' : 'gh' + n] = { game: 'g', name: A.GHBODY[n].name, pset: 'gh' + n, hp: A.GHBODY[n].hp, subs: A.GHBODY[n].subs, art: 'gh' + n };   // ガンハザードの自機 5 機（docs/GUNHAZARD.md）。原作で始めに乗る、いちばん小さい機体が g
  // 人型の敵の機体（段階 6-3。決定 2026-12-16「人型の敵の機体も選べる」）。値の組と耐久力は敵として出る時と同じ、武器は機体の作品の一式。行は、その敵を出す所が持つ表から
  Object.assign(MECHS, { suit: { game: 'v', name: '敵メカ 種類 10（ステージ1）', pset: 'suit', hp: A.KINDS.suit.hp, art: 'suit' }, walker: { game: 'v', name: '敵メカ 盾持ち 種類 1A（ステージ1）', pset: 'walker', hp: A.KINDS.walker.hp, art: 'walker' } }, vs.mechs, l1.kit.mechs());
  // ── 面の表（面の名前 → その面の決まり）。面の名前は「作品:場面」（v:0〜v:17 ヴァルケンの場面。ステージ1〜3 は場面 0〜3、l:1〜l:8c レイノスの面、l2:1〜l2:7 レイノス2 の任務、t:zerog・t:flat 試験場。2026-12-16 案 D）。面ごとの違いは、この表と、面の進行の係（S1B・S2・S3・L1・LS・VS）にだけ置く（整理 2026-12-16）──
  //  game：作品（名前の「:」の前。v ヴァルケン・l レイノス・l2 レイノス2。試験場 t は ''）。sc：場面（名前の「:」の後）。ly：レイノスの画面（幅 320 px・1 px ＝ 19 cm）
  //  look：見た目（背景の描き方の名前。どの面も持つ。描き方は page.html の表 BG：s1・s2・s3・vs・l1・ls・試験場の zerog・flat）。test：試験場の表示（'zerog' 無重力の箱、'flat' 平地と目盛り）。g：重力（'sel' は画面で選んだ値、1 は 1 G のまま、0 は無重力）。thr：噴射の強さの欄（背中・肩）を使う。zg：いつも無重力の操作
  //  solids・enemies：面が始めから持つ地形と敵（無ければ進行の係が置く）。init(nw)：世界を作ったあとに呼ぶ。mod：進行の係（step と、あれば input・ghost＝無敵のときの決まり）。画面の端でやられる決まりは面でなく作品の物（下の offScreen。設計の見直し 82）
  //  clear(w)：クリア（4 秒後に next(w) の面へ）。lost(w)：失敗のわけの文（無ければ偽。自機がやられたのは「やられた」として同じ道へ。3.5 秒後に再開点からやり直し）。go(w)：すぐ進む面。end(w)：作品の最後（ミッションのクリア）
  //  film(w)：作品の最後（after の返事 end）に流す結末の動画の名前（画面の filmPlay。無ければ流さない）
  //  start(c)：面に入った時の決まり（c は持ち越す物 carry。世界を作る前に 1 回）。ヴァルケンの得点で決まる武器（検証 315.1。プ＋実）はここ
  //  goal()：結末を分ける目標の場面なら、果たしたか（真偽）。ほかは null。bgm(w)：曲の名前。ミッションの決まり
  //  se：面の始めに鳴る音の番号（表 SEIN）、talk：面の始めの会話（表 OPEN）
  //  enter：面の始まりに自機が入ってくる動き（検証 335。表 ENTER。無ければ係が置いた所に止まって立つ）
  const STAGES = {};
  // 面の始まりの動き（検証 335 章。プ＋実：romtools/scratch/verify/vscenestart.py で原作の場面替えから測った）。数は原作の地図の px・px/f（縦の速さは上が正）
  //  重力のある場面 { x, up, vy, to: [横, 縦] }：横 x、着いた時より up 高い所から、縦の速さ vy で跳びこみ、to に着く（to の縦は胴の中心で、その下の床に着く）。
  //   縦の速さは空の時間の速さ κ（sim.js の airK。決定 A）を掛け、横の速さは「to に着く」から物理で決める（原作の重さは本物の 7.6 倍なので、原作の px/f のままだと行き過ぎる）
  //  無重力の場面 { at: [横, 縦], v: [横, 縦] }：そこから、その速さで流れて入る
  //  打ち出し { push: { at: [横, 縦], up, len, v }, hold }：受け台が体の全体を押して（sim.js の shiftV。どの部分にも同じ速さの増えなので回らない）、at から up f で速さ v px/f まで速くなり、len px 進むと放す。放してから hold f は操作が効かない。
  //  自動で飛んで入る { at, fly, up, to, pack }：at から、着く所より up 高い所へ寄りながら横 fly まで飛び、そこで操作が戻って to に落ちる。pack は背負って入り、放す時に切り離す物（表 PACK）
  //  乗って入る { hold }：係が置いた所に立ったまま、hold f は操作が効かない
  //   打ち出しに fly と to があれば（重力のある場面）、放した高さのまま横 fly まで自動で飛び、そこで操作が戻る。打ち出す速さ v は書かず、fly から落ちて to に着く速さにする（上と同じ決め方。原作の速さ × κ に近い）。打ち出しの時間 up は 1/κ 倍
  // 場面の始めの処理が頼む音（$80:9EF9・$80:A00A。プ。場面 0 の $17（$80:9D7E）は鳴り続ける音なので表 ENTER の欄 hum。場面 6 の $63（$80:9FF4）は鳴り続ける音なので、表 ENTER の欄 hum に置く）
  // 面の始めの会話の行 [待つ f, 文の番地, 文の無い版の文, その秒] の並び（$84:A285 を呼ぶ 4 場面。検証 517.1。プ＋実）：前の会話が出ている間は、終わるのを待つ（原作は会話の間、時計が止まる）
  //  場面 0（試作 612。プ）：艦の艦長が 32 f（$82:E2CB）、自機が、味方 2 機のあと自分の番でせり上がり始める時（$82:8AB2。表 ENTER の way の終わり）
  const OPEN = { 'v:0': [[32, '8835', 'コロニーへ突入する。目標は、中で造られている戦艦だ', 5], [478, '8824', '出るぞ！', 3]], 'v:1': [[4, '8ADF', '全機発進。岩は目で見て避けろ', 4]], 'v:2': [[10, '8CDC', 'アーク・ノバに取りつけ（艦の上に足を着けると磁石で立てる）', 4]], 'v:3': [[144, '8E38', 'そこをどけ！', 3]], 'v:8': [[128, '9853', 'シャトルを壊せ。相手は 1 機だけだ', 5]] };
  function opening(w) { const s = w.st, S = STAGES[w.stage], q = S.talk[s && s.opened || 0]; if (!s || !q || !(w.m.hp > 0)) return; A.perFrame(s, DT, A.gameUnits(S.game).fps, () => { s.openF = (s.openF || 0) + 1; }, 'openAcc');
    if (s.openF >= q[0] && !TK.talking(s)) { s.opened = (s.opened || 0) + 1; TK.say(s, S.game, q[2], q[3], q[1]); } }
  const SEIN = { 'v:9': '1b', 'v:12': '1b' };
  const WINGS = { 'v:0': { who: 'harman', at: 1300, home: '89BA' }, 'v:11': { who: 'kurtz', at: 110 }, 'v:12': { who: 'kurtz', at: 1000 }, 'v:13': { who: 'kurtz', at: 110 }, 'v:fuel': { who: 'kurtz', at: 2850 }, 'l:1': { who: 'giuza', at: 420 }, 'l:2': { who: 'giuza', at: 300 }, 'l:guns': { who: 'chief', at: 240 }, 'g:2-7': { who: 'clark', at: 560 }, 'g:2-8': { who: 'clark', at: 520 }, 'g:3-3': { who: 'emil', home: '3-3:won', way: 1 }, 'g:7-1': { who: 'bishop', home: '7-1:boss', way: -1 } };   // 面の表の欄 wing：連れて行く僚機（src/wing.js）と、出る所（地図の横 px）。home：原作の会話でその人が艦へ帰される時の、会話の番地。at は、自機が着く所（表 ENTERS）の少し先。会話の筋で、その人が隣に居て、失っても後の会話と食い違わない面にだけ書く（docs/WINGMAN.md）
  const WARNED = ['v:13', 'v:14', 'v:15', 'v:16', 'v:17'];   // 面の表の欄 warned：耐久が少ない警告の会話を「もう出した」印を、始めから立てておく面（原作 $80:A020〜A0CB。検証 527.1。プ＋実）
  //  ride（試作 465。ヴァルケン場面 0）：打ち出し機のある艦に乗って入る。艦は way［この f まで, 速さ [横, 下] px／f, その間の加速 [横, 下] px／f²（無ければ 0）］で進み、at − 進む長さ の所から出て、着いた所が push の at になる。far：乗っている間だけの奥の景色（面の表の欄 far の名前）。
  //   放す前の lift［f, px／f］で床の下から持ち上がり、そのあと push。mates：先に同じ打ち出し機から出る味方の、持ち上がり始める f（横の速さは push の v。原作の値）。僚機の出る面（欄 wing）では、その僚機で、休みなら出ない。ram：ぶつかる f at・爆発の絵 art（無ければ音だけ）・音 se、boom：その間の爆発 span［始め, 終わり, 何 f ごと］・広がり spread［横, 縦 px］・音 se。hit：打ち出し機から見た、爆発する所 [横, 下 px]。
  //   cam：味方が持ち上がり始めるまで、画面の左の端を置く所（無ければ自機を追う）。そのあとは自機を追う点へ 1 f に 1 px で寄る（cam.js の follow。原作も同じ。実）
  //   hum：続く音（17 とどろき）、se：持ち上がる音（26。押し出すまで続く）。値は実（vopen0.py）とプ（音の番号）。
  //   fly・to【案】：原作は 1064 で放され、(1308, 204) に着いて 1348 で止まる（空では横の速さが毎 f 減る）。本物の重さと地面の摩擦では、同じ所に着くと足場の右の端 1440 をこえて落ちるので、手前に着いて同じ 1348 のあたりで止まる値にした。
  //  原作は自機を出すまで描かない。試作は艦の絵の後ろに居る
  //  噴いて出る間（3 面目だけ。残り 64〜32 f）は、体の後ろに噴射の炎（$219A。2 f ごとの 2 枚）
  const LYMATE = { type: 'lyallyd', art: 'lyallyd', ls: 1, cy: 0, hb: [-8, 16, -8, 16] };   // レイノスの味方（飾り）
  // ステージ2・ステージ3・場面 7 の始まり（同じ処理 $82:8AC9 → $82:8ADC。プ＋実：vship23.py）：飛んでいる艦（ステージ1 と同じ艦）の甲板から、時計 6〜50 にせり上がり、右へ打ち出される
  const DECK = { way: [[6, [0, 0]]], lift: [44, 1], mates: [], se: '26', ship: { vart: 's1ship', artOff: [-211, -10], hb: [-93, 266, 15, 63] } };
  //  場面 7 の艦は、大気圏突入で傷ついた後の絵（見える所だけ。左上の点が s1ship より右 144・下 24 px）
  const DECK7 = { ...DECK, ship: { ...DECK.ship, vart: 's7ship', artOff: [-67, 14] } };
  //  gust［px／f, 合わせて］：艦の床が上がり始めてから、星が左へ流れる長さ（$1EC2。検証 508.4。実。描くのは page.html の grainPut）
  const ENTER = {
    'v:0': { note: 'land', ride: { way: [[91, [3, 0]], [188, [2, 0]], [315, [1, 0]], [478, [0, 0]]], lift: [49, 1], mates: [316, 397], ram: { at: [91, 194], art: 'vcloud', se: '69', scrap: [194, 'hull'] }, eye: [222, 35], wake: [[136, 312, 'crash', 142, -54]] /* 出る所が画面の横 272 より左に入ってから（$84:D895。プ＋実） */, hit: [142, 54], se: '26', far: 'space',
      ship: { vart: 's1ship', artOff: [-242, -5], hb: [-124, 266, 20, 63] }, mate: { vart: 's1mate', artOff: [-14, -14], hb: [-14, 28, -14, 35] } },
      push: { at: [728, 71], up: 22, len: 161, v: 8, se: '28' }, fly: 1058, to: [1264, 204], hum: '17l' },
    // ステージ2（段階 0。検証 154.3 と、試作 343 で測った実）：原作は 7.33 px／f で打ち出し、放されたあと画面の横 67 から 198 まで前へ出て止まる。原作の止まり方（0.5 px／f²）は本物の噴射の 20 倍なので、同じ速さで打ち出すと止まりきれず画面の右の端に当たる。
    //  v【案】：前へ出る距離（stop。画面の横）を原作に合わせ、速さは自機の噴射で止まれる値にした。hold は実（左・右・上を押しつづけても 12 f 同じ動き）
    //  pack：場面 7 と同じ噴射器を背負って出て、流れる画面が止まる f に切り離す（$84:9115 → $84:99FB。プ＋実）
    'v:1': { ride: DECK, push: { at: [67, 122], up: 22, len: 266, v: 6.7, se: '28' }, hold: 12, stop: 198, pack: 'v9pack' },
    // 場面 12：艦の打ち出し機。原作は 286 から 507 まで押し、7.9 px/f で放して、縦 130 のまま 682 まで飛んで操作が戻り、落ちて 864 に着き、915 で止まる（検証 335.1・473.3。実）。試作は摩擦だけで止まり長く滑るので、止まる所が合うように、着く所 to を 825 にする【案】。放してから 682（fly）までは、敵の機体と同じ操縦 chasePad が噴射で高さと速さを保つ
    //  ride（試作 466。実：v12open.py。艦の場所は奥の面の送り $08B0・$08B4）：傷ついた艦が左上から落ちてきて 150 f で床に着き（音 19）、滑って 232 f で止まる。味方 1 機が先に出る。lift【案】：原作は 49 f・49 px。試作の自機は宙で脚が伸び、そこまで下げると艦の下の床に足が着くので、6 px 浅い（出る f は同じ）。試作の 0 f は、原作の画面が明るくなって艦が動き出す所（始まりの処理から 100 f）
    'v:12': { ride: { way: [[150, [2.49, 0], [0, 0.0118]], [232, [2.49, 0], [-0.0063, 0]], [322, [0, 0]]], lift: [43, 1], mates: [241], ram: { at: [150], se: '19' }, wake: [[0, 398, 'shipsmoke', -206, -2], [150, 398, 'shipfire', -206, -2]], hit: [0, 81], se: '26', cam: 51,
      ship: { vart: 's12ship', artOff: [-204, -5], hb: [-196, 392, 2, 90] }, mate: { vart: 's1mate', artOff: [-14, -14], hb: [-14, 28, -14, 35] } },
      push: { at: [286, 130], up: 26, len: 221, v: 7.9, se: '28' }, fly: 682, to: [825, 188] },
    // レイノス 3 面目・4a（どちらも無重力）：シャトルから出る（$2154・$21E2。検証 335.2。4a の横 160 は原作の画面の値で、地図の絵の艦は画面より 59 px 右にある（`l4off.py`。実））。原作は 3 面目が 64 f で 160 px、横 3 px/f から 2 px/f へ遅くなりながら、4a は 48 f で 48 px、横 1 px/f。
    //  押し出される物が押す間に遅くなるのは変なので、放す時の速さまで速くして押す【案】。原作の自機は味方 2 機のあとに出る（3 面目 288 f・4a 336 f 待つ）。
    //  ride（試作 470。検証 335.2。プ＋実：lylaunch.py）：止まっているシャトルから味方 2 機が先に出る。inside：出るまで自機を描かない（シャトルの中）。gone：味方の飾りを消すまでに進む長さ（4a は本物の味方 CREW4（src/leynos.js）に替わる所）。無ければ画面の外まで。
    //  待つのは始めの 1 回だけで、やり直しではすぐ出る（場面 0・12 の艦と同じ決まり）
    'l:3': { ride: { way: [[288, [0, 0]]], lift: [0, 0], mates: [32, 144], inside: 1, mate: LYMATE }, push: { at: [320, 488], up: 8, len: 160, v: 2, fire: ['ljetout', 32] }, hold: 0 }, 'l:4a': { ride: { way: [[336, [0, 0]]], lift: [0, 0], mates: [80, 192], inside: 1, gone: 44, mate: LYMATE }, push: { at: [219, 91], up: 8, len: 48, v: 1 }, hold: 0 },
    // レイノスの重さのある面：宙に出て、落ちて始まる（処理 $1BEE。プ＋実：4b は 4a からそのまま 4.08 px/f で落ちてきて 603 px 下に着く。5・6a は画面の縦 104 から。4c は $A200、6c は $A24C。6b の速さは 4b と同じとみる【推定】）。2 面目は 8 px で差が見えないので入れない
    'l:4b': { x: 427, up: 603, vy: -4.08, to: [427, 720] }, 'l:4c': { x: 335, up: 32, vy: 0, to: [350, 128] }, 'l:5': { x: 160, up: 72, vy: 0, to: [160, 688] }, 'l:6a': { x: 160, up: 56, vy: 0, to: [160, 160] }, 'l:6b': { x: 177, up: 71, vy: -4.08, to: [177, 1472] }, 'l:6c': { x: 53, up: 40, vy: 0, to: [53, 384] },
    // 場面 7（検証 468.2。プ＋実：v7sky.py）：飛んでいる艦の甲板（ステージ1 と同じ艦）から打ち出され、勝手に流れる画面（cruise）の中を約 1100 f 自分で飛び、噴射器を切り離して落ちる。
    //  原作は、画面の横を 263 に止めたまま、奥の景色と敵だけを 4 px/f で流す。試作は本当に 4 px/f で飛んで、地図の左の外から来る。
    //  to【案】：原作の 263 より 1100 px 手前で切り離す。原作は 90 f で落ちて地図の横 657 に着き 666 で止まるが、本物の重力では長く落ち、着いてからも滑る（検証 472.2）。着く所を手前にして、敵の置き場を通りすぎないようにする（ステージ1 の打ち出しと同じ考え方）。from ＝ to − 4 × 1121 f（放してから切り離すまで。時計 90〜1211。原作が放すのは 85）− 183（押す間に画面が進む分）。push.at は画面の横 67。
    //  v：原作の値。重さは背負う噴射器が支えるので、自機の噴射で、原作とほぼ同じ所（stop）に止まる（設計の見直し 121 の 5 章）。
    'v:7': { ride: DECK7,
      push: { at: [-5437, 122], up: 25, len: 183, v: 7.6, se: '28' }, hold: 12, stop: 198, cruise: { v: 4, from: -5504, to: -837 }, pack: 'v9pack' },
    // 場面 8：地図の下の外から上へ飛び上がり、縦 529 で止まる（$8B7B。検証 335.1・462.3。実：横 112、縦 1064 から 535 px、始めの速さ 6.96、1 f に 0.045 遅くなる）。
    //  重さは背負う噴射器が支え、止めるのは自分の噴射（操作が戻るまでの hold f）。噴射のほうが少し強く止まる（1 f に 0.053）ので、止まる所が原作と同じになる速さ 7.55 で入れる【案】
    // 場面 9：背中に付けた噴射器で左上の外から飛んで入り、画面の (173, 90) で噴射器を切り離して落ちる（$8D3C → $84:99FB。実：128 f 飛ぶ。放してから 37 f で 97 px 下・地図で 150 px 先に着く。噴射器は自機と同じ速さで出て、重さで落ちる）。
    //  噴射器は自機の絵の一部（pack）。飛ぶ間は噴射器の力で押す（強さは原作に無いので【案】。表 PACK）。会話で止まる間は無い（K の決定 2026-12-22）
    //  場面 5 は画面の中央に止まって始まるだけで、試作も止まって始まる（画面のどこに見えるかは共通の送り CAM の決まり）。場面 6 は、甲板の上に立ったまま、母艦が降りて止まるまで操作が効かない（$8C1E → $8907。検証 350.5。実：444 f）。母艦の動きは src/vscene.js の RIDE6。hum：操作が戻るまで鳴り続ける音（降下のとどろき。1 f に 63 を頼み、443 f の 6C で止まる。実：vroar.py。音の組は場面ごとに替わり、場面 6 の状態で録れば鳴る）
    'v:6': { hold: 444, hum: '63', fire: 1 }, 'v:8': { at: [112, 1064], v: [0, 7.55], hold: 154 }, 'v:9': { at: [12, 20], fly: 475, up: 97, to: [625, 187], pack: 'v9pack' },
    // レイノス2 の任務 1・4：空から落ちて始まる（検証 425.3。実：352・256 px 落ちる）。横はまっすぐ。2・3 は 0・7 px で差が見えないので入れない
    'l2:1': { x: 320, up: 352, vy: 0, to: [320, 520] }, 'l2:4': { x: 72, up: 256, vy: 0, to: [72, 376] },
    // ステージ3 の外：原作は 7.6 px/f で放され、地図の横 526 で 1.46 px/f まで遅くなり、あとはその速さで流れる（$82:88E5 は 2 px/f より下では減らさない）。試作は止まるまで噴くので、同じ所で止まれる速さで打ち出す【案】。hold は実（時計 85〜109）
    'v:2': { gust: [3, 255], ride: DECK, push: { at: [67, 122], up: 25, len: 183, v: 5.4, se: '28' }, hold: 24 }, 'v:3': { x: 9, up: 16, vy: 0, to: [69, 75] }, 'v:4': { at: [992, 1904], v: [2, 0] }, 'v:10': { x: 128, up: 115, vy: 0, to: [128, 235] }, 'v:11': { x: 16, up: 48, vy: 0, to: [62, 443] },
    'v:13': { x: 16, up: 48, vy: 0, to: [62, 187] }, 'v:14': { x: 16, up: 149, vy: 2, to: [177, 907], hold: 13 }, 'v:15': { x: 16, up: 0, vy: 2, to: [104, 139], hold: 13 }, 'v:16': { x: 128, up: 19, vy: 0, to: [128, 395] }, 'v:17': { x: 16, up: 32, vy: 2, to: [133, 1451] } };
  const throwV = (dx, vy, h) => { const G = A.getG(); return dx * G / (vy + Math.sqrt(vy * vy + 2 * G * h)) || 0; };   // 縦の速さ vy で h m 高い所から放して、dx m 先に着く横の速さ。G：この面の重さ
  // 自機が背負って入り、放す時に切り離す物（欄 pack。絵の名前）：at は胴の位置から絵のまん中まで [m]（前, 上。実：自機の絵の中の部品の置き場）、lo は絵のまん中から下の端まで [m]。
  //  背負う噴射器が押す（sim.js の packPush）
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dropPack = (w, se) => { const m = w.m; w.loose.push(A.packAt(m)); se.push(A.PACK[m.pack].se); A.note(w, 'podOff'); m.pack = null; };   // 背負って来た噴射器を切り離す
  // 勝手に流れる画面（ステージ2 の前半と、場面 7 の始め。自機の処理はどちらも $82:8C31）の 1 拍。面の状態の欄 s.cruise ＝ { v 流れる速さ [px/f], from・to 画面の左の端の始めと終わり [地図の px], slow ここから先は to で止まるように遅くする }。
  //  打ち出しで押される間は、画面が自機に付いていき、放されると v で流れる。流れる間、自機の止まる基準（w.refVx）は画面の速さで、重さのある面でも 3 基の噴射で飛ぶ（w.fly）。to に着くと欄を消し、噴射器を背負っていれば切り離す。自機は、流れていた速さをそのまま持っている
  function cruise(w, se) { const s = w.st, c = s && s.cruise, q = w.enter; if (!c) return; const { px: PX, fps: F } = A.gameUnits(STAGES[w.stage].game);
    if (q && !q.off) { w.refVx = w.m.vx; s.camL = c.from + s.mx(w.m.x) - s.mx(q.x0); return; }
    const top = c.v * F, v = c.slow == null || s.camL < c.slow ? top : Math.max(6, Math.sqrt(Math.max(0, top * top / (c.to - c.slow) * (c.to - s.camL))));
    s.camL += v * DT; w.refVx = v * PX; w.fly = A.getG() > 0 ? 1 : 0; if (s.camL < c.to) return;
    s.camL = c.to; s.cruise = null; w.refVx = 0; w.fly = 0; if (c.to < 0) s.bound = [c.to, s.W, 0, null]; if (w.m.pack) dropPack(w, se); }
  // 地図の左の外から入って来る間（bound の左が 0 より小さい間）は、画面は左へ戻らない：左の限りが、画面の左の端に付いて地図の端 0 まで進む（原作は切り離す f に、左の限りへその時の画面の横を書く。$82:B669。検証 472.2。プ）
  const comeIn = s => { if (s && s.bound && s.bound[0] < 0) s.lim[0] = s.bound[0] = Math.min(0, Math.max(s.bound[0], s.camL)); };
  // 打ち出しの 1 拍（w.enter：off は放した印、hold は操作が戻るまでの f）。se は鳴った音の番号を入れる一覧。操作の効かない間は、押していない入力か、自動で飛ぶ操縦（fly）を返す
  // 押していない入力。撃てる乗り物の上（表 ENTER の欄 fire。場面 6 の $82:8C1E は、動く入力は読まないが撃つ処理は呼ぶ。検証 469.2。プ＋実）では、動く入力だけを消す
  const FIRE = ['fire', 'cannon', 'aimX', 'aimY'], still = (E, inp, noBrake) => ({ ...(E.fire ? Object.fromEntries(FIRE.filter(k => k in inp).map(k => [k, inp[k]])) : {}), mx: 0, my: 0, jump: false, noBrake });
  // 打ち出しで押されている間、毎 f 1 つ、自機の横 ±x px に出る煙（飾り。作品の表 GAMES の欄 launch。ヴァルケン $84:8501・$82:B7B7。検証 471.1。プ）：始めの速さは横 ±v[0]・縦 ±v[1] px／f のどれか、後ろへ a px／f² で流れ、life f で消える
  const launchPuff = (w, { px: PX, fps: F, vpf }) => { const K = GAMES[STAGES[w.stage].game].launch; if (!K) return; const [a, b, c] = A.scatter(w).map(q => 2 * q - 1); A.fleck(w, K.pic, [8 * PX, 8 * PX], w.m.x + a * K.x * PX, w.m.y, K.life, { run: 1, vx: b * K.v[0] * vpf, vy: c * K.v[1] * vpf, fly: [-K.a * PX * F * F, 0] }); };
  function enterTick(w, inp, se) { const q = w.enter, m = w.m; if (!q) return inp; const P = q.E.push;
    q.hums = [q.E.hum]; if (q.E.gust && !(q.ride && q.ride.t < q.E.ride.way[q.E.ride.way.length - 1][0])) w.st.gust = Math.min(q.E.gust[1], (w.st.gust || 0) + q.E.gust[0] * DT * A.gameUnits(STAGES[w.stage].game).fps);
    if (q.ride) { rideTick(w, q, se); return still(q.E, inp, true); }
    const U = A.gameUnits(STAGES[w.stage].game), { px: PX, fps: F } = U; if (!q.off) { if (!q.t) se.push(P.se); const n0 = Math.floor(q.t); q.t += DT * F * q.k; if (Math.floor(q.t) > n0) launchPuff(w, U); fireOut(m, P, q.t); const dv = q.v * Math.min(q.t / P.up, 1) - m.vx; if (m.pack) A.packHelp(m, dv / DT); A.shiftV(w, dv, -m.vy); if (m.x - q.x0 >= P.len * PX) { q.off = 1; if (q.E.ride && q.E.ride.far) w.st.far = null; } } else if (q.E.fly ? w.st.mx(m.x) >= q.E.fly : (q.hold -= DT * F) <= 0) { w.enter = null; if (q.E.pack && !w.st.cruise) dropPack(w, se); return inp; }
    if (q.E.pack && q.E.fly) A.packPush(w, [Infinity, q.y], [q.v, q.v], DT);
    else if (q.off && q.E.fly) return A.chasePad(m, [q.v, 0], [0, q.y - m.y]);
    return still(q.E, inp, !q.off || inp.noBrake); }   // 押されている間は、止まろうとする噴射をしない（無重力で体が傾いた）
  const fireOut = (e, P, k) => { if (P.fire) Object.assign(e, { bar: k > 0 && k < P.fire[1] ? P.fire[0] : null, barF: Math.floor(k), out: [0, 0] }); };   // 打ち出しの炎（欄 fire：[絵, 何 f の間]）
  // 艦に乗って入る間の 1 拍：艦・自機・味方を、同じ艦の速さで運ぶ。飾り（艦と味方）は描くだけの並び w.deco に置く。終わったら q.ride を消し、次の拍から push
  function rideTick(w, q, se) { const r = q.ride, R = q.E.ride, S = STAGES[w.stage], { px: PX, fps: F, vpf } = A.gameUnits(S.game), m = w.m, V = f => wayV(R.way, f), up = f => (f >= 0 && f < R.lift[0] ? R.lift[1] : 0), end = R.way[R.way.length - 1][0], f0 = r.t, f = r.t += DT * F, hit = n => f0 < n && f >= n, v = V(f0), n = DT * F, P = q.E.push;
    r.ship.x += v[0] * n * PX; r.ship.y -= v[1] * n * PX; A.shiftV(w, v[0] * vpf - m.vx, (up(f0 - end) - v[1]) * vpf + A.getG() * DT - m.vy);   // 床が重さを支える
    const at = R.hit && [r.ship.x + R.hit[0] * PX, r.ship.y - R.hit[1] * PX];   // ram の無い乗り物は、止まっているシャトル（レイノス）
    if (R.ram) for (const t of R.ram.at) if (hit(t)) se.push(R.ram.art ? ['boom', ...at, 0, 0, R.ram.art, R.ram.se] : R.ram.se); if (R.ram && R.ram.scrap && hit(R.ram.scrap[0])) A.fleck(w, null, [0, 0], ...at, 0, { tail: R.ram.scrap[1] }); q.eyeX = R.eye && f < R.eye[1] ? R.eye[0] : null; for (const [a, b, row, x, y] of R.wake || []) if (f >= a && f <= b && Math.floor(f) > Math.floor(f0)) A.trail(w, A.TRAIL[row], Math.floor(f), r.ship.x + x * PX, r.ship.y + y * PX);   // wake：［始まり f, 終わり f, 飾りの行（sim.js の TRAIL）, 艦からのずれ 横, 上 px］
    for (const t of S.wing && WG.resting(w) ? [] : R.mates) { if (hit(t)) { const e = rideDeco(R.mate, r.ship.x, r.ship.y - R.lift[0] * R.lift[1] * PX, PX); e.t = t; r.mates.push(e); (w.deco = w.deco || []).unshift(e); } if (P.se && hit(t + R.lift[0])) se.push(P.se); }
    for (const e of r.mates) { const k = f - e.t - R.lift[0]; e.x += k > 0 ? Math.min(k / P.up, 1) * P.v * n * PX : v[0] * n * PX; e.y += up(f0 - e.t) * n * PX; fireOut(e, P, k); if (k > 0 && Math.floor(f) > Math.floor(f0)) A.footPuff(w, Math.floor(f), e.x, e.y - 28 * PX); }   /* 打ち出される味方の足もとの煙（$82:99DC） */
    w.deco = (w.deco || []).filter(e => !r.mates.includes(e) || (R.gone ? e.x - r.ship.x < R.gone * PX : w.st.mx(e.x) < w.st.camL + (w.st.vw || 256) + 32)); if ([end, ...R.mates].some(t => up(f - t))) q.hums.push(R.se);
    q.cam = f < R.mates[0] ? R.cam : null; if (f >= end + R.lift[0]) q.ride = null; }
  const rideDeco = (q, x, y, PX) => ({ type: q.vart, ...q, hb: A.pxBoxes(q.hb, PX), hp: 1, ly: 1, col: '#8a929c', x, y });
  function enterStage(w, E, again) { if (!E.push && !E.at && !E.to) { w.enter = { E, off: 1, hold: E.hold, hums: [] }; return; }   // 乗って入る
    const s = w.st, m = w.m, P = m.P, { px: PX, vpf } = A.gameUnits(STAGES[w.stage].game), at = E.push ? E.push.at : E.at, to = at || E.to, h = (E.up || 0) * PX, dO = m.y - A.origY(m);   // dO：原作の点から重心までの高さ（at の縦は原作の点）
    let x = s.X(at ? at[0] : E.x), vx, vy; const y0 = () => A.groundAt(s.X(E.to[0]), s.Y(E.to[1])) + P.hStand - P.hip[1], y = at ? s.Y(at[1]) + dO : y0() + h;   // y0：着く所に立った時の胴の高さ
    for (let k = 0; k < 32 && A.solidAt(x + P.box[0], y); k++) x += PX;   // 壁ぎわ（場面 4 の艦の壁、場面 14 の戸口）から入る所は、体の左の端が壁から出る所まで寄せる
    // 打ち出し（push）と自動で飛ぶ区間（fly）：飛ぶ高さ q.y は、打ち出しなら出た高さ、無ければ着く所から up。飛ぶ速さは、fly で放して着く所 to に落ちる速さ。pack は放す時に切り離す物
    if (E.push || E.fly) { const yF = E.push ? y : y0() + h, v = E.fly ? throwV((E.to[0] - E.fly) * PX, 0, yF - y0()) : E.push.v * vpf; w.enter = { E, hums: [], t: 0, k: E.fly ? A.airK() : 1, x0: x, y: yF, v, hold: E.hold, off: E.push ? 0 : 1 }; m.pack = E.pack || null; vx = E.push ? 0 : v; vy = 0; }
    else if (E.at) { vx = E.v[0] * vpf; vy = E.v[1] * vpf; }
    else { vy = E.vy * vpf * A.airK(); vx = throwV(s.X(to[0]) - x, vy, h); }
    if (E.hold && !w.enter) w.enter = { E, off: 1, hold: E.hold, hums: [] };   // 放りこまれて始まる面の、操作が効かない間
    if (E.cruise) { s.cruise = E.cruise; s.camL = E.cruise.from; s.camT = 0; }   // 流れる間、画面の縦は地図の上の端のまま
    const dx = x - m.x, dy = y - m.y; m.x = x; m.y = y; for (const f of m.feet) { f.x += dx; f.y += dy; f.st = 'AIR'; } A.shiftV(w, vx + (s.scroll || 0) - m.vx, vy - m.vy);   // 画面が始めから勝手に進む面では、画面と同じ速さを足して入る（原作の自機は画面の横 128 のまま。解析 36。プ＋実）
    if (E.ride) { const R = E.ride, [lx, ly] = again ? [0, 0] : wayLen(R.way).map(l => l * PX), U = again ? 0 : R.lift[0] * R.lift[1] * PX, ship = R.ship ? Object.assign(rideDeco(R.ship, x - lx, y - dO + ly, PX), { over: 1 }) : { x: x - lx, y: y - dO + ly }; if (R.ship) (w.deco = w.deco || []).push(ship); if (R.far) w.st.far = R.far;   // やり直し（again）は、着いている艦の上から打ち出される
      if (!again) { if (E.note) A.note(w, E.note); w.enter.ride = { t: 0, ship, mates: [] }; w.enter.eyeX = R.eye ? R.eye[0] : null; m.x -= lx; m.y += ly - U; for (const f of m.feet) { f.x -= lx; f.y += ly - U; } } } }
  // 倒した数で落ちる箱（ヴァルケン。検証 362.1・363。プ＋実。原作の表 $83:CDEF〜CE87）：行 [何機ごと, 中身（P：武器の強化・H：耐久 ＋64）]。loop：始めへ戻ってずっと。表に無い面では出ない。数えるのは sim.js の dropCount
  const each = (n, s) => [...s].map(q => [n, q]), DROPS = { 'v:0': { rows: each(12, 'PHHH') }, 'v:1': { rows: [[36, 'H'], ...each(12, 'PHP')] }, 'v:2': { rows: each(10, 'PHP') }, 'v:3': { rows: each(12, 'HPH') }, 'v:4': { rows: each(12, 'HPH') },
    'v:5': { rows: each(1, 'P'), loop: 1 }, 'v:6': { rows: each(1, 'P'), loop: 1 }, 'v:7': { rows: each(10, 'PHPP') }, 'v:8': { rows: each(2, 'P'), loop: 1 }, 'v:10': { rows: each(16, 'P') }, 'v:12': { rows: each(6, 'P'), loop: 1 }, 'v:13': { rows: each(6, 'P'), loop: 1 },
    'v:15': { rows: each(1, 'H') }, 'v:16': { rows: each(4, 'HHP') }, 'v:17': { rows: each(1, 'H') } };
  const no = () => false, none = () => null;
  // 面の結果（設計の見直し 104。検証 413）：成功か失敗か、先に決まった方を w.over に 1 度だけ書き、あとは変えない。over ＝ { why：失敗のわけの文（成功なら空）, t：決まってからの原作の f }
  //  面の表の欄：lost 失敗のわけ、clear 成功が決まった、go 次の面へ移る（待ち wait は無い）、next 成功のあとの次の面、wait 成功から、画面が消え始めるまでの f（原作の値。検証 413.2）。消える長さは作品の表 GAMES の欄 fade
  //  成功が決まったあとは傷を受けず（sim.js の loseJ）、画面の外でもやられない（offScreen）。原作のレイノスだけは、成功のあとでもやられた方が勝つが、3 作品で 1 つの決まりにする【案】
  //  wait は、原作の会話の文が出ている間は数えない（原作は会話の間止まる。試作は止めない決定なので、文を読み終えてから移る）。go は待たない
  //  作品の最後も「次の面」の 1 つで、名前は FIN（結末。画面は、面の表の欄 film の動画を流す）。成功のあとに移る面は next、演出が済んで移る面は go に書く。待ち・会話・暗転は、ほかの面と同じ（検証 581。プ＋実）
  const FIN = 'fin';
  const RETRY = 210;   // 失敗からやり直しまでの f（ミッションの決まり 3.1）
  // 世界の進む速さ（ふだん 1）。画面の側が、1 f に進める回数に掛ける。1 回の刻み DT は変えないので、力も動きも同じで、ゆっくり見えるだけ。
  //  わざとゆっくりにするのは次の 3 つ。長く続く 2 つ（検証 566・567。プ＋実）：自機がやられたあと（作品の表 GAME_U の欄 down.pace）と、場面の係が決める間（面の状態の欄 pace。場面 7 の中ボスを倒したあと）。一瞬だけの物は sim.js の lull（ガンハザードの殴りと、面 11-4 の突進）
  const pace = w => (w.m.hp <= 0 && w.game && A.GAME_U[w.game].down.pace) || (w.st && w.st.pace) || A.lullAt(w);
  function judge(w) { const S = STAGES[w.stage], o = w.over;
    const due = S.go(w) != null;   // 移る先が決まった
    if (o) { if (due && !o.due) { o.due = 1; o.t = 0; } if (o.why || due || !TK.talking(w.st)) o.t += DT * 60 / pace(w); return; }   // 結果のあとで決まる面（終わりの演出のある面）は、決まった時から数え直す。結果の時から数えると、消える間が無く急に黒くなる（検証 463.2）
    const why = w.m.hp <= 0 ? 'やられた' : S.lost(w) || ''; if (why || S.clear(w) || due) w.over = { why, t: 0, due };
    const id = w.over && w.m.hp <= 0 && w.st && S.game && GAMES[S.game].dead; if (id) TK.say(w.st, S.game, why, RETRY / 60, id); }   // 自機がやられた時の会話（作品の表の欄 dead。原作 $82:9438：耐久が尽きた f に、どの場面でも。検証 446.3）
  // 耐久が少ない警告の会話（作品の表の欄 low。原作 $82:93B8。検証 527.1。プ＋実）：耐久が 1 以上 below 未満（作品の単位）になると 1 回だけ。印 warned は面をまたいで持ち越し、耐久が満タンに戻る所（ミッションの始めとやり直し）で戻す。
  //  原作は会話の間止まるので、この会話は前の会話のあとに出る。試作は止めないので、前の会話が終わるのを待つ
  function lowTalk(w) { const q = w.game && GAMES[w.game].low; if (!q || w.carry.warned || w.over || !w.st || !(w.m.hp > 0) || A.hpN(w) >= q.below || TK.talking(w.st)) return; w.carry.warned = 1; TK.say(w.st, w.game, q.t, 4, q.id); }
  // 今することの返事：{ retry：再開点からやり直す } か { to：移る面 }。まだ何もしないなら null
  //  leaving：移る先と、移るまでの残り n（f）。after は残りが無くなった時の返事。dimOf：移る前に画面が消えていく分（色の値から引く量 0〜255。面の係が決める分 w.st.dim と、大きい方）。消える間も遊びは動いている（実：ヴァルケン場面 7 → 8 は 32 f で暗くなり、黒いまま次へ。試作 504）
  const leaving = w => { const o = w.over, S = STAGES[w.stage], F = S.game ? GAMES[S.game].fade : { dim: 0, all: 0 }; if (!o) return null; if (o.why) return { retry: 1, n: RETRY - o.t, F: { dim: 0, all: 0 } };
    const go = S.go(w), n = go != null ? go : S.clear(w) ? S.next(w) : null; return n != null ? { to: n, n: (go != null ? 0 : S.wait) + F.all - o.t, F } : null; };
  const after = w => { const q = leaving(w); return !q || q.n > 0 ? null : q.retry ? { retry: 1 } : { to: q.to }; };
  //  ミッションの始めの面だけは、黒い画面から、作品の表の欄 up f で明るくなる（試作 509）
  //  失敗の見せ方（作品の表 GAMES の欄 lose。検証 560・561。プ＋実）：どの失敗でも同じ画面の消え方と曲。at：自機がやられた時だけ、始まりが遅れる f（体が壊れるまで）。dim：始まりから [消え始める f, 消えきるまでの f]、white：白く消える（引くのでなく足す）、song：始まりから鳴らす曲（'' は止める）
  //  loseT：始まりからの f。失敗でなければ null、まだ始まらなければ負
  //  o.t は画面の f で数える（世界がゆっくりでも、画面の消え方とやり直しは同じ長さ）
  const loseT = w => { const o = w.over, S = STAGES[w.stage]; return o && o.why && S.game ? o.t - (w.m.hp <= 0 ? GAMES[S.game].lose.at : 0) : null; };
  // 曲の大きさ（1 ふだん）：失敗のあと、曲が替わる・止まるまでの hush f で消えていく（ヴァルケン。検証 561.1。まっすぐ下がるのは【案】）
  const loud = w => { const t = loseT(w), n = t > 0 ? GAMES[STAGES[w.stage].game].lose.hush : 0; return n ? clamp(1 - t / n, 0, 1) : 1; };
  const white = w => loseT(w) != null && !!GAMES[STAGES[w.stage].game].lose.white;
  const dimOf = w => { const q = leaving(w), S = STAGES[w.stage], t = loseT(w), up = S.game && first(w.stage) ? GAMES[S.game].fade.up : 0, own = Math.max(w.st && w.st.dim || 0, up ? 255 * (1 - w.t * 60 / up) : 0);
    const [from, len] = t != null ? GAMES[S.game].lose.dim : q ? [q.F.all, q.F.dim] : [0, 0], n = t != null ? t - from : q ? from - q.n : 0; return len ? Math.max(own, clamp(255 * n / len, 0, 255)) : own; };
  const defStage = (n, o) => { const [gm, sc] = n.split(':'), game = gm === 't' ? '' : gm; STAGES[n] = Object.assign({ n, sc, game, ly: gm === 'l', view: gm === 't' ? 'v' : gm,   /* view：画面の大きさと 1 px の長さを引く作品（試験場はヴァルケンの画面） */ bgm: w => songReq(n, w).key, g: 'sel', thr: false, zg: false, has: true, solids: null, enemies: null, init: null, mod: null, marks: null,
    clear: no, wait: 0, lost: w => w.st && w.st.lost, go: none, next: none, film: none, start: none, enter: ENTER[n] || null, warned: WARNED.includes(n), se: SEIN[n] || '', talk: OPEN[n] || [], drops: DROPS[n] || null, wing: WINGS[n] || null, goal: none, test: '' }, o); if (!STAGES[n].look) throw new Error(n + '：見た目 look が無い'); };   // 曲は場面から（表 BGM）
  // 曲は原作の曲の番号で持つ（検証 583.5。プ＋実）。場面 → 番号の表はここだけ。戦いの途中で替わる曲は、替わる所が面の状態の欄 song に { no 番号 } を書く（検証 401.4）。ファイルは「作品_song番号」
  //  （頭から録ってある。romtools/valken_song.py・leynos_song.py、くり返しの切れ目は song_loop.py）。空は曲が無い（ヴァルケンの場面 15 は、曲 0 ＝ 無音を頼む）。レイノス2 の番号はディスクの曲、m の付く物は本体の音源で鳴る任務の曲。ガンハザードも原作の番号（romtools/gunhazard_song.py）
  const SONG = { v: { 0: '0A', 1: '0C', 2: '0E', 3: '0F', 4: '10', 5: '0D', 6: '0E', 7: '0A', 8: '08', 9: '0C', 10: '10', 11: '08', 12: '12', 13: '12', 14: '08', 15: '', 16: '0C', 17: '10', night: '', eye: '0C', fuel: '0C', rear: '0D', break: '0C', heat: '', snow: '', march: '', echo: '0C', spin: '', push: '', lamp: '', moon: '', toss: '', step: '' },
    l: { 1: '0', 2: '1', 3: '0', '4a': '1', '4b': '1', '4c': '2', 5: '0', '6a': '1', '6b': '1', '6c': '1', '7a': '0', '7b': '0', '8a': '7', '8b': '7', '8c': '7', rail: '', sweep: '', bound: '', kick: '', sway: '', duct: '', quant: '', zip: '', chimney: '', sole: '', jet: '', vault: '', roof: '', billi: '', luge: '', blob: '', roller: '', scan: '', pool: '', parity: '', gauge: '', tether: '', tube: '', lid: '', dawn: '', fall: '', cat: '', papi: '', cipher: '', sail: '', curve: '', wheel: '', knock: '', dark: '', focus: '', flock: '', wire: '', crack: '', blast: '', stride: '', crush: '', inert: '', mirage: '', stale: '', chill: '', unseen: '', foam: '', burst: '', hush: '', roast: '', float: '', shade: '', wake: '', lock: '', spark: '', notch: '', eddy: '', grit: '', depth: '', ice: '', hop: '', fido: '', boost: '', pin: '', fence: '', mat: '', entry: '', weld: '', lower: '', load: '', gyro: '', skin: '', strobe: '', spot: '', weigh: '', charge: '', skip: '', beam: '', dive: '', dose: '', curtain: '', smoke: '', blow: '', nose: '', settle: '', bolt: '', bridge: '', gas: '', leak: '', kite: '', sleep: '', crane: '', relay: '', sync: '', sling: '', glass: '', sand: '', swell: '', pass: '', wire: '', net: '', arc: '', fuze: '', ferry: '', seal: '', dig: '', cave: '', mine: '', sun: '', strip: '1', noise: '', vent: '', power: '', swing: '', decoy: '', drift: '', quiet: '', guns: '1', exodus: '0', lamp: '1', bear: '0', catch: '1', reply: '1', lag: '1', shell: '0', stack: '2', spin: '0', scale: '2' }, l2: { 1: '08', 2: 'm2', 3: '', 4: 'm4', 5: 'm5', 6: 'm6', 7: '09', fall: '', brace: '', barrel: '', bowl: '', ladder: '', tread2: '', tug: '', oar: '', rivet: '', shunt: '', truss: '', wells: '', alum: '', stack: '', deice: '', blood: '', core: '', chain: '', mire: '', cais: '', thaw: '', shell: '', camp: '', pane: '', tread: '', pile: '', cool: '', lean: '', skim: '', march: '', spall: '', hatch: '', freeze: '', quick: '', lift: '', rock: '', form: '', lane: '', span: '', photo: '', flare: '', drop: '', grass: '', flash: '', gap: '', count: '', trench: '', feet: '', bomb: '', snow: '', salvo: '', triage: '', gate: '', crate: '', last: '', crowd: '', fire: '', snipe: '', haul: 'm4', back: 'm4', bed: 'm4', mortar: 'm4', chute: '', mast: '', lamp: '', rope: '', voice: '', smoke: 'm4', plate: 'm4', call: '' }, g: { '1-1': '1B', '1-2': '06', '1-3': '06', '1-4': '20', '1-5a': '25', '1-5b': '0B', '1-5c': '0B', '2-1': '1E', '2-4': '1E', '2-7': '0E', '2-2': '2E', '2-8': '0E', '2-3a': '06', '2-3b': '15', '2-6a': '06', '2-6b': '15', '2-5a': '06', '2-5b': '3A', '2-5c': '3A', '3-1': '3B', '3-2': '06', '3-3': '3B', '3-5': '10', '3-6': '01', '3-7': '0E', '4-2': '09', '4-3a': '03', '4-3b': '3C', '4-3c': '44', '4-3d': '4B', '4-3f': '44', '4-3e': '03', '4-4': '4B', '4-5a': '0E', '4-5b': '44', '4-5c': '0B', '4-6': '06', '4-8': '06', '5-6': '06', '5-7': '06', '5-8': '06', '5-9': '06', '5-4': '0E', '5-5a': '06', '5-5b': '1F', '6-1': '3D', '6-2': '0E', '6-3a': '2E', '6-3b': '0D', '6-3c': '0D', '6-4': '3D', '6-5': '3D', '6-6': '11', '6-7': '25', '7-1': '1B', '7-2': '4B', '7-3': '06', '7-4': '15', '7-5': '06', '7-6': '27', '7-7': '15', '7-8': '0D', '7-9a': '24', '7-9b': '24', '7-9c': '24', '7-9d': '24', '7-11': '06', '7-12': '17', '8-1': '24', '8-2': '06', '8-3': '0D', '8-4': '20', '8-1b': '06', '8-1c': '1F', '8-1d': '44', '8-1e': '1F', '8-6': '06', '8-5': '16', '9-1': '28', '9-2': '28', '9-9': '06', '9-8': '06', '9-3': '0D', '9-4': '0E', '9-4b': '0E', '9-4c': '0E', '9-4d': '0E', '9-4e': '0E', '9-5': '16', '9-6': '16', '9-6b': '16', '9-6c': '2B', '9-6d': '48', '9-6e': '48', '10-1': '16', '10-2': '21', '10-3a': '39', '10-3b': '41', '10-3c': '', '11-1': '16', '11-2': '02', '11-3': '02', '11-4': '02', '11-4b': '3F', '11-4c': '3F', '11-4d': '3C', '11-4e': '3C', cut: '3A', base: '16', radar: '09', gate: '15', pair: '06', level: '20', float: '20', trace: '43', wild: '20', check: '20', tide: '20', foot: '20' } };
  // 今鳴らす曲：key ファイルの名前（空は無音）・by 頼んだ物。同じ番号でも、by が替われば頭から鳴らし直す（原作の頼み直し）。null は、頼んでいない（同じ曲なら鳴り続ける）
  //  面の始めに頼むのは、読みこみの単位ごと：ヴァルケンは場面、レイノス・レイノス2 は面・任務の始め（4a → 4b などでは頼まない。プ）
  const songKey = (gm, no) => (no ? gm + '_song' + no : '');
  const songReq = (n, w) => { const { game: gm, sc } = STAGES[n], q = w && w.st && w.st.song, t = gm && w ? loseT(w) : null; if (!gm) return { key: '', by: null };
    const [no, by] = t != null && t >= (GAMES[gm].lose.hush || 0) ? [GAMES[gm].lose.song, w.over] : q ? [q.no, q] : [SONG[gm][sc], GAMES[gm].restart === 'scene' || first(n) ? w : null]; return { key: songKey(gm, no), by }; };
  // ミッション選択の画面で鳴らす曲（作品の表の欄 prep。番号の引き方は上と同じ）：原作の、面の前の画面の曲。ヴァルケンは説明の画面 $09（検証 583.4）、レイノスは武器を選ぶ画面 8（同）、レイノス2 は出撃の準備の画面 set（本体の音源で鳴る。実）。done：成績が出ている間で、欄 sum の曲（レイノスは 3、レイノス2 は res ＝ RESULT の画面の曲。どちらも実。検証 562.4・試作 665）。成績の無いヴァルケンは欄も無い
  // 曲の大きさ（倍。効果音は 1）：原作の混ざり方。曲も効果音も実機の音をそのままの大きさで録ってあるので、ふつうは 1。レイノス2 のディスクの曲（番号が数字）は、ディスクから取ったファイルの 0.85 倍で鳴る（実。romtools/leynos2_song_vol.py）
  // 効果音の口：同時に鳴る音の決まりは、作品の音の係のとおり（試作 668）。口が同じ音は、前の音を切って鳴る
  //  VOICE[作品](番号) → { at: 使える口の並び, p: 優先（小さいほど強い。書かなければ、いつも後の音が勝つ） }
  //   v：番号ごとに 1 つ。同じ番号だけが前を切り、ほかの番号とは重なる（実。romtools/valken_voice.py。原作は合わせて 8 声までで、曲の声を借りる。その限りは入れない【案】）
  //   l：口は 2 つ。会話の字・銃・着地が 1 つ目、ほかは全部 2 つ目（実。romtools/leynos_voice.py）
  //   l2：表 $06005344（プ。tools/make_l2voice.py が作る。[優先, 口]。口の無い行は口 4〜7 のどれか。表に無い番号は、口を使わない別の命令で鳴る）
  const L2VOICE = { '04': [16], '05': [6], '06': [6], '07': [4], '08': [2], '0c': [30, 7], '10': [18], '11': [18], '12': [18], '13': [30, 3], '16': [8], '17': [16], '18': [16], '19': [16], '1b': [16], '1e': [16], '20': [29, 3], '21': [16], '22': [16], '23': [16], '27': [8], '28': [30, 3], '29': [30, 3], '2a': [30, 3], '2b': [16], '2d': [30, 3], '2e': [16], '2f': [30, 3], '30': [8], '31': [18], '36': [18], '37': [18], '39': [16], '70': [1, 0], '71': [14, 2], '72': [14, 2], '73': [8], '74': [8, 1], '75': [8, 1], '80': [8, 7], '81': [15, 1], '82': [8, 1], '83': [8, 1], '84': [1, 1], '86': [8], '89': [14, 1], '8a': [14, 1], '8b': [14, 1], '8c': [14, 1], '8d': [14, 1], '8e': [14, 1], '8f': [14, 1], '90': [14, 1], '92': [15], 'a4': [8, 7] };
  const VOICE = { v: n => ({ at: [n] }), l: n => ({ at: [['00', '01', '04', '05'].includes(n) ? 0 : 1] }), l2: n => { const [p, v = null] = L2VOICE[n] || [0, n]; return { p, at: v === null ? [4, 5, 6, 7] : [v] }; }, g: n => ({ at: [['19', '1d', '1f', '25', '2c', '6d', '97'].includes(n) ? 1 : 0] }) };
  // seTake：番号 id の音を鳴らす口（on は、鳴っている口 → その音の優先）。空いた口、無ければ優先が同じか弱い音の口。どれも無ければ null（鳴らない。$060050B2）
  //   g：口は 2 つ（頼みの命令 $18・$19。実）。銃と弾の音が 2 つ目、ほかは 1 つ目。どちらが勝つかは読んでいないので、後の音が勝つ【仮】
  // 音の番号は「番号」か「作品:番号」。作品を書かない番号は、面の作品の音。武器は別の作品の面でも使うので、武器の音には一式の作品が付く（sim.js の armSe）。爆発の表 BLAST は作品が混ざるので、行に作品も書く
  const seOf = (game, id) => (id.includes(':') ? id.split(':') : [game, id]);
  const seTake = (on, from, name) => { const [game, id] = seOf(from, name), { at, p = 0 } = VOICE[game](id.slice(0, 2)), k = at.map(v => game + ':' + v), i = k.find(v => !(v in on)) ?? k.find(v => p <= on[v]); return i === undefined ? null : { at: i, p }; };
  const songVol = key => /^l2_song\d/.test(key) ? 0.85 : 1;
  const menuSong = (gm, done) => ({ key: songKey(gm, done && GAMES[gm].sum || GAMES[gm].prep), by: null });
  // far：奥の景色（形は場面の表の欄 far と同じ：居る所 → { pic 絵, bands 帯 }。tools/make_valken_scenes.py の VFAR）。ステージ1〜3 は場面の表を持たないので、面の表に置く（検証 410.2・410.5。プ＋実）。横・縦の割合：1 は 1/64・1/2、2 は 1/32・止まる、3 の外は止まる、中は 1/2・1/2
  const far = (pic, ...band) => { const key = typeof band[band.length - 1] === 'string' ? band.pop() : 'main'; return { [key]: { pic, bands: [band] } }; };
  defStage('v:0', { look: 's1', far: { ...far('v00', 0, 1 / 64, 0, 1 / 2, -1), space: {} }, grains: [[0, 512, 0, Infinity], [0, Infinity, 736, Infinity]].map(lim => ({ pic: 'v0star', at: 1, lim })) /* コロニーの外（左）と、床の穴の下。$83:ED1C・ED2E（後のは $82:AB2C が、床が抜けた時に出す） */, marks: S1MARKS, start: c => { c.score.v = 0; } /* ゲームの始め */, enemies: S1EN, init: nw => s1b.init(nw), mod: s1b, clear: w => w.st && w.st.clear, wait: 32, next: () => s2.has() ? 'v:1' : 'v:0' });
  defStage('v:1', { look: 's2', far: far('v01', 0, 1 / 32, 0, 0, 0), start: c => { if (c.score.v === 280) { const a = GAMES.v.arms(); a.lv[4] = 1; a.p[4] = 0; } } /* 得点がちょうど 280（最後の敵のほかで 1 点も取らない）なら NAPALM を L1 で持つ。残り P は 0 で、まだ育たない（原作 $80:9DC5） */, g: 0, thr: true, zg: true, has: s2.has(), init: nw => s2.init(nw), mod: s2, clear: w => w.st && w.st.clear, wait: 176, next: () => s3.has() ? 'v:2' : 'v:1' });
  defStage('v:2', { grains: { pic: 'v2star', at: 1 }, look: 's3', far: far('v02', 0, 0, 0, 0, -4), start: c => { if (c.score.v === 560) GAMES.v.arms().p[4] = 5; } /* ちょうど 560 なら NAPALM の残り P が 5（ここから育つ。原作 $80:9E7D） */, g: 1, thr: true, has: s3.has(), init: nw => s3.init(nw, 'out'), mod: s3, go: w => w.st && w.st.next === 'inn' ? 'v:3' : null });
  defStage('v:3', { look: 's3', far: far('v03', 0, 1 / 2, 0, 1 / 2, 0), g: 1, thr: true, has: s3.has(), init: nw => s3.init(nw, 'inn'), mod: s3, clear: w => w.st && w.st.clear, wait: 2, next: () => vs.has() ? 'v:4' : null });   // ステージ3 の艦内を抜けたら、外壁（場面 4）へ。曲は場面 3 の曲
  defStage('t:zerog', { name: '無重力の試験場', test: 'zerog', look: 'zerog', g: 0, thr: true, zg: true, solids: FIELD, init: nw => { nw.m.y = 20; nw.m.feet.forEach(f => { f.st = 'AIR'; }); nw.refVx = 0; nw.refVy = 0; } });   // 無重力の試験場
  defStage('t:flat', { name: '平地の試験場', test: 'flat', look: 'flat', game: 'l', solids: LYGROUND });   // レイノス自機の歩きを見る平地（画面はヴァルケンの縮尺のまま）
  defStage('l:1', { look: 'ls', has: l1.has(), init: nw => l1.init(nw), mod: l1, clear: w => w.st && w.st.clear, wait: 128, next: () => ls.has() ? 'l:2' : null });   // レイノス 1 面目。重力は選んだ値（原作はどの面も同じ重力。ガニメデの本物の重力にするかは未決）
  // VS の場面（場面の番号 → 面の名前 id と作品 game は場面の表が持つ。ヴァルケンの場面は vscene.js、レイノス2 の任務は l2scene.js）
  const ghDef = (id, next, film) => defStage('g:' + id, { look: 'ls', has: gh.has(id), init: nw => gh.init(nw, id), mod: gh, aloft: gh.aloft(id), cast: gh.cast(id), go: w => w.st && w.st.next ? 'g:' + w.st.next : null, clear: w => w.st && w.st.clear, goal: () => gh.goal(id, carry), wait: 64, next: () => next, film: () => film });   // ガンハザード（src/gunhazard.js）
  ['1-1', '1-2', '1-3', '1-4', '1-5a', '1-5b', '1-5c', '2-1', '2-4', '2-7', '2-2', '2-8', '2-3a', '2-3b', '2-6a', '2-6b', '2-5a', '2-5b', '2-5c', '3-1', '3-2', '3-3', '3-5', '3-6', '3-7', '4-2', '4-3a', '4-3b', '4-3c', '4-3d', '4-3f', '4-3e', '4-4', '4-5a', '4-5b', '4-5c', '4-6', '4-8', '5-6', '5-7', '5-8', '5-9', '5-4', '5-5a', '5-5b', '6-1', '6-2', '6-3a', '6-3b', '6-3c', '6-4', '6-5', '6-6', '6-7', '7-1', '7-2', '7-3', '7-4', '7-5', '7-6', '7-7', '7-8', '7-11', '7-9a', '7-9b', '7-9c', '7-9d', '7-12', '8-1', '8-2', '8-3', '8-4', '8-6', '8-1b', '8-1c', '8-1d', '8-1e', '8-5', '9-1', '9-2', '9-9', '9-8', '9-3', '9-4', '9-4b', '9-4c', '9-4d', '9-4e', '9-5', '9-6', '9-6b', '9-6c', '9-6d', '9-6e', '10-1', '10-2', '10-3a', '10-3b', '10-3c', '11-1', '11-2', '11-3', '11-4', '11-4b', '11-4c', '11-4d', '11-4e'].forEach((id, i, ids) => ghDef(id, ids[i + 1] ? 'g:' + ids[i + 1] : FIN, 'g_end'));
  ghDef('ice', FIN);   // 薄い氷
  ghDef('lock', FIN);   // 水の階段
  ghDef('wire', FIN);   // 線を引く
  ghDef('ping', FIN);   // 鳴らす人、撃つ人
  ghDef('load', FIN);   // 山を越える重さ
  ghDef('fuel', FIN);   // 空の給油
  ghDef('flock', FIN);   // 群れを読む
  ghDef('pulley', FIN);   // 滑車で引く
  ghDef('swap', FIN);   // 捕虜の交換
  ghDef('wind', FIN);   // 風下を行く
  ghDef('road', FIN);   // 氷の道
  ghDef('sway', FIN);   // 揺れる橋
  ghDef('trim', FIN);   // 沈む船を保つ
  ghDef('relay', FIN);   // 水を継ぐ
  ghDef('ferry', FIN);   // 流れで渡る
  ghDef('kedge', FIN);   // 錨で進む
  ghDef('brake', FIN);   // 焼けるブレーキ
  ghDef('couple', FIN);   // つないで止める
  ghDef('snow', FIN);   // 雪の下の声
  ghDef('balloon', FIN);   // 風の層
  ghDef('berg', FIN);   // 氷山を座らせる
  ghDef('levee', FIN);   // 水をふさがない
  ghDef('valve', FIN);   // 急に閉めない
  ghDef('oil', FIN);   // 油で波をしずめる
  ghDef('siphon', FIN);   // 高い所を越える水
  ghDef('salt', FIN);   // 重さの違う水
  ghDef('soar', FIN);   // 上がる空気を継ぐ
  ghDef('slip', FIN);   // 空転させない
  ghDef('grid', FIN);   // 町に灯を戻す
  ghDef('grain', FIN);   // 沈む穀物
  ghDef('tremor', FIN);   // 先に来る小さな揺れ
  ghDef('spill', FIN);   // わざとあふれさせる
  ghDef('word', FIN);   // 一人ずつ渡す声
  ghDef('wrap', FIN);   // 柱に巻いて止める
  ghDef('ash', FIN);   // 屋根の灰を下ろす
  ghDef('deco', FIN);   // 急いで上げない
  ghDef('magnet', FIN);   // 船の磁気を消す
  ghDef('well', FIN);   // 汲み過ぎない井戸
  ghDef('boil', FIN);   // 釜の水と火
  ghDef('bend', FIN);   // 音の曲がる海
  ghDef('clay', FIN);   // 濡らして冷やす
  ghDef('chart', FIN);   // 底の深さで知る
  ghDef('tyre', FIN);   // 車輪の空気を抜く
  ghDef('ford', FIN);   // 浮きで川を測る
  ghDef('swing', FIN);   // 磁石の狂い
  ghDef('herd', FIN);   // 肩の後ろに立つ
  ghDef('rotor', FIN);   // 砂ぼこりへ降ろす
  ghDef('logs', FIN);   // 鍵の1本
  ghDef('search', FIN);   // 探した所ほど、居ない
  ghDef('lines', FIN);   // いちばん短い線
  ghDef('ball', FIN);   // 雪を転がす
  ghDef('plank', FIN);   // 跳ね板
  ghDef('floe', FIN);   // 流氷を渡る
  ghDef('pipe', FIN);   // 管の上を渡る
  ghDef('under', FIN);   // 氷の裏を歩く
  ghDef('hike', FIN);   // 船べりへ乗り出す
  ghDef('stilt', FIN);   // 高い足で渡る
  ghDef('base', FIN);   // 土台の砲火。原作の面 11-1 の裏
  ghDef('radar', FIN);   // 三つの入口
  ghDef('pair', FIN);   // 二人を動かす
  ghDef('check', FIN); ghDef('tide', FIN);   // 出足の重い車：src/ghcheck.js
  ghDef('wild', FIN);   // 火を止める：src/ghfire.js
  ghDef('float', FIN);   // 浮かべる：src/ghfloat.js
  ghDef('trace', FIN);   // 足跡をたどる：src/ghtrace.js
  ghDef('level', FIN);   // 傾けずに運ぶ
  ghDef('gate', FIN);   // 二人で開ける扉
  ghDef('foot', FIN);   // 機体の無い一人
  ghDef('cut', FIN);   // アトラスが切れる日。原作の後の話なので、原作の面の並びには入れない
  const vsDef = (n, id) => defStage(id, { look: 'vs', thr: true, has: vs.has(), init: nw => vs.init(nw, n), mod: vs, go: w => !w.st ? null : w.st.ending ? FIN : w.st.next ? vs.id(w.st.next) : null, clear: w => vs.decided(w.st), film: w => vs.film(w.st), goal: () => vs.goal(n, carry) });   // 場面 4 は成功でも失敗でも次へ進む（VS が w.st.next を決める）
  for (const [n, id] of vs.scenes()) vsDef(n, id);
  ls.names.forEach(nm => defStage('l:' + nm, { look: 'ls', has: ls.has(), init: nw => ls.init(nw, nm), mod: ls, go: w => w.st && w.st.next ? 'l:' + w.st.next : null, clear: w => w.st && w.st.clear, wait: 128,
    next: w => ls.after[w.st.name] ? 'l:' + ls.after[w.st.name] : FIN, film: () => 'l_end' }));   // レイノスの残りの場面。成功したら次の面の最初の場面へ（試作 56）。無ければ結末
  // 使う機体（機体の表 MECHS の名前）：sel は画面の機体の欄の値。'auto' と知らない値（試験の仮の画面の空の値など）は面の作品の機体。試験場（作品なし）はいつもヴァルケン
  const mechOf = (stage, sel) => { const game = STAGES[stage].game; return sel === 'auto' || !MECHS[sel] || !game ? (game || 'v') : sel; };
  // 出撃前に選ぶ僚機：面 stage に連れて行ける人の一覧と、選んだ値 pick（'none' は連れて行かない。無いか、まだ艦に居ない人なら、先に仲間になった人）で決まる人。面の表で人が決まっている面（欄 wing）では選ばない
  const crewOf = stage => STAGES[stage].cast ? [] : WG.aboard(MISSIONS.filter(q => q.game === STAGES[stage].game).flatMap(q => q.st), stage, STAGES[stage].aloft);
  const along = (stage, pick) => { const L = crewOf(stage), who = L.includes(pick) ? pick : L[0]; return who && pick !== 'none' ? { who, along: 1 } : null; };
  // 世界を作る（面の表から）。opt：wing 出撃前に選んだ僚機、画面で選んだ値 { mech：機体の欄の値、g：重力の倍率（面の重力が 'sel' のとき）、tBack・tSho：噴射の強さ [kN]（面が thr のとき）、again：やり直しなら 1（艦に乗って入る所を飛ばす【案】。原作は始めから見せる）、enter：false なら始まりの動き（欄 enter）をせず、着いた所から始める（試験で使う） }。自機は機体の値の組の複製を持つ（newWorld）
  function makeWorld(stage, opt) {
    const S = STAGES[stage]; S.start(carry);
    A.setWorld(S.g === 'sel' ? A.G0 * opt.g : A.G0, S.game || 'v'); if (S.g === 0) A.setGravity(0);
    A.setEnemies(S.enemies || []); if (S.solids) A.setSolids(S.solids);
    const mech = mechOf(stage, opt.mech), pset = MECHS[mech].pset, nw = A.newWorld(A.PSETS[pset]); Object.assign(nw.m, { mech, pset }); nw.carry = carry; nw.grade = GAMES[S.game] && GAMES[S.game].grade && opt.grade || 0; if (S.thr) { nw.m.P.tBack = (opt.tBack || 0) * 1000; nw.m.P.tSho = (opt.tSho || 0) * 1000; }   // 噴射の強さ（画面の入力）は自機の値の組へ
    nw.stage = stage; nw.noIn = opt.enter === false; nw.mates = opt.wing === false ? null : S.wing || along(stage, opt.wing); nw.drops = S.drops && { ...S.drops, i: 0, n: 0 }; if (S.init) S.init(nw); if (S.enter && opt.enter !== false) enterStage(nw, S.enter, opt.again); if (opt.enter !== false && S.mod && S.mod.view) S.mod.view(nw); glass(nw); return nw;
  }
  // ── 作品の表：武器の一式（面の単位は sim.js の GAME_U と setGame）──
  //  arms：武器の一式。ヴァルケンの武器は面をまたいで持ち越し、ミッションの始めに弾と力の残りが満ちる（$80:9CEC。検証 363.2。プ＋実）。レイノスは得点 0 で持つ品（LG-GUN・25-SC・D-D）（始めの組。装備の枠で替えられる）で、弾の数はミッションの始めの場面で満タンになり、中の場面へは残りを持ち越す（原作は面の始めの 8 か所だけで満たす。$1346A。プ。試作 361）
  //  restart：失敗したときの再開点（原作の実測。ミッションの決まり 1.1・3.2）。'scene' は今の場面の始め、'mission' はミッションの始め
  const carry = A.newCarry();   // 面をまたいで持ち越す物（sim.js の newCarry：ヴァルケンの武器 v・結末を分ける目標 won）。世界には makeWorld が入れる（w.carry）
  // 耐久力の持ち越し（検証 363。プ＋実。3 作品で同じ）：ミッションの中で場面が替わっても、自機の耐久は戻らない。場面を抜ける時に割合を入れ（leave）、満タンに戻るのはミッションの始め（first）とやり直し（back）だけ。
  const first = stage => MISSIONS.some(q => q.st[0] === stage), leave = w => { carry.hp = RD.hpRate(w); };
  // 面に着いた時の持ち越す物を写しておき（keep）、やり直しで戻す（back）。ヴァルケンの武器は持ち越す分だけ（ミッションの決まり 3.3）。耐久は、原作のやり直しと同じく満タン【案】（着いた時の耐久に戻すと、少ない耐久で着いた場面から進めなくなる）
  const keep = () => JSON.parse(JSON.stringify({ v: carry.v && { cur: carry.v.cur, lv: carry.v.lv, p: carry.v.p }, l: carry.l, wing: carry.wing, found: carry.found, score: carry.score, count: carry.count, won: carry.won, flag: carry.flag, clock: carry.clock }));
  const back = q => { const c = JSON.parse(JSON.stringify(q)); Object.assign(carry, c, { v: c.v && A.valkenArms(c.v), hp: 1, warned: 0 }); };
  //  name：作品の名前。gear：装備の枠（無ければ選ばない。ヴァルケンの武器は面で拾って育つ）。list：選べる武器 [値, 名前]、init：始めの組（of があれば機体ごと）。選んだ組は opt.gear[作品]（同じ品を持てる数は most。入れかえは gearPut）
  //  レイノスの始めの組は得点 0 で持てる品（表 $14188）、レイノス2 は sim.js の l2Start。原作は得点や任務で増えるが、ミッションを選んで遊ぶので全部を始めから選べる【案】
  //  始めの枠は武器だけ。ほかの枠には、武器でない品 items も入る（most(品)：その品を入れられる枠の数、cell：枠の名前（無ければ「武器」）、room(組, 機体)：その機体で使える枠か（無ければ全部）、tell：組の効き目を画面に出す文、spec(品)：その品の値の文）。レイノスの枠は原作の 6 つ（解析 02。プ）で、始めは 3 つが空き
  const L2FIX = Object.values(A.L2BODY).flatMap(b => b[10] && b[10].fix || []);   // 機体に付いたままで、選べない装置
  // 品の値の文（欄 spec：品 → 文。空なら出さない）。値は物理の表から引く。原作のレイノス2 の準備の画面と同じ項目（威力 ATTACK POWER ＝ 表の値 ÷ 40・種類・弾・重さ。実）に、撃つ間を足した【案】
  //  種類 A・B・C は、任務の中の傷の式が使う値（行の pt）。原作の画面の字は、PR-・L-・PUNCH でこれと合わない（検証 632.1 の守りの列は pt で引く）
  const shot = (pw, n, more, cd) => '威力 ' + pw + (n ? '　弾 ' + n : '') + (more ? '（' + more + '）' : '') + (cd ? '　間 ' + (cd / 60).toFixed(2) + ' 秒' : '');
  const K2 = A.L2DEVK, DEVSAY = {
    total: n => '配分総量 +' + n, mob: n => '機動力の上限 +' + n, wp: n => '武器点の上限 +' + n, repair: n => '修理の上限 +' + n,
    hp: n => '耐久 +' + n, pow: n => '力 +' + n, es: n => '力 ' + 2 ** n + ' 倍', lv: n => '装甲の段の上の限り +' + n, bay: n => '武器の枠 +' + n, cool: n => '噴射の長さ ' + (100 / K2.cool[n]).toFixed(2) + ' 倍', dash: n => 'ダッシュの速さ +' + K2.dash[n] + '%', jump: n => '跳ぶ速さ +' + K2.jump[n] + '%', load: n => '込め直しの時間 ' + K2.load[n] + '/' + K2.load[0], aim: () => '照準が速い', ana: () => '照準の先の敵の耐久が見える' };
  const l2Say = v => {
    const q = A.L2WPN[v], d = A.L2DEVS[v], shield = v && A.L2SHIELD.kind[v];
    const points = n => 'WEAPON ' + n + ' 点';
    if (shield) return points(shield[3]) + '　重さ ' + shield[2];
    const one = v => Math.trunc(v / 40), kg = '　重さ ' + (q || d || {}).kg;
    return q ? shot((q.bd ? q.pw.map(one).join('・') : one(q.pw[0])) + '（種類 ' + 'ABC'[q.pt] + '）', q.fill ? 0 : q.mag, q.res && '予備 ' + q.res + ' 回', q.cd) + '　' + points(q.points) + kg : d ? Object.keys(DEVSAY).filter(k => d[k]).map(k => DEVSAY[k](d[k])).join('・') + kg : ''; };
  const LGEAR = { list: A.LWPN.name.map((n, id) => [id, n]).filter(q => q[1]), items: [[0, '（空き）'], [A.LARMOR.armor, 'ARMOR'], [A.LARMOR.shield, 'SHIELD']], most: v => v ? v === A.LARMOR.armor ? A.LARMOR.own : A.LWPN.own[v] || 1 : Infinity, init: [1, 3, 13, 0, 0, 0], cell: '枠 ', spec: v => A.LWPN.name[v] ? shot(A.LWPN.pw[v], A.LWPN.n[v], A.LWPN.rel[v] && (A.LWPN.rel[v] / 60).toFixed(2) + ' 秒で込め直し', A.LWPN.cd[v]) : '',
    tell: g => { const q = A.leynosFit(g); return '耐久 ' + q.hp * A.LARMOR.base + '　重さ ' + q.load.toFixed(2) + ' 倍'; } }, EMPTY = [['', '（なし）']], cells = ([i, j], o) => Object.fromEntries(Array.from({ length: j - i }, (_, k) => [i + k, o])), rowsOf = o => Object.keys(o).map(n => [n, n]);
  function powerPart(key, name) {
    const list = [['', '自動'], ...Array.from({ length: 30 }, (_, i) => [i + 1, String(i + 1)])];
    function hint(fit) {
      const { min, max, value } = fit.power[key];
      const extra = key === 'repair' ? '　回復速度に影響なし' : '';
      return min + '〜' + max + ' 点　配分 ' + value + extra;
    }
    return { name, list, hint, forMech(mech, fit) {
      const { min, max, standard, requested } = fit.power[key];
      const rates = A.L2MOBILE[mech?.body ?? 1];
      const label = p => p + (key === 'mob' ? '（' + rates[p] + '%）' : ' 点');
      const items = [['', key === 'mob' ? '標準 ' + label(standard) : '自動']];
      for (let p = min; p <= max; p++) items.push([p, label(p)]);
      // 機体や装置の変更前に選んだ値が上限を超えたら、その旨を表示する。
      if (requested > max) items.push([requested, label(requested) + ' 上限超過']);
      return items;
    } };
  }
  function powerText({ power }) {
    const { total, mob, wp, repair, left, excess, shortage } = power;
    const notes = [];
    if (excess) notes.push('総量が ' + excess + ' 点不足のため自動調整');
    if ([mob, wp, repair].some(p => p.requested > p.max)) notes.push('配分上限を超過した分を調整');
    if (shortage) notes.push('武器に ' + shortage + ' 点不足。原作では出撃不可。開発版では出撃可');
    return '配分 ' + (total - left) + ' / ' + total + '　残り ' + left + ' 点' +
      (notes.length ? '（' + notes.join('・') + '）' : '');
  }
  // 装備欄は出撃時と同じ絵を使う。手に持たない武器は弾・腕・防御の光を表示する。
  function l2GearPic(v, mech) {
    if (!v) return;
    if (A.L2SHIELD.kind[v]) return 'l2plate';
    const q = A.L2WPN[v];
    if (!q) return;
    if (q.gun) return 'l2gun_' + q.gun;
    if (q.k === 'ms') return 'vx_shot_' + q.art + '_rot';
    if (q.k === 'op') return 'l2b3wear';
    if (q.k === 'pu') return 'l2b' + (mech?.body ?? 1) + 'armf';
    if (v === 'G-SONIC') return 'l2sonic0';
    if (v === 'G-CANNON' || v === 'G-SHOT' || v === 'G-VIPER') return 'l2b7wear';
  }
  const L2GEAR = { pic: l2GearPic, spec: l2Say, list: rowsOf(A.L2WPN), items: EMPTY, init: A.l2Start(), most: v => v && typeof v !== 'number' ? 1 : Infinity, of: q => A.l2Start(q && q.body), room: (g, q, f = A.l2Fit(q?.body, g)) => { return i => i < A.L2AT.arms[1] ? i < f.room : i < A.L2AT.devs[0] || i >= A.L2AT.devs[1] || i < A.L2AT.devs[1] - f.own.length; },
    parts: { [A.L2AT.plate]: { name: '装甲', list: rowsOf(A.L2PLATES) }, [A.L2AT.lv]: { name: '段', list: Array.from({ length: 26 }, (_, n) => [n, String(n)]) }, ...cells(A.L2AT.devs, { name: '装置', list: EMPTY.concat(rowsOf(A.L2DEVS).filter(q => !L2FIX.includes(q[0]))) }), [A.L2AT.sh]: { name: '盾', list: rowsOf(A.L2SHIELD.kind).map(q => q[0] ? q : EMPTY[0]) },
      [A.L2AT.mob]: powerPart('mob', '機動力 MOBILE'), [A.L2AT.wp]: powerPart('wp', '武器点 WEAPON'), [A.L2AT.repair]: powerPart('repair', '修理 REPAIR') },
    fit: (g, mech) => A.l2Fit(mech?.body, g),
    tell: (g, mech, q = A.l2Fit(mech?.body, g)) => {
      const h = q.sh && AR && AR.en[A.L2SHIELD.kind[q.sh][0]];
      return [
        powerText(q), '必要な WEAPON ' + q.weaponPoints + ' 点',
        '武器は' + (q.sh ? '盾のほかに ' : ' ') + q.room + ' つまで',
        q.own.length && '外せない装置：' + q.own.join('・'),
        (q.nm !== g[A.L2AT.plate] || q.lv !== g[A.L2AT.lv]) && 'この機体に付くのは ' + q.nm + ' ' + q.lv + ' 段',
        '守り A' + q.p[0] + '・B' + q.p[1] + '・C' + q.p[2],
        '耐久 ' + q.hp.toFixed(2) + ' 倍', '力 ' + q.pow, '重さ ' + q.load.toFixed(2) + ' 倍',
        h && '盾の守り ' + h.map((r, i) => 'ABC'[i] + r[1] / 400).join('・')
      ].filter(Boolean).join('　');
    } };
  // ガンハザード：主武器 1 つと、機体の枠の数（GHBODY の subs）までの特殊武器を、種類と段から選ぶ（育成の代わり。docs/GUNHAZARD.md の 5）
  const ghList = sub => Object.keys(A.GHWPN).filter(k => !A.GHWPN[k].man && !A.GHWPN[k].crew && !!A.GHWPN[k].sub === sub).flatMap(k => A.GHWPN[k].mag.map((_, i) => [k + (i + 1), A.GHWPN[k].name + ' ' + (i + 1)]));
  const GHSUBS = Math.max(...Object.values(A.GHBODY).map(q => q.subs)), GHSH = 1 + GHSUBS, GHMAIN = ghList(false), GHGEAR = { list: GHMAIN, init: ['vg1', 'hn1', ...Array(GHSUBS - 1).fill(''), 'sh1', 'ju3'] /* 原作の新しいゲームの始めの持ち物（実。主記憶 $7E7547〜）。バーニアは、機体を測ったデバッグ画面の 3 番【案】 */, most: v => v ? 1 : Infinity, room: (g, q) => i => i <= (q ? q.subs : A.GHBODY[1].subs) || i >= GHSH, parts: { 0: { name: '主武器', list: GHMAIN }, ...cells([1, GHSH], { name: '特殊武器', list: EMPTY.concat(ghList(true), Object.keys(A.GHPLATE).map(k => [k, A.GHPLATE[k].name])) }), [GHSH]: { name: '盾', list: EMPTY.concat(Object.keys(A.GHSHIELD).map(k => [k, A.GHSHIELD[k].name])) }, [GHSH + 1]: { name: 'バーニア', list: Object.keys(A.GHVERN).map(k => [k, A.GHVERN[k].name]) } }, spec: v => { if (!v) return ''; if (A.GHVERN[v]) return '噴ける長さ ' + (A.PSETS.gh1.fuelT * A.GHVERN[v].tune.fuelT).toFixed(1) + ' 秒。力は 3 番の ' + A.GHVERN[v].tune.thrust.toFixed(2) + ' 倍'; if (A.GHSHIELD[v]) return '前の弾を止める。壊れない'; if (A.GHPLATE[v]) return '撃たない。機体の耐久を ' + A.GHPLATE[v].hp + ' 足す。その分、少し重くなる'; const Q = A.GHWPN[v.slice(0, 2)], i = v[2] - 1;
    if (Q.arm) return '威力 ' + Q.pw[i] + '。腕を伸ばして殴る。押すたびに 1 回。弾は要らない';
    if (Q.lure) return '宙に浮く囮。' + (Q.lure[i] / 60).toFixed(0) + ' 秒、敵の照準と誘導弾を引き受ける。耐久 ' + Q.pw[i] + '。' + Q.mag[i] + ' 個、戻らない';
    if (Q.heal) return '修理の無人機の群れ。中で止まって立つと、1 秒に ' + Q.heal[i] * 30 + ' 直る。' + (Q.last[i] / 60).toFixed(0) + ' 秒続く。' + Q.mag[i] + ' 回、戻らない';
    if (Q.jolt) return '傷は無い。当たった敵を ' + (Q.jolt[i] / 60).toFixed(1) + ' 秒止める。' + Q.mag[i] + ' 発、戻らない';
    return shot(Q.pw[i] + (Q.dirs ? ' × ' + Q.dirs[i].length : ''), Q.mag[i], Q.sub ? '戻らない' : Q.rel ? '撃ち切ると ' + (Q.rel[i] / 60).toFixed(2) + ' 秒で込め直し' : '撃たない間、' + (Q.fill[i] / 60).toFixed(2) + ' 秒に 1 発戻る', Q.gap ? 0 : Q.cd[i]); } };
  //  grade：難しさの名前（ある作品だけ。選んだ番号 opt.grade が世界の欄 w.grade。0 が原作の初期設定。レイノスの中身は leynos1.js の表 GRADE・HP）
  //  tally：ミッションのあとの成績（ある作品だけ。画面はミッション選択の上に出す。原作に任務の終わりの画面がある作品は、欄 done（pic 背景の絵、<pic>word 字の絵、title 見出し、se 行の音と終わりの行の音）を持ち、選択へ戻る前にも出す（page.html の donePut）。rows：[名前, 値] の行、rank：階級（あれば、一番よい物を残す））。ある作品の点は、ミッションごとに 0 から数える【案】（原作のレイノスは 8 面を通して足し、品を増やすのに使う。ここではミッションも品も始めから選べる）
  const GAMES = { v: { name: 'ヴァルケン', film: 'v_open', prep: '09', lose: { at: 67, dim: [0, 64], white: 1, song: '', hush: 160 - 67 }, arms: (g, stage) => (carry.v = !carry.v || first(stage) ? A.valkenArms(carry.v) : carry.v), restart: 'scene', dead: '87FA', low: { below: 64, id: '8805', t: '（通信）機体の損傷が大きい' }, launch: { pic: 'vlaunch', x: 16, v: [1, 4], a: 0.25, life: 20 }, fade: { dim: 32, all: 60, up: 0 } },   // fade：面を移る前に、dim f で画面が消え、始めから all f で移る。ヴァルケン 実（場面 7 → 8。all は検証 413.2 の 45〜65）、レイノス 実（1 つの状態で 16 f）、レイノス2 実（62 f で黒、141 f で次の読みこみ。検証 463.2）
    l: { name: 'レイノス', film: 'l_open', prep: '8', sum: '3', grade: ['NORMAL', 'HARD', 'HYPER'], lose: { at: 0, dim: [RETRY - 16, 16], song: '4' }, gear: LGEAR, tally: w => M.L1.tally(w), arms: (g, stage) => (carry.l = !carry.l || first(stage) ? A.leynosArms(g.slice()) : carry.l), restart: 'mission', fade: { dim: 16, all: 16, up: 16 } },
    l2: { name: 'レイノス2', film: 'l2_open', prep: 'set', sum: 'res', lose: { at: 0, dim: [50, 160] /* 原作は 190 f。やり直しまでに消えきる長さ【案】 */, song: '' }, gear: L2GEAR, tally: w => M.VS.tally(w), arms: (g, stage, mech) => { const f = A.l2Fit(mech.body, g); return A.l2Arms(f.arms, f.sh, f); }, restart: 'mission', fade: { dim: 62, all: 141, up: 16 } },
    g: { name: 'ガンハザード', film: 'g_open', prep: '12', sum: '2D', done: { pic: 'ghdone', title: '作戦成功', se: ['07', '06'] }, tally: w => M.GH.tally(w), lose: { at: 0, dim: [RETRY - 28, 28], song: '' }, dead: 'down', gear: GHGEAR, arms: (g, st, M) => { if (first(st)) carry.found = []; return A.ghArms(carry.found.reduce(A.ghGear, g.filter((_, i) => GHGEAR.room(g, M)(i))), M && M.hp); }, restart: 'mission', fade: { dim: 32, all: 60, up: 16 } } };   // up：ヴァルケン 実（どの場面も、始めから 2〜4 f でふつうの明るさ。検証 582.1。前の 32 f は、面の前の説明の画面の長さだった）、レイノス 実（2・3 面目の始め 16 f。lyfade.py）、レイノス2 実（任務 1・2 の始めの状態から約 16 f）
  const gearOf = (game, gear, mech) => { const G = GAMES[game].gear; return G && ((gear || {})[game] || (G.of ? G.of(MECHS[mech]) : G.init)); };   // 作品の装備の組（選んでいなければ始めの組）
  // ── ミッション（ユーザーの目標 2026-12-04：ミッションを選んでクリアする）。原作の面・任務 1 つ ＝ 1 ミッション。中の場面は続けて進む ──
  // ミッションの説明の文の番地（原作の、面の前の説明の画面。ヴァルケンは表 $81:C1E2（解析 48）、レイノス2 は題と、ディスクの絵 S1〜S7.TXT の文（試作 613）。レイノスの画面は面の番号だけで、文が無い）：ミッションを選ぶ画面に出す
  const BRIEF = { V1: '839E', V2: '8428', V3: '84A4', V4: '8579', V5: '8600', V6: '86B4', V7: '8754', R1: 'brief:1', R2: 'brief:2', R3: 'brief:3', R4: 'brief:4', R5: 'brief:5', R6: 'brief:6', R7: 'brief:7' };
  const MISSIONS = [
    ['V1', '1　コロニー強襲', ['v:0']], ['VS', '回る船を止める（試作）', ['v:spin']], ['V2', '2　軌道の巣窟', ['v:1']], ['VP', '反動で帰る（試作）', ['v:push']], ['VG', '太陽を背に（試作）', ['v:sun']], ['VH2', '押して量る（試作）', ['v:weigh']], ['V9', '見通しをつなぐ（試作）', ['v:relay']], ['VX', '砂の雲（試作）', ['v:sand']], ['VQ2', '渦で止める（試作）', ['v:eddy']], ['VJ2', '九十度先が動く（試作）', ['v:gyro']], ['VK2', '追うなら、下へ（試作）', ['v:lower']], ['VA2', '漏れをさがす（試作）', ['v:leak']], ['VA3', '地球の磁石に押させる（試作）', ['v:wire']], ['VE', '見張りの目（試作）', ['v:eye']], ['VB3', '日の光を集める（試作）', ['v:focus']], ['VZ', '手を離す時（試作）', ['v:sling']], ['VC2', '燃料を底へ寄せる（試作）', ['v:settle']], ['V3', '3　アーク・ノバ', ['v:2', 'v:3', 'v:4'], ['外（無重力）', '中', '外壁・エンジン']], ['VO', '二機の網（試作）', ['v:net']], ['V4', '4　大気圏突入', ['v:5', 'v:6'], ['前', '後']],
    ['VF3', '手足だけで向きを変える（試作）', ['v:cat']], ['VL2', '浅すぎず、深すぎず（試作）', ['v:entry']], ['V5', '5　黄昏の追撃', ['v:7', 'v:8'], ['基地', 'シャトルを追う']], ['VD', 'おとりの灯（試作）', ['v:decoy']], ['VY', 'さっきの自分（試作）', ['v:echo']], ['VF', '撃てない燃料庫（試作）', ['v:fuel']], ['VR', 'しんがり（試作）', ['v:rear']], ['VK', '足もとの音（試作）', ['v:dig']], ['VI3', '一つは嘘をつく（試作）', ['v:gauge']], ['VJ3', '混ぜて調べる（試作）', ['v:pool']], ['VD2', '吹き消す（試作）', ['v:blow']], ['VE2', '弾幕の後ろ（試作）', ['v:curtain']], ['VP2', '見えている所に居ない（試作）', ['v:depth']], ['VV2', '泡の壁（試作）', ['v:foam']], ['VF2', '落ちる荷に追いつく（試作）', ['v:dive']], ['VT2', '浮かせて滑らせる（試作）', ['v:float']], ['VU2', '音を水で消す（試作）', ['v:hush']], ['VN2', '捨てる時（試作）', ['v:boost']], ['VW2', '冷やしてはめる（試作）', ['v:chill']], ['VX2', 'かげろうを読む（試作）', ['v:mirage']], ['VE3', '同じ鍵の二通（試作）', ['v:cipher']], ['VJ', '信管の秒（試作）', ['v:fuze']], ['VL', '一つの灯（試作）', ['v:lamp']], ['VU', '肩を借りる（試作）', ['v:step']], ['VI', '揺らして破る（試作）', ['v:swing']], ['VI2', '止まって見える時（試作）', ['v:strobe']], ['VB2', '橋を押し出す（試作）', ['v:bridge']], ['VS2', '先頭を代わる（試作）', ['v:wake']], ['VQ3', 'ぶらんこで渡る（試作）', ['v:sway']], ['VB', '同時に断つ（試作）', ['v:break']], ['VH', '熱をさます（試作）', ['v:heat']], ['VY2', '空気につぶさせる（試作）', ['v:crush']], ['VO3', '背中合わせで登る（試作）', ['v:chimney']], ['V0', '交代で眠る（試作）', ['v:sleep']], ['VQ', '音にまぎれる（試作）', ['v:noise']], ['VG2', '水を跳ねる爆弾（試作）', ['v:skip']], ['VR2', '触れる前に逃がす（試作）', ['v:spark']], ['VA', '雪の庇（試作）', ['v:snow']], ['VK3', 'ころを継ぐ（試作）', ['v:roller']], ['VD3', '曲がった線路でねらう（試作）', ['v:curve']], ['VM2', '雪をよそへ積もらせる（試作）', ['v:fence']], ['VL3', 'そりに体重をかける（試作）', ['v:luge']], ['VH3', '水の管でそろえる（試作）', ['v:tube']], ['VR3', '三本の足で歩く（試作）', ['v:bound']], ['V6', '6　銃火山脈', ['v:9', 'v:10', 'v:11']], ['VN', '浮き橋（試作）', ['v:ferry']], ['VM3', '屋根を渡る（試作）', ['v:roof']], ['VN3', '放水を押さえる（試作）', ['v:jet']], ['VP3', '竿で舟を進める（試作）', ['v:quant']], ['VW', '合言葉（試作）', ['v:pass']], ['VZ2', '後ろを空けて撃つ（試作）', ['v:blast']], ['VC', '列にまぎれる（試作）', ['v:march']], ['VO2', '妨害のすき間（試作）', ['v:hop']], ['VC3', '壁をたたく文字（試作）', ['v:knock']], ['V7', '7　兵士達の終幕', ['v:12', 'v:13', 'v:14', 'v:15', 'v:16', 'v:17']], ['V8', '8　停戦の夜（試作）', ['v:night']], ['VM', '月の査察（試作）', ['v:moon']], ['VT', '投げ渡す（試作）', ['v:toss']],
    ['LS', '最後の補給船（試作）', ['l:supply']], ['LQ', '黙った観測所（試作）', ['l:quiet']], ['VG3', '夜明けの線と歩く（試作）', ['v:dawn']], ['L1', '1　ガニメデ基地', ['l:1']], ['LE', '基地を出る人たち（試作）', ['l:exodus']], ['LM3', '棒で跳ぶ（試作）', ['l:vault']], ['LM', '崩れた坑道（試作）', ['l:cave']], ['LD2', '煙の向き（試作）', ['l:smoke']], ['LR3', '氷をみがく（試作）', ['l:sweep']], ['L2', '2　丘を下って着陸地点へ', ['l:2']], ['L3', '3　宇宙', ['l:3']], ['LF', '止血（試作）', ['l:seal']], ['LW2', '動かない空気（試作）', ['l:stale']], ['LT2', '焼けないように回す（試作）', ['l:roast']], ['LF3', '海へ落とす（試作）', ['l:fall']], ['LB', '寄って来る機雷（試作）', ['l:mine']], ['LQ2', '横切る者は映らない（試作）', ['l:notch']], ['L4', '4　落ちる・森・縦の通路', ['l:4a', 'l:4b', 'l:4c'], ['落ちる', '森と水辺', '縦の通路']],
    ['LL', '灯を守る（試作）', ['l:lamp']], ['LN', '滑走路を直す（試作）', ['l:strip']], ['LW', '二本の線（試作）', ['l:bear']], ['L5', '5　水の上の基地', ['l:5']], ['LP', '電力を分ける（試作）', ['l:power']], ['LI', '索で止める（試作）', ['l:wire']], ['LE2', '浴びる量を分ける（試作）', ['l:dose']], ['LJ', '波に合わせる（試作）', ['l:swell']], ['LO2', '翼の氷を落とす（試作）', ['l:ice']], ['LA2', '低い所を流れる（試作）', ['l:gas']], ['LX2', '燃える幅を避ける（試作）', ['l:inert']], ['LV2', '見えない炎（試作）', ['l:unseen']], ['LY2', '電気の歩幅（試作）', ['l:stride']], ['LY', '位相を合わせる（試作）', ['l:sync']], ['LJ3', '中を透かす（試作）', ['l:scan']], ['LC', '生かして捕まえる（試作）', ['l:catch']], ['LL2', '二枚の板（試作）', ['l:mat']], ['LB2', '避雷針を立てる（試作）', ['l:bolt']], ['LJ2', '積む順（試作）', ['l:load']], ['LI2', '背景と同じ熱（試作）', ['l:skin']], ['LU2', '流れ星で話す（試作）', ['l:burst']], ['LG', '砲の目（試作）', ['l:guns']], ['LK', '線路を切りかえる（試作）', ['l:rail']], ['LS2', '影の長さ（試作）', ['l:shade']], ['LM2', '頭を下げさせる（試作）', ['l:pin']], ['LN2', '霧を焼く（試作）', ['l:fido']], ['LA3', '鳥は慣れる（試作）', ['l:flock']], ['LX', '鏡でつなぐ（試作）', ['l:glass']], ['LE3', '赤と白の灯（試作）', ['l:papi']], ['LA', '弾道をさかのぼる（試作）', ['l:arc']], ['LH2', '遠い、近い（試作）', ['l:spot']], ['LO3', '綱をすべり下りる（試作）', ['l:zip']], ['LB3', '暗さに目を慣らす（試作）', ['l:dark']], ['L0', '凧を上げる（試作）', ['l:kite']], ['LC2', '脚の代わり（試作）', ['l:nose']], ['LI3', '一字の誤り（試作）', ['l:parity']], ['L6', '6　崖・丘・建物', ['l:6a', 'l:6b', 'l:6c'], ['崖を下る', '丘を登る', '建物の中']], ['LH', '弾を込める（試作）', ['l:shell']], ['LR', '答えない機体（試作）', ['l:reply']], ['LG2', '道をあける索（試作）', ['l:charge']], ['LK2', '縮む前に（試作）', ['l:weld']], ['LU', '積んで登る（試作）', ['l:stack']], ['LF2', '長い荷を通す（試作）', ['l:beam']], ['LT', '天秤（試作）', ['l:scale']], ['LZ', '振れを止める（試作）', ['l:crane']], ['LD', '遅れて届く声（試作）', ['l:lag']], ['LQ3', '壁を蹴って上がる（試作）', ['l:kick']], ['LP2', '石つぶてを止める（試作）', ['l:grit']], ['LR2', '一つずつ開ける扉（試作）', ['l:lock']], ['L7', '7　居住区・宇宙の艦', ['l:7a', 'l:7b'], ['居住区', '宇宙の艦']], ['LO', '曲がる弾（試作）', ['l:spin']], ['LP3', '長い管を通す（試作）', ['l:duct']], ['LZ2', '割れ目の先（試作）', ['l:crack']], ['LV', '空気を抜く（試作）', ['l:vent']], ['LC3', '回転をためる輪（試作）', ['l:wheel']], ['LK3', '浮いた水を集める（試作）', ['l:blob']], ['LL3', '玉突き（試作）', ['l:billi']], ['LN3', '磁石の靴（試作）', ['l:sole']], ['LG3', '向かい合わせに締める（試作）', ['l:lid']], ['LH3', '重さを作る（試作）', ['l:tether']], ['LD3', '光の帆（試作）', ['l:sail']], ['L8', '8　最後の戦い', ['l:8a', 'l:8b', 'l:8c'], ['宇宙', '一騎打ち', '建物の中']], ['L9', '9　漂う人たち（試作）', ['l:drift']],
    ['R1', '任務 1　森林地帯', ['l2:1']], ['RC', '三人に頼む（試作）', ['l2:call']], ['RS', '見えない狙撃手（試作）', ['l2:snipe']], ['RN', '命綱（試作）', ['l2:rope']], ['RE', '落ちて来る荷（試作）', ['l2:crate']], ['R2', '任務 2　山岳地帯と前線基地', ['l2:2']], ['RH2', '一本道を譲り合う（試作）', ['l2:lane']], ['RV', '声で撃つ（試作）', ['l2:voice']], ['RE3', '塩か、砂か（試作）', ['l2:deice']], ['RO2', '火と水で割る（試作）', ['l2:spall']], ['RG2', '張りを保つ（試作）', ['l2:span']], ['RY2', '出口から溶かす（試作）', ['l2:thaw']], ['RJ', '跡を消す（試作）', ['l2:snow']], ['RC3', '体の芯から（試作）', ['l2:core']], ['RZ', '弾を数える（試作）', ['l2:count']], ['RC2', '迎え火（試作）', ['l2:grass']], ['RD2', '橋を落とす時（試作）', ['l2:drop']], ['RF', '二つの火（試作）', ['l2:fire']], ['RU2', '踏んだまま（試作）', ['l2:tread']], ['RU', '一つの傘（試作）', ['l2:chute']], ['RV2', '窓の震えを読む（試作）', ['l2:pane']], ['RA', '検問（試作）', ['l2:gate']], ['RX2', 'どれが本物か（試作）', ['l2:shell']], ['RH3', '井戸の地図（試作）', ['l2:wells']], ['R3', '任務 3　トーナメント', ['l2:3']], ['RP', '人の流れ（試作）', ['l2:crowd']], ['RB3', '遅い所へ入る（試作）', ['l2:chain']], ['RT', '動けない1機（試作）', ['l2:haul']], ['RF2', '撮って帰る（試作）', ['l2:photo']], ['RP2', '影で大軍に見せる（試作）', ['l2:march']], ['RK', '煙が晴れる前に（試作）', ['l2:smoke']], ['RB2', '光ってから聞こえるまで（試作）', ['l2:flash']], ['RQ', '壕を掘る（試作）', ['l2:trench']], ['RM2', '地面を凍らせる（試作）', ['l2:freeze']], ['RA3', 'ゆっくり抜く（試作）', ['l2:mire']], ['R4', '任務 4　補給部隊の護衛', ['l2:4']],
    ['RR2', '傾いた塔を立て直す（試作）', ['l2:lean']], ['RH', 'だれから運ぶ（試作）', ['l2:triage']], ['RJ2', '逃げ場のある方へ（試作）', ['l2:rock']], ['RI2', '固まるまで（試作）', ['l2:form']], ['RS2', '壁を冷やして守る（試作）', ['l2:cool']], ['RL', '手で呼ぶ（試作）', ['l2:lamp']], ['RE2', '照明弾（試作）', ['l2:flare']], ['RY', '二人で外す（試作）', ['l2:bomb']], ['RD3', '血を分ける（試作）', ['l2:blood']], ['RN2', '水を入れて開ける（試作）', ['l2:hatch']], ['RG', '残り三十発（試作）', ['l2:last']], ['RD', '荷台の上（試作）', ['l2:bed']], ['RI', '砲弾を撃ち落とす（試作）', ['l2:mortar']], ['RA2', '間をあける（試作）', ['l2:gap']], ['RM', '互いの足もと（試作）', ['l2:feet']], ['RQ2', '跳ねる弾（試作）', ['l2:skim']], ['RL2', '地面をゆるめる（試作）', ['l2:quick']], ['RF3', '誘爆を止める間（試作）', ['l2:stack']], ['RK2', '少しずつ持ち上げる（試作）', ['l2:lift']], ['RT2', '杭が止まるまで（試作）', ['l2:pile']], ['RZ2', '空気で水を止める（試作）', ['l2:cais']], ['RB', '正面の硬い敵（試作）', ['l2:back']], ['RX', '塔を倒す（試作）', ['l2:mast']], ['RG3', '濁りを沈める（試作）', ['l2:alum']], ['RI3', '綱か、柱か（試作）', ['l2:truss']], ['RJ3', '引き込み線（試作）', ['l2:shunt']], ['RO', '同時に落とす（試作）', ['l2:salvo']], ['RK3', '焼いた鋲を投げる（試作）', ['l2:rivet']], ['RW2', '空の陣地（試作）', ['l2:camp']], ['RL3', '櫂をそろえる（試作）', ['l2:oar']], ['RM3', '綱を引き合う（試作）', ['l2:tug']], ['RN3', '踏み車（試作）', ['l2:tread2']], ['RO3', 'はしごを押さえる（試作）', ['l2:ladder']], ['RP3', 'すりばちの壁を走る（試作）', ['l2:bowl']], ['RQ3', '管に乗って転がす（試作）', ['l2:barrel']], ['RR3', '門を押さえる（試作）', ['l2:brace']], ['R5', '任務 5　攻略ポイント', ['l2:5']], ['R6', '任務 6　宇宙要塞', ['l2:6']], ['RW', '盾の後ろ（試作）', ['l2:plate']], ['R7', '任務 7　機動兵器 QZ', ['l2:7']], ['R8', '任務 8　落ちる 1 機（試作）', ['l2:fall']],
    ['G1', '1-1　港の護衛', ['g:1-1']], ['G2', '1-2　市街を抜ける', ['g:1-2']], ['G3', '1-3　岩山を越える', ['g:1-3']], ['G4', '1-4・1-5　基地の罠と脱出', ['g:1-4', 'g:1-5a', 'g:1-5b', 'g:1-5c'], ['基地に着く', '監房', '基地の通路', '基地の外壁']], ['G5', '2-1　サンクトリヒの政府軍本部', ['g:2-1']], ['G6', '2-4　オステン村', ['g:2-4']], ['G7', '2-7　エレヌの丘', ['g:2-7']], ['G8', '2-2　アルペンヌ', ['g:2-2']], ['G9', '2-8　ルボンの森', ['g:2-8']], ['GF', '火を止める（試作）', ['g:wild']], ['G10', '2-3　ホルン師団施設', ['g:2-3a', 'g:2-3b'], ['基地の外', '基地の中']], ['GF2', '雪の下の声（試作）', ['g:snow']], ['G11', '2-6　デュア師団施設', ['g:2-6a', 'g:2-6b'], ['基地の外', '基地の中']], ['G12', '2-5　ヴェント司令部', ['g:2-5a', 'g:2-5b', 'g:2-5c'], ['基地の外', '基地の中', '化学兵器の工場']], ['GC', '傾けずに運ぶ（試作）', ['g:level']], ['G13', '3-1　レーダーサイト', ['g:3-1']], ['G14', '3-2　バルトフ山のヘリ', ['g:3-2']], ['G15', '3-3　エミルと会う橋', ['g:3-3']], ['G16', '3-5　廃墟の市街', ['g:3-5']], ['G17', '3-6　地雷原の洞穴', ['g:3-6']], ['G18', '3-7　大型兵器ツェルネンコ', ['g:3-7']], ['GR', '足跡をたどる（試作）', ['g:trace']], ['GI', '薄い氷（試作）', ['g:ice']], ['GT', '三つの入口（試作）', ['g:radar']], ['G19', '4-2　串刺しの砂漠', ['g:4-2']], ['G20', '4-3　陸上戦艦ガレオン', ['g:4-3a', 'g:4-3b', 'g:4-3c', 'g:4-3d', 'g:4-3f', 'g:4-3e'], ['艦に追いつく', '艦の中', '監房の並び', 'ルヴェンの監房', '格納庫への案内', '甲板']], ['G21', '4-4　ナヴァル要塞の崖', ['g:4-4']], ['G22', '4-5　荷電粒子砲', ['g:4-5a', 'g:4-5b', 'g:4-5c'], ['崖の上の台地', '要塞の中', '出口']], ['GH3', '砂ぼこりへ降ろす（試作）', ['g:rotor']], ['G67', '4-6　盾の兵', ['g:4-6']], ['GB3', '濡らして冷やす（試作）', ['g:clay']], ['GF3', '磁石の狂い（試作）', ['g:swing']], ['GB', '捕虜の交換（試作）', ['g:swap']], ['GD3', '車輪の空気を抜く（試作）', ['g:tyre']], ['G23', '4-8　盾の博士', ['g:4-8']], ['G24', '5-6　故郷の街', ['g:5-6']], ['GM', '機体の無い一人（試作）', ['g:foot']], ['G25', '5-7　首相官邸', ['g:5-7']], ['G26', '5-8　雨の街のアーク', ['g:5-8']], ['G27', '5-9　抜け道のルーク', ['g:5-9']], ['G28', '5-4　ビーグ陸軍基地', ['g:5-4']], ['G29', '5-5　司令部', ['g:5-5a', 'g:5-5b'], ['司令部の外壁', '司令部の中']], ['G30', '6-1　密林の不時着機', ['g:6-1']], ['G31', '6-2　密林の追跡', ['g:6-2']], ['G32', '6-3　野営地', ['g:6-3a', 'g:6-3b', 'g:6-3c'], ['野営地', '地下の基地', '地下の基地の奥']], ['G33', '6-4　ジャンガ村', ['g:6-4']], ['G34', '6-5　洞窟への道', ['g:6-5']], ['G35', '6-6　洞窟の首相', ['g:6-6']], ['GK', '出足の重い車（試作）', ['g:check']], ['G36', '6-7　和平会議場', ['g:6-7']], ['G37', '7-1　油田プラント', ['g:7-1']], ['G38', '7-2　鉄橋のトラック隊', ['g:7-2']], ['GH2', '氷山を座らせる（試作）', ['g:berg']], ['GC3', '底の深さで知る（試作）', ['g:chart']], ['G39', '7-3　カラ海の艦隊', ['g:7-3']], ['GZ', '沈む船を保つ（試作）', ['g:trim']], ['GK2', '油で波をしずめる（試作）', ['g:oil']], ['GJ3', '探した所ほど、居ない（試作）', ['g:search']], ['GP', '二人を動かす（試作）', ['g:pair']], ['G40', '7-4　地下の爆薬庫', ['g:7-4']], ['GU', '潮が満ちる前に（試作）', ['g:tide']], ['GL3', '雪を転がす（試作）', ['g:ball']], ['GJ', '氷の道（試作）', ['g:road']], ['G41', '7-5　海岸の揚陸艇', ['g:7-5']], ['GE2', 'つないで止める（試作）', ['g:couple']], ['GC2', '錨で進む（試作）', ['g:kedge']], ['GN2', '上がる空気を継ぐ（試作）', ['g:soar']], ['GN3', '流氷を渡る（試作）', ['g:floe']], ['GM2', '重さの違う水（試作）', ['g:salt']], ['GP3', '氷の裏を歩く（試作）', ['g:under']], ['GW2', '急いで上げない（試作）', ['g:deco']], ['GY', '水の階段（試作）', ['g:lock']], ['GX2', '船の磁気を消す（試作）', ['g:magnet']], ['GA3', '音の曲がる海（試作）', ['g:bend']], ['G42', '7-6　無人の揚陸艇', ['g:7-6']], ['G43', '7-7　基地の地下トンネル', ['g:7-7']], ['G44', '7-8　海底の出入口', ['g:7-8']], ['GW', '浮かべる（試作）', ['g:float']], ['G68', '7-11　水中の隊長機', ['g:7-11']], ['G45', '7-9　“赤ザメ”の要塞', ['g:7-9a', 'g:7-9b', 'g:7-9c', 'g:7-9d'], ['雪原', '要塞の迷路', '奥の通路', 'サカタの盾']], ['GE', '風下を行く（試作）', ['g:wind']], ['G46', '7-12　守備隊の空母', ['g:7-12']], ['GD', '二人で開ける扉（試作）', ['g:gate']], ['GN', '鳴らす人、撃つ人（試作）', ['g:ping']], ['G47', '8-1　市長の館', ['g:8-1']], ['GG2', '風の層（試作）', ['g:balloon']], ['GG3', '肩の後ろに立つ（試作）', ['g:herd']], ['G48', '8-2　クスコ村', ['g:8-2']], ['GA2', '水を継ぐ（試作）', ['g:relay']], ['GL', '山を越える重さ（試作）', ['g:load']], ['GJ2', '急に閉めない（試作）', ['g:valve']], ['GR2', '先に来る小さな揺れ（試作）', ['g:tremor']], ['GO3', '管の上を渡る（試作）', ['g:pipe']], ['GO2', '空転させない（試作）', ['g:slip']], ['G49', '8-3　遺跡の基地', ['g:8-3']], ['GO', '揺れる橋（試作）', ['g:sway']], ['GV2', '屋根の灰を下ろす（試作）', ['g:ash']], ['GZ2', '釜の水と火（試作）', ['g:boil']], ['GL2', '高い所を越える水（試作）', ['g:siphon']], ['GS2', 'わざとあふれさせる（試作）', ['g:spill']], ['G50', '8-4　ふもとの兵器工場', ['g:8-4']], ['G69', '8-6　殴る機体の2機', ['g:8-6']], ['GD2', '焼けるブレーキ（試作）', ['g:brake']], ['GE3', '浮きで川を測る（試作）', ['g:ford']], ['GK3', 'いちばん短い線（試作）', ['g:lines']], ['G51', '8-1　市長の館、地下', ['g:8-1b', 'g:8-1c', 'g:8-1d', 'g:8-1e']], ['G52', '8-5　逃げる輸送機の追跡', ['g:8-5']], ['GV', '滑車で引く（試作）', ['g:pulley']], ['GI2', '水をふさがない（試作）', ['g:levee']], ['G53', '9-1　サントスの合流点', ['g:9-1']], ['GB2', '流れで渡る（試作）', ['g:ferry']], ['GI3', '鍵の1本（試作）', ['g:logs']], ['GT2', '一人ずつ渡す声（試作）', ['g:word']], ['GU2', '柱に巻いて止める（試作）', ['g:wrap']], ['GM3', '跳ね板（試作）', ['g:plank']], ['GQ2', '沈む穀物（試作）', ['g:grain']], ['G54', '9-2　空中艦の爆撃', ['g:9-2']], ['G66', '9-9　三人組の機体', ['g:9-9']], ['G70', '9-8　荷台を引く機体', ['g:9-8']], ['GP2', '町に灯を戻す（試作）', ['g:grid']], ['GR3', '高い足で渡る（試作）', ['g:stilt']], ['G55', '9-4　情報管理室', ['g:9-4', 'g:9-4b', 'g:9-4c', 'g:9-4d', 'g:9-4e']], ['GX', '線を引く（試作）', ['g:wire']], ['G56', '9-3　妨害電波の基地', ['g:9-3']], ['G57', '9-5　空中戦艦', ['g:9-5']], ['GY2', '汲み過ぎない井戸（試作）', ['g:well']], ['GQ3', '船べりへ乗り出す（試作）', ['g:hike']], ['G58', '9-6　バイアブランカ基地', ['g:9-6', 'g:9-6b', 'g:9-6c', 'g:9-6d', 'g:9-6e']], ['GQ', '群れを読む（試作）', ['g:flock']], ['GH', '空の給油（試作）', ['g:fuel']], ['G59', '10-1　センチネルの護衛艦隊', ['g:10-1']], ['G60', '10-2　センチネルのエンジン', ['g:10-2']], ['G61', '10-3　センチネルの機内', ['g:10-3a', 'g:10-3b', 'g:10-3c']], ['G62', '11-1　アトラスの外壁', ['g:11-1']], ['GS', '土台の砲火（試作）', ['g:base']], ['G63', '11-2　アトラスの中', ['g:11-2']], ['G64', '11-3　アトラスの上の階', ['g:11-3']], ['G65', '11-4　アトラスの中枢へ', ['g:11-4', 'g:11-4b', 'g:11-4c', 'g:11-4d', 'g:11-4e'], ['昇降機を乗り継ぐ', '中枢の階', 'コアの部屋', '脱出', '脱出ポッドの部屋']], ['GA', 'アトラスが切れる日（試作）', ['g:cut']]].map(([id, name, st, sub]) => ({ id, name, st, sub, game: STAGES[st[0]].game, brief: BRIEF[id] || null }));
  //  parts：武器でない枠（枠の番号 → 名前と、入る品の一覧。レイノス2 の装甲・段・装置）
  const gearList = (G, i) => G.parts && G.parts[i] ? G.parts[i].list : i && G.items ? G.items.concat(G.list) : G.list;   // 枠 i に入る品
  // 枠 i に品 v を入れた組。ほかの枠に同じ品を持てる数だけ入れてあれば、その始めの 1 つと枠を入れかえる（入れかえると始めの枠が武器でなくなる時は、入れない）
  function gearPut(game, gear, i, v, mech) { const G = GAMES[game].gear, a = gearOf(game, gear, mech).slice(), same = a.flatMap((q, k) => k !== i && q === v ? [k] : []); if (same.length >= G.most(v)) a[same[0]] = a[i]; a[i] = v; return gearOk(game, a) ? a : gearOf(game, gear, mech); }
  const gearOk = (game, a) => { const G = GAMES[game] && GAMES[game].gear; return !!G && a.length === G.init.length && a.every((v, i) => gearList(G, i).some(q => q[0] === v) && a.filter(q => q === v).length <= G.most(v)); };   // 表に合う組か（覚えていた組を使う前にも見る）
  // 機体を入れる（面の作品と、画面で選んだ機体から）。opt：{ mech：機体の欄の値（'auto' は面の作品の機体）、enArms：敵も一式の武器を使うか、gear：作品ごとの装備の組 { l、l2 } }。返す値は使う機体の名前
  function applyMech(w, stage, opt) { const game = STAGES[stage].game, mech = mechOf(stage, opt.mech);   // 機体の値の組は makeWorld が入れた（同じ mechOf）
    w.m.wv = GAMES[MECHS[mech].game].arms(gearOf(MECHS[mech].game, opt.gear, mech), stage, MECHS[mech]); A.setGame(w, game || 'v');   // 面の作品の単位（sim.js の GAME_U）
    w.enArms = !!opt.enArms;   /* 敵の武器：原作どおりの弾か、自機と同じ一式の武器か（計画 C の残り。試作 185。試作 191 から、ヴァルケンの敵メカ・レイノスの敵の機体と脚で歩く敵・レイノス2 の歩く機体と強い機体にも） */
    w.hpK = game && mech !== game ? mechJ(mech) / mechJ(game) : 1; if (first(stage)) { carry.hp = 1; carry.task = MISSIONS.find(q => q.st[0] === stage).id; carry.wing = WG.muster(carry.wing, carry.task); carry.warned = carry.count = 0; if (GAMES[game] && GAMES[game].tally) carry.score[game] = 0; } if (STAGES[stage].warned) carry.warned = 1; const fit = w.m.wv && w.m.wv.fit || { hp: 1, load: 1 }; A.setLoad(w.m, fit.load); A.tuneTo(w.m, fit.tune); A.fullHp(w, MECHS[game || 'v'].hp * fit.hp); w.m.hp *= carry.hp; return mech; }   // 耐久力を入れる所はここ 1 つ：面の作品の自機の値 × 装甲の品の倍 fit.hp × 選んだ機体の J の比 hpK × 持ち越した割合。装甲の重さ fit.load もここで入れる
  // 1 拍（DT 秒）進める：物理（sim.js の step）と、面の進行の係（面の欄 mod：入力の手直し input・進める step・すり抜けの ghost）。
  //  画面の毎フレームのくり返しと試験（tests/world.js の frame）が同じこれを呼ぶ。w.ghost：無敵（傷を受けない、係の ghost を呼ぶ）
  const DT = 1 / 240;   // 物理の刻み（地形の当たりのばねは 1/60 秒の刻みでは強すぎる。見直し 33・43）
  // 画面の端でやられる（設計の見直し 82。検証 371.2・解析 19 の 13.1。プ＋実）：自機の胴の中心が、画面の横 die[0] px より左か、縦 die[1] px 以下（下の外）に出たら、耐久が 0 になる。作品の決まり GAME_U の欄 die（ヴァルケンだけ。無い作品は見ない）で、どの面も同じ。
  //  底なしの穴に落ちる・勝手に進む画面に置いていかれる、はどちらもこれ。無敵のときは除く
  //  画面の端で止まる：横 stop と縦 floatY（どちらも作品の決まり。縦は原作の点 origY で、重さの無い所と、噴射で飛ぶ面 w.fly だけ）。止めるのは、画面といっしょに動く見えない壁（w.sides。v は画面の速さ）で、自機の体だけに当たる（弾は素通り。sim.js の step）。
  //   ヴァルケン（検証 192・525.2。プ＋実）：飛ぶ場面はどれも、胴の中心で縦 40〜192。足もとは、立ち姿の 31 px 下とした。レイノス（検証 499.2。プ＋実）：横は 26〜299、縦は原作の物体の中心 21〜166 の 16 px 下。重さのある所では、落ちる速さと跳ぶ高さがこちらの物理なので、空中の見えない床になってしまう【案】
  //   壁の面は、胴の中心が原作の値で止まるように、胴の箱の分だけ外に置く。壁は自機がその内側に入った時にでき、止まる端とやられる端の差（8 px）より深く押しこまれたら消える（止まる間は少しめりこむ）。やられる端 die の無い作品では消えない。
  //   原作の縦 40（上の限り）はほかの面にもあるが、入れない【案】：跳ぶ高さを原作に合わせた（ご決定）ので、本物の重さでも画面の送りが追いつき、天井は要らない
  // 自機が動ける範囲（レイノス2 の限界。面の状態の欄 s.bound ＝ [左, 右, 上, 下] 地図の px。無い側は書かない）も、同じ壁で止める。横は胴の中心、上は頭、下は足で止まる（検証 60.5）。動ける範囲の壁は消えない
  const PER = Math.round(1 / 60 / DT);
  // 自機が動ける範囲 [左, 右, 上, 下]（地図の px）：面の係が狭める時は面の状態の欄 bound（レイノス2 の限界）、無ければ地図の四角。どの面も、地図の外で止まるのは自機だけ（地形の一覧に、地図の外の壁は入れない。設計の見直し 86）
  //  下へ落ちるとやられる作品（GAME_U の die）で重力のある面は、下を開けておく（底なしの穴。offScreen が見る）。噴射で飛ぶ面（w.fly）は落ちないので、下も止める。地図の大きさ W を持たない面（ステージ1）と、勝手に流れる画面の間（s.cruise。場面 7 は地図の左の外を飛ぶ）は無し
  const range = w => { const s = w.st, die = A.GAME_U[w.game].die; return s.bound || (s.W && !s.cruise ? [0, s.W, 0, die && A.getG() && !w.fly ? null : s.H] : null); };
  // 操縦を係が持つ間：面の始まりの動き（w.enter）と、面の終わりの自動の操縦（w.held）。画面の外から入り、外へ出ていくので、画面の端の決まりを見ない
  const held = w => !!(w.enter || w.held);
  // 倒れて床に着いている間、係の操縦は何もしない（敵の操縦者と同じ決まり。sim.js の stepSuit）。噴きつづけると、寝たまま床を滑って起きられない
  const handsOn = (w, inp) => (w.held || TK.acting(w.st)) && w.m.fallen ? {} : inp;
  // 会話の場面の操縦（src/talk.js の act）：決めた所まで歩いて止まり、そこを離れない。時間も敵も止まらないので、撃てる敵がいれば、僚機と同じ選び方で撃つ。いなければ、決めた物を見る
  const ACTOR = { near: 1, run: 8 };   // これより近ければ止まる、これより遠ければダッシュ m【案】
  function actor(w, q) { const m = w.m, foe = q.foe = WG.choose(w, q, m, WG.ROLE.line), o = PL.walk(m, q.to ?? A.haltX(m), { ...ACTOR, foe: foe ? PL.bodyOf(foe) : q.look && PL.bodyOf(q.look) }); return { mx: o.mx, dash: o.dash, jump: o.jump, throttle: o.throttle, fire: !!foe, aimX: o.ax, aimY: o.ay }; }
  function sides(w) { const s = w.st, m = w.m, P = m.P, U = w.game && A.GAME_U[w.game]; if (!U || !s) return; if (w.held || m.adrift) { w.sides = w.sideS = null; return; }
    const px = U.px, X0 = s.X0, hw = Math.max(-P.box[0], P.box[2]), W = w.sideS || (w.sideS = { cam: [], on: [] }), walls = [];
    const L = [1, 0], R = [-1, 0], UP = [0, -1], DN = [0, 1];   // 壁の面の向き（内側を向く）
    const wall = (n, at, v, deep) => walls.push({ n, at, v, deep, inn: A.sideGap(m, { n, at }) });   // at：面の位置（世界の m）、v：速さ、inn：自機が内側にいる深さ（m）、deep：これより深く押しこまれたら消える（m。無ければ消えない）
    if (U.stop) { const cx = (s.camL - X0) * px, cy = (s.H - s.camT) * px, deep = U.die && (U.stop[0] - U.die[0]) * px;
      W.cam.push([cx, cy]); if (W.cam.length > PER + 1) W.cam.shift();
      const T = Math.max(1, W.cam.length - 1) * DT, v = [(cx - W.cam[0][0]) / T, (cy - W.cam[0][1]) / T];   // 画面の速さは、原作の 1 フレーム（PER 拍）の平均（画面を 1 f ごとに送る面と、拍ごとに送る面がある）
      wall(L, cx + U.stop[0] * px - hw, v, deep); wall(R, cx + (s.vw - U.ow + U.stop[1]) * px + hw, v, deep);   // 右の端は、今の画面の右の端から測る（引いた画面でも、端までの長さは同じ）
      const Y = U.floatY && (w.fly || !A.getG()) && U.floatY.map(y => y - (m.y - A.origY(m)) / px); if (Y) { const u = cy - Y[0] * px, d = cy - ((s.vh || U.oh) - U.oh + Y[1]) * px; /* 下の端も、今の画面の下の端から測る */ wall(UP, u + P.head, v, deep); wall(DN, d + P.box[1], v, deep); } }
    const B = range(w); if (B) { const [l, r, u, d] = B; const [x0, x1] = [l, r].map(x => (x - X0) * px), [y0, y1] = [u, d].map(y => (s.H - y) * px), [fl, fr] = A.sideFaces(P, x0, x1); wall(fl.n, fl.at); wall(fr.n, fr.at);
      wall(UP, y0); if (d != null) wall(DN, y1 + P.hStand - P.hip[1] + P.box[1]); }
    W.on = walls.map((q, i) => (q.deep == null && !w.enter) || q.inn >= (W.on[i] ? -(q.deep ?? Infinity) : 0));   // 画面の壁は、自機が内側に入った時にでき、deep より深く押しこまれたら消える。動ける範囲の壁はいつもあり、外に居れば中へ戻す。ただし面の始まりの動きの間だけは、内側に入った時にできる（外から入ってくる。場面 8 は地図の下から）
    w.sides = walls.filter((q, i) => W.on[i]); }
  function offScreen(w) { const s = w.st, m = w.m, die = w.game && A.GAME_U[w.game].die; if (!die || !s || w.ghost || held(w) || w.over || !(m.hp > 0)) return;   // 面の始まりの、操作が効かない間は見ない（画面の外から入ってくる）
    const x = m.x / PX + (s.X0) - s.camL, y = s.H - A.origY(m) / PX - s.camT; if (x < die[0] || y >= die[1]) { m.hp = 0; s.lost = '画面の外に出た'; m.ev.push(['dead', m.x, m.y]); } }
  // 一時停止の間の小さい地図（field.js の chart）を出す面と、始めの目標 [横, 縦]（地図の px。無ければ空）。場面の表 $80:A0CF の欄 ＋04（$FFFF は小さい地図なし）と ＋38・＋3A（検証 363.1。プ）。場面 10 は、表にはあるが出さない（$80:C1FB。プ）
  //  ボスのいる間は、目標はボスに付いて動き、倒れると消える（$84:DAC3・DAD6。プ）。場面 3 の途中で書きかわる所（$82:C96B）は、原作が横の欄に縦の値を書く誤りで、入れていない【案】
  const CHARTS = { 'v:0': [5504, 544], 'v:1': [11956, 297], 'v:2': [1736, 832], 'v:3': [2000, 800], 'v:4': [], 'v:7': [], 'v:9': [], 'v:11': [], 'v:12': [], 'v:13': [], 'v:14': [], 'v:15': [], 'v:16': [], 'v:17': [] };
  const chartOf = w => { const q = CHARTS[w.stage], s = w.st, b = s && (s.boss || s.ace); return q && s ? FL.chart(s, b ? (b.hp > 0 ? [s.mx(b.x), s.my(b.y)] : null) : q.length ? q : null) : null; };
  // 任務の始まりの面で、操作が自機に渡るまでの秒（面の始まりの動き ENTER の長さ）。同じ世界を先に動かして数えるので、動きを変えても合う。世界を進めるので、遊ぶ時と同じ機体と武器（applyMech）を入れてから動かす。持ち越す物は元に戻す
  const apart = fn => { const own = { ...carry }; back(keep()); try { return A.aside(fn); } finally { for (const k in carry) delete carry[k]; Object.assign(carry, own); } };   // 遊びの続き（持ち越しと今の世界）を変えずに、別の世界で調べる。持ち越しは写しの方を使い、終わったら元の物へ戻す
  const lead = (stage, opt) => apart(() => { const w = makeWorld(stage, opt); applyMech(w, stage, opt); let t = 0; while (w.enter) { tick(w); t += DT; } return t; });
  // 面の地形：命令の図（src/order.js の fig）に使う。[幅, 高さ, 箱の一覧（面の状態の cur）]
  const mapOf = stage => apart(() => { const s = makeWorld(stage, { mech: 'auto', grade: 0, g: 1, enter: false }).st; return [s.W, s.tall, s.cur]; });
  // 耐久が少ない間（作品の欄 warn 以下）、決まった間で鳴り続ける警報。作品の欄 alarm：[音の番号, 間 f]
  function alarm(w, se) { const U = A.GAME_U[w.game], m = w.m, f = A.clockOf(w); if (!U.alarm || w.alarmF === f) return; w.alarmF = f; if (m.hp > 0 && m.hp <= m.hpMax * U.warn && f % U.alarm[1] === 0) se.push(U.alarm[0]); }
  const glass = w => { const s = w.st; if (s && s.mx) CV.look(s, [s.mx(w.m.x), s.my(A.origY(w.m))]); };   // 見える窓（cam.js の look）
  function tick(w, inp = {}) { w.carry.clock += DT; const md = STAGES[w.stage].mod, se = [], part = TK.acting(w.st), go = enterTick(w, part ? actor(w, part) : inp, se); if (!w.begun) { w.begun = 1; if (STAGES[w.stage].se) se.push(STAGES[w.stage].se); } if (inp.talk) se.push(TK.next(w.st)); alarm(w, se); A.step(w, handsOn(w, md && md.input ? md.input(w, go) : go), DT); if (!held(w) && !part) RD.step(w, inp); cruise(w, se); comeIn(w.st); for (const n of se) Array.isArray(n) ? w.m.ev.push(n) : A.seOut(w.m, n);   /* 始まりの動きの音 se は、出来事の一覧を空にする step のあとで出す */ if (w.ghost) w.m.hp = w.m.hpMax; if (w.st) w.st.tags = [w.m.crew && 'foot', WG.beside(w)].filter(Boolean); { const f = A.clockOf(w); if (f !== w.zoomF) { w.zoomF = f; CV.zoom(w.st, w.m, A.kitOf(w.m)); } } if (md) md.step(w, DT); glass(w); WG.step(w, w.mates, MECHS);   /* 僚機は、面の係の後。面の始まりが、飛ぶ面か・どこから始まるかを決めてから出る */ opening(w); sides(w); offScreen(w); judge(w); lowTalk(w); NT.step(w); if (w.ghost && md && md.ghost) md.ghost(w); }
  // 任務を終えた時の計器の値：sec H 時からの秒、hp 残った耐久の割合 %、saved 連れ帰った人数 [人, 乗っていた人]（無い任務は null）。文にするのは src/order.js の meter
  const facts = w => { const md = STAGES[w.stage].mod; return { sec: Math.floor(w.carry.clock), hp: Math.round(100 * clamp(RD.hpRate(w), 0, 1)), saved: md && md.saved && w.st ? md.saved(w.st) : null }; };
  const PLAYED = Object.keys(GAMES).filter(g => MISSIONS.some(q => q.game === g));   // 遊ぶ面のある作品。曲・動画・失敗の見せ方の欄は、この作品だけが持つ（面の無い作品は、機体と装備だけ）
  return { FIN, STAGES, MECHS, GAMES, PLAYED, MISSIONS, carry, keep, back, leave, songReq, menuSong, songVol, seOf, seTake, chartOf, mechJ, makeWorld, lead, mapOf, crewOf, along, applyMech, DT, tick, facts, judge, after, dimOf, white, loud, pace, offScreen, range, gearOf, gearList, gearPut, gearOk, FIELD, LYGROUND };
})();
if (typeof module !== 'undefined') module.exports = GM;
