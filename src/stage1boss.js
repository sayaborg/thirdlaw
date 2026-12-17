// ステージ1 の最後の敵（原作の種類 16）。規則と数値は docs/HANDOFF.md 5 章「最後の敵」（実測）から。
//  世界 (5504, 549) に出て、上へ昇り続ける。2 段階：耐久力 1000・昇る速さ 0.109 px/f → 尽きると耐久力 1000 に戻り、付属物が外れて 0.156 px/f。
//  砲台 2 基（耐久力 72。処理 $82:A019）：表 GUN。〔訂正 試作 277〕前は「本体の中心から ±64 px。横は動かず、自機の高さへ上下（最大 3 px/f）、本体の縦 −50〜＋40」。240 フレーム周期で 2 発（32 フレーム間隔）。弾は威力 14、2.5 px/f。
//  世界 y 77 まで昇りきると失敗。2 段階目が尽きると成功。
// 座標はステージ1 の試作と同じ：X = (x − 968 − px0) × 0.15、Y = (py0 − y) × 0.15。
const S1B = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { rnd, perFrame, gameUnits, clamp };
  const VM = node ? require('./vmove.js') : VMOVE;   // 原作の共通の動き（src/vmove.js）
  const T = node ? require('./talk.js') : TALK;   // 会話の係（src/talk.js）
  const ST = node ? require('./stage1.js').STAGE1 : STAGE1;
  const { px: PX, fps: FPS, vpf: VPF } = A.gameUnits('v');   // 換算は作品の単位の表から（sim.js の gameUnits）
  const X = x => (x - 968 - ST.px0) * PX, Y = y => (ST.py0 - y) * PX;
  const mxOf = x => x / PX + 968 + ST.px0, myOf = y => ST.py0 - y / PX;   // m → 原作の地図の px（X・Y の逆）
  // 砲台（検証 104・106 章。プ＋実 2260/2267 f）：目標は画面の横 x[0]／x[1]、縦は ＋12（0〜cyc−1 をくり返す）が at のどれかの f に y[0]＋(乱数 & y[1])（240 f に 3 回。検証 107 章：比べるのは足す前、0 に戻すのは比べたあと）。動きは E70F（表 $83:932A、上限なし）。
  //  画面は戦いの間ほぼ動かず、左上が地図の scr（実 st_boss_real。本体に合わせて送らない）。本体が尽きたら目標の縦を毎 f up ずつ上げて上へ去り、世界の外の箱（$83:9660）で消える。
  //  砲台が壊れたら（耐久が負）$82:A0AB：目標の縦 fall へ寄せる式（E6AF）で上へ去る【推定：横の目標は前のまま】。＋12 の出たときの値は読んでいない【推定 0】（実の状態の f0 は $11）
  const GUN = { scr: [5376, 396], x: [64, 192], y: [64, 127], cyc: 240, at: [32, 128, 160], up: 3, fall: -128 };
  const TRIG = 5360, TOP = 77;                   // 自機がマップ x 5360 を超えたら出す（原作は配置表 x 5488 がカメラに入ったとき。仮）／昇りきる高さ
  // 時間で円盤を出す仕掛け（種類 02。ヴァルケン解析 82 の 4.1・84 の 11 章。プ＋実）：仕掛けが画面の枠（表 $83:9660：画面に対して x −48〜303、y −32〜271）の中にいる間だけ毎フレーム数え、
  //  32768 フレーム目（台本 $83:97DC の時刻 32767 を数えがこえた時）に円盤（種類 18）を画面の左の外 x −16、画面の上から 64＋(乱数 & 127) px に出して、数えを 0 に戻す（くり返す）。枠から出ると仕掛けは消え、地図から出直すと数えは 0 から。
  //  画面の位置は、試作には画面が無いので会話の表と同じく自機の原作の位置から取る（横 − 128・縦 − 112：画面のまん中【推定】）
  const SAUCER = { kind: 0x02, at: 32767, win: [-48, 304, -32, 272], pos: [-16, 64, 127] };
  const scr = w => [w.m.x / PX + 968 + ST.px0 - 128, ST.py0 - w.m.y / PX - 112];   // 画面の左上（原作の地図の px）
  function timers(w) { const s = w.st, [L, T] = scr(w), q = SAUCER.win;
    for (const c of s.tm) { const x = c.o[1] - L, y = c.o[2] - T; if (x < q[0] || x >= q[1] || y < q[2] || y >= q[3]) { c.n = 0; continue; }
      if (++c.n > SAUCER.at) { c.n = 0; const p = SAUCER.pos; w.enemies.push({ type: 'saucer', x: X(L + p[0]), y: Y(T + p[1] + Math.floor(A.rnd(s) * (p[2] + 1))), hp: 1 }); } } }
  function init(w) { w.st = { on: false, boss: null, guns: [], t: 0, acc: 0, msg: '', msgT: 0, clear: false, lost: false, seed: 1, tm: ST.objs.filter(o => o[0] === SAUCER.kind).map(o => ({ o, n: 0 })) }; }
  // id（結果の画面から続く会話の番地。解析 49）があり原作の文がある版なら、原作の文を頁ごとに（頁の時間は会話の係 src/talk.js）
  const say = (s, t, sec, id) => T.say(s, 'v', t, sec, id);
  // 原作の会話の表（解析 47）：場面 0 の表 $96C8 は画面の横（$19CC）で比べる。試作には画面の位置が無いので、自機の原作の横 − 128（画面のまん中）を使う【推定】。原作の文がある版だけ
  //  ゲームの始めの語り $85:820F（解析 20 の並びの先頭。解析 50）を、ステージの始めの説明（題と説明。表 $81:C1E2。解析 48）の前に
  const dlgTick = (s, w) => { T.brief(s, 'v', ['820F', '838F', '839E', '8835', '8824']); T.lists(s, 'v', T.listsOf('v', 0), { camX: w.m.x / PX + 968 + ST.px0 - 128 }); };

  function spawn(w) {
    const s = w.st, b = { ext: 1, type: 'boss1', hp: 1000, hp0: 1000, hr: [40 * PX, 50 * PX], x: X(5504), y: Y(549), ph: 1, fr: 0, art: 's1boss', t: 0, vx: 0, vy: 0 };
    s.boss = b; w.enemies.push(b);
    for (const side of [-1, 1]) { const g = { side, ext: 1, type: 'gun1', hp: 72, hp0: 72, hr: [8 * PX, 16 * PX], x: b.x + side * 64 * PX, y: b.y, art: 's1bossGun', t: side > 0 ? 120 : 0, vx: 0, vy: 0, vxp: 0, vyp: 0, c: 0, tx: GUN.scr[0] + GUN.x[side > 0 ? 1 : 0], ty: myOf(b.y) }; s.guns.push(g); w.enemies.push(g); }
    s.on = true; say(s, '（通信）敵艦の艦首に大きな反応', 3);
  }
  function guns(w) { const s = w.st, Q = GUN, gone = !s.boss;
    for (const g of s.guns) { const x = mxOf(g.x), y = myOf(g.y);
      if (g.hp <= 0 && !g.fall) { g.fall = 1; g.inv = 1; g.hp = 1; }   // 壊れたあとは上へ去る（撃たない）
      if (g.fall) { g.ty = Q.scr[1] + Q.fall; g.vxp = VM.seekAxis(g.vxp, g.tx - x); g.vyp = VM.seekAxis(g.vyp, g.ty - y); }
      else { if (gone) g.ty -= Q.up; else if (Q.at.includes(g.c)) g.ty = Q.scr[1] + Q.y[0] + (Math.floor(A.rnd(s) * 256) & Q.y[1]); g.c = (g.c + 1) % Q.cyc; VM.tow2(g, x, y, g.tx, g.ty, VM.TOW['932A']); }
      g.x = X(x + g.vxp); g.y = Y(y + g.vyp);
      const bx = x - Q.scr[0], by = y - Q.scr[1], q = VM.BOX9660; if (bx < q[0] || bx > q[1] || by < q[2] || by > q[3]) g.out = 1; }
    if (s.guns.some(g => g.out)) { w.enemies = w.enemies.filter(e => !(e.type === 'gun1' && e.out)); s.guns = s.guns.filter(g => !g.out); } }
  function tick(w) {
    const s = w.st, m = w.m;
    timers(w);
    if (!s.on) { if (m.x > X(TRIG) && !s.clear) spawn(w); return; }
    guns(w);
    const b = s.boss; if (!b || s.clear || s.lost) return;
    b.t++;
    if (b.hp <= 0) {
      if (b.ph === 1) { b.ph = 2; b.hp = b.hp0 = 1000; b.fr = 1; m.ev.push(['boom', b.x, b.y - 30 * PX]); m.ev.push(['boom', b.x - 2, b.y - 40 * PX]); m.ev.push(['boom', b.x + 2, b.y - 40 * PX]); }
      else { s.clear = true; say(s, 'MISSION COMPLETE', 1e9, ['8A90', '8A9F']); for (let k = 0; k < 8; k++) m.ev.push(['boom', b.x, b.y, 10, 12]); w.enemies = w.enemies.filter(e => e !== b); s.boss = null; return; }   // 砲台は残って上へ去る（guns）
    }
    b.y += (b.ph === 1 ? 0.109 : 0.156) * VPF / FPS;
    for (const g of s.guns) { if (g.fall) continue; g.t++; const c = g.t % 240; if (c === 0 || c === 32) { const dx = m.x - g.x, dy = m.y - g.y, L = Math.hypot(dx, dy) || 1; w.shots.push({ x: g.x + dx / L * 1.2, y: g.y + dy / L * 1.2, vx: dx / L * 2.5 * VPF, vy: dy / L * 2.5 * VPF, life: 6, big: 1, own: 0, dmg: 14, art: 'shotShell' }); } }
    if (b.y > Y(TOP) && !s.lost) { s.lost = '最後の敵が昇りきった'; say(s, 'MISSION FAILED', 1e9, '8AB0'); }
  }
  function step(w, dt) { const s = w.st; T.step(s, dt); dlgTick(s, w); A.perFrame(s, dt, FPS, () => tick(w)); }
  // 画面の表示（page.html が出す。msg：言葉、pos：位置の欄に足す文）
  const hud = w => { const s = w.st; return { msg: s.msgT > 0 ? s.msg : '', pos: s.boss ? '　最後の敵 ' + Math.max(0, s.boss.hp) + '/1000（' + s.boss.ph + ' 段目）' : '' }; };
  const api = { init, step, hud, X, Y, SAUCER };
  if (node) module.exports = api;
  return api;
})();
