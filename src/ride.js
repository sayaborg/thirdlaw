// 機体と人の乗り降り（docs/GUNHAZARD.md の「機体を降りた人」）。
// 体（機体か人。sim.js の m）と、それを動かす考え（自機は入力、ほかは操縦者 pilot）を分け、考えの側が持つ体を入れかえる。自機も仲間も同じ道を通る。
//  考えの側 host：自機は世界 w（体は w.m）、ほかは w.enemies の物 e（体は e.w.m）。
//  降りた機体：考えを持たない物（欄 hull）として、降りた所に残る。立つ・押される・撃たれるのは、ほかの機体と同じ物理。人が触れると乗る（原作と同じ）。乗っている人は、機体の体の欄 rider に居る。
const RIDE = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : SIM;
  const CAST = (node ? require('./data.js') : DATA).GHBRAIN.cast, { px: PX } = A.gameUnits('g');
  // 人の表：name 名前、pset 値の組、hp 耐久（作品の単位。原作の値）、arms 武器の一式を作る、pic 絵（コマの並びは fr。無ければ FR）、cells コマごとに別の絵の人の、絵の並び、foot 紙のまん中から足の裏まで px
  const CREW = {
    al: { name: 'アルベルト', pset: 'crew', hp: 220, arms: LV => A.ghArms(['pg' + LV]), pic: 'ghal', foot: 9 },
    bren: { name: 'ブレンダ', pset: 'crew', hp: 16, arms: LV => A.ghArms(['pg' + LV]), pic: 'ghbren', foot: 9, aim: 3 },
    mate: { name: '乗員', pset: 'crew', hp: 16, arms: () => null, pic: 'ghal', foot: 9 },   // 専用の絵の無い僚機の乗員。絵はアルベルトの物【仮】（原作は、脱出した後の姿を出さない）
    emil: { name: 'エミル', pset: 'crew', hp: 16, arms: () => null, pic: 'ghsol', foot: 9 },
    ruven: { name: 'ルヴェン', pset: 'crew', hp: 16, arms: () => null, pic: 'ghruv', foot: 9 },
    anita: { name: 'アニタ', pset: 'crew', hp: 16, arms: () => null, pic: 'ghanita', foot: 9 },
    kurtz: { name: 'カーツ', pset: 'crew', hp: 16, arms: () => null, cells: Array.from({ length: 6 }, (_, n) => ({ pic: 'v14man' + n })), foot: 8, fr: { stand: 0, walk: 0, walks: 6, crouch: 3, up: 4, fall: 4, aim: 0, airAim: 4 } } };   // 絵はヴァルケンの場面 14 の走る人
  CREW.giuza = { ...CREW.kurtz, name: 'ジウザリー' };   // 絵は、ほかの作品の走る人の物【仮】
  CREW.chief = { ...CREW.kurtz, name: '隊長' };
  const TREAD = { kick: '', land: 'g:5c', min: 0.1 };   // 人の足まわりの音（機体の表の代わり）：跳ぶ時は無く、着く時だけ（測。原作のガンハザードの人）。人の音の無い作品でも同じ
  const PILOT = { g: 'al' };   // 面の作品 → 自機から降りる人。行の無い作品では降りられない（人の絵がまだ無い）
  // 原作の人の姿の表（gunhazardbrain.js の cast）を持つ絵は、立つ・歩く・構える（人の表の aim。銃を持つ人だけ）の絵をそこから引く。跳ぶ・しゃがむ絵は原作にも無い
  for (const C of Object.values(CREW)) { const L = CAST[C.pic]; if (L) { const stand = L.idle[0][0], aim = C.aim ?? stand; C.fr = { stand, walk: L.walk, pace: L.pace * PX, crouch: stand, up: stand, fall: stand, aim, airAim: aim }; } }
  const FR = { stand: 0, walk: 1, walks: 4, crouch: 5, up: 6, fall: 7, aim: 8, airAim: 9 }, STRIDE = 0.55, HOLD = 0.35;   // STRIDE：歩く絵 1 コマで進む長さ m（原作の 8 f × 0.469 px）。HOLD：撃ったあと構えている秒【案】

  const bodyOf = host => (host.w ? host.w.m : host.m);
  // 考えの側に体を渡す。耐久は、自機の体は J、ほかの物は作品の単位で持つ（sim.js の loseJ・enDmg）。噴射の燃料に限りがあるのは自機だけ
  function give(w, host, m) {
    if (!host.w) { w.m = m; w.sides = w.sideS = null; m.P.fuelT = A.PSETS[m.pset].fuelT; return; }
    host.w.m = m; host.pset = m.pset; host.hp = m.hp / w.enJ; host.hp0 = m.hpMax / w.enJ; m.P.fuelT = Infinity;
  }
  const keepHp = (w, host) => { if (host.w) host.w.m.hp = host.hp * w.enJ; };
  const gunLv = m => (m.wv.kit === 'g' ? A.ghWpn(m.wv.slots[0])[1] + 1 : 1);   // 機体の主武器の段（ほかの作品の機体に段は無い）
  // 人の体を 1 つ作る。lv：銃の段。機体から降りる人は、その機体の主武器の段【案】（原作は、人の銃も店で段を選んで買う）
  function crew(w, key, lv = 1) { const Q = CREW[key], m = A.newWorld(A.PSETS[Q.pset]).m; m.pset = Q.pset; m.crew = key; m.tread = TREAD; m.wv = Q.arms(lv); m.hp = m.hpMax = Q.hp * w.dmgJ; return m; }
  // 体 m を、考えの側になる物として世界に置く
  function thing(w, m, o) { const e = { type: 'body', ly: 1, ext: true, ally: 1, t: 0, vx: 0, vy: 0, w: A.suitWorld(w, m), ...o }; give(w, e, m); sync(e); w.enemies.push(e); return e; }
  const sync = e => { const m = e.w.m; e.x = m.x + m.P.hip[0]; e.y = A.footAt(m); e.face = m.facing; };
  // 機体を 1 つ作り、考えの側になる物として、足もとが床 (x, y) に来るように置く。mech・Q：機体の表 MECHS（game.js）の名前と行、arms 武器の一式
  const mech = (w, name, Q, arms, x, y, o) => { const m = A.newWorld(A.PSETS[Q.pset]).m; Object.assign(m, { mech: name, pset: Q.pset, wv: arms, hp: Q.hp * w.dmgJ, hpMax: Q.hp * w.dmgJ }); A.placeBody(m, x, y); return thing(w, m, o); };
  // 考えを持たない機体：向きも姿勢も変えずに立つ
  const still = (w, e, m) => ({ mx: 0, jump: false, ax: m.x + m.facing * 10, ay: m.y });
  const hull = (w, m) => thing(w, m, { hull: 1, pilot: still });
  // 人を、足もとが床 (x, y) に来るように置く
  const member = (w, key, x, y, o) => { const m = crew(w, key); A.placeBody(m, x, y); return thing(w, m, { pset: m.pset, ...o }); };


  const canAlight = (w, host = w) => { const m = bodyOf(host); return !m.crew && !!(m.rider || PILOT[w.game]) && A.getG() > 0 && !w.fly && A.firm(m); };
  const alight = (w, host = w) => (canAlight(w, host) ? out(w, host) : null);
  function out(w, host) {
    keepHp(w, host); const mech = bodyOf(host), man = mech.rider || crew(w, PILOT[w.game], gunLv(mech)); mech.rider = null;
    A.placeBody(man, mech.x, A.footAt(mech)); man.facing = man.lf = mech.facing; man.aim = mech.facing > 0 ? 0 : Math.PI; man.ev = [];
    give(w, host, man); const e = hull(w, mech); e.near = host; return e;   // near：降りた人が、まだ機体の前に居る（離れるまで、触れても乗らない）
  }
  // 自機が、人の姿で面を始める。at：機体を置いておく床の点 [x, y]。無ければ、機体はこの面に無い（w.away。耐久だけを次の面へ持ち越す）
  function afoot(w, at) {
    const e = out(w, w); if (!at) { w.away = w.enemies.splice(w.enemies.indexOf(e), 1)[0]; return null; }
    A.placeBody(e.w.m, ...at); sync(e); return e;
  }
  function board(w, host, e) {
    keepHp(w, host); keepHp(w, e); const man = bodyOf(host), mech = e.w.m; mech.rider = man; mech.ev = [];
    w.enemies.splice(w.enemies.indexOf(e), 1); give(w, host, mech);
  }
  // 2 つの考えの側で、体を入れかえる（機体の中の人が動くのではなく、どちらを動かすかが替わる）
  function swap(w, host) { keepHp(w, host); const a = bodyOf(w), b = bodyOf(host); b.ev = []; give(w, host, a); give(w, w, b); sync(host); }
  // 触れているか：胴の箱を足の裏まで延ばした四角で見る（人の頭は、機体の胴に届かない）
  const tall = m => { const [x0, y0, x1, y1] = A.bodyBox(m, m.P); return [x0, Math.min(y0, A.footAt(m)), x1, y1]; };
  const over = (a, b) => { const p = tall(a), q = tall(b); return p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3]; };
  // 考えの側 1 つの、1 拍の乗り降り。want：降りたいか
  function turn(w, host, want) {
    const m = bodyOf(host); if (!m.crew) return want ? !!alight(w, host) : false;
    for (const e of w.enemies) { if (!e.hull || e === host || !(e.hp > 0)) continue; const on = over(m, e.w.m); if (e.near === host) { if (!on) e.near = null; continue; } if (on && !m.fallen) { board(w, host, e); return true; } }
    return false;
  }
  function step(w, inp) {
    if (w.m.hp > 0 && turn(w, w, inp.ride)) w.m.ev.push(['ride']);
    for (const e of w.enemies.slice()) if (e.rides && e.hp > 0 && e.w) turn(w, e, e.alight);   // rides：自分で乗り降りする物。alight：降りたい（操縦者が書く）
  }
  // 面をまたいで持ち越す耐久の割合：降りたまま面が終われば、置いてきた機体の分
  const hpRate = w => { if (!w.m.crew) return w.m.hp / w.m.hpMax; const e = w.enemies.find(q => q.hull && q.hp > 0) || w.away; return e ? e.hp / e.hp0 : 1; };
  // 人の絵のコマ：動きから選ぶ
  function frameOf(m) {   // ready：撃たずに構えて見張っている
    const F = CREW[m.crew].fr || FR, s = m.wv && m.wv.ws[m.wv.use], aim = !!s && (m.ready || s.shot && s.cd > -HOLD), P = m.P;
    if (A.inAir(m)) return aim ? F.airAim : m.vy > 0 || m.boost ? F.up : F.fall;
    if (Math.abs(m.vx) > 0.4) { const L = F.walk, n = F.walks || L.length, i = ((Math.floor(m.x * m.facing / (F.pace || STRIDE)) % n) + n) % n; return F.walks ? L + i : L[i]; }
    if (m.y - A.footAt(m) < (P.hStand + P.hCrouch) / 2 - P.hip[1]) return F.crouch;
    return aim ? F.aim : F.stand;
  }
  const api = { gunLv, CREW, PILOT, still, crew, member, mech, hull, alight, afoot, board, swap, canAlight, firm: A.firm, step, hpRate, frameOf };
  if (node) module.exports = api; return api;
})();
