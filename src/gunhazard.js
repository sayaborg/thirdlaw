// ガンハザードの面の係。どの面が入っているかは下の表 STAGE、面ごとの原作の決まりは docs/GUNHAZARD.md の「面 …」。地図と当たりは DATA.GUNHAZARD（assets/original/gunhazarddata.js）。
// 座標は地図の px（左上原点）。1 px は作品の単位（sim.js の GAME_U.g）。数はどれも原作の実測で、測っていない値には【仮】と書く。
// 敵も自機と同じ物理の機体で、係は「どこへ、どの速さで行きたいか」だけを渡す。
const GH = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : SIM;
  const { GUNHAZARD: D } = node ? require('./data.js') : DATA, T = node ? require('./talk.js') : TALK, CV = node ? require('./cam.js') : CAM, FL = node ? require('./field.js') : FLD, RD = node ? require('./ride.js') : RIDE, BR = node ? require('./brain.js') : BRAIN, PL = node ? require('./pilot.js') : PILOTS;
  const { px: PX, fps: FPS, vpf: VPF, ow: VW, oh: VH } = A.gameUnits('g');
  const say = (s, id, t, sec = 5) => T.say(s, 'g', t, sec, [].concat(id).map(q => s.name + ':' + q));   // 原作の文。無い版では、こちらで書いた短い文 t

  // ── 時間で色の替わる灯 ── 面のデータの欄 lamp がこの表の名前（読：$C0:0F1F・$C0:0EB1。romtools/gunhazard_tables.py の lamps）。every：1 段の f、cols：[色 A, 色 B] の並び（どの色も 32 段階で 1 段ずつ B へ寄り、そろうと 1 段待って A へ戻る）、turn：この色の並びを順に回す
  const LAMP = {
    pilot: { every: 4, cols: [['#001000', '#00c830']] }, green: { every: 5, cols: [['#083830', '#308058'], ['#185840', '#48b070'], ['#308058', '#60e088']] },
    lime: { every: 4, cols: [['#000810', '#305828'], ['#102018', '#488038'], ['#203820', '#60b048'], ['#305828', '#80e058']] }, alarm: { every: 5, cols: [['#f8f838', '#000000'], ['#f05808', '#000000'], ['#702020', '#000000']] },
    ember: { every: 2, cols: [['#f04818', '#181818']] }, amber: { every: 4, cols: [['#201820', '#684020'], ['#282028', '#c07820'], ['#606060', '#f8b060']] },
    vault: { every: 6, turn: ['#202020', '#201820', '#201818', '#202018'] },   // 面 7-4 の岩肌（測：ghvault の状態の色 62〜65）
    core: { every: 3, turn: ['#401058', '#480868', '#580878', '#600888', '#680898', '#7808a8', '#8000b8', '#8800c8', '#9800d8', '#a000e8', '#b000f8', '#201028', '#281038', '#381048'] },   // アトラスのコアの部屋の、球を走る紫の光（測：色 42〜4F）
  };
  // 灯 1 組 → 色ごとの 1 周り（page.html の lampCol の形）と、型紙の名前の頭
  const lampSet = ({ every, cols, turn }) => { const head = i => `lamp${i}_`; if (turn) return turn.map((_, i) => ({ mask: head(i), cyc: turn.map((_, k) => [turn[(i - k + turn.length) % turn.length], every]) }));
    const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) >> 3), hex = v => '#' + v.map(q => (q << 3).toString(16).padStart(2, '0')).join(''), P = cols.map(q => q.map(rgb)), n = Math.max(...P.map(([a, b]) => Math.max(...a.map((v, i) => Math.abs(b[i] - v)))));   // n：いちばん離れた色がそろうまでの段。組の中の色は、いっしょに折り返す
    const way = (a, b) => [...Array(n + 1).keys()].map(k => [hex(a.map((v, i) => v + Math.sign(b[i] - v) * Math.min(k, Math.abs(b[i] - v)))), every]); return P.map(([a, b], i) => ({ mask: head(i), cyc: [...way(a, b), ...way(b, a)] })); };
  for (const d of Object.values(D || {})) if (d.lamp) d.lamps = { [d.fg]: lampSet(LAMP[d.lamp]) };

  const stand = { mx: 0, jump: false };
  // ── 機体の種類 ── cy：絵のまん中（原作の物の位置）が足もとから何 px 上か。hp：耐久（原作の値）。def・mind：原作の定義と行動の脚本の番地（src/brain.js。置き場や湧く敵の表に脚本があれば、そちら）
  // 回りながら飛ぶ、当たると火の玉になる弾（原作の弾の係 $C1:DAD0）。v は段ごとの速さ（$C2:FCF0 の ＋14 から）
  // 尾を引く橙の弾（記録 $C2:FE9C）。構えた盾で跳ね返る（読 $C1:E3D1、実）：半分の速さで来た向きへ返り、落ちていく。撃つのは、面 4-3 の艦橋と面 7-7 のブロンテスだけ
  const COMET = { art: 'ghcomet', glance: { e: 0.5, se: '29' } };
  const SPIT = { pw: 'mid', v: [2, 2.5, 2.75, 3, 3.25], art: 'ghspit', se: '4b', bl: 'ghfire' };
  // 浮く戦車（B482）の欄：機体の体を持たず、床から浮いて進む（skimStep）。物の位置は体の中心
  // 車の体の敵の、弾の当たる箱（定義の表 box）。表は右を向いた時の値なので、左を向くと左右を返す（mirB）
  const boxed = def => ({ hb: A.pxBoxes(BR.foes[def].box, PX), mirB: 1 });
  const SKIMS = { hover: 1, drive: (w, s, e) => hovStep(w, s, e), cy: 0, tb: [], vx: 0, vy: 0, fr: 0, ...boxed('B482') };
  // 機体の敵の色は、強さの段 rank の色（BR の表 livery。描く所は page.html の dye）。段と違う色で出す物だけ、欄 tier で決める
  const UNIT = {
    foe: { type: 'ghfoe', def: 'DF7A', mind: 'B074', pset: 'ghfoe', pic: 'ghfoe', cy: 19 * PX, col: '#5f7a3a' },
    shd: { type: 'ghshd', def: 'AF46', mind: 'B0FA', pset: 'ghshd', pic: 'ghshd', cy: 26 * PX, col: '#b0a080' },
    arc: { type: 'gharc', def: 'BB33', pset: 'gharc', pic: 'gharc', tier: 6, cy: 29 * PX, keep: 1, hp: 2868, col: '#8a4a48' },
    raid: { type: 'ghraid', def: 'AF8A', mind: 'B120', pset: 'ghraid', pic: 'ghraid', cy: 25 * PX, col: '#7a7058' },
    gru: { type: 'ghgru', def: 'B0D0', mind: 'B0E2', pset: 'ghgru', pic: 'ghgru', cy: 26 * PX, col: '#8a8a76', gun: { se: '4e', art: 'ghstreak' } },
    ldr: { type: 'ghldr', def: 'AF8A', mind: 'CE42', pset: 'ghldr', pic: 'ghraid', cy: 25 * PX, rank: 1, col: '#c07a3a' },
    por: { type: 'ghpor', def: 'C34E', mind: '86A6', pset: 'ghpor', pic: 'ghpor', cy: 33 * PX, col: '#7a7a5a' },
    big: { type: 'ghbig', def: 'B230', mind: 'B438', pset: 'ghbig', pic: 'ghbig', cy: 25 * PX, col: '#7a6a5a' },
    lavv: { type: 'ghlav', def: 'BB33', mind: 'A550', pset: 'gharc', pic: 'ghlav', cy: 29 * PX, rank: 1, col: '#7a6a90' },   // 色違い（面 9-5）
    kel: { type: 'ghkel', def: 'B39C', mind: 'B35A', pset: 'ghkel', pic: 'ghkel', cy: 19 * PX, col: '#6a5a80', gun: { at: [-3, 18] } },   // 面 9-4 の臼砲の機体
    csr: { type: 'ghcsr', def: 'B40E', mind: 'A172', pset: 'ghcsr', pic: 'ghcsr', cy: 32 * PX, col: '#6a5a80' },   // 面 9-4 の背に砲を積んだ機体
    tug: { type: 'ghtug', def: 'B26A', mind: 'F32A', pset: 'ghtug', pic: 'ghtug', cy: 25 * PX, rank: 1, col: '#5a6048', drive: tugStep },   // 面 9-8 の荷台を引く機体
    gdn: { type: 'ghgrd', def: 'E002', rank: 0, pset: 'ghgdn', pic: 'ghgdn', cy: 24 * PX, col: '#6a8aa8', gun: { at: [14, 7] } },   // 味方のガーディアンの機体（面 9-1）
    can: { type: 'ghcan2', def: 'B1F6', mind: 'B438', pset: 'ghcan2', pic: 'ghcan2', cy: 28 * PX, col: '#7a6a5a' },
    hop: { type: 'ghhop', def: 'B012', mind: 'B236', pset: 'ghhop', pic: 'ghhop', cy: 15 * PX, col: '#6a7a4a' },
    low: { type: 'ghlow', def: 'B10A', mind: 'B120', pset: 'ghlow', pic: 'ghlow', cy: 21 * PX, col: '#8a7a62' },
    hov: { type: 'ghhov', def: 'B482', mind: 'B522', ...SKIMS, pic: 'ghhov', col: '#7a7266' },
    zer: { type: 'ghzer', def: 'C28E', mind: 'AAD4', pset: 'ghzer', pic: 'ghzer', cy: 43 * PX, keep: 1, rank: 1, col: '#7a8a4a', gun: { pw: 'mid', v: 2, at: [34, 5], art: 'ghspit' } },
    brd: { type: 'ghbrd', def: 'AFCE', mind: 'B120', pset: 'ghbrd', pic: 'ghbrd', cy: 27 * PX, col: '#8a7a68' },
    aeg: { type: 'ghaeg', def: 'B2E8', mind: 'D024', pset: 'ghaeg', pic: 'ghaeg', cy: 27 * PX, col: '#6a8a5a' },   // 面 4-6：色違いと、大きな盾の機体
    how: { type: 'ghhow', def: 'B17E', mind: 'B462', pset: 'ghhow', pic: 'ghhow', cy: 21 * PX, col: '#9a8878', gun: { at: [9, 18] } },
    vlt: { type: 'ghvlt', def: 'BDBF', mind: 'AC6C', pset: 'ghvlt', pic: 'ghvlt', tone: '3f' /* 回る翼（$C3:72B9） */, cy: 50 * PX, keep: 1, rank: 1, col: '#70789a' },
    spr: { type: 'ghspr', def: 'B506', mind: 'A45A', pset: 'ghspr', pic: 'ghspr', cy: 17 * PX, col: '#8a8070', gun: { at: [16, 4] } },
    tub: { type: 'ghtub', def: 'B1B8', mind: 'B2EE', pset: 'ghtub', pic: 'ghtub', cy: 26 * PX, col: '#8a7a68' },
    rvn: { type: 'ghrvn', pset: 'ghrvn', pic: 'ghrvn', cy: 20 * PX, hp: 375, ally: 1, thru: 1, hard: 1, col: '#c8a030' },   // ルヴェンの機体（面 4-3）
    sak: { type: 'ghsak', pset: 'ghsak', pic: 'ghsak', cy: 28 * PX, hp: 600, ally: 1, thru: 1, hard: 1, col: '#4a9a78' },
    gen: { type: 'ghgen', pset: 'ghgen', pic: 'ghgen', cy: 27 * PX, hp: 600, ally: 1, thru: 1, col: '#c0452a' },
    grd: { type: 'ghgrd', def: 'DF36', mind: 'B82A', pset: 'ghgrd', pic: 'ghgrd', cy: 21 * PX, col: '#6a8a3a', gun: { at: [10, 7] } },
    bru: { type: 'ghbru', def: 'B4CE', mind: 'B634', pset: 'ghbru', pic: 'ghbru', cy: 24 * PX, col: '#8a7a4a' },
    ark: { type: 'ghlav', def: 'BB33', pset: 'gharc', pic: 'gharc', tier: 6, cy: 29 * PX, keep: 1, rank: 1, col: '#8a4a48' },
    merc: { type: 'ghgen', def: 'C202', mind: 'B73A', pset: 'ghgen', pic: 'ghgen', cy: 27 * PX, keep: 1, rank: 1, col: '#c0452a' },
    luke: { type: 'ghluk', def: 'DC3E', pset: 'ghluk', pic: 'ghluk', cy: 24 * PX, keep: 1, rank: 1, col: '#a0482a', gun: { rank: 2, pw: 'burst', v: 9, at: [35, 11], art: 'ghbolt', se: '38', bl: 'ghfire' } },
    bom: { type: 'ghbom', def: 'BBBD', mind: 'AF8C', pset: 'ghbom', pic: 'ghbom', cy: 12 * PX, col: '#8a7a3a' },
    jun: { type: 'ghjun', def: 'B056', mind: 'DBD4', pset: 'ghjun', pic: 'ghjun', cy: 18 * PX, rank: 1, col: '#7a7a4a' },
    bis: { type: 'ghbis', def: 'BBFD', pset: 'ghbis', pic: 'ghbis', cy: 19 * PX, keep: 1, rank: 1, col: '#a03a28', gun: { v: 3 } },
    bal: { type: 'ghbal', def: 'BC85', pset: 'ghbal', pic: 'ghbal', cy: 27 * PX, keep: 1, rank: 1, col: '#4a7a72', gun: { pw: 'burst', v: 5, at: [38, 0], art: 'ghfist', se: '2f' } },
    sch: { type: 'ghsch', def: 'B74A', pset: 'ghsch', pic: 'ghsch', cy: 29 * PX, keep: 1, rank: 1, col: '#3a7a72' },
    schv: { type: 'ghsch', def: 'B74A', pset: 'ghsch', pic: 'ghschv', cy: 29 * PX, keep: 1, rank: 3, col: '#6a5a80' },   // 色違い（面 10-1）
    mar: { type: 'ghmar', def: 'BAE7', mind: 'EB74', pset: 'ghmar', pic: 'ghmar', cy: 25 * PX, rank: 2, tier: 9, col: '#5a78c0', gun: { ...SPIT } },
    div: { type: 'ghdiv', def: 'BA9B', mind: 'A5E6', pset: 'ghdiv', pic: 'ghdiv', cy: 27 * PX, rank: 1, tier: 8, col: '#5a7ab0', gun: { ...SPIT } },
    rok: { type: 'ghrok', def: 'B090', mind: 'B4E0', pset: 'ghrok', pic: 'ghrok', cy: 18 * PX, rank: 1, col: '#8a6a2a' },
    chf: { type: 'ghchf', def: 'B2AA', mind: '908A', pset: 'ghchf', pic: 'ghchf', cy: 32 * PX, keep: 1, rank: 2, col: '#4a6a8a', gun: { bl: 'ghfire', pw: 'heavy', v: 6, at: [57, 10], art: 'ghslug', se: '38' }, shoot: charge, drive: chargeStep },
    lav: { type: 'ghlav', def: 'BB33', pset: 'gharc', pic: 'ghlav', cy: 29 * PX, keep: 1, rank: 1, col: '#5a6a3a' },
    roy: { type: 'ghroy', def: 'C498', mind: 'F680', pset: 'ghroy', pic: 'ghroy', cy: 27 * PX, rank: 3, col: '#5a4a7a' },
    uni: { type: 'ghuni', def: 'C454', mind: 'F5D6', pset: 'ghroy', pic: 'ghuni', cy: 26 * PX, hp: 1080, rank: 4, col: '#3a5a80', gun: { pw: 'mid', art: 'ghlaz' } },   // アトラスの無人機（面 11-2）。体の速さは近衛兵と同じ。耐久は原作（4320）の 1/4【案】
    spd: { type: 'ghspd', def: 'C138', pset: 'ghspd', pic: 'ghspd', cy: 33 * PX, keep: 1, rank: 3, col: '#3a4644', shoot: podFire },
    edl: { type: 'ghedl', def: 'C308', pset: 'ghedl', pic: 'ghedl', cy: 32 * PX, keep: 1, rank: 3, col: '#7aa09a', free: 1, shoot: lance, drive: lanceStep },
    grt: { type: 'ghgrt', def: 'C17E', mind: 'A704', pset: 'ghgrt', pic: 'ghgrt', cy: 47 * PX, keep: 1, rank: 2, col: '#7a7a4a', shoot: urnFire },
    bro: { type: 'ghbro', def: 'BE3B', pset: 'ghbro', pic: 'ghbro', cy: 45 * PX, keep: 1, rank: 2, col: '#4a6aa0', gun: { pw: 'mid', v: 4, at: [43, 10], ...COMET } },
    ruv: { type: 'ghsprt', pset: 'ghsprt', pic: 'ghsprt', cy: 19 * PX, hp: 375, ally: 1, thru: 1, col: '#c0a030' },
    leros: { type: 'ghfoe', pset: 'ghfoe', pic: 'ghleros', cy: 19 * PX, hp: 600, ally: 1, col: '#9aa6a0' } };
  const ARMOR = 4;   // アークの装甲：同じ弾の傷が 1/4 になる（12 → 3）。耐久を 4 倍にして表す
  const ground = (s, x, y = s.d.floor ? s.d.floor - 76 : 0) => A.groundAt(s.X(x), s.Y(y));   // 横 x の、高さ y から見下ろした床。y が無ければ、道の高さ floor の少し上から。floor の無い面（山）は、いちばん上の床
  const INDOOR = 24;   // 天井のある所で、床から何 px 上から見下ろすか
  const tough = ({ def, rank = 0 }) => BR.foes[def].hp * [1, 3, 8, 20, 48][rank];   // 耐久：定義の耐久 × 強さの段 rank の倍率（表 $C2:FA6D）
  const unit = (s, k, x, o) => { const { hp, cy, ...U } = { rank: UNIT[k].def && s.tier, ...UNIT[k] }, n = (o && o.hp || hp || tough({ ...U, ...o })) * (k === 'arc' ? ARMOR : 1); return wakes(s, { ...U, ...(U.mind ? { ...(!U.hover && { pilot: mindPilot }), step: U.drive || mindStep } : {}), cy, ly: 1, ext: true, t: 0, x: s.X(x), y: ground(s, x), ...KINDS[k], ...o, ...A.hpOf('g', n) }, x); };
  // 弾の威力（$C2:FD10〜FD2E。種類ごとに、撃つ側の段 0・1 …）と、軽い弾の速さ px／f（$C2:FCF0 の 1/4）。自機の傷は、装甲（$1C66。段 0 で 1）を引いた分（$C1:E1BE）
  const PW = { light: [8, 17, 34, 68, 136], mid: [12, 24, 48, 96, 192], heavy: [16, 32, 64, 128, 256], burst: [24, 48, 96, 192, 384] }, QUICK = [2.25, 3, 3.25, 3.5, 3.75], ARM = 1, HARSH = 2, harm = (k, rank = 0) => PW[k][Math.min(rank, HARSH)] - ARM;   // HARSH：原作は、店で装甲を強くする前提で段 3・4 の威力を使う。店と育成を入れないので、傷は段 2 で頭打ちにする【案】
  // 敵の銃（機体の欄 gun。無ければこれ）：v 速さ px／f（並びなら段ごと。無ければ、段の軽い弾の速さ）、pw 威力の種類（無ければ light）、at 弾の出る所（物の位置から前と上へ px）、low・high 斜め下・斜め上へ撃つ時の弾の出る所（無ければ at）、slant 斜めに撃つ角（無ければ、いつも水平）、aim いつもこの角へ撃つ、art 弾の絵（無ければバルカン）、se 撃つ音（無ければバルカン）、bl 当たった時の形（無ければ作品のふつうの形）、shard 空中で割れる弾（下の SHARD）。撃つ間は行動の脚本と武器の間（BR.foes の gap）が決める
  const GUN = { at: [12, 0] }, DIAG = { ...GUN, slant: Math.PI / 4 }, MANGUN = { ...DIAG, lit: null /* 火は撃つ姿の絵にある */, bl: ['ghhit', 'ghflash', 'ghflash'] }, BURST = { se: '2b', bl: 'ghfire' };   // DIAG：面 1-3 の敵（実）。MANGUN：歩兵の銃（$C2:FCA8）。BURST：当たると火の玉になる弾（$C2:FCAC・C5F2）
  // 味方（欄 ally）の弾は、自機の弾と同じく敵にだけ当たる。敵がねらう相手：欄 prey（(w, e) から相手を返す関数）があればその相手、無ければ自機。囮（特殊武器のデコイ）が浮いている間は、囮
  const hero = (w, e) => !e.ally && A.lureOf(w, e) || e.prey && e.prey(w, e) || w.m;
  // 狙う相手の割りふり（sim.js の markOf）：何番目の敵か nth は、原作と同じく、毎 f 詰めて数える。画面の端での立つ所もずらす。sole：脚本がいつも自機を見る敵
  function assign(w) { let n = 0; for (const e of w.enemies) if ((e.br || e.Q) && !e.ally && e.hp > 0) e.nth = n++; }
  const mark = (w, e) => (e.ally || e.br && e.br.sole || !(e.br || e.Q) ? hero(w, e) : A.lureOf(w, e) || A.markOf(w, e));
  const tilt = (w, e, { slant, at }) => { const q = mark(w, e), dy = q.y - e.y - e.cy - at[1] * PX; return slant && Math.abs(dy) > Math.abs(q.x - e.x) * Math.tan(slant / 2) ? Math.sign(dy) : 0; };   // 斜めに狙う向き（上 1・下 −1・水平 0）
  // 砲の向き：原作の、撃てる角度の表 aim と、砲の回る速さ turn（1 f に 1/256 周の何倍か）を持つ敵（BR.foes）は、砲の向き e.dial（1 周 256。0 が真上、64 が前）を、相手の方へ 1 f に turn ずつ回す（aimStep。原作の C1:E093）。撃つ角と弾の出る所は、その時の向きが入る行。
  //  付け根は、原作の絵の並びにある腕の印（BR.seats。絵のコマごと）。その表に無い敵は、銃の欄 base［前, 上］px か、水平に撃つ時の弾の出る所 at から決まる。銃の欄 def は、敵の定義と別の定義の武器を使う時の番地。表の無い敵と、銃に角 slant・aim を持つ敵は tilt で、一瞬で向ける
  const gunOf = (e, G) => { const D = BR.foes[G.def || e.def]; return D && D.aim && !G.slant && G.aim == null ? D : null; };
  const seatOf = (e, G) => { const L = !G.def || G.def === e.def ? BR.seats[e.pic] || BR.seats[e.type] : null; return L && (L[e.fr || 0] || L.find(q => q)); };
  const socket = (e, D, G) => { const S = G.base || seatOf(e, G); if (S) return S; const [, , x, y] = D.aim.slice(2).reduce((p, r) => (Math.abs(r[1]) < Math.abs(p[1]) ? r : p)); return [G.at[0] - x, G.at[1] - y]; };
  // 今の砲の向き。返す { k 上 1・下 −1・水平 0、a 角、at 弾の出る所［前, 上］px、n 表の何番めの角か（砲の絵の番号） }
  function bore(w, e, G) { const D = gunOf(e, G); if (!D) { const k = tilt(w, e, G); return { k, a: k * (G.slant || 0), at: k < 0 && G.low || k > 0 && G.high || G.at }; }
    const R = D.aim.slice(2), n = R.findIndex(r => Math.floor(e.dial ?? 64) < r[0]), [, up, x, y] = R[n], [bx, by] = socket(e, D, G); return { n, k: Math.sign(up), a: up * Math.PI / 128, at: [bx + x, by + y] }; }
  // 1 f 分、砲を回す。脚本が向きを決めている間（旗 hold）は、相手を追わない
  function aimStep(w, e) { const G = e.gun || GUN, D = gunOf(e, G);
    if (D) { e.dial ??= 64; if (!(e.br && e.br.hold)) { const [lo, hi] = D.aim, [bx, by] = socket(e, D, G), q = mark(w, e), dx = Math.abs(q.x - e.x - (e.face || -1) * bx * PX), dy = q.y - e.y - (e.cy || 0) - by * PX; e.dial += A.clamp(A.clamp(64 - Math.atan2(dy, dx) * 128 / Math.PI, lo, hi) - e.dial, -D.turn, D.turn); } }
    const B = bore(w, e, G); e.look = B.k; e.aimRow = B.n; }
  // 敵の弾。面の強さの段で絵が替わる 4 種（表 $C7:5941）は、その段の絵で出す
  const STAGED = new Set(['ghrnd', 'ghkeg', 'ghspit', 'ghfmis']), tierOf = (w, art, rank) => (STAGED.has(art) ? w.st.tier : rank || 0);   // 敵の弾の段：STAGED の弾は、絵も傷も速さも面の段（読 $C4:3B4C・$1CB6〜）。ほかの弾は撃つ敵の段
  const HULLED = new Set(['ghtubm', 'ghrocket', 'ghnade']);   // 撃つ機体の絵の頁に入っている弾（読 $C4:407D・$C4:3D42・$C4:4135）。色も、撃つ機体の段の色になる
  function foeOut(w, x, y, vx, vy, dmg, o) { return A.foeShot(w, x, y, vx, vy, dmg, { ...(STAGED.has(o.art) && { tier: w.st.tier }), ...(HULLED.has(o.art) && o.by && { tier: o.by.rank || 0 }), ...(o.by && { prey: mark(w, o.by) }), ...o }); }   // prey：追う弾の相手。撃った敵が受け持つ相手を追う
  const fire = (w, e, kg, aim, from) => { const f = e.face || -1, G = e.gun || GUN, B = bore(w, e, G), a = aim ?? G.aim ?? B.a, art = G.art || 'ghrnd', R = e.ally ? G.rank ?? (e.rank || 0) : G.rank ?? tierOf(w, art, e.rank), v = G.v ? [].concat(G.v)[Math.min(R, [].concat(G.v).length - 1)] : QUICK[R], [ax, ay] = from || (aim == null ? B.at : G.at); foeOut(w, e.x + f * ax * PX, e.y + e.cy + ay * PX, f * v * Math.cos(a), v * Math.sin(a), harm(G.pw || 'light', R), { by: e, ...(e.ally && { own: 1, free: 1, wd: harm(G.pw || 'light', R), lv: R }), ...(e.ally && !G.art ? { art: 'ghvul', tier: R } : { art }), lit: G.lit === undefined ? 'ghmuz' : G.lit, kg, se: G.se, bl: G.bl, shard: G.shard && { ...G.shard, wait: G.shard.at }, glance: G.glance, ...(G.ric && { ric: G.ric + R, rest: A.BOUNCE.e }) }); };
  // 敵の頭：原作の行動の脚本（src/brain.js）が「どこへ・跳ぶか・撃つか」を決め、体は自機と同じ物理が動かす
  const FOE = { sight: 190, thin: 3, push: 0.4, set: 0.2, gap: 8 };   // set：真上へ跳ぶ溜めに入る横の速さ（歩きの速さとの比）。gap：宙で、体の箱の先の何 px までを、横の壁と見るか。push：宙で上りきっても、行きたい速さのこの割合より遅ければ、横へ噴く。thin：足もとがすり抜け足場かを見る深さ px
  const off = (s, e) => Math.abs(s.mx(e.x) - s.camL - VW / 2) > VW / 2;   // 画面の外にいるか
  // 画面から離れすぎた敵は消える（読 $C1:D1BB。画面の左上から見た物の位置。湧く敵は枠が空き、次が来る。倒した点には数えない）。置いてあった敵は、去った所とその時の耐久で置き場へ戻り、近づけばまた出る（読 $C1:306D）。脚本の命令 gone で去った敵は戻らない（読 $C1:3064）。消えないのは、枠の ＋2E に bit 4 が立つ物：アーク（欄 keep。実）と、ポッドを載せた運び屋（読 $C4:7E2C）
  const STRAY = { x: [-288, 544], y: [-80, 336] }, strayed = (s, x, y) => { const [l, r, t, b] = A.spill(s, { ow: 256, oh: 224 }); return x < STRAY.x[0] - l || x >= STRAY.x[1] + r || y < STRAY.y[0] - t || y >= STRAY.y[1] + b; };
  function leave(s, e, y, ever) { if (e.post && !ever) s.todo.push({ at: [e.post, s.mx(e.x), y], hp: e.hp, mind: e.mind }); e.hp = 0; e.fled = 1; }
  const wakes = (s, e, x) => { const end = e.def && BR.foes[e.def].end; if (end) e.fell ??= end; if (e.def) e.jolts = BR.foes[e.def].jolt; if (e.mind) e.br = { ...BR.start(e.mind, e.face || -1, e.wave ? null : x, e.br ? e.br.go : 1), gap: e.kin && e.kin.gap ? [].concat(e.kin.gap, 0) : BR.foes[e.def].gap }; return e; };
  const arms = V => (V.kit === 'g' ? A.ghWpn(V.slots[V.cur])[1] : 0);   // 手に持つ主武器の段 0〜4（原作の $1C8A）
  // 脚本が見る自分の横の位置。原作の敵は、間合いの幅に入った所で止まれと命じられ、歩く速さまで落としてから、定義の加速 acc で滑って止まる（測：面 1-2 の機体は 30〜36 px、2-2 の機体は 15〜19 px。romtools/scratch/verify/ghstop.py）。開発版の体は止まるまでの長さが違うので、「止まった時に、原作と同じ所に居る」位置を見せる：本当に止まる所から、原作で滑る分を戻す
  // 噴射で飛ぶ間（e.path）は、体が追っている点から、同じ決まりで見込む（原作の体は遅れずにその点を動く）
  //  勝手に進む画面（s.auto）の床では、画面に対して止まる所を見せる（画面の速さで走っている体は、画面の中では止まっている）
  const here = (e, m, s) => { if (e.free) return e.x; if (!e.path && s.auto && m && !A.inAir(m)) { const u = m.vx - s.scroll; return m.x + Math.sign(u) * A.closeD(Math.abs(u), A.paceB(m.P), A.paceTau); } const v = (m || e).vx / VPF, D = (m || e.car) && BR.foes[e.def]; return (m ? A.haltX(m) : e.car ? A.carHaltX(e) : e.x) + (e.path ? e.path.x - m.x : 0) - (D && D.acc ? Math.sign(v) * Math.min(Math.abs(v), (e.path && e.br.fast ? D.dash : D.walk)[0] / 256) ** 2 * 32768 / D.acc * PX : 0); };
  // reach：体の中心から、当たりの箱と胴の広い方に gap px を足した所まで。床では、その間に一歩で上がれない段や壁があれば、壁に当たったと見る（つながった坂は壁ではない。A.blockedAhead）
  // 宙で、向き d のすぐ横に壁があるか。足もと y（宙では、振れる足でなく、体から見た足もと e.y）から定義の背の高さまでを、reach の所で見る（宙では、壁に当たって少し跳ね返った間も壁の横にいる）
  const reach = (e, d) => { const m = e.w.m; return Math.max(BR.foes[e.def].box[0][1] / 2 * PX, Math.abs(d * m.facing > 0 ? m.P.box[2] : m.P.box[0])) + FOE.gap * PX; };
  const beside = (e, y, d) => { const D = BR.foes[e.def], x = e.x + Math.sign(d) * reach(e, d); for (let h = FOE.thin; h < D.tall; h += 8) if (A.solidAt(x, y + h * PX)) return true; return false; };
  // 跳ぶ高さ m（敵は、跳ぶ f に重さを引いてから動くので、自機の決まり ghRise より 1 f 分低い。測：面 8-3 のグラントは 99.1 px）と、宙で行きたい横の速さ（体が宙で出せる速さ dashJet との比）。世界の重力で、原作と同じ形の弧を描く（A.airK）。跳びかかる時（b.leap）は、その命令の速さで、踏みこむ間もその横の速さで進む
  const rise = (b, e) => { const v = (b.leap ? b.leap[1] : b.up || BR.foes[e.def].up) / 256; return (A.ghRise(v)[0] - v) * PX; }, arcV = v => Math.abs(v) / 256 * A.airK() * VPF, leapV = b => arcV(b.leap[0]), bound = b => (b.leap && b.hop) || b.dir, airGo = (b, e, m) => { const D = BR.foes[e.def]; const v = b.leap ? leapV(b) : arcV((b.fast ? D.dash : D.walk)[0]); return m.vx * bound(b) > v * 1.1 ? 0 : Math.min(1, v / m.P.dashJet); };   // 弧より速い間は、離して落とす（走った勢いや飛んだ勢いのままでは、宙にいる時間が長い分、遠くへ行きすぎる）
  const firing = q => !!q.wv && q.wv.ws.some(z => z.shot && z.cd > 0);   // 撃っている間
  // 行く手 RAMP.len px の地面が、段の無い坂か（step px ごとの上がりが rise まで。原作の一番急な坂は、横 1 に縦 2）。up：低い方の足から体の真下の地面まで、これより高ければ見ない
  const RAMP = { len: 32, step: 4, rise: 9, up: 32 };
  const ramp = (e, y, way) => { for (let d = RAMP.step, g = A.groundAt(e.x, y + RAMP.up * PX); d <= RAMP.len; d += RAMP.step) { const h = A.groundAt(e.x + way * d * PX, g + RAMP.up * PX); if (h - g > RAMP.rise * PX) return false; g = h; } return true; };
  // 撃つ命令は旗で、撃ってよい時まで残る（欄 $2E の 8000 主・4000 副）。どの砲も、物の位置が画面の左上から 256 px 四方の中にある間だけ撃つ（$16・$1A の上位が 0）。それに加えて、砲ごとの決まりがある（表の when。[主, 副]）〔読。C1:D670・D683・D719・D7AB〕
  //  x・y：砲の口から見た相手の位置（向いている側と上が ＋。px）、[a, b]：体の中心から見た砲の口
  const WHEN = { flat: (w, e, x, y) => Math.abs(y) < 24, front: (w, e, x) => x >= 0, above: (w, e, x, y) => x >= 0 && y > 0,
    line: (w, e, x, y, [a, b]) => { const f = e.face || -1, p = e.x + f * (a + 4) * PX, r = e.x + f * (a + 200) * PX, h = e.y + (e.cy || 0) + b * PX; return A.touchMe(w, [Math.min(p, r), h - 8 * PX, Math.max(p, r), h + 8 * PX]); },
    few: w => w.enemies.filter(q => q.type === 'ghurn').length < URN.few };   // few：グラントの筒（C1:E543）
  const port = (w, e, k) => k ? e.shoot && e.shoot.at || [0, (e.gun || GUN).at[1]] : bore(w, e, e.gun || GUN).at;
  const inShot = (s, e) => { const u = s.mx(e.x) - s.camL, v = s.my(e.y + (e.cy || 0)) - s.camT; return u >= 0 && u < 256 && v >= 0 && v < 256; };
  const mayFire = (w, e, q, k) => { if (!inShot(w.st, e)) return false; const rule = (BR.foes[e.def].when || [])[k]; if (!rule) return true; const at = port(w, e, k), f = e.face || -1; return WHEN[rule](w, e, (q.x - e.x) * f / PX - at[0], (q.y - e.y - (e.cy || 0)) / PX - at[1], at); };
  function think(w, s, e) { const m = e.w && e.w.m; if (e.w && !m || e.hard && !e.shut) return stand; if (e.jolt > 0) { e.fly = 0; e.path = null; return stand; } aimStep(w, e); if (m && alight(w, s, e, m)) return stand; const q = mark(w, e), h = hero(w, e), b = e.br, y = m ? A.footAt(m) : e.y - MAN.h * PX, way = b.go && !b.duck ? b.dir : 0, air = m ? A.inAir(m) : !e.hover && !!e.vy, low = air ? e.y : y, wall = way && (m ? !air && A.blockedAhead(m, e.x, bound(b), reach(e, bound(b)), y) : e.stuck);
    BR.think(b, { x: s.mx(here(e, m, s)) - s.camL, at: s.mx(e.x) - s.camL, y: s.my(y), wy: s.my(y), sy: s.my(y) - s.camT - e.cy / PX, cam: s.camL, nth: e.nth || 0, bump: m ? !!e.path && !!e.bump : !!e.stuck, hx: s.mx(h.x) - s.camL, hy: s.my(h.feet ? A.footAt(h) : h.y - MAN.h * PX), hmid: s.my(h.y) - s.camT, tx: s.mx(q.x) - s.camL, ty: s.my(q.feet ? A.footAt(q) : q.y - MAN.h * PX), tface: q.lf || q.face || 1, tman: !!q.crew, tguard: !!q.shield, tfire: firing(q), air, hover: !!e.hover, vy: m ? m.vy : e.vy, tvy: q.vy, graze: !!e.graze, roof: !!e.roof, wall, ramp: !!wall && ramp(e, y, way), thin: !air && A.thinAt(e.x, A.groundAt(e.x, y + FOE.thin * PX), 1),
      rank: e.rank || 0, low: e.spent ? 0 : e.hp / e.hp0, marks: s.marks ||= {}, self: e, midOf: q => s.my(q.y) - s.camT, hurt: e.hp < (e.was ?? e.hp), dial: v => { e.dial = v / 256; }, over: arms(w.m.wv) > (e.rank || 0), order: s.recall, sea: m && m.wet ? s.my(w.sea.y) - s.camT : null, phase: s.phase || 0, waits: n => s.phase < n, advance() { if (s.phase) s.phase++; if (e.passed) e.passed(); }, t: e.t, dice: n => A.dice(w, n), solid: (x, y) => A.solidAt(e.x + x * PX, e.y - y * PX), spot: (x, y) => touched(w, e, [x, 1, y, 1]), strike: (x, y) => rocket(w, s, e.x + x * PX, e.y - y * PX, NIGHT.call, e.rank), mid: s.my(e.y + (m ? e.cy : 0)) - s.camT, tmid: s.my(q.y) - s.camT, say: id => !!e.say && (e.say(id), true), shut: v => { e.shut = 1; e.hard = v; }, talking: () => !quiet(s), face: e.face, about() { e.spin = 1; }, die() { e.after = null; e.hp = 0; A.felled(w, e); }, task: (id, pic, f) => e.duty = move(w, s, e, m, MOVES[pic], f), crowd: () => w.enemies.filter(q => q.def && q.hp > 0).length,
      drop: (def, mind) => { const [x, y] = e.kin && e.kin.lay || [0, 0]; w.enemies.push(foeOf(s, def, mind, s.mx(e.x) - (e.face || -1) * x, 0, { y: e.y - y * PX, face: e.face })); }, sound: v => A.seOut(w.m, v), shoot: k => { e.ask |= 1 << k; } }); for (const k of [0, 1, 2]) if (e.ask >> k & 1 && mayFire(w, e, q, k)) { e.ask &= ~(1 << k); if (e.shoot) e.shoot(w, e, k); else fire(w, e); } e.was = e.hp;
    if (m) m.guardUp = b.duck; if (b.gone || !e.keep && !e.pod && strayed(s, s.mx(e.x) - s.camL, s.my(y) - s.camT - e.cy / PX)) leave(s, e, s.my(y) - (e.cy / PX || MAN.h), b.gone === 1);   // 戻す高さは体の中心（足もとだと、床にわずかに沈んだ時に、次に出る床が見つからない）
    e.fly = m && (b.burn > 1 || b.burn && (air || m.wet)) ? 1 : 0; if (e.fly) return hold(w, s, e, b, m); e.path = null; const lunge = m && !air && b.jump && b.leap, sheer = m && !air && b.jump && b.sheer, slip = m ? (sheer ? Math.abs(m.vx) : -m.vx * bound(b)) : 0, set = !m || m.jump || slip < FOE.set * m.P.vWalk, mx = b.go && !b.duck && !sheer ? (air ? (b.sheer || m && beside(e, low, bound(b)) ? 0 : bound(b)) : b.dir) * (lunge ? Math.min(1, leapV(b) / m.P.vWalk) : air && m && m.P.dashJet ? airGo(b, e, m) : 1) : 0, push = m && air && mx && m.vy <= 0 && !beside(e, low, mx) && m.vx * bound(b) < FOE.push * (m.P.dashJet ? Math.abs(mx) * m.P.dashJet : b.fast ? m.P.vDash : m.P.vWalk);   // 真上へ跳ぶ命令（b.sheer）は、決まった所から跳ぶ。溜める間は脚の力を抜いて止まれないので、先に止まってから（set）溜める。横へ跳ぶ時も、逆の側へ動いている間は、先に止まる。原作は跳ぶと横の速さがすぐ付く。ここでは、壁を越えた所で、噴射で横へ押す。すぐ横に壁がある間は押さない（押しつけたまま浮き続ける）。降りて、跳び直す
    if (m && !air) e.top = b.jump ? y + rise(b, e) : null; else if (m && m.vy <= 0) e.top = null;   // 跳び：脚だけで原作の高さ top に届かない時（壁に当たった直後など）は、足りない分を主噴射で昇る
    const lift = m && air && e.top != null && low + m.vy ** 2 / (2 * A.getG()) < e.top;
    if (e.act != null && !e.free) return { ...stand, ax: e.x + (e.face || -1) * VW * PX, ay: e.y };
    return { mx, dash: !!b.fast && !lunge, jump: !!(b.jump && set || b.down || b.sink || push || lift), ...((push || lift) && { throttle: 1 }), ...(b.jump && { rise: rise(b, e) }), crouch: b.down || b.sink || b.duck && !(m && m.P.guardDuck), ...(b.turn ? { ax: e.x + b.turn * VW * PX, ay: e.y } : b.look || !mx ? { ax: (b.look === 2 ? h : q).x, ay: e.y } : {}) }; }   // turn：脚本が決めた向き。歩く向きや相手の側と関わらず、その向きのまま動く
  // 着地：宙に FALL f より長くいた機体が床に着くと、姿の表の land の動き（MOVES）で沈む。その間、脚本は待ち、体は止まろうとする（測：面 3-7）
  const FALL = 10;
  function alight(w, s, e, m) { const V = MOVES[(stance(e) || {}).land]; if (!V) return false;
    if (!e.sag) { if (A.inAir(m)) e.aloft = (e.aloft || 0) + 1; else if (e.act == null) { if (e.aloft > FALL) e.sag = 1; e.aloft = 0; } } if (!e.sag) return false; e.sag = move(w, s, e, m, V, e.sag) ? e.sag + 1 : 0; return true; }
  // 脚本の外の動き（係を替える命令 task。原作の絵の番地ごと。測：romtools/scratch/verify/ghzern.py の後の一騎打ち）
  //  frames：[この f まで, 絵のコマ]。len：長さ f。hit：振りの並び。1 回の振りは［始めの f, 終わりの f, 箱（前へ, 幅, 上の端, 高さ。体の中心から px）］の並びで、当たるのは 1 度だけ。拳（fists）の箱は、どの機体も 8 × 8 px で、姿の絵にある拳の印と一緒に動く（読 $C1:DC21）、dmg 傷、cool：続けて当て直せるまでの f（無ければ 1 振りに 1 度）、punch：拳の速さ px／f（当たった相手は、この速さへ押される。重さの比で、打った側も押し返される）
  //  shot：銃を 1 発撃つ f。shots：［f, 前へ px, 上へ px, 角］の並びで、その所から銃の弾を放つ。spray：[始めの f, 終わりの f, 間 f, 角の散り（上下に、この角まで）] で撃ち続ける。wait：構える f、thrust：噴射で、体の速さを burn f の間に［前, 下］px／f へそろえる（それまでの速さは残らない。読 $C1:700B・7035）。体ごとぶつかって傷を与え（hit のある技は、武器の先だけが当たる）、床に着くか len で終わる
  const balls = size => (...L) => [L.map(([a, b, x, y]) => [a, b, x - size / 2, size, y - size / 2, size])], fists = balls(8), tips = balls(1);   // tips：槍の先の鎚は、まん中の 1 点で当たる（読 $C1:01E4）
  const MACE = { dmg: 46, punch: 5, cool: 32, clang: '27' }, ORBIT = [[18, 37], [0, 39], [-18, 37], [-36, 18], [-32, 0], [-36, -18], [-32, -32], [-18, -40], [36, -44], [0, -40], [19, -36], [31, -31], [37, -19], [38, 0], [37, 20], [33, 32]];
  const MOVES = {
    // 面 10-3 の近衛隊長の、先に鎚の付いた槍（MACE は共通の強さ）：しゃがんで突き出す・構えて駆けこむ・跳んで昇る・降りる・立って回す（1 周 32 f）。from：撃ち続ける間は、終わりからこの f へ戻る。
    //  鎚の所は、姿の絵にある印（gunhazard_arms.py の parts）と、回す時の 2 f ごとの表 $C2:CA14（まん中は [-4, -4]）。傷の元は 48 で、段によらない。当たると、次に当たるまで cool f（読 $C1:7E14）。絵と回る速さは測（romtools/scratch/verify/ghbridge.py）
    thrust: { ...MACE, len: 64, from: 5, hit: tips([1, 2, 54, 8], [3, 5, 55, 11], [6, 64, 56, 11]), frames: [[2, 13], [5, 14], [64, 15]] },
    charge: { ...MACE, len: 64, from: 9, hit: tips([1, 9, 60, 10], [10, 64, 53, 4]), frames: [[9, 32], [64, 33]] },
    rise: { ...MACE, len: 32, from: 0, hit: tips([1, 32, 26, -46]), frames: [[32, 9]] },
    fall: { ...MACE, len: 32, from: 0, hit: tips([1, 32, 44, -32]), frames: [[32, 10]] },
    spin: { ...MACE, len: 32, from: 0, hit: tips(...ORBIT.map(([x, y], i) => [2 * i + 1, 2 * i + 2, x - 4, y - 4])), frames: ORBIT.map((_, i) => [2 * i + 2, 16 + i]) },
    '9691': { ...MACE, len: 96, wait: 32, thrust: [0, 6], burn: 1, hit: tips([1, 4, 34, -55], [5, 8, 10, -66], [9, 12, 1, -69], [13, 15, -10, -70], [16, 18, -26, -69], [19, 21, -35, -58], [22, 24, -37, -38], [25, 26, -36, -20], [27, 28, -32, -10], [29, 30, -20, -8], [31, 96, 1, 8]), frames: [4, 8, 12, 15, 18, 21, 24, 26, 28, 30, 96].map((f, i) => [f, 34 + i]) },   // 跳んだ先で鎚を頭の上から後ろへ回し、真下へ向けて 6 px/f で落ちる（読 $C1:6FFE）
    '93EC': { len: 66, shots: [22, 33, 44].map(f => [f, 48, -12, 0]), frames: [[3, 0], [7, 13], [11, 14], [17, 15], [21, 16], [22, 17], [26, 18], [32, 16], [33, 17], [37, 18], [43, 16], [44, 17], [48, 18], [54, 16], [58, 15], [62, 14], [66, 13]] },   // 面 7-7 のブロンテス：上の拳の 3 突き。突くたびに、拳から機銃の弾を放つ（読 $C1:7916。以下 4 つの姿、測：romtools/scratch/verify/ghtunnel.py fight）
    '9421': { len: 49, shots: [13, 22, 31].map(f => [f, 40, -28, -14 / 128 * Math.PI]), frames: [[4, 19], [8, 20], [12, 21], [13, 22], [17, 23], [21, 21], [22, 22], [26, 23], [30, 21], [31, 22], [35, 23], [39, 21], [43, 20], [47, 19], [49, 0]] },   // 下の拳の 3 突き
    '9450': { len: 68, hit: fists([32, 34, 32, 4], [35, 37, 64, 4], [38, 40, 80, 4], [41, 44, 96, 4], [45, 48, 112, 4], [49, 55, 108, 4], [56, 57, 96, 4], [58, 59, 64, 4], [60, 61, 32, 4]), dmg: 158, punch: 5, frames: [[5, 28], [13, 29], [20, 30], [27, 31], [31, 32], [34, 33], [37, 34], [40, 35], [42, 36], [44, 37], [48, 38], [55, 39], [57, 36], [59, 34], [61, 33], [63, 32], [68, 31]] },   // 鎖でつながった腕を飛ばす
    '9485': { len: 120, spray: [15, 105, 3, Math.PI / 4], frames: [[8, 24], [15, 25], ...Array.from({ length: 13 }, (_, i) => [22 + 7 * i, 26 + i % 2]), [113, 25], [120, 24]] },   // 胸の機銃
    '9548': { len: 39, hit: fists([17, 17, 45, 3], [18, 20, 72, 3], [21, 30, 78, 1], [31, 33, 72, 3], [34, 35, 64, 3], [36, 37, 45, 3], [38, 39, 32, 11]), dmg: 62, punch: 5, frames: [[1, 30], [2, 31], [4, 8], [15, 9], [16, 10], [17, 32], [20, 11], [30, 12], [33, 11], [35, 33], [37, 32], [39, 34]] },   // 面 3-7 のツェルネンコ：遠い相手への突き
    '95BE': { len: 38, hit: fists([25, 25, 24, 11], [26, 26, 48, 11], [27, 27, 59, 16], [28, 32, 72, 19], [33, 33, 59, 16], [34, 35, 48, 11]), dmg: 62, punch: 5, frames: [[5, 35], [9, 13], [13, 36], [24, 14], [25, 15], [26, 37], [27, 16], [28, 38], [31, 17], [32, 38], [33, 16], [35, 37], [38, 35]] },   // 近い相手への突き
    '9623': { len: 53, hit: fists([26, 27, 45, 17], [28, 30, 72, 17], [31, 40, 78, 15], [41, 44, 72, 17], [45, 48, 64, 17], [49, 51, 45, 17], [52, 53, 32, 25]), dmg: 62, punch: 5, frames: [[3, 5], [7, 6], [12, 7], [23, 1], [25, 8], [27, 2], [30, 9], [40, 3], [44, 9], [48, 10], [51, 2], [53, 11]] },   // 飛ぶ上半身の突き
    'DDFA': { len: 60, wait: 0, thrust: [4, 4.4], burn: 4, dmg: 94, frames: [[60, 22]] },
    '9188': { hatch: 1 }, '9196': { hatch: 0 },   // ナイトゴーント：腕をどけて上の砲を撃つ・戻す（面 8-5）
    '94BA': { hatch: 1 }, '94D1': { hatch: 0 },   // 絵の列を替えるだけで、待たない（$C1:CE95）：砲艦の筒を開ける・閉める
    '956E': { len: 44, part: 1, frames: [[44, 18]] },   // しゃがんで、2 つに分かれる
    '8F2B': { len: 19, shot: 10, frames: [[2, 13], [3, 14], [4, 15], [6, 16], [9, 17], [10, 18], [13, 17], [15, 16], [16, 15], [17, 14], [19, 13]] },   // 面 6-7 の将軍：拳を突き出し、光る弾を放つ
    'ADE4': { len: 60, wait: 0, thrust: [4.5, 3.9], burn: 4, dmg: 126, frames: [[60, 11]] },   // 同じ機体の跳び蹴り（測：romtools/scratch/verify/ghpeace.py fight）
    'DE1D': { len: 16, frames: [[3, 24], [5, 25], [7, 26], [9, 27], [11, 26], [13, 25], [15, 28], [16, 29]] },   // ツェルネンコの着地：沈みながら腕を振り上げて戻す
    '890C': { len: 38, hit: fists([6, 8, 21, -2], [9, 11, 24, -7], [12, 20, 40, -7], [21, 26, 24, -7], [27, 31, 21, -2]), dmg: 30, punch: 5, frames: [[2, 0], [5, 10], [8, 11], [11, 12], [21, 13], [26, 12], [31, 11], [36, 10], [38, 0]] },   // 面 5-8 の機体（読・測：romtools/scratch/verify/ghcap_fist.py）
    '83D9': { len: 27, hit: fists([8, 8, 23, 2], [9, 11, 33, 1], [12, 15, 35, 2], [16, 18, 33, 1], [19, 20, 23, 2]), dmg: 30, punch: 5, frames: [[4, 0], [6, 17], [7, 12], [8, 13], [10, 14], [11, 15], [15, 16], [18, 14], [20, 13], [22, 12], [27, 17]] },   // 面 6-3 の機体（読・測：romtools/scratch/verify/ghden.py foe）
    'C514': { len: 60, wait: 0, thrust: [4, 4], burn: 4, dmg: 62, frames: [[60, 14]] },
    '95E7': { len: 40, wait: 16, thrust: [4.8, 5.8], burn: 6, hit: fists([14, 14, 30, 53], [15, 15, 45, 53], [16, 40, 49, 57]), dmg: 62, punch: 5, frames: [[5, 12], [9, 13], [13, 14], [14, 15], [15, 16], [40, 17]] } };
  function move(w, s, e, m, V, f) { if ('hatch' in V) { e.hatch = V.hatch; return false; } if (f > V.len) return end(e); /* 割りこみの脚本の間に、振り終わっていた */ const d = e.face || -1, low = m ? !A.inAir(m) : e.y - e.car.h * PX <= A.groundAt(e.x, e.y) + PX; if (f === 1) { e.struck = 0; if (!e.free) e.way = e.br.dir = d; } e.act = V.frames.find(q => f <= q[0])[1]; e.br.push = 0; if (f === V.shot) fire(w, e); for (const [t, x, y, a] of V.shots || []) if (f === t) fire(w, e, undefined, a, [x, y]); if (V.spray) { const [a, b, gap, wide] = V.spray; if (f >= a && f <= b && (f - a) % gap === 0) fire(w, e, undefined, wide * (A.dice(w, 256) / 128 - 1)); }
    if (V.thrust && f > V.wait) { const t = f - V.wait; if (t <= V.burn) { const q = m || e; A.hurl(e, ...V.thrust.map((v, i) => ((i ? -1 : d) * v * VPF - (i ? q.vy : q.vx)) / (V.burn - t + 1))); } if (t === 1) A.seOut(w.m, '67');
      if (!V.hit && !e.struck && (m ? A.meetMe(w, m) : touched(w, e, BODY))) { e.struck = 1; if (m) A.reboundMe(w, m); else blow(w, e, d, V.thrust[0], e.car.M); A.hurt(w, V.dmg); return end(e); } if (t > V.burn && low) return end(e); }
    const at = r => r.find(([a, b]) => f >= a && f <= b), n = V.hit ? V.hit.findIndex(at) + 1 : 0; if (e.cool > 0) e.cool--; if (n && (V.cool ? !e.cool : e.struck !== n)) { const [, , x, W, y, H] = at(V.hit[n - 1]), y0 = e.y + (m ? e.cy : 0), a = e.x + d * x * PX, b = a + d * W * PX;
      const box = [Math.min(a, b), y0 - (y + H) * PX, Math.max(a, b), y0 - y * PX], kept = A.shieldMeets(w, e.x, box);   // 構えた盾に触れた拳は、押すだけで傷にならない（$C1:DC46）
      if (kept || A.touchMe(w, box)) { e.struck = n; e.cool = V.cool || 0; blow(w, e, d, V.punch, m ? A.trunkM(m) : e.car.M); A.seOut(w.m, kept ? V.clang || '28' : '27'); if (!kept) A.hurt(w, V.dmg); } }
    if (V.part && f === V.len) e.parted = 1;
    return f < V.len || end(e); }
  // 近衛隊長の槍：脚本が「撃ち続ける」と命じている間、体の姿で決まる形で振る。振る間も、脚本どおりに動く（free）。1 発だけの命令は、槍を 1 度出す f だけ続く
  const LANCE = 8;
  function lance(w, e) { e.wield = LANCE; }
  function lanceStep(w, s, e) { e.duty = false; mindStep(w, s, e); if (e.duty) { e.swing = null; return; } const b = e.br, m = e.w && e.w.m, on = m && (b.auto[0] || e.wield-- > 0), kind = b.duck ? 'thrust' : on && A.inAir(m) ? m.vy > 0 ? 'rise' : 'fall' : b.fast && b.go ? 'charge' : 'spin';
    if (!on) { if (e.swing) { e.swing = null; end(e); } return; } if (!e.swing || e.swing.move !== kind) e.swing = { move: kind, f: 0 };
    const q = e.swing, V = MOVES[kind]; if (q.f >= V.len - 1) { q.f = V.from; e.struck = 0; } move(w, s, e, m, V, ++q.f); }
  const BODY = [-24, 48, -28, 56];   // 飛ぶ上半身の、体当たりの箱
  const end = e => { e.act = null; e.way = 0; return false; };
  function blow(w, e, d, v, M) { const m = w.m, k = A.trunkM(m), j = d * Math.max(0, v * VPF - d * m.vx) * M * k / (M + k); A.shove({ w }, m.x, m.y, j, 0); A.shove(e, e.x, e.w && e.w.m ? e.w.m.y : e.y, -j, 0); }   // 打った勢い：押した分だけ、打った側も押し返される
  // 脚本の操作を体に渡す。勝手に進む画面の床では、横の操作は画面に対する速さ（自機の keepUp と同じ決まり。src/cam.js）
  const mindPilot = (w, e) => { const p = e.pad || stand, s = w.st, m = e.w.m; return s.auto && !A.inAir(m) ? { ...p, ...A.pacePad(m, s.scroll + p.mx * BR.foes[e.def].walk[0] / 256 * VPF) } : p; }, mindStep = (w, s, e) => { e.pad = think(w, s, e); };
  // 目標の行く先（下の aim）になる物：アーク、いちばん近い敵
  const arcAt = (w, s) => s.arc, nearest = w => w.enemies.filter(e => !e.ally && !e.hard && !A.isThru(e) && e.hp > 0).sort((p, q) => Math.abs(p.x - w.m.x) - Math.abs(q.x - w.m.x))[0];
  // 噴射で高さを保って飛ぶ：行く向きへ、原作の宙の加速と速さの限り（BR.foes の acc・walk・dash の 0 番）で動く点を追う（点の速さは画面に対して。画面が送られれば一緒に動く）。体が離されたら、点を体の近くへ置き直す（sim.js の pullPlan）。縦は、体の中心を、画面の上から level px の高さへ、差の 1/LIFT.ease の速さで寄せる（読 $C1:EC61・E8C0。原作は、浮く間は重さで下がらない）
  const HOLD = { clear: 16 };   // clear：飛ぶ体の足もとを、行く先の床から離しておく px【案】。原作の体は幅の無い縦の線で地形に当たり、坂に押し上げられて滑るが、ここでは幅のある体が坂に着くと止まってしまう
  // 飛ぶ体の下から、行く先（計画の点、止まる所、体の幅の分）までの床を坂に沿ってたどり、いちばん高い所。急に高くなる壁は数えない（壁には当たる）
  const ridge = (m, x) => { const d = Math.sign(x - m.x) || 1, h = Math.abs(A.haltX(m) - m.x), end = Math.max(Math.abs(x - m.x), h) + m.P.box[2]; let g = A.groundAt(m.x, A.footAt(m)), top = g; for (let l = 0; l <= end; l += RAMP.step * PX) { g = A.groundAt(m.x + d * l, g + RAMP.up * PX); top = Math.max(top, g); } return top; };
  function hold(w, s, e, b, m) { const V = BR.foes[e.def], top = (b.fast ? V.dash : V.walk)[0] / 256, dir = b.go ? b.dir : 0, q = e.path || (e.path = { x: e.x, y: A.footAt(m), vx: m.vx / VPF, cam: s.camL }), pan = s.camL - q.cam, hip = m.P.hStand - m.P.hip[1];
    q.vx = dir ? A.clamp(q.vx + dir * V.acc / 65536, -top, top) : 0; q.vy = (s.my(q.y) - e.cy / PX - s.camT - b.level) / LIFT.ease; q.cam = s.camL; q.x += (q.vx + pan) * PX; q.y += q.vy * PX; q.y = Math.max(q.y, ridge(m, q.x) + HOLD.clear * PX); e.bump = A.pullPlan(q, e, m, VPF, 1, false) && beside(e, A.footAt(m), dir);   // bump：行く向きの壁に阻まれて、体が計画に付いて行けなかった（切り返しで遅れただけの時は数えない）
   
    return { ...A.chaseWay(m, [(q.vx + pan) * VPF, q.vy * VPF], [q.x, q.y + hip], A.fieldY(s)), ax: b.look ? mark(w, e).x : e.x + (dir || 1) }; }
  // 姿の表：絵の表のコマ。始めの方は romtools/gunhazard_stage.py の PICK の並び、後ろの歩きの輪は romtools/gunhazard_arms.py の GAIT
  const gait = (a, n = 8) => Array.from({ length: n }, (_, i) => a + i);   // 歩きの輪：絵の表の a コマめから n 枚。前へ歩くと昇順、後ろへは降順
  const POSE = { ghkage: { walk: [0, 1, 2, 1], stride: 6, load: 3, rise: 4, air: 5 }, ghant: { walk: [0], air: 0 }, ghrvn: { walk: gait(0), stride: 4, load: 8, air: 9 }, ghaxm: { walk: gait(1, 7), stride: 4, load: 8, rise: 9, air: 10 }, ghaeg: { walk: gait(1, 6), stride: 6, air: 0 }, ghkel: { walk: gait(0), stride: 4, air: 2 }, ghcsr: { walk: gait(0), stride: 6, load: 8, air: 2 }, ghgrt: { walk: gait(0, 16), stride: 3, air: 4 }, ghbro: { walk: gait(0), stride: 10, load: 9, rise: 12, air: 3 }, ghsprt: { walk: gait(0), stride: 4, load: 8, rise: 9, air: 9 }, ghsch: { walk: gait(0), stride: 7, load: 8, rise: 9, air: 10 }, ghroy: { walk: gait(0), stride: 6, load: 8, rise: 9, air: 9, guard: 10 }, ghtug: { walk: gait(0), stride: 6, air: 0 }, ghuni: { walk: gait(0), stride: 7, load: 8, rise: 9, air: 10 }, ghspd: { walk: gait(0), stride: 8, load: 8, rise: 9, air: 10 }, ghedl: { walk: gait(0), stride: 8, load: 8, rise: 10, air: 10 }, ghdiv: { walk: gait(0), stride: 5, air: 9 }, ghmar: { walk: gait(0), stride: 5, load: 8, rise: 9, air: 10 }, ghbal: { walk: gait(0), stride: 5, load: 8, rise: 9, air: 10, guard: 12 }, ghbis: { walk: gait(0), stride: 4, load: 10, rise: 8, air: 9, guard: 11 }, ghrok: { walk: gait(0), stride: 3, load: 10, rise: 8, air: 9, guard: 11 }, ghbom: { walk: gait(0), stride: 3, load: 8, rise: 11, air: 12, brace: [8, 9, 8, 10] }, ghjun: { walk: gait(0), stride: 5, load: 8, rise: 9, air: 10 }, ghchf: { walk: gait(0), stride: 8 }, ghsak: { walk: gait(1), air: 9, load: 10 }, ghhow: { walk: gait(0), stride: 6 }, ghvlt: { walk: gait(0), stride: 7, load: 8, rise: 10, air: 13, fly: [22, 22], turn: 22, hub: [38, 40, 41, 40, 38, 40, 41, 40, 34, 32, 38, 40, 42, 41, 39, 38, 36, 29, 23, 17, 13, 6, 0] /* 回転翼の軸の上の端が、コマごとに体の中心より何 px 上か */ }, ghfoe: { walk: gait(6), stride: 3.9, dash: 4, air: 5 }, ghgrd: { walk: gait(0), stride: 6, dash: 8, air: 1 }, ghbru: { walk: gait(0), stride: 3, rise: 8, air: 9 }, ghluk: { walk: gait(0), stride: 6, load: 8, rise: 9, air: 9, dash: 10 }, ghshd: { walk: gait(7), stride: 3.7, guard: 6, dash: 4, air: 5 }, gharc: { walk: gait(9), stride: 3.3, dash: 4, air: 5, fly: [6, 7], turn: 8 }, ghlav: { walk: gait(9), stride: 3.3, dash: 4, air: 5, fly: [6, 7], turn: 8 }, ghhop: { walk: gait(6), dash: 2, rise: 4, air: 5 }, ghlow: { walk: gait(6), air: 5 }, ghgen: { walk: gait(10), dash: 6, rise: 7, air: 9 }, ghbrd: { walk: gait(1), stride: 6, air: 9 }, ghtub: { walk: gait(1), stride: 6, air: 9 }, ghspr: { walk: gait(7), load: 6, rise: 4, air: 5 }, ghzer: { walk: gait(0), stride: 6.5, load: 19, rise: 20, air: 21, land: 'DE1D' }, ghmend: { walk: gait(1), fix: 9, air: 10 }, ghraid: { walk: gait(7), stride: 3.5, guard: 6, air: 1 }, ghldr: { walk: gait(7), stride: 3.5, guard: 6, air: 1 }, ghpor: { walk: gait(5, 16), stride: 2, air: 4 }, ghcan2: { walk: gait(4), air: 1 }, ghcan3: { walk: gait(4), air: 1 }, ghbig: { walk: gait(2), air: 0 }, ghgru: { walk: gait(7), stride: 3, air: 6 }, ghgru2: { walk: gait(7), stride: 3, air: 6 } };   // stride：歩きの 1 コマで進む px（無ければ 4）。並びは、向いた方へ進む時の順。load：踏みこむ。guard：盾を構える
  function bombStep(w, s, e) { mindStep(w, s, e); const P = stance(e).brace; if (e.br.brace) e.act = P[Math.floor(e.t / 3) % P.length]; }   // 自爆する機体：座りこむと、爆発するまで 3 f ごとに震える（測：面 6-2）
  const stance = e => POSE[e.pic] || POSE[e.type];   // 別の名前の種類（隊長機など）は、絵の名前で引く
  const lap = (i, n) => (i % n + n) % n;
  function pose(s, e) { const P = stance(e), m = e.w && e.w.m; if (!P || !m) return; const v = Math.abs(m.vx) / VPF;
    e.fr = e.act != null ? e.act : e.fix > 0 ? P.fix : m.guardUp && P.guard ? P.guard : P.fly && e.fly ? (v < 0.6 ? P.turn : P.fly[s.f >> 3 & 1]) : P.load && e.pad && e.pad.jump && !A.inAir(m) ? P.load : A.inAir(m) ? (P.rise && m.vy > 0 ? P.rise : P.air || 0) : P.dash && v > 1.5 ? P.dash : v > 0.2 ? P.walk[lap(Math.floor(s.mx(e.x) * (e.face || -1) / ((BR.foes[e.def] || {}).tread || P.stride || 4)), P.walk.length)] : 0; }

  // ── トレーラー：荷台は下から抜けられる床で、走ると上の機体も運ぶ ──
  //  bed：荷台の前と後ろの端（物の位置から後ろへ px）、top・thick：荷台の上の面が物の位置から何 px 上かと、厚さ。欄 way(w, s) が、進む向き（1 右・−1 左・0 止まる）を返す
  const VAN = { bed: [-9, 38], top: 2, thick: 4 };
  function van(w, s, x, face, pace) { const C = { ...A.VCAR.ghvan, walk: [pace] }, e = { type: 'ghvan', pic: 'ghvan', ly: 1, ext: true, ally: 1, thru: 1, car: C, x: s.X(x), y: ground(s, x) + C.h * PX, vx: 0, vy: 0, face, fr: 0, hb: A.pxBoxes([-C.half, 2 * C.half, -C.h, 2 * C.h], PX), ...A.hpOf('g', 16) }; bed(s, e); w.enemies.push(e); return e; }
  function bed(s, e) { const [a, b] = VAN.bed.map(q => e.x - e.face * q * PX).sort((p, q) => p - q), y = e.y + VAN.top * PX; board(s, e, [a, b, y, y - VAN.thick * PX], e.vx); }
  // 物 e に付いて動く床（下から抜けられる）：箱［左, 右, 上, 下］と横の速さ v m/s。物理は同じ箱がどれだけ動いたかで機体を運ぶので、箱は始めの 1 つを動かし続ける
  function board(s, e, box, v, up = 0) { const r = [...box, 1, undefined, undefined, [v, up]]; if (e.bed) Object.assign(e.bed, r); else s.put(e.bed = r); }
  function drive(w, s, v) { const go = v.way ? v.way(w, s) : 0; if (!go && Math.abs(v.vx) < 0.05) { v.vx = 0; return; } A.carStep(v, go, 1 / FPS); bed(s, v); }
  const still = v => !v.vx;
  // 壊せる箱：壊れるまで壁。半分の幅と、物の位置から上の端・下の端まで（px）、耐久。open：壊れた時に、中の物を出す
  const CRATE = { ghbox: [16, 23, 9, 32], ghcrate: [14, 23, 9, 32], ghcase1: [8, 7, 9, 32], ghcan: [5, 7, 9, 32], ghcase2: [8, 7, 9, 1] };
  function crate(w, s, pic, x, y, open) { const [r, up, low, hp] = CRATE[pic], wall = [s.X(x - r), s.X(x + r), s.Y(y - up), s.Y(y + low)]; s.put(wall);
    w.enemies.push({ type: pic, pic, ly: 1, ext: true, fr: 0, x: s.X(x), y: s.Y(y), vx: 0, vy: 0, hb: A.pxBoxes([-r - 1, 2 * r + 2, -up - 2, up + low + 3], PX), onFell: () => { s.drop(wall); if (open) open(); }, ...A.hpOf('g', hp) }); }

  // ── 出来事 ── 面の表 STAGE の steps が、段 s.ph の順。原作は会話の間止まるが、試作は止めない（会話の係 talk.js の決まり）ので、会話の終わりを待つ段だけが先へ進まない
  const quiet = s => !T.talking(s), run = d => ({ mx: d, dash: true, jump: false });
  // アークを横 x に出す。hard の間は傷つかない。向かう先は、係が欄 pad に入れる
  function arcIn(w, s, x, y) { s.arc = unit(s, 'arc', x, { pilot: (w2, e) => e.pad || stand, face: -1, hard: 1, y: ground(s, x, y) }); w.enemies.push(s.arc); }
  // アークの頭を起こす：原作の行動の脚本 id で動き出す。飛ぶ段は 812E（面の段取りの段 s.phase が 15 になると降りて、81AE へ移る）、地上の一騎打ちは 81AE
  const rouse = (s, e, id) => Object.assign(wakes(s, Object.assign(e, { mind: id }), 0), { hard: 0, step: e.drive || mindStep }), arcWake = (s, id) => rouse(s, s.arc, id);
  // 一騎打ち：原作の耐久 hp（装甲の分は ARMOR）。尽きると、倒れずに then へ進む
  const bout = (e, hp, then) => Object.assign(e, { duel: 1, after: { quiet: 1, go: (w, q) => { Object.assign(q, { hard: 1, fly: 0, step: null, pad: stand }); then(w, q); } }, ...A.hpOf('g', hp) });
  // 耐久が尽きた後も、脚本が最期（会話・退却）を動かす。脚本は、耐久が尽きた時の行き先へ自分で移る。bout の then に渡す
  const outlive = (w, e) => Object.assign(e, { spent: 1, shut: 1, step: e.drive || mindStep, pad: null });
  function arcDuel(s, hp, then) { bout(s.arc, hp * ARMOR, then); s.ph = 'duel'; }
  const duel = () => {};
  // 湧く敵：画面の左上がある範囲の表（BR.wave）から、画面の左 64・右 64 px 外の、自機の 32 px 上から見下ろした最初の床へ 1 体ずつ。
  // 面ごとに倒す点の合計 quota があり、倒すたびに worth が引かれる。0 になると、もう湧かない（読 $C1:26C0・$C3:5CB4）。奇襲も同じ決まり
  const SPAWN = { x: [-64, 320], up: 32, low: 224 }, waving = w => w.enemies.filter(e => e.wave && e.hp > 0).length, worth = e => BR.foes[e.def].xp * 4 ** (e.rank || 0);
  // 湧く所（読 $C1:2DFD・$C3:26C4）：横 x の高さ y の升から、1 升 ROW ずつ rows 升下へ見て、体の背丈 tall より広い空きの下にある、最初の床。最後の升まで空きが続いたら、その升の下の端（宙に出て、落ちて着く）。地面の中では空きを数え直す。無ければ null
  const ROW = 16;
  function perch(s, x, y, rows, tall) { const need = (tall >> 4) + 1, X = s.X(x); let n = 0;
    for (y = Math.floor(y / ROW) * ROW; rows-- > 0; y += ROW) { const mid = s.Y(y + ROW / 2); if (A.solidAt(X, mid)) { n = 0; continue; } const at = s.my(A.groundAt(X, mid)); if (++n >= need && at < y + 1.5 * ROW) return at; }
    return n > need ? y : null; }
  // 自機の物の位置の SPAWN.up px 上から画面の下 SPAWN.low まで、無ければ画面の上の端から自機の高さの半分ほど（升の数 y/32 ＋ 1）まで探す
  const landing = (w, s, def, x) => { const y = s.my(w.m.y) - s.camT, tall = BR.foes[def].tall, top = y - SPAWN.up; return perch(s, x, top + s.camT, ((SPAWN.low - top) >> 4) + 1, tall) ?? perch(s, x, s.camT, (y >> 5) + 1, tall); };
  function waves(w, s) { s.quota ??= BR.quota(s.name); s.band = (s.band || []).filter(e => { if (e.hp > 0) return true; if (!e.fled) s.quota = Math.max(0, s.quota - worth(e)); return false; }); if (!s.quota) return;
    const q = BR.wave(s.wv || (s.wv = {}), s.name, [s.camL + (s.d.org || 0), s.camT], waving(w), s.f, n => A.dice(w, n)); if (!q) return; const [def, side, mind, rank] = q, x = s.camL + SPAWN.x[side], at = x < 32 || x > s.W - 32 ? null : landing(w, s, def, x); if (at === null) { s.wv.n = 0; return; }   // 出られる床が無ければ、次の拍にくじを引き直す
    const e = foeOf(s, def, mind, x, at - 1, { wave: 1, rank, face: x < s.mx(w.m.x) ? 1 : -1 }); s.band.push(e); w.enemies.push(e); }
  const raided = (w, s) => { waves(w, s); return !s.quota && !waving(w); };   // 奇襲を退けたか：点の合計を倒し終え、残りもいない
  // 原作の定義の番地から、その敵を出す。KIND：定義ごとの種類（UNIT か MEN の名前）
  const KIND = { DF7A: 'foe', B056: 'jun', AF46: 'shd', AF8A: 'raid', B0D0: 'gru', B230: 'big', B1F6: 'can', B012: 'hop', C34E: 'por', DF36: 'grd', B4CE: 'bru', B482: 'hov', B10A: 'low', AFCE: 'brd', B1B8: 'tub', B506: 'spr', B17E: 'how', BB7F: 'bmr', B144: 'quad', BBBD: 'bom', AECA: 'man', AE92: 'cre', C386: 'gua', D4C2: 'wrk', AF08: 'gue', B7D0: 'bike', B81C: 'bug', BA7D: 'mine', BB33: 'lavv', B090: 'rok', B39C: 'kel', B26A: 'tug', B40E: 'csr', BA9B: 'div', BAE7: 'mar', B6D8: 'jet', B74A: 'schv', C498: 'roy', C454: 'uni', BFD0: 'orb', D402: 'stuck', B2E8: 'aeg' };
  const foeOf = (s, def, mind, x, y, o) => { const k = KIND[def]; return k === 'stuck' ? stuck(s, x, o) : k === 'mine' ? mine(s, x, y, { def, ...o, y: (o.y ?? ground(s, x, y)) + MINE.up * PX }) : MEN[k] ? man(s, x, y, k, { mind, ...o }) : k === 'bmr' ? bomber(s, x, mind, o) : k === 'orb' ? orb(s, ORB, x, y, { mind, ...o }) : k === 'bug' ? bug(s, x, y, { mind, ...o }) : k === 'bike' ? bike(s, x, y, { mind, ...o }) : k === 'jet' ? jet(s, x, { mind, ...o }) : k === 'quad' ? quad(s, x, y, { mind, ...o, y: (o.y ?? ground(s, x, y)) + A.VCAR.ghquad.h * PX }) : unit(s, k, x, { mind, y: ground(s, x, y), ...o }); };

  // 面 1-1（港）
  const AT = { talk: 980, quay: 2496, hold: 2398, leros: 2583, limo: 2484, men: [2504, 2496], pres: 2524, spawn: 2640, boxes: [1340, 1500, 1676, 1900], van: 892, near: 48, stop: 45, hall: 300, guard: 2556 };   // guard：会話の場面で自機が立つ所。大統領とアークの間【案】
  // 襲撃（実。romtools/scratch/verify/ghquay.py。f は 1 発目が画面の右の端に出てから、横は画面の左端から、縦は地図の px）：巡航ミサイルが 1 発目は車の上で破裂し、光の球が広がって画面が白くなり、赤い空に戻る間に 4 発が艦へ飛ぶ
  //  cru：[出る f, 飛ぶ高さ, 降り始める横]。hit：1 発目が破裂する横。pace：速さ px／f、dive：降りる加速 px／f²。boom：破裂の [f, 横, 縦]。limo・leros：車とレロスの機体が壊れる f。dome：光の球の [f, 横, 縦]、red：画面が白くなりきって赤い空に替わる f、ark：アークが来る f
  const RAID = { cru: [[0, 107, 204], [130, 39, 176], [174, 39, 184], [208, 48, 168], [240, 57, 216]], hit: 128, pace: 4, dive: 1 / 16, boom: [[36, 120, 104], [40, 130, 116], [44, 136, 100], [52, 76, 158], [58, 124, 92]], limo: 52, leros: 78, dome: [76, 128, 136], red: 181, fade: 3, ark: 394 };
  function cruise(w, s, e) { const x = s.mx(e.x) - s.camL, one = !e.no; if (x < RAID.cru[e.no][2]) e.vy -= RAID.dive * VPF; e.vx = -RAID.pace * VPF; e.x += e.vx / FPS; e.y += e.vy / FPS; e.fr = (e.vy ? 2 : 0) + (e.t++ >> 2 & 1);
    if (one ? x < RAID.hit : A.solidAt(e.x, e.y) || x < -32) { e.hp = 0; if (!one) A.blastAdd(w, 'ghend', e.x, e.y); } }
  function raid(w, s) { const t = s.raid++, R = RAID, at = (x, y) => [s.X(s.camL + x), s.Y(y)], drop = e => { e.hp = 0; };
    for (const [no, [f, y]] of R.cru.entries()) if (t === f) w.enemies.push(stroll(s, 'ghcru', s.camL + VW + 24, y, { step: cruise, no, tail: 'ghpod' }));
    for (const [f, ...p] of R.boom) if (t === f) A.blastAdd(w, 'ghburst', ...at(...p));
    if (t === R.limo) { A.blastAdd(w, 'ghend', s.limo.x, s.limo.y); drop(s.limo); for (const e of s.men) { drop(e); manSlain(w, e); } }
    if (t === R.leros) { s.leros.hp = 0; A.felled(w, s.leros); A.seOut(w.m, '8d'); }
    if (t === R.dome[0]) s.dome = { at: s.f, x: s.camL + R.dome[1], y: s.camT + R.dome[2], full: R.red - R.dome[0], fade: R.fade };
    if (t === R.red) { s.skin = 'ghred'; s.rain = { pic: 'ghember', step: [3, 8], pace: [1, 1] }; s.song = { no: '26' }; } }
  // 大統領：自機の進む先を、前へ lead px あけて走り、トレーラーまで導く（実：画面の送りと同じ速さで、箱は跳び越える。原作の間は 95〜130 px）
  const PRES = { lead: 110, slack: 10 };
  const guide = to => (w, s, e) => { const gap = s.mx(w.m.x) - s.mx(e.x), left = s.mx(e.x) > to; return { mx: left && gap < PRES.lead + (e.go ? PRES.slack : -PRES.slack) ? (e.go = 1, -1) : (e.go = 0), jump: e.stuck }; };
  const guard = s => T.act(s, { to: s.X(AT.guard), look: s.arc });   // 会話の場面：大統領をかばって立ち、アークを見る
  const PORT = { ph: 'walk', van: [AT.van, -1, 0.7],
    first(w, s) { s.leros = unit(s, 'leros', AT.leros, { pilot: () => stand, face: -1, thru: 1 }); w.enemies.push(s.leros, s.limo = stroll(s, 'ghlimo', AT.limo, s.d.floor - 16, { face: -1 }), s.pres = man(s, AT.pres, s.d.floor - 20, 'man', { type: 'ghpres', pic: 'ghpres', ally: 1, thru: 1, hb: [], guide: () => stand, rest: 'idle', face: 1 }), ...(s.men = AT.men.map((x, i) => stroll(s, 'ghsuit', x, s.d.floor - MAN.h, { still: 10 * i }))));
      for (const x of AT.boxes) crate(w, s, 'ghbox', x, 167);
      say(s, 'radio', '（通信）クーデターだ。港の先へ急いで、大統領を守れ', 6); },
    goal: { walk: ['港の先へ進む', AT.quay], quay: '艦の前で待つ', raid: '艦の前で待つ', meet: '艦の前で待つ', back: ['左のトレーラーまで戻る', AT.van], drive: ['トレーラーを格納庫まで守る', AT.hall], land: ['アークを退ける', arcAt], duel: ['アークを退ける', arcAt] },
    steps: {
      walk(w, s) { if (!s.told && s.camL >= AT.talk) { s.told = 1; say(s, 'walk', '（通信）管制施設は、ほどなくやつらの手に落ちる'); } if (s.mx(w.m.x) < AT.quay) return; s.lim[0] = AT.hold; s.bound = [AT.hold, s.W, 0, s.H]; say(s, 'quay', '（通信）大統領が艦に乗る。出航まで守ってくれ'); s.ph = 'quay'; },
      quay(w, s) { if (!quiet(s)) return; s.raid = 0; s.ph = 'raid'; },
      raid(w, s) { raid(w, s); if (s.raid <= RAID.ark) return;
        say(s, ['hit', 'ark'], '（通信）アークの待ち伏せだ。大統領を艦尾のトレーラーへ', 6); arcIn(w, s, AT.spawn - 30); s.ph = 'meet'; guard(s); },
      meet(w, s) { if (!quiet(s)) return; arcWake(s, '812E').after = { quiet: 1 }; s.lim[0] = 0; s.bound = null; s.pres.guide = guide(AT.van); say(s, 'back', '（通信）トレーラーまで戻って、大統領を守れ'); s.ph = 'back'; guard(s); },   // after：耐久が尽きても戻る（原作は 0 のまま飛び続ける）
      back(w, s) { waves(w, s); if (Math.abs(s.mx(w.m.x) - AT.van) > AT.near) return; s.pres.hp = 0; say(s, 'van', '（通信）トレーラーが動いた。一緒に格納庫へ'); s.van.way = () => (s.mx(s.van.x) > AT.stop ? -1 : 0); s.ph = 'drive'; },
      drive(w, s) { waves(w, s); if (s.van.way() || !still(s.van) || s.mx(w.m.x) > AT.hall) return; s.phase = 15; s.lim[1] = Math.max(VW, s.camL + VW); s.ph = 'land'; },
      land(w, s) { if (s.arc.br.id === '81AE') arcDuel(s, 16, () => { say(s, 'end', '（通信）アークが退いた。大統領は無事だ'); s.ph = 'end'; }); },   // アークが床へ降りきってから
      duel,
      end(w, s) { const e = s.arc; e.pad = quiet(s) ? run(1) : stand; if (A.awayGone(w, e)) s.clear = true; } } };   // 会話のあと、アークは右へ去る

  // 面 1-2（街）：後ろを付いてくるトレーラーを守って右へ進む。右の端でアークと戦い、最後は大統領がトレーラーで体当たりする
  const CAR = { red: 0, blue: 1, yellow: 2, gate: 3 };   // 絵 ghcar のコマ。街の車と柵は、撃てば壊れるが、体は通り抜ける（触れる箱 tb が空）
  const ST = { cars: [[232, 'red'], [360, 'blue'], [632, 'gate'], [664, 'gate'], [824, 'gate'], [856, 'gate'], [1160, 'yellow'], [1304, 'blue'], [1432, 'gate'], [1608, 'red'], [1736, 'blue'], [1896, 'blue'], [2120, 'blue'], [2408, 'yellow']],
    van: 72, go: 56, halt: 32, mid: 1280, end: 3837, spawn: 4125, arc: 4002, rush: 2.5, hit: 12, back: 10, runup: 64 };   // mid：画面の左端がここへ来ると、途中の会話。go・halt：自機がこれだけ前へ離れると走り出し、これだけまで寄ると止まる px。end：画面の左端が止まる所。rush：体当たりの速さ px／f。hit：アークの体の半分の幅 px【案】。runup：体当たりの前に空ける助走 px【案】。近すぎれば、下がってから突っこむ
  const tail = (w, s) => (s.mx(w.m.x) - s.mx(s.van.x) > (still(s.van) ? ST.go : ST.halt) ? 1 : 0);
  const shy = (w, s) => (s.mx(A.carHaltX(s.van)) > ST.end + ST.back ? -1 : 0);   // 戦いの間は、画面の左の端へ下がる
  // 体当たり：くっついて同じ速さになるまでの運動量を、車の高さで受け渡す
  function ram(v, e) { const m = e.w.m, M = v.car.M, k = A.trunkM(m), j = (v.vx - m.vx) * M * k / (M + k); A.shove(e, m.x - ST.hit * PX, v.y, j, 0); A.shove(v, v.x, v.y, -j, 0); }
  // 太陽の光（$C1:4C9B・4CDD）：光の輪のまん中は、送り at が 0 の時に画面の (72, 72)。そこに手前の地図の絵が無い間だけ照る。sky：奥の建物にも隠れる面の、空の色
  const sunAt = (at, sky) => ({ pic: 'ghsun', at: [at, at], lit: [72 - at, 72 - at], sky });
  const STREET = { ph: 'street', van: [ST.van, 1, 1.58],
    first(w, s) { for (const [x, k] of ST.cars) w.enemies.push({ type: 'ghcar', pic: 'ghcar', ly: 1, ext: true, tb: [], fr: CAR[k], x: s.X(x), y: s.Y(s.d.floor - 9), vx: 0, vy: 0, hb: A.pxBoxes(k === 'gate' ? [-8, 16, -9, 16] : [-16, 32, -9, 14], PX), ...A.hpOf('g', 32) });
      s.lim[1] = s.bound[1] = ST.end + VW; s.van.way = tail; s.rain = sunAt(16); say(s, 'start', '（通信）ここからは敵が多い。大統領のトレーラーの前を進め', 6); },
    goal: { street: ['トレーラーを守って街を抜ける', ST.arc], duel: ['アークを退ける', arcAt] },
    steps: {
      street(w, s) { if (s.camL < ST.end - 1 || s.mx(s.van.x) < ST.end) {   // トレーラーも画面に入ってから、アークが来る
          waves(w, s); if (!s.told && s.camL >= ST.mid) { s.told = 1; say(s, 'mid', '（通信）包囲が厚くなってきた。もう少しで抜けられる'); } return; }
        s.lim[0] = s.bound[0] = ST.end; s.van.way = shy; s.ph = 'last'; },
      last(w, s) { if (waving(w)) return; s.song = { no: '14' }; arcIn(w, s, ST.spawn); s.ph = 'come'; },   // 湧いた敵を全部倒すと、アークが来る（読 $C4:6A72）
      come(w, s) { const e = s.arc; e.pad = run(-1); if (s.mx(A.haltX(e.w.m)) > ST.arc) return; e.pad = stand; say(s, 'ark', '（通信）アークだ。大統領を渡すな'); s.ph = 'meet'; },
      meet(w, s) { if (!quiet(s)) return; arcWake(s, '81AE'); arcDuel(s, 40, () => { say(s, 'ram', '（通信）大統領のトレーラーが突っこむ'); s.ph = 'ram'; }); },
      duel,
      ram(w, s) { const v = s.van, e = s.arc; if (!quiet(s)) return; const gap = (e.w.m.x - v.x) / PX - v.car.half - ST.hit; v.go ||= gap >= ST.runup; v.car.walk = [v.go ? ST.rush : 1]; v.way = () => (v.go ? 1 : -1); if (!v.go || gap > 0) return;
        ram(v, e); A.seOut(w.m, '67'); say(s, 'hit', '（通信）アークの機体が傷ついた', 2); v.way = shy; s.ph = 'thrown'; },
      thrown(w, s) { const m = s.arc.w.m; if (!quiet(s) || A.inAir(m) || Math.cos(m.th) < 0.95 || !still(s.van)) return; say(s, 'yield', '（通信）アークが退いていく'); s.ph = 'yield'; },   // 起き上がるのを待つ（転がって 1 回りしていてもよい）
      yield(w, s) { const e = s.arc; if (!quiet(s)) return; e.pad = run(1); if (!A.awayGone(w, e)) return; e.hp = 0; say(s, 'end', '（通信）大統領は無事だ。追っ手が来る前に先へ進む'); s.ph = 'leave'; },
      leave(w, s) { if (quiet(s)) s.clear = true; } } };

  // 面 1-3（岩山）：坂を越えて右の端へ行くと、大型機タッドポールが来る。壊せない相手で、爆弾を時間までしのぐ
  const HILL = { end: 3008, van: 2977, halt: 3161, pace: 1.58, ship: { from: [2876, -145], rest: [3132, 111], out: [3516, 63], slow: [2.0625, 2.25], fast: [3.125, 3.5], above: [113, 64], fuse: 1500, wait: 17, bob: [8, 128] } };
  //  end：画面の左端が止まる所。ship（読 C1:7F6D〜8056）：from 来る所・rest 会話の間の所・out 去る先。slow・fast：速さの上限 [右と下, 左と上] px／f（表 C2:CE82・CE86）。above：自機の何 px 上を目当てにするか [いちばん低い時, くじの幅]
  //  fuse：この f だけ飛んだら引き上げる（爆弾の後の wait f は数えない）。bob：上下のゆれ [幅 px, 周期 f]（表 C2:814E）
  // 歩兵：機体と同じ行動の脚本で動く。人は坂を床に沿って歩く。速さは原作の表（平地の並と速い動き）
  const MEN = { man: { def: 'AECA' }, gue: { def: 'AF08', pic: 'ghgue' }, sen: { def: 'AECA', rank: 1 }, cre: { def: 'AE92', thud: '5c' /* 着地の音 */ }, gua: { def: 'C386', pic: 'ghgua', rank: 2 }, wrk: { def: 'D4C2', pic: 'ghhand', meek: 1 /* 戦わない人：僚機はねらわない */ } }, MAN = { h: 8, step: 20 };   // h：物の位置が足もとから何 px 上か。step：1 歩で足を合わせられる高さ px。sen：面 2-5 の工場の歩兵。gue：筒を担ぐ兵（面 2-8）。gua：面 8-1 の館の守備兵。wrk：面 8-1 の工場の作業員。銃は無く、うろつき、近づくと走って逃げる
  // 人の姿（読：バンク $C4。定義の ＋1E と ＋3C が指す並び）。walk：歩く絵の並び、pace：絵 1 枚で進む px、shoot：撃つ姿 [絵, f]、fire：弾の出る番。宙では歩く 1 枚目。撃たない人（BR.cast）は idle・act：足を止めている間の並び、hurl・down：撃たれて飛ぶ・倒れている 1 枚
  //  撃つ間は足を止め（$C1:C69B）、撃ち終わると「止まる」が解けて、また歩く（歩兵の武器の係 $C4:7447 だけ）
  const LOOK = { ...BR.cast, ghman: { walk: [0, 1, 2, 3, 4, 3, 2, 1], pace: 3, shoot: [[5, 2], [6, 1], [7, 5], [5, 1]], fire: 1 },
    ghgue: { walk: [0, 1, 2, 3], pace: 3, shoot: [[4, 6], [5, 1], [6, 4], [7, 4], [8, 4], [4, 1]], fire: 1 },
    ghgua: { walk: [0, 1, 2, 3, 2, 1], pace: 4, shoot: [[2, 4], [4, 10], [5, 1], [6, 4], [4, 1]], fire: 2 } };
  const treadOf = (e, air) => { const { walk, pace } = LOOK[e.pic]; return walk[air ? 0 : Math.floor((e.wk || 0) / pace) % walk.length]; };
  // 足を止めている人の姿。how：並びの名前（idle・act）か、1 枚の名前（hurl・down）。並びが無ければ、最後に歩いた絵のまま
  const posed = (e, how, t) => { const L = LOOK[e.pic][how]; if (!Array.isArray(L)) return L ?? treadOf(e); t %= L.reduce((n, [, f]) => n + f, 0); return L.find(([, f]) => (t -= f) < 0)[0]; };
  const bodily = (e, go) => { e.still = go ? 0 : (e.still ?? -1) + 1; return go || !e.rest ? treadOf(e) : posed(e, e.rest, e.still); };   // 歩く間と、足を止めている間（e.rest の並び）の姿
  function drawStep(w, e) { const { shoot, fire: n } = LOOK[e.pic]; let t = e.draw++; for (const [i, [fr, f]] of shoot.entries()) { if (t < f) { if (i === n && !t) fire(w, e, A.GHWPN.pg.kg); return fr; } t -= f; } e.draw = null; if (e.br) e.br.go = 1; return null; }   // 弾の重さは、人の持つ銃の弾
  function manStep(w, s, e) { const p = e.pad = e.guide ? e.guide(w, s, e) : think(w, s, e), V = BR.foes[e.def], v = (p.dash ? V.dash : V.walk)[1] / 256; e.face = p.ax !== undefined ? Math.sign(p.ax - e.x) || 1 : p.mx || e.face; const air = !!e.vy, shot = e.draw == null ? null : drawStep(w, e), go = shot == null ? p.mx : 0, a = V.acc / 65536 * VPF;
    if (!air) e.vx += A.clamp(go * v * VPF - e.vx, -a, a);   // 地上では原作の加速で速さを変え、宙では変えない
    if (p.jump && !p.crouch && !air) { const k = A.airK() * VPF; e.vy = V.up / 256 * k; e.vx = go * v * k; }   // 踏み切りで、横の速さはすぐ付く。世界の重力で、原作と同じ弧（高さ 6 px・横 17 px）
    const x = e.x + e.vx / FPS, at = A.groundAt(x, e.y + (MAN.step - MAN.h) * PX), foot = e.y - MAN.h * PX; e.stuck = !(x > s.X(s.lim[0] - 80) && x < s.X(s.W) && !A.solidAt(x, foot + MAN.step * PX)); if (e.stuck) e.vx = 0; else e.x = x;
    if (foot - at > MAN.step * PX || e.vy) { e.vy -= A.getG() / FPS; e.y += e.vy / FPS; if (e.vy < 0 && e.y - MAN.h * PX <= at) { e.y = at + MAN.h * PX; e.vy = 0; A.seOut(w.m, e.thud); } } else if (!e.stuck) e.y = at + MAN.h * PX;
    if (!e.vy) e.wk = (e.wk || 0) + Math.abs(e.vx) / VPF; e.fr = shot ?? (e.vy ? treadOf(e, 1) : bodily(e, Math.abs(e.vx) > 0)); }
  const manDown = (w, e) => { const k = A.airK(); A.fleck(w, 'ghfell', [8 * PX, 8 * PX], e.x, e.y, 32 / k, { face: e.face, vy: 2 * VPF * k, fly: [0, -A.getG()] }); };   // 倒れた歩兵は、音の無い小さい火の玉に包まれ、2 px／f で跳ね上がってから 32 f 落ちる（読 C1:D26A〜D2B8）。世界の重力で同じ弧になるように、時間を airK 倍で進める
  const manSlain = (w, e) => { A.blastAdd(w, 'ghpops', e.x, e.y); manDown(w, e); };   // 敵の兵は組 ghpops が定義の倒れ方から出る。筋書きで倒れる人は、ここでまとめて出す
  const man = (s, x, y, k = 'man', o = {}) => wakes(s, { type: 'ghman', pic: MEN[k].pic || 'ghman', def: MEN[k].def, mind: 'A6CA', shoot: (w, e) => { e.draw ??= 0; }, ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, x: s.X(x), y: ground(s, x, y) + MAN.h * PX, hb: A.pxBoxes([-4, 8, -8, 16], PX), step: manStep, onFell: manDown, gun: MANGUN, thud: MEN[k].thud, meek: MEN[k].meek, ...o, rank: MEN[k].rank, ...A.hpOf('g', tough(MEN[k])) }, x);
  // 大型機：背景の大きさの機体。目当ての所 to へ、今の速さと残りの 1/16 の平均を次の速さにして寄る（読 C1:E985）。着いた（縦横とも 1 px 以内）ら at が立つ。絵だけが上下にゆれる
  const ease = (v, d, [pos, neg]) => Math.max(-neg, Math.min(pos, (v + d / 16) / 2));
  function shipTo(e, x, y, lim) { e.to = [x, y]; e.lim = lim; e.at = false; }
  function shipGo(e) { const [x, y] = e.to, [amp, beat] = HILL.ship.bob, dx = (x - e.x) / PX, dy = (y - e.base) / PX, [pos, neg] = e.lim; e.vx = ease(e.vx / VPF, dx, e.lim) * VPF; e.vy = ease(e.vy / VPF, dy, [neg, pos]) * VPF;
    e.x += e.vx / FPS; e.base += e.vy / FPS; e.at = Math.abs(x - e.x) <= PX && Math.abs(y - e.base) <= PX; e.y = e.base - amp * Math.sin(2 * Math.PI * ++e.t / beat) * PX; }
  function shipIn(w, s) { const [x, y] = HILL.ship.from; s.ship = { type: 'ghtad', pic: 'ghtad', ly: 1, ext: true, thru: 1, tb: [], hb: [], t: 0, fr: 0, face: 1, x: s.X(x), y: s.Y(y), base: s.Y(y), vx: 0, vy: 0, step: (w2, s2, e) => shipGo(e), ...A.hpOf('g', 1) }; w.enemies.push(s.ship); }
  const shipRest = s => shipTo(s.ship, s.X(HILL.ship.rest[0]), s.Y(HILL.ship.rest[1]), HILL.ship.slow), over = (w, s) => { const [low, wide] = HILL.ship.above; shipTo(s.ship, w.m.x, w.m.y + (low + A.dice(w, wide)) * PX, HILL.ship.slow); };   // over：自機の今の頭上へ
  const bomb = (w, e) => foeOut(w, e.x, e.base - 45 * PX, 0, 0, 14, { art: 'ghbomb', by: null, lit: null, se: '', grav: 1, life: 8, kg: 250, bl: 'ghbarrel', vx: e.vx });
  // トレーラー：爆弾で耐久が尽きると、来た所（画面の左の端。その先は崖）へ退き、戦いが終わると戻る。数は止まるまでに滑る長さ（退く時は下り、戻る時は上り）px
  const flee = (w, s) => (s.mx(s.van.x) > HILL.van + 48 ? -1 : 0), back = (w, s) => (s.mx(s.van.x) < HILL.halt - 40 ? 1 : 0);
  const HILLS = { ph: 'climb', van: null,
    first(w, s) { s.lim[1] = s.bound[1] = HILL.end + VW; say(s, 'start', '（通信）追っ手だ。岩山を越えて、大統領のトレーラーと合流しろ'); },
    goal: { climb: ['岩山を越えて右へ進む', HILL.halt], bombs: '爆弾をしのぐ', back: '爆弾をしのぐ' },
    steps: {
      climb(w, s) { waves(w, s); if (s.camL < HILL.end - 1) return; s.lim[0] = s.bound[0] = HILL.end; s.song = { no: '09' }; s.van = van(w, s, HILL.van, 1, HILL.pace); s.van.way = back; s.van.thru = 0; s.van.after = { quiet: 1, go: () => { s.van.way = flee; } };
        shipIn(w, s); shipRest(s); say(s, 'ship', '（通信）傭兵の大型機だ。爆弾に気をつけろ', 6); s.ph = 'talk'; },
      talk(w, s) { if (!quiet(s) || !s.ship.at) return; s.till = HILL.ship.fuse; s.wait = 0; over(w, s); s.ph = 'bombs'; },
      bombs(w, s) { if (s.wait) { if (!--s.wait) over(w, s); return; } if (--s.till < 0) { shipRest(s); s.ph = 'back'; } else if (s.ship.at) { bomb(w, s.ship); s.wait = HILL.ship.wait; } },
      back(w, s) { if (!s.ship.at) return; say(s, 'away', '（通信）大型機が引き上げていく'); s.ph = 'away'; },
      away(w, s) { const e = s.ship, Q = HILL.ship; if (!quiet(s)) return; shipTo(e, s.X(Q.out[0]), s.Y(Q.out[1]), Q.fast); s.van.way = back; s.ph = 'gone'; },
      gone(w, s) { const e = s.ship; if (!e.at || !still(s.van)) return; e.hp = 0; say(s, 'end', '（通信）大統領は無事だ。先を急ごう'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };

  // 面 1-4（基地）：敵の出ない会話の面。トレーラーを連れて入り、大統領が無線を使いに行く。外の橋から下へ降りると、兵が裏切りを知らせ、アークが大統領を捕らえる
  //  hold・brdg・trap：画面の左端が止まる所。park トレーラーが止まる所。gi 兵の [居る所, 話す所]。deck 橋の下の床の高さ。trace 兵を撃つ弾：「うわあっ」の窓が開いてからの [f, 地図の縦]。画面の右の端から、縦横 pace px／f で左下へ落ちる。kill 弾が兵に当たる [横, 床からの高さ]（どれも測。`romtools/scratch/verify/ghgi.py`）。ark アークが [来る所, 止まる所]、face 自機との間 px【案】、cap・pres 大統領を捕らえた機体と大統領の [来る所, 止まる所]
  const FORT = { hold: 832, park: 925, brdg: 1697, trap: 1808, deck: 400, gi: [[1720, 1807], [1752, 1840], [1944, 1889]], trace: [[1, 286], [1, 302], [1, 318], [2, 254], [2, 270], [2, 286], [2, 336], [2, 352], [2, 368], [29, 278], [29, 262], [45, 262], [53, 262], [64, 229], [70, 229], [70, 245]], pace: 2, kill: [12, 16], ark: [2110, 1930], face: 56, cap: [2091, 2008], pres: [2072, 1992] };
  // 戦わない人と機体：欄 to の横へ、pace px／f で歩いて止まる。rest は止まった時の絵のコマ
  function strollStep(w, s, e) { const d = s.X(e.to) - e.x, n = Math.min(Math.abs(d), e.pace * PX); e.x += Math.sign(d) * n; e.wk = (e.wk || 0) + n / PX; if (n) e.face = Math.sign(d); e.fr = LOOK[e.pic] ? bodily(e, n) : n ? 1 + (e.wk >> 3) % 3 : 0; }   // rest：止まっている間の姿の名前。人でない物は、動く間だけ 1〜3 枚目を 8 px ごとに替える
  const stroll = (s, pic, x, y, o) => ({ type: pic, pic, ly: 1, ext: true, ally: 1, thru: 1, t: 0, tb: [], hb: [], cy: 0, fr: 0, rest: 'idle', pace: 1, to: x, face: -1, vx: 0, vy: 0, x: s.X(x), y: s.Y(y), step: strollStep, ...o, ...A.hpOf('g', tough(MEN.man)) });
  const arrived = (s, e) => Math.abs(e.x - s.X(e.to)) < PX / 2;
  // 兵を撃つ弾：兵か床に当たって消える。自機はねらわれていないので、素通りする（原作の係 $C1:DFE4 も、弾ごとに決まった兵だけに当たる）
  function tracer(w, s, e) { const v = FORT.pace * PX, [r, h] = FORT.kill; e.x -= v; e.y -= v; const y = s.my(e.y), hit = y >= FORT.deck - h && s.gi.find(q => q.hp > 0 && Math.abs(q.x - e.x) <= r * PX);
    if (hit) { hit.hp = 0; manDown(w, hit); } if (hit || y >= FORT.deck) { e.hp = 0; A.blastAdd(w, hit ? 'ghhit' : 'ghspark', e.x, e.y, { vx: -v, vy: -v }); } }
  const BASE4 = { ph: 'ride', van: [30, 1, 1.58],
    first(w, s) { s.lim[1] = s.bound[1] = FORT.hold + VW; s.van.way = tail; },
    goal: { ride: ['トレーラーと一緒に基地へ入る', FORT.park], walk: ['基地の外を調べに、右へ進む', FORT.gi[0][0]], down: '橋の床から下へ降りる（しゃがんでジャンプ）' },
    steps: {
      ride(w, s) { if (s.camL < FORT.hold - 1) return; s.lim[0] = s.bound[0] = FORT.hold; s.van.way = () => (s.mx(s.van.x) < FORT.park - 12 ? 1 : 0); s.ph = 'park'; },
      park(w, s) { if (s.van.way() || !still(s.van)) return; say(s, 'quiet', '大統領：だれも出てこないな。私が基地の無線で連絡をとってみよう'); s.ph = 'quiet'; },
      quiet(w, s) { if (!quiet(s)) return; const v = s.van; w.enemies.push(s.pres = stroll(s, 'ghpres', s.mx(v.x) + 24, s.my(ground(s, s.mx(v.x), s.my(v.y) - INDOOR)) - MAN.h, { to: FORT.hold + VW + 20, face: 1 })); s.ph = 'send'; },
      send(w, s) { if (!arrived(s, s.pres)) return; s.pres.hp = 0; say(s, 'alone', 'アルベルト：いやな予感がする。基地の周囲を偵察しておくか'); s.ph = 'alone'; },
      alone(w, s) { if (!quiet(s)) return; s.lim[1] = s.bound[1] = FORT.brdg + VW; s.ph = 'walk'; },
      walk(w, s) { if (!pan(s, FORT.brdg)) return; s.gi = FORT.gi.map(([x]) => stroll(s, 'ghhand', x, FORT.deck - MAN.h)); w.enemies.push(...s.gi); s.ph = 'down'; },
      down(w, s) { if (A.inAir(w.m) || s.my(A.footAt(w.m)) < FORT.deck - 4) return; s.song = { no: '26' }; s.gi.forEach((e, i) => { e.to = FORT.gi[i][1]; }); say(s, 'gi', '兵士：この基地の士官は、アークの側についた。早く大統領を連れて脱出しろ', 6); s.ph = 'warn'; },
      warn(w, s) { if (!quiet(s) || !s.gi.every(e => arrived(s, e))) return; say(s, 'shot', '兵士：うわあっ！！', 3); s.wave = 0; s.band = []; s.ph = 'shot'; },
      shot(w, s) { s.wave++; for (const [f, y] of FORT.trace) if (f === s.wave) s.band.push(stroll(s, 'ghtrc', FORT.brdg + VW, y, { step: tracer })), w.enemies.push(s.band.at(-1));
        if (!quiet(s) || s.wave <= FORT.trace.at(-1)[0] || s.band.some(e => e.hp > 0)) return;
        s.bound[1] = FORT.trap + VW; arcIn(w, s, FORT.ark[0], FORT.deck - 60); say(s, 'hah', 'アルベルト：はっ！！', 2); s.ph = 'trap'; },
      trap(w, s) { const e = s.arc, near = s.mx(A.haltX(e.w.m)) <= Math.max(FORT.ark[1], s.mx(w.m.x) + FORT.face); e.pad = near ? stand : { mx: -1, jump: false }; if (s.lim[0] < FORT.trap) { s.lim[0]++; s.lim[1]++; s.bound[0] = Math.min(s.lim[0], s.mx(w.m.x) - 16); return; }   // 画面は 1 f に 1 px ずつ右へ寄る
        if (!near || !quiet(s)) return; s.song = { no: '14' }; const [c, p] = [FORT.cap, FORT.pres]; w.enemies.push(stroll(s, 'ghcap', c[0], FORT.deck - 15, { to: c[1] }), stroll(s, 'ghpres', p[0], FORT.deck - MAN.h, { to: p[1], rest: 'act' }));
        say(s, 'ark', 'アーク：大統領は捕らえた。こいつらを司令部の監房にぶちこんでおけ', 6); s.ph = 'ark'; },
      ark(w, s) { if (quiet(s)) s.next = '1-5a'; } } };

  // 面 1-5：機体を降りた人で始まる（乗り降りは src/ride.js）。監房でブレンダと会い、扉を破って基地の通路へ出て、自分の機体に乗って脱出する
  //  監房：meet 会話が始まる相手との間 px（$C1:F1DE）。view 画面が止まっている所。door 扉、guard 扉の外の兵、reach 倒れた兵の銃に手が届く間 px、bomb ブレンダが扉へ投げる爆弾：投げに出る横 at・手の高さ up px・届くまで time f（原作は 46 f。1 G で同じ所へ届くように延ばす【案】）、post 扉を破った後に見張る所、out 部屋を出る所（原作は、ここで下とジャンプ。試作は歩いて出る【案】）
  const CELL = { bren: [56, 144], meet: 72, view: [3, 3], door: { x: 200, y: 121, wall: [192, 96, 208, 144] }, guard: 232, reach: 16, bomb: { at: 88, up: 6, time: 78 }, post: 200, out: 246 };
  const JAIL = { ph: 'wake', van: null,
    first(w, s) { const Q = CELL, [x0, x1, y0, y1] = [0, 2, 1, 3].map(i => Q.door.wall[i]), wall = [s.X(x0), s.X(x1), s.Y(y0), s.Y(y1)]; RD.afoot(w); w.m.wv.ws[0].n = 0; w.m.facing = w.m.lf = -1;   // 捕まっているので、銃は空
      const [L, T0] = Q.view; s.lim = [L, L + VW, T0, T0 + VH]; s.bren = RD.member(w, 'bren', s.X(Q.bren[0]), s.Y(Q.bren[1]), { pilot: (w2, e, em) => PL.walk(em, s.X(e.to), { near: 2 * PX, look: 1 }), to: Q.bren[0], thru: 1 });
      s.put(wall); s.door = { type: 'ghdoor', pic: 'ghdoor', ly: 1, ext: true, ally: 1, fr: 0, x: s.X(Q.door.x), y: s.Y(Q.door.y), vx: 0, vy: 0, hb: [], tb: [], onFell: () => s.drop(wall), ...A.hpOf('g', 32) };
      s.guard = { ...man(s, Q.guard, Q.bren[1] - INDOOR), step: null, ally: 1, thru: 1 }; w.enemies.push(s.guard, s.door); },
    goal: { wake: ['奥の人に近づく', (w, s) => s.bren], toss: '扉から離れて待つ', blow: '扉から離れて待つ', arm: ['倒れた兵の銃を拾う', CELL.guard], out: ['右の出口へ進む', CELL.out] },
    steps: {
      wake(w, s) { if (Math.abs(w.m.x - s.bren.x) > CELL.meet * PX) return; say(s, 'hey', 'ブレンダ：私といっしょに来ない？　ここから逃がしてあげる。さあ、下がってて！', 6); s.ph = 'hey'; },
      hey(w, s) { if (!quiet(s)) return; s.bren.to = CELL.bomb.at; s.ph = 'toss'; },
      toss(w, s) { const Q = CELL.bomb, m = s.bren.w.m, y = m.y + Q.up * PX;
        if (!s.bomb) { if (Math.abs(s.mx(m.x) - Q.at) < 4) s.bomb = foeOut(w, m.x, y, ...lob(w, m.x, y, Q.time, 0, s.door), 0, { art: 'ghstick', by: s.bren, own: 1, grav: 1, life: 8, kg: 0.5, bl: [] }); return; }
        if (w.shots.includes(s.bomb)) return;
        A.blastAdd(w, 'ghbarrel', s.door.x, s.door.y); s.door.hp = 0; A.felled(w, s.door); manSlain(w, s.guard); s.guard.hide = 1; s.bren.to = CELL.post; s.ph = 'blow'; },   // 爆破：扉が壊れ、外の兵が倒れる。ブレンダは戸口へ出て見張る
      blow(w, s) { if (w.loose.some(q => q.pic === 'ghfell')) return; Object.assign(s.guard, { type: 'ghlie', pic: 'ghlie', hide: 0 }); if (Math.abs(s.mx(s.bren.w.m.x) - CELL.post) > 4) return; s.bren.w.m.ready = 1; say(s, 'gun', 'ブレンダ：その歩哨の銃、もらっておきなさいよ'); s.ph = 'arm'; },
      arm(w, s) { if (!quiet(s) || Math.abs(w.m.x - s.guard.x) > CELL.reach * PX) return; say(s, 'take', '銃を拾った'); const Q = w.m.wv; Object.assign(Q, RD.crew(w, w.m.crew).wv); s.ph = 'out'; },
      out(w, s) { if (s.mx(w.m.x) > CELL.out) s.next = '1-5b'; } } };
  //  基地：suit 自分の機体、rest 並んでいるほかの機体、out 出口（原作の印は 1828。地図の右の端 1840 で止まる機体が届くように、少し手前）
  const BASE = { bren: 246, suit: 1552, rest: [1639, 1719], floor: 416, out: 1804 };
  // 前を行く仲間：自機の at px 先を保って歩き、見える敵を撃つ。物の欄 lead（自機から右へ px。無ければ at）と range（居てよい横 [左, 右]。無ければ面の端まで）で変えられる。傷つくと（欄 hurt）撃てなくなるが、付いてくる【案】
  const LEAD = { at: 125, slack: 15, sight: 190 };
  function leadPilot(w, e, em) { const s = w.st, to = s.X(A.clamp(s.mx(w.m.x) + (e.lead ?? LEAD.at), ...(e.range || [40, s.W - 40]))), foe = !e.hurt && PL.nearest(w.enemies.filter(q => !q.ally && q.hp > 0 && !A.isThru(q) && !q.rope && Math.abs(q.x - em.x) < LEAD.sight * PX), em), P = PL.walk(em, to, { near: LEAD.slack * PX, foe: foe && PL.bodyOf(foe) });
    return { ...P, crouch: !!e.hurt && !P.mx, fire: !!foe }; }
  const JAILBREAK = { ph: 'hall', van: null,
    first(w, s) { const Q = BASE; s.mech = RD.afoot(w, [s.X(Q.suit), s.Y(Q.floor)]);
      s.bren = RD.member(w, 'bren', s.X(Q.bren), ground(s, Q.bren, 144 - INDOOR), { pilot: leadPilot, after: { quiet: 1, go: (w2, e) => { e.hurt = e.thru = 1; } } });
      for (const x of Q.rest) w.enemies.push(unit(s, 'leros', x, { pilot: () => stand, face: -1, thru: 1, y: ground(s, x, Q.floor - INDOOR) })); },
    goal: { hall: ['通路の先の、自分の機体まで行く', BASE.suit], ride: ['右の出口から脱出する', BASE.out] },
    steps: {
      hall(w, s) { waves(w, s);
        if (!w.m.crew) { say(s, 'ride', 'ブレンダ：さあ、これからがあなたの腕の見せ所よ'); s.ph = 'ride'; } else if (!(s.mech.hp > 0)) s.lost = '機体を壊された'; },
      ride(w, s) { waves(w, s); if (!w.m.crew && s.mx(w.m.x) > BASE.out && quiet(s)) s.next = '1-5c'; } } };

  // 面 1-5c（基地の外壁）：回る砲台と重い機体の並ぶ外壁を右へ進み、輸送機の扉に飛び乗る
  //  end：画面の左端が止まる所。原作は 2301 で、画面の右 8 px を隠す。輸送機の絵はそこまでなので、8 px 手前で止める
  //  posts：[何, 横, 縦]。原作と同じく、画面の右から来る前に置く（ahead 自機から右へ px）。ship：輸送機の絵のまん中、扉の床 [左, 右, 縦]
  const OUTER = { left: 515, end: 2293, ahead: 242, posts: [['ghcan', 760, 135], ['roof', 964, 84], ['ghcase1', 1000, 183], ['big', 1048, 167], ['roof', 1188, 116], ['big', 1272, 215], ['ghcrate', 1384, 295], ['ghcrate', 1512, 295], ['ghcase1', 1672, 135], ['floor', 1764, 292], ['ghcase1', 1912, 359], ['floor', 2020, 340], ['ghcase1', 2104, 359], ['big', 2184, 343]],
    ship: [2429, 248], sill: [2502, 2548, 335], reach: 24, bren: 600 };
  // 回る砲台：天井では下、床では上を中心に、左右へ swing まで自機を追って回る。撃つのは beat f ごとで、砲口が画面の中にある時だけ（測。始めは、砲口が画面に入るとすぐ撃つ。romtools/scratch/verify/ghturret.py）。out 砲口まで、ball 台の玉のまん中まで（物の位置から px）
  //  狙いが向ける範囲の外にあり、砲身と near より離れている間は撃たない（測。romtools/scratch/verify/ghbase.py）。
  const DEG = 2 * Math.PI / 256, TUR = { turn: DEG, swing: 48 * DEG, near: 8 * DEG, beat: 258, out: 58, ball: 19, r: 14, v: 2.25, dmg: harm('heavy'), hp: 68, pic: 'ghgun', shot: { ...BURST, art: 'ghshell', se: '4c' } }, STAL = { ...TUR, beat: 194, out: 26, ball: 0, r: 8, dmg: harm('light'), hp: 48, pic: 'ghstal', shot: { art: 'ghrnd' } },   // STAL：天井の細い砲台（面 4-4。測）
    FLOOR = { ...TUR, swing: 64 * DEG }, RANK1 = { rank: 1, turn: 1.125 * DEG, beat: 162, v: QUICK[1], dmg: harm('heavy', 1), hp: 204 }, RANK2 = { ...TUR, rank: 2, swing: 68 * DEG, turn: 1.25 * DEG, beat: 194, v: QUICK[2], dmg: harm('heavy', 2), hp: 544 }, RANK3 = { ...RANK1, rank: 3, v: QUICK[3], dmg: harm('heavy', 3), hp: 1360 },   // RANK1〜3：強さの段 1〜3 の砲台（面 5-4・7-8・9-3）
    STAL2 = { ...STAL, rank: 2, swing: Math.PI, beat: 97, v: QUICK[2], dmg: harm('light', 2), hp: 384 },   // STAL2：強さの段 2 の細い砲台（面 8-2。測）。どの向きへも向く
    SOCKET = { ...STAL, def: 'B85A', pic: 'ghwgun', shot: SPIT };   // SOCKET：壁の砲台（面 4-5・5-5・11-x。読・測）。撃つ間は機体の敵と同じ決まり（BR.every）で、画面に入ると、まず 1 発撃つ。砲の角・弾の出る所・腕の絵は、機体の敵と同じ角の表（BR.foes の aim）から取る。画面の中にいれば、回る途中でも、相手が範囲の外でも撃つ
  //  SLIM：強さの段 3 の細い砲台（面 9-6。測）。範囲・回る速さ・間は置き場の表（dialed）
  const SLIM = { ...STAL2, rank: 3, beat: 130, v: QUICK[3], dmg: harm('light', 3), hp: 960 };
  const podded = (w, s, x, y) => turret(w, s, x, y, 0, RANK2), slim = (w, s, x, y) => turret(w, s, x, y, 0, SLIM);
  const PRONG = { ...STAL, swing: Math.PI, beat: 98, out: 22, r: 12, v: QUICK[4], dmg: harm('light', 4), hp: 768, pic: 'ghprong', shot: { art: 'ghlaz' } };   // PRONG：強さの段 4 の、光弾を撃つ砲台（面 11-1。測）。どの向きへも向く。耐久は原作の 1/4【案】
  //  dialed：置き場の砲台は、向く範囲・回る速さ・撃つ間を原作の表（BR.guns）から取る。ボスや乗り物に付いた砲だけが、呼ぶ側の base と Q のまま
  const dialed = (s, x, y, base, Q) => { const g = ((BR.guns || {})[s.name] || []).find(([px, py]) => Math.abs(px - x) < 12 && Math.abs(py - y) < 12); if (!g) return { base, Q }; const [, , mid, wide, turn, beat] = g; return { base: wide > 127 ? base : Math.PI / 2 - mid * DEG, Q: { ...Q, swing: wide * DEG, turn: turn * DEG, beat } }; };
  function turret(w, s, x, y, base0, Q0 = TUR) { const { base, Q } = dialed(s, x, y, base0, Q0), e = { Q, type: 'ghgun', pic: Q.pic, rank: Q.rank || 0, ly: 1, ext: true, tb: [], t: 0, fr: 0, face: Math.cos(base) > 0.5 ? 1 : -1, vx: 0, vy: 0, x: s.X(x), y: s.Y(y), th: base, base, ...(Q.def ? { step: sockStep, gun: {}, def: Q.def } : { step: turretStep }), cd: 0, ...A.hpOf('g', Q.hp) }; ballAt(e); w.enemies.push(e); }
  const ballAt = e => { const { ball, r, def } = e.Q; e.hb = def ? A.pxBoxes(BR.foes[def].box, PX) : A.pxBoxes([ball * Math.cos(e.th) - r, 2 * r, -ball * Math.sin(e.th) - r, 2 * r], PX); };
  //  RISE：甲板からせり上がる砲台（面 10-2。測）。置き場の from px 上から、1 f に 1 px ずつ rise f 上がり、それから狙う。sill：甲板の面（置き場の何 px 上か）。これより下は隠れる
  const RISE = { ...FLOOR, ...RANK3, turn: 1.75 * DEG, beat: 146, out: 40, ball: 0, r: 17, pic: 'ghdmgun', from: 6, rise: 30, sill: 22 };
  //  gunner：体に重ねて描く砲（top）。pic 絵（横が角の番号）、pin 絵のまん中（物の位置から前と上へ px）
  const gunner = (w, e, pic, pin) => { e.top = { pic, fr: bore(w, e, e.gun).n, x: e.x + e.face * pin[0] * PX, y: e.y + pin[1] * PX }; };
  function sockStep(w, s, e) { const Q = e.Q, f = e.face; aimStep(w, e); const B = bore(w, e, e.gun);
    if (e.cd > 0) e.cd--; if (e.cd > 0 || !inShot(s, e)) return; e.cd = BR.every(BR.foes[Q.def].gap[0], Q.rank); foeOut(w, e.x + f * B.at[0] * PX, e.y + B.at[1] * PX, f * Math.cos(B.a) * Q.v, Math.sin(B.a) * Q.v, Q.dmg, { by: null, lit: 'ghmuz', ...Q.shot }); }
  function turretStep(w, s, e) { const Q = e.Q; if (e.t < Q.rise) { if (e.t === 1) A.seOut(w.m, '76'); e.y += PX; ballAt(e); return; } const dx = mark(w, e).x - e.x, dy = mark(w, e).y - e.y, a = Math.atan2(dy, dx) - e.base, to = e.base + A.clamp(A.wrap(a), -Q.swing, Q.swing); e.th += A.clamp(A.wrap(to - e.th), -Q.turn, Q.turn); ballAt(e); const th = e.th;
    const c = Math.cos(th), q = Math.sin(th), at = { x: e.x + c * Q.out * PX, y: e.y + q * Q.out * PX };
    if (e.cd > 0) e.cd--; if (e.cd > 0 || !w.sight(at) || Math.abs(A.wrap(e.base + a - e.th)) > Q.near) return; e.cd = Q.beat; foeOut(w, at.x, at.y, c * Q.v, q * Q.v, Q.dmg, { by: null, lit: 'ghmuz', ...Q.shot }); }
  // 重い機体：拳の形の弾を撃つ。角は原作の表。arm 腕を伸ばしている f
  const BIG = { arm: 10, gun: { ...BURST, v: [2.75, 3.5, 3.75, 4, 4.25], ric: 2, pw: 'heavy', art: 'ghnade' } };   // 地形で跳ね返る擲弾（実：$C4:4135・$C1:DA22）。ric：段を足した数だけ跳ねる。原作は速さが減らないが、硬い物どうしの反発で遅くなる【案】
  const bigStep = (w, s, e) => { mindStep(w, s, e); if (e.arm > 0) e.arm--; e.fr = e.arm > 0 ? 1 : 0; }, bigFire = (w, e) => { e.arm = BIG.arm; fire(w, e); };
  // 浮く車両：行動の脚本が決めた向きへ、床から脚本の高さ（b.level）を保って進む。砲弾は 1 G の放物線で、time f 後に自機の居た所へ落ちる【案】（原作は初速 4 px／f の山なりで、落ちるまでが 55〜60 f）
  //  浮く戦車も同じ形で浮く。横は原作の加速と速さの限り（glide）。nose：壁に当たる、体の前の端 px
  //  縦の決まり（読 $C4:7A10）：体の中心から脚本の高さだけ下の点が地形なら強く、空なら弱く押し上げる。free・deep・ride：重さを引いた後の加速 px/f²（下が ＋。空いている・地形の中・地形の中で bump より速く昇る間）。体が地形に触れると、落ちていれば bump で弾み、昇っていれば強く押す。押すのは beat f に beat−1 回。up・down：速さの限り px/f
  const SKIM = { nose: 20, weight: 0x2600 / 65536, free: 0x1A00 / 65536, deep: -0x3200 / 65536, ride: -0xE00 / 65536, bump: 1, beat: 8, up: 2.1, down: 3.9 }, BIKE = { time: 57, muzzle: 8 };
  function skimStep(w, s, e) { const Q = SKIM, p = think(w, s, e), half = BR.foes[e.def].tall / 2 * PX; glide(s, e, p); e.stuck = !!p.mx && A.solidAt(e.x + p.mx * Q.nose * PX, e.y); if (e.stuck) e.vx = 0;
    const touch = e.stuck || inWall(e, -1), v = -e.vy / VPF, push = touch || v >= -Q.bump ? Q.deep : Q.ride;
    e.vy = -(touch && v >= 0 ? -Q.bump : A.clamp(v + (!(e.t % Q.beat) ? Q.weight : touch || A.solidAt(e.x, e.y - e.br.level * PX) ? push : Q.free), -Q.up, Q.down)) * VPF;
    e.x += e.vx / FPS; e.y += e.vy / FPS; if (inWall(e, -1)) e.y = Math.max(e.y, A.groundAt(e.x, e.y + half) + half); }
  function hovStep(w, s, e) { skimStep(w, s, e); e.face = Math.sign(mark(w, e).x - e.x) || e.face; }
  function bikeStep(w, s, e) { skimStep(w, s, e);
    const v = Math.abs(e.vx) / VPF; e.fr = v < 0.5 ? 2 : v < 1.2 ? 1 : 0; if (v > 0.1) e.face = Math.sign(e.vx); }
  function mortar(w, e) { const Q = BIKE, y = e.y + Q.muzzle * PX; foeOut(w, e.x, y, ...lob(w, e.x, y, Q.time), harm('burst', e.rank), { ...BURST, art: 'ghmort', by: null, lit: 'ghmuz', grav: 1, life: 8, kg: 4 }); }
  const bike = (s, x, y, o) => wakes(s, { type: 'ghbike', pic: 'ghbike', def: 'B7D0', mind: 'B55C', shoot: mortar, hover: 1, ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, x: s.X(x), y: s.Y(y), ...boxed('B7D0'), step: bikeStep, ...o, ...A.hpOf('g', tough({ def: 'B7D0', rank: o.rank })) }, x);
  // 空中で割れる弾：at f 後に、受け持つ相手へ向く 1 つと、その上下 33.75° の 2 つに割れる（読 $C1:D88C）。v：割れた弾の速さ px／f。割れた弾は 1 つが元の 1/4 の重さで、残りの 1/4 は空の筒【案】。筒の速さは、割れる前と後の運動量が等しくなるように決まる
  const SHARD = { at: 41, v: 2.25, fan: [0, 24 * DEG, -24 * DEG], art: 'ghbit' };
  function shards(w) { for (const q of w.shots.filter(q => q.shard && --q.shard.wait <= 0)) { const Q = q.shard, p = q.prey || w.m, a = Math.atan2(p.y - q.y, p.x - q.x), V = Q.fan.map(d => [Q.v * Math.cos(a + d), Q.v * Math.sin(a + d)]), n = V.length, sum = k => V.reduce((t, v) => t + v[k], 0) * VPF; w.shots.splice(w.shots.indexOf(q), 1);
      A.blastAdd(w, 'ghhit', q.x, q.y); for (const [i, [vx, vy]] of V.entries()) foeOut(w, q.x, q.y, vx, vy, harm('light', w.st.tier), { art: Q.art, by: null, lit: null, se: i ? '' : '4d', bl: MANGUN.bl, kg: q.kg / (n + 1) });
      A.fleck(w, q.art, [8 * PX, 8 * PX], q.x, q.y, 40, { vx: (n + 1) * q.vx - sum(0), vy: (n + 1) * q.vy - sum(1), fly: [0, -A.getG()] }); } }
  // 山なりに放る：(x, y) から、f 後に自機の居た所（横は dx px ずらす）へ落ちる速さ [横, 縦]（px／f）
  const lob = (w, x, y, f, dx = 0, to = w.m) => { const t = f / FPS; return [(to.x + dx * PX - x) / t / VPF, ((to.y - y) / t + A.getG() * t / 2) / VPF]; };
  // 4 本足の機体：行動の脚本で動き、背の球から擲弾を放る。擲弾は time f 後に自機の居た所へ落ちる【案】（原作は決まった速さ 3.2 px／f で、落ちるまで約 51 f）。速さは原作の表、跳ぶ時は、原作の放物線と同じ形を 1 G で描く。g：原作の重力 px／f²
  const QUAD = { g: 0x2600 / 65536, time: 51, dmg: harm('burst'), at: [-16, 11], leap: V => V.dash[1], fr: (e, go) => (go ? 1 + (Math.floor(e.wk / 6) & 3) : 0) };
  // 面 4-3 の車輪の砲台：動きは 4 本足と同じ係。車輪は、転がった分だけ回る（向いた方へ 1 周 18 px〔測〕）
  const BUG = { leap: V => V.dash[1], fr: e => lap(Math.floor(e.roll / 2.25), 8), gun: { ...SPIT } };
  // 車の体を、頭の決めた向き p へ、原作の速さの表（平地と坂。速い動きの間は dash）で走らせる
  const roll = (e, p) => { const V = BR.foes[e.def]; e.car = { ...e.car, walk: (p.dash ? V.dash : V.walk).slice(1).map(q => q / 256) }; A.carStep(e, e.br.still ? 0 : p.mx, 1 / FPS); };   // still：脚本の「止まる印」が立つ間は、行き先が残っていても進まない（読 $C1:F550）
  // 振り向く姿（spin：[この f まで, 絵のコマ]）。脚本の命令 about で始まり、終わると向きが変わる。振り向いていなければ null
  function turning(e, spin) { if (!e.spin) return null; const q = spin.find(z => e.spin <= z[0]); if (q) { e.spin++; return q[1]; } e.spin = 0; e.face = -e.face; return null; }
  function quadStep(w, s, e) { const V = BR.foes[e.def], p = think(w, s, e), x = e.x; e.load = p.jump && !p.crouch && !e.vy ? (e.load || 0) + 1 : 0; if (e.load > (e.kin.load || 0)) { const k = Math.sqrt(PX * A.getG() / QUAD.g); e.vy = V.up / 256 * k; e.vx = p.mx * e.kin.leap(V) / 256 * k; }
    roll(e, p); const n = Math.abs(e.x - x) / PX; e.stuck = p.mx && A.solidAt(e.x + p.mx * (e.car.half + 1) * PX, e.y); e.wk = (e.wk || 0) + n; const K = e.kin, turn = K.spin && turning(e, K.spin); if (!K.spin) e.face = K.face || Math.sign(mark(w, e).x - e.x) || 1; e.roll = (e.roll || 0) + (e.x - x) / PX * e.face; e.fr = turn ?? K.fr(e, p.mx && n, w); }
  function toss(w, e) { const Q = QUAD, x = e.x + e.face * Q.at[0] * PX, y = e.y + Q.at[1] * PX; foeOut(w, x, y, ...lob(w, x, y, Q.time), Q.dmg, { ...BURST, art: 'ghgren', by: e, lit: 'ghmuz', grav: 1, life: 8, kg: 4 }); }
  // スレイプニル（面 5-5 の 4 本足の大型機。測：romtools/scratch/verify/ghcommand.py の後の広間）：動きは 4 本足と同じ係。向きは変えず、後ろへも同じ脚で歩く
  //  load：しゃがんでから跳ぶまで f、stride：1 コマで進む px、low：頭の外れた絵の始まり。salvo：ミサイルを放す f（右上 45° へ放し、wait f 後から自機へ曲がる）
  //  lob：頭が外れた後に、背から放る弾［体から右・上へ px, 速さ px／f, 上向きの角の幅］。head：外れた頭［体から上へ px, 弾の速さと位置, 振り向く姿のコマと、その終わりの f］。half：この耐久の比で頭が外れる。touch・dmg：体に触れた時の箱と傷。質量は VCAR【案】
  const SLEIP = { hp: 3200, g: QUAD.g, face: -1, load: 24, stride: 2.05, low: 25, hb: [[-17, 33, 5, 27], [-41, 72, -20, 25]], leap: V => V.walk[0], salvo: [0, 15], home: { wait: 12, bend: 120 }, v: 2.25, pad: [20, 21],
    lob: { at: [-26, 30], v: 2.75, up: [5, 80], beat: 240 }, touch: [-45, 90, -70, 100], dmg: 15, gap: 96, head: { up: 40, hb: [-24, 48, -24, 48], spin: [[7, 1], [14, 2], [15, 3]], gun: { v: 3, at: [10, 11] } },
    fr(e, go) { const at = e.broken ? SLEIP.low : 0; if (e.vy) { e.set = 22; return at + (e.vy > 0 ? 22 : 23); } if (e.load) return at + 16 + Math.min(5, e.load >> 2); if (e.set > 0) return at + (--e.set > 19 ? 24 : 16 + (e.set >> 2)); return at + lap(Math.floor(-(e.roll || 0) / SLEIP.stride), 16); } };
  function quadSalvo(w, e) { e.salvo = 1; }
  // 頭が外れた後：切り口から、背のミサイルとは別に、決まった間で弾を放る
  function stumpLob(w, e) { const Q = SLEIP.lob; e.lobs = (e.lobs || 0) + 1; if (e.lobs % Q.beat || e.hard) return; const a = (Q.up[0] + A.dice(w, Q.up[1])) * Math.PI / 180, k = A.airK(); foeOut(w, e.x + Q.at[0] * PX, e.y + Q.at[1] * PX, k * Q.v * Math.cos(a), k * Q.v * Math.sin(a), harm('burst', e.rank), { ...BURST, art: 'ghmort', by: e, lit: 'ghmuz', grav: 1, life: 8, kg: 4 }); }
  function sleipStep(w, s, e) { const Q = SLEIP; quadStep(w, s, e); if (e.broken) stumpLob(w, e); if (e.salvo) { if (Q.salvo.includes(e.salvo - 1)) foeOut(w, e.x + Q.pad[0] * PX, e.y + Q.pad[1] * PX, Q.v * Math.SQRT1_2, Q.v * Math.SQRT1_2, harm('heavy', tierOf(w, 'ghfmis')), { ...BURST, se: '2a', art: 'ghfmis', by: e, lit: 'ghmuz', kg: TUBE.kg, ...swerve(e, Q.home) }); e.salvo = e.salvo > Q.salvo[1] ? 0 : e.salvo + 1; }
    const on = touched(w, e, Q.touch); if (on && !e.struck && !e.hard) { blow(w, e, Math.sign(w.m.x - e.x) || 1, Math.abs(e.vx) / VPF, e.car.M); A.hurt(w, Q.dmg); } e.struck = on; }
  // 外れた頭：噴射で浮き、脚本の高さと横へ寄りながら、向いた側へまっすぐ撃つ。自機が背の側へ回ると、振り向く姿をはさんで向きを変える
  function headStep(w, s, e) { const Q = SLEIP.head; e.br.go = 1; const p = think(w, s, e); glide(s, e, p); soar(s, e, e.br); e.fr = turning(e, Q.spin) ?? 0; }
  const sleip = (s, x, y, o) => ({ type: 'ghslp', pic: 'ghslp', def: 'C009', shoot: quadSalvo, drive: sleipStep, keep: 1, rank: 2, ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: SLEIP.face, vx: 0, vy: 0, car: A.VCAR.ghslp, x: s.X(x), y: ground(s, x, y) + A.VCAR.ghslp.h * PX, hb: A.pxBoxes(SLEIP.hb, PX), kin: SLEIP, ...o, ...A.hpOf('g', SLEIP.hp) });
  const quad = (s, x, y, o) => wakes(s, { type: 'ghquad', pic: 'ghquad', def: 'B144', mind: 'B462', shoot: toss, ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, car: A.VCAR.ghquad, x: s.X(x), y: ground(s, x, y) + A.VCAR.ghquad.h * PX, ...boxed('B144'), kin: QUAD, step: quadStep, ...o, ...A.hpOf('g', tough({ def: 'B144', ...o })) }, x);
  const bug = (s, x, y, o) => wakes(s, { type: 'ghbug', pic: 'ghbug', def: 'B81C', mind: 'B382', shoot: fire, gun: BUG.gun, ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, car: A.VCAR.ghbug, x: s.X(x), y: ground(s, x, y) + A.VCAR.ghbug.h * PX, ...boxed('B81C'), kin: BUG, step: quadStep, ...o, ...A.hpOf('g', tough({ def: 'B81C', ...o })) }, x);
  // 6 輪の装甲車（面 6-3。測：romtools/scratch/verify/ghtent.py）：車輪 2 コマ。自機が背の側へ回ると、振り向く姿をはさんで向きを変える。roll：車輪の 1 コマで進む px。質量は VCAR、砲の向きと砲口は原作の表
  const APC = { leap: V => V.dash[1], roll: 3, spin: [[6, 2], [12, 3], [18, 4]], gun: {},
    fr: e => lap(Math.floor(e.roll / APC.roll), 2) };
  const apc = (s, x, y, o) => wakes(s, { type: 'ghapc', pic: 'ghapc', def: 'B5EE', shoot: fire, gun: APC.gun, ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, car: A.VCAR.ghapc, x: s.X(x), y: ground(s, x, y) + A.VCAR.ghapc.h * PX, ...boxed('B5EE'), kin: APC, step: quadStep, ...o, ...A.hpOf('g', tough({ def: 'B5EE', ...o })) }, x);
  // 大砲の機体：空中で割れる砲弾を撃つ
  const CANNON = { gun: { ...BURST, se: '1d', v: 1.5, art: 'ghkeg', shard: SHARD } };
  // 地雷：自機が近づくと爆発する。撃って壊せる。傷は砲台の弾の 4 倍（実）。box は物の位置から [左, 幅, 上の端, 高さ]
  const MINE = { up: 9, box: [-8, 16, -3, 10], hp: 4, dmg: harm('heavy', 2), near: [-32, 64, -32, 64], fuse: 28 };
  const thing = (s, pic, x, y, o) => ({ type: pic, pic, ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, x: s.X(x), y: s.Y(y), hb: A.pxBoxes(MINE.box, PX), ...A.hpOf('g', MINE.hp), ...o });
  const touched = (w, e, [x, W, y, H] = MINE.box) => { return A.touchMe(w, [e.x + x * PX, e.y - (y + H) * PX, e.x + (x + W) * PX, e.y - y * PX]); };
  // 地雷：8 f ごとに、自機が near に入ったかを見る。入ると fuse f の間 4 f ずつ光り（絵の 2 コマ目）、破裂する。その時にまだ near にいれば傷を受ける（原作の係 $C1:7321〜737F）
  const mineStep = (w, s, e) => { if (e.fuse == null) { if (e.t % 8 === 0 && touched(w, e, MINE.near)) e.fuse = MINE.fuse; return; } e.fuse--; e.fr = e.fuse >> 2 & 1; if (e.fuse >= 0) return;
    if (touched(w, e, MINE.near)) A.hurt(w, MINE.dmg); A.blastAdd(w, 'ghripples', e.x, e.y); e.hp = 0; };
  // しかけた機銃（天井と壁。原作の係 $C1:7396・73C8）：自機が銃の正面の、まん中から near px の内へ入ると、gap f おきに shots 発撃ち、beat f 休む。向きは変えず、弾が spread の内で散る（1 周 256）
  //  弾の速さと威力は、置き場の表の強さの段（e.rank）で決まる
  const NEST = { near: 32, beat: 128, gap: 4, shots: 5, spread: 7, out: 8 };
  const nestStep = (w, s, e) => { const Q = NEST, across = Math.cos(e.aim) ** 2 < 0.5; if (!e.cd) { if (Math.abs(across ? w.m.x - e.x : w.m.y - e.y) >= Q.near * PX) return; e.cd = Q.beat; } const n = Q.beat - e.cd--; if (n % Q.gap || n >= Q.gap * Q.shots) return;
    const a = e.aim + (A.dice(w, 2 * Q.spread + 1) - Q.spread) * 2 * Math.PI / 256; foeOut(w, e.x + Math.cos(e.aim) * Q.out * PX, e.y + Math.sin(e.aim) * Q.out * PX, Math.cos(a) * QUICK[w.st.tier], Math.sin(a) * QUICK[w.st.tier], harm('light', tierOf(w, 'ghrnd')), { by: e, art: 'ghrnd', lit: 'ghmuz', bl: MANGUN.bl }); };
  //  置き場の性質に 0x40 が立つので、強さの段は面の段そのまま（読）
  const nest = (w, s, pic, x, y, aim, o) => w.enemies.push(thing(s, pic, x, y, { step: nestStep, aim, rank: trapRank(s, x, y), ...o }));
  // 岩に埋まった火炎放射器（定義 D388。地図に描かれていて、壊れない）：画面の中にいる間、向き dir（1 周 256。0x40 右・0x80 下・0xC0 左）を swing ずつ beat f で行き来しながら、gap f おきに火の玉を放つ（実。romtools/scratch/verify/ghcave.py）
  //  原作の傷 318 は始めの機体が一度で壊れるので、強さの段 1 の爆発の威力にした【案】。solid：岩を抜けて、地形を見始めるまでの f
  const TORCH = { swing: 8, beat: 64, gap: 6, v: 4.75, life: 25, solid: 6, dmg: harm('burst', 1) };
  const torchStep = (w, s, e, dmg = TORCH.dmg) => { const Q = TORCH; if (!w.sight(e) || e.t % Q.gap) return; const a = e.aim + (Math.abs(e.t % Q.beat - Q.beat / 2) / (Q.beat / 4) - 1) * Q.swing * 2 * Math.PI / 256;
    foeOut(w, e.x, e.y, Math.cos(a) * Q.v, Math.sin(a) * Q.v, dmg, { art: 'ghball', by: null, lit: null, se: '2d', kg: 0.5, life: Q.life / FPS, solidFrom: Q.solid, bl: ['ghfire', 'ghglow', 'ghglow'] }); };
  // グラントの副：火を噴く筒（読・測。放す係 $C4:4B8E、筒の係 $C1:E55C。romtools/scratch/verify/ghurn.py）。背から前へ山なりに放り、床に着くと、火炎放射器と同じ火の玉を真上へ噴き続ける。画面に few 本まで
  //  up：放す高さ（体の中心から px）、v：放す速さ px／f（45° 上。原作と同じ弧にする）、foot：筒の中心から下の端まで px、life：着いてから燃え尽きるまでの f。wait：着いてから噴き始めるまでの f（原作は、飛んでいた時間と同じだけ待つ。ここでは 1 G で長く飛ぶので、原作で測った値にする）
  const URN = { up: 41, v: 3, foot: 8, life: 300, wait: 57, few: 2 };
  function urnFire(w, e, k) { if (!k) return fire(w, e); const s = w.st, Q = URN, v = Q.v * Math.SQRT1_2 * A.airK() * VPF;
    w.enemies.push(thing(s, 'ghurn', s.mx(e.x), s.my(e.y + e.cy) - Q.up, { ally: 1, thru: 1, hb: [], step: urnStep, tail: 'ghurn', aim: Math.PI / 2, vx: (e.face || -1) * v, vy: v })); A.seOut(w.m, BURST.se); }
  function urnStep(w, s, e) { const Q = URN;
    if (!e.bed) { e.vy -= A.getG() / FPS; e.x += e.vx / FPS; e.y += e.vy / FPS; const low = A.groundAt(e.x, e.y + Q.foot * PX) + Q.foot * PX; if (e.vy < 0 && e.y <= low) { e.y = low; e.vx = e.vy = 0; e.tail = null; e.bed = e.t; } else if (s.my(e.y) > s.camT + 2 * VH) e.hp = 0; return; }
    if (e.t >= e.bed + Q.life) { A.blastAdd(w, BURST.bl, e.x, e.y); e.hp = 0; } else if (e.t >= e.bed + Q.wait) torchStep(w, s, e, harm('burst', s.tier)); }
  // 跳び出す地雷（原作の係 $C1:7412・脚本 8BEE、弾の係 $6079）：自機が横 near px の内へ来ると、筒を up px 打ち上げ、beat f 休む。筒は、いちばん高い所をまん中にして、gap f おきに shots 発を、真下から spread の内へまく（1 周 256）
  //  原作の筒は、昇り切った所で止まって浮く。ここでは 1 G で昇って落ちる【案】
  const LEAP = { near: 96, beat: 128, up: 53, gap: 8, shots: 8, spread: 46, v: 2.5, dmg: harm('burst') };
  const mine = (s, x, y, o) => thing(s, 'ghmine', x, y, { step: mineStep, ...o });
  const popStep = (w, s, e) => { const Q = LEAP; if (e.cd) { e.cd--; return; } if (Math.abs(w.m.x - e.x) >= Q.near * PX) return; e.cd = Q.beat; w.enemies.push(thing(s, 'ghtube', s.mx(e.x), s.my(e.y), { step: leapStep, vy: Math.sqrt(2 * A.getG() * Q.up * PX), thru: 1, base: e.y })); };
  function leapStep(w, s, e) { const Q = LEAP, G = A.getG(), n = Q.gap * Q.shots / 2 - Math.round(e.vy / G * FPS); e.y += e.vy / FPS; e.vy -= G / FPS;   // n：まき始めてからの f
    if (n >= 0 && n < Q.gap * Q.shots && n % Q.gap === 0) { const a = -Math.PI / 2 + (A.dice(w, 2 * Q.spread + 1) - Q.spread) * 2 * Math.PI / 256; foeOut(w, e.x, e.y, Math.cos(a) * Q.v, Math.sin(a) * Q.v, Q.dmg, { by: null, art: 'ghpel', lit: 'ghmuz', bl: MANGUN.bl }); }
    if (e.vy < 0 && e.y <= e.base) { A.blastAdd(w, 'ghfire', e.x, e.y); e.hp = 0; } }
  // ID カード：黄色い箱。自機が触れると取る
  const cardStep = (w, s, e) => { if (touched(w, e)) { s.card = 1; e.hp = 0; } };
  // 地図に描かれた壊せる物（原作の係 CBA0）：壊れると、絵が壊れた姿 pic に替わり、床 cut が抜ける。at・size：絵の左上（物の位置から px）と大きさ。hp は耐久。duct：壊れた所が入り口になる（s.ducts に足す）
  const WRECK = { vent: { at: [-41, -41], size: [80, 80], hp: 288, pic: 'ghruin1', duct: 1 }, drum: { at: [-17, -33], size: [32, 40], hp: 96, pic: 'ghruin2', cut: [0, 16] }, tank: { at: [-17, -40], size: [32, 56], hp: 96, pic: 'ghruin3', cut: [0, 16] },
    cask: { at: [-8, -8], size: [16, 16], hp: 128, pic: 'ghruin4' }, chest: { at: [-24, -24], size: [32, 32], hp: 384, pic: 'ghruin5' }, stack: { at: [-24, -24], size: [32, 32], hp: 384, pic: 'ghruin6' },
    // 面 7-1 の油のタンク。silo は、まん中にはさんだ甲板ごと抜ける
    silo: { at: [-40, -72], size: [64, 144], hp: 120, pic: 'ghruin7', cut: [64, 96] }, gauge: { at: [-24, -24], size: [32, 32], hp: 80, pic: 'ghruin8' }, pipe: { at: [-24, -40], size: [32, 64], hp: 40, pic: 'ghruin9' }, vat: { at: [-40, -40], size: [64, 64], hp: 80, pic: 'ghruin10' }, vatfoot: { at: [-40, -24], size: [64, 48], hp: 80, pic: 'ghruin11' },
    // 面 7-3 のイオンノズル：甲板の上の物と、艦の底の物
    noz: { at: [-24, -40], size: [48, 64], hp: 256, pic: 'ghruin12' }, keel: { at: [-24, -40], size: [48, 64], hp: 256, pic: 'ghruin13' },
    gateL: { at: [-40, -56], size: [48, 96], hp: 512, pic: 'ghruin20' }, gateR: { at: [-8, -56], size: [48, 96], hp: 512, pic: 'ghruin21' }, gateB: { at: [-40, -72], size: [48, 128], hp: 512, pic: 'ghruin22' },   // 面 7-8 のゲート：左に口・右に口・いちばん奥の大きい口
    // 面 7-4 の燃える街の、ひびの入った柱と床。床の抜ける所 gap は、絵の左の端から px
    prop: { at: [-8, -24], size: [16, 48], hp: 96, pic: 'ghruin14', cut: [0, 48] }, slab: { at: [-40, -8], size: [64, 16], hp: 96, pic: 'ghruin15', cut: [0, 16], gap: [16, 48] },
    // 監房と廊下を仕切る柱：同じ形の部屋が 2 つある（grate 面 4-3・bars 面 8-1）
    ...Object.fromEntries([['grate', 128], ['bars', 400]].map(([k, hp]) => [k, { at: [-24, -40], size: [32, 80], hp, pic: 'ghruin23', cut: [0, 80], gap: [16, 32], hb: [-8, 16, -40, 80] }])),
    // 面 9-3 の妨害電波の装置：まわりを青い球の光が囲む（測。まん中は物の 32 px 上、半径 104 px）。耐久は原作 512 × 20【案】。hb：当たる箱（読）。絵より小さい
    jam: { at: [-56, -56], size: [112, 96], hp: 1500, pic: 'ghruin24', hb: [-24, 48, -40, 80], beam: { at: [0, -32], r: 104, col: '#0c0c80' } },
    // 面 9-6 の基地の中：道をふさぐ隔壁（たて 3 枚・よこ 2 枚。壁の模様ごとに、壊れた跡の絵が違う）と灯り
    lock1: { at: [-24, -56], size: [48, 96], hp: 1024, pic: 'ghruin25', cut: [16, 80] }, lock2: { at: [-24, -56], size: [48, 96], hp: 1024, pic: 'ghruin26', cut: [16, 80] }, lock3: { at: [-24, -56], size: [48, 96], hp: 1024, pic: 'ghruin27', cut: [16, 80] },
    lid1: { at: [-72, -24], size: [128, 48], hp: 1024, pic: 'ghruin28', cut: [0, 48], gap: [16, 112] }, lid2: { at: [-72, -24], size: [128, 48], hp: 1024, pic: 'ghruin29', cut: [0, 48] }, bulb: { at: [-8, -24], size: [16, 32], hp: 128, pic: 'ghruin30' },
    // 面 10-2 のエンジン（podB 下の口・podT 甲板の丸い口）と、支柱・噴射の台。耐久は原作 4096・2048 の 1/4【案】。丸い口は、壊れると甲板の盛り上がりも消える
    podB: { at: [-40, -40], size: [80, 64], hp: 1024, pic: 'ghruin31', cut: [16, 48], gap: [16, 64] }, podT: { at: [-40, -48], size: [80, 80], hp: 1024, pic: 'ghruin32', cut: [8, 72] }, stayL: { at: [-8, -24], size: [16, 48], hp: 512, pic: 'ghruin33', cut: [0, 48] }, stayR: { at: [-8, -24], size: [16, 48], hp: 512, pic: 'ghruin34', cut: [0, 48] },
    jetT: { at: [-40, -40], size: [64, 64], hp: 512, pic: 'ghruin35' }, jetB: { at: [-40, -24], size: [64, 48], hp: 512, pic: 'ghruin36' }, jetB2: { at: [-40, -24], size: [64, 48], hp: 512, pic: 'ghruin37' }, jetT2: { at: [-40, -40], size: [64, 64], hp: 512, pic: 'ghruin38' },
    // 面 3-5・3-7 の、ひびの入った床。撃つと 1 階ぶん抜ける
    crack: { at: [-24, -8], size: [32, 16], hp: 96, pic: 'ghruin39', cut: [0, 16] },
    // 面 11-4 のコアを囲む腕 4 本：先が折れる（armTL 上の左 … armBR 下の右）。当たりは持たない。耐久は原作 896 の 1/4【案】
    ...Object.fromEntries(['TL', 'TR', 'BL', 'BR'].map((k, i) => ['arm' + k, { at: [-24, -24], size: [48, 32], hp: 224, pic: 'ghruin' + (40 + i) }])),
    pane: { at: [-56, -24], size: [64, 32], hp: 512, pic: 'ghruin16' } };   // pane：面 7-5 の揚陸艇の艦橋の窓。cut：抜ける床の上と下（絵の上の端から px）
  // 揚陸艇（面 7-5）の甲板の砲台。玉のまん中は置き場の 8 px 左・12 px 上。壊すと、台の升 [左, 上, 右, 下] が跡の絵に替わる
  const DECK75 = { ...FLOOR, ...RANK1, beat: 146, v: 3, dmg: 22, hp: 174, out: 37, ball: 0, r: 16, pic: 'ghport' }, TRACE = { at: [-24, -24], size: [32, 32], pic: 'ghruin17' };
  function deckGun(w, s, x, y) { turret(w, s, x - 8, y - 12, Math.PI / 2, DECK75); const l = x + TRACE.at[0], t = y + TRACE.at[1]; Object.assign(w.enemies.at(-1), { fore: 1, onFell: () => s.patch({ cells: [[l, t, l + TRACE.size[0], t + TRACE.size[1]]], pic: 'vx_shot_' + TRACE.pic, at: [l, t] }) }); }
  //  inWall：床や壁になっている物も、その中に入った弾で傷つく（src/sim.js）
  function wreck(w, s, k, x, y) { const Q = WRECK[k], [W, H] = Q.size, l = x + Q.at[0], t = y + Q.at[1]; w.enemies.push(thing(s, null, x, y, { type: 'ghwreck', kind: k, hide: 1, inWall: 1, beam: Q.beam, hb: A.pxBoxes(Q.hb || [Q.at[0], W, Q.at[1], H], PX), ...A.hpOf('g', Q.hp),
    onFell: () => { (s.wrecks ||= {})[k] = (s.wrecks[k] || 0) + 1; s.patch({ ...(Q.cut && { cut: [[l + (Q.gap || [0])[0], t + Q.cut[0], l + (Q.gap || [0, W])[1], t + Q.cut[1]]] }), cells: [[l, t, l + W, t + H]], pic: 'vx_shot_' + Q.pic, at: [l, t] }); A.blastAdd(w, 'ghend', s.X(l + W / 2), s.Y(t + H / 2)); if (Q.duct) (s.ducts ||= []).push([x, y]); } })); }
  // 置いてある物：[何, 横, 縦] を並べた表 posts から、自機が ahead px まで近づいた物を置く（どちら側からでも）。縦にも広い面は、縦の近さの限りも tall に書く
  //  敵の脚本は、原作の置き場の表 BR.posts の、同じ所の行から取る。無ければ種類の mind
  // 自機へ曲がる弾（読。向きを替える係は $C4:FBEE）：1 f に曲がる角 turn。数でなければ、撃つ敵の段ごとの表 SWERVE（$C2:FCC8）。wait 曲がり始めるまでの f、bend 曲がり続ける f（無ければ、いつまでも）、lock 相手へ向き終えた後の速さ（px／f。あれば、そこで曲がるのをやめる）。その後はまっすぐ飛ぶ
  const BRAD = Math.PI / 0x8000, SWERVE = [0x1D0, 0x2C0, 0x380, 0x4C0, 0x620].map(n => n * BRAD);
  const swerve = (e, Q) => ({ pm: 2, turn: Q.turn ?? SWERVE[e.rank || 0], homeAt: Q.wait, homeEnd: Q.wait + (Q.bend ?? Infinity), ...(Q.lock && { lock: Q.lock * VPF }) });
  // 敵の武器の表 Q から、弾を 1 発出す。at：弾の出る所（物の位置から前と上へ px）、pw：威力の種類、art・se：絵と音、kg：反動
  //  まっすぐ出る物：up 上向きの角、v 速さ px／f（並びなら段ごと）。曲がる物は wait があり、上の swerve のとおりに曲がる
  //  山なりの物：go 横の速さ px／f、time 同じ高さへ落ちるまでの f
  function launch(w, e, Q, at = Q.at) { const f = e.face || -1, R = tierOf(w, Q.art, e.rank), v = Q.v && [].concat(Q.v)[Q.v.length ? R : 0], [vx, vy] = Q.time ? [Q.go, A.getG() * Q.time / FPS / 2 / VPF] : [v * Math.cos(Q.up), v * Math.sin(Q.up)];
    foeOut(w, e.x + f * at[0] * PX, e.y + e.cy + at[1] * PX, f * vx, vy, harm(Q.pw, R), { ...BURST, se: Q.se || BURST.se, bl: Q.bl || BURST.bl, art: Q.art, by: e, lit: 'ghmuz', kg: Q.kg, ...(Q.time && { grav: 1, life: 8 }), ...(Q.wait !== undefined && swerve(e, Q)) }); }
  // 面 3-1 の背の低い砲撃機（実）：狙わず、いつも同じ山なりに撃つ
  const LOW = { at: [-8, 3], go: 1.62, time: 57, pw: 'burst', art: 'ghkeg', kg: 4 };
  const lowFire = (w, e) => launch(w, e, LOW, (e.gun || LOW).at);
  // 面 4-2 のミサイルの機体（実）：筒から斜め上へ放し、同じ速さのまま自機へ曲がっていく
  const TUBE = { at: [9, 21], up: 35 * Math.PI / 180, v: 2, wait: 0, bend: 96, pw: 'heavy', art: 'ghtubm', se: '2a', kg: 12 };
  // 4 本足の機体の誘導弾：背から上へ 1 発ずつ放ち、すぐ自機へ曲がり始める（読 $C4:4A55・$C1:E44E）。跳んでいる間に 3〜4 発続く（測。romtools/scratch/verify/ghbridge.py）
  const SPRAY = { at: [-10, 28], up: 95 * Math.PI / 180, v: 2, wait: 0, bend: 120, pw: 'mid', art: 'ghfmis', se: '2a', kg: 12 };
  function podFire(w, e, k) { return k ? launch(w, e, SPRAY) : fire(w, e); }
  const tubFire = (w, e) => launch(w, e, TUBE);
  // 面 6-3 の肩にロケット砲の機体（実）：主の銃は水平に撃ち、副のロケット弾は、向いている方の 45° 上へまっすぐ飛ぶ
  //  second：主の銃と、副の武器の表を合わせた、撃つ係
  const ROCKET = { at: [-4, 16], up: Math.PI / 4, v: 6, pw: 'heavy', art: 'ghrocket', se: '2a', kg: 12 };
  const SHOULDER = { at: [21, 27], up: 0, v: 3, pw: 'mid', art: 'ghspit', se: BURST.se, kg: 4 };   // 面 9-4 の背の砲（実）：主の銃とは別の間で、水平に撃つ
  // 迷彩の機体の副（読・測）：背の筒から山なりに撃つ。係は砲撃機と同じ（$C1:D83C）
  const PACK = { ...LOW, at: [-14, 19] };
  // 無人機の副（読・測。係 $C1:E320）：背から斜め上へ放し、回る弾が自機へ曲がっていく
  const DRONE = { ...SPIT, at: [-6, 30], up: Math.PI / 4, turn: 0x3C0 * BRAD, wait: 10, bend: 120, kg: 4 };
  const second = Q => Object.assign((w, e, k) => (k ? launch(w, e, Q) : fire(w, e)), { at: Q.at });
  // 床のミサイルの台（面 9-6 の BA0D。実）：置かれて wait f で開いてせり上がり、beat f おきに、自機のいる側へミサイルを水平に撃つ。ミサイルは home のとおりに自機へ曲がる。open：開き始めてから絵が替わる f、at：弾の出る所（物の位置から前と上へ px）、shut・up：当たる箱（閉じた時・せり上がった時）
  const PAD96 = { wait: 128, first: 74, beat: 104, load: 52, hp: 1280, sole: 1, open: [0, 4, 10, 16, 22, 28, 33, 38, 42, 46, 50, 54, 57, 62, 72], at: [15, 16], v: 2, home: { wait: 16 }, kg: 12, shut: [-16, 32, -10, 11], up: [-24, 48, -36, 37] };
  const padStep = (w, s, e) => { const Q = PAD96, t = e.t - Q.wait, f = w.m.x < e.x ? -1 : 1, n = t - Q.first; if (t < 0) return; if (n < 0) e.fr = Q.open.findLastIndex(q => q <= t); else e.fr = Q.open.length - (n % Q.beat < Q.load ? 2 : 1); if (e.fr > 4) e.hb = e.tall; e.face = f; if (n < 0 || n % Q.beat || !inShot(s, e)) return;
    foeOut(w, e.x + f * Q.at[0] * PX, e.y + Q.at[1] * PX, f * Q.v, 0, harm('heavy', tierOf(w, 'ghfmis')), { ...BURST, se: '2a', art: 'ghfmis', by: e, lit: 'ghmuz', kg: Q.kg, ...swerve(e, Q.home) }); };
  const KINDS = { schv: { pilot: mindPilot, step: mindStep }, rok: { shoot: second(ROCKET) }, csr: { shoot: second(SHOULDER) }, jun: { shoot: second(PACK) }, uni: { shoot: second(DRONE) }, kel: { shoot: lowFire }, bom: { step: bombStep }, low: { shoot: lowFire }, how: { shoot: lowFire }, tub: { shoot: tubFire }, big: { shoot: bigFire, step: bigStep, gun: BIG.gun }, can: CANNON, por: { step: porterStep } }, NEAR = [24, 48];   // KINDS：種類ごとの銃と係。NEAR：同じ所とみなす横・縦の幅 px
  const trapRank = (s, x, y) => ((BR.traps[s.name] || []).find(([px, py]) => Math.abs(px - x) < NEAR[0] && Math.abs(py - y) < NEAR[1]) || [])[5] ?? s.tier;   // しかけた物の強さの段は、原作の置き場の行から
  const script = (s, def, x, y) => { const q = (BR.posts[s.name] || []).find(([px, py, d]) => d === def && Math.abs(px - x) < NEAR[0] && Math.abs(py - y) < NEAR[1]); return q ? { mind: q[3], rank: q[4] } : {}; };
  const foe = k => (w, s, x, y) => w.enemies.push(unit(s, k, x, { ...script(s, UNIT[k].def, x, y), face: -1, y: ground(s, x, y) }));
  const POST = { rise: (w, s, x, y) => { turret(w, s, x, y - RISE.from, Math.PI / 2, RISE); w.enemies.at(-1).sill = s.Y(y - RISE.sill); }, deck: deckGun, slim, pad: (w, s, x, y) => w.enemies.push(thing(s, 'ghpad', x, y, { y: ground(s, x, y) + PAD96.sole * PX, step: padStep, rank: s.tier, hb: A.pxBoxes(PAD96.shut, PX), tall: A.pxBoxes(PAD96.up, PX), ...A.hpOf('g', PAD96.hp) })), gdn: (w, s, x, y) => ally(w, s, x, ground(s, x, y), 'C9EC'), rok: foe('rok'), kel: foe('kel'), csr: foe('csr'), hov: foe('hov'), jun: foe('jun'), chop: (w, s, x, y) => chop(w, s, x, y), how: foe('how'), stal: (w, s, x, y) => turret(w, s, x, y, -Math.PI / 2, STAL), stal2: (w, s, x, y) => turret(w, s, x, y, -Math.PI / 2, STAL2), gru: foe('gru'), raid: foe('raid'), brd: foe('brd'), tub: foe('tub'), apc: (w, s, x, y) => w.enemies.push(apc(s, x, y, script(s, 'B5EE', x, y))), bug: (w, s, x, y) => w.enemies.push(bug(s, x, y, script(s, 'B81C', x, y))), ldr: foe('ldr'), can: foe('can'), hop: foe('hop'), aeg: foe('aeg'), quad: (w, s, x, y) => w.enemies.push(quad(s, x, y, script(s, 'B144', x, y))), big: foe('big'), div: foe('div'),
    roof: (w, s, x, y) => turret(w, s, x, y, -Math.PI / 2), floor: (w, s, x, y) => turret(w, s, x, y, Math.PI / 2, FLOOR), roof1: (w, s, x, y) => turret(w, s, x, y, -Math.PI / 2, { ...TUR, ...RANK1 }), floor1: (w, s, x, y) => turret(w, s, x, y, Math.PI / 2, { ...FLOOR, ...RANK1 }), roof3: (w, s, x, y) => turret(w, s, x, y, -Math.PI / 2, { ...TUR, ...RANK3 }), floor3: (w, s, x, y) => turret(w, s, x, y, Math.PI / 2, { ...FLOOR, ...RANK3 }), bike: (w, s, x, y) => w.enemies.push(bike(s, x, y, script(s, 'B7D0', x, y))), man: (w, s, x, y) => w.enemies.push(man(s, x, y)), gue: (w, s, x, y) => w.enemies.push(man(s, x, y, 'gue')), gua: (w, s, x, y) => w.enemies.push(man(s, x, y, 'gua', script(s, MEN.gua.def, x, y))), sen: (w, s, x, y) => w.enemies.push(man(s, x, y, 'sen')),
    prong: (w, s, x, y) => turret(w, s, x, y, Math.PI, PRONG), mine: (w, s, x, y) => w.enemies.push(mine(s, x, y)), pop: (w, s, x, y) => w.enemies.push(thing(s, 'ghleap', x, y, { step: popStep })),
    bore: (w, s, x, y) => turret(w, s, x, y, Math.PI, { ...TUR, ...RANK1 }), stub: (w, s, x, y) => turret(w, s, x, y, Math.PI / 2, STAL), sock: (w, s, x, y, way) => { const def = 'B85A', rank = trapRank(s, x, y); turret(w, s, x, y, way < 0 ? Math.PI : 0, { ...SOCKET, rank, v: SPIT.v[s.tier], dmg: harm(SPIT.pw, s.tier), hp: tough({ def, rank }) }); }, ...Object.fromEntries(Object.keys(WRECK).map(k => [k, (w, s, x, y) => wreck(w, s, k, x, y)])),
    sprout: (w, s, x, y) => nest(w, s, 'ghroof', x, y, Math.PI / 2, { over: 1 }), hang: (w, s, x, y) => nest(w, s, 'ghroof', x, y, -Math.PI / 2), wall: (w, s, x, y, way) => nest(w, s, 'ghwall', x, y, way < 0 ? Math.PI : 0, { face: way }),
    torch: (w, s, x, y, dir) => w.enemies.push(thing(s, 'ghflam', x, y, { ally: 1, thru: 1, hide: 1, hb: [], step: torchStep, aim: (64 - dir) * 2 * Math.PI / 256 })), id: (w, s, x, y) => crate(w, s, 'ghcase2', x, y, () => w.enemies.push(thing(s, 'ghcard', x, y, { ally: 1, thru: 1, step: cardStep }))) };
  // 箱の品（$C1:8FA2・$C0:6BB9）：箱が壊れると pop m/s で上がって落ち、触れると取る。箱の置き場と中身は、原作の表 BR.boxes の行 [横, 縦, 何, 量]
  //  修理キットと特殊武器の弾は、最大の 1/4 × (量 ＋ 1) を足す（読 $C0:6BC7・6C0B）。特殊武器を持たない時と機体を降りている時、弾は取れずに残る。武器と盾は、その任務の間だけ持ち物に加わる（同じ任務の次の場面へも持って行く。sim.js の ghEquip）【案】。道具は、取るとその場で使う【案】（原作は持ち帰って、後で選んで使う）。お金・人の武器・機体の部品は、店と育成を作らない（K の決定）ので、箱から出さない
  const PRIZE = { pop: 7.6, up: 4, part: ['4 分の 1', '半分', '4 分の 3', '全部'] };
  const some = (now, max, n) => Math.min(max, now + max * (n + 1) / 4);
  //  武器の品の番号 5 つごとの種類（$C7:8B58 の並び。romtools/gunhazard_shop.py items）。段は番号の余り。空きは、機体の武器でない物（人の拳銃・手榴弾）
  const ARMS = ['vg', 'sg', 'lg', 'ng', '', '', 'ho', 'po', 'bz', 'dc', 'dr', 'gr', 'bn', 'up', 'rp', 'sp', 'mi', 'fb', 'sk', 'pz', 'hn', 'pl'], armOf = n => ARMS[n / 5 | 0] && ARMS[n / 5 | 0] + (n % 5 + 1);
  const SHIELDS = [10, 4];   // 部品の番号のうち、盾の始めと数（SHD-01〜04）
  const armName = id => { const Q = A.GHSHIELD[id] || A.GHPLATE[id]; if (Q) return Q.name; const [W, L] = A.ghWpn(id); return `${W.name} ${L + 1}`; };
  function equip(w, m, id) { const name = armName(id); if (A.ghEquip(m, id)) { w.carry.found.push(id); return `${name}を手に入れた`; }
    const k = m.wv.slots.findIndex(q => q.slice(0, 2) === id.slice(0, 2)); if (k < 0) return null; const [Q, L] = A.ghWpn(m.wv.slots[k]); m.wv.ws[k].n = Q.mag[L]; return `${Q.name}の弾を、全部補った`; }
  //  道具（読 $C0:6DDC〜6F38）：修理は 320・640・1280・2560・5120、噴射と弾幕は 720 f、照準は 5400 f。原作の 8 は 12 秒の間、噴射が尽きない。10 は 12 秒の間、受ける傷を半分にする：ここでは名前のとおり、誘導弾が自機を見失う【案】。0・1 は人の手当てで、機体に乗っている時は取れずに残る。CARD 番から後は、下の boxes
  //  弾を足す枠 [枠, 武器, 段]：選んでいる特殊武器。弾の要らない武器なら取れない（読 $C0:6C28・6F1A）
  const refill = m => { const [i] = A.subSlots(m.wv), [Q, L] = i === undefined ? [] : A.ghWpn(m.wv.slots[i]); return Q && Q.mag[L] < Infinity ? [i, Q, L] : null; };
  const mend = (hp, name) => (w, m) => { m.hp = Math.min(m.hpMax, m.hp + A.ghHp(w, hp)); return `${name}で、機体を直した`; }, HURT = [200, 800];
  const TOOL = { ...Object.fromEntries([320, 640, 1280, 2560, 5120].map((hp, i) => [2 + i, mend(hp, `修理材 ${i + 1}`)])),
    7: (w, m) => { const q = refill(m); if (!q) return null; const [i, Q, L] = q; m.wv.ws[i].n = Q.mag[L]; return `${Q.name}の弾を、全部補った`; },
    8: (w, m) => { m.spare = 12; return '予備の推進剤（12 秒ぶん）'; }, 9: (w, m) => { m.auto = 90; return '照準の補助が入った（90 秒）'; }, 10: (w, m) => { m.chaff = 12; return 'チャフをまいた。12 秒の間、誘導弾が自機を見失う'; } };
  const WORTH = { 0: () => 1, 1: () => 1, 2: () => 1, 3: armOf, 4: n => n >= SHIELDS[0] && n < SHIELDS[0] + SHIELDS[1] };   // 箱から出す品か
  //  種類ごとの働き：取れなければ null、取れたら会話の文（無ければ空）
  const TAKE = {
    1(m, n, w) { if (n < HURT.length) { if (!m.P.man) return null; m.hp = Math.min(m.hpMax, m.hp + A.ghHp(w, HURT[n])); return '手当てをした'; } const use = TOOL[n]; return !use ? '' : m.P.man || m.wv.kit !== 'g' ? null : use(w, m); },
    3: (m, n, w) => m.P.man || m.wv.kit !== 'g' ? null : equip(w, m, armOf(n)),
    4: (m, n, w) => m.P.man || m.wv.kit !== 'g' ? null : equip(w, m, 'sh' + (n - SHIELDS[0] + 1)),
    0(m, n) { m.hp = some(m.hp, m.hpMax, n); return `修理キットで、耐久の${PRIZE.part[n]}を直した`; },
    2(m, n) { if (m.wv.kit !== 'g') return null;
      const q = refill(m); if (!q) return null;
      const [i, Q, L] = q, a = m.wv.ws[i]; a.n = Math.ceil(some(a.n, Q.mag[L], n)); return `${Q.name}の弾を、${PRIZE.part[n]}補った`;
    },
  };
  function prize(w, s, x, y, kind, n) { const e = thing(s, 'ghitem', x, y - PRIZE.up, { ally: 1, thru: 1, fr: kind, vy: PRIZE.pop, kind, n, step: prizeStep }); e.low = e.y; w.enemies.push(e); }
  function prizeStep(w, s, e) { e.vy -= A.getG() / FPS; e.y = Math.max(e.low, e.y + e.vy / FPS); if (e.y === e.low) e.vy = 0; if (e.vy > 0 || !touched(w, e)) return;
    const take = TAKE[e.kind], text = take ? take(w.m, e.n, w) : ''; if (text === null) return;
    e.hp = 0; A.seOut(w.m, e.kind === 0 || e.kind === 2 ? '0a' : '0b'); if (text) say(s, [], text, 3); }
  for (const k in CRATE) POST[k] = (w, s, x, y) => crate(w, s, k, x, y);
  // 面の始めに、原作の表 BR.boxes の箱を全部置く。道具の CARD 番から後（暗視装置と ID カード）の箱は、面の段取りが置いて、中身も扱う（POST の id）
  const CARD = 14;
  function boxes(w, s) { for (const [x, y, kind, n] of BR.boxes[s.name] || []) if (kind !== 1 || n < CARD)
    crate(w, s, 'ghcase2', x, y - 1, WORTH[kind] && WORTH[kind](n) && (() => prize(w, s, x, y - 1, kind, n))); }
  function posts(w, s, Q) { const x0 = s.mx(w.m.x), y0 = s.my(w.m.y); s.todo = (s.todo || Q.posts.map(at => ({ at }))).filter(q => { const [k, x, y, way] = q.at; if (Math.abs(x - x0) >= Q.ahead || Q.tall && Math.abs(y - y0) >= Q.tall) return true;
    const n = w.enemies.length; POST[k](w, s, x, y, way); for (const e of w.enemies.slice(n)) { e.post = k; if (q.mind) wakes(s, Object.assign(e, { mind: q.mind, hp: q.hp }), x); } }); }
  const aboard = (w, s) => ({ x: s.X((OUTER.sill[0] + OUTER.sill[1]) / 2), y: s.Y(OUTER.sill[2]) });
  const OUT = { ph: 'climb', van: null,
    first(w, s) { const Q = OUTER, [l, r, y] = Q.sill; s.lim[0] = s.bound[0] = Q.left; s.lim[1] = s.bound[1] = Q.end + VW; s.put([s.X(l), s.X(r), s.Y(y), s.Y(y + 4), 1]);
      w.enemies.push({ type: 'ghship', pic: 'ghship', ly: 1, ext: true, ally: 1, thru: 1, fr: 0, face: -1, vx: 0, vy: 0, x: s.X(Q.ship[0]), y: s.Y(Q.ship[1]), hb: [], tb: [], ...A.hpOf('g', 1) });
      s.bren = RD.member(w, 'bren', s.X(Q.bren), ground(s, Q.bren, 336 - INDOOR), { pilot: leadPilot, after: { quiet: 1, go: (w2, e) => { e.hurt = e.thru = 1; } } }); },
    goal: { climb: ['外壁を右へ進み、輸送機へ向かう', aboard], ship: ['輸送機の扉に飛び乗る', aboard] },
    steps: {
      climb(w, s) { posts(w, s, OUTER); waves(w, s); if (s.camL >= OUTER.end - 1) s.ph = 'ship'; },
      ship(w, s) { waves(w, s); const [l, r, y] = OUTER.sill, x = s.mx(w.m.x); if (Math.abs(x - (l + r) / 2) > OUTER.reach || s.my(A.footAt(w.m)) > y + 4) return; say(s, 'board', 'ブレンダ：これでこの国から脱出よ！　さあ、あなたも乗って！', 6); s.ph = 'board'; },
      board(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 2-1（サンクトリヒの政府軍本部）：丘から味方の基地へ入り、入口で名乗り、司令部でランドルフから任務を受ける。直後のゲリラの奇襲を退けると終わる
  //  left：画面の左端が始まる所。gate・rand・clark 門番・ランドルフ・クラークの [横, 縦]、near 門番が呼び止める間 px、meet 自機がここへ来ると司令部の会話。view 司令部で画面の左端が動ける幅。ally 味方の機体の [横, 縦]、door 2 人が駆けこむ扉の横
  //  raid：奇襲（種類・間・数は、原作の湧く敵の表）。over 倒し終えてから会話まで f
  const HQ = { left: 515, gate: [1672, 247], near: 49, meet: 2600, rand: [2616, 359], clark: [2648, 359], view: [2352, 2496], door: 2672, ally: [[1608, 285], [1864, 317], [2104, 317], [2296, 205]],
    raid: { over: 180 } };
  const HEADQ = { ph: 'road', van: null,
    first(w, s) { s.lim[0] = s.bound[0] = HQ.left; s.lim[1] = s.bound[1] = HQ.view[1] + VW; s.rain = { pic: 'ghray', pace: [1 / 2, 1 / 16] }; for (const [x, y] of HQ.ally) w.enemies.push(unit(s, 'leros', x, { pilot: () => stand, face: -1, thru: 1, y: ground(s, x, y) }));
      s.rand = stroll(s, 'ghrand', ...HQ.rand); s.clark = stroll(s, 'ghsol', ...HQ.clark); w.enemies.push(stroll(s, 'ghsol', ...HQ.gate), s.rand, s.clark); say(s, 'start', '（通信）もう少し行った所に司令部がある'); },
    goal: { road: ['右へ進み、司令部へ向かう', HQ.meet], gate: ['右へ進み、司令部へ向かう', HQ.meet], hq: ['司令部のランドルフに会う', HQ.rand[0]], raid: ['奇襲してきた敵を倒す', nearest] },
    steps: {
      road(w, s) { if (s.mx(w.m.x) < HQ.gate[0] - HQ.near || !quiet(s)) return; say(s, 'gate', '兵士：止まれ！　……協会の方ですか、失礼しました。ランドルフ少佐がこの先でお待ちです', 6); s.ph = 'gate'; },
      gate(w, s) { if (s.camL < HQ.view[0] - 1) return; s.lim[0] = s.bound[0] = HQ.view[0]; s.ph = 'hq'; },
      hq(w, s) { if (s.mx(w.m.x) < HQ.meet || !quiet(s)) return; s.song = { no: '2C' }; say(s, 'brief', 'ランドルフ：ゲリラの基地を探し出し、撃破してもらいたい', 6); s.ph = 'brief'; },
      brief(w, s) { if (!quiet(s)) return; s.song = { no: '4B' }; say(s, 'raid', '兵士：反政府ゲリラの奇襲だ！'); s.ph = 'raid'; },
      raid(w, s) { const over = raided(w, s); if (quiet(s)) for (const e of [s.rand, s.clark]) { e.to = HQ.door; if (arrived(s, e)) e.hp = 0; } if (!over) return; s.wave = HQ.raid.over; s.ph = 'won'; },
      won(w, s) { if (s.wave-- > 0) return; say(s, 'end', 'アルベルト：もう大丈夫だ！　ゲリラを撃退したぞ！'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 2-4（オステン村）：村の入口で機体を降り、村人に話を聞いて歩く。村はずれでゲリラが毒ガスの容器を開けるので、村を駆け戻って機体に乗り、残ったゲリラを倒す
  //  stop：村人の前で、画面の左端が止まる所。gate：機体で入れるのは、画面の右の端がここまで。shy 機体に驚く村人 [横, 縦]、meet 降りた人に話しかける所。near：話の始まる間 px。folk：村人 [横, 縦, 歩く幅, 会話]。会話の無い村人は、幅の間を行き来する
  //  edge：村はずれで画面の左端が止まる所。pod・foe 容器とゲリラの [横, 縦]。sick：倒れた村人の声がする所、flee：危険を知らせる所（自機の横）
  //  gas：px／f・px は実測。先の線は、人の耐久が減り始める所と、村人が倒れる所で合わせた（どちらも同じ線）。hurt：人の耐久がこの f に 1 ずつ減る【案】。原作は 8 f で、噴射し続けてガスの上を飛び越せる。試作の人は短くしか飛べず、走って戻るので、濃さを 1/4 にした
  const VIL = { left: 515, gate: 1168, shy: [[840, 295], [1080, 359]], meet: 1118, near: 45, stop: [672, 912], edge: 3072, pod: [3240, 351], foe: [3272, 343], flee: 2960, sick: [2999, 2562], pace: 0.9, rest: 130, fall: 40, hurt: 32,
    folk: [[1480, 279, 0, 'cap'], [1736, 359, 66], [1928, 359, 18], [1992, 359, 0, 'base'], [2200, 279, 18], [2376, 279, 0, 'old'], [2488, 279, 18], [2664, 311, 66], [2752, 343, 0, 'army'], [2870, 311, 18], [3002, 359, 0, 'warn']],
    gas: { pic: 'ghgas', from: 3240 + 256, x: 3165, to: 705, v: 0.5625, top: 232, low: 367, per: 160, edge: [16, 15, 13, 8, 5, 5, 2, 0, -3, -8, -12, -16, -20, -20, -20, -20, -20] },
    raid: { view: [894, 1503], over: 120 } };
  // 村人：坂も床に沿って歩く。ガスを吸うと倒れる、うずくまって苦しむ
  function folkStep(w, s, e) { if (FL.inGas(s, e.x, e.y)) e.down = (e.down || 0) + 1; if (e.down) { e.fr = e.down < VIL.fall ? posed(e, 'hurl') : posed(e, 'act', e.down - VIL.fall); e.down++; return; }
    if (e.span && arrived(s, e) && ++e.idle > VIL.rest) { e.idle = 0; e.to = e.to === e.home ? e.home - e.span : e.home; } strollStep(w, s, e); e.y = A.groundAt(e.x, e.y + (MAN.step - MAN.h) * PX) + MAN.h * PX; }
  const folk = (s, x, y, span = 0) => stroll(s, 'ghvil', x, y, { step: folkStep, pace: VIL.pace, home: x, span, idle: 0 });
  const heard = (w, s, x) => Math.abs(s.mx(w.m.x) - x) < VIL.near && quiet(s);   // 話しかける間に入ったか
  function breathe(w, s) { if (w.m.crew && s.f % VIL.hurt === 0 && FL.inGas(s, w.m.x, w.m.y)) A.hurt(w, 1); }
  const podStep = (w, s, e) => { if (e.open) e.fr = Math.min(4, 1 + (e.open++ >> 3)); };
  const OSTEN = { roof: 112, ph: 'road', van: null,
    first(w, s) { const Q = VIL; s.lim[0] = s.bound[0] = Q.left; s.lim[1] = s.bound[1] = Q.gate; s.told = []; s.shy = Q.shy.map(p => folk(s, ...p)); s.folk = Q.folk.map(p => folk(s, ...p)); w.enemies.push(...s.shy, ...s.folk); say(s, 'start', 'アルベルト：前方に村落を確認した'); },
    goal: { road: ['右へ進み、村へ向かう', VIL.meet], scare: ['右へ進み、村へ向かう', VIL.meet], ask: '村人に話を聞く', walk: ['村人に話を聞きながら、右へ進む', VIL.pod[0]], edge: ['村はずれのゲリラを確かめる', VIL.foe[0]], gas: ['左へ戻り、機体に乗る', (w, s) => s.mech], raid: ['ゲリラを倒す', nearest] },
    steps: {
      road(w, s) { if (!quiet(s) || !pan(s, VIL.stop[0])) return; say(s, 'scare', '村人：うわ！　命だけは、おたすけを'); s.ph = 'scare'; },   // 画面が村人の前で止まってから、話が始まる（読 $C4:5C95）
      scare(w, s) { const [a] = s.shy; if (!quiet(s)) return; a.to = VIL.left - 20; if (!s.pan) s.lim[1] = s.bound[1] = VIL.gate; if (!pan(s, VIL.stop[1])) return; say(s, 'down', 'アルベルト：このままでは、話も聞けないな。機体から降りて行くとしよう'); s.ph = 'down'; },
      down(w, s) { if (quiet(s) && (w.m.crew || (s.mech = RD.alight(w)))) s.ph = 'off'; },   // 立ち止まるのを待って降りる
      off(w, s) { const e = s.shy[1]; e.to = s.mx(w.m.x) - VIL.near * Math.sign(s.mx(w.m.x) - s.mx(e.x)); if (!arrived(s, e)) return; e.face = Math.sign(w.m.x - e.x); say(s, 'osten', '村人：ここはオステン村だ。みんなに、なんでも聞いとくれ', 6); s.ph = 'ask'; },
      ask(w, s) { if (!quiet(s)) return; s.lim[1] = s.bound[1] = s.W; s.ph = 'walk'; },
      walk(w, s) { if (!s.pan) s.lim[1] = s.bound[1] = w.m.crew ? s.W : VIL.gate;   // 機体のままでは、村へ入らない
        const q = VIL.folk.find(p => p[3] && !s.told.includes(p[3]) && heard(w, s, p[0])); if (q) { s.told.push(q[3]); say(s, q[3], q[3] === 'warn' ? '村人：ゲリラが村はずれに現れたんだ！' : '村人：ゲリラは、森の中の基地で何かを作っているらしい'); }
        if (!pan(s, VIL.edge)) return; s.pod = stroll(s, 'ghpod', ...VIL.pod, { step: podStep }); s.foe = unit(s, 'raid', VIL.foe[0], { pilot: (w2, e) => e.pad || stand, y: ground(s, VIL.foe[0], VIL.foe[1]), face: -1, hard: 1, thru: 1 }); w.enemies.push(s.pod, s.foe); s.ph = 'edge'; },
      edge(w, s) { if (!quiet(s)) return; s.song = { no: '4B' }; say(s, 'pod', 'ゲリラ兵：じゃまな村人といっしょに、きさまも始末してやる！', 6); s.ph = 'pod'; },
      pod(w, s) { if (!quiet(s)) return; s.foe.pad = run(1); s.pod.open = 1; s.gas = { ...VIL.gas }; s.lim[0] = s.bound[0] = VIL.left; s.cry = 0; s.ph = 'gas'; },
      gas(w, s) { breathe(w, s); if (A.awayGone(w, s.foe)) s.foe.hp = 0; const x = s.mx(w.m.x), S = VIL.sick, id = s.cry < S.length + 1 ? [[S[0], 'sick'], [VIL.flee, 'flee'], [S[1], 'sick']][s.cry] : null;
        if (id && x < id[0] && quiet(s)) { s.cry++; say(s, id[1], id[1] === 'flee' ? 'アルベルト：みんな！　ここは危険だ！　村の外まで逃げるんだ！' : '村人：く……苦しい……'); }
        if (!(s.mech.hp > 0)) s.lost = '機体を壊された'; if (w.m.crew) return; s.foe.hp = 0; [s.lim[0], s.lim[1]] = [VIL.raid.view[0], VIL.raid.view[1] + VW]; s.bound = [...s.lim]; say(s, 'raid', 'アルベルト：ゲリラのやつらめ、許さん！'); s.ph = 'raid'; },
      raid(w, s) { breathe(w, s); if (!raided(w, s)) return; s.wave = VIL.raid.over; s.ph = 'won'; },
      won(w, s) { if (s.wave-- > 0) return; s.gas.off = 1; s.song = { no: '25' }; say(s, 'won', 'アルベルト：みんな……しっかりするんだ！'); s.ph = 'clear'; },
      clear(w, s) { if (!quiet(s) || s.gas.n > 0 || A.inAir(w.m)) return; s.man = folk(s, Math.round(s.camL) - 16, s.my(A.footAt(w.m)) - MAN.h); w.enemies.push(s.man); s.ph = 'come'; },
      come(w, s) { s.man.to = s.mx(w.m.x) - VIL.near; if (!arrived(s, s.man)) return; say(s, 'end', '村人：北の森で、ゲリラのヴァンツァーを見た', 6); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 2-7（エレヌの丘）：丘を右へ越える。道の途中で待つ敵と、左右から 1 機ずつ来る奇襲。丘を下りた所で隊長機が道をふさぐので、倒して右の端から出る
  //  posts・ahead は 1-5c と同じ形。湧く敵は、隊長機と向き合う間だけ来ない。gate：画面の左端がここで止まり、隊長機との戦いになる。out：自機がここへ来ると面を出る
  const PASS = { left: 530, gate: 3505, out: 4050, ahead: 242, posts: [['gru', 1384, 454], ['gru', 1960, 550], ['gru', 2424, 534], ['gru', 2808, 461], ['gru', 3032, 477], ['ldr', 3784, 606]].map(([k, x, y]) => [k, x, y - INDOOR]) };
  const ELENE = { ph: 'climb', van: null,
    first(w, s) { s.lim[0] = s.bound[0] = PASS.left; say(s, 'start', 'ブレンダ：倒せば倒すほど、お金がもらえるわ。がんばってね！'); },
    goal: { climb: ['右へ進み、丘を越える', PASS.gate], meet: ['隊長機を倒す', (w, s) => s.ldr], boss: ['隊長機を倒す', (w, s) => s.ldr], out: ['右の端から、森へ向かう', PASS.out] },
    steps: {
      climb(w, s) { posts(w, s, PASS); waves(w, s); const e = w.enemies.find(q => q.type === 'ghldr'); if (e && !s.ldr) { s.ldr = e; e.hard = 1; }
        if (!pan(s, PASS.gate) || !s.ldr) return; s.song = { no: '09' }; say(s, 'boss', '兵士：ここは通さん！'); s.ph = 'meet'; },
      meet(w, s) { if (!quiet(s)) return; s.ldr.hard = 0; s.ph = 'boss'; },
      boss(w, s) { if (s.ldr.hp > 0) return; say(s, 'end', '兵士：ば……ばかな……'); s.lim[1] = s.bound[1] = s.W; s.ph = 'out'; },
      out(w, s) { waves(w, s); if (s.mx(w.m.x) > PASS.out && quiet(s)) s.clear = true; } } };
  // 面 2-2（アルペンヌ）：雨の森。墜ちた輸送機の所で化学兵器のポッドを 2 つ見つけ、奪いに来るゲリラから守る
  //  stop：画面の左端が止まる所。lead px 手前で止まってポッドに気づき、寄りきると中身が分かる（読 $C4:5C31・5C4B）。pods：[横, 縦]。view：画面の左端が動ける幅。out：運び屋がここまで運ぶと、ポッドは奪われる。talk：敵が出始めてから会話まで f
  //  奪われた数で、終わりの会話だけが替わる（読 $C4:5C69 からの段に失敗は無い）
  const ALPS = { view: [515, 5629], stop: 1728, lead: 160, pods: [[1784, 383], [1864, 383]], out: 5745, talk: 600, over: 50 };
  // ポッド：half 底まで px。背に載せて運ぶ間は by の機体に付き、機体が壊れると、その勢いのまま落ちて、滑って止まる（grip 床との摩擦の割合。ぬかるんだ土に食いこむとみて 1【案】。原作は重力が強く描かれていて、約 45 px で止まる。ここは 1 G なので、もっと滑る）
  const POD = { half: 17, reach: 14, load: 40, back: [16, 16], grip: 1 };
  function freightStep(w, s, e) { const q = e.by; if (q && q.hp > 0) { const k = e.load = Math.min(1, e.load + 1 / POD.load), [bx, by] = POD.back; e.x = e.from[0] * (1 - k) + (q.x - q.face * bx * PX) * k; e.y = e.from[1] * (1 - k) + (q.y + q.cy + by * PX) * k; if (s.mx(q.x) > ALPS.out) { s.gone++; e.hp = q.hp = 0; } return; }
    if (q) { e.vx = q.w.m.vx / FPS; e.vy = q.w.m.vy / FPS; e.by = null; }
    const g = A.getG() / FPS ** 2, at = x => A.groundAt(x, e.y) + POD.half * PX, y = at(e.x), d = Math.sign(e.vx), up = d ? (at(e.x + d * 4 * PX) - y) / (4 * PX) : 0; e.x += e.vx; e.vy -= g; e.y += e.vy; if (e.y > y) return; e.y = y; e.vy = 0; e.vx = d * Math.max(0, Math.abs(e.vx) - (POD.grip + A.clamp(up, -1, 1)) * g); }
  // 運び屋：撃たずに、いちばん近いポッドへ走り、背に載せて右へ逃げる。走り方と壁の越え方は行動の脚本
  const nearPod = (s, x) => s.pods.filter(p => p.hp > 0).sort((a, b) => !!a.by - !!b.by || Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  function porterStep(w, s, e) { const p = e.pod || nearPod(s, e.x), x = !p ? e.x : e.pod ? s.X(s.W) : p.x; e.br.goal = s.mx(x) - s.camL; mindStep(w, s, e); if (!p || e.pod && p.load < 1) e.pad = stand;   // 行き先（脚本の goal）は、ポッドか、載せた後は右の端
    if (e.pod || !p || p.by || p.vx || p.vy || !e.w || A.inAir(e.w.m) || Math.abs(p.x - e.x) > POD.reach * PX) return; Object.assign(p, { by: e, load: 0, from: [p.x, p.y] }); e.pod = p; A.seOut(w.m, '77'); }
  const ALPEN = { ph: 'road', van: null,
    first(w, s) { s.lim[0] = s.bound[0] = ALPS.view[0]; s.lim[1] = s.bound[1] = ALPS.view[1] + VW; s.rain = { pic: 'ghrain', step: [66, -4] }; s.gone = 0; s.pods = ALPS.pods.map(p => stroll(s, 'ghpod', ...p, { step: freightStep })); w.enemies.push(...s.pods); },
    goal: { road: ['右へ進み、墜ちた輸送機を探す', ALPS.stop], find: ['輸送機のポッドに近づく', ALPS.pods[0][0]], raid: ['ポッドを守り、ゲリラを倒す', nearest] },
    steps: {
      road(w, s) { if (s.camL < ALPS.stop - ALPS.lead) return; s.song = { no: '20' }; say(s, 'find', 'アルベルト：輸送機を発見した！　中にポッドがあるぞ'); s.ph = 'find'; },
      find(w, s) { if (!pan(s, ALPS.stop, ALPS.lead)) return; say(s, 'pod', 'アルベルト：これは、化学兵器のポッドだ！'); s.ph = 'pod'; },
      pod(w, s) { if (!quiet(s)) return; sight(s, ALPS.view); s.told = ALPS.talk; s.ph = 'raid'; },
      raid(w, s) { if (!--s.told) { s.song = { no: '09' }; say(s, 'raid', 'ブレンダ：敵はポッドをねらっているわ！　持っていかれないように注意して！', 6); } const over = raided(w, s);
        if (!over || !quiet(s)) return; s.wave = ALPS.over; s.ph = 'won'; },
      won(w, s) { if (s.wave-- > 0) return; s.song = { no: '25' }; say(s, ...[['end', 'アルベルト：なんとか、ポッドを奪われずにすんだな'], ['one', 'アルベルト：ポッドを 1 つ奪われてしまった'], ['all', 'アルベルト：すべてのポッドを奪われてしまった！！']][s.gone]); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 2-8（ルボンの森）：森を右へ抜ける。道の途中に浮く車両が 4 台。見回りの歩兵と機体が、左右から来る
  const LUBON = { left: 515, end: 4349, out: 4576, ahead: 242, posts: [['bike', 1336, 264], ['bike', 2584, 248], ['bike', 3496, 216], ['bike', 3704, 200]] };
  const FOREST = { ph: 'wood', van: null,
    first(w, s) { s.lim[0] = s.bound[0] = LUBON.left; s.lim[1] = s.bound[1] = LUBON.end + VW; say(s, 'start', 'ブレンダ：倒せば倒すほど、お金がもらえるわ。がんばってね！'); },
    goal: { wood: ['右へ進み、森を抜ける', LUBON.out] },
    steps: { wood(w, s) { posts(w, s, LUBON); waves(w, s); if (s.mx(w.m.x) > LUBON.out && quiet(s)) s.clear = true; } } };
  // 隠された基地（2-3・2-6）：外を登り、扉から中へ入る。迷路の奥の部屋の箱から、次の基地の ID カードを取ると終わる。係は 1 つで、違いは下の表だけ
  //  left：外で画面の左端が始まる所。door：外の扉 [横, 縦]。to：中の面。view：中で画面の左端が動ける幅。start・open・card：会話の、原作の文が無い版での短い文（open は扉が開く時。無ければ、すぐ入る）。箱から出る品（修理キットなど）は、まだ無い
  // 止まる所 to の lead px 手前まで（どちら側からでも）来ると、画面が止まり、そこから 1 px／f で to まで寄って止まる（読 $C4:6B35・6B4E）。寄りきったら true
  function pan(s, to, lead = 128) { if (!s.pan) { if (Math.abs(s.camL - to) > lead) return false; s.pan = s.camL; } s.pan += A.clamp(to - s.pan, -1, 1); sight(s, [s.pan, s.pan]); if (s.pan !== to) return false; s.pan = 0; return true; }
  const sight = (s, [l, r = s.W - VW]) => { s.lim[0] = s.bound[0] = l; s.lim[1] = s.bound[1] = r + VW; };   // 画面の左の端が行ける範囲
  const HIDE = { near: 12, ahead: 242, tall: 200 };
  // 面をつなぐ扉 gates：番号 → [横, 縦, 行き先]。行き先が無い扉は、面の表の to へ。前に立つと▽の印 GATE が出て、下を押すと、面 to の同じ番号の扉へ出る（無い番号なら、その面の始まりの所）。下を押したまま出てきた時は、いったん放すまで入らない。くぐった扉は carry.gate に残り、次の面の init が見る
  //  印〔$C1:2A7F・実〕：扉の up px 上から beat f で 1 px ずつ下がる動きを繰り返し、2 回に 1 度鳴る。原作の入り方は下とジャンプ。指で操作する時は同時に押せないので、下だけで入る【案】
  const GATE = { up: 48, beat: 16, se: '98' };
  function sign(w, s, [x, y]) { if (!s.sign) w.enemies.push(s.sign = thing(s, 'ghdown', x, y, { ally: 1, thru: 1, hb: [], fore: 1, hp: 1 })); const t = s.f % GATE.beat; Object.assign(s.sign, { x: s.X(x), y: s.Y(y - GATE.up + t), hide: 0 }); if (s.f % (2 * GATE.beat) === GATE.beat) A.seOut(w.m, GATE.se); }
  const gateAt = (w, s, Q) => { const n = Q.gates && Object.keys(Q.gates).find(k => Math.abs(s.mx(w.m.x) - Q.gates[k][0]) <= Q.near && Math.abs(s.my(w.m.y) - Q.gates[k][1]) <= 2 * Q.near && !A.inAir(w.m)); if (n != null) sign(w, s, Q.gates[n]); if (!s.low) s.off = 1; return n != null && s.off && s.low ? n : null; };
  // 扉を抜けて面 to へ。自機の立つ扉に開く絵（面のデータの欄 door）があれば、消える前に開く。絵が 1 枚だけの扉は音 74 も鳴る（読。$C1:2C24）
  const through = (w, s, to) => { if (s.next) return; s.next = to; const L = s.d.door, x = s.mx(w.m.x), y = s.my(w.m.y), at = L && L.at.find(([l, t, wide, h]) => x >= l - HIDE.near && x <= l + wide + HIDE.near && y >= t && y <= t + h); if (!at) return;
    const [l, t, wide, h, every, ...pics] = at, [first, ...rest] = pics.map(k => ({ cells: [[l, t, l + wide, t + h]], pic: L.pic, at: [l, t], sx: k * L.wide, size: [wide, h] })); s.patch(first); if (rest.length) s.breakMap([{ every, rows: rest }]); else A.seOut(w.m, '74'); };
  const pass = (w, s, Q, n) => { if (s.next) return; const to = Q.gates[n][2] || Q.to; w.carry.gate = { to, n }; through(w, s, to); };
  // 扉を探す面：view 画面の左の端が行ける範囲、door 扉（いくつもあれば gates）、to 次の面。扉に入ると、会話 open のあと次へ
  const toDoor = q => { const Q = { ...HIDE, ...(q.door && { gates: { 0: q.door } }), ...q }; return { ph: 'yard', van: null, gates: Q.gates,
    first(w, s) { sight(s, Q.view); if (Q.start) say(s, 'start', Q.start); },
    goal: { yard: Q.goal || '基地の扉を探し、中へ入る' },
    steps: {
      yard(w, s) { posts(w, s, Q); if (Q.waves) waves(w, s); s.gate = gateAt(w, s, Q); if (s.gate == null) return; if (Q.open) say(s, 'door', Q.open); s.ph = 'door'; },
      door(w, s) { if (!Q.open || quiet(s)) pass(w, s, Q, s.gate); } } }; };
  // 箱に隠された品（ID カードなど）を探す面。said：取った時の会話（無ければ card）。扉 gates があれば、面 to へ戻れる
  const toCard = q => { const Q = { ...HIDE, said: 'card', ...q }; return { ph: 'halls', van: null, gates: Q.gates,
    first(w, s) { sight(s, Q.view); },
    goal: { halls: '基地の奥を調べ、かくされた物を探す' },
    steps: {
      halls(w, s) { posts(w, s, Q); const n = gateAt(w, s, Q); if (n != null) pass(w, s, Q, n); if (!s.card) return; say(s, Q.said, Q.card, 6); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } }; };
  // 面 2-3（ホルン師団施設）
  const YARD = toDoor({ view: [515], door: [4280, 144], to: '2-3b', start: 'アルベルト：重要な物が、かくされているかもしれん。よし、潜入してみよう', posts: [['floor', 1320, 496], ['roof', 2136, 64], ['roof', 3352, 176], ['roof', 3528, 512], ['roof', 3656, 80], ['roof', 4056, 320], ['roof', 4456, 80], 
    ...[[2136, 519], [2616, 87], [2856, 439], [2920, 183], [3784, 215], [3784, 663], [4088, 663]].map(([x, y]) => ['man', x, y - INDOOR]),
    ...[[2200, 232], [2232, 232], [2600, 680], [2648, 680], [2792, 184], [2856, 184], [3432, 584], [3496, 584], [3560, 584], [4136, 376], [4232, 376]].map(p => ['mine', ...p])] });
  const HALLS = toCard({ view: [256, 2146], card: 'アルベルト：これは……別の基地の ID カードだ。いったん戻って、このカギの合う基地を探してみよう', posts: [['floor', 2056, 408], ['roof', 2056, 584], ['floor', 2024, 920], ['floor', 1016, 920], ['id', 568, 695], ['can', 360, 548], ['can', 328, 900],
    ...[[1672, 632], [1640, 632], [1608, 632], [1576, 920], [1608, 920], [1640, 920], [760, 920], [696, 920], [648, 920]].map(p => ['mine', ...p])] });
  // 面 2-6（デュア師団施設）：2-3 のカードで扉が開く
  const DURA = toDoor({ view: [515], door: [2728, 112], to: '2-6b', start: 'クラーク：どうやらここは、敵の施設のようです', open: 'アルベルト：ロックが外れた！　これで内部へ侵入できるはずだ',
    posts: [['floor', 1416, 384], ['floor', 2312, 160], ...[[1720, 320], [1400, 656], [1672, 736], [2120, 352], [2632, 688], [3208, 640]].map(p => ['roof', ...p]), ...[[1672, 824], [1944, 440], [2296, 824], [3192, 904], [2008, 152], [2248, 456], [2984, 344], [3192, 344]].map(p => ['raid', ...p])] });
  const CORE = toCard({ view: [64, 2206], card: 'アルベルト：基地の ID カード・2 を手に入れた。だが、司令室も工場も見当たらない。本拠地は他の場所にあるようだな',
    posts: [['id', 2280, 631], ['roof', 184, 376], ...[[136, 200], [232, 648], [344, 936], [1368, 936], [1672, 936], [1448, 184], [1656, 376], [2136, 440]].map(p => ['floor', ...p]), ['gru', 1864, 536], ...[[2184, 904], [1288, 536], [680, 392], [696, 616], [712, 904], [904, 904], [520, 296], [1480, 616], [1112, 216]].map(p => ['gru', ...p])] });
  // 面 2-5（ヴェント司令部）：2-6 のカードで扉が開く。中を抜け、化学兵器の工場で戦車と制御装置を壊す
  const VENT = toDoor({ view: [546], door: [3608, 368], to: '2-5b', start: 'ブレンダ：ゲリラの基地らしき建造物を発見したわ', open: 'アルベルト：カードを認識したぞ。これで開くはずだ',
    posts: [['floor', 2312, 576], ['floor', 2104, 464], ['roof', 2872, 352], ['roof', 3704, 320], ['roof', 3832, 320], ...[[1832, 72], [1784, 408], [2072, 872], [2760, 840], [3320, 808], [3544, 808], [2376, 536], [3352, 264], [3272, 104], [3112, 104], [2968, 408], [3432, 808], [3720, 856], [3256, 632]].map(p => ['hop', ...p])] });
  const MAZE = toDoor({ view: [240, 2048], door: [808, 672], to: '2-5c', goal: '化学兵器の工場への扉を探す', start: 'ブレンダ：建物の中で動力反応をキャッチしたわ。気をつけて',
    posts: [...[[504, 248], [1192, 536], [2056, 584], [2232, 360], [1864, 104]].map(p => ['roof', ...p]), ...[[968, 568], [1400, 568], [1432, 408], [856, 920], [2024, 920]].map(p => ['floor', ...p]), ['can', 920, 904],
      ...[[1496, 904], [1624, 904], [424, 88], [1032, 376], [1576, 600], [1832, 392], [328, 888], [488, 648], [520, 536]].map(p => ['quad', ...p])] });
  //  戦車：行動の脚本で走る。種類ごとの表（TANK 面 2-5・SAPPER 面 7-4）を欄 kin に持つ。向きは脚本が決める（TANK はいつも左）。ball は、面で跳ね返る鉄の球（原作は重さが無く、勢いも減らずに約 415 f 飛ぶ）。mine は背から放り、time f 後に自機のそばへ落ち、放ってから fuse f で爆発する。
  //   gun：砲（水平に撃つ時の弾の出る所 at と、弾の速さ v px／f）
  const TANK = { hp: 1500, gun: { v: 3 }, ball: { dmg: harm('burst'), kg: 12, fly: { art: 'ghdisc', se: '4c', ricSe: '2c', life: 415 / FPS, ball: { r: 10 * PX, ...A.BOUNCE }, om: 0 } }, mine: { dmg: harm('mid'), r: 6, e: 0.15, kg: 8, up: 50, time: 56, by: 17, fuse: 181 } };
  //  兵士の戦車（測：romtools/scratch/verify/ghvault.py）：左右に走り抜けて向きを変え、走りながら撃つか、後ろの lay［後ろへ, 下へ］px に地雷を置く。
  const SAPPER = { hp: 5000, gun: { v: 2.5 }, lay: [20, 17], ball: { dmg: harm('burst'), kg: 6, fly: { art: 'ghspit' } } };
  const tank = (s, kin, pic, def, mind, x, y, o) => wakes(s, { type: pic, pic, ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, hard: 1, def, mind, shoot: tankFire, gun: kin.gun, kin, car: A.VCAR[pic], x: s.X(x), y: ground(s, x, y) + A.VCAR[pic].h * PX, ...(kin.hb ? { hb: A.pxBoxes(kin.hb, PX) } : boxed(def)), step: tankStep, ...(kin.hp ? A.hpOf('g', kin.hp) : { hp: 1 }), ...o }, 0);
  function tankStep(w, s, e) { if (e.hard && !e.shut) { A.carStep(e, e.way || 0, 1 / FPS); return; } const b = e.br, Q = e.kin; e.face = b.turn || e.face;
    roll(e, think(w, s, e)); const n = Q.tread || 1; e.fr = ((Math.round(s.mx(e.x) / 4) % n) + n) % n; if (Q.jaw) jawStep(w, s, e); }   // tread：履帯の絵のコマの数
  //  口の開く戦車（面 7-9 のミドガルズオルム。測：romtools/scratch/verify/ghmid.py）：脚本が構えている間（duck）だけ口を開け、開ききると、口の前の光の球が grow px／f で半径 wide まで広がり、そこから前へ帯になって伸びる。構えを解くと fade px／f で細り、消えてから口を閉じる
  //   jaw：頭の絵と、口の開く [この f から, 絵のコマ]。ray：口 at［前へ, 上へ］px、dmg 傷を every f ごと。光の帯は、盾の機体（欄 bars ＝ 盾の［前の端, 高さ］px）の後ろには届かない。機体の盾では防げない
  const MIDG = { gun: { v: 3.25 }, tread: 2, hb: [], ball: { dmg: harm('mid', 2), kg: 4, fly: { se: '19' } },
    jaw: { pic: 'ghmidh', open: [[0, 0], [1, 1], [7, 2], [13, 3], [19, 4], [25, 5], [31, 4], [37, 6], [43, 7], [47, 8], [51, 9]] }, ray: { at: [35, 15], wide: 73, grow: 2.3, fade: 2.3, every: 6, dmg: harm('heavy', 1), hue: 480 },
    hatch: { hp: 1200, hb: [-16, 32, -16, 32], beat: 8, at: [['ghmideye', [12, 12, 12, 12, 12, 13, 17, 21, 25, 29], -40], ['ghmidbay', [12], 8]] } };
  //   hatch：体に付いた窓（$C1:757D・75C7・7601）。体に弾は当たらず、砲を撃つ間（脚本の auto）だけ beat f ごとに 1 コマずつ開く窓に、開き始めから傷が通る。at：絵、体の位置から［後ろへ（口の絵のコマごと）, 下へ］px。壊れた窓は開かず、全部壊れると体の after へ移る
  const hatches = (s, e) => { const H = e.kin.hatch, L = H.at.map(([pic, back, down]) => part(s, e, pic, e.y, { of: e, seat: [back, down], n: 0, hb: [], step: hatchStep, after: { quiet: 1, go: (w, q) => { q.broke = 1; q.pass = e; A.blastAdd(w, 'ghburst', q.x, q.y); if (L.every(p => p.broke)) e.after.go(w, e); } }, ...A.hpOf('g', H.hp) })); return L; };
  function hatchStep(w, s, q) { const e = q.of, H = e.kin.hatch, [back, down] = q.seat, on = !q.broke && e.br.auto[0]; if (e.hp <= 0) { q.after = null; q.hp = 0; return; } q.n = A.clamp(q.n + (on ? 1 : -1), 0, 3 * H.beat - 1); q.fr = q.broke ? 3 : Math.floor(q.n / H.beat);
    q.hb = on ? A.pxBoxes(H.hb, PX) : []; q.face = e.face; q.x = e.x - e.face * back[Math.min(e.top.fr, back.length - 1)] * PX; q.y = e.y - down * PX; }
  const bar = q => q.x + (q.face || 1) * q.bars[0] * PX, shaded = (w, f, x, y) => w.enemies.some(q => { if (!q.bars || q.hp <= 0) return false; const d = y - A.footAt(q.w.m); return f * (x - bar(q)) > 0 && d >= 0 && d <= q.bars[1] * PX; });
  const RAY = '43';   // 太い光線の出ている間、鳴り続ける音（$C1:773B・89A5・$C4:F571）
  function jawStep(w, s, e) { const { jaw: J, ray: R } = e.kin, f = e.face, end = J.open[J.open.length - 1][0], duck = e.br.duck, wide = e.glow || R.wide; e.jaw = A.clamp((e.jaw || 0) + (duck || e.r > 0 ? 1 : -1), 0, end); e.top = { pic: J.pic, fr: J.open.findLast(q => e.jaw >= q[0])[1] };
    if (duck && e.jaw === end) { if (!e.r) A.seOut(w.m, '26'); e.r = Math.min(wide, (e.r || 0) + R.grow); if (e.r === wide) e.lit = 1; } else e.r = Math.max(0, (e.r || 0) - R.fade); e.tone = e.lit && RAY; if (!e.r) { e.lit = 0; e.beam = null; e.tone = 0; return; }
    const x = e.x + f * R.at[0] * PX, y = e.y + R.at[1] * PX, edge = f < 0 ? -(s.mx(e.x) - s.camL) : s.camL + VW - s.mx(e.x), from = q => (bar(q) - e.x) / PX;
    e.beam = { at: [f * R.at[0], -R.at[1]], r: e.r, hue: 360 * e.t / R.hue, ...(e.lit && { to: edge }), shade: w.enemies.filter(q => q.bars && q.hp > 0).map(q => { const a = Math.min(edge, from(q)), b = Math.max(edge, from(q)); return [a, (e.y - A.footAt(q.w.m)) / PX - q.bars[1], b - a, q.bars[1]]; }) };
    const m = w.m, d = f * (m.x - x), h = e.r * PX; if (e.t % R.every === 0 && Math.abs(m.y - y) < h && (d < 0 ? Math.hypot(d, m.y - y) < h : e.lit || d < h) && !shaded(w, f, m.x, m.y)) A.hurt(w, R.dmg); }
  function tankFire(w, e, k) { if (k) { const M = TANK.mine, y = e.y + M.up * PX; foeOut(w, e.x, y, ...lob(w, e.x, y, M.time, M.by), M.dmg, { se: BURST.se, art: 'ghtmin', by: e, lit: 'ghmuz', kg: M.kg, life: 8, ball: { r: M.r * PX, e: M.e, mu: A.BOUNCE.mu }, om: 0, bl: [BURST.bl, null], fuse: { wait: M.fuse, bl: 'ghmine' } }); }
    else { const B = e.kin.ball, { a, at: [x, y] } = bore(w, e, e.gun), f = e.face, v = e.gun.v; foeOut(w, e.x + f * x * PX, e.y + y * PX, f * v * Math.cos(a), v * Math.sin(a), B.dmg, { ...BURST, by: e, lit: 'ghmuz', kg: B.kg, ...B.fly }); } }
  //  大きな物の最期：始めに大きい音の爆発、そのあと fire f のあいだ every f ごとに、体の広さ wide・high（px）の中で小さい音の爆発が続き、最後は音も無く消える（読 C1:D0B8〜D183）。then で次の段へ
  const burn = (s, e, [wide, high, t = FAC.fire], then, ph = 'burn') => ({ quiet: 1, go: w => { Object.assign(e, { hard: 1, way: 0, fell: null, beam: null, step: burning, pyre: { wide, high, t, then } }); A.blastAdd(w, 'ghend', e.x, e.y); if (ph) s.ph = ph; } });   // ph：移る段（null なら、ほかの相手との戦いが続く）
  // sink：燃える間の落ち方（重力に対する割合）。0 なら、噴射で浮いたまま、その場に止まる
  function burning(w, s, e) { const Q = e.pyre; if (e.sink === 0) { glide(s, e, stand); soar(s, e, e.br); } else if (e.car) A.carStep(e, 0, 1 / FPS); else if (e.sink) { e.vy -= e.sink * A.getG() / FPS; e.x += e.vx / FPS; e.y += e.vy / FPS; } if (Q.t-- % FAC.every === 0) A.blastAdd(w, 'ghfire', e.x + (A.dice(w, Q.wide) - Q.wide / 2) * PX, e.y + (A.dice(w, Q.high) - Q.high / 2) * PX); if (Q.t > 0) return; e.after = null; e.hp = 0; A.felled(w, e); Q.then(); }
  const FAC = { hall: 432, enter: 700, park: 656, fire: 300, every: 4, core: [1240, 152, [-32, 64, -88, 176]], hp: 300, guns: [[1160, 72, -1], [1336, 72, -1], [1160, 248, 1], [1336, 248, 1]], gun: 48, posts: [[408, 231], [616, 231], [1096, 231], [1384, 231]].map(([x, y]) => ['sen', x, y - INDOOR]) };
  const PLANT = { ph: 'hall', van: null,
    first(w, s) { for (const [x, y, k] of FAC.guns) turret(w, s, x, y, k * Math.PI / 2, { ...TUR, hp: FAC.gun, swing: Math.PI }); const [x, y, hb] = FAC.core; s.core = thing(s, 'ghcore', x, y, { hard: 1, hb: A.pxBoxes(hb, PX), ...A.hpOf('g', FAC.hp) }); s.core.after = burn(s, s.core, [60, 150], () => { say(s, 'end', 'アルベルト：これで、やつらに化学兵器を使われることもなくなった'); s.ph = 'end'; }); w.enemies.push(s.core); },
    goal: { hall: ['工場の奥へ進む', FAC.enter], fight: ['戦車を壊す', (w, s) => s.tank], core: ['制御装置を壊す', (w, s) => s.core] },
    steps: {
      hall(w, s) { posts(w, s, { ...HIDE, posts: FAC.posts }); if (s.camL < FAC.hall - 1) return; sight(s, [FAC.hall, FAC.hall]); s.song = { no: '4A' };
        s.tank = tank(s, TANK, 'ghtank', 'C40E', '99F0', FAC.enter, 200, { way: -1 }); s.tank.after = burn(s, s.tank, [80, 70], () => { say(s, 'fell', 'アルベルト：まだ終わっていない。装置を破壊しなければ'); sight(s, [FAC.hall]); s.core.hard = 0; s.ph = 'core'; });
        w.enemies.push(s.tank); say(s, 'boss', 'ゲリラ隊長：この兵器工場の制御装置に、手を触れさせはせん', 6); s.ph = 'meet'; },
      meet(w, s) { if (s.mx(s.tank.x) < FAC.park) s.tank.way = 0; if (quiet(s)) { s.tank.hard = 0; s.ph = 'fight'; } },
      fight() {},
      burn() {},
      core(w, s) { posts(w, s, { ...HIDE, posts: FAC.posts }); },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 3-1（ボルクタのレーダーサイト）：雪山を右へ登り、山の上で傭兵ジェノスと会う。谷を越えたレーダー基地で、工兵が砲撃で倒れ、政府軍の滑る機体が 3 機来る
  //  peak：ジェノスと会う所で画面の左端が止まる所、gen ジェノスの居る所 [横, 縦]。camp：基地で画面の左端が止まる所、view 戦いの間に動ける範囲、men 工兵 [横, 縦]、shell 工兵が砲撃で倒れてから、敵が来るまでの f（測）
  //  squad：会話の後に来る all 機。画面の左端から at px に、同時に most 機まで、gap f の間を置いて（読 $C4:5D33）
  // 雪と砂の面の 3 枚目の背景（測。docs/GUNHAZARD.md の「雪と砂の光」）：地図と同じ速さに風を足して流れ、地面には、画面の下ほど明るい光を足す
  const snowy = (s, wind = 8) => { s.rain = { pic: 'ghsnow', step: [wind, -4], pace: [1, 1] }; s.shine = 'ghmist'; };
  const sandy = s => { s.rain = { pic: 'ghdrift', step: [8, 4], pace: [1, 1], fade: [103, 134] }; s.shine = 'ghsand'; };
  const SITE = { left: 515, peak: 1604, gen: [1784, 329], away: 1900, camp: 4160, view: [4019, 4349], shell: 55, floor: 384, men: [[3992, 440], [4072, 440], [4168, 376], [4264, 376], [4328, 376], [4376, 376], [4488, 328]],
    squad: { at: 287, all: 3, most: 2, gap: 416 } };
  const slide = (w, s) => { const x = s.camL + SITE.squad.at; w.enemies.push(unit(s, 'hov', x, { wave: 1, rank: 1, face: -1, y: ground(s, x, 0) })); };
  const RADAR = { ph: 'climb', van: null,
    first(w, s) { sight(s, [SITE.left]); snowy(s); s.gen = unit(s, 'gen', SITE.gen[0], { pilot: (w2, e) => e.pad || stand, y: ground(s, ...SITE.gen), face: -1 }); s.men = SITE.men.map(([x, y]) => stroll(s, 'ghhand', x, y + 8 - MAN.h)); w.enemies.push(s.gen, ...s.men);
      say(s, 'start', 'ブレンダ：ここが、反政府軍と落ち合う予定の場所よ。……応答がないわ。もう少し前進してみましょう', 6); },
    goal: { climb: ['右へ進み、雪山を登る', SITE.gen[0]], pass: ['谷を越えて、レーダーサイトへ向かう', SITE.men[3][0]], raid: ['政府軍の機体を倒す', nearest], last: ['政府軍の機体を倒す', nearest] },
    steps: {
      climb(w, s) { waves(w, s); if (s.camL < SITE.peak - 1 || s.my(w.m.y) > SITE.gen[1] + 60) return; sight(s, [SITE.peak, SITE.peak]); s.song = { no: '48' }; say(s, 'genos', 'ジェノス：お前はヨハンセンに試されているのだ。この先のレーダー基地が、政府軍の攻撃を受けている。守り通せば、向こうから連絡してくるだろう', 8); s.ph = 'genos'; },
      genos(w, s) { if (!quiet(s)) return; s.gen.pad = { mx: 1, jump: false, ax: s.gen.x - 9 }; s.ph = 'part'; },   // 自機に銃を向けたまま、後ろへ下がって去る
      part(w, s) { if (s.mx(s.gen.x) < SITE.away) { s.gen.pad.ax = s.gen.x - 9; return; } s.gen.hp = 0; sight(s, [SITE.left]); s.song = { no: '06' }; say(s, 'gone', 'アルベルト：しかたない。前方のレーダーサイトに向かってみる'); s.wave = 0; s.ph = 'pass'; },
      pass(w, s) { waves(w, s); if (s.camL < SITE.camp || A.inAir(w.m)) return; sight(s, SITE.view); s.song = { no: '09' }; say(s, 'camp', '兵士：レーダーの修理にきまっているだろう。勝利のためなら、われわれは死をもおそれんのだ！', 6); s.ph = 'camp'; },
      camp(w, s) { if (!quiet(s)) return; s.wave = 0; s.ph = 'shell'; },
      shell(w, s) { if (s.wave++) { if (s.wave > SITE.shell) { s.wave = s.sent = 0; s.ph = 'raid'; } return; } for (const e of s.men) { e.hp = 0; manSlain(w, e); } },
      raid(w, s) { const Q = SITE.squad; if (s.wave > 0) s.wave--; if (s.wave || waving(w) >= Q.most) return; slide(w, s); s.wave = Q.gap; if (++s.sent === Q.all) s.ph = 'last'; },
      last(w, s) { if (waving(w)) return; say(s, ['won', 'radio'], 'ヨハンセン：見事な戦いぶりだったぞ、アルベルト君。レーダーは機能を取りもどした', 8); s.ph = 'won'; },
      won(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 3-2（バルトフ山）：夜の雪山を右へ進むと、探照灯のヘリが 1 機ずつ、3 機来る。灯に入ると、画面の外から 45 度でロケットが落ちてくる。洞窟の中には届かない
  //  heli：hp 耐久、lamp 光の絵の左上（ヘリの位置から右と下へ px）、from 出る所（画面の左上から）。at：1 機ごとに、画面の左端がここまで来て、wait f 待つと出る（読 $C7:649C の表）
  const NIGHT = { left: 515, out: 4576, ahead: 242, heli: { hp: 600, lamp: [-86, -8], from: [352, -193], wide: [80, 50] }, at: [[1280, 0], [2048, 300], [2816, 300]], call: 31 / 4,
    posts: [...[[2664, 824], [2536, 824], [2744, 904], [1240, 888], [1304, 888], [1400, 840], [1448, 824], [1576, 728], [1672, 680], [1720, 680], [1720, 552], [1960, 440], [2008, 504], [2792, 536], [2824, 568], [3016, 520], [2984, 584], [3160, 424], [3224, 408], [2936, 712], [3080, 776], [3160, 840], [3288, 472], [3352, 568], [3544, 664], [3576, 552], [3656, 520]].map(p => ['mine', ...p])] };
  // 灯が照らした点 (x, y) を通る、右上 45 度からのロケット。速さ v px/f で、画面の右の端の外から来る（読 $C4:3EDD・3F37）
  function rocket(w, s, x, y, v, rank) { const n = Math.max(0, VW - s.mx(x) + s.camL) * PX, u = -v * Math.SQRT1_2; foeOut(w, x + n, y + n, u, u, harm('burst', rank), { ...BURST, art: 'ghcall', kg: 12, life: 8 }); }
  // ヘリ：横は、行く向きへ加速 acc で動き、速さの限りを超えた分は acc ＋ over で落とす（読 $C1:D3CB。地形から離れる push は限りを超えられる）。縦は、命令の高さまでの差の 1/ease の速さで寄る（測：romtools/scratch/verify/ghlift.py）。落とされると、揚力を失って落ちる
  const LIFT = { over: 0x800, ease: 64 };
  function heliStep(w, s, e) { if (e.hard) { e.beam = null; A.carStep(e, 0, 1 / FPS); return; } const p = think(w, s, e), b = e.br, V = BR.foes[e.def], top = V.walk[0] / 256;
    let v = e.vx / VPF + (p.mx * V.acc + (b.push || 0)) / 65536; if (Math.abs(v) > top) v = Math.sign(v) * Math.max(top, Math.abs(v) - (V.acc + LIFT.over) / 65536); e.vx = v * VPF; soar(s, e, b); e.fr = e.t >> 1 & 1; }
  const inWall = (e, side) => { const D = BR.foes[e.def]; return !!D && A.solidAt(e.x, e.y + (e.cy || 0) + side * D.tall / 2 * PX); };   // 浮く体の頭（1）か底（−1）が、地形に入っているか
  function soar(s, e, b) { e.roof = inWall(e, 1); e.graze = inWall(e, -1); e.vy = (s.my(e.y) - s.camT - b.level) / LIFT.ease * VPF; e.x += e.vx / FPS; e.y += e.vy / FPS; }   // 噴いて、高さ b.level へ寄る
  const glide = (s, e, p) => { const flow = s.scroll || 0, V = BR.foes[e.def], top = (e.br.fast ? V.dash : V.walk)[0] / 256, d = V.acc / 65536, v = (e.vx - flow) / VPF; e.vx = flow + (v + A.clamp(p.mx * top - v, -d, d)) * VPF; };   // 浮く体の横の動き：行く向きへ、原作の宙の加速と速さの限りで。画面が勝手に進む間（s.scroll m/s）は、画面に対する速さ
  // 面 4-3 の爆撃機：噴いて浮き、自機の真上へ寄って爆弾を落とす。脚本 A33A（読）。up：保つ高さ（画面の上から px）、at：爆弾の出る所、again：次の爆弾がせり出すコマの f（どれも測）
  const BOMBS = { hp: 40, up: 64, at: 16, flash: 6, again: 6 };
  function bomberStep(w, s, e) { const b = e.br; b.go = b.still ? 0 : 1; glide(s, e, think(w, s, e)); b.level = BOMBS.up; soar(s, e, b);
    const n = e.shed == null ? Infinity : e.t - e.shed; e.fr = n < BOMBS.flash ? 1 + (n >> 1 & 1) : n < BOMBS.flash + 5 * BOMBS.again ? 3 + Math.floor((n - BOMBS.flash) / BOMBS.again) : 0; }
  const shed = (w, e) => { e.shed = e.t; foeOut(w, e.x, e.y - BOMBS.at * PX, 0, 0, harm('burst'), { ...BURST, art: 'ghbomb', by: e, grav: 1, life: 8, kg: 20, vx: e.vx }); };
  const bomber = (s, x, mind, o) => wakes(s, { type: 'ghbmr', pic: 'ghbmr', def: 'BB7F', mind, shoot: shed, ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, vx: 0, vy: 0, free: 1, hover: 1, car: A.VCAR.ghbmr, x: s.X(x), y: s.Y(s.camT + BOMBS.up), ...boxed('BB7F'), step: bomberStep, ...o, ...A.hpOf('g', BOMBS.hp) }, x);
  const CHOPPER = { type: 'ghheli', pic: 'ghheli', def: 'B712', ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, free: 1, hover: 1, tone: '3f', car: A.VCAR.ghheli, ...boxed('B712') };
  function heliIn(w, s) { const Q = NIGHT.heli, [x, y] = Q.from, e = wakes(s, { ...CHOPPER, keep: 1, rank: 1, mind: '899C', x: s.X(s.camL + x), y: s.Y(s.camT + y), step: heliStep, beam: { pic: 'ghlight', at: Q.lamp }, ...A.hpOf('g', Q.hp) }, 0);
    e.after = burn(s, e, Q.wide, () => { s.sent++; if (s.sent < NIGHT.at.length) { s.wave = NIGHT.at[s.sent][1]; s.ph = 'seek'; } else { say(s, 'won', 'アルベルト：全てのヘリを撃墜した。このあたりには、やつらの物資が隠されているはずだ。少し探索していこう', 7); s.ph = 'search'; } }); w.enemies.push(s.heli = e); }
  const CHOPS = { ph: 'seek', van: null,
    first(w, s) { sight(s, [NIGHT.left]); s.sent = s.wave = 0; say(s, ['start', 'tunnel'], 'ヨハンセン：このあたりに、政府軍の新型ヘリ部隊が配備されておる。動いているヘリは 3 機だ。全て破壊してもらいたい', 8); },
    tick(w, s) { posts(w, s, { ...HIDE, posts: NIGHT.posts }); },
    goal: { seek: [(w, s) => '右へ進み、ヘリを探す（' + s.sent + '/' + NIGHT.at.length + '）', NIGHT.out], hunt: ['ヘリを落とす。灯に入るとロケットが来る', (w, s) => s.heli], burn: 'ヘリが落ちる', search: ['右の端まで進み、引き上げる', NIGHT.out] },
    steps: {
      seek(w, s) { if (s.camL < NIGHT.at[s.sent][0] || s.wave-- > 0) return; heliIn(w, s); if (s.sent !== 1) say(s, s.sent ? 'third' : 'heli', s.sent ? 'アルベルト：３機目か！！' : 'パイロット：こちらヤコブレフ。革命軍のヴァンツァーを発見した'); s.ph = 'hunt'; },
      hunt() {}, burn() {},
      search(w, s) { if (s.mx(w.m.x) > NIGHT.out && quiet(s)) s.clear = true; } } };
  // 面 3-3（エミルと会う橋）：雪山の橋で、逃げてきた補給機のパイロットと会う。機体に乗ったエミルは、僚機（src/wing.js の emil）として付いてきて、自機を直す。段取りは $C7:64DC（読・測。romtools/scratch/verify/ghcamp.py）
  //  left・stop：始めの画面の左端の範囲、meet：会話の時の画面の左端、man・mech：エミルと、乗る前の補給機（横 px と、床から絵のまん中まで px）、field：戦う間の画面の左端の範囲
  const CAMP = { left: 515, stop: 1872, meet: 1968, man: [2104, 15], mech: [2136, 23], pace: 0.9, field: [515, 4349] };
  const onFloor = (s, pic, [x, up], o, from) => stroll(s, pic, x, s.my(ground(s, x, from)) - up, o);   // from：ここから見下ろして床を探す縦（洞穴の中など）
  const LOST = { ph: 'road', van: null,
    first(w, s) { sight(s, [CAMP.left, CAMP.stop]); w.enemies.push(s.mech = onFloor(s, 'ghmend', CAMP.mech), s.emil = onFloor(s, 'ghsol', CAMP.man, { pace: CAMP.pace })); say(s, 'start', 'ブレンダ：地上に味方機の反応があるわ。一機だけみたいだけど', 6); },
    goal: { road: ['右へ進み、味方機の反応を調べる', CAMP.man[0]], meet: '補給機のパイロットと話す', ride: 'エミルが補給機に乗る', join: 'エミルと話す', raid: ['敵を退ける。傷ついたら、止まるとエミル機が直しに来る', nearest], won: 'エミルを見送る' },
    steps: {
      road(w, s) { if (!pan(s, CAMP.meet, CAMP.meet - CAMP.stop)) return; s.song = { no: '18' }; say(s, 'meet', 'エミル：味方の部隊が全滅したんです。ぼくのヴァンツァーは補給機だったから、後方にいて……', 7); s.ph = 'meet'; },
      meet(w, s) { if (!quiet(s)) return; s.emil.to = CAMP.mech[0]; s.ph = 'ride'; },
      ride(w, s) { if (!arrived(s, s.emil)) return; s.emil.hp = s.mech.hp = 0; s.wingAt = CAMP.mech[0]; say(s, 'join', 'エミル：ぼくもいっしょに戦います。ぼくのヴァンツァーなら、あなたの機体を回復させられるから', 7); s.ph = 'join'; },
      join(w, s) { if (!quiet(s)) return; s.song = { no: '4B' }; sight(s, CAMP.field); s.ph = 'raid'; },
      raid(w, s) { if (!raided(w, s)) return; sight(s, [s.camL, s.camL]); say(s, 'won', 'エミル：ありがとうございます。基地に帰って、同志ヨハンセンに説明してみるつもりです', 7); s.ph = 'won'; },
      won(w, s) { if (quiet(s) && (!w.wing || w.wing.gone)) s.clear = true; } } };
  // 面 3-5（廃墟の市街）：追われるエミルを探す街で、父を連れて行かれた少年に会う。機体を降りて付いて行き、銀行の前で、政府軍を装う兵と戦う。段取りは $C7:651C（読・測。romtools/scratch/verify/ghcity.py）
  //  left・stop：始めの画面の左端の範囲、boy：少年 [横, 縦]、near：少年が自機の手前で止まる間 px、call：機体を見て少年が止める所（画面の左端）。lead・pace：先を行く少年の、自機からの間と速さ
  //  bank：銀行の前で画面の左端が止まる所（lean px 手前から寄る）、stand：そこで自機が立つ所、hide・safe：少年の止まる所と隠れる所、foes・folk：兵と、働かされている市民の横、dad：父 [出る横（画面の右端から）, 自機との間]、street：ここから見下ろして道の床を探す縦
  const RUIN = { left: 515, stop: 1376, boy: [1640, 344], near: 28, call: 1664, lead: 95, pace: 0.95, bank: 3392, lean: 128, stand: 3401, hide: 3440, safe: 3664, foes: [['AECA', 3496, 'A6CA'], ['B012', 3608, 'AF08']], folk: [3544, 3640], dad: [24, 26], street: 400,
    posts: [[2264, 360], [2168, 280], [2664, 360], [2776, 280], [2840, 360]].map(p => ['crack', ...p]) };
  const walker = (s, pic, x, y, o) => stroll(s, pic, x, y, { step: folkStep, pace: RUIN.pace, idle: 0, span: 0, ...o });
  const upTo = (w, s, e, gap) => { e.to = s.mx(w.m.x) + gap * (Math.sign(s.mx(e.x) - s.mx(w.m.x)) || 1); return arrived(s, e); };   // 自機の手前 gap px まで寄ったか
  const CITY = { ph: 'road', van: null,
    first(w, s) { sight(s, [RUIN.left, RUIN.stop]); s.rain = sunAt(0, [200, 144, 48]); s.boy = walker(s, 'ghmihail', ...RUIN.boy, { rest: null }); w.enemies.push(s.boy); say(s, 'start', 'ブレンダ：この街のどこかに、エミルがいるはずよ', 6); },
    tick(w, s) { posts(w, s, { ...HIDE, posts: RUIN.posts }); },
    goal: { road: ['右へ進み、エミルを探す', RUIN.boy[0]], near: ['右へ進み、エミルを探す', RUIN.boy[0]], meet: '少年と話す', follow: ['少年に付いて右へ進む', (w, s) => s.boy], call: '少年と話す', down: '立ち止まり、機体を降りる', walk: ['歩いて、少年に付いて行く', (w, s) => s.boy], bank: '銀行の前の様子を見る', raid: ['銀行の前の兵を倒す', nearest], lost: '少年と話す', dad: '少年の父と話す' },
    steps: {
      road(w, s) { if (s.camL < RUIN.stop - 1 || !quiet(s)) return; say(s, 'near', 'ブレンダ：エミルが隠れているとすれば、このあたりかな？'); s.ph = 'near'; },
      near(w, s) { if (!quiet(s)) return; if (!s.cried) { s.cried = 1; say(s, 'throw', '少年：父さんをかえせ！'); return; } if (!upTo(w, s, s.boy, RUIN.near)) return; say(s, 'boy', '少年：父さんたちを助けてよ！　こっちだよ、ついてきて！', 6); T.act(s, { look: s.boy }); s.ph = 'meet'; },
      meet(w, s) { if (!quiet(s)) return; sight(s, [s.camL, RUIN.call]); s.ph = 'follow'; },
      follow(w, s) { ahead(w, s); if (s.camL < RUIN.call - 1) return; say(s, 'walk', '少年：ヴァンツァーじゃあ、めだっちゃうよ'); s.ph = 'call'; },
      call(w, s) { ahead(w, s); if (quiet(s)) s.ph = 'down'; },
      down(w, s) { if (w.m.crew || (s.mech = RD.alight(w))) s.ph = 'walk'; },   // 立ち止まるのを待って降りる
      walk(w, s) { ahead(w, s); sight(s, [RUIN.left, w.m.crew ? RUIN.bank : RUIN.call]);   // 機体のままでは、先へ行かない
        if (!s.foes && s.camL > RUIN.bank - VW) { s.foes = RUIN.foes.map(([def, x, mind]) => foeOf(s, def, mind, x, RUIN.street, { ...(def === 'AECA' ? { guide: () => stand } : { pilot: () => stand, step: null }), hard: 1, wave: 1, face: 1 })); s.folk = RUIN.folk.map(x => walker(s, 'ghpapa', x, s.my(ground(s, x, RUIN.street)) - MAN.h)); w.enemies.push(...s.foes, ...s.folk); }
        if (!w.m.crew || s.camL < RUIN.bank - RUIN.lean) return; s.boy.to = RUIN.hide; s.song = { no: '26' }; say(s, 'bank', '少年：あれだよ！　大人たちが、むりやりに働かされてるんだ', 6); peek(s); s.ph = 'bank'; },
      bank(w, s) { s.seen = s.seen || pan(s, RUIN.bank, RUIN.lean); if (!s.seen || !quiet(s)) return; if (!s.met) { s.met = 1; for (const e of s.foes) e.face = -1; say(s, 'raid', '兵士：おい！　きさま、何者だ！？', 6); peek(s); return; }
        s.song = { no: '09' }; s.boy.to = RUIN.safe; for (const e of s.folk) e.to = s.W; for (const e of s.foes) { Object.assign(e, { hard: 0, guide: null }); if (e.type !== 'ghman') Object.assign(e, { pilot: mindPilot, step: mindStep }); } s.band = [...s.foes]; sight(s, [RUIN.left, RUIN.bank]); s.ph = 'raid'; },
      raid(w, s) { for (const e of s.folk) if (s.mx(e.x) > s.camL + VW + 40) e.hp = 0; if (!raided(w, s)) return; say(s, 'won', 'アルベルト：ふう、終わったな'); s.ph = 'won'; },
      won(w, s) { if (!quiet(s) || !upTo(w, s, s.boy, RUIN.near)) return; sight(s, [s.camL, s.camL]); say(s, 'lost', '少年：父さんが、いないんだ'); s.ph = 'lost'; },
      lost(w, s) { if (!quiet(s)) return; if (!s.dad) { s.song = { no: '2A' }; const x = Math.min(s.W - 1, s.camL + VW + RUIN.dad[0]); s.dad = walker(s, 'ghpapa', x, s.my(ground(s, x, RUIN.street)) - MAN.h); w.enemies.push(s.dad); } if (!upTo(w, s, s.dad, RUIN.dad[1] + RUIN.near)) return; say(s, 'papa', '少年の父：反政府軍は、略奪を政府のしわざに見せかけているのです', 6); s.ph = 'dad'; },
      dad(w, s) { if (quiet(s)) s.clear = true; } } };
  const peek = s => T.act(s, { to: s.X(RUIN.stand), look: s.foes[0] });   // 会話の場面：柱の陰から、銀行の前を見る
  // 少年は自機の少し先を行き、離れると待つ。戻らない
  function ahead(w, s) { s.boy.to = A.clamp(s.mx(w.m.x) + RUIN.lead, s.boy.to, RUIN.hide); }
  // 面 3-6（地雷原）：逃げたエミルが、罠をしかけた雪山の洞穴に隠れている。見つけた所へジェノスが現れ、去った後、エミルは仲間になる。敵は出ない。段取りは $C7:6570 と、人の脚本 8CEC・8D38（読・測。romtools/scratch/verify/ghmine.py）
  //  cave：洞穴で画面の左端が止まる所、deep：洞穴の中とみなす縦の範囲、man・mech：エミルと補給機 [横, 見下ろす縦]、stand・near：会話の間に自機とエミルが立つ所。gen：ジェノス [出る横（画面の左端から）, 見下ろす縦, 立つ横]
  const LAIR = { left: 515, cave: 3280, deep: [400, 600], man: [3432, 480], mech: [3464, 480], stand: 3404, near: 3428, gen: [-32, 396, 3337],
    posts: [...[[1032, 616], [1064, 664], [1096, 712], [1160, 680], [1112, 856], [1400, 648], [1528, 536], [1688, 792], [1928, 792], [2024, 792], [1784, 824], [1832, 840], [1960, 392], [1976, 392], [2056, 456], [2072, 488], [2088, 520], [2104, 552], [2200, 744], [2296, 744], [2344, 728], [2456, 840], [2504, 856], [2536, 808], [2552, 776], [2952, 728], [3000, 728], [3048, 728], [3096, 728], [2712, 600], [2680, 616], [2936, 488], [2920, 520], [2888, 552], [2952, 456]].map(p => ['mine', ...p]), ...[[1192, 728], [3256, 760], [3288, 760], [3320, 760], [2696, 648]].map(p => ['hang', ...p]), ...[[1016, 840], [1016, 856], [1896, 360], [1896, 328], [2120, 616], [2120, 648]].map(p => ['wall', ...p, 1]), ...[[1768, 616], [2024, 680], [1800, 776], [2936, 760]].map(p => ['wall', ...p, -1]), ...[[2120, 760], [2152, 760], [2680, 728], [2728, 728]].map(p => ['pop', ...p])] };
  const MINES = { ph: 'road', van: null,
    first(w, s) { const Q = LAIR; sight(s, [Q.left, Q.cave]); snowy(s); w.enemies.push(onFloor(s, 'ghmend', [Q.mech[0], 23], {}, Q.mech[1]), s.emil = onFloor(s, 'ghsol', [Q.man[0], MAN.h], { step: folkStep, pace: CAMP.pace, idle: 0, span: 0 }, Q.man[1])); say(s, ['talk', 'start'], 'ブレンダ：対戦車地雷の反応があるわ。地雷の他にも、トラップの反応が……気をつけてね', 6); },
    tick(w, s) { posts(w, s, { ...HIDE, posts: LAIR.posts }); },
    goal: { road: ['罠を抜けて右へ進み、エミルを探す', LAIR.man[0]], meet: 'エミルと話す', come: 'ジェノスと話す', genos: 'ジェノスと話す', part: 'ジェノスを見送る', gone: 'エミルと話す', join: 'エミルと話す' },
    steps: {
      road(w, s) { const Q = LAIR, y = s.my(w.m.y); if (s.camL < Q.cave - 1 || y < Q.deep[0] || y > Q.deep[1] || A.inAir(w.m)) return; sight(s, [Q.cave, Q.cave]); s.song = { no: '43' }; s.emil.to = Q.near; say(s, 'emil', 'エミル：ヨハンセンの命令で、ぼくを殺しにきたんですね？', 7); face2(s, s.emil); s.ph = 'meet'; },
      meet(w, s) { if (!quiet(s)) return; const [x, y] = LAIR.gen; s.song = { no: '48' }; s.gen = unit(s, 'gen', s.camL + x, { pilot: (w2, e) => e.pad || stand, y: ground(s, s.camL + x, y), face: 1, pad: { mx: 1, jump: false } }); w.enemies.push(s.gen); s.ph = 'come'; },
      come(w, s) { if (s.mx(s.gen.x) < LAIR.gen[2]) return; s.gen.pad = null; say(s, 'genos', 'ジェノス：ターゲットを前にしりごみしているようでは、一人前の傭兵とは言えん', 7); face2(s, s.gen); s.ph = 'genos'; },
      genos(w, s) { if (!quiet(s)) return; s.gen.pad = { mx: -1, jump: false }; s.ph = 'part'; },
      part(w, s) { if (s.mx(s.gen.x) > s.camL + LAIR.gen[0]) return; s.gen.hp = 0; s.song = { no: '25' }; say(s, 'gone', 'ジェノス：次に会う時までには、その甘さを消し去っておくことだな', 6); s.ph = 'gone'; },
      gone(w, s) { if (!quiet(s)) return; say(s, 'join', 'エミル：ぼくを、あなた方の仲間にしてくれませんか？', 7); face2(s, s.emil); s.ph = 'join'; },
      join(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 3-7（鉄橋の手前の廃墟）：湧く敵を抜けて右の端へ進み、政府軍の大型兵器ツェルネンコを倒す。段取りは $C7:658C（読・測。romtools/scratch/verify/ghzern.py）
  //  耐久が半分を切ると（脚本 AB66）、砲を撃ちながら右の端へ下がり、しゃがんでから分かれる：脚はその場に残って砲台になり、上半身は噴射で飛ぶ（C1:C9FA）。両方を倒すと終わる
  //  left・stop：画面の左端の範囲、enter：ボスの出る横、hp：一体の時と上半身の耐久（どちらも原作の値）、top・leg：弾の当たる箱（位置から px）
  const ZERN = { posts: [[1128, 168], [1656, 248], [1672, 344], [1736, 344], [2744, 280], [2840, 360], [3448, 376], [3448, 168]].map(p => ['crack', ...p]), left: 515, stop: 3824, enter: 4209, park: 4040, hp: 2700, top: [-26, 58, -30, 58], leg: [-20, 42, -8, 52] };
  //  残る脚の砲（測）：分かれてから lift［この f まで, 絵のコマ］の順に起き上がり、その後は自機を追って回る。撃つのは first の f と、そこから gap f ごと。定義と砲は、分かれる前の体と同じ。from：分かれた時の砲の向き
  const STUMP = { from: 0x13, lift: [[7, 1], [14, 2], [21, 3], [28, 4], [36, 5], [43, 6]], first: [44, 73], gap: 106 };
  const part = (s, e, pic, y, o) => ({ type: pic, pic, ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: e.face, vx: 0, vy: 0, keep: 1, rank: 1, car: A.VCAR[pic], x: e.x, y, ...o });
  function legStep(w, s, e) { A.carStep(e, 0, 1 / FPS); e.face = mark(w, e).x < e.x ? -1 : 1; const Q = e.kin, up = Q.lift.find(q => e.t <= q[0]), last = Q.first[Q.first.length - 1]; if (up) { e.fr = up[1]; e.aimRow = bore(w, e, e.gun).n; return; }
    if (e.t > Q.first[0]) aimStep(w, e); e.fr = 0; if (Q.first.includes(e.t) || e.t > last && (e.t - last) % Q.gap === 0) fire(w, e); }
  function topStep(w, s, e) { const b = e.br, V = BR.foes[e.def], top = V.walk[0] / 256, d = V.acc / 65536; b.go = 1; const p = think(w, s, e); let v = e.vx / VPF;
    if (e.act == null) { v = A.clamp(v + p.mx * d, -top, top); e.vx = v * VPF; e.face = mark(w, e).x < e.x ? -1 : 1; soar(s, e, b); e.fr = e.t >> 1 & 1 ? 4 : 0; return; }
    e.vx = (v - Math.sign(v) * Math.min(Math.abs(v), d)) * VPF; const low = A.groundAt(e.x, e.y) + e.car.h * PX; e.x += e.vx / FPS; e.y = Math.max(low, e.y + e.vy / FPS); if (e.y === low) e.vy = 0; e.fr = e.act; }   // 殴る間は、行く気を止めて流れる
  // 一体のボスが 2 つに分かれる：left は脚に残る耐久
  function split(w, s, e, left) { const at = e.y + e.cy, done = (say1) => () => { say1(); if (![s.legs, s.top].some(q => q.hp > 0)) s.ph = 'fell'; };
    e.hp = 0; e.fled = 1; e.after = null; A.blastAdd(w, 'ghend', e.x, at); s.legs = part(s, e, 'ghzerl', at, { hb: A.pxBoxes(ZERN.leg, PX), kin: STUMP, def: 'C28E', gun: UNIT.zer.gun, dial: STUMP.from, step: legStep, ...A.hpOf('g', ZERN.hp) }); s.legs.hp = Math.max(1, left);
    s.top = wakes(s, part(s, e, 'ghzert', at + 4 * PX, { def: 'C2D4', mind: 'ABA2', tone: '47' /* 噴射で飛ぶ間（$C1:7D36） */, hover: 1, free: 1, sink: 0, hb: A.pxBoxes(ZERN.top, PX), step: topStep, ...A.hpOf('g', ZERN.hp) }), 0);
    s.legs.after = burn(s, s.legs, [40, 50], done(() => say(s, 'legs', '政府軍兵士：ダメージレベルが限界をこえました！　脱出します！')), null); s.top.after = burn(s, s.top, [60, 50], done(() => say(s, 'body', 'エレミヤ少尉：こいつの能力は、データと違いすぎる……')), null); w.enemies.push(s.legs, s.top); }
  const BRIDGE = { ph: 'road', van: null,
    first(w, s) { sight(s, [ZERN.left, ZERN.stop]); say(s, 'start', 'ブレンダ：そのまま進んで！　この先にやつがいるはずよ'); },
    tick(w, s) { posts(w, s, { ...HIDE, posts: ZERN.posts }); },
    goal: { road: ['右の端まで進む', ZERN.enter], meet: '大型兵器ツェルネンコが現れる', fight: ['ツェルネンコを倒す', (w, s) => s.boss], pair: ['分かれた脚と上半身の、両方を倒す', (w, s) => [s.legs, s.top].filter(e => e.hp > 0 && !e.hard).sort((p, q) => Math.abs(p.x - w.m.x) - Math.abs(q.x - w.m.x))[0]], fell: 'ブレンダに知らせる', won: 'ブレンダに知らせる' },
    steps: {
      road(w, s) { if (s.camL < ZERN.stop - 1) { waves(w, s); return; } sight(s, [ZERN.stop, ZERN.stop]); if (waving(w) || !quiet(s)) return; s.song = { no: '4A' }; say(s, 'boss', 'アルベルト：こいつが、ツェルネンコか！', 6);
        s.boss = unit(s, 'zer', ZERN.enter, { hp: ZERN.hp, face: -1, hard: 1, pilot: (w2, e) => e.pad || stand, pad: { mx: -1, jump: false }, step: null }); w.enemies.push(s.boss); s.ph = 'meet'; },
      meet(w, s) { const e = s.boss; if (s.mx(e.x) < ZERN.park) e.pad = stand; if (!quiet(s)) return; Object.assign(e, { hard: 0, pilot: mindPilot, step: mindStep, after: { quiet: 1, go: () => { split(w, s, e, 1); s.ph = 'pair'; } } }); s.ph = 'fight'; },
      fight(w, s) { const e = s.boss; if (!e.parted) return; split(w, s, e, e.hp); s.ph = 'pair'; }, pair() {},
      fell(w, s) { if (!quiet(s)) return; say(s, 'won', 'アルベルト：なんとか、ツェルネンコを撃破した', 7); s.ph = 'won'; },
      won(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 4-2（串刺しの機体が並ぶ砂漠）：湧く敵を抜けて右の端へ進み、カミーラの空を飛ぶ砲艦を倒す。段取りは $C7:660C（読・測。romtools/scratch/verify/ghbarak.py）
  //  砲艦の体は弾をはね返す。連射で熱くなった砲を冷やすために上の筒を開いている間だけ、弾が通る。開く・下りて突っこむ・撃つの順は脚本 A920 と、耐久が半分を切った後の AA3E（読）
  //  left・stop：画面の左端の範囲、from：砲艦の出る所（画面の左上から px）、gun：砲（付け根 base と弾の速さ v は測。角と弾の出る所は BR.foes の aim）、pin：砲の絵のまん中（体の中心から前と上へ px）、gap：撃つ間 f、lid：開ききるまでの f、flame：後ろの炎のコマ [コマ, f]、ram：体当たりの箱と傷
  const DUNE = { left: 515, stop: 5120, from: [306, 32], hp: 1500, gun: { base: [-32, -16], v: 3 }, pin: [-35, -13], gap: 12, flame: [[0, 7], [1, 5], [2, 3], [3, 7], [2, 5], [1, 3]], lid: { beat: 2, hb: [[-49, 31, -11, 28, 1], [-49, 31, -11, 28, 1], [-49, 31, -11, 28, 1], [-40, 32, 2, 24, 1], [-44, 35, 4, 24], [-50, 39, 3, 28]].map(b => A.pxBoxes(b, PX)) }, ram: [-40, 80, -8, 24], dmg: 78, fall: [80, 30] };
  //  lid：上の筒。beat f ごとに 1 コマずつ 5 コマで開く。hb：閉じた時と開く各コマの、弾の当たる箱（$C2:9840〜985E。5 つ目の 1 は弾を止める板）
  const flame = f => { let r = f % DUNE.flame.reduce((n, q) => n + q[1], 0); return DUNE.flame.find(q => (r -= q[1]) < 0)[0]; };
  function skiffStep(w, s, e) { const b = e.br, Q = DUNE; b.go = b.still ? 0 : 1; glide(s, e, think(w, s, e)); if (b.turn) { e.face = b.turn; b.turn = 0; } else if (b.look && !b.lock) e.face = mark(w, e).x < e.x ? -1 : 1;
    if (b.burn) { soar(s, e, b); e.struck = 0; } else { e.vy -= A.getG() / FPS; e.x += e.vx / FPS; e.y += e.vy / FPS; }   // 突っこむ間は、浮かせる噴射を止めて落ち、地面をすべる
    const low = A.groundAt(e.x, e.y) + e.car.h * PX; if (e.y < low) { e.y = low; e.vy = Math.max(0, e.vy); }
    if (!b.burn && !e.struck && touched(w, e, Q.ram)) { e.struck = 1; blow(w, e, Math.sign(e.vx) || e.face, Math.abs(e.vx) / VPF, e.car.M); A.hurt(w, Q.dmg); }
    e.lid = A.clamp((e.lid || 0) + (e.hatch ? 1 : -1), 0, 5 * Q.lid.beat); if (!e.hatch && !e.lid) b.still = 0; const up = Math.ceil(e.lid / Q.lid.beat); e.hb = Q.lid.hb[up]; e.hard = e.hb[0][4] ? 1 : 0; e.fr = up ? 3 + up : flame(e.t); gunner(w, e, 'ghcgun', Q.pin); }
  function skiff(w, s) { const Q = DUNE, e = wakes(s, { type: 'ghcam', pic: 'ghcam', ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, keep: 1, free: 1, rank: 1, hover: 1, shut: 1, hard: 1, def: 'BE7F', mind: 'A920', car: A.VCAR.ghcam, x: s.X(s.camL + Q.from[0]), y: s.Y(s.camT + Q.from[1]), mirB: 1, hb: Q.lid.hb[0], step: skiffStep, gun: Q.gun, shoot: fire,
      say: () => say(s, 'boss', 'カミーラ：また、おろかな獲物がやってきたようだね'), ...A.hpOf('g', Q.hp) }, 0);
    e.br.gap = [Q.gap - 5, 0]; e.br.burn = 1; e.after = burn(s, e, Q.fall, () => { s.song = { no: '10' }; s.ph = 'come'; }); w.enemies.push(s.boss = e); }
  // 砲艦から飛び出すカミーラ（読 A9:8E2A・測：romtools/scratch/verify/ghcamil.py）：落とされて pop f で、自機と反対の側へ up［横, 上］px／f で跳ぶ。火が消えると near px まで歩いて来て話し、その後、画面の横 back まで離れ、rest f で最後の一言。痛むので、休む間は ache f ごとにうつむく
  const CAMIL = { pop: 20, up: [1, 3.5], near: 67, back: 208, rest: 140 };
  function camilStep(w, s, e) { if (e.vy) { e.vy -= A.getG() / FPS; e.x = Math.min(e.x + e.vx / FPS, s.X(s.W - 8)); e.y += e.vy / FPS; e.fr = treadOf(e); const low = A.groundAt(e.x, e.y) + MAN.h * PX; if (e.vy < 0 && e.y <= low) { e.y = low; e.vy = 0; e.to = s.mx(e.x); } return; }
    onFoot(w, s, e); }
  function bail(w, s, b) { const k = A.airK() * VPF, way = Math.sign(b.x - w.m.x) || 1; w.enemies.push(s.camil = stroll(s, 'ghcamil', s.mx(b.x), s.my(b.y), { step: camilStep, face: -way, vx: way * CAMIL.up[0] * k, vy: CAMIL.up[1] * k })); }
  const DESERT = { ph: 'road', van: null,
    first(w, s) { sight(s, [DUNE.left, DUNE.stop]); s.rain = { pic: 'ghdusk', lit: [128, 144] }; say(s, 'start', 'アルベルト：ここは主戦場だったらしい。敵の部隊は、圧倒的な数だ！'); },
    goal: { road: ['右の端まで進む', DUNE.stop + 128], view: '残った敵を倒す', fight: [(w, s) => s.boss.hard ? 'カミーラの砲艦が、上の筒を開くのを待つ' : '筒が開いている間に、砲艦を撃つ', (w, s) => s.boss], burn: '砲艦が落ちる', come: ['カミーラと話す', (w, s) => s.camil], won: 'カミーラと話す', part: 'カミーラと別れる', spare: 'カミーラと別れる' },
    steps: {
      road(w, s) { if (s.camL < DUNE.stop - 1) { waves(w, s); return; } sight(s, [DUNE.stop, DUNE.stop]); say(s, 'meet', 'アルベルト：おい、これが見えるか？　ひどいありさまだ', 6); s.ph = 'view'; },
      view(w, s) { if (waving(w) || !quiet(s)) return; skiff(w, s); s.ph = 'fight'; },
      fight() {},
      burn(w, s) { if (s.boss.pyre.t === FAC.fire - CAMIL.pop) bail(w, s, s.boss); },
      come(w, s) { const e = s.camil; if (e.vy) return; const x = s.mx(w.m.x), way = Math.sign(e.x - w.m.x) || 1; e.to = A.clamp(x + way * CAMIL.near, s.camL + 16, s.camL + VW - 16); if (!arrived(s, e)) return;
        e.sore = 0; e.face = -way; say(s, 'won', 'カミーラ：ち、ちくしょう！　さあ、殺しな！', 7); T.act(s, { look: e }); s.ph = 'won'; },
      won(w, s) { if (!quiet(s)) return; const e = s.camil; e.sore = 1; e.to = s.camL + (e.x > w.m.x ? CAMIL.back : VW - CAMIL.back); s.alone = 0; s.ph = 'part'; },
      part(w, s) { if (!arrived(s, s.camil) || ++s.alone < CAMIL.rest) return; s.camil.face = Math.sign(w.m.x - s.camil.x) || 1; say(s, 'spare', 'カミーラ：なぜ、あたしを殺さない？', 5); s.ph = 'spare'; },
      spare(w, s) { if (quiet(s)) s.clear = true; } } };
  const face2 = (s, e) => T.act(s, { to: s.X(LAIR.stand), look: e });   // 会話の場面：決まった所に立ち、相手を見る
  // 面 4-3（砂漠を走る陸上戦艦ガレオン）：後ろから走って追いつき、艦首の足場を登って、甲板のハッチを破って入る。中を抜けて監房のルヴェンと会い、甲板へ戻って艦橋を壊す。段取りは $C4:5717・$C4:4917（読・測。romtools/scratch/verify/ghgale.py）
  //  面は艦に固定。外の砂は、艦の走る速さ v px／f で後ろへ流れる床（field.js の belt）で、奥の景色も同じ速さで流れる。原作は砂を止めたまま画面を 1 px／f 送り、草と岩だけを流して、走って見せている
  //  guns：舷側の砲台の横、gunY 縦、hatch：[横, 縦, 耐久]、litter：流れる草と岩 [絵, 縦（絵のまん中）]、gap その間 px
  const SHIP = { v: 1, left: 519, stop: 2160, guns: [2248, 2056, 1864, 1672, 1480, 1288, 1192], gunY: 568, hatch: [2216, 440, 160], hb: [-30, 60, -8, 14], litter: [['ghweed', 676], ['ghrock', 682], ['ghtuft', 668], ['ghweed', 706], ['ghtuft', 690], ['ghrock', 712]], gap: 74 };
  function litter(w, s) { const L = SHIP.litter; for (const [i, [pic, y]] of L.entries()) w.enemies.push(thing(s, pic, 0, y, { ally: 1, thru: 1, scenic: 1, hb: [], at: i * SHIP.gap, v: SHIP.v, span: L.length * SHIP.gap, step: driftStep })); }
  // 画面のまわりの長さ e.span で一巡しながら、左へ e.v px／f で流れる物（草・岩・街灯）
  function driftStep(w, s, e) { e.x = s.X(s.camL + lap(e.at - e.v * s.f - s.camL, e.span) - (e.span - VW) / 2); }
  const BOARD = { ph: 'chase', van: null,
    first(w, s) { sight(s, [SHIP.left, SHIP.stop]); sandy(s); litter(w, s); for (const x of SHIP.guns) turret(w, s, x, SHIP.gunY, -Math.PI / 2, { ...TUR, hp: FAC.gun, swing: Math.PI, dmg: harm('light') });
      const [x, y, hp] = SHIP.hatch; s.hatch = thing(s, null, x, y, { type: 'ghhatch', hide: 1, hb: A.pxBoxes(SHIP.hb, PX), ...A.hpOf('g', hp) }); w.enemies.push(s.hatch); say(s, 'start', 'アルベルト：ガレオンに接近したぞ'); A.quake(w, Infinity, 'deck'); },
    goal: { chase: ['艦首の足場から、甲板へ登る', 2342], hatch: ['ハッチを破壊する', (w, s) => s.hatch], open: ['ハッチから中へ入る', SHIP.hatch[0]] },
    steps: {
      chase(w, s) { if (s.hatch.hp <= 0) { s.ph = 'open'; return; } if (s.my(A.footAt(w.m)) > SHIP.hatch[1] + 16 || A.inAir(w.m)) return; say(s, 'hatch', 'アルベルト：ハッチを発見した。破壊すれば、中へ入れそうだ'); s.ph = 'hatch'; },
      hatch(w, s) { if (s.hatch.hp <= 0) s.ph = 'open'; },
      open(w, s) { if (Math.abs(s.mx(w.m.x) - SHIP.hatch[0]) < HIDE.near && s.my(A.footAt(w.m)) < SHIP.hatch[1] + 16 && !A.inAir(w.m)) s.next = '4-3b'; } } };
  const HOLDS = toDoor({ view: [0], door: [3448, 576], to: '4-3c', waves: 1, goal: '監房へ続く戸口を探す', start: 'アルベルト：内部に潜入した。中は迷路のようだ',
    posts: [...[[168, 536], [360, 744], [216, 744], [648, 712], [616, 936], [2936, 280], [2392, 840], [2872, 840], [3000, 936], [2888, 440], [3080, 440]].map(p => ['floor', ...p]),
      ...[[472, 488], [856, 104], [904, 104], [248, 648], [408, 648], [696, 648], [808, 648], [1240, 648], [1512, 648], [1144, 392], [1368, 392], [2456, 216], [2664, 216], [2984, 376], [2392, 648], [2488, 648], [2648, 648], [2760, 648], [2936, 664], [2184, 840], [2872, 776], [1816, 872], [2744, 216], [3272, 216], [3352, 216]].map(p => ['roof', ...p]),
      ...[[408, 184], [1016, 264], [2712, 328], [2104, 552], [1912, 440], [2232, 440], [392, 360]].map(p => ['bug', ...p]), ...[[2088, 120], [2648, 536], [2952, 536], [1384, 808], [2152, 696], [3032, 248]].map(p => ['brd', ...p])] });
  const WARDENS = [...[[456, 104], [1096, 536], [808, 248]].map(p => ['roof', ...p]), ...[[1032, 280], [1176, 280], [1112, 424], [728, 136], [1032, 136], [280, 136], [168, 280], [696, 600], [1128, 680], [392, 280]].map(p => ['man', ...p])];
  const WARD = toDoor({ view: [0], door: [1264, 128], to: '4-3d', goal: 'ルヴェンの監房を探す', posts: WARDENS });
  // 監房：柱を撃って壊すと、ルヴェンと話せる。話し終えると、ルヴェンは右の廊下へ走って逃げる。自機も右の端から出る
  //  ruven：始めの所、by：話しに寄って来る所、away・pace：逃げて行く所と速さ、rest：寄ってから話すまで f
  const LOCK43 = { view: 3, bars: [200, 104], ruven: [72, 131], by: 131, away: 270, pace: 1, rest: 80 };
  const LOCKUP = { ph: 'bars', van: null,
    first(w, s) { const Q = LOCK43; sight(s, [Q.view, Q.view]); s.ruv = stroll(s, 'ghruv', ...Q.ruven, { face: 1 }); w.enemies.push(s.ruv); wreck(w, s, 'grate', ...Q.bars); s.bars = w.enemies.at(-1); s.song = { no: '4B' }; w.m.facing = w.m.lf = -1; },
    goal: { bars: ['監房の柱を撃って壊す', (w, s) => s.bars], meet: 'ルヴェンと話す', near: 'ルヴェンと話す', plan: 'ルヴェンと話す', run: 'ルヴェンを追って、監房を出る', out: ['ルヴェンを追って、監房を出る', CELL.out] },
    steps: {
      bars(w, s) { if (s.bars.hp > 0) return; s.song = { no: '44' }; say(s, 'meet', 'アルベルト：お前が「ボマー」だな？　お前を救出にきた', 6); T.act(s, { look: s.ruv }); s.ph = 'meet'; },
      meet(w, s) { if (!quiet(s)) return; Object.assign(s.ruv, { to: LOCK43.by, pace: LOCK43.pace }); s.wait = LOCK43.rest; s.ph = 'near'; },
      near(w, s) { if (!arrived(s, s.ruv) || --s.wait > 0) return; say(s, 'plan', 'アルベルト：おれが敵を引き付ける。その間に逃げ出すんだ', 6); s.ph = 'plan'; },
      plan(w, s) { if (!quiet(s)) return; s.ruv.to = LOCK43.away; s.ph = 'run'; },
      run(w, s) { if (!arrived(s, s.ruv)) return; s.ruv.hp = 0; s.ph = 'out'; },
      out(w, s) { if (s.mx(w.m.x) > CELL.out) s.next = '4-3f'; } } };
  // 監房を出た後（4-3c と同じ所）：ルヴェンが先に走って格納庫まで案内し、自分の機体に乗って右の口から飛び出す。自機は、来た戸口から甲板へ引き返す（読・測。脚本 $A9:8F2C・9016、romtools/scratch/verify/ghruven.py）
  //  bay：機体の置いてある [横, 床を探し始める縦]、near：この近さ [横, 縦] まで来ると話す、door：来た戸口
  const BAY43 = { bay: [1184, 640], near: [90, 40], door: [184, 400] };
  const ESCORT43 = { ph: 'lead', map: '4-3c', d: { start: [1232, 123] }, van: null, gates: { 0: BAY43.door },
    first(w, s) { const [x, y] = s.d.guide[0][0], [bx, by] = BAY43.bay; sight(s, [0]); s.leg = 0; s.ruv = stroll(s, 'ghruv', x, y, { step: guideStep, leg: 0, at: 1 }); s.jes = unit(s, 'rvn', bx, { pilot: (w2, e) => e.pad || stand, y: ground(s, bx, by), face: 1 }); w.enemies.push(s.jes, s.ruv); w.m.facing = w.m.lf = -1; say(s, 'part', 'ルヴェン：おれは自分のヴァンツァーを取りもどす。外で落ち合おうぜ！'); },
    tick(w, s) { posts(w, s, { ...HIDE, posts: WARDENS }); },
    goal: { lead: ['ルヴェンについて、格納庫へ向かう', (w, s) => s.ruv], talk: 'ルヴェンと話す', board: 'ルヴェンを見送る', leave: 'ルヴェンを見送る', back: ['来た戸口まで引き返す', BAY43.door[0]] },
    steps: {
      lead(w, s) { const [x, y] = BAY43.near; if (s.ruv.at < s.d.guide[0].length || Math.abs(w.m.x - s.ruv.x) > x * PX || Math.abs(w.m.y - s.ruv.y) > y * PX || !quiet(s)) return; say(s, 'jester', 'ルヴェン：おれはこのジェスターで脱出する。先に行かせてもらうぜ', 7); T.act(s, { look: s.ruv }); s.ph = 'talk'; },
      talk(w, s) { if (!quiet(s)) return; Object.assign(s.ruv, { step: strollStep, to: BAY43.bay[0] }); s.ph = 'board'; },
      board(w, s) { if (!arrived(s, s.ruv)) return; s.ruv.hp = 0; s.jes.pad = { mx: 1 }; s.ph = 'leave'; },
      leave(w, s) { if (s.mx(s.jes.x) < s.camL + VW + 40) return; s.jes.hp = 0; s.ph = 'back'; },
      back(w, s) { if (gateAt(w, s, { ...HIDE, gates: ESCORT43.gates }) != null) through(w, s, '4-3e'); } } };
  // 甲板：湧く敵を抜けて左へ進む。画面の左端が stop に来ると止まり、艦橋（上の砲塔）と 3 連の砲を両方壊すと終わる
  //  どちらの砲も beat f で一巡する拍で撃つ。at：弾の出る所（物の位置から前と上へ px）。main は拍の始めの 4 f に 1 発ずつ自機へ。自機が真下や後ろへ入ると、弾の枠 slots が空くたびに、出る所を順に替えて撃ち続ける。枠は、弾が消えた後の火が燃える f の間もふさがる（測。verify/ghtower.py）。tri は aim で自機へ、flat で水平に、3 発ずつ。自機が砲より後ろなら撃たない
  //  scar：壊れた所の絵 [置く枠, 絵]。両方壊れると、艦橋から光の球 dome が広がり、画面は 1 px／f で右の away まで離れる（読・測 $C4:4917 の段 11）
  const TOWER = { stop: 1118, away: 1274, dome: [1185, 353, 52, 0.6, 'blast'], beat: 256, v: 4, main: { wide: [60, 40], scar: [[1152, 320, 1232, 400], 'ghruin45'], at: [[0, -8], [16, 8], [32, 0], [-16, -24]], spot: [1185, 353], hb: [[0, 48, -24, 40], [-32, 48, 0, 32]], hp: 1800, slots: 10, burst: 12 }, tri: { wide: [40, 30], scar: [[1136, 400, 1184, 432], 'ghruin44'], at: [[38, 0], [62, 8], [54, -8]], spot: [1153, 417], hb: [-16, 40, -16, 32], hp: 1200, aim: 64, flat: 192 } };
  function towerShot(w, e, [dx, dy], flat, o) { const x = e.x + dx * PX, y = e.y + dy * PX, a = flat ? 0 : Math.atan2(mark(w, e).y - y, mark(w, e).x - x); return foeOut(w, x, y, TOWER.v * Math.cos(a), TOWER.v * Math.sin(a), harm('burst'), { ...BURST, by: null, lit: 'ghmuz', ...o }); }
  function mainStep(w, s, e) { if (e.hard) return; const Q = TOWER.main, t = s.f % TOWER.beat, L = e.busy = (e.busy || []).filter(b => (w.shots.includes(b.q) ? (b.at = s.f) : s.f - b.at < Q.burst));
    if (w.m.x < e.x ? L.length < Q.slots : t < Q.at.length) { e.turn = (e.turn + 1 || 0) % Q.at.length; L.push({ q: towerShot(w, e, Q.at[w.m.x < e.x ? e.turn : t], false, COMET), at: s.f }); } }
  function triStep(w, s, e) { if (e.hard || w.m.x < e.x) return; const Q = TOWER.tri, t = s.f % TOWER.beat; for (const at of [Q.aim, Q.flat]) if (t >= at && t < at + Q.at.length) towerShot(w, e, Q.at[t - at], at === Q.flat, { art: 'ghbar', se: '4c' }); }
  const DECK = { ph: 'deck', map: '4-3a', d: { start: [2176, 427] }, van: null,
    first(w, s) { sight(s, [TOWER.stop, SHIP.stop]); sandy(s); litter(w, s); s.left = 2; const part = (Q, step) => { const e = thing(s, null, ...Q.spot, { type: 'ghtower', hide: 1, hard: 1, hb: A.pxBoxes(Q.hb, PX), step, ...A.hpOf('g', Q.hp) }); const [box, pic] = Q.scar, end = burn(s, e, Q.wide, () => {}, null);
        e.after = { quiet: 1, go: w2 => { s.patch({ cells: [box], pic: 'vx_shot_' + pic, at: box.slice(0, 2) }); end.go(w2); if (--s.left) return; for (const q of s.band) if (q.hp > 0) slain(w2, q); flash(s, TOWER, 0); s.shine = s.rain = null; s.ph = 'blast'; } }; w.enemies.push(e); return e; };
      s.tower = [part(TOWER.main, mainStep), part(TOWER.tri, triStep)]; say(s, 'start', 'アルベルト：やっと甲板までたどり着いたぞ。いや、この艦をたたく！'); },
    goal: { deck: ['左へ進み、艦橋へ向かう', TOWER.stop + 160], fight: ['艦橋と、その下の砲を壊す', (w, s) => s.tower.find(e => !e.hard)], blast: '艦橋が爆発する', won: 'ブレンダを待つ' },
    steps: {
      deck(w, s) { waves(w, s); if (s.camL > TOWER.stop + 1) return; sight(s, [TOWER.stop, TOWER.stop]); for (const e of s.tower) e.hard = 0; s.ph = 'fight'; },
      fight(w, s) { waves(w, s); },
      blast(w, s) { if (!pan(s, TOWER.away, VW)) return; say(s, ['won', 'ruven'], 'アルベルト：艦橋を破壊した！　ブレンダ、収容を頼む！', 7); s.ph = 'won'; },
      won(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 4-4（ナヴァル要塞の崖）：天井の砲台を壊しながら足場を登り、頂上で要塞警備兵のヴァルチャーと戦う。段取りは $C7:6674 の行と脚本 AC6C（読・測。romtools/scratch/verify/ghnaval.py）
  //  ヴァルチャーは、背中の回転翼を回している間だけ飛べる。翼は体と別の物で、撃ち壊すと、もう飛べない
  //  left・right：画面の左端の範囲、dawn：空と崖が明るくなる色の組 [名前, 画面の上端がこの縦から, 何 px 登るごとに 1 段か]
  //  gate：画面の左端と、自機の足もとの縦が、ここまで来るとボスが来る、top：ボスとの戦いの間の画面の上端、from：ボスの出る所（画面の左端からの横、地図の縦）、fall：最期の爆発の広さ
  //  gap：銃と爆弾の間 f、rotor：翼の [体から上へ px, 耐久, 当たる箱]
  //  cask：続けて落とす爆弾。at 出る所、n 発を 1 発ごとに 1 px／f ずつ速く前へ投げる。up・g：原作の、上への初速と重さ。世界の重力で、落ちるまでの時間が原作と同じになる初速に直す
  //  dart：腹の下から放すロケット弾。sink で wait f 下がってから点火し、push px／f² で前へ、その slope 倍で下へ
  const CLIFF = { left: 515, right: 1280, dawn: ['ghdawn', 940, 72], gate: [960, 248], top: 48, from: [352, 111], fall: [90, 70], gap: [26, 16], rotor: { hp: 1024, hb: [-64, 128, -12, 4] },
    cask: { at: [-30, 16], n: 7, up: 1, g: 0.148 }, dart: { at: -49, sink: 0.31, wait: 60, push: 3 / 16, slope: 1 / 2, hp: 192, hb: [-14, 28, -8, 16] } };
  function caskDrop(w, e) { const Q = CLIFF.cask, f = e.face || -1, n = e.salvo = (e.salvo || 0) + 1, x = e.x + f * Q.at[0] * PX, y = e.y + e.cy + Q.at[1] * PX, h = (y - A.groundAt(x, y)) / PX, t = (Q.up + Math.sqrt(Q.up ** 2 + 2 * Q.g * h)) / Q.g;
    foeOut(w, x, y, f * n, A.getG() * t / FPS / 2 / VPF - h / t, harm('burst', 3), { ...BURST, se: '2a', art: 'ghcask', by: e, lit: null, grav: 1, life: 8, kg: 40 }); if (n === Q.n) { e.salvo = 0; e.br.auto[1] = 0; } }
  // なめらかに寄る（読 $C1:E875・$C4 の同じ係）：速さに、残りの距離の ease 分の 1 を足して、半分にする
  function spring(e, to, ease) { e.v = e.v || { x: 0, y: 0 }; for (const c of ['x', 'y']) { e.v[c] = (e.v[c] + (to[c] - e[c]) / ease) / 2; e[c] += e.v[c]; } }
  // 自分で飛ぶロケット弾の終わり：自機か地形に当たると破裂し、画面から離れすぎると消える。foot：地形に触れる下の端（まん中から px）
  function warhead(w, s, e, hb, dmg = harm('burst', 1), foot = 0) { const hit = touched(w, e, hb), tip = e.y - foot * PX, wall = A.solidAt(e.x, tip) || A.shelfAt(e.x, e.tip ?? tip, tip); e.tip = tip; if (hit) A.hurt(w, dmg); if (hit || wall) { e.hp = 0; A.blastAdd(w, 'ghend', e.x, e.y); } else if (strayed(s, s.mx(e.x) - s.camL, s.my(e.y) - s.camT)) { e.hp = 0; e.fled = 1; } }
  function dartStep(w, s, e) { const Q = CLIFF.dart; if (e.t > Q.wait) { if (e.t === Q.wait + 1) A.seOut(w.m, '2a'); e.vx += e.face * Q.push * VPF; e.vy -= Q.push * Q.slope * VPF; } e.x += e.vx / FPS; e.y += e.vy / FPS;
    warhead(w, s, e, Q.hb, harm('burst', 4)); }
  // 荷台を引く機体（面 9-8 の B26A。測：romtools/scratch/verify/ghtug.py）：しゃがむと荷台のふたが開き、真上へミサイルを 2 発、every f おきに撃つ。ミサイルは画面の上へ抜けて弧の頂を回り、撃ってから over f 後に、その時の自機の真上から落ちてくる
  //  kneel：しゃがむ姿のコマと 1 コマの f、bay：ふたの中のコマの並び（1 発分 every f。2 発目は other 足した番号）、fire：その何 f めに放すか、at：放す所［後ろ, 上］px を発ごとに、up：昇る始めの速さと加速 px／f、down：落ちる速さ、clear・out：画面の上の端から何 px 上で待つか・落ち始めるか、hb：弾の箱
  const BAY98 = { kneel: [8, 9, 10], beat: 6, every: 27, turn: 2, lift: [11, 12, 13, 14, 15, 16, 17], other: 8, open: 18, hang: 18, fire: 7, at: [[8, 45], [24, 45]], up: [4, 0.094], down: 4.03, over: 119, clear: 32, out: 18, hb: [-4, 8, -4, 8] };
  function vlsStep(w, s, e) { const Q = BAY98, top = s.Y(s.camT - Q.clear); if (e.t < Q.over) { e.vy += Q.up[1] * FPS * VPF; e.y = Math.min(e.y + e.vy / FPS, top); e.tail = e.y < top ? 'ghvls' : null; return; }
    if (e.t === Q.over) { Object.assign(e, { x: mark(w, e.by).x, y: s.Y(s.camT - Q.out), vy: -Q.down * VPF, fr: 1, tail: 'ghvls' }); return; } e.y += e.vy / FPS; warhead(w, s, e, Q.hb, harm('heavy', e.rank)); }
  function tugStep(w, s, e) { const Q = BAY98, b = e.br; mindStep(w, s, e); e.kneel = A.clamp((e.kneel || 0) + (b.duck ? 1 : -1), 0, Q.beat * Q.kneel.length); e.act = e.kneel ? Q.kneel[Math.ceil(e.kneel / Q.beat) - 1] : null; if (!b.bay) return;
    const n = Math.floor((b.bay - 1) / Q.every), t = (b.bay - 1) % Q.every, k = Math.floor(t / Q.turn); if (n >= Q.at.length) { b.bay = 0; return; } b.bay++;
    if (k < Q.lift.length) e.act = Q.lift[k] + n * Q.other; else if (t < Q.hang) e.act = Q.open; if (t !== Q.fire) return;
    const [back, up] = Q.at[n]; A.seOut(w.m, '2a'); w.enemies.push(thing(s, 'ghvls', s.mx(e.x) - e.face * back, s.my(e.y + e.cy) - up, { hard: 1, by: e, rank: e.rank, vy: Q.up[0] * VPF, step: vlsStep, hb: [], hp: 1 })); }
  const dartDrop = (w, s, e) => w.enemies.push(thing(s, 'ghrkt', s.mx(e.x), s.my(e.y + e.cy) - CLIFF.dart.at, { face: e.face || -1, vy: -CLIFF.dart.sink * VPF, step: dartStep, hb: A.pxBoxes(CLIFF.dart.hb, PX), ...A.hpOf('g', CLIFF.dart.hp) }));
  function rotorStep(w, s, r) { const e = s.boss; r.x = e.x; r.y = e.y + e.cy + POSE.ghvlt.hub[e.fr || 0] * PX; r.face = e.face; r.fr = r.t & 1; r.hard = e.hard; if (s.ph !== 'fight') { r.hp = 0; r.fled = 1; } }
  function vulture(w, s) { const Q = CLIFF, x = Math.min(s.camL + Q.from[0], s.W - 40), e = s.boss = unit(s, 'vlt', x, { face: -1, hard: 1, shut: 1, y: s.Y(Q.from[1]) - UNIT.vlt.cy, shoot: (w2, q, k) => (k === 2 ? dartDrop(w2, s, q) : k ? caskDrop(w2, q) : fire(w2, q)), say: () => say(s, 'boss', '要塞警備兵：ヴァンツァーがたった１機で、この要塞を攻撃するのか！？', 6) });
    e.br.gap = Q.gap.map(n => n - 5); const end = burn(s, e, Q.fall, () => { say(s, 'won', 'アルベルト：ブレンダ！　どこにいる！？'); s.ph = 'won'; });
    e.after = { quiet: 1, go: w2 => { say(s, 'fell', '要塞警備兵：ま……まさか、このヴァルチャーが！！'); e.pad = stand; e.fly = 0; end.go(w2); } };
    const r = thing(s, 'ghrot', x, Q.from[1] - POSE.ghvlt.hub[0], { step: rotorStep, hb: A.pxBoxes(Q.rotor.hb, PX), onFell: () => { e.br.broke = 1; }, ...A.hpOf('g', Q.rotor.hp) }); w.enemies.push(e, r); }
  const NAVAL = { ph: 'climb', van: null,
    posts: [...[[1256, 1384], [1128, 1816], [680, 1576], [712, 600]].map(p => ['how', ...p]), ...[[808, 1864], [936, 1864], [1064, 1864], [616, 1640], [824, 1640], [1064, 1672], [1336, 1736], [1192, 1544], [872, 1416], [552, 1128], [648, 1128], [776, 1128], [1048, 1128], [1160, 1128], [1336, 1128], [1016, 1000], [1192, 1000], [760, 1000], [728, 840], [824, 920], [1000, 840], [1192, 840], [1336, 920], [1400, 1000], [1352, 712], [1192, 712], [1016, 712], [760, 712]].map(p => ['stal', ...p])],
    first(w, s) { sight(s, [CLIFF.left, CLIFF.right]); const [to, , per] = CLIFF.dawn; s.skinTo = { to, per, stay: 0, then: [], f: 0 }; say(s, 'start', 'アルベルト：砲台を破壊しながら、崖を上らねばならないのか'); },
    tick(w, s) { s.skinTo.f = Math.max(0, CLIFF.dawn[1] - s.camT); },
    goal: { climb: ['足場を登り、崖の頂上へ出る', (w, s) => ({ x: s.X(CLIFF.gate[0] + VW / 2), y: s.Y(CLIFF.gate[1]) })], fight: [(w, s) => s.boss.br.broke ? '飛べなくなったヴァルチャーを倒す' : 'ヴァルチャーを倒す（背中の回転翼を壊すと、飛べなくなる）', (w, s) => s.boss], burn: 'ヴァルチャーが崩れ落ちる', won: 'ブレンダの収容を待つ' },
    steps: {
      climb(w, s) { posts(w, s, { ...HIDE, posts: NAVAL.posts }); waves(w, s); const [x, y] = CLIFF.gate; if (s.camL < x || A.inAir(w.m) || s.my(A.footAt(w.m)) > y) return; sight(s, [s.camL, s.camL]); s.lim[3] = CLIFF.top + VH; s.song = { no: '4A' }; vulture(w, s); s.ph = 'fight'; },
      fight() {}, burn() {},
      won(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 4-5（ナヴァル要塞の中）：台地の上の通気口を撃ち壊して中へ降り（4-5a）、縦に長い迷路を登って荷電粒子砲を壊し（4-5b）、出口で浮く戦車を倒す（4-5c）。段取りは $C7:6674 からの行と $C4:4917（読・測。romtools/scratch/verify/ghcore.py）
  //  left：画面の左端の始まり、duct：要塞の中へ続く通気口の横（ほかの 2 つは行き止まり）
  const PLATEAU = { left: 515, duct: 2929,
    posts: [['vent', 2129, 193], ['vent', 2513, 513], ['vent', 2929, 209], ['drum', 2353, 417], ['drum', 1521, 305], ['drum', 1569, 305], ['tank', 2433, 520], ['tank', 2625, 520], ['tank', 2849, 216],
      ...[[824, 280], [856, 200], [952, 280], [1448, 232], [2040, 136], [2248, 136], [2344, 184], [2360, 280], [2376, 360], [2680, 360], [2712, 296], [2712, 168], [2728, 104], [2872, 104], [3000, 136]].map(p => ['stal', ...p]), ...[[1512, 136], [1688, 136]].map(p => ['stub', ...p]), ...[[1352, 360], [1688, 200], [2712, 408]].map(p => ['roof', ...p])] };
  const SUMMIT = { ph: 'seek', van: null,
    first(w, s) { sight(s, [PLATEAU.left]); say(s, 'start', 'ルヴェン：この中の一つが、粒子砲のある場所につながっているはずだ。ダクトを破壊して、内部に侵入しろ！', 6); },
    tick(w, s) { posts(w, s, { ...HIDE, posts: PLATEAU.posts }); },
    goal: { seek: '台地の上のダクトを撃ち壊し、要塞の中へ続く物を探す', enter: '要塞の中へ降りる' },
    steps: {
      seek(w, s) { waves(w, s); if (A.inAir(w.m) || !quiet(s)) return; const x = s.mx(w.m.x), y = s.my(A.footAt(w.m)), q = (s.ducts || []).find(([a, b]) => Math.abs(a - x) < HIDE.near && y > b && y < b + 64); if (!q) return;
        if (q[0] === PLATEAU.duct) { say(s, 'enter', 'アルベルト：ここが、要塞内部に通じるダクトに間違いないようだ！'); s.ph = 'enter'; } else { s.ducts = s.ducts.filter(p => p !== q); say(s, 'wrong', 'アルベルト：ちっ！　要塞への入り口は、別のダクトか！'); } },
      enter(w, s) { if (quiet(s)) s.next = '4-5b'; } } };
  //  deck：いちばん上の甲板の縦。left・right：画面の左端の範囲（撃つ間は left で止まり、撃ち終わると right まで開く）。wait：会話と会話の間 f
  //  gun：荷電粒子砲（絵のまん中）と耐久。hb は砲身の付け根と、前へ伸びる砲身（読 $C2:CEC6）。ray：光線の [砲のまん中から左と上へ px, 縦の広さ px, 長さ f, 終わりに細くなる f]。原作の光線は 1 f ごとにでたらめに色が替わるが、点滅は目に悪いので、色をゆっくり替える【案】
  const REACTOR = { left: 515, right: 1024, deck: 256, wait: [80, 50], gun: { at: [864, 192], hp: 3072, hb: [[-8, 96, -56, 120], [-136, 144, -24, 48]], fall: [120, 90] }, ray: { at: [-80, 36], high: 71, len: 332, fade: 60, hue: 480 },
    posts: [...[[1048, 2968], [1176, 2968], [1320, 2968], [856, 2152], [904, 2184], [632, 1656], [728, 1656]].map(p => ['sprout', ...p]), ...[[1624, 2280], [1032, 2376], [712, 1832], [824, 1016], [664, 1016], [1048, 1288]].map(p => ['hang', ...p]),
      ...[[1688, 2808], [1720, 2392], [1736, 1480]].map(p => ['sock', ...p, -1]), ...[[584, 2248], [600, 1400], [552, 1176], [840, 1160], [1656, 1304]].map(p => ['sock', ...p, 1]), ...((BR.posts || {})['4-5b'] || []).filter(q => q[2] === 'B81C').map(([x, y]) => ['bug', x, y])] };
  function rayStep(w, s, e) { const Q = REACTOR.ray, t = e.lit === undefined ? Q.len : s.f - e.lit; if (t >= Q.len) { e.beam = null; return; }
    const k = Math.min(1, t / 20, (Q.len - t) / Q.fade), h = Q.high * k, x = s.camL - s.mx(e.x); e.beam = { at: [x, -Q.at[1] + (Q.high - h) / 2], size: [Q.at[0] - x, h], hue: 360 * t / Q.hue }; }
  const SHAFT = { ph: 'climb', van: null,
    first(w, s) { const Q = REACTOR.gun; sight(s, [REACTOR.left]); s.gun = thing(s, 'ghpbc', ...Q.at, { hard: 1, hb: A.pxBoxes(Q.hb, PX), step: rayStep, ...A.hpOf('g', Q.hp) });
      const end = burn(s, s.gun, Q.fall, () => { w.enemies.push(thing(s, 'ghpbc', ...Q.at, { fr: 1, ally: 1, thru: 1, hb: [] })); s.wave = REACTOR.wait[1]; s.ph = 'calm'; }); s.gun.after = { quiet: 1, go: w2 => { s.gun.fr = 1; end.go(w2); } }; w.enemies.push(s.gun); say(s, 'start', '要塞警備兵：敵軍のヴァンツァーが侵入した！　守備隊は、ただちにＤブロックに集結せよ！', 6); },
    goal: { climb: ['要塞の中を登り、荷電粒子砲を探す', (w, s) => s.gun], fight: ['荷電粒子砲を壊す', (w, s) => s.gun], burn: '荷電粒子砲が崩れる' },
    steps: {
      climb(w, s) { posts(w, s, { ...HIDE, posts: REACTOR.posts }); waves(w, s); if (A.inAir(w.m) || s.my(A.footAt(w.m)) > REACTOR.deck + 8 || !quiet(s)) return; const x = Math.max(REACTOR.left, s.camL); s.pan = x; s.ph = 'near'; },
      near(w, s) { const Q = REACTOR; s.pan = Math.max(Q.left, s.pan - 2); sight(s, [s.pan, s.pan]); if (s.pan > Q.left) return; s.pan = 0; say(s, 'found', '司令官：むざむざと、粒子砲をやらせてたまるか！　エネルギーを充てんしろっ！', 6); s.wave = Q.wait[0]; s.ph = 'charge'; },
      charge(w, s) { if (!quiet(s) || s.wave-- > 0) return; say(s, 'charge', 'アルベルト：発射するのか？　まずいっ！！　ブレンダ、よけろっ！'); s.wave = REACTOR.wait[1]; s.ph = 'aim'; },
      aim(w, s) { if (!quiet(s) || s.wave-- > 0) return; s.gun.lit = s.f; A.seOut(w.m, '67'); say(s, 'ray', 'アルベルト：ブレンダ！　大丈夫かっ！？', 6); s.ph = 'ray'; },
      ray(w, s) { if (!quiet(s) || s.gun.beam) return; sight(s, [REACTOR.left, REACTOR.right]); s.gun.hard = 0; s.ph = 'fight'; },
      fight(w, s) { waves(w, s); }, burn() {},
      calm(w, s) { if (s.wave-- > 0) return; say(s, 'won', 'ブレンダ：アルベルト！　応答して！', 6); s.ph = 'won'; },
      won(w, s) { if (quiet(s)) s.next = '4-5c'; } } };
  // 出口の浮く戦車：長い通路を右へ走る自機を、後ろから追ってくる。画面は勝手に進み、自機は走り続ける（cam.js の runner。原作の画面は 5 px／f〔測〕で、ヴァルケンの同じ形の場面にそろえて、歩きの最高速にする）
  //  行動の脚本 A8A8 で、画面の左側を行き来しながら右へ撃つ。いつも右を向く（絵は右向き）
  //  halls：通路を、原作の地図の何枚分つなぐか、view：始めの画面の左端、from：始めの居場所 [画面の左端からの横, 縦]。lines：入ってくる脚本 A87E が始める会話、shell：砲弾 [絵の角度, 出る所（位置から右と下へ px）] のうち、自機に近い角の物。v 速さ px／f。kick：撃った後に砲身がはね上がって戻る姿 [撃ってから何 f まで, コマ]（測）
  //  rack：ロケット弾 3 発。at 出る所、x・y 並ぶ所（画面の px）、ease 並ぶ所へ寄る割合（spring。測）、wait 点火まで f、push 加速 px／f²、top 速さの限り
  const EXIT = { halls: 16, view: 634, from: [-80, 62], lines: { 0x507D: ['boss', '司令官：きさま！　よくも粒子砲を！', 6] }, hb: [-108, 160, 22, 48], fall: [150, 80], shell: { v: 8 }, kick: [[6, 1], [12, 2], [28, 3], [30, 4], [32, 5], [34, 6], [36, 7], [38, 6], [40, 5], [42, 4], [58, 3], [66, 2], [67, 1], [68, 8]],
    rack: { at: [-66, 40], x: 20, y: [30, 101, 172], ease: 16, wait: 69, push: 0x1200 / 65536, top: 0x18, hb: [-20, 40, -6, 12], hp: 192 } };
  function hoverFire(w, e, k) { const s = w.st; if (k) { for (const y of EXIT.rack.y) w.enemies.push(thing(s, 'ghlrk', s.mx(e.x) + EXIT.rack.at[0], s.my(e.y) + EXIT.rack.at[1], { to: y, step: rackStep, rank: 2, hb: A.pxBoxes(EXIT.rack.hb, PX), ...A.hpOf('g', EXIT.rack.hp) })); A.seOut(w.m, '2a'); return; }
    const Q = EXIT.shell, B = bore(w, e, GUN), [x, y] = B.at; e.shot = e.t;
    foeOut(w, e.x + e.face * x * PX, e.y + y * PX, e.face * Q.v * Math.cos(B.a) + s.scroll / VPF, Q.v * Math.sin(B.a), harm('burst', 1), { ...BURST, art: 'ghfusee', by: e, lit: 'ghmuz', se: '4c' }); }
  function rackStep(w, s, e) { const Q = EXIT.rack; if (e.t <= Q.wait) { e.x += s.scroll / FPS; spring(e, { x: s.X(s.camL + Q.x), y: s.Y(s.camT + e.to) }, Q.ease); } else { if (e.t === Q.wait + 1) A.seOut(w.m, '2a'); e.vx = Math.min(Q.top, e.vx / VPF + Q.push) * VPF; e.x += (e.vx + s.scroll) / FPS; } warhead(w, s, e, Q.hb, harm('burst', e.rank)); }
  function hoverStep(w, s, e) { e.br.go = 1; glide(s, e, think(w, s, e)); soar(s, e, e.br); const k = e.shot !== undefined && EXIT.kick.find(q => e.t - e.shot < q[0]); e.fr = k ? k[1] : 0; }
  const LASTGATE = { ph: 'meet', van: null, lines: EXIT.lines, segs: D && Array.from({ length: EXIT.halls }, (_, i) => [0, D['4-5c'].W, i * D['4-5c'].W]),
    tick(w, s) { RUN.autoScroll(s, s.camL < s.W - VW - 1, w.m); },
    first(w, s) { s.rain = { pic: 'ghbeam', at: [-55, 0], pace: [6 / 5, 0] }; const Q = EXIT, e = s.boss = wakes(s, { type: 'ghhvt', pic: 'ghhvt', ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: 1, vx: 0, vy: 0, keep: 1, free: 1, hover: 1, rank: 1, def: 'C088', car: A.VCAR.ghhvt, x: s.X(Q.view + Q.from[0]), y: s.Y(Q.from[1]), hb: A.pxBoxes(BR.foes.C088.box[0], PX), drive: hoverStep, shoot: hoverFire }, 0);
      Object.assign(e, A.hpOf('g', tough(e))); e.after = burn(s, e, Q.fall, () => { s.ph = 'won'; }); cue(s, e, 'A87E'); w.enemies.push(e); },
    goal: { meet: '出口をふさぐ敵にそなえる', fight: ['浮く戦車を倒す', (w, s) => s.boss], burn: '戦車が崩れ落ちる', won: '要塞を出る' },
    steps: {
      meet(w, s) { if (s.boss.br.id !== 'A8A8') return; s.song = { no: '4A' }; s.boss.hard = 0; s.ph = 'fight'; },
      fight() {}, burn() {},
      won(w, s) { s.clear = true; } } };
  // 面 4-8（砂漠の巡航ミサイル）：右の端で巡航ミサイルにねらわれ、盾の博士サカタの機体が前に出て受け止める。段取りは $C4:6161（読・測。romtools/scratch/verify/ghcruise.py）。終わりのサファドとの交信は、会話だけの面 4-1 から移した
  //  stop：止まった画面の左端、lean：その手前から寄る px、stand：会話の間に自機が立つ横、doc：サカタの [出る横, 盾を構えて立つ横, 受け止めた後に立つ横, 去る横]（どれも画面の左端から）、fly：ミサイル [出る f, 縦（世界の px）, 速さ px／f]。最後の 1 発が盾に当たる
  //  nose：ミサイルの頭と、盾の前の面（位置から px）。kick：受けた機体が跳ね飛ばされる速さ [後ろ, 上] px／f（測：19 px 浮いて 33 f 飛ぶ）。弾の勢い（1300 kg × 42 m/s）だけでは後ろへ 0.5 px／f なので、残りは爆風【案】。ride：飛ぶ間 f
  const CRUISE = { left: 562, stop: 4063, lean: 31, stand: 47, doc: [-30, 69, 168, 300], fly: [[96, 200, 4], [128, 153, 4], [160, 155, 4], [160, 253, 5]], nose: [24, 16], kick: [2.55, 2.37], ride: 33, hb: [-24, 40, -6, 12], posts: [[1384, 184], [1656, 200], [2296, 216], [2664, 168], [3112, 248], [3784, 280]].map(p => ['tub', ...p]) };
  function cruiseStep(w, s, e) { const Q = CRUISE, d = s.doc; e.x -= e.v * PX; e.fr = e.t >> 1 & 1; if (s.mx(e.x) < s.camL - 40) { e.hp = 0; return; } if (!e.last) return;
    const me = touched(w, e, Q.hb); if (!me && e.x - Q.nose[0] * PX > d.x + Q.nose[1] * PX) return;
    e.hp = 0; A.blastAdd(w, 'ghend', e.x - Q.nose[0] * PX, e.y); if (me) A.hurt(w, harm('burst')); else { const j = A.airK() * VPF * A.trunkM(d.w.m); A.shove(d, d.w.m.x, d.w.m.y, -Q.kick[0] * j, Q.kick[1] * j); d.pad = eastward(-1); } }   // 世界の重力で、原作と同じ弧になる
  const toDoc = s => T.act(s, { to: s.X(s.camL + CRUISE.stand), look: s.doc });
  const eastward = mx => ({ mx, jump: false, ax: Infinity });   // 東を向いたまま、mx で歩く
  const CRUISER = { ph: 'road', van: null,
    first(w, s) { sight(s, [CRUISE.left, CRUISE.stop]); },
    goal: { road: ['砂漠を東へ抜ける', CRUISE.stop + VW / 2], warn: 'ミサイルにそなえる', shield: 'ミサイルにそなえる', back: ['盾の機体と話す', (w, s) => s.doc], doc: ['盾の機体と話す', (w, s) => s.doc], part: '盾の機体を見送る', gone: 'サファド総司令に報告する', peace: 'サファド総司令に報告する' },
    steps: {
      road(w, s) { posts(w, s, { ...HIDE, posts: CRUISE.posts }); waves(w, s); if (!pan(s, CRUISE.stop, CRUISE.lean)) return; s.song = { no: '17' }; say(s, 'warn', 'ブレンダ：気をつけて！　敵の巡航ミサイルが、そっちへ向かっているわ'); T.act(s, { to: s.X(s.camL + CRUISE.stand) }); s.ph = 'warn'; },
      warn(w, s) { if (!quiet(s)) return; const x = s.camL + CRUISE.doc[0]; s.song = { no: '23' }; s.doc = unit(s, 'sak', x, { pilot: (w2, e) => e.pad || stand, y: ground(s, x, 200), face: 1, pad: eastward(1) }); w.enemies.push(s.doc); s.wave = 0; s.ph = 'shield'; },
      shield(w, s) { const Q = CRUISE; s.wave++; if (s.mx(A.haltX(s.doc.w.m)) > s.camL + Q.doc[1]) s.doc.pad = eastward(0); for (const [i, [f, y, v]] of Q.fly.entries()) if (f === s.wave) { w.enemies.push(s.shot = thing(s, 'ghcrm', s.camL + VW + Q.nose[0], y, { v, last: i === Q.fly.length - 1, hard: 1, hb: A.pxBoxes(Q.hb, PX), step: cruiseStep })); A.seOut(w.m, '8b'); }
        if (s.shot && s.shot.last && s.shot.hp <= 0) { s.wave = 0; s.ph = 'back'; } },
      back(w, s) { if (++s.wave === CRUISE.ride) s.doc.pad = eastward(0); if (s.wave < 60) return;   // 飛ぶ間は勢いに逆らわず、着いてから踏んばる
        s.doc.pad = eastward(1); if (s.mx(s.doc.x) < s.camL + CRUISE.doc[2]) return; s.doc.pad = { mx: 0, jump: false, ax: w.m.x }; s.song = { no: '22' }; say(s, ['doc', 'who'], 'サカタ：わしはシールド工学者のＤｒ．サカタという者だ。この戦場では、わしの開発したシールドをテストしている', 8); toDoc(s); s.ph = 'doc'; },
      doc(w, s) { if (!quiet(s)) return; s.doc.pad = { ...eastward(1), jump: true }; s.ph = 'part'; },
      part(w, s) { if (s.mx(s.doc.x) < s.camL + CRUISE.doc[3]) return; s.doc.hp = 0; say(s, 'gone', 'アルベルト：あっ、まてっ！'); s.ph = 'gone'; },
      gone(w, s) { if (!quiet(s)) return; say(s, ['peace', 'ship'], 'サファド：ごくろうだった。これを機に、和平交渉を進めてみようと思う。君たちには、礼として戦艦を贈りたい', 8); s.ph = 'peace'; },
      peace(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 5-6（故郷の街）：機体を降りて実家へ歩き、隣人リンカーに会う。政府軍の可変機に見つかり、機体まで走って戻って倒し、街を東へ抜けた所でジェノスと戦う。段取りは $C7:6ED1、人と機体の脚本は C284・C2E6・C31E・A49E・B73A（読・測。romtools/scratch/verify/ghhome.py）
  //  left・house・out：画面の左端が止まる所（機体のある所・実家の前・街の東の外）、park：機体、link：リンカーが [出る横, 会話の後に寄る横]、call：彼が自機に気づく間 px、near：話す時の間、floor：道の床
  //  lav：可変機が [出る横（画面の左端から）, 出る縦, 降りて立つ横（同じ）]、drag：画面が左へ戻る間、右の端が自機から離れてよい px。hp：可変機とジェノスの耐久。merc：ジェノスが [出る横, 止まる横]（画面の左端から）
  const HOMETOWN = { left: 512, house: 1024, out: 3585, park: 608, link: [1304, 1248], call: 168, near: 28, floor: 432, lav: [287, 138, 201], drag: 72, hp: [180, 640], merc: [288, 208] };
  const toLink = (w, s) => T.act(s, { look: s.link }), pacing = mx => ({ mx, jump: false }), hulk = (w, s) => { if (w.m.crew && !(s.mech.hp > 0)) s.lost = '機体を壊された'; };   // hulk：降りている間に機体を壊されたら失敗
  const HOMECOMING = { ph: 'walk', van: null,
    first(w, s) { const Q = HOMETOWN; sight(s, [Q.left, Q.house]); s.mech = RD.afoot(w, [s.X(Q.park), s.Y(Q.floor)]); s.link = walker(s, 'ghvil', Q.link[0], Q.floor - MAN.h); w.enemies.push(s.link); say(s, 'start', 'アルベルト：ヴァンツァーでは目立つな。降りて行こう', 5); },
    goal: { walk: ['右へ歩き、実家へ行く', HOMETOWN.link[0]], door: '隣人と話す', who: ['隣人のそばへ行く', (w, s) => s.link], talk: '隣人と話す', grief: '隣人を見送る', found: '敵の機体から逃げる', flee: ['左へ走り、自分の機体まで戻る', HOMETOWN.park], lost: ['自分の機体に乗る', HOMETOWN.park], jet: ['機体に乗り、変形する機体を倒す', (w, s) => (w.m.crew ? s.mech : s.lav)], part: '敵の機体を見送る', street: ['街を抜けて、右の外へ出る', HOMETOWN.out + VW / 2], merc: 'ジェノスと話す', duel: ['ジェノスと戦う', (w, s) => s.gen], won: 'ジェノスと話す' },
    steps: {
      walk(w, s) { if (s.mx(s.link.x) - s.mx(w.m.x) > HOMETOWN.call) return; s.song = { no: '20' }; say(s, 'door', 'アルベルト：ここだ。ドアが、ふさがれている'); toLink(w, s); s.ph = 'door'; },
      door(w, s) { if (!quiet(s)) return; s.link.to = HOMETOWN.link[1]; if (!arrived(s, s.link)) return; say(s, 'who', 'リンカー：お前……アルベルトじゃないか！'); toLink(w, s); s.ph = 'who'; },
      who(w, s) { if (!quiet(s) || !upTo(w, s, s.link, HOMETOWN.near)) return; say(s, 'talk', 'リンカー：あんたの両親は、アーク大佐に処刑されたよ', 7); toLink(w, s); s.ph = 'talk'; },
      talk(w, s) { if (!quiet(s)) return; s.link.to = s.camL - 32; if (!arrived(s, s.link)) return; s.link.hp = 0; say(s, 'grief', 'アルベルト：おれは、何もしてやれなかった'); T.act(s, {}); s.ph = 'grief'; },
      grief(w, s) { if (!quiet(s)) return; const [x, y] = HOMETOWN.lav; s.song = { no: '09' }; s.lav = unit(s, 'lav', s.camL + x, { pilot: (w2, e) => e.pad || stand, face: -1, hard: 1, y: s.Y(s.camT + y) - 29 * PX, pad: pacing(-1) }); w.enemies.push(s.lav); say(s, 'found', '（通信）手配の男を発見した。捕獲する！'); s.ph = 'found'; },
      found(w, s) { if (s.mx(A.haltX(s.lav.w.m)) < s.camL + HOMETOWN.lav[2]) s.lav.pad = stand; if (!quiet(s)) return; rouse(s, s.lav, 'C31E'); s.edge = s.lim[1] - VW; s.ph = 'flee'; },
      flee(w, s) { const Q = HOMETOWN; hulk(w, s); s.edge = Math.max(Q.left, Math.min(s.edge, Math.max(s.edge - 1, s.mx(w.m.x) + Q.drag - VW))); sight(s, [Q.left, s.edge]); if (s.edge > Q.left) return;
        Object.assign(s.lav, { hard: 1, step: null, pad: stand }); say(s, 'lost', 'ブレンダ：しっかりして！　キャリアーは街の外に回しておくわ', 6); s.ph = 'lost'; },
      lost(w, s) { hulk(w, s); if (!quiet(s)) return; bout(rouse(s, s.lav, 'A49E'), HOMETOWN.hp[0], (w2, e) => { say(s, 'report', '（通信）このままではまずい。陸上部隊、あとは頼む'); s.ph = 'part'; }); s.ph = 'jet'; },
      jet: hulk,
      part(w, s) { const e = s.lav; if (!quiet(s)) return; e.pad = run(-1); s.lim[0] = 0; if (!A.awayGone(w, e)) return; e.hp = 0; sight(s, [HOMETOWN.left, HOMETOWN.out]); s.song = { no: '19' }; s.ph = 'street'; },
      street(w, s) { waves(w, s); if (w.m.crew || s.camL < HOMETOWN.out - 1 || waving(w)) return; sight(s, [HOMETOWN.out, HOMETOWN.out]); const x = s.camL + HOMETOWN.merc[0]; s.song = { no: '48' }; s.gen = unit(s, 'merc', x, { step: null, face: -1, hard: 1, pad: pacing(-1), y: ground(s, x, HOMETOWN.floor - 76) }); w.enemies.push(s.gen); s.ph = 'merc'; },
      merc(w, s) { const e = s.gen; if (!s.met) { if (s.mx(A.haltX(e.w.m)) > s.camL + HOMETOWN.merc[1]) return; e.pad = stand; s.met = 1; say(s, 'merc', 'ジェノス：お前を倒せとの命令だ', 6); T.act(s, { look: e }); return; }
        if (!quiet(s)) return; bout(rouse(s, e, 'B73A'), HOMETOWN.hp[1], (w2, q) => { say(s, 'won', 'ジェノス：いずれにせよ、お前は私が倒す。さらば！', 6); s.ph = 'won'; }); s.ph = 'duel'; },
      duel() {},
      won(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 5-7（大統領官邸）：下の階を右へ、棚の塔を上って、上の階を左の奥の執務室へ。大統領は偽物で、フェルダーが使っている。2 人が去ると、守備隊に追われながら来た道を戻り、左の端から出る。段取りは $C7:6E40、人の脚本は C0CC・C120・C140・C160（読・測。romtools/scratch/verify/ghpal.py）
  //  left・right：画面の左端が動ける範囲。office：奥の部屋に入ったと見る [画面の左端, 画面の上端]、desk：そこで画面が止まる所。fake・chief：偽の大統領とフェルダーの [横, 縦]。guards：扉の兵の [横, 縦]、halt：兵が呼び止める間 [近い, 遠い, 縦]、back：その後に離れる間 px
  //  rush：守備隊の機体が [出る横, 止まる横]（画面の左端から）、hp その耐久。pace：2 人が走る速さ px／f【案】。stairs：棚の塔の横、door：左の出口の横
  const PALACE = { left: 530, right: 2816, office: [1073, 64], desk: 944, fake: [984, 168], chief: [968, 168], guards: [[952, 392], [1400, 168]], halt: [8, 72, 40], back: 160, rush: [262, 208], hp: 300, stairs: 2608, pace: 2, door: 566, ahead: 242, tall: 200,
    posts: [...[1304, 1576, 1608, 1944, 2312, 2776].map(x => ['sen', x, 408]), ...[2760, 2392, 2328, 1768, 1720].map(x => ['sen', x, 152])] };
  function usherStep(w, s, e) { const Q = PALACE, d = e.x - w.m.x, gap = Math.abs(d) / PX; if (!e.met && gap > Q.halt[0] && gap < Q.halt[1] && Math.abs(e.y - w.m.y) < Q.halt[2] * PX) { e.met = 1; say(s, 'halt', '兵士：きさま！　何者だっ！？', 3); }
    if (e.met && gap < Q.back) e.to = s.mx(w.m.x) + Math.sign(d) * Q.back; strollStep(w, s, e); if (!e.met) e.face = -Math.sign(d); }
  const PALACES = { ph: 'in', van: null,
    first(w, s) { const Q = PALACE, quick = { pace: Q.pace }; sight(s, [Q.left, Q.right]); s.fake = stroll(s, 'ghpres', ...Q.fake, { ...quick, face: 1 }); s.chief = stroll(s, 'ghfel', ...Q.chief, { ...quick, face: 1 }); w.enemies.push(s.fake, s.chief, ...Q.guards.map(p => stroll(s, 'ghsol', ...p, { step: usherStep }))); say(s, 'start', 'アルベルト：よし！　突っこむぞ！'); },
    goal: { in: ['首相の執務室へ行く（右の奥から上の階へ）', (w, s) => s.my(w.m.y) > 260 ? { x: s.X(PALACE.stairs), y: s.Y(400) } : s.fake], shut: ['首相に会う', (w, s) => s.fake], near: ['首相に会う', (w, s) => s.fake], fake: '首相と話す', come: '首相と話す', usher: '首相と話す', run: '首相と話す', hunt: '首相と話す', out: ['来た道を戻り、左の出口から脱出する', (w, s) => s.my(w.m.y) < 200 ? { x: s.X(PALACE.stairs), y: s.Y(152) } : { x: s.X(PALACE.door), y: s.Y(400) }], end: '官邸から脱出する' },
    steps: {
      in(w, s) { const Q = PALACE; posts(w, s, Q); if (s.camL <= Q.office[0] && s.camT < Q.office[1]) s.ph = 'shut'; },
      shut(w, s) { if (pan(s, PALACE.desk)) s.ph = 'near'; },
      near(w, s) { const gap = s.mx(w.m.x) - PALACE.fake[0]; if (!quiet(s) || gap < PALACE.halt[0] || gap > PALACE.halt[1]) return; s.song = { no: '0A' }; say(s, 'fake', '大統領：わ、私は、どうすればよいでしょうか、フェルダー様……', 8); T.act(s, { look: s.fake }); s.ph = 'fake'; },
      fake(w, s) { if (!quiet(s)) return; const x = s.camL + PALACE.rush[0]; s.song = { no: '0B' }; s.rush = unit(s, 'grd', x, { rank: 1, pilot: (w2, e) => e.pad || stand, step: null, hard: 1, face: -1, pad: pacing(-1), y: ground(s, x, PALACE.fake[1] - 16) }); w.enemies.push(s.rush); s.ph = 'come'; },
      come(w, s) { const e = s.rush; if (s.mx(A.haltX(e.w.m)) > s.camL + PALACE.rush[1]) return; e.pad = stand; say(s, 'guard', '兵士：フェルダー様、こちらへ。あとは、われわれにおまかせを！'); T.act(s, { look: e }); s.ph = 'usher'; },
      usher(w, s) { if (!quiet(s)) return; for (const e of [s.fake, s.chief]) e.to = s.camL + VW + 32; say(s, 'hunt', 'ブレンダ：官邸の守備隊が、全部あなたの方に向かっているわ。さあ、はやく！', 8); T.act(s, { look: s.fake }); s.ph = 'hunt'; },
      hunt(w, s) { const gone = [s.fake, s.chief].filter(e => { if (arrived(s, e)) e.hp = 0; return e.hp > 0; }); if (!quiet(s) || gone.length) return; bout(rouse(s, s.rush, 'B82A'), PALACE.hp, () => {}); sight(s, [PALACE.left, PALACE.right]); s.ph = 'out'; },
      out(w, s) { posts(w, s, PALACE); waves(w, s); if (s.mx(w.m.x) > PALACE.door || s.my(w.m.y) < 200) return; say(s, 'out', 'アルベルト：敵の追撃をかわした。ここから脱出する！'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 5-8（雨の街）：東へ進み、街の外れでアークと、続けてジェノスと戦う。2 人は原作の脚本（BFB0・BFFE・C03C・C090）のまま、段の番号 s.phase を合図に、会話・退却・交代をする。段取りは $C7:6E06（読・測。romtools/scratch/verify/ghcap.py）
  //  left：画面の左端の始め、gate：止まる所、near：止まり始める手前 px。ark：アークの [横, 縦]、merc：ジェノスが出る [横, 縦]（画面の左上から）、hp：2 人の耐久。step：段の番号 [アークが跳び入る, 戦う, 退く, ジェノスが来る, 着く, 戦う, 退く]
  //  lines：脚本の会話の番地 → 会話
  const CAPITAL = { left: 530, gate: 4144, near: 128, ark: [4456, 392], merc: [272, 128], hp: [300, 700], step: { leap: 4, ark: 5, beat: 6, call: 7, merc: 12, duel: 15, won: 16 },
    lines: { 0x5E09: ['ark', 'アーク：また、お前とこうして向かい合うことになるとはな', 8], 0x5FD9: ['beat', 'アーク：うぐぐ……なかなかやるな……', 6], 0x6046: ['merc', 'ジェノス：ここは私が引き受けよう。基地へ逃げなさい', 4], 0x6083: ['lois', 'ジェノス：その声は……ロイス！', 8], 0x611C: ['duel', 'ジェノス：きさまの相手は、この私だっ！', 6], 0x6185: ['won', 'ジェノス：では、私も一度帰還する！', 4], 0x61BB: ['end', 'ブレンダ：アークの機は、国防省舎に向かったようね', 7] } };
  // 脚本に会話と退却を任せて動かす（その間は傷つかない。脚本の命令 shut が解く）。面の lines：脚本の会話の番地 → 会話、step：段の名前 → 段の番号
  const cue = (s, e, id) => Object.assign(rouse(s, e, id), { hard: 1, shut: 1, say: at => { const L = STAGE[s.name].lines[at]; say(s, ...(typeof L === 'function' ? L(s) : L)); T.act(s, { look: e }); s.said = at; } });
  const foil = (w, s, k, [x, y], id, hp, next, exit) => { const e = unit(s, k, x, { face: -1, y, pilot: mindPilot }); w.enemies.push(e); bout(cue(s, e, id), hp, (w2, q) => { s.phase = STAGE[s.name].step[next]; cue(s, q, exit); s.ph = next; }); return e; };   // 一騎打ちの相手：脚本 id で現れ、耐久 hp が尽きると段 next へ進み、脚本 exit で退く
  const floored = (s, [x, y]) => [x, ground(s, x, y)];   // 世界の [横, 縦] px のすぐ下の床
  const CAPITALS = { ph: 'street', van: null, lines: CAPITAL.lines, step: CAPITAL.step,
    first(w, s) { sight(s, [CAPITAL.left, CAPITAL.gate]); s.rain = { pic: 'ghrain', step: [66, -4] }; },
    goal: { street: ['アークを追って、街を東へ抜ける', CAPITAL.gate + VW / 2], gate: '残りの敵を倒す', leap: 'アークと話す', ark: ['アークを倒す', (w, s) => s.arc], beat: 'アークと話す', merc: ['ジェノスと話す', (w, s) => s.gen], duel: ['ジェノスを倒す', (w, s) => s.gen], won: 'ジェノスを見送る' },
    steps: {
      street(w, s) { waves(w, s); if (s.camL > CAPITAL.gate - CAPITAL.near) s.ph = 'gate'; },
      gate(w, s) { const Q = CAPITAL; if (!pan(s, Q.gate) || waving(w)) return; s.phase = Q.step.leap; s.arc = foil(w, s, 'ark', floored(s, Q.ark), 'BFB0', Q.hp[0], 'beat', 'BFFE'); s.ph = 'leap'; },
      leap(w, s) { if (s.phase < CAPITAL.step.ark) return; s.song = { no: '14' }; s.ph = 'ark'; },
      ark() {},
      beat(w, s) { const Q = CAPITAL; if (s.phase < Q.step.call) return; s.phase = Q.step.merc; s.song = { no: '0A' }; s.gen = foil(w, s, 'merc', [s.camL + Q.merc[0], s.Y(s.camT + Q.merc[1])], 'C03C', Q.hp[1], 'won', 'C090'); s.ph = 'merc'; },
      merc(w, s) { if (s.phase < CAPITAL.step.duel) return; s.song = { no: '48' }; s.ph = 'duel'; },
      duel() {},
      won(w, s) { if (s.said === 0x61BB && quiet(s)) s.clear = true; } } };
  // 面 5-9（抜け道）：東へ進み、ビルの前でルークと、続けてジェノスと戦う。2 人は原作の脚本（C19A・C1E0・C220・C250）のまま、段の番号 s.phase を合図に動く。段取りは $C7:6E78（読・測。romtools/scratch/verify/ghway.py）
  //  luke・merc：2 人が出る [横, 縦]（画面の左右の端の外）。ほかは CAPITAL と同じ
  const BYWAY = { left: 530, gate: 2992, near: 128, luke: [2960, 403], merc: [3264, 403], hp: [500, 800], step: { halt: 10, luke: 11, beat: 12, call: 13, merc: 18, duel: 20, won: 21 },
    lines: { 0x6235: ['halt', 'ルーク：（通信）まてっ！', 3], 0x6243: ['luke', 'ルーク：（通信）ここを通すわけにはいかん！', 8], 0x62F1: ['beat', 'ルーク：（通信）くっ……やられる！', 3], 0x6302: ['merc', 'ジェノス：（通信）ルーク、下がれ！　私が出る！', 10], 0x63EE: ['won', 'ルーク：（通信）ジェノス様！　時間がありません', 10] } };
  const BYWAYS = { ph: 'road', van: null, lines: BYWAY.lines, step: BYWAY.step,
    first(w, s) { sight(s, [BYWAY.left, BYWAY.gate]); },
    goal: { road: ['抜け道を東へ進む', BYWAY.gate + VW / 2], gate: '残りの敵を倒す', halt: 'ルークと話す', luke: ['ルークを倒す', (w, s) => s.luke], beat: 'ルークと話す', merc: ['ジェノスと話す', (w, s) => s.gen], duel: ['ジェノスを倒す', (w, s) => s.gen], won: 'ジェノスを見送る' },
    steps: {
      road(w, s) { waves(w, s); if (s.camL > BYWAY.gate - BYWAY.near) s.ph = 'gate'; },
      gate(w, s) { const Q = BYWAY; if (!pan(s, Q.gate) || waving(w)) return; s.phase = Q.step.halt; s.luke = foil(w, s, 'luke', floored(s, Q.luke), 'C19A', Q.hp[0], 'beat', 'C1E0'); s.ph = 'halt'; },
      halt(w, s) { if (s.phase < BYWAY.step.luke) return; s.song = { no: '09' }; s.ph = 'luke'; },
      luke() {},
      beat(w, s) { const Q = BYWAY; if (s.phase < Q.step.call) return; s.phase = Q.step.merc; s.gen = foil(w, s, 'merc', floored(s, Q.merc), 'C220', Q.hp[1], 'won', 'C250'); s.ph = 'merc'; },
      merc(w, s) { if (s.phase < BYWAY.step.duel) return; s.song = { no: '48' }; s.ph = 'duel'; },
      duel() {},
      won(w, s) { if (s.said === 0x63EE && quiet(s) && off(s, s.gen)) s.clear = true; } } };
  // 面 5-4（ビーグ陸軍基地）：夜の基地で、湧く傭兵の機体を、点の合計を倒し終えるまで倒す。右へ進む必要は無く、東には砲台が 6 基ある。段取りは $C7:629F（読・測。romtools/scratch/verify/ghbase.py）
  const BASE5 = { left: 512, ahead: 200, tall: 250, posts: [['floor1', 2980, 340], ['roof1', 2948, 84], ['roof1', 3092, 132], ['floor1', 4596, 228], ['floor1', 4708, 260], ['floor1', 4820, 292]] };
  const BASE5S = { ph: 'in', van: null,
    first(w, s) { sight(s, [BASE5.left, s.W - VW]); say(s, 'start', '傭兵：（通信）アルベルトが現れた！'); },
    goal: { in: '傭兵部隊を全滅させる', won: '艦に戻る' },
    steps: {
      in(w, s) { posts(w, s, BASE5); if (!quiet(s) || !raided(w, s)) return; say(s, 'won', 'アルベルト：よし。これで、後ろから撃たれるようなことはなくなったな。'); s.ph = 'won'; },
      won(w, s) { if (quiet(s)) s.clear = true; } } };
  // 隊長機の大砲（測：romtools/scratch/verify/ghcrash.py）：撃てと言われてから wind f で弾が出る。その間、上の銃を立ててねらう（up f 目から）。撃った後は、砲身が戻るまで動かない。kick：撃ってからの [この f まで, 絵のコマ]
  const CHARGE = { wind: 73, up: 41, pose: 8, kick: [[1, 9], [2, 10], [4, 11], [18, 12], [24, 13], [28, 14], [32, 15], [36, 16], [40, 17], [45, 18], [50, 19], [56, 20]] };
  function charge(w, e) { e.wind ??= 0; }
  function chargeStep(w, s, e) { mindStep(w, s, e); if (e.wind == null) return; const Q = CHARGE, t = ++e.wind - Q.wind; if (t === 0) fire(w, e); const k = Q.kick.find(q => t <= q[0]); e.act = t >= 0 ? (k ? k[1] : null) : e.wind >= Q.up ? Q.pose : 0; if (!k) e.wind = null; }
  // 面 6-4（ジャンガ村）：夜の村を東へ進み、村人を撃つビショップと戦う。ビショップは原作の脚本（913A・9174）のまま、段の番号 s.phase を合図に動く。倒すと村に火が回り、生き残った村長のそばに立つと目を覚ます。段取りは $C7:6771（読・測。romtools/scratch/verify/ghjang.py・ghbishop.py）
  //  men・women：倒れている村人の [横, 縦]。chief：村長の [横, 縦]、wife：その隣で一緒に撃たれる女、near：そばに立ったと見る横の近い・遠いと縦 px、to：話した後に歩く先。late：ビショップが去ってから爆発までの f、step：段の名前 → 番号
  const JANG = { left: 546, gate: 2929, near: 128, bishop: [3096, 328], hp: 666, chief: [3048, 328], wife: [3064, 328], by: [8, 72, 40], to: 3105, h: 9, late: 106,
    men: [[680, 296], [808, 296], [904, 296], [984, 312], [1096, 312], [1848, 296], [1976, 248], [2248, 248], [2488, 376], [2552, 376], [3000, 328]], women: [[568, 296], [632, 312], [760, 312], [936, 296], [1224, 280], [1336, 296], [1672, 296], [1800, 248], [2200, 296], [3144, 344]], step: { talk: 3, shot: 4, duel: 5, beat: 6, fire: 7 },
    lines: { 0x72AF: ['found', 'ビショップ：（通信）首相の居場所を言え！　あと10数える間だけ待ってやる', 7], 0x7341: ['fight', 'ビショップ：（通信）ジェノス様のジャマをするヤツは、ブっ殺してやる！', 7], 0x742F: ['beat', 'ビショップ：（通信）この村にしかけた爆薬が、そろそろハジけるぜ！', 6], 0x7494: ['fire', 'アルベルト：これで手がかりはつきたのか……', 6] } };
  const VILLAGER = { man: 'ghjan', woman: 'ghjana', hop: 10 };   // 村人の絵。hop：撃たれて跳ね上がる px（測）
  // ビショップに撃たれる村人：撃たれるまで命乞いをし、跳ね飛ばされて倒れる
  function pleaStep(w, s, e) { if (s.phase < JANG.step.shot) { e.fr = posed(e, 'idle', e.t); return; }
    if (e.bed == null) { e.bed = e.y; e.vy = Math.sqrt(2 * A.getG() * VILLAGER.hop * PX); } if (e.vy != null) { e.vy -= A.getG() / FPS; e.y += e.vy / FPS; if (e.y <= e.bed) { e.y = e.bed; e.vy = null; } } e.fr = posed(e, e.vy != null ? 'hurl' : 'down'); }
  const chiefStep = (w, s, e) => (e.up ? strollStep : pleaStep)(w, s, e);
  const villager = (s, kin, [x, y], o) => stroll(s, VILLAGER[kin], x, s.my(ground(s, x, y - JANG.h)) - JANG.h, { face: 1, step: (w, s, e) => { e.fr = posed(e, 'down'); }, ...o });
  const VILLAGE = { ph: 'road', van: null, lines: JANG.lines, step: JANG.step,
    first(w, s) { const Q = JANG; sight(s, [Q.left, Q.gate]); s.phase = 0; s.chief = villager(s, 'man', Q.chief, { step: chiefStep }); w.enemies.push(...Q.men.map(q => villager(s, 'man', q)), ...Q.women.map(q => villager(s, 'woman', q)), villager(s, 'woman', Q.wife, { step: pleaStep }), s.chief); say(s, 'start', 'アルベルト：な、なんだ、このあり様は！', 3); },
    goal: { road: ['村を東へ進み、襲った者を探す', JANG.gate + VW / 2], halt: 'ビショップと話す', duel: ['ビショップを倒す', (w, s) => s.bis], beat: 'ビショップと話す', blast: '爆発に備える', seek: ['生き残った村人を探す', (w, s) => s.chief], wake: '村長と話す', walk: '村長を見送る', hurt: '村長と話す' },
    steps: {
      road(w, s) { const Q = JANG; if (!s.bis && s.camL > Q.gate - Q.near) { s.song = { no: '26' }; s.bis = foil(w, s, 'bis', floored(s, Q.bishop), '913A', Q.hp, 'beat', '9174'); } if (!s.bis || !pan(s, Q.gate)) return; s.phase = Q.step.talk; s.ph = 'halt'; },
      halt(w, s) { if (s.phase < JANG.step.duel) return; s.song = { no: '09' }; s.ph = 'duel'; },
      duel() {},
      beat(w, s) { if (s.phase < JANG.step.fire) return; s.wait = JANG.late; s.ph = 'blast'; },
      blast(w, s) { if (--s.wait) return; s.white = { at: s.f, from: 31, step: 3 }; s.skin = 'ghred'; s.shine = 'ghheat'; s.rain = { pic: 'ghember', step: [3, 8], pace: [1, 1] }; s.song = { no: '3C' }; A.seOut(w.m, '8d'); s.ph = 'seek'; },
      seek(w, s) { const e = s.chief, d = Math.abs(w.m.x - e.x) / PX, [near, far, high] = JANG.by; if (!quiet(s) || d < near || d > far || Math.abs(w.m.y - e.y) / PX > high) return; say(s, 'alive', 'アルベルト：まだ息がある！　おい、しっかりしろ！'); T.act(s, { look: e }); s.ph = 'wake'; },
      wake(w, s) { const e = s.chief; if (!quiet(s)) return; if (!e.up) { e.up = 1; say(s, 'chief', '村長：エルガー首相は東の洞窟じゃ。案内してやるぞ', 8); T.act(s, { look: e }); return; } e.to = JANG.to; s.ph = 'walk'; },
      walk(w, s) { if (!arrived(s, s.chief)) return; say(s, 'hurt', 'アルベルト：やせがまんするな。さあ、こい'); T.act(s, { look: s.chief }); s.ph = 'hurt'; },
      hurt(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 6-3（野営地）：雨の中、足場に樽と木箱を積んだ野営地を東へ抜ける。東の端から地下の基地へ入り、3 つの扉でつながる 2 つの場面 DEN・DEPTH のどこかにある、赤外線の暗視装置（品 1:14。係 $C0:6F30）を探す。段取りの係は無い（読・測。romtools/scratch/verify/ghtent.py・ghden.py）
  const TENT = { left: 515, end: 3069, out: 3301, ahead: 242, posts: [...[[776, 312], [872, 296], [1544, 424], [1656, 360], [2008, 408], [2472, 520], [3064, 408]].map(p => ['jun', ...p]), ...[[1320, 520], [2040, 408], [2648, 504]].map(p => ['apc', ...p]), ...[[872, 232], [856, 392], [1528, 440], [1608, 488], [1704, 440]].map(p => ['cask', ...p]),
    ...[[776, 360], [808, 360], [872, 472], [1032, 568], [1064, 568], [1512, 376], [1688, 440], [2952, 424]].map(p => ['chest', ...p]), ...[[664, 392], [1512, 440], [1688, 376], [2952, 360]].map(p => ['stack', ...p])] };
  const CAMP63 = { ph: 'camp', van: null,
    first(w, s) { sight(s, [TENT.left, TENT.end]); s.rain = { pic: 'ghrain', step: [66, -4] }; },
    goal: { camp: ['野営地を東へ抜け、基地への入口を探す', TENT.out] },
    steps: { camp(w, s) { posts(w, s, TENT); waves(w, s); if (s.mx(w.m.x) > TENT.out) s.next = '6-3b'; } } };
  const DEN = toDoor({ view: [0], gates: { 2: [232, 880], 3: [984, 144], 4: [728, 400] }, to: '6-3c', goal: '基地の奥へ続く扉を探す',
    posts: [...[[616, 168], [536, 408], [488, 168], [296, 616], [792, 632], [1016, 888], [536, 888], [840, 632]].map(p => ['rok', ...p]), ...[[280, 168], [344, 168], [360, 648]].map(p => ['floor1', ...p]), ...[[472, 88], [360, 376], [440, 600], [600, 600]].map(p => ['roof1', ...p])] });
  const DEPTH = toCard({ view: [0], gates: { 2: [232, 880], 3: [984, 144], 4: [744, 400] }, to: '6-3b', said: ['scope', 'done'], card: 'アルベルト：赤外線の暗視装置だ。何かの役に立つかもしれない。もらっておこう。これで、少しは敵の戦力も落ちただろう。艦に戻る',
    posts: [['id', 712, 168], ['rok', 648, 152], ...[[440, 168], [504, 168], [584, 168], [360, 648], [552, 904]].map(p => ['floor1', ...p]), ...[[232, 88], [296, 88], [472, 88], [1048, 376]].map(p => ['roof1', ...p]),
      ...[[200, 616], [472, 408], [536, 520], [840, 216], [840, 392], [952, 888], [696, 616], [952, 856], [200, 184]].map(p => ['wall', ...p, 1]), ...[[648, 632], [952, 280], [840, 840], [840, 872], [1096, 856], [1096, 888], [1096, 456], [296, 264]].map(p => ['wall', ...p, -1])] });
  // 面 6-2（密林の追跡）：丘の続く森を東へ抜ける。小型の自爆機を放すヘリが、画面に合わせて付いてくる。落とさずに抜けてもよい。段取りは $C7:753D（読・測。romtools/scratch/verify/ghwood.py）
  const WOOD62 = { left: 515, end: 6144, out: 6368, ahead: 242, wide: [80, 50], posts: [['chop', 1032, 280], ...[[2520, 344], [2936, 248], [3480, 360], [3912, 408], [4488, 488], [4616, 520], [5192, 520], [5256, 488], [5832, 456]].map(p => ['hop', ...p])] };
  function chopStep(w, s, e) { const b = e.br; if (!e.hard) { b.go = b.still ? 0 : 1; glide(s, e, think(w, s, e)); soar(s, e, b); e.fr = e.t >> 1 & 1; } }
  function chop(w, s, x, y) { const e = wakes(s, { ...CHOPPER, ...script(s, 'B712', x, y), x: s.X(x), y: s.Y(y), step: chopStep }, x); Object.assign(e, A.hpOf('g', tough(e))); const go = burn(s, e, WOOD62.wide, () => {}, null); e.after = { ...go, go: w2 => { say(s, 'heli', 'パイロット：うぐわっ！！'); go.go(w2, e); } }; w.enemies.push(e); }
  const CHASE = { ph: 'wood', van: null,
    first(w, s) { sight(s, [WOOD62.left, WOOD62.end]); say(s, 'start', 'キール：（通信）首相から連絡が入った。彼はジャンガ村へ逃げ込んだ。そちらに向かってくれ', 8); },
    goal: { wood: ['密林を東へ抜け、ジャンガ村へ向かう', WOOD62.out] },
    steps: { wood(w, s) { posts(w, s, WOOD62); waves(w, s); if (s.mx(w.m.x) > WOOD62.out && quiet(s)) s.clear = true; } } };
  // 面 6-1（ジャングルの不時着機）：首相の専用機の残骸を調べてから、密林を東へ突っ切る。端で隊長機と戦い、傷を受けた隊長機は迷彩の機体を 2 機ずつ呼ぶ。段取りは $C7:6727（読・測。romtools/scratch/verify/ghcrash.py）
  //  wreck・end：止まる画面の左端、look：残骸に着いた所、idle：会話の間 [f, f]、chief・jun：隊長機と迷彩の機体の [横, 縦]、hp：隊長機の耐久、crew：隊長機のほかにこれだけより少ないと、次の 2 機が来る
  const WRECK61 = { wreck: 1280, look: 1528, idle: [120, 60], end: 3832, chief: [4185, 159], jun: [4121, 158], gap: 32, hp: 736, crew: 2, posts: [['hop', 3080, 344], ['hop', 3256, 312], ['hop', 3368, 296], ['hop', 3464, 280], ['hop', 3592, 248]],
    lines: { 0x7113: ['chief', 'アルベルト：お前ら！　首相を暗殺して、どうしようというんだ！', 8] } };
  const juns = (w, s) => { const Q = WRECK61; for (const k of [0, 1]) w.enemies.push(unit(s, 'jun', Q.jun[0] + k * Q.gap, { face: -1, y: ground(s, ...Q.jun) })); };
  const CRASHED = { ph: 'seek', van: null, lines: WRECK61.lines,
    first(w, s) { sight(s, [0, WRECK61.wreck]); s.rain = { pic: 'ghray', pace: [1 / 2, 1 / 16] }; },
    goal: { seek: ['東へ進み、首相の専用機を探す', WRECK61.look], look: '残骸を調べる', gone: '残骸を調べる', road: ['密林を東へ突っ切る', WRECK61.end + VW / 2], halt: ['隊長機と話す', (w, s) => s.chief], chief: ['隊長機を倒す', (w, s) => s.chief], won: '隊長機を調べる' },
    steps: {
      seek(w, s) { if (s.camL < WRECK61.wreck - 1 || s.mx(w.m.x) < WRECK61.look) return; say(s, 'wreck', 'アルベルト：これは……ひどい。機体は、ほぼ真っ二つだ'); s.wait = WRECK61.idle[0]; s.ph = 'look'; },
      look(w, s) { if (!quiet(s) || --s.wait > 0) return; say(s, 'gone', 'アルベルト：死体は無い。首相は脱出できたのか……敵の無線だ。先を越される！', 8); s.wait = WRECK61.idle[1]; s.ph = 'gone'; },
      gone(w, s) { if (!quiet(s) || --s.wait > 0) return; sight(s, [WRECK61.wreck, WRECK61.end]); s.song = { no: '06' }; s.ph = 'road'; },
      road(w, s) { const Q = WRECK61; waves(w, s); posts(w, s, { posts: Q.posts, ahead: 200 }); if (s.camL < Q.end - 1) return; sight(s, [Q.end, Q.end]);
        s.chief = unit(s, 'chf', Q.chief[0], { face: -1, y: ground(s, ...Q.chief) }); w.enemies.push(s.chief); bout(cue(s, s.chief, '908A'), Q.hp, () => { s.recall = 1; A.blastAdd(w, 'ghend', s.chief.x, s.chief.y); s.chief.after = null; s.chief.hp = 0; A.felled(w, s.chief); say(s, 'last', '兵士：（通信）ジェノス様……部隊は、全滅……'); s.ph = 'won'; }); s.chief.br.turn = -1; juns(w, s); s.ph = 'halt'; },
      halt(w, s) { if (s.said !== 0x7113 || !quiet(s)) return; s.song = { no: '09' }; s.ph = 'chief'; },
      chief(w, s) { if (s.chief.hp < s.chief.hp0 && w.enemies.filter(e => e.def === 'B056' && e.hp > 0).length < WRECK61.crew) juns(w, s); },
      won(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 5-5（司令部）の外：左へ進み、アークと戦う。機体を捨てたアークは首相を盾に取ると言って走って逃げ、傭兵 2 機が割って入る。倒すと左へ進め、外壁の中ほどの扉から中へ入る。段取りは $C7:6F93（読・測。romtools/scratch/verify/ghcommand.py out）
  //  gate：止まる画面の左端、ark：アークの [横, 縦] と耐久、run：走って止まる所・去る所（画面の横）、guards：傭兵 [画面の横, 縦, 脚本, 耐久]、step：脚本が見る段の番号（原作の番号）
  const ROOF = { gate: 2176, near: 4, ahead: 242, tall: 200, ark: [2232, 339], hp: 480, run: [32, -24], guards: [[288, 80, 'C4D0', 512], [-32, 80, 'C506', 200]], step: { ark: 3, duel: 4, guard: 12, free: 14, fight: 15 }, door: [952, 390],
    posts: [['floor1', 2024, 344], ['floor1', 1768, 296], ['roof1', 1192, 120], ['roof1', 968, 88], ['ghcase2', 1480, 264], ['ghcase2', 1608, 264], ['ghcase2', 1000, 376]],
    lines: { 0x6526: ['ark', 'アーク：くそっ！　こんな所まで追ってくるとは……', 8], 0x6630: ['guards', '兵士：（通信）アーク大佐を、やらせるわけにはいかん！', 6] } };
  const ROOFS = { ph: 'roof', van: null, lines: ROOF.lines, step: ROOF.step,
    first(w, s) { sight(s, [ROOF.gate]); say(s, 'start', 'アルベルト：正面突破で、基地内部に進入する！'); },
    goal: { roof: ['左へ進み、アークを追う', ROOF.gate], ark: 'アークと話す', duel: ['アークを倒す', (w, s) => s.arc], bail: 'アークを追う', shield: 'アークと話す', chase: 'アークを追う', guards: 'アークを追う', fight: ['傭兵の機体を倒す', nearest], road: ['左へ進み、司令部の扉から中へ入る', ROOF.door[0]] },
    steps: {
      roof(w, s) { const Q = ROOF; if (!pan(s, Q.gate, Q.near)) return; s.phase = Q.step.ark; s.arc = unit(s, 'ark', Q.ark[0], { face: 1, y: ground(s, ...Q.ark), pilot: mindPilot }); w.enemies.push(s.arc); bout(cue(s, s.arc, 'C492'), Q.hp, () => { s.ph = 'bail'; }); s.ph = 'ark'; },
      ark(w, s) { if (s.phase < ROOF.step.duel) return; s.song = { no: '14' }; s.ph = 'duel'; },
      duel() {},
      bail(w, s) { const e = s.arc, x = s.mx(e.x); A.blastAdd(w, 'ghend', e.x, e.y); e.after = null; e.hp = 0; A.felled(w, e); s.man = stroll(s, 'ghcol', x, s.my(ground(s, x, s.my(e.y))) - MAN.h, { to: s.camL + ROOF.run[0] }); w.enemies.push(s.man); s.ph = 'shield'; },
      shield(w, s) { if (!arrived(s, s.man)) return; say(s, 'shield', 'アーク：かくなる上は、オーウェンを盾に……', 10); T.act(s, { look: s.man }); s.ph = 'chase'; },
      chase(w, s) { const Q = ROOF; if (!quiet(s)) return; if (!s.fled) { s.fled = 1; s.man.to = s.camL + Q.run[1]; say(s, 'wait', 'アルベルト：まてっ！', 2); return; } if (!arrived(s, s.man)) return; s.man.hp = 0; s.phase = Q.step.guard;
        s.pair = Q.guards.map(([x, y, id, hp]) => { const e = cue(s, unit(s, 'grd', s.camL + x, { y: s.Y(s.camT + y), rank: 1 }), id); Object.assign(e, A.hpOf('g', hp)); w.enemies.push(e); return e; }); s.ph = 'guards'; },
      guards(w, s) { if (s.phase < ROOF.step.free || !quiet(s)) return; s.phase = ROOF.step.fight; s.ph = 'fight'; },
      fight(w, s) { if (s.pair.some(e => e.hp > 0)) return; sight(s, [0]); s.song = { no: '06' }; s.ph = 'road'; },
      road(w, s) { const Q = ROOF, [x, y] = Q.door; posts(w, s, Q); waves(w, s); if (Math.abs(s.mx(w.m.x) - x) <= HIDE.near && Math.abs(s.my(w.m.y) - y) <= 2 * HIDE.near && !A.inAir(w.m)) s.next = '5-5b'; } } };
  // 面 5-5 の中：縦の穴を降り、左の広間でスレイプニルに乗ったアークと会う。首相を盾に取った傭兵をジェノスが倒し、首相を連れて去ると、スレイプニルとの戦いになる。段取りは $C7:6FEF（読・測。ghcommand.py in）
  //  view：画面の左端の範囲、hall：広間に入ったと見る [自機の横, 画面の上端]、stop：止まる画面の左端、pit：戦う間の画面の左端の範囲、pres：首相の [出る, 止まる, 去る] 画面の横、merc・gen：傭兵とジェノスの出る [画面の横, 縦]
  const HALL = { view: [0, 1792], hall: [576, 96], stop: 80, near: 128, pit: [0, 224], boss: [120, 335], pres: [272, 192, 330], back: 90, merc: [272, 200], gen: [288, 80], ahead: 242, tall: 200, step: { meet: 3, hold: 4, shot: 5, take: 6, last: 22, fight: 23 },
    posts: [],
    lines: { 0x6667: ['slp', 'アーク：きさまごときに、スレイプニルをつかわねばならんとはな', 8], 0x66DD: ['hostage', 'アーク：私に手を出してみろ。首相の命はないっ！', 8], 0x675F: ['shot', '兵士：ぐわあっ！！', 3], 0x676E: ['genos', 'ジェノス：アーク大佐、苦労しているようだな', 12], 0x68A5: ['last', 'アーク：ここでむざむざやられる私ではないわっ！', 5] } };
  // 頭が外れる：体は背の弾だけになって歩き続け、頭は別に飛ぶ。頭を壊すと、脚本の「付いた物が無い」（7BE3）で体も倒れる
  function behead(w, s, e) { const Q = SLEIP.head; e.broken = 1; e.salvo = 0; A.seOut(w.m, '6a'); A.blastAdd(w, 'ghend', e.x, e.y + Q.up * PX); e.after = burn(s, e, [70, 80], () => {}, null);
    s.head = wakes(s, part(s, e, 'ghslh', e.y + Q.up * PX, { def: 'C04F', mind: 'A808', rank: 2, hover: 1, free: 1, hb: A.pxBoxes(Q.hb, PX), gun: Q.gun, step: headStep, face: Math.sign(w.m.x - e.x) || 1, ...A.hpOf('g', SLEIP.hp) }), 0); s.head.br.level = s.my(s.head.y) - s.camT;
    s.head.after = burn(s, s.head, [40, 40], () => { e.br.broke = 1; s.ph = 'fell'; }, null); w.enemies.push(s.head); }
  const HALLWAY = { ph: 'shaft', van: null, lines: HALL.lines, step: HALL.step,
    first(w, s) { sight(s, HALL.view); say(s, 'start', 'アルベルト：正面突破で、基地内部に進入する！'); },
    goal: { shaft: ['縦の穴を降り、左の広間へ入る', HALL.hall[0]], near: 'アークを探す', meet: ['アークに近づく', (w, s) => s.boss], hostage: 'アークと話す', genos: 'ジェノスと話す', leave: 'ジェノスと話す', last: 'アークと話す', fight: ['スレイプニルを倒す', (w, s) => (s.head && s.head.hp > 0 ? s.head : s.boss)], fell: 'アークと話す', won: 'ブレンダに知らせる', back: '首相と話す', thanks: '首相と話す' },
    steps: {
      shaft(w, s) { posts(w, s, HALL); waves(w, s); if (s.mx(w.m.x) < HALL.hall[0] && s.camT >= HALL.hall[1]) s.ph = 'near'; },
      near(w, s) { const Q = HALL; if (!pan(s, Q.stop, Q.near)) return; s.phase = Q.step.meet; s.song = { no: '14' }; s.boss = sleip(s, ...Q.boss); w.enemies.push(cue(s, s.boss, 'C58C')); s.ph = 'meet'; },
      meet(w, s) { const Q = HALL; if (s.phase < Q.step.hold) return; if (!s.pres) { const x = s.camL + Q.pres[0]; s.pres = stroll(s, 'ghpres', x, s.my(ground(s, x, Q.boss[1])) - MAN.h, { to: s.camL + Q.pres[1] }); w.enemies.push(s.pres); } if (!arrived(s, s.pres)) return;
        const x = s.camL + Q.merc[0]; w.enemies.push(cue(s, unit(s, 'grd', x, { y: ground(s, x, Q.boss[1]), thru: 1 }), 'C638')); s.ph = 'hostage'; },
      hostage(w, s) { const Q = HALL; if (s.phase < Q.step.shot) return; s.gen = cue(s, unit(s, 'merc', s.camL + Q.gen[0], { y: s.Y(s.camT + Q.gen[1]), thru: 1 }), 'C662'); w.enemies.push(s.gen); s.ph = 'genos'; },
      genos(w, s) { if (s.phase < HALL.step.take) return; s.pres.to = s.camL + HALL.pres[2]; s.ph = 'leave'; },
      leave(w, s) { const Q = HALL; if (!arrived(s, s.pres) || s.gen.hp > 0) return; s.pres.hp = 0; s.phase = Q.step.last; s.song = { no: '46' }; sight(s, Q.pit); s.ph = 'last'; },
      last(w, s) { if (s.phase >= HALL.step.fight) s.ph = 'fight'; },
      fight(w, s) { const e = s.boss; if (!e.broken && e.br.id === 'A74C') behead(w, s, e); },
      fell(w, s) { say(s, 'fell', 'アーク：きさま、よくも私を……　ぐわああっ！', 6); s.ph = 'won'; },
      won(w, s) { if (!quiet(s)) return; s.song = { no: '25' }; say(s, 'won', 'ブレンダ：やったわ、アルベルト！', 7); s.ph = 'back'; },
      back(w, s) { const Q = HALL; if (!quiet(s)) return; const x = Math.min(s.camL + VW + 20, 560); s.pres = stroll(s, 'ghpres', x, s.my(ground(s, x, Q.boss[1])) - MAN.h, { to: Math.max(s.mx(w.m.x) + Q.back / 2, 60) }); w.enemies.push(s.pres); s.ph = 'thanks'; },
      thanks(w, s) { if (!s.met) { if (!arrived(s, s.pres)) return; s.met = 1; say(s, 'thanks', 'アルベルト：首相、無事でしたか！', 20); T.act(s, { look: s.pres }); return; } if (quiet(s)) s.clear = true; } } };
  // 面 6-5（洞窟への道）：村長の案内で、夜の谷の迷路を東へ抜ける。吊り橋で照明弾に見つかり、ビショップともう一度戦う。段取りは $C7:6787（読・測。romtools/scratch/verify/ghtrail.py・ghguide.py）
  //  left・end：画面の左端が行ける範囲、gate：吊り橋の自機の横の範囲と、これより上の縦、hold：戦う間の画面の左端の範囲、bishop：現れる [横, 縦]、hp：耐久、out：谷の出口
  //  flare：照明弾の筒が出る画面の横・縦、f ごとの速さ [横, 縦] と縦の加速、開くまでの f。step：段の名前 → 番号
  const TRAIL = { left: 578, end: 3325, gate: [1904, 2080, 380], hold: [1808, 2064], bishop: [2228, 227], hp: 999, out: 3557, h: 9, flare: { at: [216, 8], v: [-1, 0.6], g: 0.06, t: 30 }, step: { flare: 4, duel: 5, beat: 6, gone: 7 },
    lines: { 0x768F: ['flare', 'アルベルト：照明弾か！　敵に発見された。村長、おれが引きつける', 8], 0x773B: ['again', 'ビショップ：（通信）将軍からの情報通りだぜ。この道をくるとはなァ', 8], 0x785C: ['beat', 'ビショップ：（通信）ぬかったぜ……楽しみは後に残しておくもんだ。あばよっ！', 6] },
    posts: [] };
  // 道を案内する人：面のデータの道 guide［横, 縦, 前の点からの f］をたどる。自機が GUIDE.far px より離れると、手を振って待つ【案】。道の終わり（s.leg 本目まで許す）で立ち止まる
  const GUIDE = { far: [150, 130], slow: 0.1 };
  function guideStep(w, s, e) {
    const L = s.d.guide[e.leg], q = L[e.at], lost = [w.m.x - e.x, w.m.y - e.y].some((d, i) => Math.abs(d) > GUIDE.far[i] * PX);
    if (!q) { if (e.leg < s.leg) { e.leg++; e.at = 0; } }
    if (!q || lost) { e.face = Math.sign(w.m.x - e.x) || e.face; e.rest = lost && 'idle'; e.fr = bodily(e, 0); return; }
    const X = s.X(q[0]), Y = s.Y(q[1]), left = Math.max(1, q[2] - (e.gone || 0)), d = X - e.x; e.x += d / left; e.y += (Y - e.y) / left; const v = Math.hypot(d, Y - e.y) / left / PX, go = v > GUIDE.slow; e.wk = (e.wk || 0) + v; if (Math.abs(d) > PX / 2) e.face = Math.sign(d);
    e.rest = !go && 'idle'; e.fr = bodily(e, go); e.gone = left > 1 ? (e.gone || 0) + 1 : 0; if (!e.gone) e.at++; }
  const RAVINE = { ph: 'road', van: null, lines: TRAIL.lines, step: TRAIL.step,
    first(w, s) { const [x, y] = s.d.guide[0][0]; sight(s, [TRAIL.left, TRAIL.end]); s.phase = 0; s.leg = 0; s.chief = stroll(s, VILLAGER.man, x, y, { face: 1, step: guideStep, leg: 0, at: 1 }); w.enemies.push(s.chief); say(s, 'start', '村長：首相には、わしの息子がついておる。こっちじゃ', 8); },
    goal: { road: ['村長について、谷を東へ抜ける', (w, s) => s.chief], fall: '照明弾に備える', halt: 'ビショップと話す', duel: ['ビショップを倒す', (w, s) => s.bis], beat: 'ビショップと話す', trek: ['村長について、谷を東へ抜ける', (w, s) => s.chief.at < s.d.guide[1].length ? s.chief : { x: s.X(TRAIL.out), y: s.chief.y }], end: '村長と話す' },
    steps: {
      road(w, s) { const [l, r, y] = TRAIL.gate, x = s.mx(w.m.x), F = TRAIL.flare; posts(w, s, { posts: TRAIL.posts, ahead: 242 }); if (x < l || x >= r || s.my(w.m.y) > y) return;
        sight(s, TRAIL.hold); s.leg = 1; s.wait = F.t; s.sig = thing(s, 'ghsig', s.camL + F.at[0], s.camT + F.at[1], { ally: 1, thru: 1, hb: [], u: [...F.v], step: (w2, s2, e) => { e.x += e.u[0] * PX; e.y += e.u[1] * PX; e.u[1] += F.g; } }); w.enemies.push(s.sig); A.seOut(w.m, '58'); s.ph = 'fall'; },
      fall(w, s) { if (--s.wait) return; A.blastAdd(w, 'ghend', s.sig.x, s.sig.y); w.enemies = w.enemies.filter(e => e !== s.sig); s.glow = 'ghflr'; s.phase = TRAIL.step.flare; s.song = { no: '09' }; s.bis = foil(w, s, 'bis', floored(s, TRAIL.bishop), '919E', TRAIL.hp, 'beat', '91EC'); s.ph = 'halt'; },
      halt(w, s) { if (s.said === 0x773B || s.said === 0x768F && quiet(s)) s.glow = null; if (s.phase >= TRAIL.step.duel) s.ph = 'duel'; },
      duel() {},
      beat(w, s) { if (s.phase < TRAIL.step.gone) return; sight(s, [TRAIL.left, TRAIL.end]); s.ph = 'trek'; },
      trek(w, s) { posts(w, s, { posts: TRAIL.posts, ahead: 242 }); waves(w, s); if (s.mx(w.m.x) < TRAIL.out || !quiet(s)) return; say(s, 'end', '村長：なんでやつらは、わしらの動きを知っとるんじゃ？　ここの事は、わしらしか知らんはずじゃが', 8); T.act(s, { look: s.chief }); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 6-6（洞窟）：罠の並ぶ洞窟を下り、底の水をくぐって、首相を守るアクセルをジェノスから助ける。段取りは面 73（読・測。romtools/scratch/verify/ghcave.py）
  //  view：画面の左端が行ける範囲、deep：奥の会話が始まる画面の左・上、hold：戦う間の左端、gen・axl・elg・luke：現れる [横, 縦]、hp：ジェノスの耐久、wait：倒れてからルークまでと、ジェノスが去ってからルークが去るまでの f
  const CAVERN = { view: [515, 1792], deep: [1600, 1792], hold: 1712, gen: [1800, 2216], axl: [1896, 2191], elg: [1928, 2199], luke: [1680, 2175], hp: 1600, wait: [66, 80], step: { seen: 6, duel: 7, beat: 8, luke: 15, part: 16, left: 17, go: 18, gone: 19 },
    lines: { 0x7BF5: ['luke', 'ルーク：ジェノス様！　ここはいったん、ひくべきです。逃げてください！', 10] },
    posts: [...[[1144, 296], [1176, 296], [1080, 264], [824, 2264], [872, 2248], [696, 1864], [1224, 872], [1416, 1288], [1512, 1256], [1240, 1736], [1000, 600]].map(p => ['mine', ...p]),
      ...[[1368, 2248], [1384, 2248], [1128, 2264], [1160, 2264]].map(p => ['sprout', ...p]),
      ...[[984, 2248], [872, 2200], [712, 1208], [808, 472], [920, 472], [1448, 552], [1320, 584], [1480, 776], [1528, 776], [872, 1768], [1192, 1624]].map(p => ['hang', ...p]),
      ...[[600, 2088], [584, 1560], [696, 1656], [568, 1432], [808, 1112], [600, 1288], [680, 856], [600, 760], [632, 616], [1576, 424], [1448, 1144], [1000, 1528]].map(p => ['wall', ...p, 1]),
      ...[[744, 2136], [648, 1896], [696, 1992], [712, 1528], [712, 712], [1224, 424], [1160, 520], [1368, 904], [1576, 344]].map(p => ['wall', ...p, -1]),
      ...[[1000, 488, 0x80], [1736, 488, 0x80], [1288, 744, 0xC0], [1464, 984, 0xA0], [712, 1352, 0xC0], [952, 1000, 0x40], [776, 1768, 0xC0], [1160, 1608, 0xA0], [920, 1592, 0x60]].map(p => ['torch', ...p])] };
  const CAVE = { ph: 'dive', van: null, lines: CAVERN.lines, step: CAVERN.step,
    first(w, s) { const Q = CAVERN, by = (pic, [x, y]) => thing(s, pic, x, y, { ally: 1, thru: 1, hb: [] }); sight(s, Q.view); s.phase = 0; say(s, 'start', 'ブレンダ：どう？　ノクトスコープは、うまく作動してる？', 8);
      s.axl = by('ghaxl', Q.axl); s.elg = by('ghelg', Q.elg); s.gen = cue(s, unit(s, 'merc', Q.gen[0], { face: 1, y: ground(s, ...Q.gen), pilot: mindPilot }), '93A8'); w.enemies.push(s.axl, s.elg, s.gen);
      bout(s.gen, Q.hp, () => { s.phase = Q.step.beat; say(s, 'hurt', 'ジェノス：くそっ、ダメージの限界をこえたか！', 4); s.wait = Q.wait[0]; s.ph = 'beat'; }); },
    goal: { dive: ['洞窟を下り、首相を探す', (w, s) => s.elg], seen: 'アクセルを助ける', meet: 'ジェノスと話す', duel: ['ジェノスを倒す', (w, s) => s.gen], beat: 'ジェノスと話す', luke: 'ルークと話す', end: ['首相の無事を確かめる', (w, s) => s.elg] },
    steps: {
      dive(w, s) { const Q = CAVERN; posts(w, s, { posts: Q.posts, ahead: 242, tall: 250 }); if (s.camL < Q.deep[0] || s.camT < Q.deep[1]) return; s.phase = Q.step.seen; s.song = { no: '19' }; say(s, 'seen', 'ジェノス：こざかしいハエめ、いいかげんにくたばるがいい！', 6); s.ph = 'seen'; },
      seen(w, s) { if (!pan(s, CAVERN.hold, VW) || !quiet(s)) return; say(s, 'meet', 'アルベルト：ジェノス、やめろ！　それ以上、好き勝手にはさせない！', 12); s.gen.face = Math.sign(w.m.x - s.gen.x); T.act(s, { look: s.gen }); s.ph = 'meet'; },
      meet(w, s) { if (!quiet(s)) return; s.phase = CAVERN.step.duel; s.song = { no: '48' }; s.ph = 'duel'; },
      duel() {},
      beat(w, s) { const Q = CAVERN; if (!quiet(s) || s.wait-- > 0) return; s.phase = Q.step.luke; s.luke = cue(s, unit(s, 'luke', Q.luke[0], { face: 1, y: ground(s, ...Q.luke), pilot: mindPilot }), '93D8'); w.enemies.push(s.luke); s.wait = Q.wait[1]; s.ph = 'luke'; },
      luke(w, s) { const Q = CAVERN.step; if (s.phase === Q.part && quiet(s) && !s.out) { s.out = 1; cue(s, s.gen, '93C0'); } if (s.phase === Q.left && !s.wait--) s.phase = Q.go; if (s.phase < Q.gone) return;
        s.song = { no: '25' }; s.elg.fr = 2; say(s, 'end', 'エルガー：うう……だいじょうぶだ', 10); T.act(s, { look: s.elg }); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 6-7（和平会議場）：機体を降りて首相のそばへ行くと、副首相キールが首相に銃を向ける。黒幕のバルミング将軍がキールを撃って現れるので、機体まで戻って倒す。段取りは面 74（読・測。romtools/scratch/verify/ghpeace.py）
  //  view：画面の左端が行ける範囲、park：機体を止めて降りる横、floor：立つ人と車の縦、pm：首相が [立つ横, 倒した後の横（画面の左端から）]、near・meet：首相と話す時の間 px、cars：車の [横, 向き]
  //  keel：キールが [出る横, 止まる横]、warn：威嚇の弾 [数, 間 f, 速さ px／f, 縦]、bal：将軍が [出る横, 止まる横（画面の左端から）]、hide：首相が自機の後ろへ隠れる間 px と、次に動くまでの f（どちらも脚本 E93A）、beat：倒れてから爆発までの f
  //  hp：原作の枠の耐久は 8000（強さの段 2）。武器を育てていない自機では長すぎるので、面の段 1 の 3000 にした【案】
  const PEACE = { view: [512, 865], park: 638, y: 423, pm: [984, 176], near: 60, meet: 48, cars: [[936, 1], [1032, 1], [1079, -1]], keel: [1130, 1064], warn: [4, 14, 4, 419], bal: [1169, 208], hide: [24, 32], beat: 120, hp: 3000, out: 1100 };
  const SHOT = LOOK.ghkeel.act[0][1];   // キールの撃つ並び（act）で、弾の出る f
  const flies = (w, s, e) => { e.x += e.v * PX; if (!w.sight(e)) e.hp = 0; };   // 誰にも当たらない弾
  const CONFERENCE = { ph: 'road', van: null,
    first(w, s) { const Q = PEACE; sight(s, Q.view); s.pm = stroll(s, 'ghpres', Q.pm[0], Q.y); w.enemies.push(...Q.cars.map(([x, face]) => thing(s, 'ghsedan', x, Q.y, { ally: 1, thru: 1, hb: [], face })), s.pm); say(s, 'start', 'ブレンダ：この和平会議、なんとか成功させなくちゃ', 6); },
    goal: { road: ['首相の近くまで進む', PEACE.park], down: '機体を降りる', walk: ['首相のそばへ行く', (w, s) => s.pm], meet: '首相と話す', come: '首相を守る', keel: 'キール副首相と話す', hit: '首相を守る', enter: '首相を守る', boss: '首相を守る', back: ['左へ戻り、自分の機体に乗る', (w, s) => s.mech], duel: ['バルミング将軍を倒す', (w, s) => s.bal], beat: 'バルミング将軍と話す', fall: 'バルミング将軍と話す', mad: '首相の無事を確かめる', near: ['首相の無事を確かめる', (w, s) => s.pm], end: '首相と話す', out: ['右へ進み、会議場を出る', PEACE.out] },
    steps: {
      road(w, s) { if (s.mx(A.haltX(w.m)) < PEACE.park || !quiet(s)) return; T.act(s, { to: s.X(PEACE.park) }); s.ph = 'down'; },
      down(w, s) { if (w.m.crew || (s.mech = RD.alight(w))) s.ph = 'walk'; },   // 立ち止まるのを待って降りる
      walk(w, s) { const Q = PEACE; hulk(w, s); if (!w.m.crew || s.mx(w.m.x) < Q.pm[0] - Q.near) return; say(s, 'meet', 'エルガー：この和平案さえ決まれば、戦争も終わる', 8); T.act(s, { look: s.pm }); s.ph = 'meet'; },
      meet(w, s) { const Q = PEACE; if (!quiet(s)) return; s.keel = stroll(s, 'ghkeel', Q.keel[0], Q.y, { to: Q.keel[1] }); w.enemies.push(s.keel); s.pm.rest = 'act'; s.wait = 0; T.act(s, { look: s.keel }); s.ph = 'come'; },
      come(w, s) { const Q = PEACE, e = s.keel, [n, gap, v, y] = Q.warn; if (!arrived(s, e)) return; const t = s.wait++, at = t % gap; if (!t) e.still = -1; e.rest = t < n * gap ? 'act' : 'idle';
        if (t < n * gap) { if (at === SHOT) { w.enemies.push(thing(s, 'ghvul1', Q.keel[1] - 14, y, { ally: 1, thru: 1, hb: [], v: -v, step: flies })); A.seOut(w.m, '19'); } return; }
        s.song = { no: '26' }; say(s, 'keel', 'キール：エルガー首相！　この会議を成功させるわけには、いかんのです', 14); T.act(s, { look: e }); s.ph = 'keel'; },
      keel(w, s) { const e = s.keel; if (!quiet(s)) return; e.rest = 'hurl'; A.blastAdd(w, 'ghend', e.x, e.y); A.seOut(w.m, '2b'); say(s, 'hit', 'キール：ぐわあっ！', 3); s.ph = 'hit'; },
      hit(w, s) { const Q = PEACE, x = Q.bal[0]; if (!quiet(s)) return; s.keel.hp = 0; s.song = { no: '4A' }; s.bal = unit(s, 'bal', x, { pilot: (w2, e) => e.pad || stand, step: null, hard: 1, face: -1, pad: pacing(-1), y: ground(s, x, Q.y - 40) }); w.enemies.push(s.bal); T.act(s, { look: s.bal }); s.ph = 'enter'; },
      enter(w, s) { const e = s.bal; if (s.mx(A.haltX(e.w.m)) > s.camL + PEACE.bal[1]) return; e.pad = stand; say(s, 'boss', 'バルミング：このおしゃべりが！　エルガー、ここで死んでいただこう！', 10); T.act(s, { look: e }); s.ph = 'boss'; },
      boss(w, s) { if (!quiet(s)) return; s.pm.rest = 'idle'; bout(rouse(s, s.bal, '94F2'), PEACE.hp, () => { s.phase = 10; say(s, 'beat', 'バルミング：わしは……なにも知らん……', 12); T.act(s, { look: s.bal }); s.wait = PEACE.beat; s.ph = 'beat'; }); s.ph = 'back'; },
      back(w, s) { hulk(w, s); hides(w, s); if (w.m.crew) return; say(s, 'ride', 'バルミング：よかろう、お前と首相、ここでまとめて始末してくれるわ！', 6); s.ph = 'duel'; },
      duel(w, s) { hulk(w, s); hides(w, s); },
      beat(w, s) { if (!quiet(s) || s.wait-- > 0) return; const e = s.bal; A.blastAdd(w, 'ghend', e.x, e.y); e.after = null; e.hp = 0; A.felled(w, e); s.song = { no: '25' }; s.ph = 'fall'; s.wait = PEACE.beat; },
      fall(w, s) { if (s.wait-- > 0) return; say(s, 'mad', 'アルベルト：この国でも、ソサエティの狂気が……', 5); s.pm.to = s.camL + PEACE.pm[1]; s.ph = 'mad'; },
      mad(w, s) { if (quiet(s) && arrived(s, s.pm)) s.ph = 'near'; },
      near(w, s) { const e = s.pm; e.face = Math.sign(w.m.x - e.x) || e.face; if (Math.abs(w.m.x - e.x) > PEACE.meet * PX) return; say(s, 'end', 'エルガー：私はあきらめんよ。近いうちに、また会議を開いてみせる', 12); T.act(s, { look: e }); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.ph = 'out'; },
      out(w, s) { if (s.mx(w.m.x) > PEACE.out) s.clear = true; } } };
  function hides(w, s) { const [gap, rest] = PEACE.hide, e = s.pm; e.idle = arrived(s, e) ? (e.idle || 0) + 1 : 0; if (e.idle > rest) e.to = s.mx(w.m.x) - (w.m.lf || w.m.face || 1) * gap; }   // 首相は、自機の後ろへ隠れ続ける
  // 面 7-1（油田プラント）：人質を逃がしながら、水の上のプラントを東へ抜ける。始めに傭兵のジェノスとビショップが味方に来て、ビショップは途中まで一緒に戦う（src/wing.js）。東の端で首領シヴァルツと戦い、退いた後に、部下の動かす作業機械の腕を 3 組壊す。段取りは $C4:7686（読・測。romtools/scratch/verify/ghplant.py）
  //  deck・end：止まる画面の左端、gen・bis：味方の 2 機の [横, 縦]、hands：人質の [横, 縦]、near：近づいたと見る横・縦 px、talk：画面の左端がここを過ぎると始まる会話、part：ビショップが別れる横、high：最後の部屋へ入ったと見る縦、boss：シヴァルツの [横, 縦]、rest：部下の会話の前・その後・終わった後の f、turn：爆破の、空が白くなって燃える景色に替わる段（測）、pith：作業機械の芯の [横, 縦, 灯るまでの f]
  const PLAT = { deck: 680, end: 3862, near: [28, 24], gen: [872, 248], bis: [920, 248], hands: [[1368, 488], [2568, 120], [1736, 88], [1208, 568], [1048, 248], [2424, 488], [3192, 344], [2296, 344], [840, 600]], talk: [[1344, 'rough'], [1792, 'slow'], [2304, 'late']], part: 3008, high: 288, lead: 60, boss: [4052, 259], hp: 800, rounds: 3, rest: [60, 50, 180], turn: { step: 2, n: 32 }, pith: [3984, 208, 23],
    ahead: 242, tall: 250, posts: [...[[2760, 24], [2840, 24], [2920, 24], [1944, 136], [2040, 136], [2136, 136], [2232, 136], [2904, 280], [2984, 280], [3064, 280], [3352, 328], [3448, 328], [3256, 568], [3352, 568], [3448, 568], [1640, 712], [1720, 712]].map(p => ['vatfoot', ...p]), ...[[1944, 72], [2040, 72], [2136, 72], [2232, 72], [2648, 104], [2728, 104], [2808, 104], [2888, 104], [2904, 216], [2984, 216], [3064, 216], [3352, 264], [3448, 264], [1432, 472], [1512, 472], [1592, 472], [3256, 504], [3352, 504], [3448, 504], [1640, 648], [1720, 648], [3096, 728], [3192, 728], [1160, 744]].map(p => ['vat', ...p]), ...[[1720, 88], [3400, 104], [1800, 120], [1112, 136], [1176, 136], [3560, 136], [3512, 168], [3128, 232], [696, 248], [1288, 248], [1336, 248], [600, 488], [1096, 568], [984, 600], [2952, 632], [3000, 632], [3048, 632], [3096, 632]].map(p => ['gauge', ...p]), ...[[984, 264], [1992, 280], [2088, 280], [2184, 280], [2904, 424], [2984, 424], [3064, 424], [984, 504], [3352, 824]].map(p => ['silo', ...p]), ...[[664, 520], [1048, 520], [1112, 520], [1176, 520], [1240, 520], [1672, 520], [1736, 520], [1800, 520]].map(p => ['pipe', ...p])],
    step: { chase: 3, genos: 5, met: 6, bishop: 8, jeer: 9, leap: 11, off: 12, leave: 14, free: 15, boss: 40, fight: 41, beat: 42, gone: 43 },
    lines: { 0x867E: ['boss', 'シヴァルツ：てめえらみたいな連中にやられたとあっては、だまっちゃいられねぇな！', 14], 0x8762: ['beat', 'シヴァルツ：くそっ！　ここはまかせたぞ！', 9] } };
  // 作業機械の腕（読 $C7:3E33。測）：天井の台車 → 鎖の上腕 → 前腕 → 手首と球 → 筒。角は 256 で 1 周、0x80 が真下、増えると右から左へ回る。手首から先は、いつも部屋のまん中を向く
  //  pose：[前腕の角, 上腕の角, 保つ f] の並び。左右とも最後の後は始めへ戻る。track：台車の行き先の横（画面の左端から）[偶数番, 奇数番]、stay：その行き先を替える間 f、ease：なめらかに寄る割合。どちらも 1 番から始まる。from：出た時の台車の横。腕は真上へ伸びた形で出て、どちらの関節も近い方へ 1 f に 1/256 周ずつ回る（読 主記憶の仕事の枠 $01C0・$0200）。top：肩の縦、fore・upper：輪と板の、付け根からの長さ。neck・ball：手首から首と球まで、noz：球から筒まで。gap：撃つ間 f、v：弾の速さ px／f
  const RIG = { hp: 544, top: 143, stay: 600, ease: 64, neck: 7, ball: 32, noz: 20, upper: 72, fore: 48, ring: [[12, 32, 52, 72], [8, 28, 48]], plate: [[22, 42, 62], [18, 38]], gap: 175, v: 2, hb: [-16, 32, -16, 32],
    side: { 1: { from: -128, track: [16, 32], pose: [[0x80, 0x80, 120], [0x78, 0x98, 180], [0x70, 0xA8, 120], [0x68, 0xB8, 180], [0x60, 0x80, 120], [0x68, 0xB8, 180], [0xB0, 0xA8, 120], [0x80, 0x98, 180]] },
      [-1]: { from: 384, track: [224, 208], pose: [[0x80, 0x40, 120], [0x90, 0x50, 180], [0xA0, 0x60, 120], [0xB0, 0x70, 180], [0xC0, 0x80, 120], [0xB0, 0x70, 180], [0xA0, 0x60, 120], [0x90, 0x50, 180]] } } };
  const RIGPIC = { trolley: 0, ring: 1, plate: 2, neck: 3, ball: 4 };
  function rig(w, s, side) { const Q = RIG, bit = (kind, arm, at) => thing(s, kind === 'noz' ? 'ghnoz_dir' : 'ghcrane', 0, 0, { ally: 1, thru: 1, hb: [], fr: RIGPIC[kind] || 0, face: -side, kind, arm, at }), chain = kind => Q[kind].flatMap((L, arm) => L.map(at => bit(kind, arm, at)));
    const e = thing(s, 'ghcrane', 0, 0, { type: 'ghcrane', keep: 1, rank: 1, fr: RIGPIC.ball, face: -side, side, arm: [0, 0], cart: { x: Q.side[side].from, y: Q.top }, k: 1, n: 0, hb: A.pxBoxes(Q.hb, PX), step: rigStep, ...A.hpOf('g', Q.hp) });
    e.noz = bit('noz'); e.bits = [bit('neck'), ...chain('ring'), ...chain('plate'), bit('trolley')]; e.noz.face = -1; e.onFell = () => { for (const q of [e.noz, ...e.bits]) { q.hp = 0; A.blastAdd(w, 'ghfire', q.x, q.y); } s.rigs--; }; rigStep(w, s, e); w.enemies.push(e.noz, e, ...e.bits); }
  function rigStep(w, s, e) {
    const Q = RIG, S = Q.side[e.side], P = S.pose; if (++e.n > P[e.k][2]) { e.n = 1; e.k = (e.k + 1) % P.length; } spring(e.cart, { x: S.track[(1 + Math.floor(e.t / Q.stay)) % 2], y: Q.top }, Q.ease);
    e.arm = e.arm.map((a, i) => a + A.clamp(((P[e.k][i] - a + 384) & 255) - 128, -1, 1)); const [fore, upper] = e.arm, along = ([x, y], a, L) => [x + Math.sin(a * Math.PI / 128) * L, y - Math.cos(a * Math.PI / 128) * L];
    const top = [s.camL + e.cart.x, e.cart.y], elbow = along(top, upper, Q.upper), hand = along(elbow, fore, Q.fore), put = (q, [x, y]) => { q.x = s.X(x); q.y = s.Y(y); };
    for (const q of e.bits) put(q, q.kind === 'trolley' ? [top[0], top[1] - 3] : q.kind === 'neck' ? [hand[0] + e.side * Q.neck, hand[1]] : q.arm ? along(elbow, fore, q.at) : along(top, upper, q.at));
    put(e, [hand[0] + e.side * Q.ball, hand[1]]); const a = Math.atan2(mark(w, e).y - e.y, mark(w, e).x - e.x), c = Math.cos(a), d = Math.sin(a), x = e.x + c * Q.noz * PX, y = e.y + d * Q.noz * PX; Object.assign(e.noz, { x, y, fr: Math.round((a / Math.PI + 0.5) * 8) & 15 });
    if (e.t % Q.gap === 0 && w.sight(e)) foeOut(w, x, y, c * Q.v, d * Q.v, harm('burst', tierOf(w, 'ghfmis')), { ...BURST, se: '2a', art: 'ghfmis', by: e, lit: 'ghmuz', kg: TUBE.kg }); }
  // 人質：手を振って待つ。自機が近づくと礼を言い、画面の左の外へ走って逃げる。弾は当たらない【案】
  const HAND = { h: 9, says: [['man1', '作業員：おお！　助けにきてくれたのか！'], ['man2', '作業員：はやくテロリストを止めてくれ。原油が流出してしまう！'], ['man3', '作業員：ああ、もうだめかとおもったぜ！']] };
  function handStep(w, s, e) { const [near, high] = PLAT.near; if (e.free) { strollStep(w, s, e); if (off(s, e)) e.hp = 0; return; } e.fr = posed(e, 'idle', e.t);
    if (Math.abs(w.m.x - e.x) > near * PX || Math.abs(w.m.y - e.y) > high * PX || !quiet(s)) return; const [id, text] = HAND.says[s.freed % HAND.says.length]; say(s, id, text, 4); s.freed++; e.free = 1; e.to = s.camL - VW; }
  const PLATFORM = { ph: 'land', van: null, lines: PLAT.lines, step: PLAT.step, saved: s => [s.freed, PLAT.hands.length],
    first(w, s) { const Q = PLAT, by = (k, [x, y]) => unit(s, k, x, { ally: 1, thru: 1, y: ground(s, x, y), face: 1, pilot: mindPilot }); s.phase = 0; s.freed = 0; sight(s, [Q.deck - 77, Q.deck]); s.gen = by('merc', Q.gen); s.bis = by('bis', Q.bis);
      w.enemies.push(cue(s, s.gen, '9680'), cue(s, s.bis, '9636'), ...Q.hands.map(([x, y]) => stroll(s, 'ghhand', x, s.my(ground(s, x, y - HAND.h)) - HAND.h, { face: 1, step: handStep }))); say(s, 'start', 'レジネフ：最も重要なのは、人質を解放することだ', 14); },
    goal: { land: ['東へ進む', PLAT.deck + VW / 2], chase: '傭兵と話す', genos: 'ジェノスと話す', bishop: 'ビショップと話す', leap: 'ビショップと話す', go: 'ビショップと話す', leave: 'ジェノスを見送る', field: [(w, s) => `人質を逃がしながら、プラントを東へ抜ける（${s.freed}／${PLAT.hands.length}名）`, PLAT.end + VW / 2], halt: 'シヴァルツと話す', duel: ['シヴァルツを倒す', (w, s) => s.sch], beat: 'シヴァルツと話す', blow: '敵の部下と話す', rigs: ['作業機械の腕を壊す', (w, s) => s.rigs && w.enemies.find(e => e.type === 'ghcrane' && !e.ally)], end: '敵の部下と話す' },
    steps: {
      land(w, s) { if (!pan(s, PLAT.deck) || !quiet(s)) return; s.phase = PLAT.step.chase; say(s, 'chase', 'ジェノス：（通信）テロリストを逃がすな！', 5); T.act(s, { look: s.gen }); s.ph = 'chase'; },
      chase(w, s) { if (quiet(s)) s.phase = Math.max(s.phase, PLAT.step.genos); if (s.phase < PLAT.step.met) return; s.song = { no: '19' }; say(s, 'genos', 'アルベルト：ジェノス！　お前もこの戦場にきていたのか！？', 12); T.act(s, { look: s.gen }); s.ph = 'genos'; },
      genos(w, s) { if (!quiet(s)) return; s.phase = PLAT.step.bishop; s.ph = 'bishop'; },
      bishop(w, s) { if (s.phase < PLAT.step.jeer) return; say(s, 'bishop', 'ビショップ：ドサクサにまぎれて、殺っちまおうか？', 10); T.act(s, { look: s.bis }); s.ph = 'leap'; },
      leap(w, s) { if (quiet(s) && s.phase < PLAT.step.leap) s.phase = PLAT.step.leap; if (s.phase < PLAT.step.off) return; s.song = { no: '09' }; say(s, 'go', 'ビショップ：じゃ、代わりにテロリストをみな殺しにしてやるぜ！', 5); s.ph = 'go'; },
      go(w, s) { if (!quiet(s)) return; s.phase = PLAT.step.leave; s.ph = 'leave'; },
      leave(w, s) { const Q = PLAT; if (s.phase < Q.step.free) return; sight(s, [Q.deck, Q.end]); s.wingAt = s.camL + VW + 24; s.ph = 'field'; },
      field(w, s) { const Q = PLAT, a = w.wing; posts(w, s, Q); waves(w, s); const q = Q.talk.find(([x, id]) => s.camL > x && !(s.heard ||= []).includes(id)); if (q && quiet(s)) { s.heard.push(q[1]); say(s, q[1], 'ビショップ：（通信）もっとハデにできねーのか？', 8); }
        if (a && a.w.m.x > s.X(Q.part)) a.order = 1; if (s.camL < Q.end - Q.lead || s.my(w.m.y) > Q.high || A.inAir(w.m) || !pan(s, Q.end)) return;
        if (a) a.order = 1; for (const e of s.band || []) e.fled = 1; s.phase = Q.step.boss; s.sch = foil(w, s, 'sch', floored(s, Q.boss), '9740', Q.hp, 'beat', '976C'); s.ph = 'halt'; },
      halt(w, s) { if (s.phase >= PLAT.step.fight) s.ph = 'duel'; },
      duel() {},
      beat(w, s) { const [x, y, n] = PLAT.pith; if (s.phase < PLAT.step.gone) return; w.enemies.unshift(thing(s, 'ghpith', x, y, { ally: 1, thru: 1, hb: [], step(w, s, e) { e.fr = Math.min(n - 1, e.t); } })); s.wait = PLAT.rest[0]; s.ph = 'blow'; },
      blow(w, s) { if (s.wait && --s.wait) return; if (!s.blown) { s.blown = 1; s.song = { no: '4A' }; say(s, 'blow', '部下：こうなったら、プラントを爆破してでも、お前を倒してやる！', 10); return; } if (!quiet(s) || ++s.blown <= PLAT.rest[1]) return; s.turn = { at: s.f, ...PLAT.turn }; s.rigs = 0; s.round = 0; s.ph = 'rigs'; },
      rigs(w, s) { if (s.f - s.turn.at === s.turn.n * s.turn.step) s.far = 'blast'; if (s.rigs) return; if (s.round++ < PLAT.rounds) { s.rigs = 2; rig(w, s, 1); rig(w, s, -1); return; } say(s, 'end', '部下：うわあっ、シヴァルツ様……失敗しました！　あれの完成を急いで……', 7); s.wait = PLAT.rest[2]; s.ph = 'end'; },
      end(w, s) { if (quiet(s) && s.wait-- <= 0) s.clear = true; } } };
  // 面 7-2（鉄橋のトラック隊）：食料を運ぶトラック 4 台と並んで橋を走り、倒す点の合計が尽きるまで守る。最後に残った機体が、撃つ前に話す。段取りは $C7:6948（読・測。romtools/scratch/verify/ghrail.py）
  //  面は隊列に固定する：トラック・自機・敵は止まった床の上にいる形で動き、橋の絵と街灯だけが左へ road px／f で流れる（原作も同じ形。機体の足の車輪は、隊列と同じ速さで回り続けている）
  //  left・right：画面の左端の限り、cars：トラックの横（まん中）、y その絵のまん中の縦、hb 当たる箱、hp 耐久（測）、lamp：街灯の間と縦、cloud：雲の帯 [画面の行, 左へ px／f]（どれも測）、foe：最後の機体の [横（画面の左端から）, 耐久]、rest：段の間の f
  const RAIL = { left: 256, right: 1024, road: 3, cars: [384, 640, 896, 1152], y: 154, hb: [-60, 118, -14, 46], hp: 480, low: 1 / 8, wheel: 4, lamp: { gap: 128, n: 5, y: 141 }, far: 9, cloud: [[0, 0], [26, 4], [55, 3], [74, 2], [89, 1], [90, 3], [106, 0]], foe: [288, 550], rest: { boss: 180, end: 120 },
    lines: { 0x885B: ['boss', '兵士：きさま……なかなかやるな。それが、フェルダー司令から受けた命令だ！', 14] } };
  // トラック：敵の弾で傷つき、残りが low を切ると煙を吐き、耐久が尽きると荷台が焼けたまま走り続ける
  function truckStep(w, s, e) { e.fr = e.i * 4 + (e.burnt ? 2 : 0) + Math.floor(e.t / RAIL.wheel) % 2; e.tail = e.burnt ? 'ghtburn' : e.hp < e.hp0 * RAIL.low ? 'ghtlow' : null; }
  function truck(w, s, x, i) { const e = thing(s, 'ghtruck', x, RAIL.y, { type: 'ghtruck', i, ally: 1, thru: 1, face: 1, hb: A.pxBoxes(RAIL.hb, PX), step: truckStep, ...A.hpOf('g', RAIL.hp) });
    e.after = { quiet: 1, go: w2 => { Object.assign(e, { burnt: 1, hard: 1, hb: [], after: null }); A.blastAdd(w2, 'ghend', e.x, e.y); s.burnt = (s.burnt || 0) + 1; if (s.burnt === RAIL.cars.length) s.lost = '輸送隊が全滅した'; } }; return e; }
  const lampStep = (w, s, e) => { driftStep(w, s, e); e.fr = A.clamp(Math.floor((s.mx(e.x) - s.camL) / 32), 0, 7); };   // 灯の向きは、画面の横 32 px ごとに変わる
  // 攻撃ヘリ（原作 B6D8）：自機の上を左右に行き来し、機首の銃で自機をねらう。銃は水平から 45 度を超えて下を向く。自機が背の側へ回ると、振り向く姿 spin をはさんで向きを変える（測：romtools/scratch/verify/ghjet.py）
  const JET = { up: 48, gun: { v: 3 }, spin: [[12, 2], [22, 3], [24, 4]] };
  function jetStep(w, s, e) { const b = e.br; b.go = b.still ? 0 : 1; glide(s, e, think(w, s, e)); soar(s, e, b); e.fr = turning(e, JET.spin) ?? (e.t >> 1 & 1); }
  const jet = (s, x, o) => { const e = wakes(s, { type: 'ghjet', pic: 'ghjet', def: 'B6D8', gun: JET.gun, shoot: fire, ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, vx: 0, vy: 0, free: 1, hover: 1, car: A.VCAR.ghjet, x: s.X(x), ...boxed('B6D8'), step: jetStep, ...o, y: s.Y(s.camT + JET.up) }, x); return Object.assign(e, A.hpOf('g', tough(e))); };
  const CONVOY = { ph: 'ride', van: null, lines: RAIL.lines,
    first(w, s) { const Q = RAIL, L = Q.lamp; sight(s, [Q.left, Q.right]); s.cars = Q.cars.map((x, i) => truck(w, s, x, i)); snowy(s, 5); w.air = { vx: -Q.road * VPF, vy: 0 };   // 隊列が走る速さの分、まわりの空気が左へ流れる（煙と火も流される）
     
      w.enemies.push(...s.cars, ...Array.from({ length: L.n }, (_, i) => thing(s, 'ghlamp', 0, L.y, { ally: 1, thru: 1, hb: [], at: i * L.gap, v: Q.road, span: L.n * L.gap, step: lampStep }))); say(s, 'start', 'ブレンダ：（通信）トラックがやられないように、テロリストたちから守って！', 5); },
    tick(w, s) { const Q = RAIL; s.roll = Q.road * s.f; s.farAt = Q.cloud.map(([y, v]) => [y, 0, v * s.f, 0, Q.far, 256]); },
    goal: { ride: (w, s) => `トラックを守る（残り${RAIL.cars.length - (s.burnt || 0)}／${RAIL.cars.length}台）`, lull: '次の敵に備える', boss: ['最後の機体を倒す', (w, s) => s.last], end: 'トラック隊を見送る' },
    steps: {
      ride(w, s) { if (!raided(w, s)) return; s.wait = RAIL.rest.boss; s.song = { no: '26' }; s.ph = 'lull'; },
      lull(w, s) { if (--s.wait) return; const [x, hp] = RAIL.foe; s.last = unit(s, 'raid', s.camL + x, { face: -1, rank: 1, pilot: mindPilot }); Object.assign(cue(s, s.last, '97A8'), A.hpOf('g', hp)); w.enemies.push(s.last); s.ph = 'boss'; },
      boss(w, s) { if (s.last.hp > 0) return; s.wait = RAIL.rest.end; s.ph = 'end'; },
      end(w, s) { if (s.wait && --s.wait) return; if (!s.over) { s.over = 1; say(s, 'end', 'アルベルト：これで敵ヴァンツァーは全滅したようだな', 5); return; } if (quiet(s)) s.clear = true; } } };
  // 決まった物を全部壊す面（7-3・7-8）：壊した数で会話が進み、最後の 1 つから rest 後に終わりの会話
  //  Q：left・right 画面の左端の限り、aim { WRECK の種類: [[横, 縦]…] }、guns 砲台の [横, 縦]…、talk 壊した数 → 会話、fin 終わりの会話、rest。name：壊す物の呼び方と数え方、away：壊し終えた後の目標、open：始まりの会話
  const razed = (Q, { name, unit: ctr, away, open }) => { const all = Object.values(Q.aim).reduce((n, L) => n + L.length, 0), done = s => Object.keys(Q.aim).reduce((n, k) => n + ((s.wrecks || {})[k] || 0), 0), far = (w, e) => Math.hypot(e.x - w.m.x, e.y - w.m.y);
    return { ph: 'ride', van: null,
      first(w, s) { sight(s, [Q.left, Q.right]); const n = w.enemies.length; for (const k in Q.aim) for (const [x, y] of Q.aim[k]) POST[k](w, s, x, y); s.pods = w.enemies.slice(n); for (const [x, y] of Q.guns || []) podded(w, s, x, y); if (open) say(s, ...open); },
      goal: { ride: [(w, s) => `${name}（${done(s)}／${all}${ctr}）`, (w, s) => (s.pods || []).filter(e => e.hp > 0).sort((a, b) => far(w, a) - far(w, b))[0]], end: away },
      steps: {
        ride(w, s) { waves(w, s); const n = done(s), q = Q.talk[s.calls || 0]; if (q && n >= q[0] && quiet(s)) { s.calls = (s.calls || 0) + 1; if (n < all) say(s, ...q.slice(1)); }
          if (n < all) return; s.wait = Q.rest; s.ph = 'end'; },
        end(w, s) { if (s.wait && --s.wait) return; if (!s.over) { s.over = 1; say(s, ...Q.fin); return; } if (quiet(s)) s.clear = true; } } }; };
  // 面 7-3（水上艦隊）：艦の甲板の上と底にあるイオンノズルを全部壊して、艦隊を止める。段取りは $C4:643B（読・測。romtools/scratch/verify/ghfleet.py）
  const FLOTILLA = razed({ left: 515, right: 6397, rest: 60,
    aim: { noz: [[744, 184], [2248, 168], [2600, 168], [4280, 168], [4680, 168], [5368, 184]], keel: [[1016, 392], [1112, 392], [1784, 328], [2712, 392], [2840, 392], [3416, 328], [3912, 328], [4792, 392], [4920, 392], [5640, 392], [6328, 344], [6392, 344]] },
    talk: [[1, 'one', 'アルベルト：1基破壊したぞ。これでいいんだな？', 9], [6, 'sway', 'ブレンダ：（通信）敵艦の動きが不安定になってきたわ！', 8], [12, 'more', 'アルベルト：まだやらなくちゃならないのか！？', 8], [17, 'last', 'エミル：（通信）アルベルトさん！　あともう一息です！', 6]],
    fin: ['end', 'ブレンダ：（通信）艦隊は機能を失ったわ！　もう大丈夫よ', 9] },
  { name: '艦隊のイオンノズルを壊す', unit: '基', away: '艦隊から離れる', open: ['start', 'エミル：（通信）敵艦のイオンノズルを破壊してください！', 25] });
  // 面 7-8（海底の出入口）：海の底の崖に開いた、機体の出入りするゲートを全部壊す。段取りは $C4:65DA（読・測。romtools/scratch/verify/ghgate.py）
  const SEABED = razed({ left: 530, right: 4352, rest: 240,
    aim: { gateL: [[856, 424], [1944, 376], [2568, 344], [3224, 184], [3416, 584]], gateR: [[1352, 488], [1560, 232], [2264, 264], [2888, 424], [3720, 424]], gateB: [[4472, 696]] },
    guns: [[776, 504], [1464, 472], [1880, 280], [2520, 248], [3112, 72], [3160, 456], [3416, 696], [1624, 312], [2264, 504], [2296, 360], [3864, 312], [4152, 312], [3960, 56], [1368, 616], [1624, 488], [1880, 424], [3160, 232], [2968, 472], [3800, 552]],
    talk: [[1, 'one', 'アルベルト：1つめのゲートを破壊したぞ', 6], [4, 'four', 'アルベルト：4つめのゲートを破壊した。ゲートはあといくつ残っている？', 8], [6, 'six', 'ブレンダ：（通信）スキャンが終わったわ。あと5つゲートが残っているわね', 6], [10, 'ten', 'アルベルト：よし！　あと1つだな', 6]],
    fin: ['end', 'アルベルト：海底の出入口は破壊した！', 10] },
  { name: '海底のゲートを壊す', unit: 'か所', away: 'アルベルトの報告を聞く' });
  // 面 7-4（モルフスク）：無人の街の穴から地下の爆薬庫へ下り、兵士の戦車と戦う。ルークが戦車にとどめを刺すと爆薬が爆発し、燃える街を、追ってくる爆発より先に西へ戻る。途中で、柱にはさまれたルークを助ける
  //  2 人と戦車は原作の脚本（98B2・98D4・97CE・9838）のまま、段の番号 s.phase を合図に動く。段取りは $C4:64B5〜6BFD（読・測。romtools/scratch/verify/ghvault.py）
  //  left：画面の左端の始め、hole：穴に気づく画面の左端、cellar：地下に着いたと見る画面の上端で、そこから上へは戻れない。hall：戦車が見える画面の左端、gate・flee：戦う間と、ルークが来てからの画面の左端、tank・luke・trap・rub：戦車・ルーク・はさまれたルーク・柱の [横, 縦]、wait：戦車が倒れてから会話までと、その後の f
  //  far：逃げる時に画面の左端が行ける左の限り、out：面を出る横。front：追ってくる爆発の始めの横、out2・near2：画面の外・中での速さ px／f、beat：爆発の間 f、road：道の [上, 下]、fall：道が崩れる横の範囲
  //  heat：地下の火が回るまでの f、火の届く縦（足もと）、傷を受ける間 f と傷（原作は 24 f に 84 で、耐久 750 の 1/9。ここでは会話の後すぐに走り出せないので、割合を半分にした【案】）
  const CELLAR = { left: 530, hole: 560, cellar: 440, hall: 4960, gate: 5216, flee: 5344, tank: [5361, 560], luke: [5184, 560], trap: [1296, 400], rub: [1320, 400], hp: 256, wait: [120, 60], far: 1200, out: 535,
    front: { x: 5440, fast: 2, slow: 0.5, beat: 32, road: [432, 496], fall: [[4656, 5440], [3632, 4000], [1728, 2912]] }, heat: { after: 50, y: 530, beat: 24, dmg: 21 },
    step: { meet: 14, duel: 15, beat: 15, luke: 27, shot: 28, dead: 29, blast: 32, trap: 42, dig: 43, free: 44 },
    props: [[2760, 408], [2552, 408], [2552, 328], [2760, 88], [5000, 408], [4840, 408], [4456, 392], [4120, 312], [3992, 408], [3800, 408], [3672, 328], [2040, 408], [2120, 408], [1928, 328], [1864, 408]],
    slabs: [[4984, 360], [4984, 280], [3928, 360], [3928, 200], [2952, 280], [2904, 360], [2744, 280], [2504, 360], [2408, 360], [2296, 360], [4344, 344], [4440, 344], [4248, 344], [3848, 360], [3768, 280], [3704, 360], [1896, 360]],
    lines: { 0x8CAC: ['meet', '兵士：（通信）きさまか！　われわれの計画をジャマする傭兵というのは！', 8], 0x8DF0: ['dead', '兵士：（通信）ぐわああっ！', 2], 0x8E9B: ['trap', 'ルーク：（通信）ヴァンツァーがガレキにはさまれたようだ……', 10], 0x8F08: ['free', 'ルーク：（通信）なぜ、私を助けた？', 6] } };
  // 追ってくる爆発：画面の外では速く、画面の中ではゆっくり左へ進み、画面を出ると止まって待つ。fall の範囲では、通った道が 16 px ずつ崩れる（読 $C1:915C〜91E5、表 $C7:5D92）
  function chased(w, s) { const Q = CELLAR.front, x = s.front ??= Q.x, to = x - s.camL; s.front -= to < 0 ? 0 : to < VW + 16 ? Q.slow : Q.fast; const c = Math.ceil(s.front / 16) * 16, fall = Q.fall.some(([a, b]) => s.front >= a && s.front < b);
    if (!fall) return; if (Math.ceil(x / 16) * 16 !== c) s.patch({ cut: [[c, Q.road[0], c + 16, Q.road[1]]], cells: [[c, Q.road[0], c + 16, Q.road[1] + 16]], pic: 'vx_shot_ghgap', at: [c - c % 128, Q.road[0]] });
    if (s.f % Q.beat === 0) { A.blastAdd(w, 'ghend', s.X(s.front), s.Y(Q.road[0] + A.dice(w, 48))); if (to < VW + 64) A.seOut(w.m, '8d'); } }
  // 燃える地下：火が回った後は、足もとが深い所にある間ずっと傷を受ける
  function cooked(w, s) { const Q = CELLAR.heat; if (++s.burnt < Q.after || s.burnt % Q.beat || s.my(A.footAt(w.m)) < Q.y) return; A.hurt(w, Q.dmg); A.blastAdd(w, 'ghfire', w.m.x + (A.dice(w, 160) - 80) * PX, s.Y(Q.y + 70)); }
  const VAULT = { ph: 'road', van: null, lines: CELLAR.lines, step: CELLAR.step,
    first(w, s) { sight(s, [CELLAR.left, CELLAR.gate]); s.phase = 0; },
    goal: { road: ['東へ進む', 750], hole: ['道の穴から地下へ下りる', 750], cellar: ['地下を東へ進む', CELLAR.hall + VW / 2], hall: ['地下を東へ進む', CELLAR.gate + VW / 2], meet: '兵士と話す', duel: ['兵士の戦車を壊す', (w, s) => s.tank], beat: '兵士と話す', dying: '兵士と話す', luke: 'ルークを止める', flee: 'ルークを止める', blast: '爆発に備える',
      run: ['爆発に追いつかれる前に、街の西へ逃げる', CELLAR.trap[0]], dig: ['ルークをはさむ柱を壊す', (w, s) => s.rub], free: 'ルークと話す', out: ['街の西へ脱出する', CELLAR.out] },
    steps: {
      road(w, s) { waves(w, s); if (s.camL < CELLAR.hole) return; say(s, 'hole', 'アルベルト：地下にトンネルが！　やつらは地下にひそんでいたというわけか！', 8); s.ph = 'hole'; },
      hole(w, s) { waves(w, s); const Q = CELLAR; if (s.camT < Q.cellar) return; s.lim[2] = Q.cellar; say(s, 'cache', 'アルベルト：このコンテナは爆薬のケースだ！　やつらは街をふっとばすつもりなのか？', 20); s.ph = 'cellar'; },
      cellar(w, s) { waves(w, s); const Q = CELLAR; if (s.camL < Q.hall) return; s.tank = cue(s, tank(s, SAPPER, 'ghsap', 'C248', '98B2', ...Q.tank), '98B2'); s.tank.step = tankStep; w.enemies.push(s.tank); s.lim[0] = Q.hall; s.ph = 'hall'; },
      hall(w, s) { if (!pan(s, CELLAR.gate)) return; s.phase = CELLAR.step.meet; s.ph = 'meet'; },
      meet(w, s) { if (s.said !== 0x8CAC || !quiet(s)) return; const Q = CELLAR; s.song = { no: '09' }; bout(s.tank, SAPPER.hp, () => { s.phase = Q.step.beat; cue(s, s.tank, '98D4').step = tankStep; s.wait = Q.wait[0]; s.ph = 'beat'; }); s.ph = 'duel'; },
      duel() {},
      beat(w, s) { if (s.wait-- > 0) return; say(s, 'beat', '兵士：（通信）おれの機体を破壊すると、ここに仕かけられた爆薬がすべて爆発するようになっているのだ……', 12); T.act(s, { look: s.tank }); s.wait = CELLAR.wait[1]; s.ph = 'dying'; },
      dying(w, s) { if (!quiet(s) || s.wait-- > 0) return; const Q = CELLAR; if (!s.over) { s.over = 1; s.song = { no: '40' }; say(s, 'luke', 'ルーク：（通信）だから、お前は甘いというのだ。早くとどめをさせっ！', 6); return; }
        s.luke = unit(s, 'luke', Q.luke[0], { face: 1, y: ground(s, ...Q.luke), pilot: mindPilot, prey: () => s.tank }); w.enemies.push(cue(s, s.luke, '97CE')); s.phase = Q.step.luke; s.ph = 'luke'; },
      luke(w, s) { const Q = CELLAR; if (s.said !== 0x8DF0 || !quiet(s) || s.tank.hp > 0) return; s.phase = Q.step.dead; s.song = { no: '26' }; tremble(w); s.ph = 'flee'; },
      flee(w, s) { const Q = CELLAR; if (!pan(s, Q.flee)) return; tremble(w, 0); s.phase = Q.step.blast; s.white = { at: s.f, from: 31, step: 3 }; s.skin = 'ghred'; s.shine = 'ghheat'; s.rain = { pic: 'ghember', step: [3, 8], pace: [1, 1] }; A.seOut(w.m, '8d'); s.wait = Q.wait[1]; s.ph = 'blast'; },
      blast(w, s) { const Q = CELLAR; if (s.wait-- > 0) return; if (s.wait === -1) { say(s, 'blast', 'アルベルト：なんてことを！　やつを破壊すると、爆弾のスイッチが入るんだ！', 14); return; } if (!quiet(s)) return;
        s.song = { no: '3C' }; sight(s, [Q.far, s.W - VW]); s.lim[2] = RIM; s.burnt = 0; s.luke.hp = 0; s.phase = Q.step.trap; s.luke = unit(s, 'luke', Q.trap[0], { face: 1, y: ground(s, ...Q.trap), pilot: mindPilot }); w.enemies.push(cue(s, s.luke, '9838'));
        s.rub = thing(s, 'ghrub', ...Q.rub, { hard: 1, hb: A.pxBoxes([-12, 24, -28, 56], PX), ...A.hpOf('g', Q.hp), onFell: () => A.blastAdd(w, 'ghend', s.rub.x, s.rub.y) }); w.enemies.push(s.rub); for (const p of Q.props) wreck(w, s, 'prop', ...p); for (const p of Q.slabs) wreck(w, s, 'slab', ...p); s.ph = 'run'; },
      run(w, s) { waves(w, s); chased(w, s); cooked(w, s); if (s.phase < CELLAR.step.dig) return; s.rub.hard = 0; s.ph = 'dig'; },
      dig(w, s) { chased(w, s); cooked(w, s); if (s.rub.hp > 0) return; s.phase = CELLAR.step.free; sight(s, [CELLAR.left, s.W - VW]); s.ph = 'free'; },
      free(w, s) { cooked(w, s); if (s.said === 0x8F08 && quiet(s)) s.ph = 'out'; },
      out(w, s) { cooked(w, s); if (s.mx(w.m.x) < CELLAR.out) s.clear = true; } } };
  // 面 7-5（北の海岸）：崖を下り、岬の駆逐艦の砲撃をくぐって、接岸した揚陸艇の砲台と艦橋を壊す。降伏した兵をビショップが撃つ。段取りは $C7:6A24（読・測。romtools/scratch/verify/ghshore.py）
  //  bis・sea・dock：画面を止める左端、end：揚陸艇の前で動ける右の端。yield：降伏する兵の機体の [横, 縦]、greed：ビショップが戻ってくる横。hull：壊れた船体の絵の [左, 上, 右, 下]、boom：船体の爆発の [数, 間 f]、dome：光の球 [まん中の横, 縦, 白くなりきる f, 戻る間 f]
  const SHORE = { left: 530, bis: 1024, sea: 2784, dock: 3136, end: 3259, ahead: 242, posts: [['deck', 3320, 616], ['deck', 3384, 616], ['deck', 3448, 616], ['pane', 3480, 584]], yield: [3368, 590], greed: 3104, hull: [3222, 591, 3468, 623], scar: [[3216, 560, 3552, 672], 'ghruin18'], boom: [55, 1], swap: 41, over: 85, dome: [3400, 560, 41, 1.5, 'blast'], wait: [60, 60, 40],
    step: { bis: 4, done: 6, yield: 30, told: 31, greed: 33, shot: 34 }, lines: { 0x8F35: ['bis', 'アルベルト：ビショップ！', 9], 0x8F8C: ['yield', '兵士：（通信）ま、待って！　撃たないでくれ！', 18], 0x9035: ['greed', 'アルベルト：なにっ！　ビショップ！？', 3], 0x9045: ['kill', 'ビショップ：（通信）これで40機目だぜ', 20] } };
  // 岬の駆逐艦：奥の景色の中に居て、奥と同じ割合 far で送られる。自機が立っている時だけ、その足もとを狙って撃つ（宙にいる間は待つ）。shots 発撃つと、加速 acc px／f² で右へ去る
  //  砲弾は time f で届く。近づくほど大きくなり（絵の替わる f：big）、始めの hard f は撃ち落とせない。落ちると火柱が burn f 立ち、触れている間は beat f ごとに傷を受ける（測）
  const DESTROYER = { at: [400, 184], far: 1 / 16, shots: 9, gap: 96, acc: 0.25, shell: { time: 61, g: 0.13, hp: 128, hard: 18, big: [0, 10, 19, 28, 35, 41, 46, 50, 54, 58], dmg: 126, near: [-24, 48, -32, 64] }, pillar: { burn: 50, cells: 10, up: 64, from: 17, beat: 8, dmg: 32, se: 'a7', hb: [-32, 64, 56, 8] } };
  const destroyer = s => thing(s, 'ghdd', 0, 0, { ally: 1, thru: 1, hb: [], behind: 1, face: 1, out: 0, v: 0, step: shipStep });
  function shipStep(w, s, e) { const Q = DESTROYER; if (e.off) e.v += Q.acc; e.out += e.v; e.x = s.X(s.camL * (1 - Q.far) + Q.at[0] + e.out); e.y = s.Y(s.camT + Q.at[1]); if (e.out > VW) e.hp = 0; }
  function salvo(w, s, e) { const Q = DESTROYER; if (s.wait-- > 0 || A.inAir(w.m)) return; if (e.shot === Q.shots) { e.off = 1; return; } e.shot = (e.shot || 0) + 1; s.wait = Q.gap; A.seOut(w.m, '8d');
    w.enemies.push(thing(s, 'ghnear', 0, 0, { type: 'ghnear', x: e.x, y: e.y, from: [e.x, e.y], to: [w.m.x, A.footAt(w.m)], age: 0, hard: 1, hb: A.pxBoxes([-8, 16, -8, 16], PX), ...A.hpOf('g', Q.shell.hp), step: shellStep })); }
  function shellStep(w, s, e) { const Q = DESTROYER.shell, u = ++e.age / Q.time, [x, y] = e.from; e.hard = e.age < Q.hard ? 1 : 0; e.fr = Q.big.findLastIndex(f => e.age > f); e.x = x + (e.to[0] - x) * u; e.y = y + (e.to[1] - y) * u + Q.g / 2 * Q.time ** 2 * u * (1 - u) * PX;
    if (u < 1) return; e.hp = 0; if (touched(w, e, Q.near)) A.hurt(w, Q.dmg); A.blastAdd(w, 'ghruin', e.x, e.y); w.enemies.push(thing(s, 'ghpill', 0, 0, { x: e.x, y: e.y + DESTROYER.pillar.up * PX, ally: 1, thru: 1, hb: [], age: 0, step: pillarStep })); A.seOut(w.m, DESTROYER.pillar.se); }
  function pillarStep(w, s, e) { const Q = DESTROYER.pillar, [x, W, y, H] = Q.hb; if (++e.age >= Q.burn) { e.hp = 0; return; } e.fr = Math.floor(e.age / Q.burn * Q.cells); if (e.age >= Q.from && (e.age - Q.from) % Q.beat === 0 && touched(w, e, [x, W, y, H])) A.hurt(w, Q.dmg); }
  // 船体が続けて爆発し、光（光の球 dome か、画面の全部の白 white）が強い間に、壊れた絵へ替わる
  //  Q：hull 爆発の起きる枠、boom［数, 間 f］、dome 光の球［横, 縦, 白くなりきる f, 戻る速さ, 種類］、swap 絵の替わる f、over 光の消える f、scar 絵の替わる枠と壊れた絵、cut 抜ける床。絵の替わる f に真を返す
  const flash = (s, Q, wait) => { const [x, y, full, fade, kind] = Q.dome; s.boom = 0; s.dome = { at: s.f + wait, x, y, full, fade, kind }; };
  function scuttle(w, s, Q) { const [l, t, r, b] = Q.hull, [n, gap] = Q.boom, [box, pic] = Q.scar, k = s.boom++; if (k % gap === 0 && k < n * gap) A.blastAdd(w, k % (3 * gap) ? 'ghburst' : 'ghend', s.X(l + A.dice(w, r - l)), s.Y(t + A.dice(w, b - t)));
    if (k !== Q.swap) return false; s.patch({ cells: [box], pic: 'vx_shot_' + pic, at: box.slice(0, 2), ...(Q.cut && { cut: Q.cut }) }); return true; }
  const BEACH = { ph: 'road', van: null, lines: SHORE.lines, step: SHORE.step,
    first(w, s) { sight(s, [SHORE.left, SHORE.dock]); s.phase = 0; s.ship = destroyer(s); w.enemies.push(s.ship); say(s, 'start', 'ブレンダ：（通信）敵の揚陸艇らしき反応をキャッチしたわ！', 12); },
    goal: { road: ['東へ進み、揚陸艇を探す', SHORE.dock + VW / 2], bis: 'ビショップと話す', cape: ['東へ進み、揚陸艇を探す', SHORE.dock + VW / 2], warn: '砲撃に備える', salvo: '駆逐艦の砲撃を避ける', shore: ['東の揚陸艇へ進む', SHORE.dock + VW / 2], guns: ['揚陸艇の砲台と艦橋を壊す', (w, s) => s.guns.find(e => e.hp > 0)], burst: '爆発に備える', yield: ['降伏した兵に近づく', (w, s) => s.pow], greed: '兵士と話す', leave: 'ビショップと話す', end: '通信を聞く' },
    steps: {
      road(w, s) { if (!pan(s, SHORE.bis)) { waves(w, s); return; } s.phase = SHORE.step.bis; const x = s.camL - 32; s.bis = cue(s, unit(s, 'bis', x, { face: 1, pilot: mindPilot }), '9AA4'); w.enemies.push(s.bis); s.ph = 'bis'; },
      bis(w, s) { if (s.phase < SHORE.step.done - 1) return; sight(s, [SHORE.bis, SHORE.dock]); s.ph = 'cape'; },
      cape(w, s) { if (!pan(s, SHORE.sea)) { waves(w, s); return; } s.song = { no: '09' }; say(s, 'ship', 'ブレンダ：（通信）岬の駆逐艦が砲撃を始めたわ！', 4); T.act(s, { look: s.ship }); s.wait = SHORE.wait[0]; s.ph = 'warn'; },
      warn(w, s) { if (quiet(s)) s.ph = 'salvo'; },
      salvo(w, s) { salvo(w, s, s.ship); if (!s.ship.off) return; sight(s, [SHORE.sea, SHORE.dock]); s.ph = 'shore'; },
      shore(w, s) { posts(w, s, SHORE); if (!pan(s, SHORE.dock)) { waves(w, s); return; } posts(w, s, { ...SHORE, ahead: 1e9 }); s.guns = w.enemies.filter(e => e.post); sight(s, [SHORE.dock, SHORE.end]); s.ph = 'guns'; },
      guns(w, s) { if (s.guns.some(e => e.hp > 0)) return; s.wait = SHORE.wait[1]; flash(s, SHORE, s.wait); s.ph = 'burst'; },
      burst(w, s) { if (s.wait-- > 0) return; scuttle(w, s, SHORE); if (s.boom < SHORE.over) return; s.song = { no: '18' }; s.phase = SHORE.step.yield; const [x, y] = SHORE.yield; s.pow = cue(s, unit(s, 'gru', x, { y: ground(s, x, y), rank: 1, pilot: mindPilot }), '9ACC'); w.enemies.push(s.pow); s.ph = 'yield'; },
      yield(w, s) { if (s.phase < SHORE.step.told || !quiet(s)) return; s.phase = SHORE.step.greed; s.bis = cue(s, unit(s, 'bis', SHORE.greed, { face: 1, pilot: mindPilot }), '9AF2'); w.enemies.push(s.bis); s.ph = 'greed'; },
      greed(w, s) { if (s.said !== 0x9045) return; s.ph = 'leave'; },
      leave(w, s) { if (s.bis.hp > 0 && w.enemies.includes(s.bis) || !quiet(s)) return; say(s, 'end', 'アルベルト：くそっ！　もう少しで聞き出せたところを……', 4); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 7-6（敵基地の砲台）：爆薬を積んだ無人の揚陸艇に乗って海を渡る。艇が進んだ横 X で段が進む：上空の艦隊が光線で全滅し、岸の砲台に着く。爆薬が発火しないので、艇の 3 つの蓋の中の起爆部を撃って爆発させる。段取りは $C1:85B5・$C1:8956（読・測。romtools/scratch/verify/ghsea.py）
  //  at：艇の始めの X と絵のまん中の縦、mid：X から絵のまん中まで、deck：X から甲板の左右の端・縦・厚み（下からは抜けられる）、v：速さ px／f。sky・near・dock：艦隊の会話・着く前の会話・着岸の X、shock：着岸した先で続く爆発の［f, 間, 左右］、core：X から核の横と、縦・当たる箱・耐久
  const CRAFT = { left: 591, right: 4901, at: [715, 439], mid: 12, deck: [-184, 184, 412, 16], v: 1, sky: 1280, near: 4736, dock: 5040, shock: [600, 16, 152, 64], lid: 32, core: { at: [-20, 44, 108], y: 419, hb: [-16, 32, -16, 32], hp: 128 }, ahead: 242, posts: [['bore', 5176, 280], ['bore', 5128, 328], ['bore', 5176, 376]],
    hull: [4887, 380, 5163, 489], boom: [27, 2], swap: 64, over: 130, white: { from: 31, up: 2, hold: 4, step: 2 }, scar: [[5040, 224, 5152, 464], 'ghruin19'], cut: [[5040, 224, 5120, 464]], rest: 120 };
  function craftStep(w, s, e) { const Q = CRAFT, [l, r, y, h] = Q.deck; if (e.go) e.X += Q.v; e.x = s.X(e.X + Q.mid); board(s, e, [s.X(e.X + l), s.X(e.X + r), s.Y(y), s.Y(y + h)], e.go ? Q.v * VPF : 0); }
  // 上空の艦隊：艇と一緒に進む 1 枚の絵。光線の先が tip[0] から tip[1] へ grow px／f で伸び、hold f の後に、元の側から fade px／f で消える（横は画面の px、high：太さ）。先が着くと燃える絵 2 つを beat f おきに替え、光線の後 gone f で消える
  const SKY = { at: [18, 336], tip: [VW, 16], grow: 8, hold: 120, fade: 12, high: 14, col: '#c8e8d0', beat: 8, gone: 60, rise: '7a' };   // rise：光線が伸びる間の音（$C1:897A）
  function skyStep(w, s, e) { const Q = SKY, [from, to] = Q.tip; e.x = s.X(s.craft.X + Q.at[0]); if (e.lit === undefined) return; const t = s.f - e.lit, tip = Math.max(to, from - Q.grow * t), hit = Math.ceil((from - to) / Q.grow); if (t === hit) say(s, 'burn', '兵士：（通信）ああっ！　ダメですっ！', 4);
    if (t >= hit) e.fr = 1 + (Math.floor(t / Q.beat) & 1); if (t > hit + Q.hold && quiet(s)) e.out ??= s.f; const tail = e.out === undefined ? from : from - Q.fade * (s.f - e.out), left = Q.gone + (from - to) / Q.fade - (s.f - (e.out ?? s.f));
    e.beam = tail > tip ? { at: [s.camL + tip - s.mx(e.x), -Q.high / 2], size: [tail - tip, Q.high], col: Q.col } : null; e.tone = e.beam && (t < hit ? Q.rise : RAY); if (!e.beam) e.see = Math.max(0.01, left / Q.gone); if (left <= 0) e.hp = 0; }
  const aloft = { ally: 1, thru: 1, hb: [] };
  const FERRY = { ph: 'cast', van: null,
    floor(w, s) { const [X, y] = CRAFT.at; s.craft = thing(s, 'ghcraft', X, y, { ...aloft, X, step: craftStep }); s.sky = thing(s, 'ghsky', X, SKY.at[1], { ...aloft, step: skyStep }); w.enemies.push(s.sky, s.craft); craftStep(w, s, s.craft); },   // 自機は、この動く床の上から始める
    first(w, s) { sight(s, [CRAFT.left, CRAFT.right]); say(s, 'start', 'レジネフ：（通信）その無人揚陸艇には、爆薬が満載されている', 18); },
    tick(w, s) { if (s.ph !== 'cast' && s.craft.hp > 0) waves(w, s); posts(w, s, CRAFT); },
    goal: { cast: '出発を待つ', ...Object.fromEntries(['sail', 'sky', 'beam', 'on', 'near'].map(k => [k, ['揚陸艇に乗って、敵基地の砲台へ向かう', (w, s) => s.craft]])), dock: ['揚陸艇の爆発を待つ', (w, s) => s.craft], dud: '通信を聞く', cores: [(w, s) => `揚陸艇の起爆部を撃つ（残り${s.cores.filter(e => e.hp > 0).length}／${s.cores.length}個）`, (w, s) => s.cores.find(e => e.hp > 0)], blast: '爆発に備える', end: '砲台を壊した' },
    steps: {
      cast(w, s) { if (!quiet(s)) return; s.craft.go = 1; s.ph = 'sail'; },
      sail(w, s) { if (s.craft.X < CRAFT.sky) return; say(s, 'sky', 'ブレンダ：（通信）上空の味方艦隊で、なにか動きがあるみたい', 12); s.ph = 'sky'; },
      sky(w, s) { if (!quiet(s)) return; s.sky.lit = s.f; s.ph = 'beam'; },
      beam(w, s) { if (s.sky.hp > 0) return; say(s, 'lost', 'ブレンダ：（通信）キャリアー艦隊が、全滅しちゃった……', 14); s.ph = 'on'; },
      on(w, s) { if (s.craft.X < CRAFT.near) return; s.song = { no: '26' }; say(s, 'near', 'アルベルト：揚陸艇がもう少しで接岸する！　敵砲座の目の前だ', 7); s.ph = 'near'; },
      near(w, s) { if (s.craft.X < CRAFT.dock) return; s.craft.go = 0; A.quake(w, 5, 'jolt'); s.wait = CRAFT.shock[0]; s.ph = 'dock'; },
      dock(w, s) { const [, gap, x, r] = CRAFT.shock; if (--s.wait > 0) { if (s.wait % gap === 0) A.blastAdd(w, 'ghburst', s.X(s.craft.X + x + A.dice(w, r)), s.Y(CRAFT.at[1] + 12 - r / 2 + A.dice(w, r))); return; } say(s, 'dud', 'ブレンダ：（通信）艦の3つのハッチを開けて、中のコアを撃つのよ！', 18); s.wait = CRAFT.lid; s.ph = 'dud'; },
      dud(w, s) { if (!quiet(s) || --s.wait > 0) return; const Q = CRAFT.core; s.craft.fr = 1; A.seOut(w.m, '76'); s.cores = Q.at.map(x => thing(s, null, s.craft.X + x, Q.y, { type: 'ghcore', hide: 1, hb: A.pxBoxes([Q.hb], PX), ...A.hpOf('g', Q.hp), onFell: () => A.blastAdd(w, 'ghend', s.X(s.craft.X + x), s.Y(Q.y)) })); w.enemies.push(...s.cores); s.ph = 'cores'; },
      cores(w, s) { if (s.cores.some(e => e.hp > 0)) return; s.boom = 0; s.white = { at: s.f, ...CRAFT.white }; s.wait = CRAFT.rest; s.ph = 'blast'; },
      blast(w, s) { if (scuttle(w, s, CRAFT)) { s.drop(s.craft.bed); s.craft.hp = 0; for (const e of w.enemies) if (e.post) e.hp = 0; } if (s.boom < CRAFT.over || --s.wait > 0) return; say(s, 'end', 'アルベルト：砲台を破壊した！', 4); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 7-7（敵基地の地下トンネル）：ルヴェンがトンネルに爆弾を 7 つ仕掛ける間、彼を守る。終わると、止まっている列車の荷台に 2 人で乗って逃げ、追ってきた大型機ブロンテスと走りながら戦う。段取りは $C4:5820・$C7:6ACC（読・測。romtools/scratch/verify/ghtunnel.py）
  //  mate：ルヴェンの始めの横と、始めの会話まで先に行く横、plan：会話の画面の左端、charges：爆弾の横、y その絵のまん中の縦、blink［点滅の 1 周り, 明るい f］、work：1 つ仕掛ける間の [この f まで, 絵のコマ]、lay：爆弾を置く f、lead［画面の左端が、ルヴェンの何 px 手前まで, 何 px 手前から］
  //  pass［この数を仕掛けると列車が通る, 出る横, 速さ px／f］、train［止まっている列車のまん中の横, 縦］、bed：荷台の床 [左, 右, 縦, 厚み]、meet：列車を見つける横、seat：荷台で待つ横、leap：荷台へ跳ぶ高さ px、hold：荷台に乗ってからの画面の左端
  //  go：列車が動く［会話の後の f, 加速 px／f², 速さの限り px／f］、leave：湧いた敵が去る f、band［爆発の出ない縦の範囲。画面の px］、foe［ブロンテスが来る f, 画面の左端からの横］、hp その耐久、dome 光の球［広がる f, 戻る速さ］、rest：それから終わりまでの f
  //  列車が動く間は、面を列車に固定する（面 7-2 と同じ形）：荷台も自機も敵も止まった床の上にいる形で動き、トンネルの絵と置いてきた爆弾だけが右へ流れる
  const TUNNEL = { left: 560, plan: 640, mate: [604, 760], charges: [928, 1440, 1952, 2464, 2976, 3488, 4000], y: 184, blink: [32, 4], lay: 71, lead: [195, 64], pass: [2, 2048, 2], train: [4176, 140], bed: [4124, 4282, 143, 4], meet: 4096, seat: 4208, leap: 62, hold: 4144, go: [120, 0xC0 / 65536, 4], leave: 120, band: [80, 200], foe: [300, VW + 60], hp: 3000, dome: [106, 3], rest: 120, step: { fell: 11 },
    work: [[5, 8], [10, 9], [14, 10], [16, 16], [18, 17], [19, 15], [22, 11], [26, 12], [29, 11], [31, 16], [33, 17], [36, 13], [40, 14], [43, 13], [45, 16], [47, 17], [50, 11], [54, 12], [57, 11], [59, 16], [61, 17], [64, 13], [68, 14], [71, 13], [173, 10], [178, 9], [183, 8]],
    lines: { 0x95F5: ['boss', 'ルヴェン：（通信）なんだ、あのでかいヴァンツァーは！？', 14], 0x9663: ['fell', 'パイロット：（通信）この基地が……たった2人のパイロットのために……', 6] } };
  const wagon = (s, x, o) => thing(s, 'ghwagon', x, TUNNEL.train[1], { tone: '4f', ally: 1, thru: 1, hb: [], ...o });
  const laidStep = (w, s, e) => { const [n, lit] = TUNNEL.blink; e.fr = e.t % n < lit ? 1 : 0; e.x += (s.vRail || 0) * PX; };
  // ルヴェン：行く先 e.goal で止まり、爆弾を仕掛ける所なら仕掛ける。荷台の手前からは、荷台へ跳び乗る
  function sapStep(w, s, e) { const Q = TUNNEL, m = e.w && e.w.m; if (!m) return; const go = s.X(e.goal) - A.haltX(m) > 0, low = !A.inAir(m), up = e.goal > Q.meet && low && s.my(A.footAt(m)) > Q.bed[2] + 8;
    if (e.work) { const f = e.work++, q = Q.work.find(([n]) => f <= n); e.act = q ? q[1] : null; if (f === Q.lay) { s.laid++; A.seOut(w.m, '3c'); w.enemies.unshift(thing(s, 'ghcharge', s.mx(e.x), Q.y, { ally: 1, thru: 1, hb: [], step: laidStep })); } if (!q) { e.work = 0; e.goal = Q.charges[s.laid] ?? e.goal; } e.pad = stand; return; }
    if (!go && low && Math.abs(m.vx) < 0.05 * VPF && e.goal === Q.charges[s.laid]) e.work = 1; e.pad = go || !low ? { mx: go ? 1 : 0, jump: up || !low && m.vy > 0, rise: Q.leap * PX, ax: e.x + VW * PX, ay: e.y } : { ...stand, ax: e.x + VW * PX, ay: e.y }; }
  const onBed = (w, s) => { const [l, r, y] = TUNNEL.bed, x = s.mx(w.m.x); return !A.inAir(w.m) && x > l && x < r && s.my(A.footAt(w.m)) < y + 8; };
  const SUBWAY = { ph: 'in', van: null, lines: TUNNEL.lines, step: TUNNEL.step,
    first(w, s) { const Q = TUNNEL; sight(s, [Q.left, Q.plan]); s.laid = 0; s.phase = 0; s.ruv = unit(s, 'ruv', Q.mate[0], { face: 1, pilot: mindPilot, step: sapStep, goal: Q.mate[1], after: { quiet: 1, go: () => { say(s, 'fail', 'アルベルト：ルヴェンがいなくては、この作戦は無理だ', 5); s.lost = 'ルヴェンの機体を失った'; } } }); w.enemies.push(s.ruv); say(s, 'start', 'アルベルト：この出口は大きすぎる。壊すには、強力な爆弾が必要だ', 6); },
    tick(w, s) { const Q = TUNNEL; if (!s.go) return; const [wait, acc, top] = Q.go, f = s.f - s.go - wait; if (f < 0) return; s.vRail = Math.min(top, acc * f); s.road = (s.road || 0) + s.vRail; s.roll = -s.road; if (f >= Q.leave) crumble(w, s, Q.band); s.farAt = [[0, 1 / 2, -s.road / 2, 0, 0, 256]]; },
    goal: { in: ['東へ進む', TUNNEL.plan + VW / 2], plan: 'ルヴェンと話す', mine: [(w, s) => `ルヴェンが爆弾を仕掛ける間、彼を守る（残り${TUNNEL.charges.length - s.laid}／${TUNNEL.charges.length}個）`, (w, s) => s.ruv], last: 'ルヴェンと話す', find: ['ルヴェンについて行く', (w, s) => s.ruv], board: ['列車の荷台に乗る', TUNNEL.train[0]], go: '列車が動くのを待つ', race: 'トンネルから脱出する', foe: ['ブロンテスを倒す', (w, s) => s.bro], fell: '爆発に備える', end: 'トンネルから脱出する' },
    steps: {
      in(w, s) { if (!pan(s, TUNNEL.plan)) return; say(s, 'plan', 'アルベルト：このトンネルを完全に破壊できるように、爆弾をしかけてくれ。援護はおれがする', 12); s.ph = 'plan'; },
      plan(w, s) { if (!quiet(s)) return; s.ruv.goal = TUNNEL.charges[0]; s.ph = 'mine'; },
      mine(w, s) { const Q = TUNNEL, x = s.mx(s.ruv.x), [n, from, v] = Q.pass; sight(s, [Math.max(Q.plan, x - Q.lead[0]), Math.max(Q.plan, x - Q.lead[1])]);
        if (!s.train && s.laid >= n) { s.train = wagon(s, from, { step: (w2, s2, e) => { e.x -= v * PX; if (s2.mx(e.x) < s2.camL - VW) e.hp = 0; } }); tremble(w); w.enemies.unshift(s.train); }
        if (s.train && s.train.hp <= 0 && !s.parked) { tremble(w, 0); say(s, 'alarm', '兵士：（通信）トンネル内に敵侵入のもよう！　防衛体制をしけ！', 9); s.parked = wagon(s, Q.train[0]); w.enemies.unshift(s.parked); }
        if (s.parked) waves(w, s); if (s.laid < Q.charges.length || s.ruv.work) return; say(s, 'last', 'ルヴェン：（通信）これで最後だ', 6); s.ruv.goal = Q.meet; s.ph = 'last'; },
      last(w, s) { waves(w, s); sight(s, [s.lim[0], TUNNEL.hold]); if (!quiet(s) || s.mx(s.ruv.x) < TUNNEL.meet - 8) return; say(s, 'find', 'ルヴェン：（通信）いいものがあるぞ！　この列車をうばって逃げるってのはどうだ？', 10); s.ph = 'find'; },
      find(w, s) { waves(w, s); if (!quiet(s)) return; const Q = TUNNEL, [l, r, y, h] = Q.bed; board(s, s.parked, [s.X(l), s.X(r), s.Y(y), s.Y(y + h)], 0); s.ruv.goal = Q.seat; s.ph = 'board'; },
      board(w, s) { waves(w, s); if (!onBed(w, s) || !onBed({ m: s.ruv.w.m }, s)) return; const Q = TUNNEL; if (!pan(s, Q.hold, 1e9)) return; s.ruv.hard = 1; s.song = { no: '0B' }; say(s, 'go', 'アルベルト：列車のコントロールはまかせたぞ', 9); s.ph = 'go'; },
      go(w, s) { if (!quiet(s)) return; s.go = s.f; s.ph = 'race'; },
      race(w, s) { const Q = TUNNEL, f = s.f - s.go - Q.go[0]; if (f < Q.leave) return; for (const e of s.band || []) { e.fled = 1; e.hp = 0; } s.band = []; if (f < Q.leave + Q.foe[0]) return; s.bro = foil(w, s, 'bro', floored(s, [s.camL + Q.foe[1], Q.bed[2]]), 'DE4E', Q.hp, 'fell', 'DE78'); s.ph = 'foe'; },
      foe() {},
      fell(w, s) { if (s.said !== 0x9663 || !quiet(s)) return; const Q = TUNNEL, x = s.mx(s.bro.x), y = s.my(s.bro.y) - 45; A.blastAdd(w, 'ghend', s.X(x), s.Y(y)); flash(s, { dome: [x, y, ...Q.dome] }, 0); s.wait = Q.dome[0] + Q.rest; s.ph = 'end'; },
      end(w, s) { if (--s.wait === TUNNEL.rest) s.bro.hp = 0; if (s.wait < 0) s.clear = true; } } };
  // 面 7-9（“赤ザメ”の要塞）：雪原を抜けて要塞へ入り、迷路の奥の通路でミドガルズオルムに会う。1 度目は光の帯を防げずに退き、2 度目はサカタの盾の後ろについて倒す。段取りは $C4:6605〜・行動の脚本 9C62・9D22（読・測。romtools/scratch/verify/ghmid.py）
  const SNOWS = toDoor({ view: [515, 1021], door: [1128, 232], to: '7-9b', goal: '雪原を東へ抜け、要塞へ入る', start: 'アルベルト：敵要塞に突入する！', posts: [], waves: 1 });
  const REDFORT = toDoor({ view: [515, 3325], door: [3560, 696], to: '7-9c', goal: '要塞の奥へ続く通路を探す', waves: 1,
    posts: [...((BR.posts || {})['7-9b'] || []).map(([x, y, def]) => [KIND[def], x, y]), ...[[1048, 312], [920, 952], [1064, 952], [3320, 1032], [3384, 1032], [1016, 312]].map(p => ['mine', ...p]), ...[[1400, 424], [1496, 424], [2632, 1032], [2808, 1032], [3400, 184], [2760, 248]].map(p => ['pop', ...p]),
      ...[[1496, 1048], [1576, 696], [2104, 616], [1544, 696], [2888, 1176]].map(p => ['sprout', ...p]), ...[[712, 600], [840, 872], [984, 872], [2712, 968], [1032, 1080], [2984, 376], [2888, 1112], [2712, 616], [2808, 616]].map(p => ['hang', ...p]),
      ...[[632, 648], [1288, 1160], [1128, 344], [1976, 264], [2376, 520], [2648, 1128]].map(p => ['wall', ...p, 1]), ...[[2152, 264], [1064, 504], [2536, 520]].map(p => ['wall', ...p, -1])] });
  //  view：止まった画面の左端、wait：ボスが来るまでの f、out：この横より左で退いたと見る、call［ブレンダが呼ぶ間 f, 回数］、men：ボスの光の帯に巻きこまれる、敵の 2 機（脚本 9C48：寄ってきて 1 回撃つ）、demo：始めの細い光の半径、lead：サカタが自機の前に立つ間 px、gap：ボスとの間 px、bars：盾の［前の端, 高さ］
  //  chief：フェルダーが上の足場に [出る, 止まる] 横（画面の左端から）と、足場を見下ろす縦、merc：ジェノスの同じ、dome 光の球［広がる f, 戻る速さ］
  const LAIR79 = { view: 515, wait: 78, out: 590, call: [420, 3], men: [[744, 72], [712, 168]], demo: 20, lead: 30, gap: 76, bars: [18, 57], sak: 600, chief: [VW + 24, 150, 80], merc: [VW + 24, 200], dome: [106, 3], fall: [100, 90], step: { hit: 2, shown: 3, flee: 15, fight: 3, fell: 11 } };
  const midgard = (s, mind, o) => cue(s, tank(s, MIDG, 'ghmid', 'BCFE', mind, s.camL + VW + 60, 176, { drive: tankStep, keep: 1, ...o }), mind);
  const enterMidg = (w, s, mind, o) => { if (++s.wave < LAIR79.wait) return false; s.phase = 1; s.song = { no: '4A' }; s.boss = midgard(s, mind, o); w.enemies.push(s.boss, ...(s.hatches = hatches(s, s.boss))); s.ph = 'meet'; return true; };
  const TRAPPED = { ph: 'in', van: null, lines: { 0x9737: ['meet', 'アルベルト：こ、このヴァンツァーは！！', 4], 0x9755: ['ray', 'シヴァルツ：（通信）見たか、わが軍の技術力を！　この“ミドガルズオルム”が完成した以上は、きさまらの進撃もここまでだ！', 16] },
    first(w, s) { const Q = LAIR79; sight(s, [Q.view, Q.view]); s.wave = s.phase = 0; for (const at of Q.men) foe('jun')(w, s, ...at); s.men = w.enemies.slice(-Q.men.length); },
    goal: { in: '通路を調べる', meet: ['大型の機体から離れる', (w, s) => s.boss], flee: ['左の出口から退く', 568], away: '左の出口から退く' },
    steps: {
      in(w, s) { enterMidg(w, s, '9C62', { glow: LAIR79.demo }); },
      meet(w, s) { const Q = LAIR79; if (s.boss.lit) for (const e of s.men) if (e.hp > 0) { e.hp = 0; A.felled(w, e); } if (s.said !== 0x9755 || !quiet(s)) return; s.phase = Q.step.flee; s.boss.glow = 0; s.song = { no: '26' }; s.wave = 0; s.ph = 'flee'; },
      flee(w, s) { const Q = LAIR79, [gap, n] = Q.call; if (s.mx(w.m.x) < Q.out) { Object.assign(s.boss, { shut: 0, beam: null }); say(s, 'away', 'アルベルト：こいつに勝つすべは、あるのか……？', 5); s.ph = 'away'; return; } if (s.wave < gap * n && s.wave++ % gap === 0) say(s, 'run', 'ブレンダ：（通信）はやく！　はやく逃げて！！', 4); },
      away(w, s) { if (quiet(s)) s.next = '7-9d'; } } };
  // サカタ：盾を前へ出したまま、自機の lead px 前に立つ。ボスには近づきすぎない
  const shieldPilot = (w, e) => { const s = w.st, Q = LAIR79, b = s.boss, to = Math.min(w.m.x + Q.lead * PX, b && b.hp > 0 ? b.x - Q.gap * PX : Infinity), d = (to - A.haltX(e.w.m)) / PX; return eastward(Math.abs(d) < 4 ? 0 : A.clamp(d / 12, -1, 1)); };
  const AEGIS = { ph: 'in', map: '7-9c', van: null, lines: { 0x9A2D: ['team', 'シヴァルツ：（通信）われわれはソサエティの兵器開発チームだ！　このテロリストさわぎは、新兵器の実験のために仕組まれたものなのだ！', 20], 0x98BC: ['plan', 'サカタ：（通信）マイクロウェーブビームのようだな。あれなら、こいつの装甲で 95% 効果を消せるわい！', 14], 0x9C37: ['fell', 'アルベルト：ソサエティとはなんだ？　正体を明かせ！', 8] },
    first(w, s) { const Q = LAIR79; sight(s, [Q.view, Q.view]); s.wave = 0; s.sak = unit(s, 'sak', Q.sak, { pilot: shieldPilot, y: ground(s, Q.sak, 176), face: 1, bars: Q.bars }); w.enemies.push(s.sak); },
    goal: { in: 'サカタの盾の後ろにつく', meet: ['サカタの盾の後ろで、光の帯をしのぐ', (w, s) => s.sak], fight: ['砲を撃つ間だけ開く、頭と胴の窓を撃つ', (w, s) => s.hatches.find(q => !q.broke)], fell: 'シヴァルツと話す', burn: '爆発から離れる', chief: 'フェルダーと話す', merc: 'ジェノスと話す', talk: 'ジェノスと話す', left: 'ジェノスと話す', back: '要塞から引き揚げる' },
    steps: {
      in(w, s) { enterMidg(w, s, '9D22'); },
      meet(w, s) { const Q = LAIR79, e = s.boss; if (s.phase < Q.step.fight) return; Object.assign(e, { after: { quiet: 1, go: () => { e.spent = 1; e.br.duck = 0; s.phase = Q.step.fell; s.ph = 'fell'; } } }); s.ph = 'fight'; },
      fight() {},
      fell(w, s) { const Q = LAIR79, e = s.boss; if (s.said !== 0x9C37 || !quiet(s)) return; burn(s, e, Q.fall, () => { flash(s, { dome: [s.mx(e.x), s.my(e.y), ...Q.dome] }, 0); s.song = { no: '0A' }; s.wave = Q.dome[0] + 60; s.ph = 'chief'; }).go(w); },
      burn() {},
      chief(w, s) { const Q = LAIR79, [x, to, y] = Q.chief; if (--s.wave > 0) return; if (!s.chief) { s.chief = stroll(s, 'ghfel', s.camL + x, s.my(ground(s, s.camL + to, y)) - MAN.h, { pace: 2, face: -1, to: s.camL + to }); w.enemies.push(s.chief); } if (!arrived(s, s.chief)) return; say(s, 'felder', 'フェルダー：シヴァルツめ、よけいな事をしゃべりおって！', 8); T.act(s, { look: s.chief }); s.ph = 'merc'; },
      merc(w, s) { const Q = LAIR79; if (!quiet(s)) return; const x = s.camL + Q.merc[0]; s.gen = unit(s, 'gen', x, { pilot: (w2, e) => e.pad || stand, y: ground(s, x, 176), face: -1, pad: { mx: -1, jump: false } }); w.enemies.push(s.gen); s.ph = 'talk'; },
      talk(w, s) { const e = s.gen; if (s.mx(A.haltX(e.w.m)) > s.camL + LAIR79.merc[1]) return; e.pad = stand; say(s, 'genos', 'ジェノス：（通信）ロイス！　ソサエティから手をひけ！　これが最後だ！', 14); T.act(s, { look: e }); s.ph = 'left'; },
      left(w, s) { if (!quiet(s)) return; const e = s.chief; e.to = s.camL + LAIR79.chief[0]; if (e.hp > 0 && !arrived(s, e)) return; e.hp = 0; say(s, ['end', 'back'], 'ジェノス：（通信）やはり、ソサエティの内部に入りこむしか、手はないのか……', 10); T.act(s, { look: s.gen }); s.ph = 'back'; },
      back(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 7-12（空母を奪う）：雪の岸から海へ出て、浮かぶ空母の甲板で気を抜いている見張り 2 機を襲い、呼び戻された守備隊を退けて、艦を手に入れる。段取りは表 $C7:6BB9（読・測。romtools/scratch/verify/ghcarrier.py）
  //  view：画面の左端が行ける範囲、hull：艦の絵のまん中、deck：甲板の［左, 右, 縦］、posts：見張りの横、near：見張りの話が始まる・気づかれる時の、見張りの画面の横、rest：最後の敵を倒してからの f
  const CV712 = { view: [546, 4349], hull: [4224, 251], deck: [4032, 4416, 233], posts: [4224, 4263], near: [208, 160], rest: 120 };
  const CARRIER = { ph: 'go', van: null,
    floor(w, s) { const [l, r, y] = CV712.deck; w.enemies.push(s.hull = thing(s, 'ghcv', ...CV712.hull, { ...aloft, behind: 1 })); s.put([s.X(l), s.X(r), s.Y(y), s.Y(y + 8), 1]); },
    first(w, s) { const Q = CV712; sight(s, Q.view); w.enemies.push(...(s.men = Q.posts.map(x => unit(s, 'mar', x, { pad: eastward(0), step: null, hard: 1, face: 1, y: ground(s, x, Q.deck[2] - 20) })))); },
    goal: { go: ['東へ進み、空母に近づく', CV712.deck[0]], idle: ['甲板の見張りに近づく', (w, s) => s.men[0]], deck: ['甲板の見張りを倒す', (w, s) => s.men.find(e => e.hp > 0)], back: '呼び戻された守備隊を倒す', rest: '空母を手に入れる', end: 'ブレンダと話す' },
    steps: {
      go(w, s) { if (s.mx(s.men[0].x) - s.camL >= CV712.near[0]) return; say(s, 'idle', '兵士：おれたちは、いつまで待機していればいいんだ？', 10); s.ph = 'idle'; },
      idle(w, s) { if (s.mx(s.men[0].x) - s.camL >= CV712.near[1]) return; for (const e of s.men) rouse(s, e, 'EB74'); s.song = { no: '09' }; say(s, 'raid', '兵士：奇襲だっ！　ヴァンツァー隊、帰還せよ！', 12); s.ph = 'deck'; },
      deck(w, s) { if (s.men.every(e => e.hp <= 0)) s.ph = 'back'; },
      back(w, s) { if (raided(w, s)) { s.wait = CV712.rest; s.ph = 'rest'; } },
      rest(w, s) { if (--s.wait > 0 || !quiet(s)) return; s.song = { no: '22' }; say(s, 'end', 'ブレンダ：よし、いいわ！　この艦、私たちがもらってしまいましょう', 14); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 8-1（市長の館。最初の訪問）：館の広間で市長に迎えられた所へゲリラの機体が来る。市長と警護兵は奥へ逃げ、自機は外の庭へ戻って退ける。段取りは表 $C7:6DE0（読・測。romtools/scratch/verify/ghmanor.py）
  //  湧くのは画面の左端が 16〜1280 の間だけ（BR.wave の範囲）なので、奥で待っていても終わらない。view：画面の左端が行ける範囲、yard：敵の湧く範囲の右の端、hall：市長と話す時の画面の左端、by：警護兵が話しかける・市長が立ち止まる間合い、hose・men・gate：市長・奥の警護兵・入口の警護兵の立つ所、flee：逃げる先、rest：最後の敵を倒してからの f
  const MANOR = { view: [515, 1520], yard: 1280, hall: 1520, by: 64, hose: [1768, 872], men: [1704, 1720], gate: [1128, 840], flee: 1900, pace: 2, rest: 512 };
  const MANORS = { ph: 'gate', van: null,
    first(w, s) { const Q = MANOR, at = ([x, y]) => [x, s.my(ground(s, x, y)) - MAN.h]; sight(s, Q.view); s.hose = stroll(s, 'ghjose', ...at(Q.hose)); s.men = Q.men.map(x => stroll(s, 'ghsuit', ...at([x, Q.hose[1]]))); s.gate = stroll(s, 'ghsuit', ...at(Q.gate)); w.enemies.push(s.gate, ...s.men, s.hose); say(s, 'start', 'ブレンダ：ここがホセ邸ね', 8); },
    goal: { gate: ['市長の館へ入る', (w, s) => s.gate], in: ['館の奥で市長に会う', (w, s) => s.hose], meet: '市長と話す', mayor: '市長と話す', raid: ['外の庭へ戻り、襲ってきた機体を退ける', (w, s) => s.camL > MANOR.yard ? s.gate : s.band?.[0]], rest: '市長の無事を確かめる', end: '市長の無事を確かめる' },
    steps: {
      gate(w, s) { if (!quiet(s) || s.mx(w.m.x) < MANOR.gate[0] - MANOR.by) return; say(s, 'gate', '警護兵：アルベルトさんですね。ホセ市長がお待ちです', 5); s.ph = 'in'; },
      in(w, s) { if (pan(s, MANOR.hall) && quiet(s)) { s.song = { no: '18' }; s.ph = 'meet'; } },
      meet(w, s) { if (!upTo(w, s, s.hose, MANOR.by)) return; say(s, 'mayor', 'ホセ：いやあ、よく来てくださいました。私が、市長のホセ・アバブです', 16); T.act(s, { look: s.hose }); s.ph = 'mayor'; },
      mayor(w, s) { if (!quiet(s)) return; s.song = { no: '09' }; say(s, 'raid', '警護兵：ゲリラたちの襲撃だっ！！', 8); sight(s, MANOR.view); for (const e of [s.hose, ...s.men]) Object.assign(e, { to: MANOR.flee, pace: MANOR.pace }); s.ph = 'raid'; },
      raid(w, s) { for (const e of [s.hose, ...s.men]) if (arrived(s, e)) e.hp = 0; if (!raided(w, s)) return; s.wait = MANOR.rest; s.ph = 'rest'; },
      rest(w, s) { if (--s.wait > 0 || !quiet(s)) return; s.song = { no: '24' }; say(s, 'end', 'アニタ：ホセの手先め！！　みんな、撤退よ！', 20); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 8-1 の 2 回目の訪問：市長の館 → 地下の兵器工場（上）→ 監房 → 工場（下）。段取りは表 $C7:6DE0 から（読・測。romtools/scratch/verify/ghlair.py）
  // 館：市長が待っていて、ジェノスが緑の機体 2 つを連れて現れる。3 人は原作の脚本（BC44・BC0A）のまま、段 s.phase を合図に動く。市長とジェノスが去ると、地下への扉を探す
  //  hall：市長と話す時の画面の左端、hose：市長の立つ所、aides：緑の機体の横、gen：ジェノスの横、flee・pace：市長が逃げる先と速さ、door：地下への扉 [横, 縦]。段：[待つ, 前へ出る, ジェノスが話した, 戦う]
  const RETURN = { ...HIDE, hall: 1520, hose: [1720, 872], aides: [1784, 1816], gen: 1800, flee: 1900, pace: 2, step: { wait: 3, come: 4, told: 5, fight: 6 }, gates: { 0: [2584, 856] }, posts: ((BR.posts || {})['8-1b'] || []).filter(q => q[2] === 'C386').map(([x, y]) => ['gua', x, y]) };
  const RETURNS = { ph: 'call', map: '8-1', d: { start: [1472, 869] }, van: null, step: RETURN.step, gates: RETURN.gates, lines: { 0xB69F: ['genos', 'ジェノス：（通信）まかせておけ！　この程度のやつであれば、私の部下が相手をする', 40] },
    first(w, s) { const Q = RETURN; sight(s, [MANOR.view[0], Q.hall]); s.hose = stroll(s, 'ghjose', Q.hose[0], s.my(ground(s, ...Q.hose)) - MAN.h); w.enemies.push(s.hose); say(s, 'start', 'アルベルト：ホセ市長！　出てきてもらおう。きさまの陰謀は、すでにわかっているぞ', 16); },
    goal: { call: ['館の奥で市長を問いただす', (w, s) => s.hose], mayor: '市長と話す', genos: 'ジェノスと話す', hunt: ['市長を追い、館の奥を調べる', RETURN.gates[0][0]] },
    steps: {
      call(w, s) { if (!pan(s, RETURN.hall) || !quiet(s)) return; say(s, 'mayor', 'ホセ：私の正体に、気付いてしまったようですね', 16); T.act(s, { look: s.hose }); s.ph = 'mayor'; },
      mayor(w, s) {
        const Q = RETURN; if (!quiet(s)) return; s.phase = Q.step.come; tremble(w); s.song = { no: '19' };
        s.aides = Q.aides.map(x => unit(s, 'bru', x, { mind: 'BC44', y: ground(s, x, Q.hose[1]), face: -1 })); s.gen = unit(s, 'merc', Q.gen, { y: ground(s, Q.gen, Q.hose[1]), face: -1, ally: 1, thru: 1, pilot: mindPilot }); w.enemies.push(...s.aides, cue(s, s.gen, 'BC0A')); s.ph = 'genos';
      },
      genos(w, s) { const Q = RETURN; if (s.phase < Q.step.told) return; if (s.hose.to !== Q.flee) { Object.assign(s.hose, { to: Q.flee, pace: Q.pace }); s.song = { no: '06' }; } if (!arrived(s, s.hose)) return; s.hose.hp = 0; if (s.phase < Q.step.fight) return; tremble(w, 0); sight(s, [MANOR.view[0]]); s.ph = 'hunt'; },
      hunt(w, s) { posts(w, s, RETURN); waves(w, s); if (gateAt(w, s, RETURN) != null) through(w, s, '8-1c'); } } };
  // 工場（上）：左の扉の奥が監房
  //  しかけた物（BR.traps の [横, 縦, 定義, 付いた面, 値, 強さの段]）は、付いた面と値で種類が決まる：B85A 壁の砲台、BA7D 0 地雷・2 壁の機銃・4 床か天井の機銃・6 跳び出す地雷
  const trap = ([x, y, def, on, v]) => { const way = on === 5 ? 1 : -1; return def === 'B85A' ? ['sock', x, y, way] : v === 2 ? ['wall', x, y, way] : [v === 4 ? (on === 4 ? 'hang' : 'sprout') : v === 6 ? 'pop' : 'mine', x, y]; };
  const works = k => ((BR.posts || {})[k] || []).filter(q => KIND[q[2]]).map(([x, y, def]) => [KIND[def], x, y]).concat(((BR.traps || {})[k] || []).map(trap));
  const WORKS = { ...toDoor({ view: [0], door: [470, 840], to: '8-1d', goal: '地下の兵器工場を調べる', start: 'アルベルト：なんてことだ……。こんなに大規模な兵器工場が、地下にあるなんて！', open: 'アルベルト：アニタ？　そこにいるのか？', waves: 1, posts: works('8-1c') }), wear: { bru: 'bru2' } };
  // 監房：柱を壊して近づくと、アニタが礼を言って逃げる。anita：アニタの [横, 縦]、by：話しかける間 px、bars：柱 [横, 縦]、away・pace：アニタが走り去る先と速さ
  const PRISON = { view: 3, anita: [72, 136], by: 64, bars: [200, 104], away: 270, pace: 1.3 };
  const PRISONS = { ph: 'bars', van: null,
    first(w, s) { const Q = PRISON; sight(s, [Q.view, Q.view]); s.anita = stroll(s, 'ghanita', ...Q.anita, { face: 1 }); w.enemies.push(s.anita); wreck(w, s, 'bars', ...Q.bars); s.bars = w.enemies.at(-1); say(s, 'thanks', 'アニタ：ホセの軍が、私たちを襲ったんです', 14); w.m.facing = w.m.lf = -1; },
    goal: { bars: ['監房の柱を撃って壊す', (w, s) => s.bars], meet: ['アニタに近づく', (w, s) => s.anita], go: 'アニタと話す', run: 'アニタを逃がす', out: ['右の出口から工場へ戻る', CELL.out] },
    steps: {
      bars(w, s) { if (s.bars.hp <= 0) s.ph = 'meet'; },
      meet(w, s) { if (!quiet(s) || Math.abs(w.m.x - s.anita.x) > PRISON.by * PX) return; say(s, 'go', 'アルベルト：君は早くガーディアンにもどって、部隊のたてなおしに取りかかった方がいい', 14); T.act(s, { look: s.anita }); s.ph = 'go'; },
      go(w, s) { if (!quiet(s)) return; Object.assign(s.anita, { to: PRISON.away, pace: PRISON.pace }); s.ph = 'run'; },
      run(w, s) { if (!arrived(s, s.anita)) return; s.anita.hp = 0; s.ph = 'out'; },
      out(w, s) { if (s.mx(w.m.x) > CELL.out) s.next = '8-1e'; } } };
  // ビショップの新型：噴いて浮く大きな機体。脚本は BD1E → BD54（ルークが退くと BDAE）。背の砲は自機を追って回り、真上から真下までの 9 つの角へ撃つ。副武器は、前の砲口を開いている間だけ出す、自機へまっすぐ飛ぶ白い玉（どれも測）
  //  pin：姿ごとの、背の砲のまん中で、付け根でもある所（物の位置から前と上へ px）、jaw：前の砲口が 1 段（5 段）開く f、v：弾の速さ［主, 副］、gap：撃つ間［主, 副］f、sway：姿の替わる順と、1 枚の f、sink：耐久が尽きて床へ降りる速さ px/f、wide：爆発の広がり
  const BSN = { hp: 3000, pin: [[-32, 41], [-33, 40], [-33, 39], [-31, 42], [-31, 43]], jaw: 4, v: [3.25, 3.75], gap: [19, 58], sway: [2, 1, 0, 4, 3, 4, 0, 1], beat: 24, sink: 0.5, wide: [70, 90] };
  function bsnFire(w, e, k) { const V = BSN.v; if (!k) return fire(w, e); const q = w.m, d = Math.hypot(q.x - e.x, q.y - e.y) || 1; foeOut(w, e.x, e.y, V[1] * (q.x - e.x) / d, V[1] * (q.y - e.y) / d, harm('mid', 3), { ...BURST, by: e, art: 'ghslug', lit: 'ghmuz', se: '38', kg: 2 }); }
  // どちらの箱も弾を止める板（読 C1:77F4）。前の口が開ききった間だけ、口の箱（1 つ目）に傷が通る
  const BSNBOX = { shut: A.pxBoxes(BR.foes.BD73.box, PX), open: A.pxBoxes(BR.foes.BD73.box.map((q, i) => i ? q : q.slice(0, 4)), PX) };
  function bsnStep(w, s, e) {
    const Q = BSN, b = e.br, p = think(w, s, e); b.go = b.still ? 0 : 1; e.face = b.turn || Math.sign(mark(w, e).x - e.x) || e.face; glide(s, e, b.still ? stand : p);
    if (e.spent) b.level = Math.min(b.level + Q.sink, s.my(A.groundAt(e.x, e.y)) - s.camT - e.car.h); soar(s, e, b); const n = Q.sway[Math.floor(e.t / Q.beat) % Q.sway.length]; e.jaw = A.clamp((e.jaw || 0) + (b.auto[1] ? 1 : -1), 0, Q.jaw * 5 - 1); e.fr = n + 5 * Math.floor(e.jaw / Q.jaw); e.hb = e.jaw < Q.jaw * 5 - 1 ? BSNBOX.shut : BSNBOX.open; e.gun = { ...e.gun, base: Q.pin[n] }; gunner(w, e, 'ghbsg', Q.pin[n]);
  }
  // 工場（下）：奥の部屋でルークとビショップと戦い、市長に追いつく。ジェノスが傷ついたルークを撃ち、市長と輸送機で去る。残されたルークを拾うと終わる
  //  room：戦う部屋の画面の左端・天井の縦・ここより下なら部屋、luke・bis：2 人が出る所（横は画面の左端から。ルークは床の縦、ビショップは天井から。原作のルークは画面の左の外の低いすき間から出るが、こちらの体はそこに入らないので、降りてくる前から左の端に立つ【案】）、hp：ルークの耐久
  //  dock：輸送機の台のまん中と、昇る速さ px/f・昇る高さ。last：追いつく所の画面の左端・ここより下、hose・gen：市長とジェノスの所、limp：傷ついたルークが歩いて休む横と、休む f・火の間 f、fallen：倒れたルークの所、by：拾う間合い、out：市長が去る先
  const BELOW = { view: [0], room: [736, 2456, 2300], luke: [24, 2622], bis: [80, -32], hp: 900, dock: [1696, 2896, 1, 256], last: [1536, 2700], hose: [1703, 2967, 1765], gen: [1736, 2948], limp: [[1552, 1600, 1632, 1673], 40, 24], lame: 1490, fallen: [1673, 2968], by: 16, out: 1810, pace: 1.3,
    step: { luke: 12, order: 32, shot: 33 }, posts: works('8-1e'), near: 12, ahead: 242, tall: 200 };
  const limping = (w, e) => { const s = w.st, [L, rest, flame] = BELOW.limp; if (e.t % flame === 0) A.blastAdd(w, 'ghfire', e.x + (A.dice(w, 24) - 12) * PX, e.y + (A.dice(w, 30) - 6) * PX); if (e.leg >= L.length || e.wait-- > 0) return stand; if (s.mx(A.haltX(e.w.m)) < L[e.leg]) return { mx: 0.5, jump: false, ax: Infinity, ay: e.y }; e.leg++; e.wait = rest; return stand; };
  const dockStep = (w, s, e) => { const [, y, v, up] = BELOW.dock; if (!e.up) return; e.lift = Math.min(up, (e.lift || 0) + v); e.y = s.Y(y - e.lift); if (e.lift >= up) e.hp = 0; };
  const BELOWS = { ph: 'down', map: '8-1c', d: { start: [496, 843] }, van: null, step: BELOW.step,
    lines: { 0xB94E: ['duel', 'ルーク：お前とは、戦いたくなかった。しかし、ジェノス様の行く手をはばむとなれば、いたしかたない！', 24], 0xBABB: s => (s.bis.hp > 0 && !s.bis.spent ? ['relay', 'ルーク：（通信）くそ……ダメージが大きすぎる。ビショップ、すまん！　あとはたのむぞ！', 6] : ['luke', 'ルーク：（通信）くそ……ダメージが大きすぎる。しかし、ジェノス様をお守りしなくては！', 6]), 0xBAF7: ['bishop', 'ビショップ：（通信）こ、このオレサマが、こんなヤツに……バカなぁぁぁっ！', 6] },
    first(w, s) { const Q = BELOW; sight(s, Q.view); s.dock = thing(s, 'ghdock', Q.dock[0], Q.dock[1], { ...aloft, face: -1, step: dockStep }); w.enemies.push(s.dock); },
    goal: { down: ['工場の底へ下り、市長を追う', BELOW.room[0] + VW / 2], duel: ['ルークとビショップを退ける', (w, s) => (s.luke.hp > 0 && !s.luke.spent ? s.luke : s.bis)], chase: ['縦穴を下り、東へ市長を追う', BELOW.last[0]], cornered: '市長と話す', limp: 'ルークの話を聞く', order: 'ルークの話を聞く', shot: 'ジェノスを止める', lift: '昇っていく輸送機を見送る', pick: ['倒れたルークを助ける', (w, s) => s.fallen], end: '倒れたルークを助ける' },
    steps: {
      down(w, s) {
        const Q = BELOW, [l, top, deep] = Q.room; posts(w, s, Q); waves(w, s); if (s.camT < deep || !pan(s, l) || !quiet(s)) return; s.roof = s.lim[2]; s.lim[2] = top; s.phase = Q.step.luke; s.song = { no: '4A' };
        s.luke = unit(s, 'luke', s.camL + Q.luke[0], { face: 1, y: s.Y(Q.luke[1]), pilot: mindPilot, rank: 2 }); s.bis = { ...CHOPPER, type: 'ghbsn', pic: 'ghbsn', def: 'BD73', keep: 1, rank: 2, mind: 'BD1E', car: A.VCAR.ghbsn, kin: { gap: BSN.gap }, gun: { base: BSN.pin[0], v: BSN.v[0] }, shoot: bsnFire, drive: bsnStep, x: s.X(s.camL + Q.bis[0]), y: s.Y(top + Q.bis[1]), ...boxed('BD73') };
        w.enemies.push(bout(cue(s, s.luke, 'BCE6'), Q.hp, outlive), bout(cue(s, s.bis, 'BD1E'), BSN.hp, outlive)); s.bis.passed = () => { if (s.bis.spent) burn(s, s.bis, BSN.wide, () => {}, null).go(w); }; s.ph = 'duel';
      },
      duel(w, s) { if (s.luke.hp > 0 || s.bis.hp > 0) return; s.song = { no: '1F' }; s.lim[2] = s.roof; sight(s, [BELOW.view[0], BELOW.last[0]]); s.ph = 'chase'; },
      chase(w, s) {
        const Q = BELOW; if (s.camT < Q.last[1] || !pan(s, Q.last[0])) return; s.song = { no: '19' }; s.hose = stroll(s, 'ghjose', Q.hose[0], Q.hose[1], { pace: Q.pace }); s.gen = unit(s, 'merc', Q.gen[0], { face: -1, ally: 1, thru: 1, y: ground(s, ...Q.gen), pilot: mindPilot, pad: stand, step: null });
        w.enemies.push(s.gen, s.hose); say(s, 'cornered', 'アルベルト：ホセ、もう逃げられないぞ！', 8); T.act(s, { look: s.hose }); s.ph = 'cornered';
      },
      cornered(w, s) { const Q = BELOW; if (!quiet(s)) return; s.hose.to = Q.hose[2]; s.hurt = unit(s, 'luke', Q.lame, { face: 1, ally: 1, thru: 1, hard: 1, y: ground(s, Q.lame, Q.gen[1]), pilot: limping, step: null, leg: 0, wait: 0 }); w.enemies.push(s.hurt); s.ph = 'limp'; },
      limp(w, s) { if (s.hurt.leg < 2) return; if (!s.told) { s.told = 1; say(s, 'limp', 'ルーク：（通信）ジェノス様……ビショップがやられました。私も、もう動けない……', 6); return; } if (!quiet(s) || s.hurt.leg < BELOW.limp[0].length) return; say(s, 'order', 'ホセ：ジェノス君！　足手まといの部下を爆発させなさい', 24); T.act(s, { look: s.hurt }); s.ph = 'order'; },
      order(w, s) { if (!quiet(s)) return; s.marks['1CE8'] = s.hurt; s.phase = BELOW.step.order; cue(s, s.gen, 'BEE4'); s.ph = 'shot'; },
      shot(w, s) { const Q = BELOW, e = s.hurt; if (s.phase < Q.step.shot) return; A.blastAdd(w, 'ghend', e.x, e.y); e.hp = 0; s.fallen = thing(s, 'ghlukd', Q.fallen[0], Q.fallen[1], { ...aloft }); w.enemies.push(s.fallen); Object.assign(s.hose, { to: Q.out }); s.ph = 'lift'; },
      lift(w, s) { if (s.hose.hp > 0 && !arrived(s, s.hose)) return; s.hose.hp = 0; if (s.gen.hp > 0) return; s.dock.up = 1; if (s.dock.hp > 0) return; s.ph = 'pick'; },
      pick(w, s) { if (Math.abs(w.m.x - s.fallen.x) > BELOW.by * PX) return; s.fallen.hp = 0; say(s, 'end', 'アルベルト：しまった、逃げられた！　……ジェノスの部下を救助した。すぐに回収してくれ', 40); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 地図の [a, b] を、あと n 回くり返して並べる（面の表 segs）
  const laps = ([a, b], n, W) => [[0, b, 0], ...Array.from({ length: n }, (_, i) => [a, b, b + i * (b - a)]), [b, W, b + n * (b - a)]];
  // 面 10-3（センチネルの機内）：縦穴を落ちて左へ進み、近衛隊と戦いながら前の艦橋へ登る。段取りは表 $C7:739B（読・測。romtools/scratch/verify/ghbridge.py）
  //  view：画面の左端の、始まりと止まる所 [呼びかけ, 倉庫 2, 倉庫 1]。guards・bal・spd：相手の現れる [横, 縦]、hall2・hall1：戦いの間に画面の左端が動ける範囲。hp：耐久（近衛兵・腕の飛ぶ機体・4 本足・近衛隊長。原作の 1/4 ほど【案】）
  //  quake：揺れる横、jar：[揺れる f, 通信までの f]（読）、fire：乗員の声が届く [画面の左端, 上端]、deck：艦橋で画面が止まる [左端, 上端]
  //  crew：乗員の [横, 縦]、flee：逃げて消える横。chief：フェルダーの [横, 縦, 逃げる先]、gen：ジェノスの [出る横, 縦, 止まる横]、five：近衛隊長の [横, 縦, 去る横]、talk：ジェノスと話す間合い px
  const COCKPIT = { view: [2896, 2398, 1944], guards: [[2860, 860], [2930, 860]], bal: [2430, 860], hall2: [2336, 2464], spd: [2000, 860], hall1: [1920, 1968], hp: { roy: 900, bal: 1500, spd: 1500, five: 2000 }, quake: 1520, jar: [62, 92], fire: [496, 288], deck: [353, 4],
    crew: [[424, 264], [424, 344], [456, 344], [472, 152], [440, 152]], flee: 700, chief: [537, 110, 626], gen: [330, 100, 464], five: [570, 70, 660], talk: 72, gates: { 0: [1168, 80, '10-3b'] }, near: HIDE.near };
  const slain = (w, e) => { e.after = null; e.hp = 0; A.blastAdd(w, 'ghend', e.x, e.y); A.felled(w, e); };   // 一騎打ちの相手が壊れる
  const enter = (w, s, k, [x, y], o) => { const e = unit(s, k, x, { face: -1, y: ground(s, x, y), pilot: mindPilot, step: null, hard: 1, pad: stand, ...o }); w.enemies.push(e); return e; };   // 相手が、床の上に立って待つ
  const foes = (w, s, k, at, id, hp) => { s.foes = at.map(p => Object.assign(rouse(s, enter(w, s, k, p), id), A.hpOf('g', hp))); };   // 脚本 id で動く相手の組
  const beaten = s => s.foes.every(e => !(e.hp > 0));
  const COCKPITS = { ph: 'down', van: null, gates: COCKPIT.gates,
    first(w, s) { sight(s, [COCKPIT.view[0]]); say(s, 'start', 'アルベルト：こちらアルベルト。内部への侵入に成功', 2); s.crew = COCKPIT.crew.map(([x, y]) => stroll(s, 'ghcrew', x, y, { step: onFoot, rest: null, pace: 1.3 })); w.enemies.push(...s.crew); },
    tick(w, s) { overSea(s, -1); },
    goal: { down: '縦穴を降り、左へ進む', call: 'フェルダーの呼びかけを聞く', guards: '近衛兵を倒す', hall2: '左の倉庫へ進む', bal: '腕の飛ぶ機体を倒す', hall1: '左の倉庫へ進む', spd: '4 本足の機体を倒す', road: '左へ進み、前の艦橋へ登る', climb: '左の上の艦橋へ登る', deck: 'フェルダーに会う', chief: 'フェルダーと話す', come: 'ジェノスと話す', genos: 'ジェノスと話す', shot: 'ジェノスと話す', who: '現れた機体と話す', five: ['近衛隊長を倒す', (w, s) => s.five], leave: 'ジェノスの所へ行く', fallen: ['ジェノスのそばへ行く', (w, s) => s.gen], hurt: 'ジェノスと話す', out: ['右の扉から、奥へ進む', COCKPIT.gates[0][0]] },
    steps: {
      down(w, s) { waves(w, s); if (!pan(s, COCKPIT.view[0]) || !quiet(s)) return; s.song = { no: '0A' }; say(s, 'felder', 'フェルダー：（通信）侵入者め！　ただちに武器をすてなさい！', 24); s.ph = 'call'; },
      call(w, s) { const Q = COCKPIT; if (!quiet(s)) return; foes(w, s, 'roy', Q.guards, 'F680', Q.hp.roy); s.ph = 'guards'; },
      guards(w, s) { if (!beaten(s)) return; sight(s, [COCKPIT.view[1], COCKPIT.view[0]]); s.ph = 'hall2'; },
      hall2(w, s) { const Q = COCKPIT; if (!pan(s, Q.view[1])) return; s.song = { no: '4A' }; foes(w, s, 'bal', [Q.bal], '94F2', Q.hp.bal); sight(s, Q.hall2); s.ph = 'bal'; },
      bal(w, s) { if (!beaten(s)) return; sight(s, [COCKPIT.view[2], COCKPIT.hall2[1]]); s.ph = 'hall1'; },
      hall1(w, s) { const Q = COCKPIT; if (!pan(s, Q.view[2])) return; foes(w, s, 'spd', [Q.spd], 'A1E4', Q.hp.spd); sight(s, Q.hall1); s.ph = 'spd'; },
      spd(w, s) { if (!beaten(s)) return; sight(s, [0, COCKPIT.hall1[1]]); s.song = { no: '39' }; s.ph = 'road'; },
      road(w, s) { waves(w, s); if (s.mx(w.m.x) > COCKPIT.quake || !quiet(s)) return; A.seOut(w.m, '2b'); say(s, 'quake', 'ブレンダ：（通信）所属不明の飛行物が、センチネルに突入するのが見えたわ', COCKPIT.jar[1]); tremble(w, COCKPIT.jar[0]); s.ph = 'climb'; },
      climb(w, s) { const [x, y] = COCKPIT.fire; waves(w, s); if (s.camL > x || s.camT > y || !quiet(s)) return; say(s, 'fire', '乗員：第７エンジンから出火！', 4); for (const e of s.crew.slice(0, 3)) e.to = COCKPIT.flee; s.ph = 'deck'; },
      deck(w, s) { const [x, y] = COCKPIT.deck, [cx, cy, to] = COCKPIT.chief; if (!s.haul && (Math.abs(s.camL - x) > 64 || s.camT > y + 32 || !quiet(s))) return; if (!haul(s, [x, y])) return; s.chief = stroll(s, 'ghfel', cx, cy, { step: onFoot, pace: PALACE.pace }); w.enemies.push(s.chief); s.song = { no: '1F' }; say(s, 'bridge', 'アルベルト：フェルダー司令、センチネルも、もう終わりだな', 20); T.act(s, { look: s.chief }); s.ph = 'chief'; },
      chief(w, s) { if (!quiet(s)) return; for (const e of s.crew) e.to = COCKPIT.flee; const [x, y] = COCKPIT.gen; s.gen = enter(w, s, 'gen', [x, y], { face: 1, pad: { mx: 0.6, jump: false } }); s.song = { no: '19' }; s.ph = 'come'; },
      come(w, s) { if (s.mx(A.haltX(s.gen.w.m)) < COCKPIT.gen[2]) return; s.gen.pad = stand; say(s, 'genos', 'ジェノス：（通信）お前を殺すしかない！', 24); T.act(s, { look: s.gen }); s.ph = 'genos'; },
      genos(w, s) { if (!quiet(s)) return; fire(w, s.gen); s.chief.to = COCKPIT.chief[2]; say(s, 'shot', 'フェルダー：さようなら……兄さん', 6); T.act(s, { look: s.chief }); s.ph = 'shot'; },
      shot(w, s) { const Q = COCKPIT; if (arrived(s, s.chief)) s.chief.hp = 0; if (!quiet(s) || s.chief.hp > 0) return; for (const e of s.crew) e.hp = 0; s.five = enter(w, s, 'edl', Q.five); A.blastAdd(w, 'ghburst', s.gen.x, s.gen.y); A.seOut(w.m, '67'); s.gen.act = GENOS.down; s.song = { no: '49' }; say(s, ['who', 'five'], '近衛隊長：（通信）近衛隊長の名にかけて、司令を殺させはしない！', 22); T.act(s, { look: s.five }); s.ph = 'who'; },
      who(w, s) { if (!quiet(s)) return; bout(rouse(s, s.five, 'D1BE'), COCKPIT.hp.five, (w2, e) => { say(s, 'leave', '近衛隊長：（通信）センチネルとともに死ぬがよいわっ！', 10); T.act(s, { look: e }); s.ph = 'leave'; }); s.ph = 'five'; },
      five() {},
      leave(w, s) { const e = s.five; if (!quiet(s)) return; frame(s, [0, s.W - VW], [0, s.d.H - VH]); e.pad = { mx: 1, jump: !!A.walled(e.w.m, 1) }; if (s.mx(e.x) < COCKPIT.five[2] && !off(s, e)) return; e.hp = 0; s.song = { no: '44' }; s.ph = 'fallen'; },
      fallen(w, s) { if (Math.abs(s.mx(w.m.x) - s.mx(s.gen.x)) > COCKPIT.talk) return; say(s, 'hurt', 'アルベルト：お前の妹は、おれが連れてもどる', 14); T.act(s, { look: s.gen }); s.ph = 'hurt'; },
      hurt(w, s) { if (quiet(s)) s.ph = 'out'; },
      out(w, s) { const Q = COCKPIT, n = gateAt(w, s, Q); if (n != null) pass(w, s, Q, n); } } };
  const GENOS = { down: 8 };   // ジェノスの機体の絵の、膝をつく姿
  const COCKPITB = { ...toDoor({ view: [512, 2816], posts: [], gates: { 1: [3056, 392, '10-3c'] }, waves: 1, goal: ['通路を右へ抜け、奥の扉を探す', 3056] }), tick(w, s) { overSea(s, -1); } };
  // 面 10-3 の奥（総統の部屋）：近衛隊長と 2 度続けて戦い、総統とフェルダーに会う。最後は機体を降りて、倒れたフェルダーのそばへ歩く
  //  view：画面の左端の [始まり, 戦う所, 総統の座]、arena：戦いの間に動ける範囲、five：近衛隊長の [横, 縦]、hp：1 度目・2 度目の耐久【案】。seat・face：総統の座と、映る顔の [横, 縦]、chief：フェルダーの [横, 縦, 倒れる横]、near：話しかける間合い px、still：総統が動かなくなってからの f、dome：倒れる時の光
  const THRONE = { view: [512, 800, 1280], arena: [672, 800], five: [1016, 120], hp: [2000, 2500], seat: [1408, 112], face: [1408, 64], chief: [1392, 150, 1444], near: 72, by: 16, still: 90, dome: [20, 4] };
  const THRONES = { ph: 'hall', van: null,
    first(w, s) { const Q = THRONE, still = { hb: [], ally: 1, thru: 1, behind: 0 }; sight(s, [Q.view[0], Q.view[1]]); s.lord = thing(s, 'ghlord', ...Q.face, still); s.five = enter(w, s, 'edl', Q.five); s.chief = stroll(s, 'ghfel', Q.chief[0], Q.chief[1], { step: onFoot }); w.enemies.push(thing(s, 'ghseat', ...Q.seat, still), s.lord, s.chief); },
    tick(w, s) { overSea(s, -1); },
    goal: { hall: ['奥へ進む', THRONE.five[0]], five: '近衛隊長と話す', duel: ['近衛隊長を倒す', (w, s) => s.five], rage: '近衛隊長と話す', duel2: ['近衛隊長を倒す', (w, s) => s.five], fell: '近衛隊長の最期を見届ける', road: ['総統の座へ進む', THRONE.seat[0]], lord: '総統と話す', near: ['フェルダーのそばへ行く', THRONE.chief[0]], talk: '総統と話す', still: '総統と話す', down: '機体を降りる', walk: ['フェルダーのそばへ歩く', THRONE.chief[2]], last: 'フェルダーと話す', end: '脱出する' },
    steps: {
      hall(w, s) { if (!pan(s, THRONE.view[1])) return; s.song = { no: '49' }; say(s, 'five', '近衛隊長：高貴なる騎士“エーデルリッター”の真の力を、とくと味わうがいい！', 24); T.act(s, { look: s.five }); s.ph = 'five'; },
      five(w, s) { if (!quiet(s)) return; sight(s, THRONE.arena); bout(rouse(s, s.five, 'D258'), THRONE.hp[0], (w2, e) => { say(s, 'rage', '近衛隊長：（通信）総統……私に、お力をっ！！', 6); T.act(s, { look: e }); s.ph = 'rage'; }); s.ph = 'duel'; },
      duel() {},
      rage(w, s) { if (!quiet(s)) return; bout(rouse(s, s.five, 'F7DE'), THRONE.hp[1], (w2, e) => { say(s, 'fell', '近衛隊長：（通信）総統の事を……頼みました……', 6); T.act(s, { look: e }); s.ph = 'fell'; }); s.ph = 'duel2'; },
      duel2() {},
      fell(w, s) { const Q = THRONE, e = s.five; if (!quiet(s)) return; flash(s, { dome: [s.mx(e.x), s.my(e.y), ...Q.dome] }, 0); slain(w, e); sight(s, [Q.view[0], Q.view[2]]); s.ph = 'road'; },
      road(w, s) { if (!pan(s, THRONE.view[2])) return; s.song = { no: '1A' }; say(s, 'lord', '総統：ごほっ、ロイスよ……何事が起こっているのだ？', 14); T.act(s, { look: s.chief }); s.ph = 'lord'; },
      lord(w, s) { if (quiet(s)) s.ph = 'near'; },
      near(w, s) { if (Math.abs(s.mx(w.m.x) - s.mx(s.chief.x)) > THRONE.near) return; say(s, 'near', '総統：戦いこそが、人類の本来の姿……', 40); T.act(s, { look: s.lord }); s.ph = 'talk'; },
      talk(w, s) { if (!quiet(s)) return; s.lord.hp = 0; s.chief.to = THRONE.chief[2]; s.wait = THRONE.still; s.ph = 'still'; },
      still(w, s) { if (s.wait-- > 0 || !arrived(s, s.chief)) return; if (!s.mute) { s.mute = 1; say(s, 'dead', 'フェルダー：総統……ううっ、なんてことなの！', 4); return; } if (quiet(s)) s.ph = 'down'; },
      down(w, s) { if (w.m.crew || (s.mech = RD.alight(w))) s.ph = 'walk'; },   // 立ち止まるのを待って降りる
      walk(w, s) { if (!w.m.crew || Math.abs(s.mx(w.m.x) - s.mx(s.chief.x)) > THRONE.by) return; say(s, 'last', 'フェルダー：このペンダントを、兄さんに渡してほしい……', 22); T.act(s, { look: s.chief }); s.ph = 'last'; },
      last(w, s) { if (!quiet(s)) return; say(s, 'end', 'アルベルト：こちらアルベルト！　センチネルから脱出する', 8); tremble(w); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 10-2（センチネルのエンジン）：巨大な爆撃機の甲板を行き来し、エンジンを壊す。段取りは表 $C7:6D40（読・測。romtools/scratch/verify/ghengine.py）
  //  TALK：[壊した数, 会話, 短い文]。open 基で機内への扉が開く。low：この高さ px まで落ちると失う。cloud：雲の送りの表（主記憶 $7E:539C〜。測）。始めの行から n 行目の雲は、a n ＋ b n² だけ上へ縮み、全体は 1 f に 1 px 上へ流れる
  const ENGINE = { ...HIDE, open: 20, all: 22, low: 980, cloud: { top: 24, a: 0.0967, b: 0.00133, n: 4 }, gates: { 0: [4016, 213] },
    talk: [[1, 'one', 'アルベルト：エンジンを１つ破壊したぞ'], [5, 'five', 'アルベルト：これで５つ目だな'], [11, 'more', 'ブレンダ：（通信）もう少しよ！'], [16, 'slow', 'ブレンダ：（通信）だいぶ速度が落ちてきたわ'], [20, 'open', 'ブレンダ：（通信）最上段の翼のつけ根に、カタパルトデッキがあるわ'], [22, 'last', 'ブレンダ：（通信）エンジンは、それで最後ね']],
    posts: [...[[1416, 280], [1608, 280], [3768, 232], [3496, 264], [1448, 536], [2376, 536], [4072, 536], [1896, 760], [2728, 760], [3240, 760]].map(p => ['rise', ...p]),
      ...[[2888, 248], [3048, 248], [3208, 248], [2088, 264], [2392, 264], [1832, 520], [2856, 520], [1976, 744], [2136, 744], [2296, 744], [2456, 744], [2616, 744]].map(p => ['podT', ...p]), ...[[872, 376], [1000, 376], [2024, 376], [2152, 376], [2392, 376], [4056, 424], [1768, 632], [1896, 632], [2792, 632], [2920, 632]].map(p => ['podB', ...p]),
      ['jetT', 936, 232], ['jetT2', 1064, 232], ['jetT2', 1928, 488], ['jetT2', 2168, 488], ['jetB', 1144, 376], ['jetB', 1224, 376], ['jetB2', 1304, 376], ['jetB2', 1464, 376], ['jetB2', 1544, 376],
      ...[[808, 408], [1704, 408], [1960, 408], [2328, 408], [3992, 456], [1704, 664], [2728, 664]].map(p => ['stayL', ...p]), ...[[1064, 408], [1832, 408], [2216, 408], [2456, 408], [4120, 456], [1960, 664], [2984, 664]].map(p => ['stayR', ...p])] };
  const broken = s => s.wrecks ? (s.wrecks.podT || 0) + (s.wrecks.podB || 0) : 0;
  // 雲の海の上の空（面 10-2・10-3）：下ほど詰まって見える雲が、上へ流れる
  function cloudy(s, t = s.f) { const { top, a, b, n } = ENGINE.cloud; s.haze = 'ghhaze'; s.farAt = [[0, 0, 0, 0, t, 256]]; for (let y = top; y < VH; y += n) { const k = y - top + n / 2; s.farAt.push([y, 0, 0, 0, t - Math.round(a * k + b * k * k), 256]); } }
  const ENGINES = { ph: 'cut', van: null, gates: ENGINE.gates,
    first(w, s) { s.heard = 0; say(s, 'start', 'ブレンダ：（通信）エンジンをねらってちょうだい', 2); },
    tick(w, s) { if (s.gale || quiet(s)) s.gale = (s.gale || 0) + 1; cloudy(s, s.gale || 0);   // 雲は、始めの会話が終わってから流れ始める（測）
      if (s.my(w.m.y) > ENGINE.low && w.m.hp > 0) { w.m.hp = 0; s.lost = 'センチネルから落ちた'; w.m.ev.push(['dead', w.m.x, w.m.y]); } },
    goal: { cut: (w, s) => { const n = broken(s), Q = ENGINE; return n < Q.open ? `センチネルのエンジンを壊す（あと ${Q.open - n} 基）` : '最上段の翼のつけ根の入り口から、中へ入る'; }, enter: '機内へ入る' },
    steps: {
      cut(w, s) { const Q = ENGINE, n = broken(s), q = Q.talk[s.heard]; posts(w, s, Q); waves(w, s); if (q && n >= q[0] && quiet(s)) { say(s, q[1], q[2], 2); s.heard++; } if (n < Q.open || gateAt(w, s, Q) == null) return; say(s, 'enter', 'アルベルト：よし、これから機内に突入する！', 2); s.ph = 'enter'; },
      enter(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 11-1（アトラスの外壁）：母艦の屋根に乗り、外壁に沿って昇る。砲台 3 門に止められ、壊すと左へよけてまた昇り、最後は母艦ごと横穴へ突っこむ。段取りは表の番号 122（読・測。romtools/scratch/verify/ghatlas.py）
  //  母艦の位置は、原作の画面の左上 [X, Y] で数える（母艦は画面に固定されている）。hull：そこから絵のまん中、deck：屋根の左右の端・縦・厚み。leg：区間ごとの、行き先・最高の速さ px/f・加速 px/f²
  //  acc：原作はすぐ最高の速さになるが、人の立つ屋根なので 0.4 G まで【案】。dive は、横穴の床をこすって止まるまでが 0.8 G【案】（原作は 4.5 px/f で着いて、すぐ止まる）
  //  sky：高さ Y ごとの、手前に重なる層（雨 → 雲 → 太陽。実）。crash：横穴に入ってからの爆発の［間 f, 左右, 上下］
  const ASCENT = { from: [614, 4288], hull: [78, 258], deck: [-150, 200, 162, 40], end: 1021, ahead: 220, tall: 200,
    leg: { rise: { to: [762, 624], v: 1, acc: 0.008 }, aside: { to: [515, 624], v: 1, acc: 0.008 }, climb: { to: [515, 160], v: 1, acc: 0.008 }, dive: { to: [1071, 160], v: 4.5, acc: 0.015 } },
    posts: [[952, 3976], [952, 3560], [952, 3480], [984, 3144], [968, 2696], [968, 2632], [984, 2216], [1016, 1608], [968, 1272], [968, 1064]].map(p => ['prong', ...p]), guns: [[808, 664], [888, 680], [952, 680]], talons: [760, 904, 1048, 1192], hang: 284,
    sky: [[2560, { pic: 'ghrain', step: [66, -4] }], [500, { pic: 'ghcloud', step: [-10, 2] }], [435, null], [-1, sunAt(0)]], crash: [8, 200, 96], mouth: 750 };
  function carrStep(w, s, e) { const { hull, deck: [l, r, y, h] } = e.form; e.x = s.X(e.at[0] + hull[0]); e.y = s.Y(e.at[1] + hull[1]); board(s, e, [s.X(e.at[0] + l), s.X(e.at[0] + r), s.Y(e.at[1] + y), s.Y(e.at[1] + y + h)], e.go[0] * VPF, -e.go[1] * VPF); }
  const carrier = (w, s, pic, form, at) => { const e = s.carr = thing(s, pic, 0, 0, { ...aloft, form, at: [...at], go: [0, 0], step: carrStep }); w.enemies.push(e); carrStep(w, s, e); };   // form：絵のまん中 hull と屋根 deck
  // 母艦（や昇降機 e）を、区間 leg の行き先へ進める。着く所で速さが 0 になるように、手前から減速する。着いたら真
  function ferry(s, { to, v, acc }, e = s.carr) { to.forEach((q, i) => { const d = q - e.at[i], n = Math.abs(d), p = Math.min(v, Math.abs(e.go[i]) + acc, Math.max(acc, Math.sqrt(2 * acc * n))); e.go[i] = n <= p ? 0 : Math.sign(d) * p; e.at[i] = n <= p ? q : e.at[i] + e.go[i]; }); return e.at.every((q, i) => q === to[i]); }
  const ATLAS = { ph: 'talk', van: null,
    floor(w, s) { const Q = ASCENT; carrier(w, s, 'ghcarr', Q, Q.from); w.enemies.push(...Q.talons.map(x => thing(s, 'ghtalon', x, Q.hang, aloft))); },   // 自機は、この動く床の上から始める
    first(w, s) { w.m.facing = w.m.lf = 1; say(s, 'start', 'ブレンダ：（通信）壁面にそって、侵入できる場所をさがしてみましょう', 4); },
    tick(w, s) { const Q = ASCENT, [X, Y] = s.carr.at, x = Math.min(X, Q.end), [, sky] = Q.sky.find(q => Y > q[0]); frame(s, [x, x], [Y, Y]); if (s.rain !== sky) s.rain = sky;
      if (s.my(w.m.y) > Y + VH + 24 && w.m.hp > 0) { w.m.hp = 0; s.lost = '母艦から落ちた'; w.m.ev.push(['dead', w.m.x, w.m.y]); } },
    goal: { talk: 'ブレンダと話す', rise: '母艦の屋根で、昇る間の敵を退ける', guns: (w, s) => `母艦の行く手をふさぐ砲台を壊す（あと ${s.guns.filter(e => e.hp > 0).length} 門）`, aside: '母艦が砲台の跡をよけて昇るのを待つ', climb: '母艦の屋根で、昇り切るのを待つ', plan: 'ブレンダと話す', dive: '機体を屋根に固定し、突入に備える', end: 'ブレンダと話す' },
    steps: {
      talk(w, s) { if (quiet(s)) s.ph = 'rise'; },
      rise(w, s) { const Q = ASCENT, there = ferry(s, Q.leg.rise); posts(w, s, Q); waves(w, s); if (!s.guns && s.carr.at[1] < Q.guns[0][1] + 40) { const n = w.enemies.length; for (const [x, y] of Q.guns) turret(w, s, x, y, -Math.PI / 2, PRONG); s.guns = w.enemies.slice(n); } if (!there) return; say(s, 'guns', 'ブレンダ：（通信）敵の砲台にはばまれて、上昇できないわ', 5); s.ph = 'guns'; },
      guns(w, s) { if (s.guns.every(e => !(e.hp > 0)) && quiet(s)) s.ph = 'aside'; },
      aside(w, s) { if (ferry(s, ASCENT.leg.aside)) s.ph = 'climb'; },
      climb(w, s) { if (!ferry(s, ASCENT.leg.climb)) return; say(s, 'plan', 'ブレンダ：（通信）キャリアーごと、エレベーター内部に突入するのよ！', 10); s.ph = 'plan'; },
      plan(w, s) { if (!quiet(s)) return; s.song = { no: '' }; s.ph = 'dive'; },
      dive(w, s) { const Q = ASCENT, [gap, wide, high] = Q.crash, there = ferry(s, Q.leg.dive), nose = s.carr.at[0] + Q.deck[1]; if (nose > Q.mouth && s.f % gap === 0) A.blastAdd(w, s.f % (3 * gap) ? 'ghburst' : 'ghend', s.X(nose - A.dice(w, wide)), s.Y(s.carr.at[1] + Q.deck[2] + 32 - high + A.dice(w, high) * 1.5)); if (!there) return; say(s, 'end', 'ブレンダ：（通信）さあ、早く中へ！', 5); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 目の回る黒い球：浮いて漂い、壁に当たると行き先を替え、自機をねらって光弾を撃つ。r：壁に当たる半径 px、look：目の 1 周の、コマごとの f（測）
  //  ORB：小型機（定義 BFD0。面 11-3 から）。置き場から 240 px 離れると壊れる（脚本 F460）。耐久は原作（768）の 1/4【案】。BULB：小型機を放つ大きい球（定義 BF5E。面 11-4）。耐久は原作（12288）の 1/16【案】
  const ORB = { pic: 'ghorb', def: 'BFD0', r: 10, hp: 192, look: [...Array(13).fill(2), 32] }, BULB = { pic: 'ghbulb', def: 'BF5E', r: 16, hp: 768, look: [20, 4, 4, 6, 4, 4] };
  const orbFire = (w, e) => { const a = Math.atan2(mark(w, e).y - e.y, mark(w, e).x - e.x), v = QUICK[e.rank]; foeOut(w, e.x, e.y, v * Math.cos(a), v * Math.sin(a), harm('mid', e.rank), { by: e, art: 'ghlaz', lit: 'ghmuz' }); };
  function orbStep(w, s, e) { const { x, y } = e, { look } = e.orb, r = e.orb.r * PX; floatStep(w, s, e); e.stuck = !!e.vx && A.solidAt(e.x + Math.sign(e.vx) * r, y); if (e.stuck) { e.x = x; e.vx = 0; } if (e.vy && A.solidAt(e.x, e.y + Math.sign(e.vy) * r)) { e.y = y; e.vy = 0; } let n = e.t % look.reduce((a, b) => a + b); e.fr = look.findIndex(d => (n -= d) < 0); }
  const orb = (s, Q, x, y, o) => wakes(s, { type: Q.pic, pic: Q.pic, def: Q.def, orb: Q, shoot: orbFire, ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, free: 1, hover: 1, rank: s.tier, hb: A.pxBoxes(BR.foes[Q.def].box, PX), step: orbStep, x: s.X(x), y: s.Y(y), ...o, ...A.hpOf('g', Q.hp) }, x);
  POST.orb = (w, s, x, y) => w.enemies.push(orb(s, ORB, x, y, script(s, 'BFD0', x, y)));
  // 面 11-2（アトラスの中）：母艦を降り、廊下と縦穴の迷路を上へ登る。左上の廊下に着くと母艦が左から来て、屋根に乗ると終わる。段取りは表 $C7:6D6E（読・測。romtools/scratch/verify/ghspire.py）
  //  母艦の位置は、艦首の先の横と、屋根の縦で数える。low：始めの所、high：迎えに来る廊下での屋根の縦（面ごと）、top：迎えに来る時［画面の左端・上端がこれより小さくなったら］、left：迎えの間の画面の左の限り（母艦の絵の左の端）、ride：乗ってから終わるまで f
  const HULK = { hull: [-136, 120], deck: [-258, 0, 0, 40] };
  const SPIRE = { away: 380, top: [0x300, 0xC0], left: 570, in: 553, come: 824, slow: { v: 1, acc: 0.008 }, fast: { v: 2.25, acc: 0.03 }, ride: 118 };
  const spire = q => { const Q = { ...HIDE, ...SPIRE, ...q }; return { ph: 'talk', van: null,
    floor(w, s) { carrier(w, s, 'ghhulk', HULK, Q.low); },
    first(w, s) { w.m.facing = w.m.lf = 1; if (Q.start) say(s, 'start', Q.start, 10); },
    goal: { talk: 'ブレンダと話す', climb: '廊下と縦穴を登り、左上で待つ母艦を目指す', wait: ['左から来る母艦の屋根に乗る', (w, s) => s.carr], ride: '母艦が離れるのを待つ' },
    steps: {
      talk(w, s) { if (quiet(s)) s.ph = 'climb'; },
      climb(w, s) { ferry(s, { to: [Q.away, Q.low[1]], ...Q.slow }); posts(w, s, Q); waves(w, s); if (s.camL >= Q.top[0] || s.camT >= Q.top[1]) return; s.carr.at = [Q.in, Q.high]; s.carr.go = [0, 0]; sight(s, [Q.left]); s.ph = 'wait'; },
      wait(w, s) { ferry(s, { to: [Q.come, Q.high], ...Q.fast }); posts(w, s, Q); waves(w, s); const [x, y] = s.carr.at, m = w.m; if (A.inAir(m) || s.mx(m.x) > x || Math.abs(s.my(A.groundAt(m.x, m.y)) - y) > 4) return; s.left = Q.ride; s.ph = 'ride'; },
      ride(w, s) { ferry(s, { to: [Q.in, Q.high], ...Q.slow }); if (--s.left <= 0) s.clear = true; } } }; };
  const SPIRES = spire({ low: [721, 2896], high: 112, posts: works('11-2'), start: 'アルベルト：おれはこのまま、内部を破壊しながら上へ向かう' });
  // 面 11-3（アトラスの上の階）：同じ段取りの、別の迷路。回る小型機が加わる。原作では母艦の中で話す会話を、屋根の上で話す【案】
  const UPPERS = spire({ low: [718, 3184], high: 239, posts: works('11-3'), start: 'ブレンダ：心配したわ……。中の状況はどう？' });
  // 昇降機（枠 A0C5）：下から抜けられる台。上に乗ると to の縦まで昇る。一度動くと、降りても昇りきる。台の位置は、枠の横と、台の上の面の縦で数える
  //  guard：[球の数, 自機の足の縦, 横の範囲（無ければ縦穴の中）]。そこへ来ると、画面の上から大きい球が降りる。始めの組を倒すまで動かない。said：縦穴に入ると始まる会話。near：その高さと見る幅、hop：乗っていると見る、台からの高さ、over：球が出る、画面の上の端からの高さ
  const HOIST = { hull: [109, 20], deck: [-19, 237, 0, 40], v: 1, acc: 0.008, near: 100, hop: 120, over: 32, hum: 'ad' };   // hum：動いている間の音（$C1:4548）
  function hoistStep(w, s, e) {
    const Q = HOIST, { at, to, guard = [], said } = e.q, x = s.mx(w.m.x), y = s.my(A.footAt(w.m)), shaft = Q.deck.slice(0, 2).map(q => at[0] + q), within = ([l, r]) => x > l && x < r, inside = within(shaft), next = guard[e.n], home = e.at[1] === at[1];
    if (inside && said && !e.told && Math.abs(y - at[1]) < Q.near) { e.told = 1; say(s, ...said); }
    if (next && within(next[2] || shaft) && Math.abs(y - next[1]) < Q.near) { for (let i = 0; i < next[0]; i++) e.foes.push(cue(s, orb(s, BULB, s.camL + VW / 2, s.camT - Q.over, { drive: orbStep, keep: 1 }), 'F536')); w.enemies.push(...e.foes.slice(-next[0])); e.n++; }
    const on = inside && y < e.at[1] + 4 && y > e.at[1] - Q.hop, held = home && (guard.length && !e.n || e.foes.some(q => q.hp > 0) || !quiet(s));
    ferry(s, { to: [at[0], !home || on && !held ? to : at[1]], ...Q }, e); e.tone = e.go[1] && Q.hum; carrStep(w, s, e);
  }
  const hoists = (w, s, Q) => { s.hoists = Q.hoists.map(q => thing(s, 'ghhoist', 0, 0, { ...aloft, behind: 1, form: HOIST, at: [...q.at], go: [0, 0], q, n: 0, foes: [], step: hoistStep })); w.enemies.push(...s.hoists); s.hoists.forEach(e => carrStep(w, s, e)); };
  // 面 11-4（アトラスの最後の迷路）：母艦を帰し、昇降機 3 つを乗り継いで、中枢のある階へ昇る。段取りは表の番号 125（読・測。romtools/scratch/verify/ghspire.py）
  const SPINE = { ...HIDE, low: [721, 2896], posts: works('11-4'),
    hoists: [{ at: [1531, 2944], to: 1775, guard: [[1, 2944], [1, 2021]] }, { at: [517, 1936], to: 1023, guard: [[2, 2235, [558, 800]], [1, 1260], [1, 1121]] }, { at: [1019, 528], to: 63, said: ['lift', 'アルベルト：これが、最上階につながるエレベーターに違いない', 8] }] };
  const SPINES = { ph: 'talk', van: null,
    floor(w, s) { carrier(w, s, 'ghhulk', HULK, SPINE.low); hoists(w, s, SPINE); },
    first(w, s) { w.m.facing = w.m.lf = 1; say(s, 'start', 'ブレンダ：アルベルト！　アトラスの対空砲火が復活したわ！', 20); },
    goal: { talk: 'ブレンダと話す', climb: (w, s) => s.hoists.some(e => e.foes.some(q => q.hp > 0)) ? '上から降りてきた大きな球を壊す' : '昇降機を乗り継いで、最上階を目指す' },
    steps: {
      talk(w, s) { if (quiet(s)) s.ph = 'climb'; },
      climb(w, s) { ferry(s, { to: [SPIRE.away, SPINE.low[1]], ...SPIRE.slow }); posts(w, s, SPINE); waves(w, s); const e = s.hoists.at(-1); if (e.at[1] === e.q.to && s.my(A.footAt(w.m)) < e.q.to + HOIST.near) s.next = '11-4b'; } } };
  // 面 11-4 の中枢の階：昇降機の上でブレンダと別れ、廊下で待つジェノスと合流して、右のコアへ向かう。段取りは表の番号 126（読・測。romtools/scratch/verify/ghspire.py）
  //  gen：ジェノスの [横, 縦]、high：画面の上端がここまで昇ると現れる、near：会話の始まる間合い px、out：右の出口、step：段の番号
  const HUB = { hoists: [{ at: [768, 389], to: 239 }], gen: [1160, 116], high: 160, near: 72, out: 1740, step: { met: 3 },
    lines: { 0xF3AD: ['gen', 'ジェノス：（通信）遅かったな。中枢部コアはこっちだ', 12] } };
  const HUBS = { ph: 'rise', van: null, lines: HUB.lines, step: HUB.step,
    floor(w, s) { hoists(w, s, HUB); },
    first(w, s) { w.m.facing = w.m.lf = 1; say(s, 'start', 'アルベルト：ここからは、もう、もどらないつもりだ。安全な所へ退避していてくれ', 20); },
    goal: { rise: '昇降機で、中枢のある階へ昇る', meet: ['廊下で待つ機体に近づく', HUB.gen[0]], talk: 'ジェノスと話す', go: ['ジェノスを追って、東へ進む', HUB.out] },
    steps: {
      rise(w, s) { const Q = HUB; if (s.camT > Q.high) return; s.phase = 0; s.gen = cue(s, unit(s, 'merc', Q.gen[0], { face: -1, ally: 1, thru: 1, y: ground(s, ...Q.gen), pilot: mindPilot }), 'ECAE'); w.enemies.push(s.gen); s.ph = 'meet'; },
      meet(w, s) { const Q = HUB; if (s.mx(w.m.x) < Q.gen[0] - Q.near || A.inAir(w.m)) return; s.phase = Q.step.met; s.ph = 'talk'; },
      talk(w, s) { if (s.said && quiet(s)) s.ph = 'go'; },
      go(w, s) { const e = s.gen; if (e.hp > 0 && s.mx(e.x) > s.camL + VW + 24) leave(s, e, 0, true); if (s.mx(w.m.x) > HUB.out) s.next = '11-4c'; } } };
  // 面 11-4 のコアの部屋（地図は 11-4C）：ジェノスが殻を爆破し、中のコアを 4 段階で壊す。段取りは表の番号 127（読・測 $C1:93B5〜9605）
  //  コアは、耐久が 1/4 を切るたびに満タンへ戻って次の段階に移る：0 自機を追う雷の球 1 つ、1 速くて曲がりにくい雷の球を続けて、2 小型機を 3 機まで、3 炉から抜け出して自機へ突っこむ。hp：1 段階の耐久【案。原作は 24576】
  //  gap・lull：球を出す間と、段階の始めの待ち f。ball：[速さ px/f, 曲がりやすさ, 消えるまでの f]。brood：小型機の [同時の数, 出す間, 3 機そろった後の間]。dive：突っこむ時の最高の速さ [横, 縦] px/f、low：下がる限り、rest：上で待つ f、ease：残りの距離の何分の 1 ずつ進むか。vane：遮蔽板の [上, 下, 往復の間 f, 移る f]（どれも読・測。球の曲がり方だけ【案】）
  const HEART = { gen: [640, 340], stop: 881, stand: 1010, back: 953, arena: [880, 1040], exit: 560, step: { go: 12, set: 13 }, bomb: [1065, 275], fuse: 140, burst: 180, at: [1088, 224], dome: [1088, 224, 60, 4], hp: 1000, hb: [-26, 52, -30, 60], hit: [-22, 44, -26, 52],
    lull: 120, link: 13, zap: [-8, 16, -8, 16], bolt: { beat: 128, life: 600, v: 3, floor: 360, under: 4, out: 96 }, flail: { turn: 256, rest: 120, ease: 64, lag: 5, bow: 0.25, sway: 0.1 }, dart: { span: 31, beat: 8, v: 2, home: { wait: 0, bend: 64, turn: 0x200 * BRAD, lock: 2.5 } }, brood: [3, 128, 480], dive: [5, 4.125], low: 302, rest: 120, ease: 16, vane: [200, 236, 520, 100], n: 16, r: 64, tall: 32, posts: [['armTL', 920, 232], ['armTR', 1256, 232], ['armBL', 1000, 360], ['armBR', 1176, 360]] };
  const MIDGE = { pic: 'ghmidge', def: 'BF97', r: 10, hp: 384, look: [3, 3, 3, 3] };   // 黒い小型機。耐久は原作（1536）の 1/4【案】
  //  雷の粒。球の通った跡と、コアから球へつながる放電（bond。読 $C1:9789：13 px おきに、たわんで並ぶ）
  const mote = (s, x, y, fr = 3) => thing(s, 'ghmote', 0, 0, { ...aloft, x, y, fr, step(w, s2, e) { e.fr = fr - (e.t >> 2); if (e.fr < 0) e.hp = 0; } });
  function bond(w, s, a, b, bow) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), n = Math.floor(d / (HEART.link * PX)); for (let i = 1; i < n; i++) { const t = i / n, h = Math.sin(Math.PI * t) * bow; w.enemies.push(mote(s, a.x + dx * t - dy * h, a.y + dy * t + dx * h, 0)); } }
  const plasma = (s, e, o) => thing(s, 'ghplas', 0, 0, { ...aloft, x: e.x, y: e.y, ...o });
  const zapped = (w, e, pw) => touched(w, e, HEART.zap) && (A.hurt(w, harm(pw, 2)), true);
  //  落ちる雷（読 $C4:E67A〜）：真下へ落ち、床を自機の側へ走り、真下に来ると昇る。当たると残りの間からみついて、盾を使えなくする
  function boltStep(w, s, e) { const Q = HEART.bolt, m = w.m, v = Q.v * PX, dx = m.x - e.x; e.top = { pic: 'ghzap', fr: A.dice(w, 5) }; if (e.t > Q.life) { e.hp = 0; return; }
    if (e.on) { e.x = m.x; e.y = m.y; m.jam = 2 / FPS; return; }
    if (e.go) { e.x += e.go * v; if (Math.abs(dx) < Q.under * PX) { e.go = 0; e.up = 1; A.seOut(w.m, '4d'); } else if (Math.abs(s.mx(e.x) - s.camL - VW / 2) > VW / 2 + Q.out) e.hp = 0; } else { e.y += e.up ? v : -v; if (e.up && s.my(e.y) < s.camT) e.hp = 0; else if (!e.up && s.my(e.y) >= Q.floor) { e.y = s.Y(Q.floor); e.go = Math.sign(dx) || 1; } }
    if (e.t % 4 === 0) w.enemies.push(mote(s, e.x, e.y)); if (zapped(w, e, 'heavy')) { e.on = 1; A.seOut(w.m, '31'); } }
  //  コアにつながれた 2 つの球（読 $C1:98B6〜）：turn f ずつ交代で自機をねらう。速さは毎 f、残りの距離の ease 分の 1 を足して半分にする。当たると rest f の間コアへ戻る。from の球の的は、毎 f lag px までしか動かない
  function flailStep(w, s, e) { const Q = HEART.flail, h = s.heart, m = w.m; e.n++; if (h.k !== 1 && !e.end) e.end = e.rest = Q.rest;
    if (e.rest > 0) { e.rest--; e.to = { x: h.x, y: h.y }; if (e.end && !e.rest) { e.hp = 0; return; } } else if ((Math.floor(e.n / Q.turn) & 1) === e.odd) e.to = e.odd ? { x: e.to.x + A.clamp(m.x - e.to.x, -Q.lag * PX, Q.lag * PX), y: e.to.y + A.clamp(m.y - e.to.y, -Q.lag * PX, Q.lag * PX) } : { x: m.x, y: m.y };
    spring(e, e.to, Q.ease);
    e.top = { pic: 'ghzap', fr: A.dice(w, 5) }; if (e.n % 2) bond(w, s, h, e, Q.bow * Math.sin(e.n * Q.sway)); if (!e.rest && zapped(w, e, 'light')) e.rest = Q.rest; }
  //  撃たれると返す光の矢（読 $C4:4C06・$C4:E63E）：最後に撃たれてから span f の間、beat f おきに、でたらめな向きへ放つ。自機の方へ曲がり、向き終えると速くなってまっすぐ飛ぶ
  function riposte(w, e) { const Q = HEART.dart; if (e.hp < (e.was ?? e.hp)) e.dart = Q.span; e.was = e.hp; if (!e.dart || --e.dart % Q.beat) return; const a = A.dice(w, 256) * Math.PI / 128; foeOut(w, e.x, e.y, Q.v * Math.cos(a), Q.v * Math.sin(a), harm('light', 2), { bl: MANGUN.bl, art: 'ghdart', by: e, ...swerve(e, Q.home) }); }
  //  寄る：残りの距離の ease 分の 1 ずつ、最高の速さまで。着いたら真
  const nearing = (s, e, [x, y]) => { const Q = HEART, d = [x - s.mx(e.x), y - s.my(e.y)]; [e.x, e.y] = [e.x + A.clamp(d[0] / Q.ease, -Q.dive[0], Q.dive[0]) * PX, e.y - A.clamp(d[1] / Q.ease, -Q.dive[1], Q.dive[1]) * PX]; return Math.hypot(...d) < 4; };
  const ATTACK = [
    (w, s, e) => { riposte(w, e); if (e.wait-- > 0 || e.t % HEART.bolt.beat || (e.bolt && e.bolt.hp > 0)) return; w.enemies.push(e.bolt = plasma(s, e, { step: boltStep })); },
    (w, s, e) => { if (e.wait-- > 0 || e.flails) return; e.flails = 1; w.enemies.push(...[0, 1].map(odd => plasma(s, e, { odd, n: 0, rest: 0, to: { x: e.x, y: e.y }, step: flailStep }))); },
    (w, s, e) => { const [n, gap, rest] = HEART.brood; e.brood = (e.brood || []).filter(q => q.hp > 0); if (e.wait-- > 0) return; if (e.brood.length >= n) { e.wait = rest; return; } const q = orb(s, MIDGE, s.camL + 32 + A.dice(w, VW - 64), s.camT - 16, { mind: 'DF36', keep: 1 }); e.brood.push(q); w.enemies.push(q); e.wait = gap; },
    (w, s, e) => { const Q = HEART; if (e.wait-- > 0) return; e.goal = e.goal || [s.mx(w.m.x), s.my(w.m.y)]; if (e.t % 8 === 0) w.enemies.push(mote(s, e.x + (A.dice(w, 48) - 24) * PX, e.y + (A.dice(w, 48) - 24) * PX));
      if (!nearing(s, e, e.goal) && (e.up || s.my(e.y) < Q.low)) return; e.up = !e.up; e.goal = e.up ? [s.camL + A.dice(w, VW), s.camT + 32] : null; if (!e.up) e.wait = Q.rest; }];
  function heartStep(w, s, e) { const Q = HEART; e.fr = [0, 1, 0, 2][e.t >> 1 & 3]; if (e.k < 3 && e.hp <= Q.hp / 4) { e.k++; Object.assign(e, { wait: Q.lull }, A.hpOf('g', Q.hp)); A.blastAdd(w, 'ghburst', e.x, e.y); A.seOut(w.m, '6c'); } ATTACK[e.k](w, s, e);
    if (e.k === 3 && !(e.sore-- > 0) && touched(w, e, Q.hit)) { A.hurt(w, harm('burst', 2)); e.sore = FPS; } }
  //  回る遮蔽板：n 枚の輪の手前の半分が弾をさえぎる。1 f に 1 コマ、16 コマで 1 枚ぶん回る。3 段階までは上と下を行き来し、最後はコアに付いて動く
  const PANES = Array.from({ length: 16 }, (_, k) => Array.from({ length: 8 }, (_, i) => { const a = (i - 4 + (16 - k) / 16) * 2 * Math.PI / HEART.n, half = 7 * Math.cos(a); return [HEART.r * Math.sin(a) - half, 2 * half, -HEART.tall / 2, HEART.tall]; }).filter(q => q[1] > 2));
  function vaneStep(w, s, e) { const Q = HEART, h = s.heart, [top, low, every, move] = Q.vane, t = e.t % (2 * every), k = A.clamp((t % every) / move, 0, 1), p = t < every ? k : 1 - k; e.fr = e.t % 16; e.hb = PANES[e.fr].map(q => A.pxBoxes(q, PX)).flat(); if (h.k === 3) { e.x = h.x; e.y = h.y + 8 * PX; } else e.y = s.Y(low + (top - low) * p); }
  //  殻にしかけた爆弾：爆発するまで、その場で光る
  const stuck = (s, x, { y }) => thing(s, 'ghcharge', x, 0, { ...aloft, y, step(w, s2, e) { if (e.t === 1) A.seOut(w.m, '35'); e.fr = e.t >> 2 & 3; if (s.ph !== 'set') e.hp = 0; } });
  const HEARTS = { map: '11-4C', ph: 'hall', van: null,
    first(w, s) { const Q = HEART; sight(s, [512, Q.stop]); s.phase = 0; w.m.facing = w.m.lf = 1; s.gen = cue(s, unit(s, 'merc', Q.gen[0], { face: 1, ally: 1, thru: 1, y: ground(s, ...Q.gen), pilot: mindPilot }), 'DDDC'); w.enemies.push(s.gen); },
    goal: { hall: ['ジェノスと一緒に、コアの部屋へ進む', HEART.at[0]], talk: 'ジェノスと話す', set: 'ジェノスが爆弾をしかけるのを待つ', run: '殻から離れる', fight: [(w, s) => `コアを壊す（あと ${4 - s.heart.k} 段階）${s.heart.k < 3 ? '　回る板のすき間をねらう' : '　突っこんでくるコアをかわす'}`, (w, s) => s.heart], burn: 'コアが崩れる', dead: 'コアを壊した', back: ['爆発する部屋を出て、左の通路をもどる', HEART.exit] },
    tick(w, s) { posts(w, s, { ...HIDE, posts: HEART.posts }); },
    steps: {
      hall(w, s) { const Q = HEART; if (!pan(s, Q.stop)) return; say(s, 'core', 'ジェノス：（通信）私が外壁を破壊する。そのスキに、やつをたたくのだ', 20); T.act(s, { to: s.X(Q.stand), look: { x: s.X(Q.at[0]), y: s.Y(Q.at[1]) } }); s.ph = 'talk'; },
      talk(w, s) { if (!quiet(s)) return; s.phase = HEART.step.go; s.wait = HEART.fuse; s.ph = 'set'; },
      set(w, s) { const Q = HEART; if (s.phase < Q.step.set || s.wait-- > 0) return; A.blastAdd(w, 'ghend', s.X(Q.bomb[0]), s.Y(Q.bomb[1])); A.seOut(w.m, '6c'); say(s, 'run', 'ジェノス：（通信）まずい！　逃げろっ！', HEART.burst); tremble(w, HEART.burst); T.act(s, { to: s.X(Q.back), look: { x: s.X(Q.at[0]), y: s.Y(Q.at[1]) } }); s.ph = 'run'; },
      run(w, s) { const Q = HEART; if (!quiet(s)) { if (s.f % 12 === 0) A.blastAdd(w, 'ghfire', s.X(Q.at[0] + A.dice(w, 160) - 80), s.Y(Q.at[1] + A.dice(w, 160) - 80)); return; }
        flash(s, Q, 0); s.gen.hp = 0; s.heart = thing(s, 'ghheart', ...Q.at, { shine: 1, k: 0, wait: Q.lull, hb: A.pxBoxes(Q.hb, PX), step: heartStep, ...A.hpOf('g', Q.hp) }); s.heart.after = burn(s, s.heart, [70, 70], () => { s.vane.hp = 0; s.song = { no: '3C' }; say(s, 'dead', 'アルベルト：コアを破壊した！！　これでアトラスは無力だ', 6); s.ph = 'dead'; });
        s.vane = thing(s, 'ghvane', Q.at[0], Q.vane[1], { step: vaneStep, ...A.hpOf('g', 1e6) }); w.enemies.push(thing(s, 'ghreactor', ...Q.at, aloft), s.heart, s.vane); sight(s, Q.arena); s.ph = 'fight'; },
      fight() {},
      burn() {},
      dead(w, s) { if (!quiet(s)) return; for (const e of w.enemies) if (e.orb || e.ball) e.hp = 0; aflame(s); tremble(w); sight(s, [512, HEART.arena[1]]); s.ph = 'back'; },
      back(w, s) { if (s.mx(w.m.x) < HEART.exit) s.next = '11-4d'; } } };
  // 面 11-4 の脱出：中枢の階を左へもどる。ジェノスが先に立ち、左の端の脱出ポッドの部屋へ向かう。段取りは表の番号 126 の 2 度目（読・測）
  const ESCAPE = { gen: [1560, 116], near: 100, out: 60, step: { met: 2 }, lines: { 0xF5F8: ['hurry', 'ジェノス：（通信）このまま進め。この先に脱出ポッドがあるはずだ', 10] } };
  const ESCAPES = { map: '11-4b', d: { start: [1730, 108] }, ph: 'meet', van: null, lines: ESCAPE.lines, step: ESCAPE.step,
    first(w, s) { const Q = ESCAPE; sight(s, [0]); s.phase = 0; w.m.facing = w.m.lf = -1; aflame(s); s.gen = cue(s, unit(s, 'merc', Q.gen[0], { face: 1, ally: 1, thru: 1, y: ground(s, ...Q.gen), pilot: mindPilot }), 'ECE0'); w.enemies.push(s.gen); },
    tick: (w, s) => crumble(w, s),
    goal: { meet: ['左へもどる', ESCAPE.gen[0]], go: ['左の端の、脱出ポッドの部屋へ急ぐ', ESCAPE.out] },
    steps: {
      meet(w, s) { const Q = ESCAPE; if (s.mx(w.m.x) - Q.gen[0] > Q.near) return; s.phase = Q.step.met; s.ph = 'go'; },
      go(w, s) { const e = s.gen; if (e.hp > 0 && s.said && quiet(s) && s.mx(e.x) < s.camL - 24) leave(s, e, 0, true); if (s.mx(w.m.x) < ESCAPE.out) s.next = '11-4e'; } } };
  // 面 11-4 の最後（脱出ポッドの部屋）：ジェノスとの決闘。ジェノスは倒せない。自機が左の床 zone に立つと、突進してきて自機をポッドへ押しこむ。段取りは表の番号 128（読・測）
  //  view：画面の左端の [決闘, ポッド]、pod・cowl：ポッドの体と上の部分の置き場、shut：かぶさる所の縦、fall：かぶさる速さ px/f、rush：ぶつかったと見る突進の速さ px/f、lull：ぶつかった時に世界をゆっくりにする [速さの倍率, 世界の f]（読 $C4:7C6D）、push：押される速さ、seat：自機が収まる横、floor：ポッドの床、gone：ここまで落ちたら終わり。ポッドは 1 G で落ちる【案】（原作は約 4 倍の速さで落ちる）
  const DUEL = { view: [110, 16], gen: [152, 180], zone: [174, 206], near: 30, rush: 1, lull: [1 / 4, 19], push: 3.5, seat: 84, pod: [74, 205], cowl: [86, 82], shut: 170, fall: 4, gone: 470, form: { hull: [0, 0], deck: [-26, 64, 25, 8] }, step: { met: 5, duel: 6, zone: 10, shove: 12 },
    lines: { 0xF641: ['duel', 'ジェノス：（通信）ここで、きさまとの決着をつけさせてもらうぞ、アルベルト！', 40] } };
  const DUELS = { ph: 'in', van: null, lines: DUEL.lines, step: DUEL.step,
    tick: (w, s) => crumble(w, s),
    floor(w, s) { const Q = DUEL; s.cowl = thing(s, 'ghcowl', ...Q.cowl, { ...aloft, fore: 1 }); w.enemies.push(s.cowl); carrier(w, s, 'ghcradle', Q.form, Q.pod); s.carr.fore = 1; },
    first(w, s) { const Q = DUEL; sight(s, [Q.view[0]]); s.phase = 0; w.m.facing = w.m.lf = -1; say(s, 'start', 'アルベルト：よし、これで助かりそうだ', 4); s.gen = cue(s, unit(s, 'merc', Q.gen[0], { face: 1, ally: 1, thru: 1, y: ground(s, ...Q.gen), pilot: (w2, e) => (s.hit ? stand : mindPilot(w2, e)), ...A.hpOf('g', 1e6) }), 'ED18'); w.enemies.push(s.gen); },
    goal: { in: ['左の脱出ポッドへ進む', DUEL.gen[0]], talk: 'ジェノスと話す', duel: ['ジェノスの攻撃をかわし、左の脱出ポッドへ急ぐ', DUEL.zone[0]], pod: '脱出ポッドの前で止まる', shove: 'ジェノスの突進', seat: 'ジェノスと話す', drop: 'アトラスを離れる' },
    steps: {
      in(w, s) { if (s.camL > DUEL.view[0] || !quiet(s)) return; s.phase = DUEL.step.met; s.ph = 'talk'; },
      talk(w, s) { if (!s.said || !quiet(s)) return; Object.assign(s.gen, { ally: 0, thru: 0 }); s.song = { no: '19' }; s.ph = 'duel'; },
      duel(w, s) { const Q = DUEL, x = s.mx(w.m.x); if (s.phase < Q.step.duel || x > Q.zone[1] || A.inAir(w.m)) return; s.phase = Q.step.zone; s.numb = 1; s.ph = 'pod'; },
      pod(w, s) { const Q = DUEL; if (!pan(s, Q.view[1])) return; s.phase = Q.step.shove; s.ph = 'shove'; },
      shove(w, s) { const Q = DUEL, m = w.m, e = s.gen, b = e.w.m, d = s.mx(b.x) - s.mx(m.x);   // ぶつかると、突進の勢いが自機へ移り、ジェノスはその場に止まる
        if (!s.hit) { if (d < 0 || d > Q.near || b.vx > -Q.rush * VPF) return; s.hit = 1; b.vx = 0; A.seOut(m, '67'); A.lull(w, ...Q.lull); }
        if (s.mx(m.x) > Q.seat) { m.vx = Math.min(m.vx, -Q.push * VPF); return; } m.vx = 0; say(s, 'last', 'ジェノス：（通信）きさまは、私のようにはなるなよ……さらばだ、アルベルト！', 24); s.ph = 'seat'; },
      seat(w, s) { const Q = DUEL, c = s.cowl; w.m.vx = 0; c.y = Math.max(s.Y(Q.shut), c.y - Q.fall * PX); if (quiet(s) && c.y === s.Y(Q.shut)) s.ph = 'drop'; },
      drop(w, s) { const e = s.carr, d = A.getG() / FPS / VPF; w.m.vx = 0; e.go[1] += d; e.at[1] += e.go[1]; s.cowl.y -= e.go[1] * PX; if (e.at[1] > DUEL.gone) s.clear = true; } } };
  // 面 10-1（センチネルの護衛艦隊）：噴射器を背負い、すれ違う艦隊の間を右へ飛び続ける。段取りは表 $C7:6D3A、敵の時刻表は $C7:4C6D（読・測。romtools/scratch/verify/ghstage.py）
  //  way：画面の左端の [始め, 終わり]、pace：画面の速さ px/f、live：同時に居る数（これより多くなる行は飛ばす。実）、from：出る横（画面の左端から）、foes：[画面の左端, 種類, 脚本, 出る縦]
  const ESCORT = { way: [605, 4224], top: 3, pace: 1, live: 2, from: VW + 32, sweep: 'a5', foes: [[671, 'jav', '9FBE', 128], [851, 'sch', '9F4A', 192], [1031, 'jav', '9F94', 128], [1091, 'spot', '9FBE', 48], [1271, 'sch', '9F0C', 32], [1451, 'spot', '9FCC', 48], [1631, 'jav', '9FBE', 64], [1811, 'sch', '9F0C', 32], [1991, 'spot', '9FCC', 48], [2111, 'sch', '9F4A', 192], [2291, 'jav', '9F94', 128],
    [2351, 'spot', '9FBE', 48], [2531, 'jav', '9FBE', 64], [2651, 'sch', '9F0C', 32], [2831, 'jav', '9F94', 128], [3011, 'spot', '9FBE', 48], [3131, 'sch', '9F4A', 192], [3311, 'spot', '9FCC', 48], [3491, 'jav', '9FBE', 64], [3611, 'jav', '9F94', 128], [3791, 'sch', '9F0C', 32]] };
  //  攻撃機（B796）：ミサイルを落とす。ミサイルは重さで落ち、自機の高さまで来ると火が点いて前へまっすぐ飛ぶ（測）。at：放す所 [前, 下]、v：火の点いた後の速さ px/f
  const JAV = { at: [0, 15], v: 3, kg: 60, wide: [40, 16], se: '3a' };
  const release = (w, e) => { A.seOut(w.m, JAV.se); w.enemies.push(thing(w.st, 'ghmis', 0, 0, { x: e.x - JAV.at[0] * PX, y: e.y - JAV.at[1] * PX, hb: [], ally: 1, thru: 1, th: Math.PI, step: falls })); };
  function falls(w, s, e) { e.vy -= A.getG() / FPS; e.x += (s.scroll || 0) / FPS; e.y += e.vy / FPS; const low = e.y <= w.m.y; if (!low && s.my(e.y) < s.camT + VH) return; e.hp = 0; e.fled = 1; if (low) foeOut(w, e.x, e.y, -JAV.v, 0, harm('burst', 3), { ...BURST, art: 'ghmis', by: null, lit: 'ghmuz', se: '2a', kg: JAV.kg }); }
  //  照準機（B3D6）：真下へ光を出す。光が自機に当たると、wait f 後と、当たり続ける間は gap f おきに、画面の外の艦砲の弾が右上 45° から自機へ飛んで来る（測）。lamp：光の出る所（下へ px）、thick：太さ、blink：色の替わる間 f、v：弾の速さ（読）
  const SPOT = { lamp: 17, thick: 2, blink: 16, glow: [{ col: '#ffb09a', rim: '#ff5a3a', edge: 1 }, { col: '#b0ffd0', rim: '#28c070', edge: 1 }], wait: 48, gap: 58, v: 28 / 4, wide: [12, 24] };
  function spotStep(w, s, e) { const Q = SPOT; floatStep(w, s, e); const H = s.camT + VH - s.my(e.y) - Q.lamp, q = w.m; e.beam = { at: [-Q.thick / 2, Q.lamp], size: [Q.thick, H], ...Q.glow[Math.floor(s.f / Q.blink) % 2] };
    const on = touched(w, e, [-Q.thick / 2, Q.thick, Q.lamp, H]); if (on && e.due == null) e.due = Q.wait; if (e.due == null || e.due-- > 0) return; e.due = on ? Q.gap : null;
    rocket(w, s, q.x, q.y, Q.v, 0); }
  const FLYERS = { jav: ['ghjav', 'B796', JAV, { shoot: release }], spot: ['ghspot', 'B3D6', SPOT, { drive: spotStep, shoot() {} }] };
  function flyer(w, s, k, mind, y) { const Q = ESCORT; let e; if (k === 'sch') { e = unit(s, 'schv', s.camL + Q.from, { mind, pilot: mindPilot, y: s.Y(s.camT + y), face: -1 }); A.seOut(w.m, Q.sweep); }
    else { const [pic, def, V, o] = FLYERS[k]; e = floater(s, pic, def, Q.from, y, { ally: 0, thru: 0, rank: 3, face: -1, hb: A.pxBoxes(BR.foes[def].box, PX), ...o }); Object.assign(e, A.hpOf('g', tough(e)), { after: burn(s, e, V.wide, () => {}, null) }); }
    w.enemies.push(rouse(s, e, mind)); return e; }
  const ESCORTS = { ph: 'talk', van: null, aloft: 1,
    first(w, s) { const Q = ESCORT; airborne(w, 1); frame(s, [Q.way[0], Q.way[0]], [Q.top, Q.top]); s.rain = { pic: 'ghcloud', step: CHASER.cloud, pace: [0, 1] }; s.band = []; s.sent = 0; w.m.facing = w.m.lf = 1; say(s, ['aboard', 'start'], 'ブレンダ：はげしい攻撃よ', 30); },
    tick(w, s) { overSea(s, 1); },
    goal: { talk: 'ブレンダと話す', run: (w, s) => `敵の艦隊の間を抜け、センチネルに近づく（あと ${Math.ceil((ESCORT.way[1] - s.camL) / ESCORT.pace / FPS)} 秒）`, end: 'ブレンダの話を聞く' },
    steps: {
      talk(w, s) { if (!quiet(s)) return; const Q = ESCORT; sight(s, [0]); s.cruise = { v: Q.pace, from: s.camL, to: s.W - VW }; s.scroll = Q.pace * VPF; s.ph = 'run'; },
      run(w, s) { const Q = ESCORT, q = Q.foes[s.sent]; s.band = s.band.filter(e => e.hp > 0); if (q && s.camL >= q[0]) { s.sent++; if (s.band.length < Q.live) s.band.push(flyer(w, s, ...q.slice(1))); } if (s.camL < Q.way[1]) return; say(s, 'end', 'ブレンダ：（通信）大変！　センチネルがスピードを上げたわ', 2); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 9-6（バイアブランカ基地）：味方の攻撃で崩れ始めた基地へ入り、扉 33 → 中の通路 → 扉 34 → 管理室。ジェノスを退けてデータを抜き、崩れる同じ道を門まで戻る。段取りは表 $C7:70DB の続き（読・測。romtools/scratch/verify/ghstage.py・ghbahia.py）
  const lots = (k, L) => L.map(p => [k, ...p]);
  const BAHIA = { gates: { 33: [2360, 880, '9-6b'] }, posts: works('9-6').concat(lots('gdn', [[1288, 136], [1976, 312], [1448, 728]])) };
  const BAHIAS = toDoor({ view: [515], ...BAHIA, goal: '崖の下の扉から、基地へ入る', start: 'アルベルト：いかん、もうガーディアンの攻撃がはじまっている！', waves: 1 });
  //  通路：locks は隔壁。戻る時も、閉じて道をふさぐ（実）
  const PASSAGE = { door: [2632, 160], room: [552, 1152], locks: [['lock1', 1064, 440], ['lock2', 1544, 792], ['lock3', 2248, 168], ['lid1', 840, 1080], ['lid2', 2520, 1096]],
    guns: [...lots('slim', [[488, 120], [1048, 120], [1128, 120], [1304, 120], [1400, 120], [2168, 504], [360, 632], [840, 632], [2008, 120], [1752, 504], [1816, 504], [1192, 1080], [1256, 1080], [568, 920]]), ...lots('slim', [[360, 712], [840, 712], [2008, 200], [1800, 648], [792, 200], [1480, 824], [1512, 824], [1192, 1192], [1256, 1192], [568, 1016]]),
      ...lots('slim', [[920, 168], [408, 264], [72, 312], [72, 472], [2440, 952], [2440, 1032]]), ...lots('slim', [[552, 264], [2952, 552], [2952, 616], [2584, 952], [2584, 1032], [888, 1048], [824, 168], [264, 312], [264, 472]]), ...lots('pad', [[1320, 1176], [392, 1000], [1096, 1176], [472, 456], [312, 1000]])],
    bulbs: lots('bulb', [[728, 120], [1512, 120], [2888, 328], [936, 392], [2296, 504], [2728, 504], [1352, 744], [744, 920], [1192, 936], [1368, 936], [2168, 936], [2744, 1128], [2984, 1128]]) };
  const INNER = toDoor({ view: [0], gates: { 33: [...PASSAGE.door, '9-6'], 34: [...PASSAGE.room, '9-6c'] }, goal: '黄色い隔壁を撃って壊し、情報管理室の扉を探す', waves: 1, posts: works('9-6b').concat(PASSAGE.locks, PASSAGE.guns, PASSAGE.bulbs) });
  //  管理官の戦車：扉 34 の手前の部屋（画面の上端が top より下）へ西から着くと、画面が hall に止まり、扉の側から戦車が来て通さない。倒すと、画面が view まで寄って扉が見える（読・測。段取り $C7:76E8、脚本 F362・F396、romtools/scratch/verify/ghwarden.py）
  //   戦車の形は面 7-4 と同じで、色だけ違う（tier：BR の表 livery の番号）。lay：地雷の代わりに、体の所から自爆機を放つ
  const WARDEN = { ...SAPPER, lay: [0, 0] }, KEEPER = { hall: 272, lead: 48, top: 944, at: [577, 1160], view: 432, wide: [80, 60, 74], dome: [52, 0.6, 'blast'], step: { come: 10, fell: 12 } };
  const BAHIAB = { ...INNER, lines: { 0xD19C: ['warden', '管理官：（通信）ガーディアンめ！　きさまらを情報管理室に侵入させはしない！', 8], 0xD21A: ['fell', '管理官：（通信）ソサエティは、きさまらの想像をはるかに超えた存在なのだ……', 8] },
    goal: { ...INNER.goal, tank: ['管理官の戦車を壊す', (w, s) => s.tank], burn: '管理官の戦車を壊す', view: INNER.goal.yard },
    steps: { ...INNER.steps,
      yard(w, s) { const Q = KEEPER; if (s.tank || !(s.pan || s.camT >= Q.top) || !pan(s, Q.hall, Q.lead)) { INNER.steps.yard(w, s); return; }
        s.phase = Q.step.come; s.tank = tank(s, WARDEN, 'ghsap', 'C248', 'F362', ...Q.at, { drive: tankStep, keep: 1, tier: 33 }); w.enemies.push(bout(cue(s, s.tank, 'F362'), WARDEN.hp, outlive)); s.tank.step = tankStep; s.ph = 'tank'; },
      tank(w, s) { const Q = KEEPER; if (s.phase >= Q.step.fell) burn(s, s.tank, Q.wide, () => { flash(s, { dome: [s.mx(s.tank.x), s.my(s.tank.y), ...Q.dome] }, 0); s.ph = 'view'; }).go(w); },
      burn() {},
      view(w, s) { if (!pan(s, KEEPER.view, s.W)) return; sight(s, [0]); s.ph = 'yard'; } } };
  //  崩れる所：画面のどこか（band があれば、縦がその範囲の所を除く）で beat f ごとに爆発が出て、画面がゆれたり止まったりする（読 $C4:F7A4）。on・off：ゆれる長さと止まる長さ f の [始め, くじの幅]
  const CRUMBLE = { beat: 4, tall: 256, on: [17, 32], off: [17, 128] };
  function crumble(w, s, band) { const Q = CRUMBLE, c = s.sway ??= { left: 0, on: false };
    if (--c.left <= 0) { c.on = !c.on; const [a, n] = c.on ? Q.on : Q.off; c.left = a + A.dice(w, n); A.quake(w, c.on ? c.left : 0, 'tremor'); }
    if (s.f % Q.beat) return; const y = A.dice(w, Q.tall); if (!band || y < band[0] || y >= band[1]) A.blastAdd(w, 'ghfire', s.X(s.camL + A.dice(w, VW)), s.Y(s.camT + y)); }
  const tremble = (w, n = Infinity) => A.quake(w, n, 'tremor');
  const aflame = s => { s.shine = 'ghheat'; s.rain = { pic: 'ghember', step: [3, 8], pace: [1, 1] }; };
  const FALLING = toDoor({ view: [0], gates: { 33: [...PASSAGE.door, '9-6e'] }, goal: ['来た道を、基地の外まで戻る', PASSAGE.door[0]], posts: PASSAGE.locks.concat(PASSAGE.bulbs) });
  const BAHIAD = { ...FALLING, map: '9-6b', gates: { 34: PASSAGE.room }, first(w, s) { aflame(s); FALLING.first(w, s); }, tick: (w, s) => crumble(w, s) };
  //  管理室：hall 画面の左端が止まる所、desk 端末の横、bren ブレンダが立つ横、pace 走る速さ、gen ジェノスの出る横（画面の左端から）、off ここより左で機体を降りる、link 線をつないでから話すまでの f
  //   ジェノスは原作の脚本 CB14（現れて話し、戦う）・CB46（退いて、左の端末へ走る）のまま、段 s.phase を合図に動く
  const VAULT96 = { hall: 15, far: 256, floor: 150, desk: 106, bren: 67, pace: 2, gen: VW + 24, hp: 1024, off: 128, by: 16, link: 127, door: { 34: [496, 136] }, step: { come: 20, duel: 21, won: 24, back: 25, calm: 26, ride: 35 },
    lines: { 0xC93E: ['genos', 'ジェノス：（通信）きさまの目的も、やはりここだったようだな', 40], 0xCBB7: ['beat', 'ジェノス：（通信）くそ……きさま、腕を上げたな', 20], 0xD0F1: ['stay', 'アルベルト：ジェノス！　もうここは危険だ！', 10] } };
  const BAHIAC = { ph: 'in', van: null, gates: VAULT96.door, lines: VAULT96.lines, step: VAULT96.step,
    first(w, s) { sight(s, [0, VAULT96.far]); s.phase = 0; },
    goal: { in: ['左の端末へ進む', VAULT96.desk], room: 'ブレンダを呼ぶ', near: ['左の端末の前に立つ', VAULT96.desk], cable: 'ブレンダと話す', bren: 'ブレンダと話す', come: ['ジェノスと話す', (w, s) => s.gen], duel: ['ジェノスを倒す', (w, s) => s.gen], won: ['ジェノスと話す', (w, s) => s.gen], down: ['端末の前で機体を降りる', VAULT96.desk], desk: ['ブレンダのそばへ歩く', VAULT96.bren], sorry: 'ブレンダと話す', link: 'データを抜き終わるのを待つ', data: 'ブレンダと話す', lift: 'ブレンダが機体に乗るのを待つ', ride: ['機体に乗る', (w, s) => s.mech], stay: 'ジェノスと話す', out: ['右の扉から逃げる', VAULT96.door[34][0]] },
    steps: {
      in(w, s) { if (!pan(s, VAULT96.hall)) return; say(s, 'room', 'アルベルト：コンピュータルームに着いたぞ。指示をしてくれ！', 24); s.ph = 'room'; },
      room(w, s) { if (quiet(s)) s.ph = 'near'; },
      near(w, s) { const Q = VAULT96; if (s.mx(w.m.x) > Q.desk + Q.by) return; say(s, 'cable', 'ブレンダ：急いでケーブルをつないで！　基地がくずれ始めてるわ', 8); s.ph = 'cable'; },
      cable(w, s) { const Q = VAULT96, x = s.camL + VW + 16; if (!quiet(s)) return; if (!s.bren) { s.bren = stroll(s, 'ghbren', x, s.my(ground(s, Q.bren, Q.floor)) - MAN.h, { pace: Q.pace, to: Q.bren }); w.enemies.push(s.bren); } if (!arrived(s, s.bren)) return; say(s, 'bren', 'ブレンダ：何をしてるの！　急いで！', 24); T.act(s, { look: s.bren }); s.ph = 'bren'; },
      bren(w, s) { const Q = VAULT96; if (!quiet(s)) return; s.phase = Q.step.come; s.song = { no: '48' }; s.gen = foil(w, s, 'merc', floored(s, [s.camL + Q.gen, Q.floor]), 'CB14', Q.hp, 'won', 'CB46'); s.ph = 'come'; },
      come(w, s) { if (s.phase >= VAULT96.step.duel) s.ph = 'duel'; },
      duel() {},
      won(w, s) { const Q = VAULT96; if (s.phase < Q.step.back) return; sight(s, [Q.hall, Q.far]); if (s.phase >= Q.step.calm && quiet(s)) s.ph = 'down'; },
      down(w, s) { const Q = VAULT96; if (s.mx(w.m.x) < Q.off && !w.m.crew) s.mech = RD.alight(w) || s.mech; if (w.m.crew) s.ph = 'desk'; },
      desk(w, s) { const Q = VAULT96; if (!w.m.crew || Math.abs(w.m.x - s.bren.x) > Q.by * PX) return; say(s, 'sorry', 'ブレンダ：まだ……おこってる？', 40); T.act(s, { look: s.bren }); s.ph = 'sorry'; },
      sorry(w, s) { if (!quiet(s)) return; s.wait = VAULT96.link; s.ph = 'link'; },
      link(w, s) { if (s.wait-- > 0) return; say(s, 'data', 'ブレンダ：データのハッキングが完了したわ', 16); T.act(s, { look: s.bren }); s.ph = 'data'; },
      data(w, s) { if (!quiet(s)) return; tremble(w); s.bren.to = s.mx(s.mech.x); s.ph = 'lift'; },
      lift(w, s) { if (!arrived(s, s.bren)) return; s.bren.hp = 0; s.ph = 'ride'; },
      ride(w, s) { if (w.m.crew) return; s.phase = VAULT96.step.ride; s.ph = 'stay'; },
      stay(w, s) { if (s.said === 0xD0F1 && quiet(s)) s.ph = 'out'; },
      out(w, s) { const Q = { ...HIDE, gates: { 34: [...VAULT96.door[34], '9-6d'] } }, n = gateAt(w, s, Q); if (n != null) pass(w, s, Q, n); } } };
  //  門の前：stop 画面の左端が止まる所、gen ジェノスが飛び出す [横, 縦]。脚本 CC5E（話し、走り抜けて、左へ去る）
  const GATE96 = { stop: 632, gen: [918, 176], step: { dash: 14 }, lines: { 0xD15D: ['near', 'ブレンダ：なんなの？　ものすごいスピードで近づいてくるものがあるわ！', 6], 0xD182: ['dash', 'ジェノス：（通信）こんな所でやられる私ではない！', 6] } };
  const BAHIAE = { ph: 'back', map: '9-6', van: null, gates: BAHIA.gates, lines: GATE96.lines, step: GATE96.step,
    first(w, s) { sight(s, [515]); s.phase = 0; aflame(s); tremble(w); },
    goal: { back: ['崖を登り、左の門まで戻る', GATE96.stop + VW / 2], gate: 'ブレンダと話す', gone: 'ジェノスを見送る', end: '艦へ戻る' },
    steps: {
      back(w, s) { const Q = GATE96; if (s.my(w.m.y) > 2 * Q.gen[1] || !pan(s, Q.stop)) return; s.gen = unit(s, 'merc', Q.gen[0], { face: -1, ally: 1, thru: 1, y: ground(s, ...Q.gen), pilot: mindPilot }); w.enemies.push(cue(s, s.gen, 'CC5E')); s.ph = 'gate'; },
      gate(w, s) { if (s.said === 0xD182 && quiet(s)) s.ph = 'gone'; },
      gone(w, s) { if (!off(s, s.gen)) return; say(s, 'end', 'ジェノス：（通信）いずれ、ソサエティの本部で会うことになろう。さらばだ！', 60); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 9-5（空中戦艦リオデサンボ）：低く飛ぶ艦の横を走り、本体を撃って落とす。艦は止まらず、画面は艦から離れられない。甲板のジェノスは、話した後に去る。段取りは表 $C7:6D2E（読・測。romtools/scratch/verify/ghrio.py）
  //  ship：始めの位置、v：進む速さ px／f、view：画面の左端が行ける範囲（艦の位置から）、deck：甲板 [左, 右, 上, 厚さ]（艦の位置から。上は上向き）。乗れる【案】、hb：弾の当たる箱（読。定義 $C2:CE4A）、hp：本体の耐久【案。原作 19200】、merc：ジェノスの立つ横（艦の位置から）、meet：ジェノスが画面の右の端からこれだけ入ると話し始める
  //  guns：砲塔 [横, 縦]（艦の位置から）、fall：撃たれた艦が落ちる速さの増え方（重力の割合。残りの噴射が支える）【案。原作は落ちずに燃え、300 f で終わる】、wide：爆発の出る [幅, 高さ]
  //  loop：くり返す地形 [左, 右]（実。原作は画面を 3072 px ずつ巻き戻し、終わりが無い）、laps：その回数【案】
  const RIO = { ship: [1080, 111], v: 0.75, view: [-512, 192], deck: [-80, 176, 32, 8], hb: [[-168, 112, -72, 120], [-64, 272, -32, 64]], hp: 3000, merc: 66, meet: 40, guns: [[144, 0], [-16, 16], [-144, -64]], fall: 0.2, wide: [380, 110], loop: [768, 3840], laps: 4,
    gun: { ...TUR, rank: 3, turn: 0.94 * DEG, swing: Math.PI, beat: 114, out: 23, ball: 0, r: 12, v: QUICK[3], dmg: harm('heavy', 3), hp: 960, pic: 'ghrgun' } };
  function rioStep(w, s, e) { const Q = RIO, [l, r, up, thick] = Q.deck, v = s.ph !== 'start' && s.mx(e.x) + Q.view[1] < s.W - VW ? Q.v * VPF : 0; e.x += v / FPS;
    board(s, e, [e.x + l * PX, e.x + r * PX, e.y + up * PX, e.y + (up - thick) * PX], v); for (const g of e.guns) { g.x = e.x + g.at[0] * PX; g.y = e.y - g.at[1] * PX; } sight(s, Q.view.map(x => Math.min(s.mx(e.x) + x, s.W - VW))); }
  function rioIn(w, s) { const Q = RIO, [x, y] = Q.ship, e = s.boss = thing(s, 'ghrio', x, y, { thru: 1, behind: 1, step: rioStep, hb: A.pxBoxes(Q.hb, PX), ...A.hpOf('g', Q.hp) });
    e.guns = Q.guns.map(at => { turret(w, s, x + at[0], y + at[1], 0, Q.gun); return Object.assign(w.enemies.at(-1), { at, over: 1 }); });   // 本体より先に並べ、砲塔に当たった弾が本体に当たらないようにする
    const fire = burn(s, e, Q.wide, () => { say(s, 'end', 'アルベルト：（通信）空中戦艦を撃墜した', 8); s.ph = 'won'; }, 'sink');
    e.after = { quiet: 1, go: w2 => { fire.go(w2); Object.assign(e, { fr: 1, sink: Q.fall, hb: [], vx: Q.v * VPF }); s.drop(e.bed); for (const g of e.guns) if (g.hp > 0) g.hp = 0; } }; w.enemies.push(e); rioStep(w, s, e);
    s.gen = unit(s, 'merc', x + Q.merc, { y: e.y + Q.deck[2] * PX, face: -1, hard: 1, step: null, pad: stand, pilot: mindPilot }); w.enemies.push(s.gen); }
  const RIOS = { ph: 'start', van: null, lines: { 0xC7B7: ['genos', 'ジェノス：警告をするために来ただけだ。この艦を落としたところで、バイアブランカの防御は破れない', 40] },
    segs: D && laps(RIO.loop, RIO.laps, D['9-5'].W),
    first(w, s) { s.rain = { pic: 'ghrain', step: [66, -4] }; rioIn(w, s); say(s, ['start', 'near'], 'ブレンダ：（通信）敵があなたに気づいたみたいよ！', 60); },
    goal: { start: 'ブレンダの通信を聞く', chase: ['空中戦艦に近づく', (w, s) => s.boss], talk: 'ジェノスと話す', fight: [(w, s) => '空中戦艦を撃つ　艦の耐久 ' + A.hpText(s.boss), (w, s) => s.boss], sink: '空中戦艦が落ちる', won: 'アルベルトの報告を聞く' },
    steps: {
      start(w, s) { if (quiet(s)) s.ph = 'chase'; },
      chase(w, s) { waves(w, s); if (s.mx(s.gen.x) > s.camL + VW - RIO.meet) return; cue(s, s.gen, 'DDA2'); s.ph = 'talk'; },
      talk(w, s) { waves(w, s); if (s.said && quiet(s)) s.ph = 'fight'; },
      fight(w, s) { waves(w, s); }, sink() {},
      won(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 9-4（データの基地）：夜の岩山から基地へ入り、扉のつながる 3 つの区画を抜けて、情報管理室の端末に機体の線をつなぐ。扉は表の番号どうしがつながる（読。番号は表の値 −$20）。段取りは表 $C7:70DB（読・測）
  const dome = (k, L) => L.map(p => [k, ...p]);
  const DATAS = { ...toDoor({ view: [515], gates: { 1: [1752, 96, '9-4b'] }, goal: '岩山を登り、基地の扉を探す', start: 'アルベルト：よし、情報管理室をさがす', waves: 1,
    posts: works('9-4').concat(dome('roof3', [[1464, 392], [2008, 328], [2408, 328], [1432, 88], [1784, 248], [2008, 184], [2088, 56], [2312, 56]]), dome('floor3', [[1320, 472], [2184, 376], [1400, 152], [2184, 232]])) }) };
  const DATAB = toDoor({ view: [0], gates: { 1: [424, 400, '9-4'], 3: [88, 400, '9-4c'], 4: [424, 624, '9-4d'], 5: [1176, 176, '9-4c'], 6: [104, 176, '9-4c'], 7: [312, 176, '9-4c'], 8: [88, 624, '9-4d'], 9: [1016, 496, '9-4d'] }, goal: '情報管理室へ続く扉を探す', waves: 1, posts: works('9-4b').concat(dome('floor3', [[1096, 360], [1160, 360]])) });
  const DATAC = toDoor({ view: [0], gates: { 2: [152, 368, '9-4d'], 3: [616, 144, '9-4b'], 5: [616, 368, '9-4b'], 6: [152, 144, '9-4b'], 7: [376, 288, '9-4b'] }, goal: '情報管理室へ続く扉を探す', posts: [] });
  const DATAD = toDoor({ view: [0], gates: { 2: [104, 384, '9-4c'], 4: [824, 384, '9-4b'], 8: [232, 144, '9-4b'], 9: [680, 384, '9-4b'], 10: [104, 144, '9-4e'] }, goal: '情報管理室の扉を探す', waves: 1, posts: works('9-4d').concat(dome('roof3', [[248, 344], [296, 344]]), dome('floor3', [[664, 120], [728, 120], [792, 120], [856, 120], [696, 280], [792, 280]])) });
  //  管理室：staff 中にいる兵の横（自機を見て右へ逃げる）、out：逃げる先、off：ここより左で機体を降りる、desk：端末の前 [左, 右]、link：線をつないでから話すまでの f、rest：話の後の f
  const DATUM = { staff: [56, 104, 136, 184], floor: 120, out: 300, run: 2, off: 96, desk: [48, 80], link: 127, rest: 30 };
  const DATAE = { ph: 'room', van: null,
    first(w, s) { const Q = DATUM; sight(s, [0, 0]); s.staff = Q.staff.map((x, i) => stroll(s, 'ghsol', x, s.my(ground(s, x, Q.floor)) - MAN.h, { step: onFoot, pace: Q.run, face: i % 2 ? 1 : -1 })); w.enemies.push(...s.staff); say(s, 'room', 'アルベルト：ここが情報管理室か！', 20); },
    goal: { room: 'ブレンダの指示を聞く', walk: ['左の端末の前へ進む', DATUM.desk[1]], down: '機体を降りる', desk: ['端末の前へ歩く', (DATUM.desk[0] + DATUM.desk[1]) / 2], link: 'データが送られるのを待つ', talk: 'ブレンダと話す', end: '艦へ戻る' },
    steps: {
      room(w, s) { if (!quiet(s)) return; for (const e of s.staff) e.to = DATUM.out; s.ph = 'walk'; },
      walk(w, s) { for (const e of s.staff) if (arrived(s, e)) e.hp = 0; if (s.mx(w.m.x) < DATUM.off) s.ph = 'down'; },
      down(w, s) { if (w.m.crew || RD.alight(w)) s.ph = 'desk'; },
      desk(w, s) { const x = s.mx(w.m.x), [l, r] = DATUM.desk; if (!w.m.crew || x < l || x > r || A.inAir(w.m)) return; s.wait = DATUM.link; s.ph = 'link'; },
      link(w, s) { if (s.wait-- > 0) return; say(s, 'link', 'ブレンダ：この基地のコンピュータではだめだわ！', 40); s.wait = DATUM.rest; s.ph = 'talk'; },
      talk(w, s) { if (!quiet(s) || s.wait-- > 0) return; say(s, 'end', 'ブレンダ：先にあの空中艦を見つけましょう', 20); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 9-3（ガルツァの基地）：岩山にうもれた基地の、妨害電波の装置を全部壊す。どの順に壊してもよい。段取りは表 $C7:6F39（読・測。romtools/scratch/verify/ghstage.py・ghgalza.py）
  //  view：画面の左端の限り、stop：最初の装置の前で画面が止まり、話す所、jams：装置の [横, 縦]、rest：最後の装置を壊してから話すまでの f
  const GALZA = { view: 515, stop: 1217, jams: [[1400, 360], [2088, 296], [2728, 648], [3304, 424], [2696, 136]], rest: 120, ahead: 242, tall: 200,
    posts: works('9-3').concat([[1672, 264], [1848, 264], [2648, 392], [2776, 392], [2632, 40], [2744, 40]].map(p => ['roof3', ...p]), [[2632, 680], [2808, 680]].map(p => ['floor3', ...p])) };
  const jammer = w => w.enemies.filter(e => e.kind === 'jam' && e.hp > 0).sort((p, q) => Math.hypot(p.x - w.m.x, p.y - w.m.y) - Math.hypot(q.x - w.m.x, q.y - w.m.y))[0];
  const GALZAS = { ph: 'near', van: null,
    first(w, s) { sight(s, [GALZA.view, GALZA.stop]); for (const at of GALZA.jams) wreck(w, s, 'jam', ...at); say(s, 'near', 'アニタ：ここが　ガルツァです', 40); },
    tick(w, s) { posts(w, s, GALZA); waves(w, s); },
    goal: { near: ['岩山を越えて、基地へ進む', jammer], jam: ['青い光の装置を調べる', jammer], hunt: ['妨害電波の装置を、全部壊す', jammer], rest: '通信が戻るのを待つ', end: 'ブレンダと話す' },
    steps: {
      near(w, s) { if (!pan(s, GALZA.stop)) return; say(s, 'jam', 'アルベルト：これは　ジャミング装置だ！', 20); s.ph = 'jam'; },
      jam(w, s) { if (!quiet(s)) return; say(s, 'found', '基地の兵：（通信）ガルツァ基地が発見されたというのか！', 8); sight(s, [GALZA.view]); s.ph = 'hunt'; },
      hunt(w, s) { if (jammer(w)) return; s.wait = GALZA.rest; s.ph = 'rest'; },
      rest(w, s) { if (s.wait-- > 0 || !quiet(s)) return; say(s, 'end', 'アルベルト：敵のジャミング装置を　破壊した！', 20); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 9-2（空中艦の爆撃）：街を東へ進むと、空中艦が頭の上に来て爆弾を落とし、ジェノスが降りてくる。その後は画面が勝手に進み、爆弾とジェノスから逃げる。段取りは表 $C7:6CDA（読・測。romtools/scratch/verify/ghstage.py）
  //  view：画面の左端の下の限り、stop：空中艦を待つ所、loop：逃げる間にくり返す街 [左, 右]（原作は、画面を 1024 px ずつ巻き戻す）、laps：その回数【案。走る長さが、原作の 3600 f に近くなる数】、part：右の端まであと何 px で、ジェノスと艦が去るか
  //  ship：[絵のまん中の横, 縦, 入ってくる横]（横は画面の左端から、縦は世界の px）、glide：入る速さの限りと、寄る割合の逆数、climb：去る速さ px/f。bomb：every 落とす間 f、wide 落とす横の幅、lead 走る間に右へずらす px、turn 1 コマの f、foot 床に触れる下の端、hp・hb。shell：爆撃が続いてから、次の通信までの f、land：通信からジェノスまでの f、merc：ジェノスの出る [画面の横, 縦]
  const AIRRAID = { view: 515, stop: 2688, loop: [1536, 2560], laps: 4, part: 900, ship: [156, 156, -143], glide: [6, 6], climb: 4, bomb: { every: 32, wide: 256, lead: 80, from: 8, turn: 8, foot: 20, hp: 16, hb: [-7, 14, -15, 30] }, shell: 300, land: 30, merc: [32, -48], step: { genos: 21, met: 22, gone: 25 } };
  function raiderStep(w, s, e) { const Q = AIRRAID, B = Q.bomb; if (s.phase >= Q.step.gone) { e.y += Q.climb * PX; if (s.my(e.y) < -Q.ship[1]) { e.hp = 0; return; } } else { e.at += A.clamp((Q.ship[0] - e.at) / Q.glide[1], -Q.glide[0], Q.glide[0]); if (e.t % B.every === 0) w.enemies.push(thing(s, 'ghcanis', s.camL + A.dice(w, B.wide) + (s.auto ? B.lead : 0), B.from, { step: canisStep, vx: s.scroll || 0, hb: A.pxBoxes(B.hb, PX), ...A.hpOf('g', B.hp) })); } e.x = s.X(s.camL + e.at); }
  function canisStep(w, s, e) { const B = AIRRAID.bomb; e.vy -= A.getG() / FPS; e.x += e.vx / FPS; e.y += e.vy / FPS; e.fr = Math.min(2, Math.floor(e.t / B.turn)); warhead(w, s, e, B.hb, undefined, B.foot); }   // 空中艦と同じ速さで進みながら、1 G で落ちる
  const AIRRAIDS = { ph: 'near', van: null, step: AIRRAID.step, lines: { 0xC24C: ['genos', 'ジェノス：手をひけ', 40] },
    segs: D && laps(AIRRAID.loop, AIRRAID.laps, D['9-2'].W),
    tick(w, s) { RUN.autoScroll(s, (s.ph === 'run' || s.ph === 'out') && s.camL < s.W - VW - 1, w.m); },
    first(w, s) { sight(s, [AIRRAID.view, AIRRAID.view]); say(s, 'near', 'ブレンダ：（通信）気をつけて　敵空中艦の反応があるわ', 8); },
    goal: { near: 'ブレンダの通信を聞く', road: ['敵を退けながら、東へ進む', AIRRAID.stop + 128], hold: ['残った敵を倒す', nearest], bomb: '空中艦の爆弾を避ける', drop: '空中艦の爆弾を避ける', genos: 'ジェノスと話す', run: '爆弾を避けながら、東へ走り抜ける', out: '東の端から街を出る' },
    steps: {
      near(w, s) { if (!quiet(s)) return; sight(s, [AIRRAID.view, AIRRAID.stop]); s.ph = 'road'; },
      road(w, s) { waves(w, s); if (pan(s, AIRRAID.stop)) s.ph = 'hold'; },
      hold(w, s) { const [, y, from] = AIRRAID.ship; if (nearest(w)) return; say(s, 'bomb', 'ブレンダ：（通信）気をつけて！　敵空中艦が爆撃を開始したわ', 14); w.enemies.push(thing(s, 'ghraider', s.camL + from, y, { ...aloft, behind: 1, at: from, step: raiderStep })); s.wait = AIRRAID.shell; s.ph = 'bomb'; },
      bomb(w, s) { if (!quiet(s) || s.wait-- > 0) return; say(s, 'drop', 'ブレンダ：（通信）空中艦からヴァンツァーが降下してきたわ', 6); s.wait = AIRRAID.land; s.ph = 'drop'; },
      drop(w, s) { const Q = AIRRAID; if (!quiet(s) || s.wait-- > 0) return; s.phase = Q.step.genos; s.gen = unit(s, 'merc', s.camL + Q.merc[0], { face: 1, y: s.Y(s.camT + Q.merc[1]), thru: 1, pilot: mindPilot }); w.enemies.push(cue(s, s.gen, 'DD2A')); s.song = { no: '19' }; s.ph = 'genos'; },
      genos(w, s) { if (s.phase < AIRRAID.step.met || !quiet(s)) return; sight(s, [AIRRAID.stop]); s.ph = 'run'; },
      run(w, s) { if (s.camL < s.W - VW - AIRRAID.part) return; s.phase = AIRRAID.step.gone; s.ph = 'out'; },
      out(w, s) { if (s.camL >= s.W - VW - 1) s.clear = true; } } };
  // 面 9-1（落ち合う街）：味方のガーディアン機が先に突っこみ、アルベルト機は国防軍の機体を退けながら東へ進む。東の端で、アニタの艇が迎えに来る。段取りは表 $C7:6F4F（読・測。romtools/scratch/verify/ghstage.py）
  //  view：始めの画面の左端・右へ進む間の左の限り・東の端。heavy：攻撃の激しさを話す所。mates：味方の [出る横, 縦, 脚本]、clear：味方が走り去るまでの f。from：艇の出る所（画面の px）、come：艇が来て話し始めるまでの f
  const RALLY = { view: [545, 515, 3585], heavy: 2048, mates: [[488, 168, 'C92A'], [504, 136, 'C946']], clear: 400, from: [-32, 96], come: 200, posts: ((BR.posts || {})['9-1'] || []).map(([x, y, def]) => [KIND[def], x, y]), ahead: 320 };
  // 味方のガーディアンの機体：いちばん近い敵を相手にして、原作の脚本で動く。敵の弾は当たらない
  const ally = (w, s, x, y, mind) => w.enemies.push(rouse(s, unit(s, 'gdn', x, { face: 1, ally: 1, thru: 1, keep: 1, y, pilot: mindPilot, prey: (w2, e) => nearest(w2) || { x: e.x + 100 * PX, y: e.y } }), mind));
  const RALLIES = { ph: 'talk', van: null,
    first(w, s) { sight(s, [RALLY.view[0], RALLY.view[0]]); say(s, ['meet', 'start'], 'アルベルト：なんだ！？　もう戦闘が始まっているぞ', 24); },
    goal: { talk: 'アニタの部隊を待つ', charge: 'ガーディアンの機体に続く', road: ['陸軍の部隊を退けながら、東の端へ進む', RALLY.view[2] + 128], halt: ['残った敵を倒す', nearest], fly: 'アニタを待つ', end: 'アニタと艦に戻る' },
    steps: {
      talk(w, s) { if (!quiet(s)) return; for (const [x, y, mind] of RALLY.mates) ally(w, s, x, s.Y(y), mind); s.wait = RALLY.clear; s.ph = 'charge'; },
      charge(w, s) { posts(w, s, RALLY); if (s.wait-- > 0) return; sight(s, RALLY.view.slice(1)); s.ph = 'road'; },
      road(w, s) { posts(w, s, RALLY); waves(w, s); if (!s.told && s.camL >= RALLY.heavy) { s.told = 1; say(s, 'heavy', 'アルベルト：くそっ、なんだ、この攻撃のはげしさは！', 6); } if (pan(s, RALLY.view[2])) s.ph = 'halt'; },
      halt(w, s) { if (nearest(w)) return; s.fly = floater(s, 'ghfly', 'DCC6', ...RALLY.from, { face: 1 }); w.enemies.push(rouse(s, s.fly, 'C978')); s.fly.hard = s.fly.shut = 1; s.song = { no: '18' }; s.wait = RALLY.come; T.act(s, { look: s.fly }); s.ph = 'fly'; },
      fly(w, s) { if (s.wait-- > 0) return; say(s, ['end', 'aboard'], 'アニタ：（通信）ごめんなさい。予定よりもかなり早く、戦闘が始まってしまったのです', 30); T.act(s, { look: s.fly }); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 4-6（盾の兵エイジス）：砂漠を東へ抜ける道を、大きな盾の機体と、その後ろから撃つ銃の機体が 2 組でふさぐ。銃の機体を 2 機とも倒すと、道が開く。段取りは表の番号 48（読・測。romtools/scratch/verify/ghaegis.py）
  //  view：画面の左端の [始め, 2 組の前で止まる所, 東の端]、out：抜けたと見る横、hp：後ろの銃の機体の耐久、step：2 組が動きだす段・道が開く段
  const BULWARK = { view: [530, 3217, 4349], out: 4576, hp: 350, step: { fight: 5, open: 8 }, posts: ((BR.posts || {})['4-6'] || []).map(([x, y, def, mind]) => [KIND[def], x, y]).reverse(), ahead: 320 };
  const BULWARKS = { ph: 'road', van: null,
    first(w, s) { s.phase = 0; sight(s, BULWARK.view.slice(0, 2)); sandy(s); },
    goal: { road: ['砂漠を東へ進む', BULWARK.view[1] + 128], call: '盾の機体に備える', fight: ['盾の後ろの、銃の機体を倒す', (w, s) => s.pair.find(e => e.hp > 0)], away: ['東へ抜ける', BULWARK.out] },
    steps: {
      road(w, s) { posts(w, s, BULWARK); waves(w, s); if (!pan(s, BULWARK.view[1])) return;
        s.pair = w.enemies.filter(e => e.post === 'brd'); s.pair.forEach(e => { Object.assign(e, A.hpOf('g', BULWARK.hp), { keep: 1, onFell: () => { s.phase++; } }); }); T.act(s, { look: s.pair[0] }); say(s, 'start', '兵士：ARS の傭兵め！　盾の兵エイジスとの連携を、崩せるものか！', 6); s.ph = 'call'; },
      call(w, s) { if (quiet(s)) { s.phase = BULWARK.step.fight; s.ph = 'fight'; } },
      fight(w, s) { waves(w, s); if (s.pair.some(e => e.hp > 0)) return; s.phase = BULWARK.step.open; sight(s, [BULWARK.view[0], BULWARK.view[2]]); s.ph = 'away'; },
      away(w, s) { if (s.mx(w.m.x) > BULWARK.out && quiet(s)) s.clear = true; } } };
  // 道の終わりを強敵がふさぐ面（7-11・8-6・9-9）：画面の左端が view[1] で止まり、残った敵がいなくなると曲が替わって、強敵 foes(s) が現れる。全部倒すと、道の続き（out）があれば東へ抜け、無ければ話し終えて終わる
  //  Q：view 画面の左端の [始め, ふさがれる所, 東の端]、hold 途中で画面が止まる所 [左端, その長さ f]（湧く敵と戦う）、step 強敵が現れる時の段、posts・ahead 置き場の敵、guns 砲台の [横, 縦]、lines 脚本の会話、out 抜けたと見る横。G：目標の文
  const lurking = w => { const e = nearest(w); return e && !off(w.st, e) ? e : null; };   // 画面に残った敵（通り過ぎた置き場の砲台は数えない）
  const barred = (Q, G) => ({ ph: Q.hold ? 'nest' : 'road', van: null, lines: Q.lines,
    first(w, s) { sight(s, [Q.view[0], (Q.hold || [Q.view[1]])[0]]); for (const [x, y] of Q.guns || []) podded(w, s, x, y); },
    goal: { nest: Q.hold && [G.road, Q.hold[0] + 128], hold: [G.hold, nearest], road: [G.road, Q.view[1] + 128], halt: ['残った敵を倒す', lurking], come: G.come, fight: [G.fight, nearest], away: Q.out && [G.away, Q.out], end: G.end },
    steps: {
      nest(w, s) { if (Q.posts) posts(w, s, Q); waves(w, s); if (!pan(s, Q.hold[0])) return; s.stay = Q.hold[1]; s.ph = 'hold'; },
      hold(w, s) { waves(w, s); if (s.stay-- > 0) return; sight(s, [Q.view[0], Q.view[1]]); s.ph = 'road'; },
      road(w, s) { if (Q.posts) posts(w, s, Q); waves(w, s); if (pan(s, Q.view[1])) s.ph = 'halt'; },
      halt(w, s) { if (lurking(w)) return; s.song = { no: '09' }; s.phase = Q.step; s.bar = Q.foes(s); w.enemies.push(...s.bar); if (Q.call) say(s, ...Q.call); T.act(s, { look: s.bar[0] }); s.ph = 'come'; },
      come(w, s) { if (s.bar.every(e => !e.hard) && quiet(s)) s.ph = 'fight'; },
      fight(w, s) { if (s.bar.some(e => e.hp > 0 && w.enemies.includes(e))) return; if (Q.out) sight(s, [Q.view[0], Q.view[2]]); s.ph = Q.out ? 'away' : 'end'; },
      away(w, s) { if (s.mx(w.m.x) > Q.out && quiet(s)) s.clear = true; },
      end(w, s) { if (quiet(s)) s.clear = true; } } });
  //  画面の［横, 縦］px に現れて、脚本 id のとおりに名乗り、戦い、倒れる時の台詞まで言う隊長機
  const captain = (s, k, [x, y], id, hp, tier) => bout(cue(s, unit(s, k, s.camL + x, { y: s.Y(s.camT + y), face: -1, keep: 1, tier, pilot: mindPilot }), id), hp, outlive);
  // 面 9-8（荷台を引く機体）：市街を東へ。途中で画面が止まり、湧く敵と戦う。その先で、荷台からミサイルを撃つ機体がふさぐ。段取りは表の番号 115（読・測。同じ道具）
  const CART = { view: [530, 3601, 3837], hold: [1777, 768], out: 4064, step: 32, hp: 1200, posts: ((BR.posts || {})['9-8'] || []).map(([x, y, def]) => [KIND[def], x, y]), ahead: 320, lines: { 0xF82B: ['bar', '兵士：（通信）ここは通さん！', 3] },
    foes: s => [Object.assign(cue(s, unit(s, 'tug', s.camL + 288, { y: s.Y(s.camT + 178) - UNIT.tug.cy, face: -1, keep: 1, onFell: () => say(s, 'fell', '兵士：（通信）ば……ばかな……', 3) }), 'F2EA'), A.hpOf('g', CART.hp))] };
  const CARTS = barred(CART, { road: '敵を退けながら、東へ進む', hold: '湧いてくる敵を退ける', come: '道をふさぐ機体に備える', fight: '荷台を引く機体を倒す', away: '東へ抜ける' });
  // 面 9-9（メテオストーム）：市街を東へ抜けると、浮く機体の 3 人組が並んで走り抜けながら撃つ。1 機が倒れるたびに段が進み、残りはばらばらに動く。段取りは表の番号 116（読・測。romtools/scratch/verify/ghmeteor.py）
  //  view：画面の左端の [始め, 東の端]、trio：3 機の [出る横, 縦, 脚本, やられた時の台詞, その代わりの文]、rank：3 機の強さの段【案。原作は 4】
  const STORM = { view: [530, 3808], posts: ((BR.posts || {})['9-9'] || []).map(([x, y, def]) => [KIND[def], x, y]), ahead: 320, step: 0x16, rank: 2, call: ['attack', '突撃兵：行けるぞ！　メテオストーム・アタックをかける！', 6],
    foes: s => STORM.trio.map(([x, y, id, line, text]) => rouse(s, unit(s, 'hov', x, { y: s.Y(y), face: -1, keep: 1, rank: STORM.rank, tier: 4, onFell: () => { s.phase++; say(s, line, text, 3); } }), id)),
    trio: [[4096, 205, 'F100', 'one', '突撃兵：うぐわっ！'], [4120, 205, 'F16E', 'two', '突撃兵：ばかなぁぁ！'], [4144, 205, 'F1E4', 'three', '突撃兵：メテオストームが、破られるとは……！']] };
  const STORMS = barred(STORM, { road: '敵を退けながら、東へ進む', come: '近づく 3 機に備える', fight: '走り抜ける 3 機を倒す', end: '敵を退けた' });
  // 面 7-11（アルビオン・改）：海の底を東へ進むと、水中用の守備隊の隊長機がふさぐ。泳ぎながら撃ち、機雷を落とす。倒すと東の端まで行ける。段取りは表の番号 92（読・測。romtools/scratch/verify/ghstage.py の go）
  //  hp：隊長機・2 機の耐久【案。原作は 3000】。tier：色の組（BR の表 livery）
  const ALBION = { view: [515, 3489, 4349], out: 4576, step: 10, hp: 1200, guns: [[1048, 168], [1560, 296], [1752, 152], [4312, 232], [2392, 408], [2792, 360], [3368, 312], [4376, 184], [4472, 168]],
    lines: { 0x9FE8: ['albion', '兵士：よくも、ここまでたどりついたな', 8], 0xA05B: ['fell', '兵士：（通信）ま……まさかぁぁっ！', 3] },
    foes: s => [captain(s, 'mar', [288, 80], 'EF96', ALBION.hp, 3)] };
  const ALBIONS = barred(ALBION, { road: '海の底を東へ進む', come: '守備隊の隊長機に備える', fight: '隊長機アルビオン・改を倒す', away: '東へ抜ける' });
  // 面 8-6（アースウインド）：石積みと工場の谷を東へ抜けると、殴る機体が 2 機、上から降ってくる。隊長機は跳び上がって体ごと落ち、もう 1 機は駆けよって殴る。段取りは表の番号 101（読・測。同じ道具）
  const WIND = { view: [530, 3297], step: 12, hp: 1200, ahead: 320, posts: ((BR.posts || {})['8-6'] || []).map(([x, y, def]) => [KIND[def], x, y]), guns: [[1976, 168], [2040, 168], [2536, 72], [2840, 152], [2824, 344]],
    lines: { 0xC0EC: ['attack', '兵士：（通信）かかったな、アルベルト！', 7], 0xC123: ['felder', '兵士：（通信）き……きさま……ぐわあぁぁぁっ！', 4], 0xC13D: ['second', '兵士：（通信）フェルダー様ぁぁっ！', 3] },
    foes: s => [captain(s, 'bru', [48, -32], 'EE0A', WIND.hp, 8), captain(s, 'bru', [192, -32], 'EE34', WIND.hp, 6)] };
  const WINDS = barred(WIND, { road: '谷を東へ抜ける', come: '降ってきた 2 機に備える', fight: 'アースウインドの 2 機を倒す', end: '敵を退けた' });
  // 面 8-5（逃げる輸送機の追跡）：雲の上を、噴射器を背負って飛び続ける。護衛 4 機 → 輸送機に追いつく → ナイトゴーント → 砲台 3 門 → 輸送機が壊れて、ホセの脱出艇・ジェノス・近衛隊長が現れる。段取りは表 $C7:6C07（読・測。romtools/scratch/verify/ghstage.py）
  //  画面は輸送機といっしょに進む枠で、自機・敵・輸送機の速さは画面に対する速さ。飛ぶ仕組みは、作品に共通の「噴射で飛ぶ面」（w.fly と、重さを支える噴射器 m.pack。sim.js の PACK）
  //  scout：始めの画面の左端、ship・cabin・wide：輸送機に追いついた所・その上へ抜けた所・砲台と戦う間に左端が行ける範囲、wreck：輸送機が壊れる間の画面 [左, 上]。band：護衛 [同時に居る数, 合計, 出る間 f]
  //  sea：雲の流れ [雲の始まる行, 1 行下がるごとに増す速さ px/f（測：1 行に 0x300/65536）, まとめて動かす行の数]。cloud：手前を流れる雲の、1 f の送り
  const CHASER = { scout: 1021, ship: [640, 128], cabin: [768, 3], wide: [515, 768], wreck: [515, 120], band: [2, 4, 60], mind: '9FEC', cloud: [-10, 2], pack: 'v9pack',
    step: { pod: 0x34, five: 0x39, last: 0x3D, turn: 0x3E, done: 0x3F }, blasts: { every: 24, wide: 300, high: 120, at: [776, 250] }, wait: 300 };
  //  砲台：[横, 縦, 壊れた後の絵, その絵の左上]。rest：撃つ間 f、v：弾の速さ、r：当たる箱の半分。hp は、原作の耐久 960 の 4 割【案】
  const DOMES = { at: [[656, 256, 'ghbow', [592, 176, 720, 288]], [872, 304, 'ghfin', [832, 288, 896, 336]], [960, 192, 'ghaft', [912, 176, 976, 224]]], rest: 90, v: 3.25, r: 10, hp: 384 };
  //  ナイトゴーント：arm：腕の途中の姿 [何 f まで, コマ]。戻す時・どける時（読 $C4:9196・9188）、gun：上の砲の口 [前, 上]、high・every・col：光線の太さ px・傷の間 f・芯と縁の色、claw：下の腕の弾の出る所、v：その速さ、gap：撃つ間。hp は、原作の耐久 22080 を下げた値【案】
  const GAUNT = { from: [384, 100], hp: 3000, arm: [[[5, 3], [9, 2], [12, 1]], [[3, 1], [6, 2], [9, 3]]], gun: [46, 20], high: 30, every: 16, glow: { col: '#ffee52', rim: '#ffb52e', edge: 3 }, claw: [36, 2], v: 2, gap: [60, 0], wide: [100, 60] };
  function gauntFire(w, e) { const Q = GAUNT, q = w.m, x = e.x - Q.claw[0] * PX, y = e.y - Q.claw[1] * PX, d = Math.hypot(q.x - x, q.y - y) || 1; foeOut(w, x, y, Q.v * (q.x - x) / d, Q.v * (q.y - y) / d, harm('mid', 3), { ...BURST, by: e, art: 'ghslug', lit: 'ghmuz', se: '38', kg: 2 }); }
  // 浮く物の共通の動き：脚本の行き先へ横に滑り、脚本の高さへ寄る
  function floatStep(w, s, e) { const b = e.br, p = think(w, s, e); b.go = b.still ? 0 : 1; if (b.turn) e.face = b.turn; glide(s, e, b.still ? stand : p); soar(s, e, b); }
  function gauntStep(w, s, e) {
    const Q = GAUNT, was = e.hatch; floatStep(w, s, e); e.face = -1; if (e.hatch !== was) e.raise = e.t; const pose = e.raise !== undefined && Q.arm[e.hatch].find(q => e.t - e.raise < q[0]); e.fr = pose ? pose[1] : e.hatch ? 4 : 0; const lit = e.hatch && !pose;
    e.tone = lit && RAY; if (!lit) { e.beam = null; e.shone = 0; return; } const l = s.camL - s.mx(e.x) - 8, W = -Q.gun[0] - l; if (W <= 0) { e.beam = null; return; }
    e.shone++; e.beam = { at: [l, -Q.gun[1] - Q.high / 2], size: [W, Q.high], ...Q.glow }; if (e.shone % Q.every === 1 && touched(w, e, [l, W, -Q.gun[1] - Q.high / 2, Q.high])) A.hurt(w, harm('heavy', 3));
  }
  const domeStep = (w, s, e) => { if (e.hard || off(s, e) || !w.sight(e) || e.cd-- > 0) return; e.cd = DOMES.rest; const q = w.m, d = Math.hypot(q.x - e.x, q.y - e.y) || 1; foeOut(w, e.x, e.y, DOMES.v * (q.x - e.x) / d, DOMES.v * (q.y - e.y) / d, harm('light', s.tier), { by: null, art: 'ghrnd', lit: 'ghmuz' }); };
  const floater = (s, pic, def, x, y, o) => ({ ...CHOPPER, type: pic, pic, def, keep: 1, car: A.VCAR[pic], drive: floatStep, x: s.X(s.camL + x), y: s.Y(s.camT + y), hb: [], mirB: 0, ally: 1, thru: 1, ...A.hpOf('g', 100), ...o });
  // 画面の左上を、点 to [横, 縦] へ 1 f に 1 px ずつ送る。着いたら真
  function haul(s, to) { const at = s.haul || (s.haul = [s.camL, s.camT]); at.forEach((v, i) => { at[i] = v + A.clamp(to[i] - v, -1, 1); }); frame(s, [at[0], at[0]], [at[1], at[1]]); if (at.some((v, i) => v !== to[i])) return false; s.haul = null; return true; }
  const frame = (s, x, [top, low]) => { sight(s, x); s.lim[2] = top; s.lim[3] = low + VH; };   // 画面の左端と上端が行ける範囲
  const airborne = (w, way) => { w.fly = 1; w.m.pack = CHASER.pack; w.air = { vx: way * CHASER.cloud[0] * VPF, vy: 0 }; for (const f of w.m.feet) f.st = 'AIR'; };   // 噴射器を背負って、飛んでいる所から始める。way：飛んで行く向き（風は逆に吹く）
  //  下を流れる雲の海：始めの行 top から下へ、1 行ごとに k px/f ずつ速く流れる。行ごとに、横の始めの位置はばらばら（原作 $C0:81A2 のくじ）なので、筋の流れる海に見える。rise は絵の縦のずれ
  const SEA = { top: 73, k: 768 / 65536, rise: -7 }, STREAK = Array.from({ length: VH - SEA.top }, (_, i) => Math.floor(Math.abs(Math.sin((i + 1) * 78.233) * 43758.5453) % 1 * 256));
  const overSea = (s, way) => { s.farAt = [[0, 0, 0, 0, SEA.rise, 256], ...STREAK.map((x, i) => [SEA.top + i, 0, x + way * (i + 1) * SEA.k * s.f, 0, SEA.rise, 256])]; };
  const PURSUIT = { ph: 'scout', van: null, aloft: 1, step: CHASER.step, lines: { 0xC033: ['bye', 'ジェノス：（通信）アルベルト、さらばだ！', 5], 0xC045: ['warn', '近衛隊長：（通信）アルベルト君。これ以上、われわれのジャマをしてほしくないものだ', 16], 0xC0A0: ['fire', 'ブレンダ：（通信）アルベルト！　下がって！　こちらから砲撃するわ！', 10] },
    first(w, s) {
      const Q = CHASER; airborne(w, -1); frame(s, [Q.scout, Q.scout], [3, 253]); s.rain = { pic: 'ghcloud', step: Q.cloud, pace: [0, 1] }; s.sent = 0; s.band = []; s.wait = Q.band[2]; w.m.facing = w.m.lf = -1;
      s.domes = DOMES.at.map(([x, y, pic, [l, t, r, b]]) => thing(s, null, x, y, { type: 'ghdome', hide: 1, hard: 1, cd: DOMES.rest / 2, step: domeStep, hb: A.pxBoxes([-DOMES.r, 2 * DOMES.r, -DOMES.r, 2 * DOMES.r], PX), ...A.hpOf('g', DOMES.hp), onFell: () => { s.patch({ cells: [[l, t, r, b]], pic: 'vx_shot_' + pic, at: [l, t] }); A.blastAdd(w, 'ghend', s.X(x), s.Y(y)); } })); w.enemies.push(...s.domes);
      say(s, 'start', 'ブレンダ：（通信）ホセ機にだいぶ近づいたわよ', 10);
    },
    tick(w, s) { overSea(s, -1);
      if (s.ruin) { const Q = CHASER.blasts; if (s.f % Q.every === 0) A.blastAdd(w, A.dice(w, 3) ? 'ghfire' : 'ghend', s.X(Q.at[0] + A.dice(w, Q.wide) - Q.wide / 2), s.Y(Q.at[1] + A.dice(w, Q.high) - Q.high / 2)); } },
    goal: { scout: [(w, s) => `護衛の機体を落とす（${(s.sent || 0) - (s.band || []).length}/${CHASER.band[1]}）`, nearest], near: '輸送機に追いつく', call: '輸送機の通信を聞く', duel: ['ナイトゴーントを落とす', (w, s) => s.boss], fell: 'ナイトゴーントが落ちる', climb: '輸送機の上へ回る', open: '輸送機の通信を聞く', guns: [(w, s) => `輸送機の砲台を壊す（${s.domes.filter(e => e.hp <= 0).length}/${s.domes.length}）`, (w, s) => s.domes.filter(e => e.hp > 0).sort((a, b) => Math.hypot(a.x - w.m.x, a.y - w.m.y) - Math.hypot(b.x - w.m.x, b.y - w.m.y))[0]], ruin: '輸送機が壊れる', pod: 'ホセと話す', five: '現れた機体の様子を見る', shot: '現れた機体の様子を見る', join: '近衛隊長の話を聞く', bye: '近衛隊長の話を聞く', end: '艦に戻る' },
    steps: {
      scout(w, s) {
        const [n, all, rest] = CHASER.band; s.band = s.band.filter(e => e.hp > 0); if (s.sent === all && !s.band.length) { s.ph = 'near'; return; } if (!quiet(s) || s.wait-- > 0 || s.sent === all || s.band.length >= n) return;
        s.wait = rest; const L = s.sent++ % 2, e = unit(s, 'sch', s.camL + (L ? -30 : VW + 30), { mind: CHASER.mind, pilot: mindPilot, y: s.Y(s.camT + 110), face: L ? 1 : -1 }); w.enemies.push(rouse(s, e, CHASER.mind)); s.band.push(e);
      },
      near(w, s) { if (!haul(s, CHASER.ship)) return; say(s, 'gaunt', 'ホセ：（通信）ええい、こちらもヴァンツァーで応戦するのだっ！　ナイトゴーントを出せ！', 12); s.ph = 'call'; },
      call(w, s) { if (!quiet(s)) return; const Q = GAUNT; s.song = { no: '09' }; s.boss = floater(s, 'ghgaunt', 'C0F4', ...Q.from, { ally: 0, thru: 0, rank: 2, kin: { gap: Q.gap }, shoot: gauntFire, drive: gauntStep, face: -1, hb: A.pxBoxes(BR.foes.C0F4.box, PX) }); rouse(s, s.boss, 'A042'); Object.assign(s.boss, A.hpOf('g', Q.hp), { after: burn(s, s.boss, Q.wide, () => { s.ph = 'climb'; }, 'fell') }); w.enemies.push(s.boss); s.ph = 'duel'; },
      duel() {},
      fell(w, s) { if (!s.told) { s.told = 1; say(s, 'down', 'パイロット：（通信）ぐわぁ！　ソサエティばんざーい！！', 5); } },
      climb(w, s) { if (!quiet(s) || !haul(s, CHASER.cabin)) return; say(s, 'guns', 'ホセ：（通信）ええい！　なにをしている、すべての砲門を開け！！', 20); s.ph = 'open'; },
      open(w, s) { if (!quiet(s)) return; frame(s, CHASER.wide, [3, 253]); for (const e of s.domes) e.hard = 0; s.ph = 'guns'; },
      guns(w, s) { if (s.domes.some(e => e.hp > 0)) return; s.ruin = 1; s.ph = 'ruin'; },
      ruin(w, s) { if (!haul(s, CHASER.wreck)) return; s.phase = 1; s.pod = floater(s, 'ghescap', 'D8A2', 140, 120, { face: -1 }); s.gen = unit(s, 'merc', s.camL + VW + 30, { face: -1, ally: 1, thru: 1, hard: 1, y: s.Y(s.camT + 90), pilot: mindPilot }); w.enemies.push(rouse(s, s.pod, 'A0D0'), cue(s, s.gen, 'A0E6')); say(s, 'wreck', 'ホセ：（通信）まさかここまでやるとは。しかし、あなたのバーニアのパワーも、もう限界でしょう', 16); T.act(s, { look: s.pod }); s.ph = 'pod'; },
      pod(w, s) { if (!quiet(s)) return; s.song = { no: '49' }; s.five = floater(s, 'ghfive', 'C308', -48, 64, { face: 1 }); w.enemies.push(cue(s, s.five, 'A112')); s.wait = CHASER.wait; s.ph = 'five'; },
      five(w, s) { if (s.wait-- > 0) return; if (!s.asked) { s.asked = 1; say(s, 'five', '近衛隊長：（通信）ナンバー5、ホセへ。ナンバー1の言葉を伝える。「無能者には死を！」', 24); T.act(s, { look: s.five }); return; } if (!quiet(s)) return; say(s, 'jose', 'ホセ：（通信）ノォォォォォーッ！！', 4); A.blastAdd(w, 'ghend', s.pod.x, s.pod.y); s.pod.hp = 0; s.ph = 'shot'; },
      shot(w, s) { if (!quiet(s)) return; s.phase = CHASER.step.five; say(s, 'join', '近衛隊長：（通信）それから、ジェノス君。ソサエティは君を歓迎する。ついてきたまえ', 8); T.act(s, { look: s.five }); s.ph = 'join'; },
      join(w, s) { if (!quiet(s)) return; s.phase = CHASER.step.last; s.ph = 'bye'; },
      bye(w, s) { if (s.gen.hp <= 0 && s.phase < CHASER.step.turn) s.phase = CHASER.step.turn; if (s.five.hp > 0 || !quiet(s)) return; say(s, 'end', 'ブレンダ：（通信）あの青いヴァンツァー……。やつは一体、何者なの？', 6); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 8-2（クスコ村）：村を右へ進み、家の前でグラントと戦う。グラントの耐久が尽きると、子供たちが家から駆けだして足もとを走り、アニタが止めに入る。段取りは表 $C7:7061（読・測。romtools/scratch/verify/ghvillage.py）
  //  view：画面の左端の始まりと、右の端で止まる所。posts：足場の下の砲台。come・seat：グラントが現れる・立ち止まる横。door：子供が出てくる戸口、kids・apart：人数と間の f、roam・idle・run：子供が走る範囲・止まる f・去る速さ、fall：段を降りる速さ、out：子供が去る横
  //  anita：アニタが現れる・話す・帰る横、talk：礼を言う間合い、pace：帰る速さ。子供とアニタは撃ち合いの的ではないので、弾は当たらない【案】
  const CUSCO = { view: [515, 3904], posts: [['stal2', 1136, 176], ['stal2', 1968, 336], ['stal2', 3008, 448], ['stal2', 3664, 368]], come: 4230, seat: 4093, hp: 3000, door: [4056, 350], kids: 4, apart: 33, roam: [3960, 4130], idle: [30, 200], run: 1.36, fall: 3, out: 3890, anita: [4180, 4128, 4200], talk: 48, pace: 1.3,
    step: { kids: 12, anita: 25, leave: 29 }, lines: { 0xA7DD: ['kids', 'アルベルト：危ない！手をひくんだ！　子供に弾が当たる！', 14], 0xA841: ['fire', 'グラント：そらそらそら！　くたばれっ！', 5] } };
  function kidStep(w, s, e) { const Q = CUSCO, [l, r] = Q.roam, [a, b] = Q.idle; if (!s.gone && arrived(s, e) && --e.idle < 0) { e.to = l + A.dice(w, r - l); e.idle = a + A.dice(w, b - a); } if (s.gone) Object.assign(e, { to: Q.out, pace: Q.run }); if (s.gone && arrived(s, e)) e.hp = 0; onFoot(w, s, e); }
  const onFoot = (w, s, e) => { strollStep(w, s, e); e.y = Math.max(A.groundAt(e.x, e.y) + MAN.h * PX, e.y - CUSCO.fall * PX); };   // 床に沿って歩く人。段の端から先では、下の床へ降りる
  const CUSCOS = { ph: 'road', van: null, lines: CUSCO.lines, step: CUSCO.step,
    first(w, s) { sight(s, CUSCO.view); say(s, 'start', 'アルベルト：リーダーを倒せば、やつらもおとなしくなるはずだ', 8); },
    goal: { road: ['村を東へ進む', CUSCO.seat], hold: '残った敵を退ける', come: '現れた機体と話す', grant: '現れた機体と話す', duel: ['グラントを倒す', (w, s) => s.grt], kids: '撃つのをやめ、子供たちから離れる', anita: '子供たちが逃げるのを待つ', stop: '子供たちが逃げるのを待つ', leave: 'アニタと話す', thanks: 'アニタと話す', go: 'アニタを見送る', end: 'アニタを見送る' },
    steps: {
      road(w, s) { const Q = CUSCO; posts(w, s, { posts: Q.posts, ahead: 242 }); waves(w, s); if (pan(s, Q.view[1])) s.ph = 'hold'; },
      hold(w, s) { if (waving(w) || !quiet(s)) return; const Q = CUSCO; s.grt = unit(s, 'grt', Q.come, { pad: { mx: -1, jump: false, ax: -Infinity }, step: null, hard: 1, face: -1 }); w.enemies.push(s.grt); s.song = { no: '09' }; s.ph = 'come'; },
      come(w, s) { const e = s.grt, Q = CUSCO; if (s.mx(e.w ? A.haltX(e.w.m) : e.x) > Q.seat) return; e.pad = stand; say(s, 'grant', 'グラント：これ以上、やらせはせんっ！', 18); T.act(s, { look: e }); s.ph = 'grant'; },
      grant(w, s) { if (!quiet(s)) return; bout(rouse(s, s.grt, 'A704'), CUSCO.hp, (w2, e) => { s.phase = CUSCO.step.kids; s.kids = []; s.wait = 0; cue(s, e, 'C6C6'); s.ph = 'kids'; }); s.ph = 'duel'; },
      duel() {},
      kids(w, s) { const Q = CUSCO; if (s.phase === Q.step.kids || s.wait-- > 0) return; if (s.kids.length < Q.kids) { const k = stroll(s, 'ghkid', ...Q.door, { step: kidStep, rest: null, idle: 0 }); s.kids.push(k); w.enemies.push(k); s.wait = Q.apart; return; } s.phase = Q.step.anita; s.ph = 'anita'; },
      anita(w, s) { const Q = CUSCO; if (s.phase === Q.step.anita || !quiet(s)) return; if (!s.anita) { s.anita = stroll(s, 'ghanita', Q.anita[0], s.my(ground(s, Q.anita[0], 380)) - MAN.h, { step: onFoot, to: Q.anita[1] }); w.enemies.push(s.anita); } if (!arrived(s, s.anita)) return; say(s, 'stop', 'アニタ：グラント、落ちつきなさい！　子供たちを殺す気なの？', 14); T.act(s, { look: s.anita }); s.gone = 1; s.ph = 'stop'; },
      stop(w, s) { if (!quiet(s)) return; s.phase = CUSCO.step.leave; s.ph = 'leave'; },
      leave(w, s) { const Q = CUSCO; if (s.mx(s.grt.x) < Q.come - 40 || !upTo(w, s, s.anita, Q.talk)) return; s.grt.hp = 0; say(s, 'thanks', 'アニタ：子供たちを守ってくれて、ありがとう……', 8); T.act(s, { look: s.anita }); s.ph = 'thanks'; },
      thanks(w, s) { if (!quiet(s)) return; const Q = CUSCO; Object.assign(s.anita, { to: Q.anita[2], pace: Q.pace }); s.ph = 'go'; },
      go(w, s) { if (!arrived(s, s.anita)) return; s.anita.hp = 0; say(s, 'end', 'アルベルト：いや……やつら、どうもただの人殺し集団ではないようだ……', 24); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 8-3（遺跡のゲリラの基地）：廃墟を右へ登り、グラントともう一度戦う。耐久が尽きると、アニタが駆けこんで止め、正体を話す。その途中で爆撃が来て、2 人は右へ退く。段取りは表 $C7:6BD7（読・測。romtools/scratch/verify/ghruins.py）
  //  view：画面の左端の始まりと、戦う所で止まる横。arena：戦いの間に画面の左端が動ける範囲。call：呼びかける横、clear：敵が湧かなくなる横、lair：グラントが待つ横
  //  anita：アニタが現れる所（画面の左の外 px）・話す横、dash・pace：駆けこむ・退く速さ。raid：爆弾が落ちる間 f・自機の先の横の範囲・流れる速さと落ちる速さ px/f・傷・重さ。爆撃は、話が終わるまで続く
  const INCA = { view: [515, 4064], arena: [4064, 4160], call: 1792, clear: 3584, lair: 4360, hp: 3000, anita: [-24, 4280], dash: 0.96, pace: 1, raid: { every: 16, over: [90, 250], v: [-1.8, -3], kg: 250 } };
  const INCAS = { ph: 'road', van: null,
    first(w, s) { sight(s, INCA.view); say(s, 'start', 'アルベルト：守りはかたいな。しかし、なんとしても突破しなければ', 6); },
    goal: { road: ['遺跡を東へ進む', INCA.lair], near: ['遺跡を東へ進む', INCA.lair], grant: '待っていた機体と話す', duel: ['グラントを倒す', (w, s) => s.grt], fell: 'グラントと話す', stop: '駆けこんできた女と話す', talk: 'アニタと話す', raid: '爆撃をしのぐ', leave: '2人の退却を見送る', end: '2人の退却を見送る' },
    steps: {
      road(w, s) { const Q = INCA; waves(w, s); if (!s.called && s.camL >= Q.call && quiet(s)) { s.called = 1; say(s, 'wait', 'アルベルト：まてっ！　おれは戦いにきたんじゃない！', 8); } if (s.camL < Q.clear) return; s.grt = unit(s, 'grt', Q.lair, { pad: stand, step: null, hard: 1, face: -1 }); w.enemies.push(s.grt); s.ph = 'near'; },
      near(w, s) { const Q = INCA; if (!pan(s, Q.view[1]) || !quiet(s)) return; sight(s, Q.arena); s.song = { no: '4A' }; say(s, 'grant', 'グラント：現れたな！　ホセに味方する傭兵め！', 18); T.act(s, { look: s.grt }); s.ph = 'grant'; },
      grant(w, s) { if (!quiet(s)) return; bout(rouse(s, s.grt, 'FE12'), INCA.hp, (w2, e) => { e.pad = stand; say(s, 'fell', 'グラント：負けたぜ……だがお前の言う事を聞くくらいなら、自爆してやる！', 8); T.act(s, { look: e }); s.ph = 'fell'; }); s.ph = 'duel'; },
      duel() {},
      fell(w, s) { if (!quiet(s)) return; const [x, to] = INCA.anita, at = s.camL + x; s.anita = stroll(s, 'ghanita', at, s.my(ground(s, at, 200)) - MAN.h, { step: onFoot, to, pace: INCA.dash }); w.enemies.push(s.anita); s.song = { no: '10' }; say(s, 'stop', 'アニタ：待って！', 4); s.ph = 'stop'; },
      stop(w, s) { if (!arrived(s, s.anita) || !quiet(s)) return; say(s, 'talk', 'アニタ：私たちはゲリラではありません。ガーディアンという組織の一員です', 30); T.act(s, { look: s.anita }); s.ph = 'talk'; },
      talk(w, s) { if (!quiet(s)) return; s.song = { no: '18' }; s.till = 0; say(s, 'raid', 'ブレンダ：まずいわ！　爆撃よ！', 16); s.ph = 'raid'; },
      raid(w, s) { const Q = INCA; if (--s.till < 0) { s.till = Q.raid.every; shell(w, s, Q.raid); } if (!quiet(s)) return; Object.assign(s.anita, { to: s.camL + VW + 24, pace: Q.pace }); s.grt.pad = eastward(1); s.ph = 'leave'; },
      leave(w, s) { if (!arrived(s, s.anita) || s.mx(s.grt.x) < s.camL + VW + 60) return; s.anita.hp = s.grt.hp = 0; say(s, 'end', 'アルベルト：ガーディアンか……彼らはいったい、何者なのだ？', 24); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 爆撃：見えない高さから落とされた爆弾が、画面の上から斜めに落ちてくる
  function shell(w, s, Q) { const [a, b] = Q.over; foeOut(w, s.X(s.mx(w.m.x) + a + A.dice(w, b - a)), s.Y(s.camT + 2), ...Q.v, harm('burst', 2), { ...BURST, art: 'ghdrop', by: null, grav: 1, life: 8, kg: Q.kg }); }
  // 面 8-4（ふもとの兵器工場）：石積みを右へ進むと、地面のふたの下から輸送艦が上がって飛び去る。兵の話を聞いて見つかり、湧く敵を倒し切ると終わる。段取りは表 $C7:71E8（読・測。romtools/scratch/verify/ghdepot.py）
  //  view：画面の左端の始まりと、艦を見る所・兵を見る所。arena：戦いの間に画面の左端が動ける範囲
  //  lift：艦の出る所と、昇る速さ px/f・昇りをゆるめる強さ px/f²・右へ加速し始める f・その強さ・消える横
  //  men：兵 2 人の横、suits：止まっている機体 2 つの横、run：兵が機体へ走る速さ px/f
  const DEPOT = { view: [515, 3360, 3664], arena: [2048, 4320], lift: { at: [3392, 640], up: 0.75, ease: 1 / 222, go: 245, acc: 1 / 40, out: 3880 }, men: [3800, 3816], suits: [3863, 3895], run: 1.3 };
  // 輸送艦：真上へ昇り、向きを変えずに右へ加速する。地面のふたの後ろに描く
  function liftStep(w, s, e) { const Q = DEPOT.lift, t = e.age = (e.age || 0) + 1, up = Math.min(Math.max(0, t - Q.go), Q.up / Q.ease), run = Math.max(0, t - Q.go); const x = Q.at[0] + Q.acc * run * run / 2; e.x = s.X(x); e.y = s.Y(Q.at[1] - Q.up * Math.min(t, Q.go + up) + Q.ease * up * up / 2); if (x > Q.out + 218) e.hp = 0; }
  const DEPOTS = { ph: 'road', van: null,
    first(w, s) { sight(s, DEPOT.view.slice(0, 2)); },
    goal: { road: ['隠された工場を探す', DEPOT.view[1] + 100], base: '施設を調べる', lift: '飛び立つ艦を見る', ship: '施設を調べる', walk: ['施設の奥を調べる', DEPOT.men[0]], guards: '兵の話を聞く', found: '敵に備える', fight: '守りの部隊を退ける', end: '工場を離れる' },
    steps: {
      road(w, s) { if (s.camL < DEPOT.view[1] - 1 || !quiet(s)) return; sight(s, [DEPOT.view[1], DEPOT.view[1]]); say(s, 'base', 'アルベルト：なんだ、この施設は？', 16); T.act(s); s.ph = 'base'; },
      base(w, s) { if (!quiet(s)) return; s.hauler = thing(s, 'ghlift', ...DEPOT.lift.at, { ally: 1, thru: 1, hb: [], behind: 1, face: 1, step: liftStep }); w.enemies.push(s.hauler); tremble(w); s.ph = 'lift'; },
      lift(w, s) { if (s.hauler.hp > 0) return; tremble(w, 0); say(s, 'ship', 'ブレンダ：あれは、コロンビアの反政府ゲリラが使っている空中艦だわ！', 14); T.act(s); s.ph = 'ship'; },
      ship(w, s) {
        const Q = DEPOT; if (!quiet(s)) return; sight(s, Q.view.slice(1));
        s.suits = Q.suits.map(x => unit(s, 'bru', x, { pad: stand, step: null, hard: 1, face: -1 })); s.men = Q.men.map((x, i) => stroll(s, 'ghsol', x, s.my(ground(s, x, 440)) - MAN.h, { step: onFoot, pace: Q.run, face: i ? -1 : 1 })); w.enemies.push(...s.suits, ...s.men); s.ph = 'walk';
      },
      walk(w, s) { if (s.camL < DEPOT.view[2] - 1) return; say(s, 'guards', '兵士：あいつら、ホセ様に利用されているとも知らずに……', 10); T.act(s, { look: s.men[0] }); s.ph = 'guards'; },
      guards(w, s) { if (!quiet(s)) return; for (const e of s.men) e.face = -1; say(s, 'found', '兵士：敵が侵入したぞ、とらえろっ！', 6); T.act(s, { look: s.men[0] }); s.ph = 'found'; },
      found(w, s) {
        const Q = DEPOT; if (!quiet(s)) return; if (!s.ran) { s.ran = 1; s.song = { no: '09' }; s.men.forEach((e, i) => { e.to = Q.suits[i]; }); return; }
        if (!s.men.every(e => arrived(s, e))) return; for (const e of s.men) e.hp = 0; for (const e of s.suits) rouse(s, e, 'B5A4'); sight(s, Q.arena); s.ph = 'fight';
      },
      fight(w, s) { if (!raided(w, s)) return; s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  const STAGE = { '4-3f': ESCORT43, '4-6': BULWARKS, '9-9': STORMS, '9-8': CARTS, '7-11': ALBIONS, '8-6': WINDS, '11-4': SPINES, '11-4b': HUBS, '11-4c': HEARTS, '11-4d': ESCAPES, '11-4e': DUELS, '11-3': UPPERS, '11-2': SPIRES, '11-1': ATLAS, '10-3a': COCKPITS, '10-3b': COCKPITB, '10-3c': THRONES, '10-2': ENGINES, '10-1': ESCORTS, '9-6': BAHIAS, '9-6b': BAHIAB, '9-6c': BAHIAC, '9-6d': BAHIAD, '9-6e': BAHIAE, '9-5': RIOS, '9-4': DATAS, '9-4b': DATAB, '9-4c': DATAC, '9-4d': DATAD, '9-4e': DATAE, '9-3': GALZAS, '9-2': AIRRAIDS, '9-1': RALLIES, '8-5': PURSUIT, '8-1b': RETURNS, '8-1c': WORKS, '8-1d': PRISONS, '8-1e': BELOWS, '8-4': DEPOTS, '8-3': INCAS, '8-2': CUSCOS, '8-1': MANORS, '7-12': CARRIER, '7-9a': SNOWS, '7-9b': REDFORT, '7-9c': TRAPPED, '7-9d': AEGIS, '7-8': SEABED, '7-7': SUBWAY, '7-6': FERRY, '7-5': BEACH, '7-4': VAULT, '7-3': FLOTILLA, '7-2': CONVOY, '7-1': PLATFORM, '6-7': CONFERENCE, '6-6': CAVE, '6-5': RAVINE, '6-4': VILLAGE, '6-3a': CAMP63, '6-3b': DEN, '6-3c': DEPTH, '6-2': CHASE, '6-1': CRASHED, '5-5a': ROOFS, '5-5b': HALLWAY, '5-4': BASE5S, '5-9': BYWAYS, '5-8': CAPITALS, '5-7': PALACES, '5-6': HOMECOMING, '4-8': CRUISER, '4-5a': SUMMIT, '4-5b': SHAFT, '4-5c': LASTGATE, '4-4': NAVAL, '4-3a': BOARD, '4-3b': HOLDS, '4-3c': WARD, '4-3d': LOCKUP, '4-3e': DECK, '4-2': DESERT, '3-7': BRIDGE, '3-6': MINES, '3-1': RADAR, '3-5': CITY, '3-3': LOST, '3-2': CHOPS, '1-1': PORT, '1-2': STREET, '1-3': HILLS, '1-4': BASE4, '1-5a': JAIL, '1-5b': JAILBREAK, '1-5c': OUT, '2-1': HEADQ, '2-4': OSTEN, '2-7': ELENE, '2-2': ALPEN, '2-8': FOREST, '2-3a': YARD, '2-3b': HALLS, '2-6a': DURA, '2-6b': CORE, '2-5a': VENT, '2-5b': MAZE, '2-5c': PLANT };

  // 画面の縦の限り（主記憶 $012C・$012E。実。romtools/scratch/verify/ghview.py：20 の面の全部）：左上は、上は 3、下は地図の高さ（256 の倍数）− 259 まで。上の限りの違う面は、面の係の欄 roof
  const RIM = 3;
  // 潜れる水（面のデータの欄 sea がある面）：機体の重さの lift 倍だけ軽くし、水の抵抗 drag（1 m あたり）で止める【案】。沈む速さの限り 1.75 px／f が原作と同じになる組。原作は噴射を使わずに泳ぐ（$C4:5256）が、ここでは噴射で動く
  const WATER = { lift: 0.75, drag: 0.0125, pic: 'ghsplash' };
  function init(w, id) { const Q = STAGE[id], g = w.carry.gate, at = g && g.to === id && Q.gates && Q.gates[g.n], d = { ...D[Q.map || id], ...Q.d, ...(Q.enter && { start: Q.enter(w) }), ...(at && { start: at }) }; A.setGame(w, 'g');
    const s = w.st = { name: id, tier: Q.tier ?? BR.level(id) /* 面の強さの段。原作に無い任務は、面の表に tier を書く。enter は、だれを連れて来たかで変わる始めの所 */, d, fg: d.fg, camL: 0, camT: 0, t: 0, msg: '', msgT: 0, clear: false, lost: false, ph: Q.ph, skin: null, skinTo: null, kill: downs };
    FL.ground(s, d, PX, { segs: Q.segs }); if (d.belt) s.belt(d.belt, -SHIP.v * VPF); CV.view(s, VW, VH); s.van = Q.van ? van(w, s, ...Q.van) : null; if (Q.floor) Q.floor(w, s); FL.start(w, d.start); s.lim[0] = Math.max(0, d.start[0] - 78); s.bound = [s.lim[0], s.W, 0, s.H]; s.lim[2] = Q.roof || RIM; s.lim[3] = Math.ceil(s.H / 256) * 256 - RIM - 256 + VH; w.sea = d.sea && { y: s.Y(d.sea.y), at: [[-Infinity, Infinity]], ...WATER }; cam(w);
    w.sight = e => { const x = s.mx(e.x) - s.camL, y = s.my(e.y) - s.camT; return x >= 0 && x < VW && y >= 0 && y < VH; };   // ホーミングが追うのは、画面の中の敵だけ（$C1:C447）
    return s; }
  function start(w) { const s = w.st; s.f = 0; boxes(w, s); STAGE[s.name].first(w, s); }
  const cam = w => { const s = w.st, m = w.m; CV.follow(s, m, [s.mx(m.x), s.my(A.origY(m))], s.auto || s.cruise ? { ...CV.EYE.g, x: null } : CV.EYE.g); };
  const RUN = CV.runner(A, 'g', { start: 71, pace: 3.3 });   // 勝手に進む画面（面 4-5 の出口。どちらも測）
  // ダッシュの体当たり（$C1:A8A1）：自機が from px／f 以上で敵の機体に近づいてぶつかると、はね返る。原作の「小さい相手は飛び、自機は止まる」「大きい相手（縦 tall px 以上）では自機がはね返り、傷 dmg を受ける」（$C1:A931。段ごとに 2 倍。段 2 の自機を盾の機体に 5 回当てて、どれも 32〔測〕）のうち、速さは重さの比から出る
  const SLAM = { from: 1.5, tall: 34, dmg: 8 };
  //  音と傷は、ぶつかるごとに 1 度（e.slam：前のぶつかりから、まだ離れていない）。原作の自機は 1 度ではね返って離れるが、重い相手を押し続けられる開発版では、触れている間ずっと傷つかないように
  function slams(w) { const m = w.m, fast = Math.abs(m.vx) >= SLAM.from * VPF;
    for (const e of w.enemies) { const Q = BR.foes[e.def]; if (!Q || !Q.slam || !e.w || e.ally || e.hp <= 0) continue; if (!A.meetMe(w, e.w.m)) { e.slam = false; continue; }
      if (!fast || !A.reboundMe(w, e.w.m) || e.slam) continue; e.slam = true; A.seOut(m, '67'); if (Q.tall >= SLAM.tall) A.hurt(w, SLAM.dmg); } }
  function tick(w) { const s = w.st; s.f++; s.mapStep(w); assign(w, s); if (s.sign) s.sign.hide = 1; slams(w); if (w.sea) for (const m of [w.m, ...w.enemies.filter(e => e.w).map(e => e.w.m)]) A.wetStep(w, m); FL.stepSkin(s); FL.gasStep(s); s.beltStep(1 / FPS); const Q = STAGE[s.name]; Q.steps[s.ph](w, s); if (Q.tick) Q.tick(w, s); if (s.van) drive(w, s, s.van); shards(w);
    for (const e of w.enemies) if (e.hp > 0) { e.t++; if (e.step) e.step(w, s, e); pose(s, e); } w.enemies = w.enemies.filter(e => e.hp > 0); }
  function step(w, dt) { const s = w.st; if (s.f === undefined) start(w); s.t += dt; T.step(s, dt); A.perFrame(s, dt, FPS, () => tick(w)); cam(w); }
  // 任務の目標（面の表 goal。段ごとに、文か [文か (w, s) から文を返す関数, 行く先]）：行く先は、面の横 px か、(w, s) から物を返す関数。向きと距離は共通の側（src/order.js の goal）が足す
  const aim = (w, s) => { const [text, to] = [].concat(STAGE[s.name].goal[s.ph] || ''); if (!text) return null; const p = typeof to === 'function' ? to(w, s) : to && { x: s.X(to) }; return { text: (typeof text === 'function' ? text(w, s) : text) + (s.ph === 'duel' && s.arc && s.arc.hp > 0 ? '　アークの耐久 ' + A.hpText(s.arc) : ''), ...(p && { to: { x: p.x, y: p.y } }) }; };
  // pos：原作の計器にある、湧く敵の残り（点の合計のうち、まだ倒していない割合）
  const hud = w => { const s = w.st; return { msg: T.shown(s), goal: aim(w, s), pos: s.quota === undefined ? '' : '　敵の残り ' + Math.ceil(100 * s.quota / BR.quota(s.name)) + '%' }; };   // 湧く敵の段に入るまでは、残りを出さない
  // 倒した機体から、乗っていた兵が降りて逃げる（読 $C4:1D3B・$C2:E44E、測）：定義の欄 crew の敵だけ、面の並び crews の面だけ。くじは 1/one。画面の中で倒れ、画面の敵が most より少ない時だけ。弾は当たらない（箱が空）。一騎打ち（bout）では降りない【案】
  const BAIL = { one: 8, most: 6, mind: 'B00E' };
  function bail(w, s, e) { if (!BR.foes[e.def].crew || !BR.crews.includes(s.name) || e.duel || A.dice(w, BAIL.one)) return; const x = s.mx(e.x), y = s.my(e.y); if (x < s.camL || x >= s.camL + VW || y < s.camT || w.enemies.filter(q => q.hp > 0 && q.def).length >= BAIL.most) return;
    w.enemies.push(man(s, x, y, 'cre', { mind: BAIL.mind, y: e.y + BR.foes[e.def].tall * PX, face: 1, thru: 1, hb: [] })); }
  const downs = (w, e) => { if (e.ally || !BR.foes[e.def]) return; w.carry.count++; bail(w, w.st, e); };   // 壊した敵の数（任務の終わりの画面）。原作の表にある敵だけを数え、箱や扉は入れない
  const tally = w => ({ rows: [['▼破壊した敵', w.carry.count + ' 機'], ['作戦時間', Math.floor(w.carry.clock / 60) + ' 分 ' + Math.floor(w.carry.clock % 60) + ' 秒']] });
  const api = { init, step, tally, input: (w, inp) => (w.st.low = !!inp.crouch, w.st.numb ? stand : RUN.keepUp(w.st, w, STAGE[w.st.name].input ? STAGE[w.st.name].input(w, w.st, inp) : inp)), cam, hud, PX, VW, VH, has: id => !!(D && D[STAGE[id].map || id]), aloft: id => STAGE[id].aloft, cast: id => STAGE[id].cast, saved: s => STAGE[s.name].saved ? STAGE[s.name].saved(s) : null, goal: (id, carry) => STAGE[id].saved ? !!carry.won[id] : null,   // aloft：噴射器で飛び続ける面。cast：自機がアルベルトでなく、いっしょに行く人が話で決まっている面（艦の仲間を選ばない）。map：ほかの面の地図を使う面（d：その上で変える欄）。saved：連れ帰った人数 [人, 居た人]。goal：その全員を連れ帰ったか（人を連れて帰る面だけ）
    STAGE, kit: { A, T, RD, PL, PX, FPS, say, unit, man, stroll, strollStep, quiet, nearest, sight, leadPilot, ground, turret, foeOut, PRONG, MAN, thing, mine, MINE } };   // 面を別のファイルから足す時に使う（src/ghcut.js・src/ghbase.js・src/ghradar.js・src/ghgate.js・src/ghfoot.js）
  if (node) { module.exports = api; require('./ghcut.js'); require('./ghbase.js'); require('./ghradar.js'); require('./ghgate.js'); require('./ghfoot.js'); require('./ghpair.js'); require('./ghlevel.js'); require('./ghtrace.js'); require('./ghfloat.js'); require('./ghfire.js'); require('./ghcheck.js'); require('./ghtide.js'); require('./ghice.js'); require('./ghlock.js'); require('./ghwire.js'); require('./ghping.js'); require('./ghload.js'); require('./ghfuel.js'); require('./ghflock.js'); require('./ghpulley.js'); require('./ghswap.js'); require('./ghwind.js'); require('./ghroad.js'); require('./ghsway.js'); require('./ghtrim.js'); require('./ghrelay.js'); require('./ghferry.js'); require('./ghkedge.js'); require('./ghbrake.js'); require('./ghcouple.js'); require('./ghsnow.js'); require('./ghballoon.js'); require('./ghberg.js'); require('./ghlevee.js'); require('./ghvalve.js'); require('./ghoil.js'); require('./ghsiphon.js'); require('./ghsalt.js'); require('./ghsoar.js'); require('./ghslip.js'); require('./ghgrid.js'); require('./ghgrain.js'); require('./ghshock.js'); require('./ghspill.js'); require('./ghword.js'); require('./ghwrap.js'); require('./ghash.js'); require('./ghdeco.js'); require('./ghmagnet.js'); require('./ghwell.js'); require('./ghboil.js'); require('./ghbend.js'); require('./ghclay.js'); require('./ghchart.js'); require('./ghtyre.js'); require('./ghford.js'); require('./ghswing.js'); require('./ghherd.js'); require('./ghrotor.js'); require('./ghlogs.js'); require('./ghsearch.js'); require('./ghlines.js'); require('./ghball.js'); require('./ghplank.js'); require('./ghfloe.js'); require('./ghpipe.js'); require('./ghunder.js'); require('./ghhike.js'); require('./ghstilt.js'); } return api;
})();
