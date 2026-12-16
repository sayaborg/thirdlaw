// ヴァルケンの残りの場面（4〜17）。場面 4〜17 のすべてに進行が入っている（試作 58〜61。下の SCN[4]〜SCN[17]）。原作の値を確かめていない所は、各場面の頭の【仮】に書いた。
// データは VSCENES（assets/original/vscenes.js）。座標はステージ3 と同じ：X = x × PXM、Y = (H − y) × PXM。
// 敵と物の欄の名前（全部の場面で同じ。stage3.js・leynos.js も同じ）：ph＝段（原作の処理が替える状態・台本の何番目）、t＝フレームの数え（上へ数えるか、待ちを下へ数える）、age＝出てからのフレーム数（物理の機体は t を stepSuit が秒で使うので、こちらを使う。弾の age と同じ）、cd＝次に撃つまでの待ち。
const VS = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { P, G0, setSolids, setGravity, groundAt, solidAt, clamp, gameUnits, keepInside, setGame, fullHp, hurt, hpN, impulse };
  const T = node ? require('./talk.js') : TALK;   // 会話の係（src/talk.js）
  const ST3 = node ? require('./stage3.js') : S3;   // ステージ3 と歩兵の動き（infStep）を共にする
  const D = node ? require('../assets/original/vscenes.js').VSCENES : (typeof VSCENES !== 'undefined' ? VSCENES : null);
  const { px: PX, fps: FPS, vpf: VPF } = A.gameUnits('v'), MAG = 9.8;   // 換算は作品の単位の表から（sim.js の gameUnits）。レイノス2 の任務も同じ値（GAME_U.l2.px ＝ PXM）。作品ごとのファイルに分けたら、レイノス2 は gameUnits('l2')   // 磁石の靴：ステージ3 の外と同じ強さ（ユーザーの決定）
  function init(w, n) {
    A.setGame(w, n >= 21 ? 'l2' : 'v');   // 場面 4〜17 はヴァルケン、21〜27 はレイノス2 の任務
    const d = D[n], H = d.H, W = d.W, s = w.vs = { n, d, H, W, camL: 0, camT: 0, t: 0, f: 0, name: d.name, msg: '', msgT: 0, dyn: [], gone: [], seed: 4649, next: null };
    if (n >= 21) w.hurtK = l2hurt(s);   // レイノス2：受ける傷の倍率は自機の動きの状態で（L2HURT）
    s.X = x => x * PX; s.Y = y => (H - y) * PX; s.mx = x => x / PX; s.my = y => H - y / PX;
    const E = 64; // 地図の端は壁（ステージ3 と同じ）
    s.terrain = rects => { s.cur = rects; s.stat = rects.map(r => r.length > 5 ? [r[0] * PX, r[2] * PX, (H - Math.min(r[5], r[6])) * PX, (H - r[3]) * PX, 0, (H - r[5]) * PX, (H - r[6]) * PX]
      : [r[0] * PX, r[2] * PX, (H - r[1]) * PX, (H - r[3]) * PX, r[4] || 0]);
      const W = s.W; s.stat.push([-E * PX, 0, (H + E) * PX, -E * PX, 0], [W * PX, (W + E) * PX, (H + E) * PX, -E * PX, 0], [-E * PX, (W + E) * PX, (H + E) * PX, H * PX, 0], [-E * PX, (W + E) * PX, 0, -E * PX, 0]); };
    // 地図の並べ方（解析 76）：区切り [元の横 a, 元の横 b, 置く横 o] の並び。地図の a〜b を横 o から置く。当たりも絵（page.html）も同じ並びを使う。
    // 初めは地図 1 枚をそのまま（[[0, W, 0]]）。原作が地図をくり返して使う所（場面 9 の画面が進む区間）は、場面がこの並びを伸ばす
    s.layout = segs => { s.segs = segs; s.W = Math.max(...segs.map(q => q[2] + q[1] - q[0])); const out = [];
      for (const [a, b, o] of segs) for (const r of d.rects) { if (r[2] <= a || r[0] >= b) continue; const k = o - a;
        if (r.length > 5) { if (r[0] >= a && r[2] <= b) out.push([r[0] + k, r[1], r[2] + k, r[3], r[4], r[5], r[6]]); continue; }   // 坂は区切りをまたがない物だけ
        out.push([Math.max(r[0], a) + k, r[1], Math.min(r[2], b) + k, r[3], r[4]]); }
      s.terrain(out); };
    s.layout([[0, W, 0]]);
    // 地図の一部を空きにする（原作が地図のブロックを書きかえる所。地図の座標の四角 x0〜x1・y0〜y1。重なる坂は落とす。レイノスの s.carve と同じ作り）
    s.carve = (x0, y0, x1, y1) => { const out = []; for (const r of s.cur) { if (r[2] <= x0 || r[0] >= x1 || r[3] <= y0 || r[1] >= y1) { out.push(r); continue; } if (r.length > 5) continue;
        if (r[1] < y0) out.push([r[0], r[1], r[2], y0, r[4]]); if (r[3] > y1) out.push([r[0], y1, r[2], r[3], r[4]]); const ya = Math.max(r[1], y0), yb = Math.min(r[3], y1);
        if (r[0] < x0) out.push([r[0], ya, x0, yb, r[4]]); if (r[2] > x1) out.push([x1, ya, r[2], yb, r[4]]); } s.terrain(out); s.solids(); };
    A.setSolids(s.stat);
    s.solids = () => A.setSolids(s.stat.concat(s.dyn));   // 動く当たり（壊すと消える物）を足して渡し直す
    const m = w.m; w.enemies = []; w.shots = []; w.items = []; w.refVx = 0; w.refVy = 0;
    if (d.zeroG) { A.setGravity(0); w.aMag = MAG; } else w.aMag = 0;
    // 開始の位置：記録したときの自機の位置。そこが壁の中なら、上へずらして空いている所に置く。重力のある場面は、その下の地面に立たせる
    let x = s.X(A.clamp(d.start[0], 32, W - 32)), y = s.Y(A.clamp(d.start[1], 32, H - 32)), k = 0;
    while (A.solidAt(x, y) && k++ < 200) y += 16 * PX;
    const stand = m.y;                       // newWorld が置いた立ち姿の重心の高さ
    const g = A.groundAt(x, y), ny = d.zeroG || g < -1e8 ? y : g + stand, dx = x - m.x, dy = ny - m.y;
    m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; if (d.zeroG) { f.st = 'AIR'; f.mass = false; } }
    if (SCN[n]) { SCN[n].start(s, w); s.solids(); }
    cam(w, true); return s;
  }
  function cam(w, snap) { // ステージ3 と同じ送り方：右向きなら自機が画面の横 80、左向きなら 176。縦は 144（仮）
    const s = w.vs, m = w.m, px = s.mx(m.x), py = s.my(m.y), k = snap ? 1e9 : 1;
    const lo = s.limL || 0, hi = Math.max(lo, s.limR != null ? s.limR : Math.max(0, s.W - 256)), tL = A.clamp(px - (m.facing > 0 ? 80 : 176), lo, hi), tT = A.clamp(py - 144, 0, Math.max(0, s.H - 224));
    const vx = (Math.abs(m.vx) / PX + 90) / FPS * k, vy = (Math.abs(m.vy) / PX + 90) / FPS * k;
    if (!s.auto) s.camL += A.clamp(tL - s.camL, -vx, vx); s.camT += A.clamp(tT - s.camT, -vy, vy);   // 勝手に進む画面（場面 16）では、横は場面が決める
  }
  // 会話の文：id（バンク $85 の会話の番地）を渡すと、原作の絵の版では原作の文（VKTEXT。tools/build.py が入れる）を、話す人ごとの頁で出す（頁の時間は会話の係 src/talk.js）。無い版と試験では、こちらで書いた短い文 t。
  //  【案】原作は文が出ている間ゲームが止まり、ボタンで送る。ここでは止めない（レイノスと同じ）
  // 場面ごとの会話の表（原作 $83:96C8〜。$84:A29F が受けとり、比べる値が次の組の値に届くたびに 1 つ出す。解析 47）。原作の文がある版だけで出す（こちらで書いた文は無いので）
  //  比べる値：clock＝場面の時計（$19C2。試作は場面の始めからのフレーム数【推定】）、camX・camY＝画面の位置（$19CC・$19CE。地図の px）
  // ステージの始めの説明（題と説明の 2 つの会話。表 $81:C1E2 の順。解析 48）。原作は説明の画面で止まる。【案】ここでは最初の場面の始めに文として出す
  const BRIEF = { 5: ['856C', '8579'], 7: ['85F1', '8600'], 9: ['86A3', '86B4'], 12: ['8746', '8754'] };
  const dlgTick = s => { if (BRIEF[s.n] && s.f >= 2) T.brief(s, 'v', BRIEF[s.n]); T.lists(s, 'v', s.d.dlg, { clock: s.f, camX: s.camL, camY: s.camT }); };
  const say = (s, t, sec, id) => T.say(s, 'v', t, sec, id);
  const rnd = s => { s.seed = (s.seed * 1103515245 + 12345) & 0x7fffffff; return s.seed / 0x7fffffff; };
  // 配置の物が出る条件（$84:D631〜D706。解析 56 の 6 章）：画面のまわりの幅 32 px の帯（外の四角 横 −48〜303・縦 −48〜271 の中で、内の四角 横 −16〜271・縦 −16〜239 の外）に入ったとき。画面の中に最初からある物は出ない
  // 勝手に進む画面（場面 9・16。原作はどちらも画面が毎フレーム 5 px 進み、自機はダッシュに書きかえられて走りつづける：$82:A7D9。解析 36・57・76）。
  // 速さは、原作の 5 px／f（42 m/s）ではなく、自機の歩きの最高速（値の組の vWalk）にする。原作の速さは試作の脚の約 3 倍で、引きずると脚が地面に埋まって動けなくなった（解析 76 の 5 章）。ユーザーの決定（2026-12-16）
  // 【案】力を足さないために、画面の左から 100 px の所に、画面といっしょに進む見えない壁を置き、自機はそれに押されて進む（ふれて押されるだけ）。on が偽になると壁を外す
  // 進み始めるときは、自機が壁より前（壁の右 32 px 以上）に来るよう画面を置く（壁の中に自機を置かない）
  const WALL = 100;
  const autoScroll = (s, on, m, k) => { if (on) { if (!s.auto) s.camL = Math.min(s.camL, s.mx(m.x) - WALL - 32); const v = (k == null ? 1 : k) * A.P.vWalk / PX / FPS; /* k：速さの割合（場面 9 の止まりぎわ） */ s.auto = 1; s.camL += v; if (s.push) s.dyn = s.dyn.filter(r => r !== s.push); s.push = null;
      if (s.mx(m.x) >= s.camL + WALL - 2 * v) { s.push = [s.X(s.camL - 200), s.X(s.camL + WALL), s.Y(0), s.Y(s.H), 0]; s.dyn.push(s.push); } s.solids(); }   // 自機が壁より後ろに残ったら（引っかかって置いていかれたら）、壁は自機をすりぬけて先へ行く（ユーザーの決定 2026-12-02）
    else if (s.auto) { s.auto = 0; s.dyn = s.dyn.filter(r => r !== s.push); s.push = null; s.solids(); } };
  // 走りつづける（原作は立った状態をダッシュに書きかえる。$82:A7D9。解析 36）：画面が進む間は、右を押し続けているのと同じにする。跳ぶことはできる。物理は自機と同じ
  const runOn = (s, w, inp) => s.auto && w.m.hp > 0 ? Object.assign({}, inp, { mx: 1 }) : inp;
  const band = (s, o) => { const x = o.x - s.camL, y = o.y - s.camT; return x >= -48 && x < 304 && y >= -48 && y < 272 && !(x >= -16 && x < 272 && y >= -16 && y < 240); };
  // 種類 0E：アイテムの箱（ひな形 $83:CDBE、処理 $82:E0BE。ステージ1 と同じ。解析 43）。壊すと中身が出る（中身は配置の副番号のとおり。$82:E15F の表。解析 73：0 は H、2 は P）。場面 7・10・16 が使う（場面 7 は試作 223。解析 82 の 5.1）
  const ITEM = 14, itemBox = (s, w, o) => { w.enemies.push({ type: 'box', x: s.X(o.x), y: s.Y(o.y + 9), hp: 1, hp0: 1, init: 1, sub: o.sub }); o.done = 1; };
  const mk = (type, hp, hr, o) => Object.assign({ ext: 1, type, hp, hp0: hp, hr: [hr[0] * PX, hr[1] * PX], vx: 0, vy: 0, t: 0 }, o);
  const SCN = {};
  // ── 場面 4：アーク・ノバの外壁（ステージ3 の最後）。解析 15・16・19 ──
  //  主エンジン 4 基（耐久力 1400）を、右下から順に壊して左上へ進む。エンジンの上の噴射は、地図の上の端まで続く幅 96 px の当たりの柱で、越えられない。壊すと柱ごと消える
  //  噴射の柱に触れると、触れているフレームごとに傷 2 と、右へ 2 px／f の押し返し。時計 6000 フレームで失敗。4 基ぜんぶ壊すと、96 フレーム後に成功。どちらも 176 フレーム後に次の場面へ（原作どおり、失敗でも進む：ユーザーの決定）
  //  大型機（本体 4000、腕 1000）：「離れる」128 フレームと「寄る」384 フレームを交互。寄っている間、腕が 48 フレーム待って、その瞬間の自機の位置へ飛び、戻る（傷 20、約 127 フレームごと）。
  //   腕を壊すと、本体が体当たりする（傷 20、約 155 フレームごと）。本体を壊しても場面は続く。弾は撃たない
  //  大型機の出る時・位置・動き・当たりの箱は ROM から（解析 55）。自機の当たりの箱は 20×40 px（解析 66）。噴射の箱と押し返し、腕が壁で止まる処理は ROM から（解析 78）。橋げた 6 本（近づくと崩れる飾り。当たりは無い）は絵が地図に無いので入れていない（中身は解析 78）
  const S4 = { fail: 6000, win: 96, end: 176, jet: 2, wall: [-40, 1328], talk: [[600, '（通信）アーク・ノバは落ち続けている。エンジンを壊せ'], [3300, '（通信）時間がない'], [4800, '（通信）ねらいはエンジン']] };
  SCN[4] = {
    start(s, w) { const m = w.m; A.fullHp(w, 256); s.clock = 0; s.count = 0; s.eng = [];
      for (const q of s.d.engines) { const c = q.col, e = mk('vengine', 1400, [64, 64], { x: s.X((c[0] + c[2]) / 2), y: s.Y((q.top + c[3]) / 2), inWall: 1, hide: 1, q });
        e.box = [s.X(c[0]), s.X(c[2]), s.Y(c[1]), s.Y(c[3]), 0]; s.dyn.push(e.box); s.eng.push(e); w.enemies.push(e); }
      say(s, '主エンジン 4 基を壊せ（右下から順に）', 5, '9008'); },
    tick(s, w) { const m = w.m, px = s.mx(m.x), py = s.my(m.y);
      // エンジン：壊れたら当たりを消す。噴射の柱に触れたら傷と押し返し
      for (const e of s.eng) { if (e.gone) continue; const c = e.q.col;
        if (e.hp <= 0) { e.gone = 1; s.dyn = s.dyn.filter(r => r !== e.box); s.solids(); s.gone.push([c[0] - 30, e.q.top - 10, c[2] + 30, c[3] - 4]); s.count++; for (let k = 0; k < 6; k++) m.ev.push(['boom', s.X(c[0] + 16 + rnd(s) * 64), s.Y(e.q.top + rnd(s) * 120)]); say(s, 'エンジンを壊した（' + s.count + '/4）', 3); continue; }
        if (px + 10 > c[0] && px - 10 < c[2] && py - 20 < e.q.top) { A.hurt(w, 2); if (!w.ghost) m.vx = S4.jet * VPF; } }   // 噴射の箱（$83:EEDE：エンジンから横 −40・幅 96、縦 −512・高さ 488 ＝ 柱の上の端からエンジンの上まで）に自機の箱が重なるフレームごとに、傷 2 と、自機の横の速さを右へ 2 px／f（$82:F5BC。向きは見ない）
      w.enemies = w.enemies.filter(e => e.hp > 0 || (e.type === 'vboss' && !e.done));
      // 大型機（種類 4C。場面の始めに $80:9EB9 → $84:B462 が出す。解析 55）
      //  本体：地図 (1312, 1920)、腕：(1248, 1928)。本体は 48 フレーム止まってから名乗り、「離れる」128 と「寄る」384 を交互
      //  動き（$82:E70F）：目標へ向かうときは 0x1800/65536 px／f² ずつ速め、目標から離れる向きに動いているときは 横 0x3800・縦 0x6000 で戻す。速さの頭打ちは無い
      if (!s.boss) { s.boss = mk('vboss', 4000, [48, 36], { x: s.X(1312), y: s.Y(1920), art: 's3carrier', ph: -1, pt: 48, tx: 1312, ty: 1920, vxp: 0, vyp: 0 });
        s.arm = mk('varm', 1000, [14, 14], { x: s.X(1248), y: s.Y(1928), ly: 1, col: '#c06a3a', st: 2, at: 48, tx: 1248, ty: 1928, vxp: 0, vyp: 0 }); w.enemies.push(s.boss, s.arm); }
      const b = s.boss, a = s.arm;
      const seek = (e, tx, ty) => { let x = s.mx(e.x), y = s.my(e.y);
        if (Math.abs(x - tx) < 0.5 && Math.abs(e.vxp) < 1) e.vxp = 0; else if (x < tx) e.vxp += (e.vxp < 0 ? 0x3800 : 0x1800) / 65536; else e.vxp -= (e.vxp > 0 ? 0x3800 : 0x1800) / 65536;
        if (Math.abs(y - ty) < 0.5 && Math.abs(e.vyp) < 1) e.vyp = 0; else if (y < ty) e.vyp += (e.vyp < 0 ? 0x6000 : 0x1800) / 65536; else e.vyp -= (e.vyp > 0 ? 0x6000 : 0x1800) / 65536;
        e.x = s.X(x + e.vxp); e.y = s.Y(y + e.vyp); };
      const wallStop = e => { const x = s.mx(e.x) + S4.wall[0]; if (x < S4.wall[1] && A.solidAt(s.X(x), e.y)) { e.vxp = 0; e.vyp = 0; e.x += PX; } };   // 腕と体当たりの本体：動いたあと、中心の左 40 px が地形なら止まって 1 px 右へ戻る（$82:C809。地図の横 1328 より右では見ない）
      const touch = (e, L, R, T, B) => { const x = s.mx(e.x), y = s.my(e.y); return px + 10 > x + L && px - 10 < x + R && py + 20 > y + T && py - 20 < y + B; };   // 当たりの箱（$82:84E9。向きは見ない）。自機の箱は 20×40 px（自機の ＋08 が指す表 $83:8059 ＝ 横 −10・幅 20・縦 −20・高さ 40。実：4 つの場面で 960 フレームとも同じ。解析 66）
      const knock = () => { A.hurt(w, 20); if (!w.ghost) m.vx = -4 * VPF; };   // 当たると傷 20、自機は左へ 4 px／f（$82:C82A）
      if (b && b.hp <= 0 && !b.done) { b.done = 1; if (a) a.hp = 0; for (let k = 0; k < 8; k++) m.ev.push(['boom', b.x + (rnd(s) - 0.5) * 90 * PX, b.y + (rnd(s) - 0.5) * 60 * PX]); say(s, '大型機を倒した', 5, '8FED'); }
      if (b && b.hp > 0) { const near = b.ph === 1;
        if (b.ph === -1) { if (--b.pt < 0) { say(s, '大型機が来る', 4, '8F8E'); b.ph = 0; b.pt = 128; } }   // $82:C6CC：48 フレーム待って名乗り
        else { b.pt--;
          if (b.ph === 2) { seek(b, b.tx, b.ty); wallStop(b); if (touch(b, -64, -48, -48, 16)) { knock(); b.vxp = 4; } if (b.vxp >= 0) { b.ph = 1; b.pt = 128; } }   // 体当たり（$82:C732）：左へ 2 px／f で出て、自機のいた所へ。止まって右へ向き直ったら「寄る」128 フレーム
          else { const fresh = b.pt < 0;
            if (fresh) { if (near) { if (a && a.hp > 0) { b.ph = 0; b.pt = 128; } else { b.ph = 2; b.vxp = -2; b.tx = px; b.ty = py; } } else { b.ph = 1; b.pt = 384; } }   // 腕が無いと、「離れる」の代わりに体当たり
            if (b.ph !== 2) { const nr = b.ph === 1;   // 目標（$82:C7BF）：横は 16 フレームごとに 自機＋256（離れる）／＋136（寄る）＋乱数 0〜63、縦は 64 フレームごとに 自機 ±64 の乱数
              if ((b.pt & 15) === 0) b.tx = px + (nr ? 136 : 256) + Math.floor(rnd(s) * 64); if ((b.pt & 63) === 0) b.ty = py + Math.floor(rnd(s) * 128) - 64;
              if (nr) b.tx = Math.min(b.tx, 1472);   // 寄る間は地図の横 1472 より右へ行かない（$82:C7FB）
              seek(b, b.tx, b.ty); } } }
        b.mir = m.x > b.x;
        if (a && a.hp > 0) {   // 腕：本体へ戻りながら 48 フレーム待つ → 本体が「寄る」ならその時の自機の位置へ（$82:C641）→ 速さの向きが変わったら戻る（$82:C623）
          if (a.st === 1) { seek(a, a.tx, a.ty); wallStop(a); if (touch(a, -32, -16, -16, 16)) { knock(); a.vxp = 4; } if (a.vxp >= 0) { a.st = 2; a.at = 48; } }
          else { if (--a.at < 0 && b.ph === 1) { a.st = 1; a.tx = px; a.ty = py; seek(a, a.tx, a.ty); } else seek(a, s.mx(b.x), s.my(b.y)); wallStop(a); } }
        else if (a && !a.fell) { a.fell = 1; m.ev.push(['boom', a.x, a.y]); } }
      // 進行役：時計と、成功・失敗
      if (!s.result) { s.clock++; for (const q of S4.talk) if (s.clock === q[0]) say(s, q[1], 5, { 600: '912D', 3300: '9159', 4800: '9084' }[q[0]]);   // 進行役 $82:C120 の時刻の表の会話（解析 19 の 2 章。解析 50 で当てた）
        if (s.count >= 4) { s.winT = (s.winT || 0) + 1; if (s.winT >= S4.win) { s.result = 'win'; s.endT = 0; say(s, 'MISSION COMPLETE　主エンジンを 4 基とも壊した', 6, '90A3'); } }
        else if (s.clock >= S4.fail) { s.result = 'fail'; s.endT = 0; say(s, 'MISSION FAILED　アーク・ノバは大気圏に入った', 6, '90D5'); } }
      else if (++s.endT >= S4.end && !s.next) s.next = 5; },
    status(s) { return '　エンジン ' + s.count + '/4　残り ' + Math.max(0, Math.ceil((S4.fail - s.clock) / 60)) + ' 秒' + (s.boss && s.boss.hp > 0 ? '　大型機 ' + Math.ceil(s.boss.hp) + (s.arm && s.arm.hp > 0 ? '（腕 ' + Math.ceil(s.arm.hp) + '）' : '') : ''); } };
  // ── 場面 5：大気圏突入（原作のステージ4 の前半）。解析 15・16・19 ──
  //  原作は無重力の処理のまま（空気の力は入っていない）。熱の傷：時計 2664 から、母艦に降りるまで毎フレーム 6（傷のあとの無敵で、効くのは 25 フレームに 6。解析 82 の 5.2。プ＋実。前の「熱の傷も入っていない」は誤り：解析 16 は時計 2664 より前だけを見ていた）。敵 3 機（耐久力 各 500）：128 フレームごとに画面の中の点（横 0〜255、縦 0〜127 の乱数）を選んで寄る。自機をねらう弾（2.5 px／フレーム、威力 8）を 12 フレームあけて 2 発
  //  時計 2040〜2310 で通信、敵は 1 機だけ残る。そのあと画面の下に母艦が現れ、自機が母艦に降りると場面 6 へ
  //  決定（ユーザー、2026-12-01）：大気圏突入は自由落下なので無重力。艦に接地したらひっつく（磁石の靴）。
  //   磁石の力は決定どおり 51 kN（質量あたり 9.8 m/s²）。届く距離は 5 m（どの場面も同じ。src/sim.js の dMag。ユーザーの決定 2026-12-01）
  //  敵の出方・動き・撃つ時は ROM と実測（解析 55）。敵が出る時：原作は場面の始めの処理（$80:9F6B → $84:C2EE、表 $83:BB47）で 3 機を出し、待つフレームは表の値（解析 74。プ）。試作は時計 1 で出す。敵は自機と同じ物理の機体（絵は v5suit）、
  //   母艦の現れ方（時計 2400 から 300 フレームかけて、地図の縦 400 まで上がってくる幅 400 px の甲板。上がっている間は当たりが無く、止まってから当たりになる：動く当たりを物理が扱えないため。止まった時に自機が重なっていたら甲板の上へ出す）、降りたと見なす条件（足が甲板に着いて 60 フレーム）
  // レイノス2 の敵の弾の傷（解析 43。プ：$06033088・$06032D30、実：任務 1・6）。記録ごとに [近の境, 中の境, 自機への傷 近・中・遠]。傷は原作の耐久力 700 の単位で、
  //  四捨五入((威力 × 係数 − 引く値) ÷ 10000)（自機の表：種類 0 は 586・27600、種類 1 は 826・11600、種類 2 は 682・21200）。近・中・遠は弾が出てからのフレーム数で決まる
  //  〔訂正 試作 228〕表の傷は式の値（倍率をかける前）。前は止まった自機の 24/16 倍の値で持っていた。倍率は自機の動きの状態でかける（L2HURT。解析の検証 10.2）
  const L2B = { '060390EC': [1, 3, [16, 4, 0]], '06039100': [1, 3, [16, 4, 0]], '06039114': [1, 3, [24, 21, 4]], '06039128': [1, 3, [49, 14, 2]], '0603913C': [1, 2, [355, 355, 355]], '06039150': [8, 16, [1, 5, 12]], '06039164': [5, 8, [16, 7, 3]], '06039178': [10, 20, [41, 20, 7]], '0603918C': [1, 3, [16, 4, 583]], '060391A0': [1, 3, [16, 4, 583]], '060391B4': [1, 3, [28, 19, 583]], '060391C8': [4, 16, [594, 516, 276]], '060391DC': [10, 20, [15, 10, 3]], '060391F0': [20, 40, [326, 274, 198]], '06039204': [0, 0, [95, 95, 95]], '06039218': [4, 10, [4, 3, 1]], '0603922C': [5, 14, [13, 6, 2]], '06039240': [8, 16, [1, 5, 12]], '06039254': [1, 8, [32, 14, 8]], '06039268': [2, 40, [415, 277, 80]], '0603927C': [20, 40, [2067, 1351, 759]], '06039290': [2, 8, [401, 198, 69]], '060392A4': [1, 5, [924, 841, 566]], '060392B8': [8, 16, [1, 5, 12]], '060392CC': [1, 3, [16, 4, 0]], '060392E0': [10, 25, [16, 4, 0]], '060392F4': [1, 3, [16, 4, 0]], '06039308': [1, 2, [355, 355, 355]], '0603931C': [1, 5, [359, 181, 103]], '06039330': [1, 5, [41, 28, 10]], '06039344': [5, 10, [41, 20, 7]], '06039358': [12, 18, [938, 662, 46]], '0603936C': [4, 10, [16, 4, 0]], '06039380': [4, 10, [16, 4, 0]], '06039394': [8, 16, [1, 5, 12]], '060393A8': [1, 5, [580, 442, 139]], '060393BC': [5, 8, [16, 7, 3]], '060393D0': [4, 10, [16, 4, 0]], '060393E4': [4, 20, [41, 20, 7]], '060393F8': [8, 29, [243, 165, 95]], '0603940C': [1, 2, [355, 355, 355]], '06039420': [10, 25, [230, 193, 139]], '06039434': [2, 7, [11, 6, 2]], '06039448': [1, 5, [41, 28, 10]], '0603945C': [10, 30, [1378, 938, 661]] };   // 〔試作 224〕記録の全部（解析 43 の 3 章の 40 行と解析 57 の 2 章の 5 行。表から写した）。前は使う 13 行だけだった
  // 記録の「続けて出す数」（＋3 のバイト。解析 57 の 10 章。プ）：0 でない記録は、1 回撃つと同じ所・向き・速さで 1 回おきに この数だけの列になる（写しは i 回待って出る）。ほかの記録は 0（表に無い記録は読んでいない【未】）
  const L2COL = { '0603931C': 15, '06039448': 15, '060393A8': 8 };   // 〔試作 225〕$060393A8（R19 添え値 2）も 8 発の列（解析 58 の 3 章）
  const l2wd = (rec, dmg) => ({ wdR: dmg, wdB: [L2B[rec][0] + 1, L2B[rec][1] + 1] });   // 味方の弾が敵に与える傷：近・中・遠の境は記録の値（出てからのフレーム数がその値までが近・中）
  // 自機が受ける傷の倍率（解析の検証 10.2。プ：$06033162〜、表 $06038FEC・$06025531・$06038FF8。実：l2_run_m1_1500・l2_run_m6_1500）：傷の式のあと、自機の動きの状態で /16 の倍率をかける。
  //  止まる（盾を構える間も）24、歩く 16、ダッシュ 16、空中（跳ぶ始めも）20。会心：乱数 & 127 が crit より小さいと 24（止まる 0・歩く 3・空中 5・ダッシュ 22。／128）。原作の状態 11（32、会心 8）は何の動きか見ていないので入れない。
  //  試作の状態：両足が宙なら空中、ローラーの足があればダッシュ、踏み出している足があれば歩く、ほかは止まる。傷が式の値の物は、試作の J（L2K 倍）にこの倍率をかける（sim.js の loseJ が w.hurtK を呼ぶ）
  const L2HURT = { k: { stop: 24, walk: 16, dash: 16, air: 20 }, crit: { stop: 0, walk: 3, dash: 22, air: 5 }, critK: 24, die: 128 };
  const l2state = m => m.feet.every(f => f.st === 'AIR') ? 'air' : m.feet.some(f => f.st === 'RL') ? 'dash' : m.feet.some(f => f.st === 'SW') ? 'walk' : 'stop';
  const l2hurt = s => (w, E) => { const st = l2state(w.m), H = L2HURT; return E * (Math.floor(rnd(s) * H.die) < H.crit[st] ? H.critK : H.k[st]) / 16; };
  const L2U = d => d * 16 / L2HURT.k.stop;   // 止まった自機で取った前からの値（記録の無い弾）を、式の値に直す
  const l2b = (q, rec) => { const b = L2B[rec]; if (b) { q.dA = b[2]; q.dB = [b[0], b[1]]; q.dmg = q.dA[2]; } if (L2COL[rec]) q.col = L2COL[rec]; return q; };   // 傷はレイノス2 の単位（耐久力 700）のまま。試作 207 までは 256 の単位に直していて、案 H（耐久力を作品の単位に）のあと 256/700 倍に弱くなっていた（訂正。STATUS 12 章）
  const aimed = (w, e, sp, dmg, life = 8, rec) => { const m = w.m, dx = m.x - e.x, dy = m.y - e.y, L = Math.hypot(dx, dy) || 1; w.shots.push(l2b({ x: e.x, y: e.y, vx: dx / L * sp * VPF, vy: dy / L * sp * VPF, life, big: 1, own: 0, dmg, art: 'shotEn' }, rec)); };
  const S5 = { enemy: 1, wait: [96, 128, 168], ph: [112, 80, 96], fire0: 165, talk: [[2040, '（通信）敵が引き上げる'], [2310, '（通信）敵が 1 機残った']], leave: 2310, ship: 2400, rise: 300, deckY: 400, deckW: 400, heat: 2664, heatN: 6 };
  SCN[5] = {
    start(s, w) { const m = w.m; A.fullHp(w, 256); A.setGravity(0); w.aMag = MAG; m.feet.forEach(f => { f.st = 'AIR'; f.mass = false; }); s.clock = 0; s.en = []; say(s, '大気圏突入。敵 3 機を迎え撃て', 5); },
    tick(s, w) { const m = w.m; s.clock++; if (!T.has('v')) for (const q of S5.talk) if (s.clock === q[0]) say(s, q[1], 5);   /* 原作の文があるときは、時計の表 $83:9718 の会話が出るので、要約は出さない */
      if (s.clock === S5.enemy) for (let k = 0; k < 3; k++) { const e = mk('v5suit', 500, [14, 18], { x: s.X(s.camL + 384), y: s.Y(s.camT + 64), ly: 1, col: '#7a8a5a', k, wait: S5.wait[k], ph: S5.ph[k], tx: s.camL + 384, ty: s.camT + 64, vxp: 0, vyp: 0 }); s.en.push(e); w.enemies.push(e); }   // 画面の右の外 (384, 64) で待つ（$82:D39E。ひな形 $83:BB4F〜）
      const live = s.en.filter(e => e.hp > 0 && !e.away);
      if (s.clock === S5.leave) live.slice(1).forEach(e => { e.away = 1; });
      if (s.clock >= S5.heat && !s.landT) A.hurt(w, S5.heatN);   // 熱の傷（自機の乗る板 $82:D24C。降りると止まる）
      // age：出てからのフレーム数（弾の age と同じ名前）。e.t は物理の機体（stepSuit）が秒で数えるので分けた
      for (const e of s.en) { if (e.hp <= 0) continue; e.age = (e.age || 0) + 1;
        if (e.away) { if (e.phys) { e.pmx = 1; e.pmy = 0; } else e.x += 3 * PX; if (s.mx(e.x) > s.camL + 320) e.hp = 0; continue; }
        if (e.age <= e.wait) { e.x = s.X(s.camL + 384); e.y = s.Y(s.camT + 64); continue; }
        if ((e.age + e.ph) % 128 === 0) { e.tx = s.camL + Math.floor(rnd(s) * 256); e.ty = s.camT + Math.floor(rnd(s) * 128); }   // 128 フレームごとに画面の中の点（$82:D348）
        e.ty++;   // 目標は毎フレーム 1 px ずつ下へずれる（$82:D37C）
        const ex = s.mx(e.x), ey = s.my(e.y);
        if (!e.phys) Object.assign(e, { phys: 1, cen: 1, air: 1, vy0: 0, pset: 'suit', pilot: (w2, q) => ({ mx: q.pmx || 0, my: q.pmy || 0, jump: false }) });   // 試作 180：自機と同じ物理（噴射口）で動く。待つ間は画面の外に置いたまま（計画 C）
        { const vx = e.w ? e.w.m.vx / VPF : 0, vy = e.w ? -e.w.m.vy / VPF : 0, gx = e.tx - ex, gy = e.ty - ey;   // 原作の操縦（$82:E6AF：目標の点へ寄せる、2 px／f をこえない）を仮のパッドにした。地図の縦は下が＋
          e.pmx = Math.abs(gx) < 6 ? 0 : Math.sign(gx); if (e.pmx * vx >= 2) e.pmx = 0; let py = Math.abs(gy) < 6 ? 0 : Math.sign(gy); if (py * vy >= 2) py = 0; e.pmy = -py; }
        e.mir = m.x > e.x;
        const c = e.age - e.wait - S5.fire0; if (c >= 0 && (c % 172 === 0 || c % 172 === 12)) { const sd = m.x > e.x ? 1 : -1, q = { x: e.x + sd * 28 * PX, y: e.y }; aimed(w, q, 2.5, 8); } }   // 間合いの表 $83:BC0F（5、160、12 のくり返し。解析 55 の 10 章）。最初の 5 の 1 発は画面の外なので出ない（推定）。実測では動き出して 165 フレーム後から 172 フレームごとに、12 フレームあけて 2 発。弾は向いている側 28 px から
      w.enemies = w.enemies.filter(e => e.hp > 0 || e === s.deck);
      if (s.clock === S5.ship) { const x0 = s.camL + 128 - S5.deckW / 2; s.deck = { type: 'vdeck', ext: 1, ly: 1, inv: 1, hp: 1, col: '#4a5568', x: s.X(x0 + S5.deckW / 2), y: 0, hr: [S5.deckW / 2 * PX, 8 * PX], x0 }; s.deck.box = [s.X(x0), s.X(x0 + S5.deckW), 0, 0, 0]; w.enemies.push(s.deck); say(s, '母艦が下から来る。甲板に降りろ', 6); }
      if (s.deck) { const k = Math.min(1, (s.clock - S5.ship) / S5.rise), top = s.H + 40 - (s.H + 40 - S5.deckY) * k; s.deck.box[2] = s.Y(top); s.deck.box[3] = s.Y(top + 16); s.deck.y = s.Y(top + 8);
        if (k >= 1 && !s.deck.solid) { s.deck.solid = 1; s.dyn.push(s.deck.box); s.solids();   // 止まったので当たりにする。自機が重なっていたら甲板の上へ出す
          const lo = Math.min(m.y, m.feet[0].y, m.feet[1].y); if (m.x > s.deck.box[0] && m.x < s.deck.box[1] && lo < s.deck.box[2] && m.y > s.deck.box[3] - 2) { const dy = s.deck.box[2] + 0.05 - lo; m.y += dy; for (const f of m.feet) f.y += dy; m.vy = Math.max(0, m.vy); } }
        if (k >= 1 && m.hp > 0 && m.feet.some(f => f.st === 'ST' || f.st === 'RL') && !s.next) { s.landT = (s.landT || 0) + 1; if (s.landT === 1) say(s, '母艦に降りた', 3, '9338'); if (s.landT >= 60) s.next = 6; } } },
    status(s) { return '　敵 ' + s.en.filter(e => e.hp > 0 && !e.away).length + ' 機' + (s.deck ? '　母艦の甲板に降りろ' : '　母艦が来るまで ' + Math.max(0, Math.ceil((S5.ship - s.clock) / 60)) + ' 秒'); } };
  // ── 場面 6：母艦の上（原作のステージ4 の後半）。解析 16 ──
  //  重力あり。自機は母艦の上を歩く。通信のあと、敵 1 機（耐久力 1600）との一騎打ち。弾は場面 5 と同じ（2.5 px／フレーム、威力 8、2 発ずつ）。倒すと MISSION COMPLETE → 場面 7 へ。倒さなければ終わらない
  //  敵は、ステージ1 の敵のアサルトスーツと同じ脚の物理で歩かせる（歩く敵は同じ脚の物理：ユーザーの決定）。
  //  敵が出る時（時計 1748）と撃つ間合いは実測（解析 55 の 7 章）。会話は時計の表 $83:9734 のとおり（要約の文は原作の文が無いときだけ）。敵の出る位置：原作は場面の始めの処理（$80:9FE9 → $84:C2F3、表 $83:BB6D）が画面 (384, 64) に待たせておき、時計 1748 で落ちてきて 84 フレームで画面の横 223 に降りる（解析 55・74）。試作は画面の横 224・縦 64 の空中に出して、重力で落とす（落ちる時間は物理しだい）。飛ぶ動きは「166 フレーム跳ぶを押し続ける」で近づけた（原作の飛ぶ間の目標の選び方は未読）。味方機と輸送艇は入れていない
  const S6 = { talk: [[120, '（通信）突入の角度が深すぎる。機体の速さが落ちない'], [400, '（通信）敵の輸送艇が近づく']], enemy: 1748, fire0: 165, end: 176 };
  SCN[6] = {
    start(s, w) { const m = w.m; A.fullHp(w, 256); s.clock = 0; say(s, '母艦の上', 3); },
    tick(s, w) { const m = w.m; s.clock++; if (!T.has('v')) for (const q of S6.talk) if (s.clock === q[0]) say(s, q[1], 5);   /* 同じく表 $83:9734 */
      if (s.clock === S6.enemy) { const x = A.clamp(s.X(s.camL + 224), s.X(40), s.X(s.W - 40)); s.duel = { type: 'suit', x, y: Math.max(s.Y(s.camT + 64), A.groundAt(x, s.Y(300))), hp: 1600, hp0: 1600, t: 0, ph6: 0, pt6: 53, pilot: (w2, e, em) => { if (--e.pt6 <= 0) { e.ph6 = 1 - e.ph6; e.pt6 = e.ph6 ? 166 : 48 + Math.floor(rnd(s) * 352); } const dx = w2.m.x - em.x; return { mx: Math.abs(dx) < 40 * PX ? 0 : dx > 0 ? 1 : -1, jump: e.ph6 === 1 }; } }; /* 歩く（地上 53〜389 フレーム。長さの決まりは未読【推定】）と、跳んで飛ぶ（166 フレーム。実測）をくり返す。飛ぶ間は跳ぶを押し続ける（同じ脚と噴射の物理） */ w.enemies.push(s.duel); say(s, '敵のアサルトスーツが乗りこんできた。倒せ', 5, '954F'); }   // 原作は画面の右の外 (384, 64) から落ちてきて、84 フレーム後に横 223 に降りる（実測）
      const e = s.duel; if (e && e.hp > 0) { e.t6 = (e.t6 || 0) + 1; const c = e.t6 - S6.fire0; if (c >= 0 && (c % 172 === 0 || c % 172 === 12)) { const sd = m.x > e.x ? 1 : -1; aimed(w, { x: e.x + sd * 28 * PX, y: e.y + 20 * PX }, 2.5, 8); } }   // 出て 165 フレーム後から 172 フレームごとに 2 発（場面 5 と同じ間合い。実測）
      if (e && e.hp <= 0 && !s.result) { s.result = 'win'; s.endT = 0; say(s, 'MISSION COMPLETE', 6, '9558'); }
      if (s.result && ++s.endT >= S6.end && !s.next) s.next = 7; },
    status(s) { const e = s.duel; return e && e.hp > 0 ? '　敵の耐久 ' + Math.ceil(e.hp) + '/1600' : ''; } };
  // ── 場面 7：地上の基地（原作のステージ5 の前半）。解析 17（実測）・21（プログラム） ──
  //  地図：始めの地面は横 512 px のくり返し（原作は 4 周ぶん走らせる。試作のデータは 3 周ぶんを前に足して 1 本に伸ばしてある）。512 px 進むごとにカメラの左の限界が進み、戻れない
  //  敵（どれも配置表の位置が画面に近づくと出る）：
  //   種類 34（飛ぶ機体、耐久 360）：左へ 1.5 px／f。自機より左へ抜けると、28 フレームおきに爆弾 3 発（威力 20。16 フレーム止まってから重力で落ちる）。落とし終えると上へ逃げる（加速 0.03125 px／f²）
  //   種類 2E（斜めの砲、耐久 400）：動かない。64 フレームのうち 0・8・16・24 に、左上（−3, −3 px／f）へ 1 発ずつ（威力 8）
  //   種類 32（機体、耐久 290）：64 フレームごとに「自機の 32 px 左」へ向きを決めて歩く。256 フレームごとに跳ぶ。自機の方を向いているとき、80＋乱数 0〜31 フレームごとに横へ 1 発（2.5 px／f、威力 20）
  //   種類 36（機体、耐久 240）：撃たれるまで動かない。撃たれると、受けた傷の数だけのフレーム、跳んで自機から離れる。112・12・12 フレームの間合いで 3 発ずつ自機をねらう（2.5 px／f、威力 6）
  //   種類 38（機体、耐久 400）：出た位置の前後 48 px を行き来する。自機が横に 24 px 以上離れていると、横へ 3 発ずつ（6 フレームおき、2 px／f、威力 6）、80 フレーム休む
  //   種類 30（中ボス、耐久 4450）：自機が横を通りすぎると起きる（72 フレームかけて現れる）。カメラは、左がその時の位置、右が 5376 で止まる。1024 フレームごとに、x 5103 と 5552 の間を行き来する。
  //    低い所（y 249 以上）にいると跳ぶ。128 フレームのうち 64・96 に腕の砲（3 px／f、威力 8）、0・16 に山なりの弾（自機が同じ高さか下にいるとき。64 フレームで自機の x に届く横の速さ、上へ 3 px／f、威力 16）。
  //    落ちてきて足が自機に当たると傷 16 と横への押し（2 px／f）。倒すと 40 フレーム後から、カメラの右の限界が毎フレーム 4 px ずつ開く
  //   種類 00（壊せる区画、耐久 280）：撃つと壊れる
  //  歩く機体は、ステージ1 の敵と同じ脚の物理（ユーザーの決定）。〔試作 226〕歩く速さは原作の値（種類ごとの値の組 'v' ＋種類。sim.js の VK_WALK：32 は 0.375、36 は 0.75、38 と中ボスは 0.625 px／f）。跳ぶ速さは今の暫定値のまま（原作 −4.10 px／f）
  //  敵が出る条件は解析 56 の 6 章の帯。絵は解析 53・58。飛ぶ敵の箱は 64×24（解析 68）。砲（種類 46）の箱は 38×38（解析 68 の 4 章）。樽（種類 0 の副番号 0）の箱は 56×72（解析 68 の 4 章）。
  //   種類 36 の撃てる向きの制限（表 $83:9610 を読み切っていない。ここでは向いている側ならねらう）、中ボスの踏みつけの当たりと間合い、壊せる区画の当たり（地形にしていない）と連なって壊れる動き、
  //   いちばん下に落ちたときの死（y 690 より下）、サイロに着いたと見なす位置（x 7136）と、そこからの台本（文を出して 300 フレーム後に場面 8 へ）。〔試作 223〕アイテムの箱（種類 0E）も入れた（ほかの場面と同じ itemBox）
  // 場面 7 の樽（種類 00 副番号 0、$82:F5F5。解析 85 の 1 章。プ）：樽は地図の区画で、当たりも地形（vscenes.js の当たりの四角が覆っている）。耐久力が尽きると、書きかえ係が 1 f に 1 区画ずつ、
  //  樽の位置から横 −16・0・+16 × 縦 0〜48 px の 12 区画を空にする（縦 64 の 3 区画は床の絵になる：当たりはもとのまま）。そのあと爆発を 2 f で 4 つ（2 つ目からは縦 ＋0〜7・横 ∓0〜7 px を左右交互）。区画の並ぶ順は上の段から【推定】。実機では見ていない（プだけ）
  const BARREL = { cols: [-16, 0, 16], rows: [0, 16, 32, 48], booms: 4, j: 7 };
  const S7 = { bossL: 5103, bossR: 5552, lockR: 5376, low: 1483, silo: 7136, pit: 690, end: 300, g: 0.1484 };
  const EXIT_PAST = 200, pastExit = (x, lim) => x - lim >= EXIT_PAST;   // 終わりの物体 $84:A3E7：自機の横 − カメラの右の限界（$19CA）が 200（$C8）以上なら、待ち 2 で場面を終える。場面 3（stage3.js の EXIT_X）・9・10 が使う（解析 79・80。プ・実）
  const GLT = { wShoot: [120, 150, 180, 190, 200], wCool: [6, 12, 12, 18, 24], wAim: [54, 54, 48, 42, 36], fWait: [240, 210, 180, 180, 150], fLen: [30, 45, 60, 90, 120], bAcc: [1, 1, 1, 1, 3], bDec: [1, 1, 1, 2, 2], bMax: [64, 72, 80, 112, 128], bVy: [2, 4, 6, 10, 20], bTurn: [12, 10, 6, 4, 3] };   // bTurn：表 $06039EB2 の段 3＝誘導弾の曲がる間（解析 34・55 の 8 章）
  const gl1 = w => ((w.vs && w.vs.gl) || 3) - 1;
  // 向きを目標へ 1 フレームに n/1024 周まで寄せる（原作 $060332A4。レイノス2 の腕と砲）
  const turnTo = (a, want, n) => { const d = Math.atan2(Math.sin(want - a), Math.cos(want - a)), st = n / 1024 * 2 * Math.PI; return a + Math.max(-st, Math.min(st, d)); };
  const L2TURN = { hv: 12 };   // 〔試作 225〕68 機の砲の回る量は R19 の表の 1 段目へ移した（前の g7258: 2 は GL 1 の値）
  // 撃たれたあとの点滅 ＋14（検証 16.1。プ）：耐久が減った f に 10 を入れ、毎 f 1 ずつ下げる（$82:8000）。試作は耐久の減りで撃たれたと見る（flee36 と同じ見方）。種類 66・12 の考える処理が読む
  const blink14 = e => { if (e.hpL !== undefined && e.hp < e.hpL) e.b14 = VAI.b14; else if (e.b14 > 0) e.b14--; e.hpL = e.hp; };
  // 武器 $84:9FD5 の機体（種類 36・12・66・68・6C）：毎 f 自機の方へ向き直し（$84:A104）、撃てる向き（sim.js の vAim）の中なら銃口 mz から自機をねらう
  const gun9FD5 = (w, e, mz, dmg) => { const m = w.m, side = m.x > e.x ? 1 : -1, o = { x: e.x + side * mz[0] * PX, y: e.y + mz[1] * PX }; if (A.vAim(m.x - o.x, m.y - o.y)) aimed(w, o, 2.5, dmg); };   // 向きは銃口から自機の胴へ（弾の向きと同じ）で見る。原作は物の位置どうしの差【推定】
  const flee36 = e => { if (e.seen === undefined) e.seen = e.hp; e.flee = e.hp < e.seen; if (e.flee) e.seen = Math.max(e.hp, e.seen - 1); };   // 種類 36 の ＋36（e.seen）：出た時の耐久。耐久と違う間 1 f に 1 下げ、その間は逃げる（$82:A418）
  const P7 = {
    50: (w, e, em) => { const m = w.m; if (!e.d7 || e.age % 64 === 0) e.d7 = m.x - 32 * PX > em.x ? 1 : -1; return { mx: e.d7, jump: e.age > 0 && e.age % 256 === 0 }; },
    // 場面 10 の種類 12（考える処理 $82:A3BB。検証 12.2。プ＋実）：毎 f、自機より 40 px 以上低いと跳ぶ。撃たれて点滅している間（＋14、blink14）は、数え（＋12）の下 6 ビットが 0 でない f に跳ぶ（数えは e.age。＋12 は $82:A4FB が毎 f 1 足す数え。検証 17.1）。〔訂正 試作 233〕前は「跳んでいる途中」と読んでいた（検証 16.1）。
    //  耐久力が出た時の半分以上なら立つだけ。半分より下になると種類 10 と同じ歩き方（$82:A3D8。試作は P7[50]）で歩く
    18: (w, e, em) => { const low = (w.m.y - em.y) / PX >= V12.low, jump = low || (e.b14 > 0 && (e.age & V12.hold) !== 0);
      if (e.hp >= e.hp0 * V12.half) return { mx: 0, jump }; const o = P7[50](w, e, em); return { mx: o.mx, jump: jump || o.jump }; },
    // 種類 36（考える処理 $82:A418。検証 13.2。プ＋実）：撃たれて耐久が ＋36 より下の間（e.flee。下の flee36 を場面 7・9 の流れが毎 f 呼ぶ）だけ動く。
    //  数え ＋12 の下 8 ビットが 0 の f は跳ぶだけ、ほかの f は自機から離れる向き（自分が自機より右か同じなら右）。〔訂正 試作 231〕前は逃げる間ずっと跳んでいた。数えは e.age。＋12 は $82:A4FB が毎 f 1 足す数え。検証 17.1
    54: (w, e, em) => (!e.flee ? { mx: 0, jump: false } : (e.age & VAI.f8) === 0 ? { mx: 0, jump: true } : { mx: em.x >= w.m.x ? 1 : -1, jump: false }),
    // 種類 66（$82:A43E。プ＋実）：目標＝自機の横 ∓（48＋（置き場の ＋28×2）の下 5 ビット）の、自機の背中の側。目標が自分より左なら左、ほかは右を押す（止まらず目標のまわりを行き来する）。
    //  ＋28 は置き場の 4 つ目の値（o.sub。場面 12 は全部 0 なので 48 px）。撃たれた点滅 ＋14 が 1 の f（撃たれて 9 f あと）に 1 回跳ぶ（〔試作 233〕検証 16.1）
    102: (w, e, em) => { const m = w.m, t = m.x - m.facing * (VAI.back + ((e.sub * 2) & VAI.f5)) * PX; return { mx: t < em.x ? -1 : 1, jump: e.b14 === 1 }; },
    // 種類 68（$82:A46E。プ）：自機との縦の差が 32 px 以上なら跳ぶ。自分の画面の横が 80〜175 の間は、自機から離れる向きを押す（自分が自機より右か同じなら右）。その外では何も押さない（跳ぶの間は跳ぶだけ）。
    //  縦の差が 32 px 以上の間は、数え ＋12 の下 5 ビットが 0 の f だけ向きを押さずに跳ぶ（ほかの f は画面の中ほどなら向きで跳ぶを上書きする）。〔訂正〕検証 13.4 の「自機の方へ歩く」は向きの読み違い（0x0100 が右）
    104: (w, e, em) => { const s = w.vs, m = w.m, sx = s.mx(em.x) - s.camL, hi = Math.abs(m.y - em.y) >= VAI.dy * PX, mid = sx >= VAI.mid[0] && sx < VAI.mid[1];
      if (hi && (!mid || (e.age & VAI.f5) === 0)) return { mx: 0, jump: true }; return { mx: mid ? (em.x >= m.x ? 1 : -1) : 0, jump: false }; },
    // 種類 6C（$82:D7F6。検証 13.7。プ＋実）：出るとき（$84:C5F0）横の速さ −2 px／f（e.vx0）と、止まる所 ＋36＝画面の横 96＋乱数の下 7 ビット（e.stopX）を持つ。
    //  左へ動いている間だけ止まる所の方を押す。速さが 0 以上になったら押すのをやめ、そのあとはずっと立ったまま（e.halt）。原作はここで速さも 0 にするが、試作は機体が自分で止まる（押さないときのブレーキ）
    108: (w, e, em) => { const s = w.vs; if (e.halt || em.vx >= 0) { e.halt = 1; return { mx: 0, jump: false }; } return { mx: s.X(s.camL + e.stopX) >= em.x ? 1 : -1, jump: false }; },
    56: (w, e, em) => { if (!e.d7) e.d7 = -1; if (em.x - e.home < -48 * PX) e.d7 = 1; else if (em.x - e.home >= 48 * PX) e.d7 = -1; return { mx: e.d7, jump: false }; },
    // レイノス2 の難しさ GL（1〜5。解析 38）ごとの値。添字は GL − 1。w.vs.gl が今の GL
    // （下の l2w・l2hv はこの表を使う。表の外の値は GL 3 のもの）
    // 歩く機体（表 $06039BAE）：撃つ時間・撃ったあとの間・ねらう長さ
    // 飛ぶ大きい敵（表 $06039C02）：待つ長さ・撃つ長さ。宇宙の大きい敵（表 $06039EB2）：速さの足し方・止まり方・最大の速さ・上下の速さ（どれも /16）
    // レイノス2 の歩く機体（種類 $060A1D50。解析 31）：歩く（60〜240 f、自機の方へ。毎フレーム 1/256 で跳ぶ）→ 撃つ（180 f）→ 止まる（53〜180 f）→ 撃つ → 歩く…をくり返す。
    //  撃つ間は 48 f ねらってから 1 発、3 f おいてまたねらう。弾は 4 px／f で自機へ向ける（上下は ±59° まで【推定】）。値は難しさ 3 のもの（表 $06039BAE）
    l2w: (w, e, em, dt) => { const s = w.vs, m = w.m; e.pacc = (e.pacc || 0) + dt * FPS; if (e.pacc < 1 && e.ph) return { mx: e.ph === 'move' ? e.d7 : 0, jump: false }; e.pacc -= 1;   // 機体の物理は 1 フレームに何回か呼ばれるので、1 フレームに 1 回だけ進める
      if (!e.ph) { e.ph = 'move'; e.pt = 60 * (1 + Math.floor(rnd(s) * 4)); e.d7 = m.x > em.x ? 1 : -1; e.walk = 1; }
      if (--e.pt <= 0) { if (e.ph === 'shoot') { e.walk ^= 1; if (e.walk) { e.ph = 'move'; e.pt = 60 * (1 + Math.floor(rnd(s) * 4)); e.d7 = m.x > em.x ? 1 : -1; } else { e.ph = 'idle'; e.pt = 53 + Math.floor(rnd(s) * 128); } } else { e.ph = 'shoot'; e.pt = GLT.wShoot[gl1(w)]; e.aim = GLT.wAim[gl1(w)]; } }
      if (e.ph === 'move') return { mx: e.d7, jump: rnd(s) < 1 / 256 };
      if (e.ph === 'shoot' && --e.aim <= 0) { e.aim = GLT.wAim[gl1(w)] + GLT.wCool[gl1(w)] / 4; { const side = m.x > em.x ? 1 : -1, dx = Math.abs(m.x - em.x), dy = m.y - em.y, a = Math.max(-1.03, Math.min(1.03, Math.atan2(dy, dx))); if (e.arms) return { mx: 0, jump: false, fire: true, ax: em.x + side * Math.cos(a) * 100 * PX, ay: em.y + Math.sin(a) * 100 * PX };   /* 一式の武器（試作 191）：同じ拍子とねらいで MG-120 を 1 発 */
        w.shots.push(l2b({ x: em.x + side * 12 * PX, y: em.y + 20 * PX, vx: side * Math.cos(a) * 4 * VPF, vy: Math.sin(a) * 4 * VPF, life: 80 / FPS, big: 1, own: 0, dmg: 3.7, art: 'shotEn' }, '06039114')); } }   // 画面の外でも撃つ（実：560 px 離れていても弾が出た）。弾は 80 f で消える（記録 $06039114）
      return { mx: 0, jump: false }; },
    // 〔試作 225〕歩く機体の別種（$060A2BB4。レイノス2 解析 58 の 2・5 章。プ＋実）：R1 の始めの処理 $060A1D50 は、難しさ（$002FFC00）が 4 以上ならこの別種へ飛ぶ。だから GL 4・5 では R1 の置き場所と「種類 17」が出す物が全部これになる（L2E）。
    //  耐久力 300（R1 は 200）。点と倒した量は R1 と同じ。撃つのは誘導弾だけ（R1 の弾は撃たない【推定】）。
    //  動き（実、GL 4）：選ぶ（半々）→ 歩く 4〜241 f（毎 f 1/256 で跳ぶ）か 走る 2〜155 f → 止まる 41＋11 f か 走りながら跳ぶ（構え 5 f → 上がる 22〜32 f → 落ちる → 走る）。跳ぶ：構え 8 f → 上がる 22〜38 f → 落ちて着地 8 f → 選ぶ。
    //   長さは実測の幅の一様な乱数【推定】。走る後の分かれは半々【推定】。向きは自機の方【推定】。原作の速さ（歩く 0.625・走る 2.5 px／f）は機体の物理で出すので、ここでは指の入れ方（向きと跳ぶ）だけを決める（速さを合わせるのは段階 4・5）
    //  誘導弾（$060A2D94・$060A2DD8）：待つ（表の待つ f）→ 自機が前にいれば、8 f おきに表の発数だけ撃つ → 待つ。出る所は前へ 8 px・上へ 29 px（実測 22〜36 の中ほど【推定】）。威力は MSLPW.big（当たり 528・爆発 42）。
    //   表 $06039BDE（難しさ 0〜5）：発数・待つ f・曲がる間
    l2w4: (w, e, em, dt) => { const s = w.vs, m = w.m, B = R1B, g = s.gl || 3, R = (a, b) => a + Math.floor(rnd(s) * (b - a + 1)); e.pacc = (e.pacc || 0) + dt * FPS; if (e.pacc < 1 && e.ph) return e.in4; e.pacc -= 1;
      const to = m.x > em.x ? 1 : -1, go = (ph, T) => { e.ph = ph; e.pt = T; e.d7 = to; };
      if (!e.ph || (--e.pt <= 0 && e.ph !== 'fall' && e.ph !== 'rfall')) { const n = { stop: 'wait', wait: 'pick', land: 'pick', run: rnd(s) < B.split ? 'stop' : 'rset', rset: 'rup', jset: 'jup', jup: 'fall', rup: 'rfall' }[e.ph] || 'pick';
        if (n === 'pick') rnd(s) < B.split ? go('walk', R(...B.walk)) : go('run', R(...B.run)); else go(n, n === 'stop' ? B.stop : n === 'wait' ? B.wait : n === 'rset' ? B.rset : n === 'jset' ? B.jset : n === 'jup' ? R(...B.jup) : n === 'rup' ? R(...B.rup) : 1); }
      if (e.ph === 'walk' && rnd(s) < B.jump) go('jset', B.jset);
      const air = e.ph === 'fall' || e.ph === 'rfall', ground = em.feet.some(f => f.st === 'ST' || f.st === 'RL'); if (air && e.pt <= 0 && ground) { if (e.ph === 'fall') go('land', B.land); else go('run', R(...B.run)); }
      if (e.mc == null) e.mc = B.tab[1][g]; if (e.mf) { if (--e.mf % B.every === 0) l2msl(s, w, em.x + (e.d7 || to) * B.at[0] * PX, em.y + B.at[1] * PX, e.d7 || to, B.tab[2][g], MSLPW.big); if (e.mf <= 0) e.mc = B.tab[1][g]; }
      else if (--e.mc <= 0 && (m.x - em.x) * (e.d7 || to) > 0) e.mf = B.tab[0][g] * B.every;
      return (e.in4 = { mx: e.ph === 'stop' || e.ph === 'wait' || e.ph === 'land' || e.ph === 'jset' ? 0 : e.d7, jump: e.ph === 'jup' || e.ph === 'rup' }); },
    // 腕を回す量（1 フレームに 1/1024 周の何個分か。$060332A4 に渡す量。解析 56 の 1・4 章）：hv は強い機体（68 機の砲は R19）
    // レイノス2 任務 4 の強い機体（種類 $060A4A84。解析 36。実）：動く（70〜210 f）→ 約 68 f 撃ちつづける（ほぼ 1 フレームに 1 発。弾は 16 px／f、20 f で消える。記録 $06039218）をくり返す
    l2hv: (w, e, em, dt) => { const s = w.vs, m = w.m; e.pacc = (e.pacc || 0) + dt * FPS; if (e.pacc < 1 && e.ph) return { mx: e.ph === 'move' ? e.d7 : 0, jump: false }; e.pacc -= 1;
      if (!e.ph) { e.ph = 'move'; e.pt = 70 + Math.floor(rnd(s) * 140); e.d7 = m.x > em.x ? 1 : -1; }
      if (--e.pt <= 0) { if (e.ph === 'move') { e.ph = 'fire'; e.pt = 68; } else { e.ph = 'move'; e.pt = 70 + Math.floor(rnd(s) * 140); e.d7 = m.x > em.x ? 1 : -1; } }
      if (e.ph === 'move') { e.arm = turnTo(e.arm || 0, 0, L2TURN.hv); return { mx: e.d7, jump: rnd(s) < 1 / 128 }; }   // 撃たない間は同じ量で前へ戻す（$060A541E〜）。歩く間、毎フレーム（乱数 & 127）が 0 なら跳ぶ（$060A4D10。プ）。ほかに ＋04 の印が立っていても跳ぶ（前に段があるときと読める【推定】）
      const side = m.x > em.x ? 1 : -1, dx = Math.abs(m.x - em.x), dy = m.y - em.y + 16 * PX, want = Math.max(-0xC4 / 0x400 * 2 * Math.PI, Math.min(Math.PI / 2, Math.atan2(dy, dx)));   // ねらいの幅は前を 0 として上へ 90°・下へ 69°（$060332C4 が −$100〜＋$C4 に収める。1 周 $400。プ）。ねらうのは自機の 16 px 上
      e.arm = turnTo(e.arm || 0, want, L2TURN.hv); const a = e.arm;   // 〔訂正 試作 222〕腕は今の向きから 1 フレームに 12/1024 周ずつ寄せる（$060332A4、r10＋10 ＝ 12。解析 56 の 1 章。前は「すぐ向ける」）
      if (e.arms) return { mx: 0, jump: false, fire: true, ax: em.x + side * Math.cos(a) * 100 * PX, ay: em.y + Math.sin(a) * 100 * PX };   /* 一式の武器（試作 191）：撃ちつづける間、MG-120 の引き金を引いたまま（5 フレームに 1 発になる） */
      w.shots.push(l2b({ x: em.x + side * 14 * PX, y: em.y + 20 * PX, vx: side * Math.cos(a) * 16 * VPF, vy: Math.sin(a) * 16 * VPF, life: 20 / FPS, big: 0, own: 0, dmg: 0.82, art: 'shotEn' }, '06039218'));
      return { mx: 0, jump: false }; },
    48: (w, e, em) => { const s = w.vs, d = (s.X((s.f >> 10) & 1 ? S7.bossR : S7.bossL) - em.x) / PX; return { mx: e.age < 72 ? 0 : d < 0 ? -1 : d < 16 ? 0 : 1, jump: e.age >= 72 && s.my(em.y) >= 249 }; } };
  const R1B = { split: 1 / 2, walk: [4, 241], run: [2, 155], stop: 41, wait: 11, rset: 5, rup: [22, 32], jset: 8, jup: [22, 38], land: 8, jump: 1 / 256, every: 8, at: [8, 29], hp: 300,
    tab: [[24, 2, 2, 3, 3, 4], [6, 900, 600, 450, 330, 240], [120, 40, 30, 24, 18, 12]] };   // 上の l2w4（tab の 1 行目の難しさ 0 の 24 は使わない難しさの値【推定】）
  const V12 = { low: 40, hold: 63, half: 1 / 2, dmg: 8 };
  const VAI = { b14: 10, f8: 255, f5: 31, back: 48, dy: 32, mid: [80, 176], stop: [96, 128], v6C: -2, lead64: 256, to64: -80, hy64: 184 };   // 上の P7[54]・[102]・[104]・[108] と種類 64 の値（検証 13 章。f8・f5：数え ＋12 の下 8・5 ビット、back：66 の背中の側の間、dy・mid：68 の跳ぶ縦の差と歩く画面の横、stop：6C の止まる所（96＋乱数 0〜127）、v6C：6C の出る速さ px／f、lead64・to64・hy64：64 の始めの f と、その間の目標の画面の横、寄せる高さ ＋34）   // 上の P7[18]（場面 10 の種類 12）。dmg：弾の傷（種類 10 は 10。検証 12.2）
  const HP7 = { 50: 290, 54: 240, 56: 400, 48: 4450 };
  // 間合いの表（$84:A163・$84:A173）：最初の値だけ待ち、そのあとは表の値を順に待つたびに撃つ。0 で表の 2 つ目へもどる。
  const TLB388 = [5, 32, 32, 56, 72, 32, 12, 12], TL9293 = [5, 112, 12, 12], TLC78A = [80, 12, 12, 12, 12, 32], TLC38D = [16, 120, 12];
  const tlist = (e, L) => { if (e.tlI === undefined) { e.tlI = 0; e.tlC = L[0]; } if (--e.tlC > 0) return false; e.tlI = e.tlI + 1 < L.length ? e.tlI + 1 : (L === TLC78A ? 0 : 1); e.tlC = L[e.tlI]; return true; };
  const shotH = (w, x, y, dir, sp, dmg) => w.shots.push({ x, y, vx: dir * sp * VPF, vy: 0, life: 8, big: 1, own: 0, dmg, art: 'shotEn' });
  const bomb7 = (s, w, x, y, vx, vy, hang, dmg) => { const b = mk('v7bomb', 1, [3, 3], { x, y, ly: 1, inv: 1, col: '#e0c040', bvx: vx * PX, bvy: vy * PX, hang, dmg }); s.bombs.push(b); w.enemies.push(b); return b; };
  SCN[7] = {
    start(s, w) { const m = w.m; A.fullHp(w, 256); s.limL = 0; s.limR = null; s.todo = s.d.objs.map(o => ({ k: o[0], x: o[1], y: o[2], sub: o[3] })); s.bombs = []; s.act = []; s.tq = []; s.bq = []; say(s, '地上の基地。右の端のサイロへ進め', 5); },
    tick(s, w) { const m = w.m, px = s.mx(m.x), py = s.my(m.y);
      // くり返す地面：512 px 進むごとに、カメラの左の限界が進む（3 回まで）
      if (!s.boss) s.limL = Math.max(s.limL, Math.min(1536, Math.floor(s.camL / 512) * 512));
      // 出す
      for (const o of s.todo) { if (o.done || !band(s, o)) continue; o.done = 1; const x = s.X(o.x), y = s.Y(o.y); let e = null;
        if (o.k === 52) e = mk('v7fly', 360, [32, 12], { x, y, ly: 1, col: '#8a6a4a', n: 0, cd: 0, uv: 0 });
        else if (o.k === 46) e = mk('v7gun', 400, [19, 19], { ho: [7 * PX, -7 * PX], x, y, ly: 1, col: '#9a4a4a' });
        else if (o.k === ITEM) { itemBox(s, w, o); continue; }
        else if (o.k === 0) e = mk('v7barrel', 280, [28, 36], { ho: [0, -24 * PX], x, y, ly: 1, col: '#2f7a46', inWall: 1, ox: o.x, oy: o.y });   // 樽は地図の区画（地形）でもある（BARREL）。地形に当たった弾も効く（inWall）
        else if (o.k === 48) { s.bossAt = o; continue; }
        else if (HP7[o.k]) e = { type: 'suit', pset: 'v' + o.k, x, y, hp: HP7[o.k], hp0: HP7[o.k], k7: o.k, age: 0, home: x, pilot: P7[o.k], bn: 2, cd: o.k === 54 ? 5 : 16, sq: 0 };
        if (e) { e.k7 = o.k; s.act.push(e); w.enemies.push(e); } }
      // 中ボス：自機が横を通りすぎると起きる
      if (s.bossAt && !s.boss && px > s.bossAt.x) { const o = s.bossAt, e = s.boss = { type: 'suit', pset: 'v48', x: s.X(o.x), y: s.Y(o.y), hp: 4450, hp0: 4450, k7: 48, age: 0, pilot: P7[48], col: '#b05a3a' }; s.act.push(e); w.enemies.push(e); s.limL = s.camL; s.limR = S7.lockR; say(s, '大型のアサルトスーツが出た。倒さないと先へ進めない', 5, '97DE'); }
      for (const e of s.act) { if (e.hp <= 0) continue; e.age = (e.age || 0) + 1; const k = e.k7, ex = e.x, ey = e.y, on = Math.abs(s.mx(ex) - (s.camL + 128)) < 190, side = m.x > ex ? 1 : -1;
        if (k === 52) { e.x -= 1.5 * PX; if (e.n < 3 && e.x < m.x && --e.cd < 0) { bomb7(s, w, e.x + [22, 10, -2][e.n] * PX, e.y - 4 * PX, 0, 0, 16, 20).vart = 'v7missile'; e.n++; e.cd = 28; }
          if (e.n >= 3) { e.uv += 0.03125; e.y += e.uv * PX; } if (s.mx(e.x) < s.camL - 80 || s.my(e.y) < s.camT - 80) e.hp = 0; continue; }
        if (k === 46) { if (on && (s.f & 0x27) === 0) w.shots.push({ x: ex - 8 * PX, y: ey + 8 * PX, vx: -3 * VPF, vy: 3 * VPF, life: 8, big: 1, own: 0, dmg: 8, art: 'shotEn' }); continue; }
        if (k === 0 || !on) continue;
        const my = ey + 20 * PX, facing = (e.face || -1) === side;
        if (k === 50) { if (--e.cd < 0 && facing) { shotH(w, ex + side * 12 * PX, my, side, 2.5, 20); e.cd = 80 + Math.floor(rnd(s) * 32); } }
        else if (k === 54) { flee36(e);
          if (--e.cd <= 0) { e.cd = [112, 12, 12][e.sq++ % 3]; gun9FD5(w, e, [0, 20], 6); } }   // 〔試作 232〕武器 $84:9FD5 は先頭（$84:A104）で毎 f 自機の方へ向き直すので、逃げている間も撃つ（検証 16 章。前は向いている側だけ）
        else if (k === 56) { if (Math.abs(s.mx(ex) - 32 - px) >= 24 && --e.cd < 0) { shotH(w, ex + side * 24 * PX, my, side, 2, 6); if (++e.bn >= 3) { e.bn = 0; e.cd = 80; } else e.cd = 6; } }
        else if (k === 48 && e.age >= 72) { const c = e.age & 127, em = e.w && e.w.m, by = em ? em.y : my;
          { const fc = e.face || -1, want = Math.atan2(m.y - by, m.x - ex); if (e.gang == null) e.gang = fc > 0 ? 0 : Math.PI;   // 腕の砲の向き：1 フレームに 1/256 回転ずつ自機へ向け、前の半分にだけ向く（解析 21）
            let d = Math.atan2(Math.sin(want - e.gang), Math.cos(want - e.gang)); e.gang += A.clamp(d, -Math.PI / 128, Math.PI / 128);
            if (Math.cos(e.gang) * fc < 0) e.gang = Math.sin(e.gang) >= 0 ? Math.PI / 2 : -Math.PI / 2;
            if (c === 64 || c === 96) w.shots.push({ x: ex, y: by, vx: Math.cos(e.gang) * 3 * VPF, vy: Math.sin(e.gang) * 3 * VPF, life: 8, big: 1, own: 0, dmg: 8, art: 'shotEn' }); }
          if ((c === 0 || c === 16) && m.y <= by) bomb7(s, w, ex, by, (m.x - ex) / PX / 64, 3, 0, 16);
          if (em && em.vy < 0 && !(e.stompT > 0) && Math.abs(m.x - em.x) < 24 * PX && by - m.y > 20 * PX && by - m.y < 70 * PX) { A.hurt(w, 16); if (!w.ghost) m.vx += side * 2 * VPF; e.stompT = 30; }
          if (e.stompT > 0) e.stompT--;
          if (e.hp < S7.low && !e.said) { e.said = 1; say(s, '（通信）敵の動きが鈍ってきた', 4); } } }
      // 爆弾と山なりの弾：重力で落ちる。自機か地形に当たると消える
      for (const b of s.bombs) { if (b.hp <= 0) continue; b.t++; if (b.t > b.hang) { b.bvy -= S7.g * PX; b.x += b.bvx; b.y += b.bvy; }
        if (Math.abs(m.x - b.x) < 12 * PX && Math.abs(m.y - b.y) < 22 * PX) { A.hurt(w, b.dmg); b.hp = 0; m.ev.push(['boom', b.x, b.y]); }
        else if (b.t > b.hang + 4 && A.solidAt(b.x, b.y)) { b.hp = 0; m.ev.push(['boom', b.x, b.y]); } else if (b.t > 600) b.hp = 0; }
      s.bombs = s.bombs.filter(b => b.hp > 0);
      for (const e of s.act) if (e.hp > 0 && e !== s.boss && s.mx(e.x) < s.limL - 160) e.hp = 0;
      // 中ボスを倒したあと：カメラの右の限界が開く
      const b = s.boss; if (b && b.hp <= 0) { if (!b.deadT) { b.deadT = 1; say(s, '大型のアサルトスーツを倒した。先へ進め', 5); } else if (++b.deadT > 40 && s.limR != null) { s.limR += 4; if (s.limR >= s.W - 256) s.limR = null; } }
      for (const e of s.act) if (e.type === 'v7barrel' && e.hp <= 0 && !e.bq) { e.bq = 1; const B = BARREL, t = q => Math.floor(q / 16) * 16;   // 樽が壊れた（上の BARREL）
        for (const r of B.rows) for (const c of B.cols) s.tq.push([t(e.ox + c), t(e.oy + r)]);
        for (let k = 0; k < B.booms; k++) s.bq.push([s.f + (k >> 1), e.ox + (k ? (k & 1 ? -1 : 1) * Math.floor(rnd(s) * (B.j + 1)) : 0), e.oy + (k ? Math.floor(rnd(s) * (B.j + 1)) : 0)]); }
      if (s.tq.length) { const q = s.tq.shift(); s.carve(q[0], q[1], q[0] + 16, q[1] + 16); }   // 1 f に 1 区画
      for (const q of s.bq.filter(q => q[0] <= s.f)) m.ev.push(['boom', s.X(q[1]), s.Y(q[2])]); s.bq = s.bq.filter(q => q[0] > s.f);
      s.act = s.act.filter(e => e.hp > 0 || e === s.boss); w.enemies = w.enemies.filter(e => e.hp > 0);
      if (py > S7.pit && m.hp > 0) A.hurt(w, 999);
      if (px >= S7.silo && !s.result) { s.result = 'silo'; s.endT = 0; say(s, '（通信）シャトルの発射場に着いたが、遅かった', 5); }
      if (s.result && ++s.endT >= S7.end && !s.next) s.next = 8; },
    status(s) { const b = s.boss; return b && b.hp > 0 ? '　中ボスの耐久 ' + Math.ceil(b.hp) + '/4450' : ''; } };
  // ── 場面 8：打ち上がったシャトルを追う（原作のステージ5 の後半）。解析 17（実測）・19・22（プログラム） ──
  //  原作の自機は「自由に飛ぶ」処理（$82:8839：入力の向きへ 0.645 px／f²、最高 2.25 px／f）。重力の値 0x7600 は、落ちる物（外れた部品など）にだけ効く
  //  シャトル：左右の部品 2 個（耐久 2000 を 2 段ずつ）→ 4 段こわすと芯が出る（耐久 2000、そのあと 200 を 5 段）。段をこわすたびに数え（始め 11）が 1 減り、1 になると成功。合わせて 10 段、傷の合計 11000
  //  砲 2 門（耐久 各 1000。数えには関わらない）：弾の威力 14。護衛 2 機（耐久 各 400）：64 フレームごとに目標の点を選んで寄る
  //  残り時間 4320 フレーム（72 秒）。2160 で合図。0 になるとシャトルが上へ逃げて失敗。成功でも失敗でも次（場面 9）へ
  //  【案】場面を「シャトルと一緒に上がる枠」として無重力にした（自機は磁石の靴なしで飛ぶだけ）。THIRD LAW の物理でロケットの推力と重力をどう置くかは、調整の段階で決める
  //  部品と砲の位置は原作の表を絵に合わせた（解析 58 の 7 章）。当たりの箱は部品 40×192・砲 32×32（解析 68）。2 門は同時に撃つ（解析 77）。終わりのシャトルの動きと間（16 フレーム）、護衛の出る横の位置、本体に当たりが無いこと（解析 77）。護衛の動きと弾は解析 55 の 12 章
  const S8 = { time: 4320, half: 2160, end: 16, off: [384, -512], size: [208, 432], parts: [[-56, [2000, 2000]], [56, [2000, 2000]]],   /* 左右の部品と砲の位置は、表 $83:A820・A830・A7E6・A7EC の値を、つなぎ合わせたシャトルの絵（208×432。中心からのずれ）に合わせた。解析 58 の 7 章 */ core: [2000, 200, 200, 200, 200, 200], esc: [224, 320] };
  SCN[8] = {
    start(s, w) { const m = w.m; A.fullHp(w, 256); w.aMag = 0; s.clock = S8.time; s.left = 11; s.en = []; s.sx = s.X(256); s.sy = s.Y(200);
      const add = (type, hp, hr, o) => { const e = mk(type, hp, hr, Object.assign({ ly: 1 }, o)); s.en.push(e); w.enemies.push(e); return e; };
      s.add = add; s.body = add('v8body', 1, [0, 0], { ox: 0, oy: 0, inv: 1, col: '#c8c8d0' });   // 本体は絵（BG）だけで、敵の枠を持たない。当たりの箱は無い（弾は抜ける。解析 77）
      for (const q of S8.parts) add('v8part', q[1][0], [20, 96], { ox: q[0], oy: -62, stg: q[1].slice(1), col: '#a05a3a' });
      for (const k of [-1, 1]) add('v8gun', 1000, [16, 16], { ox: 4, oy: k < 0 ? 154 : -118, col: '#9a4a4a', gun: 1, k, gt: 0 });   // 2 門は同じフレームに撃つ（実：st_sc08_play で 64 フレームごとに 2 発が同時に出た。解析 77）
      say(s, 'シャトルを壊せ。相手は 1 機だけだ', 5); },
    tick(s, w) { const m = w.m; if (!s.result) { s.clock--; if (s.clock === S8.half) say(s, '（通信）シャトルの速さが上がっている。急げ', 4); }
      for (let k = 0; k < 2; k++) if (s.f === S8.esc[k]) s.add('v8esc', 400, [24, 16], { x: s.X(s.camL + 64 + (Math.floor(rnd(s) * 256) & 63)), y: s.Y(Math.min(s.camT + 272, s.H - 30)), esc: 1, col: '#7a8a5a', k, phys: 1, cen: 1, air: 1, vy0: 0, pset: 'suit', pilot: (w2, q) => ({ mx: q.pmx || 0, my: q.pmy || 0, jump: false }) });   // 試作 192：自機と同じ物理で動く（ユーザーの決定 2026-12-16）。原作は画面の下の外（縦 272）から出るが、そこは地図（高さ 512）の下の壁の中なので、壁のすぐ上から出す
      if (s.result && !s.gone8) { const n = s.result === 'win' ? 1 : s.msgT > 0 ? 0 : 2;   // 終わりのシャトル（$82:E4FA〜E58B。解析 77）：落とすと 1 フレームに 1 回、下へ 255/65536 px/f² ずつ速くなって動く。逃げられると、知らせの間は止まり、そのあと 1 フレームに 2 回、上へ 64/65536・255/65536 px/f² ずつ速くなっては動く
        for (let k = 0; k < n; k++) { s.v8 = (s.v8 || 0) + (s.result === 'win' ? 255 : -(k ? 255 : 64)) / 65536; s.sy -= s.v8 * PX; }
        const top = s.my(s.sy) - S8.size[1] / 2 - s.camT; if (s.result === 'win' ? top >= S8.off[0] : top < S8.off[1]) { s.gone8 = 1; s.endT = 0; } }   // シャトルの左上が画面の縦 384 より下（落とした）か −512 より上（逃げた）に出たら、16 フレームで場面の終わり
      for (const e of s.en) { if (e.hp <= 0 && !e.stg) continue; e.t++;
        if (e.esc) { const ex = s.mx(e.x), ey = s.my(e.y), top = s.camT;   // 護衛（$82:B981〜BA4F。解析 55 の 12 章）：下から 2 px／f で上がり、画面の縦 112 より上に来たら、64 フレームごとに目標を選んで寄る
          // 試作 192：場面 5 の敵（試作 180）と同じ作り。原作の操縦（上がる → 目標の点へ寄せる）を仮のパッドにし、2 px／f をこえる向きには噴かない【案：原作の寄せ方は最高 8 px／f ほどになるが、噴射では追えない】
          const pvx = e.w ? e.w.m.vx / VPF : 0, pvy = e.w ? -e.w.m.vy / VPF : 0;   // 画面の向き（下が＋）の速さ
          if (!e.up) { e.pmx = 0; e.pmy = pvy > -2 ? 1 : 0; if (ey - top < 112) { e.up = 1; e.tx = ex; e.ty = ey; } continue; }   // 下から 2 px／f で上がる（原作）。画面の縦 112 より上に来たら寄せ始める
          e.age = (e.age || 0) + 1;   // 護衛の数え（age。e.t は物理の処理も使うので、別に持つ）
          if (e.age % 64 === 0) { e.tx = s.camL + Math.floor(rnd(s) * 256); const r = Math.floor(rnd(s) * 256) & 0x37; e.ty = r ? top + r + 32 : s.my(m.y) - 8; }   // 横は画面の 0〜255、縦はほとんど画面の上のほう（32〜87）、ときどき自機の少し上
          e.ty++; { const gx = e.tx - ex, gy = e.ty - ey;   // 原作：速さ ＝（速さ ＋ 距離÷32）÷2（$82:E6AF）。ここでは目標の向きへパッドを倒す
            e.pmx = Math.abs(gx) < 6 ? 0 : Math.sign(gx); if (e.pmx * pvx >= 2) e.pmx = 0; let py = Math.abs(gy) < 6 ? 0 : Math.sign(gy); if (py * pvy >= 2) py = 0; e.pmy = -py; }
          const c = s.f & 127; if (c < 64 && (c & 7) === 2) { const dx = s.mx(m.x) - ex, ad = Math.abs(dx), i = ad >= 64 ? 2 : ad >= 32 ? 1 : 0, sd = dx < 0 ? -1 : 1;   // 弾（$84:B204）：自機との横の差で 3 通り。近い（32 未満）は真下へ 2、中ほどは斜め (1, 1)、遠い（64 以上）は横へ 2 px／f。威力 14
            w.shots.push({ x: s.X(ex + sd * [0, 12, 28][i]), y: s.Y(ey + [29, 27, 8][i]), vx: sd * [0, 1, 2][i] * VPF, vy: -[2, 1, 0][i] * VPF, life: 8, big: 1, own: 0, dmg: 14, art: 'shotEn' }); }
          continue; }
        e.x = s.sx + e.ox * PX; e.y = s.sy - e.oy * PX;
        if (e.gun && !s.result) { const want = Math.atan2(m.y - e.y, m.x - e.x); if (e.gang == null) e.gang = want; const d = Math.atan2(Math.sin(want - e.gang), Math.cos(want - e.gang)); e.gang += A.clamp(d, -Math.PI / 64, Math.PI / 64);   // 砲（$82:BAC4〜。解析 55 の 12 章）：1 フレームに 2/256 回転ずつ自機へ向く
          if (++e.gt >= 64) { e.gt = 0; w.shots.push({ x: e.x + Math.cos(e.gang) * 16 * PX, y: e.y + Math.sin(e.gang) * 16 * PX, vx: Math.cos(e.gang) * 2.5 * VPF, vy: Math.sin(e.gang) * 2.5 * VPF, life: 8, big: 1, own: 0, dmg: 14, art: 'shotEn' }); } }   // 64 フレームごと（$2E ＝ 0x40。$84:AE77）、砲の向きへ 2.5 px／f、威力 14（$84:9F35・9FAE）
        if (e.stg && e.hp <= 0) { s.left--; for (let k = 0; k < 4; k++) m.ev.push(['boom', e.x + (rnd(s) - 0.5) * 30 * PX, e.y + (rnd(s) - 0.5) * 60 * PX]);
          if (e.stg.length) e.hp = e.hp0 = e.stg.shift(); else e.stg = null;
          if (s.left === 7) s.add('v8part', S8.core[0], [10, 30], { ox: 0, oy: 30, stg: S8.core.slice(1), col: '#d0a040' });
          say(s, 'シャトルの部品を壊した（残り ' + (s.left - 1) + ' 段）', 3, s.said980A ? undefined : (s.said980A = '980A')); } }
      s.en = s.en.filter(e => e.hp > 0 || e.stg); w.enemies = w.enemies.filter(e => e.hp > 0 || e.stg);
      if (!s.result) { if (s.left <= 1) { s.result = 'win'; s.endT = 0; say(s, 'MISSION COMPLETE　シャトルを落とした', 6, ['98C0', '98E9']); }
        else if (s.clock <= 0) { s.result = 'fail'; s.endT = 0; say(s, 'MISSION FAILED　シャトルは大気圏を離れた', 6, ['9876', '9895']); } }
      else if (s.gone8 && ++s.endT >= S8.end && !s.next) s.next = 9; },
    status(s) { return '　シャトル 残り ' + Math.max(0, s.left - 1) + ' 段　残り ' + Math.max(0, Math.ceil(s.clock / 60)) + ' 秒'; } };
  // ── 場面 9：雪の森（原作のステージ6 の始め）。解析 18（実測）・23・24（プログラム） ──
  //  耐久力 2000 の敵（$82:CB84）が 1 機ずつ、3 回来る。動きは台本：4 本の台本（表 $83:B3AA）から乱数で 1 本を選び、時刻ごとに「目標の横の位置（画面の中の x）」と「跳ねる速さ（上へ 2 か 4 px／f）」を入れる。台本の終わりで次の 1 本を選び直す
  //  投げる物（$82:CBBA）：重力で落ちて跳ねる。当たると傷 20。3 機目を倒すと、敵のアサルトスーツ 4 機（種類 36、耐久 240。場面 7 と同じ決まり）。右の端で場面 10 へ
  //  敵の当たりの箱は 64×32（$83:B1E7。解析 67）。4 機と戦う間は、画面が進み、自機は走りつづける（場面 16 と同じ autoScroll。速さは autoScroll の注。解析 76、ユーザーの決定 2026-12-16）。地図の横 0〜512 は 512 px ごとに同じ形なので、その区切りを画面の先へ並べ足し、残りの地図（512〜）はいちばん先に置く。4 機のあとは並べ足すのをやめ、自機は残りの地図を歩く。場面を抜ける所：原作の進み具合（$7E19A0）が 0x16 でなくなると、出口の見張り（$82:CB33 → $82:CB5A → $84:A3E7）に替わり、自機の横（原作の座標）−右の限界（$19CA）が 200 以上で場面を終える（プ。実：st_sc09_late で画面の右の限界 1280・自機の横 1481 のフレームに終わりの待ちが立った。解析 79）。ここでは 4 機を倒したら見張りを始める【推定：$19A0 の変わる時と 4 機の後が同じか未確認】。敵の横の寄り方は $82:E6B2（解析 55）
  const S9 = { scr: [[[48, 'x', 192], [88, 'j', 4], [96, 'x', 208], [161, 'x', 64], [320, 'x', 128], [321, 'j', 2], [384, 'x', 192], [400, 'x', 224], [448, 'x', 112], [576, 'e']],
    [[32, 'j', 2], [96, 'x', 64], [160, 'x', 208], [320, 'x', 128], [384, 'x', 160], [400, 'j', 2], [544, 'x', 64], [552, 'j', 4], [640, 'x', 192], [672, 'e']],
    [[48, 'x', 32], [88, 'j', 2], [96, 'x', 160], [160, 'j', 4], [256, 'x', 64], [272, 'e']],
    [[32, 'x', 128], [96, 'j', 2], [104, 'x', 208], [160, 'j', 4], [176, 'x', 32], [208, 'e']]], g: 0.1484, loop: 512, dec: 0x800 / 65536 };   // dec：4 機目のあと画面が遅くなる割合（px／f²。解析 84 の 6 章）
  SCN[9] = {
    start(s, w) { const m = w.m; A.fullHp(w, 256); s.bombs = []; s.act = []; s.kills = 0; s.wait = 120; s.todo = s.d.objs ? s.d.objs.map(o => ({ k: o[0], x: o[1], y: o[2], sub: o[3] })) : []; s.reps = 1; say(s, '雪の森。浮いて来る敵を 4 機倒せ', 5); },
    tick(s, w) { const m = w.m, px = s.mx(m.x);
      if (!s.boss && s.kills < 4 && --s.wait <= 0) { const k = s.kills, sx = [320, -64, 320, 128][k];   // 4 機が 1 機ずつ：右から、左から、右から、最後は下から跳び上がる（表 $83:B1FC〜B21C。解析 33）
        const e = s.boss = mk('v9boss', 2000, [32, 16], { x: s.X(s.camL + sx), y: k === 3 ? s.Y(s.camT + 250) : m.y + 40 * PX, ly: 1, col: '#9aa8c0', sc: S9.scr[Math.floor(rnd(s) * 4)], ph: 0, t: 0, gx: k === 1 ? 64 : 192, uv: k === 3 ? 8 : 0, op: 0 }); w.enemies.push(e); say(s, '敵が来る（' + (k + 1) + '/4）', 3); }
      const e = s.boss; if (e) { if (e.hp <= 0) { s.boss = null; s.kills++; s.wait = [256, 128, 128, 256][Math.min(3, s.kills)]; if (s.kills >= 4) say(s, '4 機とも倒した。右へ進め', 5); }
        else { e.t++; while (e.ph < e.sc.length && e.t >= e.sc[e.ph][0]) { const q = e.sc[e.ph++]; if (q[1] === 'x') e.gx = q[2]; else if (q[1] === 'j') e.uv = q[2]; else { e.sc = S9.scr[Math.floor(rnd(s) * 4)]; e.ph = 0; e.t = 0; } }
          e.vxp = ((e.vxp || 0) + (s.camL + e.gx - s.mx(e.x)) / 32) / 2; e.x += e.vxp * PX;   /* 横：速さ ＝（速さ ＋ 目標までの距離÷32）÷2（$82:E6B2。解析 55） */ e.uv -= S9.g; e.y += e.uv * PX; const g = A.groundAt(e.x, e.y + 40 * PX) + 20 * PX; if (e.y < g) { e.y = g; e.uv = Math.max(0, e.uv); }
          const esx = s.mx(e.x) - s.camL; if (esx < 64) e.op = Math.max(0, e.op - 1); else { e.op = (e.op + 1) % 182; if (e.op === 44 || e.op === 114) bomb7(s, w, e.x, e.y, -1.125, 1.75, 0, 20); }   // ふたの開け閉め（1 回り 182 フレーム）。開く途中で 2 回、傷 20 の物を左上へ投げる（横 −1.125、縦 −1.75 px／f。$84:BE5C〜）。画面の左の端（横 64 より左）では投げない
          if (tlist(e, TLB388) && m.x - e.x >= 64 * PX && e.y >= m.y - 64 * PX) shotH(w, e.x + 12 * PX, e.y, 1, 3.5, 12); } }   // 自機より 64 px 以上左にいて、自機より 64 px 以上下でないとき、右へ速い弾（3.5 px／f。$84:BE1B〜）。間合いの表は $83:B388（5 のあと 32・32・56・72・32・12・12 のくり返し。実：st_sc09_late の敵の ＋30・＋32）、傷 12（弾のひな形 $83:B354 の ＋0A）。解析 67
      // 画面が進む区間（解析 76）：地図の横 0〜512 の区切りを s.reps 回並べ、その先に残りの地図。画面の 3 区切り先まで並べておく。並べ足した分だけ、残りの地図の物と出口も先へ
      if (s.kills < 4) { const n = Math.max(s.reps, Math.floor(s.camL / S9.loop) + 3); if (n > s.reps) { s.reps = n; const L = S9.loop, segs = [];
          for (let k = 0; k < n; k++) segs.push([0, L, k * L]); segs.push([L, s.d.W, n * L]); s.layout(segs); s.solids(); } }
      // 4 機目のあと（$84:8FAD。解析 84 の 6 章。試作 221）：画面は区切り（S9.loop の倍数）まで同じ速さで進み、そこから毎フレーム dec ずつ遅くなって止まる。止まってから出口の見張り（$84:A3E7）が始まる
      //  原作は 4 機目から 99 フレームで画面の横 512 に着いて遅くなりはじめ、160 フレームで止まった（計 259 フレーム）。区切りで遅くなりはじめるとしたのは【推定】。遅くなる割合は原作の値（画面の速さは脚の最高速なので、止まるまでのフレーム数は原作より短い）
      if (s.kills >= 4 && s.k9 == null) { s.k9 = 1; s.b9 = (Math.floor(s.camL / S9.loop) + 1) * S9.loop; }
      if (s.k9 > 0 && s.camL >= s.b9) s.k9 = Math.max(0, s.k9 - S9.dec / (A.P.vWalk / PX / FPS));
      autoScroll(s, (s.kills < 4 || s.k9 > 0) && m.hp > 0, m, s.k9);
      const sh = (s.reps - 1) * S9.loop;   // 残りの地図を置いた横のずれ
      // 3 機のあと：敵のアサルトスーツ 4 機（場面 7 の種類 36 と同じ）
      if (s.kills >= 4) for (const o of s.todo) { if (o.done || !band(s, { x: o.x + sh, y: o.y })) continue; o.done = 1; const q = { type: 'suit', pset: 'v54', x: s.X(o.x + sh), y: s.Y(o.y), hp: 240, hp0: 240, k7: 54, age: 0, pilot: P7[54], cd: 5, sq: 0 }; s.act.push(q); w.enemies.push(q); }
      for (const q of s.act) { if (q.hp <= 0) continue; q.age++; flee36(q); const side = m.x > q.x ? 1 : -1; if (--q.cd <= 0) { q.cd = [112, 12, 12][q.sq++ % 3]; gun9FD5(w, q, [0, 20], 6); } }   // 〔試作 233〕向きの条件を外し、撃てる向きを入れた（検証 16・17 章）
      for (const b of s.bombs) { if (b.hp <= 0) continue; b.t++; b.bvy -= S7.g * PX; b.x += b.bvx; b.y += b.bvy;
        if (Math.abs(m.x - b.x) < 12 * PX && Math.abs(m.y - b.y) < 22 * PX) { A.hurt(w, b.dmg); b.hp = 0; m.ev.push(['boom', b.x, b.y]); } else if (b.t > 4 && A.solidAt(b.x, b.y)) { if (b.bn) { b.hp = 0; m.ev.push(['boom', b.x, b.y]); } else { b.bn = 1; b.bvy = Math.abs(b.bvy) * 0.5; b.y += 4 * PX; } } else if (b.t > 600) b.hp = 0; }
      s.bombs = s.bombs.filter(b => b.hp > 0); s.act = s.act.filter(q => q.hp > 0); w.enemies = w.enemies.filter(q => q.hp > 0);
      if (s.k9 === 0 && pastExit(px - sh, s.d.W - 256) && !s.next) s.next = 10; },   // 終わりの物体（$84:A3E7）。右の限界は地図の幅 − 256
    status(s) { return '　敵 ' + Math.min(4, s.kills) + '/4' + (s.boss ? '　耐久 ' + Math.ceil(s.boss.hp) + '/2000' : ''); } };
  // ── 場面 10：洞くつと基地（原作のステージ6 の中ほど）。解析 18（実測）・25（プログラム。一部） ──
  //  種類 60（33 個、耐久 160）：動かない。触れると傷 20。種類 58（16 個、実測の耐久 1600）：隠れていて、自機が触れる範囲に入ると（乱数 0〜63 フレーム待って）現れて襲う
  //  種類 5C（1 個）：自機が地図の縦 472〜524 の高さに来ると動き出し、右へ走る。カメラの右の限界を押し広げる。触れると傷 24 と右への押し（4 px／f）
  //  （試作 137 で直した古い注：種類 58・5C・5A・5E はその後入れた。解析 56・62・63）種類 12 の出る条件は崩れる岩の出来事（解析 74）、5E が出す物は乗れない（解析 75）。種類 5C の傷と押し出しは $82:CC84（解析 75）。
  //   暗い画面（自機の前だけ明るい）は page.html で描く（解析 45）。場面を抜ける所は種類 5E が持つ終わりの物体（pastExit。解析 80）。試作 205 までの「x 4400 以上・y 260 以下」（解析 18 の実測の範囲）は取りやめ
  SCN[10] = {
    start(s, w) { const m = w.m; A.fullHp(w, 256); s.act = []; s.todo = (s.d.objs || []).map(o => ({ k: o[0], x: o[1], y: o[2], sub: o[3] })); s.flag12 = 0; say(s, '洞くつと基地。右上の出口へ', 5); },   // 印 $7E19D4 は場面 10 の始めで 0（実機の状態ファイル st_sc10_play。解析 42）
    tick(s, w) { const m = w.m, px = s.mx(m.x), py = s.my(m.y);
      for (const o of s.todo) { if (o.done || Math.abs(o.x - (s.camL + 128)) > 190) continue; let e = null;
        if (o.k === 96) e = mk('v10mine', 160, [8, 8], { x: s.X(o.x), y: s.Y(o.y), ly: 1, col: '#8a4a6a' });
        else if (o.k === 88) { if (s.wormDead || s.worm || s.wormWait > 0 || Math.abs(o.x - px) > 40 || Math.abs(o.y - py) > 48) continue;   // 種類 58：16 個の穴にひそむ「1 匹」の長い敵（解析 32）。自機が穴に触れると、その穴から出る。同時に出るのは 1 匹だけ
          const hd = mk('v10worm', s.wormHp || 1600, [10, 10], { x: s.X(o.x), y: s.Y(o.y), ly: 1, col: '#6a7a4a', ang: Math.atan2(m.y - s.Y(o.y), m.x - s.X(o.x)), trail: [], life: 0 }); hd.k = 88; s.worm = hd; s.act.push(hd); w.enemies.push(hd); if (!s.wormSaid) { s.wormSaid = 1; say(s, '穴から何かが出てくる', 3, '9A77'); } continue; }
        else if (o.k === 92) { e = mk('v10run', 1, [24, 16], { x: s.X(2264), y: s.Y(432), ly: 1, inv: 1, col: '#a07030', artOff: [195, 0], noflip: 1 }); s.flag12 = 0; }   // 出る位置は地図の (2264, 432) に決め打ち（$84:BF9B〜BFB1。表の位置 2760 は出す合図の所）。腕は BG の 2 枚目の面に描かれ、物の位置から右へ 195〜319 px・下へ 0〜108 px（実。解析 62）   // 5C を出すとき印 $7E19D4 を 0 にする（$84:BFD1。解析 39）
        // 種類 12（解析 39）：敵のアサルトスーツ（ステージ1 と同じ処理 $82:9EE1、ひな形 $83:A081、耐久力 280）。印 $7E19D4 が 0 でないときだけ出る（$84:C080）。
        // 印は場面の中の出来事で立つ（$82:CA10 など）。試作も始めは 0 で、長い敵のあとの崩れる岩の出来事で立ち（解析 42・74）、5C が出ると消える
        else if (o.k === 18) { if (!s.flag12) { o.done = 0; continue; } e = { type: 'suit', pset: 'v18', x: s.X(o.x), y: A.groundAt(s.X(o.x), s.Y(o.y - 20)), hp: 280, hp0: 280, k7: 18, age: 0, pilot: P7[18], cd: 64 }; if (e.y < -1e8) e.y = s.Y(o.y); }
        else if (o.k === 90) e = mk('v10walk', 256, [8, 8], { x: s.X(o.x), y: s.Y(o.y), ly: 1, col: '#7a6a8a', dir: -1, cd: 120 });
        // 種類 5E（解析 34・38）：カメラが横 3904・縦 448 に入ると知らせ。そのあと 128 フレームごとに物を 1 つ出す（$84:C053、ひな形 $83:B554、処理 $82:CAEE）。
        // 出た物：耐久力 2000、右上へ 0.75 px/f ずつ（横 +0.75・縦 −0.75）動き、地図の横 4544 で止まる。体当たりや弾の処理は見つからない。処理 $82:CAEE を読んだ（解析 75。プ）：地図の横 4544 で止まり、4640 以上で消える。毎フレーム、画面の中なら絵（$83:B58B、動きの表 $83:B5A4）を描くだけで、自機に触れる処理も、乗せる処理も無い。だから足場ではない。絵は処理 $82:CAEE の物を注入して撮った原作の絵（vx_v10drift ＝ scene10/pin_CAEE。砲の付いた機械に見える。解析 54・79）
        else if (o.k === 94) { o.done = 1; s.src5e = o; s.t5e = 0; continue; }   // 5E は出たときから、128 フレームごとに物を出し（$84:C053）、終わりの物体として出口を見る（$84:A3E7）。知らせだけが画面の位置を待つ（$82:CAC4〜CAEA。解析 80。試作 205 までは知らせのあとに物を出し始め、知らせの条件も「画面の横 3648・自機の縦 348」とずれていた）
        else if (o.k === ITEM) { itemBox(s, w, o); continue; }
        else { o.done = 1; continue; }
        o.done = 1; e.k = o.k; s.act.push(e); w.enemies.push(e); }
      if (s.src5e && !s.said5e && s.camL >= 3904 && s.camT >= 448) { s.said5e = 1; say(s, '（通信）出口は近い', 4, '9AFC'); }   // 画面の横 3904（$0F40）・縦 448（$01C0）以上（$82:CAC4）
      if (s.src5e && ++s.t5e % 128 === 0) { const o = s.src5e, e = mk('v10drift', 2000, [32, 32], { ho: [8 * PX, -16 * PX], x: s.X(o.x), y: s.Y(o.y), ly: 1, col: '#6a6a7a' }); e.k = 0x5F; e.t = 0; s.act.push(e); w.enemies.push(e); }   /* 5E が出す物（ひな形 $83:B554、処理 $82:CAEE）。印の 0x5F は試作の中だけの呼び名（種類 5F は別の敵。解析 63 の訂正） */
      for (const e of s.act) { if (e.hp <= 0) continue; e.t++; if (e.k === 0x5F) { if (s.mx(e.x) < 4544) { e.x += 0.75 * PX; e.y += 0.75 * PX; } continue; } if (e.k === 18) { e.age++; blink14(e); if (tlist(e, TL9293)) gun9FD5(w, e, [12, 20], V12.dmg); continue; }   /* 〔試作 233〕撃てる向き（vAim）を入れた。前の「横 40 px 以上」は出所の無い仮の条件だった */   /* 威力 8・銃口 ±12（組 $83:A0C5 の ＋2C・＋26。解析 55 の 11 章） */ const near = Math.abs(m.x - e.x) < (e.hr[0] + 10 * PX) && Math.abs(m.y - e.y) < (e.hr[1] + 20 * PX);
        // 種類 5A（$82:CDBC。解析 34・75）：下の通路を歩く敵。32 フレームごとに乱数で左か右を選ぶ。耐久力 256（ひな形 $83:B7EA）。速さは毎フレーム 0.145 px／f ずつ変わり 1.0 px／f まで（組 $83:B7FC ＋0C、実も同じ）。跳ねる。撃つ入力は入るが、注入して 600 フレーム見た間、弾も触れた傷も無かった（実。解析 75）。試作 195 から撃たない。跳ねる動きは入れていない
        if (e.k === 90) { if (e.t % 32 === 0) e.dir = rnd(s) < 0.5 ? 1 : -1; e.v5a = A.clamp((e.v5a || 0) + e.dir * 0x2500 / 65536, -1, 1); const nx = e.x + e.v5a * PX, mxn = s.mx(nx); if (mxn > 232 && mxn < 1600) e.x = nx; else e.v5a = 0; }
        else if (e.k === 96) { if (near) { A.hurt(w, 20); if (!w.ghost) { const L = Math.hypot(m.x - e.x, m.y - e.y) || 1; A.impulse(m, e.x, e.y, A.P.M * 1.5 * VPF * (m.x - e.x) / L, A.P.M * 1.5 * VPF * (m.y - e.y) / L); } e.hp = 0; m.ev.push(['boom', e.x, e.y]); } }   // 種類 60（$82:CBFD。解析 83 の 5 章）：触れると 1 回だけ傷 20、物は爆発して消える。原作は自機を物から離れる向きへ 1.5 px／f にする：THIRD LAW は爆発の力積（質量 × 1.5 px／f）で押す
        else if (e.k === 88) { e.life++; const ph = (e.life - 1) % 96 + 1; if (e.tgt === undefined) e.tgt = e.ang; if (ph >= 32 && ph < 48) e.tgt = Math.round(Math.atan2(m.y - e.y, m.x - e.x) / (Math.PI / 16)) * (Math.PI / 16);   /* 向きを決め直すのは 96 フレームの周期のうち 32〜47 フレーム目の 16 フレームだけ（台本 $83:9916：時 32 で ＋32 に −16、時 96 で 0、そのあと始めへ。$84:C1A3 は ＋32 が負の間だけ自機への向きを 32 方位で目標にする。目標へは毎フレーム回りつづける）。解析 71 */ let da = e.tgt - e.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); e.ang += A.clamp(da, -0.0138, 0.0138); e.x += Math.cos(e.ang) * 2 * PX; e.y += Math.sin(e.ang) * 2 * PX;   // 頭（$82:CA2A。解析 56 の 4 章）：自機のほうへ向きを少しずつ変えながら 2 px／f で進む（速さの段 16 を 4 で割る）。回る速さは 1 フレームに 144／65536 回転（穴の値の組 $83:986C など。1 つだけ 400）。向きを決め直す時は 96 フレームごとの 16 フレーム（解析 71）
          e.trail.push([e.x, e.y]); if (e.trail.length > 8 * 17 + 1) e.trail.shift(); e.seg = []; for (let k = 1; k <= 8; k++) { const q = e.trail[e.trail.length - 1 - k * 17]; if (q) e.seg.push(q); }
          const hit = near || e.seg.some(q => Math.abs(m.x - q[0]) < 14 * PX && Math.abs(m.y - q[1]) < 24 * PX); if (hit && e.life % 8 === 0) A.hurt(w, 16);   // 体は 17 フレームおきに出て頭の道をたどる。触れていると 8 フレームごとに傷 16（$82:CAA3〜CABF）
          if (A.solidAt(e.x, e.y)) { if (e.air) e.inT = (e.inT || 0) + 1; } else { e.air = 1; e.inT = 0; } if (e.inT >= 16 || e.life > 1800) { s.wormHp = e.hp; e.hp = 0; e.back = 1; } }   // 一度空中に出たあと、地形の中に 16 フレームいると穴へ戻る（$84:C286）。耐久力は持ちこす。1800 フレームは試作の安全弁
        else if (e.k === 92) { if (!e.go && py >= 472 && py <= 524) { e.go = 1; say(s, '何かが走ってくる', 3); } if (e.go) { e.x += 2 * PX; const ax0 = s.mx(e.x), ay0 = s.my(e.y), arm = px + 10 > ax0 + 208 && px - 10 < ax0 + 304 && py + 20 > ay0 && py - 20 < ay0 + 112;   /* 当たりの箱 $83:B840（横 208〜304、縦 0〜112）と自機の箱 20×40（解析 66） */ if (arm) { A.hurt(w, 24); if (!w.ghost) m.vx = 4 * VPF; }   /* 触れているフレームごとに傷 24、自機の横の速さを ＋4 px／f にする（$82:CC84〜CC99。解析 75。プ）。試作 194 までは 30 フレームに 1 回とした仮の値だった */ if (s.mx(e.x) > s.W) e.hp = 0; } } }
      s.act = s.act.filter(e => e.hp > 0); w.enemies = w.enemies.filter(e => e.hp > 0);
      if (s.worm && s.worm.hp <= 0) { if (!s.worm.back) { s.wormDead = 1; say(s, '長い敵を倒した', 3, '9A87'); } s.worm = null; s.wormWait = Math.floor(rnd(s) * 64); } if (s.wormWait > 0) s.wormWait--;
      if (s.wormDead && !s.ev392 && 392 - s.camL >= 48 && 392 - s.camL < 208) { s.ev392 = 1; s.flag12 = 1; m.ev.push(['boom', s.X(392), s.Y(280)]); s.carve(368, 256, 416, 304); s.gone.push([352, 256, 432, 320, 'vx_v10hole']); say(s, '奥で岩が崩れて、下への穴が開いた', 3); }   // 長い敵がいなくなると、穴の物は「横 392・縦 280 が画面のまん中（横 48〜207）に来るのを待つ」状態（$82:C9E5）になり、来たら物を出し（$85:81CE）、揺れ 48 f（$19A6）、印 $7E19D4 と $19F6 を 1 増やし、音を出し、$81:8AE7 で色の組 12 を替える。物（$82:F6BB）が地図のブロック 5×4（横 22〜26・縦 16〜19 ＝ 地図の横 352〜432・縦 256〜320）を 1 フレームに 1 つずつ書きかえ、横 368〜416・縦 256〜304 の岩が抜けて、上の洞くつと下の通路がつながる（解析 74。プ＋実）。崩れたあとの絵は、書きかえ後のブロックで描いた原作の地図の一部（vx_v10hole。romtools/scratch/valken/s10_hole_art.py。解析 79）。言葉は、ほかの出来事と同じく試作の案内（原作は揺れと音だけ）   // 戻ったあとは 0〜63 フレームの乱数の待ち（$82:C9D0）。頭を倒すと、もう出ない（$7E007C）
      if (s.src5e && pastExit(px, s.W - 256) && !s.next) s.next = 11; },   // 右の限界は地図の幅 − 256（実：4352）
    status(s) { return ''; } };
  // ── 場面 11：対空砲の列（原作のステージ6 の終わり）。解析 18（実測）・19（プログラム） ──
  //  対空砲 8 門（耐久 各 2000）が空の母艦を撃っている。ほかに壊せる砲台 9 個（耐久 各 300。成功には関わらない）と、飛ぶボス（耐久 4500。落ちる弾は威力 16）
  //  時計 3835 までに対空砲を残していると、母艦が落ちて失敗（原作はゲームオーバー）。成功は「対空砲 8 門」と「飛ぶボスを倒す」がそろったとき
  //  対空砲の位置は原作の並び（解析 65）。成功の 2 つ目の条件は飛ぶボスを倒すこと（解析 19 の 12.1 で確定。倒れたとき $7E0218 が 0xFFFF。$82:D0A0 の DEC）。飛ぶボスの動きは解析 30・55（$82:CE10〜）
  //   失敗のあと（文を出して同じ場面をやり直す）、成功のあと（320 フレームで文、400 フレームで次へ：これは原作の値）。次の場面は 12
  const S11 = { fail: 3835, msg: 320, end: 400 };
  SCN[11] = {
    start(s, w) { const m = w.m; A.fullHp(w, 256); s.clock = 0; s.guns = []; s.bombs = []; const os = (s.d.objs || []);
      os.forEach(o => { const b = mk('v11bat', 300, [16, 16], { ho: [8 * PX, -8 * PX], x: s.X(o[1]), y: s.Y(o[2]), ly: 1, col: '#7a6a4a' }); w.enemies.push(b); });
      for (let k = 0; k < 8; k++) { const g = mk('v11gun', 2000, [32, 32], { ho: [8 * PX, -16 * PX], x: s.X(128 + 192 * k), y: s.Y(416), ly: 1, col: '#9a4a4a' }); s.guns.push(g); w.enemies.push(g); }   // 対空砲 8 門：横 128〜1472 を 192 おき、縦 416（実：状態 st_sc11_play の進行役の並び $7E1012〜。出す処理 $84:F669〜、ひな形 $83:F290。解析 65）
      s.boss = mk('v11boss', 4500, [56, 16], { ho: [8 * PX, 8 * PX], x: m.x + 200 * PX, y: m.y + 120 * PX, ly: 1, col: '#5a6a8a' }); w.enemies.push(s.boss); say(s, '対空砲 8 門を壊せ。母艦が撃たれている', 5); },
    tick(s, w) { const m = w.m, b = s.boss; if (!s.result) s.clock++;
      if (b && b.hp > 0) { b.t++;   // 飛ぶボス（$82:CE10〜。解析 30）：ふだんは 128 フレームごとに乱数で横の行き先を変え、高さ 128 へ寄る。自機より上にいるとき、横が 32 px 以内なら 32 フレームごとに弾を 3 つ落とし、ときどき（1 フレームに 1/32）突進に移る
        let bx = s.mx(b.x), by = s.my(b.y); const px = s.mx(m.x), py = s.my(m.y); if (b.vxp == null) { b.vxp = 0; b.vyp = 0; b.ph = 0; b.pt = 0; b.tx = bx; b.ty = s.camT + 128; }
        if (b.ph === 0) { if (b.t % 128 === 0) b.tx = s.camL + rnd(s) * 512 - 128; b.ty = s.camT + 128;
          if (by < py) { if (s.f % 32 === 0 && Math.abs(px - bx) < 32) for (let k = 0; k < 3; k++) bomb7(s, w, b.x + (rnd(s) * 2 - 1) * 8 * PX, b.y + 20 * PX, 0, 0, 0, 16);
            if (Math.abs(b.vxp) < 0.5 && rnd(s) < 1 / 32) { b.ph = 1; b.pt = 80; b.vxp = 0; b.vyp = 0; } } }
        else if (b.ph === 1) { if (--b.pt <= 0) { b.ph = 2; b.pt = 240; b.tx = px; b.ty = py; } }                                  // 突進の前：40＋40 フレーム止まる
        else { if (s.f % 64 === 0) { b.tx = px; b.ty = py; } if (--b.pt <= 0) { b.ph = 0; b.ty = s.camT + 128; }                  // 突進：240 フレーム、64 フレームごとに自機の位置をねらい直す。当たると 24 の傷と、はじき飛ばし
          if (Math.abs(px - bx) < 24 && Math.abs(py - by) < 24 && !b.hitT) { A.hurt(w, 24); m.vx += (px > bx ? 1 : -1) * 3 * VPF; b.hitT = 30; } }
        if (b.hitT) b.hitT--;
        if (b.ph !== 1) { const ax = b.tx > bx ? (b.vxp < 0 ? 0x2000 : 0x800) : b.tx < bx ? -(b.vxp > 0 ? 0x2000 : 0x800) : 0, sy = by - s.camT; b.vxp = A.clamp(b.vxp + ax / 65536, -4, 4); b.vyp = A.clamp(b.vyp + (sy < 0 ? 0x3FF : sy >= 256 ? -0x3FF : b.ty < by ? -0x1FF : 0xFF) / 65536, -4, 4); }   // 横は目標へ 0x800、逆向きに動いているときは 0x2000（表 $83:BB05。$82:E70F）。縦は目標より下なら −0x1FF、上なら ＋0xFF、画面の外なら 0x3FF で戻す（$82:CE58）。速さは ±4 px／f で頭打ち（$82:CE89〜）
        bx += b.vxp; by = A.clamp(by + b.vyp, s.camT + 16, s.camT + 208); b.x = s.X(bx); b.y = s.Y(by); }
      for (const q of s.bombs) { if (q.hp <= 0) continue; q.t++; q.bvy -= S7.g * PX; q.y += q.bvy; if (Math.abs(m.x - q.x) < 12 * PX && Math.abs(m.y - q.y) < 22 * PX) { A.hurt(w, q.dmg); q.hp = 0; } else if ((q.t > 4 && A.solidAt(q.x, q.y)) || q.t > 600) { q.hp = 0; m.ev.push(['boom', q.x, q.y]); } }
      s.bombs = s.bombs.filter(q => q.hp > 0); w.enemies = w.enemies.filter(q => q.hp > 0); const left = s.guns.filter(g => g.hp > 0).length;
      if (!s.result) { if (left === 0 && (!b || b.hp <= 0)) { s.result = 'win'; s.endT = 0; }
        else if (s.clock >= S11.fail && left > 0) { s.result = 'fail'; s.endT = 0; s.lost = '母艦が落とされた'; say(s, 'MISSION FAILED　母艦が落とされた', 6, '9BE4'); } }   // 失敗はわけの文（s.lost）を出すだけ。やり直す所は画面の進行が決める（ミッションの決まり 3.1・3.2）
      else { s.endT++; if (s.result === 'win' && s.endT === S11.msg) say(s, 'MISSION COMPLETE', 5, ['9C0C', '9C6F']); if (s.endT >= S11.end && !s.next && s.result === 'win') s.next = 12; } },
    status(s) { return '　対空砲 残り ' + s.guns.filter(g => g.hp > 0).length + '/8　残り ' + Math.max(0, Math.ceil((S11.fail - s.clock) / 60)) + ' 秒' + (s.boss && s.boss.hp > 0 ? '　飛ぶ敵 ' + Math.ceil(s.boss.hp) : ''); } };
  // ── 場面 12・13：不時着した先、首都の通り（原作の最後のステージの前半）。解析 18（実測）・26（プログラム。処理の頭） ──
  //  種類 64（耐久 500）：浮いて動く機体。画面の横 64 と 192 の間を行き来し、出た高さを保つ。まれに（毎フレーム 1/256）上へ跳ねる。種類 6A（耐久 500）：左へ飛ぶ機体（最高 1.125 px／f、加速 0.086）。画面の左半分に入ると物を 1 つ落として上へ逃げる
  //  種類 66・68（敵のアサルトスーツ、耐久 280・600）、種類 6C（耐久 300。機体）。右の端で次の場面へ（12 → 13 → 14）
  //  撃ち方は武器の組の値（解析 41・55）。種類 6A が落とす物は種類 68 の機体（解析 64）。歩兵（種類 62）はステージ3 の歩兵と同じ動きで入れた（試作 150）。種類 6E（7 個）は壊れた機体の横で燃える火の飾り（当たりも耐久力も無い。解析 72・79）。絵を撮っていないので入れていない
  const HP12 = { 102: 280, 104: 600, 108: 300 };
  const city = next => ({
    start(s, w) { const m = w.m; A.fullHp(w, 256); s.bombs = []; s.act = []; s.todo = (s.d.objs || []).map(o => ({ k: o[0], x: o[1], y: o[2], sub: o[3] })); say(s, s.n === 12 ? '母艦は浮上できない。右へ進め' : '首都の通り。右へ進め', 5, s.n === 12 ? '9CB6' : undefined); },
    tick(s, w) { const m = w.m, px = s.mx(m.x);
      for (const o of s.todo) { if (o.done || !band(s, o)) continue; o.done = 1; const x = s.X(o.x), y = s.Y(o.y); let e = null;
        if (o.k === 100) e = mk('v12hover', 500, [32, 16], { x, y, ly: 1, col: '#6a7a9a', hy: s.Y(VAI.hy64), dir: -1, uv: 0, lead: VAI.lead64 });   // 〔試作 231〕出す処理 $84:C520：＋34（寄せる高さ）＝184、＋36（始めに左へ進む f）＝256（検証 13.8。前は出た高さへ寄せ、始めの左向きが無かった）
        else if (o.k === 106) e = mk('v12fly', 500, [16, 16], { x, y, ly: 1, col: '#8a6a4a', hv: 0, uv: 0 });
        else if (o.k === 98) e = mk('v12inf', 1, [8, 8], { x, y: A.groundAt(x, y + 8 * PX) > -1e8 ? A.groundAt(x, y + 8 * PX) + 8 * PX : y, ly: 1, col: '#c0a070', ph: 0, it: 0, spec: ST3.INF[0x62] });   // 種類 62：歩兵（処理 $82:C183、耐久力 1、箱 16×16。解析 68 の 5 章）。動きはステージ3 の歩兵と同じ処理（解析 26）なので、試作のステージ3 と同じ動きにした（stage3.js の inf）
        else if (HP12[o.k]) e = Object.assign({ type: 'suit', pset: 'v' + o.k, x, y, hp: HP12[o.k], hp0: HP12[o.k], age: 0, pilot: P7[o.k], cd: 16, sub: o.sub }, o.k === 108 ? { vx0: VAI.v6C * VPF, stopX: VAI.stop[0] + Math.floor(rnd(s) * VAI.stop[1]) } : null);   // 〔試作 231〕操縦は種類ごと（前は 3 種類とも P7[50] を借りていた。検証 13 章）
        if (e) { e.k7 = o.k; s.act.push(e); w.enemies.push(e); } }
      for (const e of s.act) { if (e.hp <= 0) continue; e.age = (e.age || 0) + 1; blink14(e); const k = e.k7, side = m.x > e.x ? 1 : -1, sx = s.mx(e.x) - s.camL;
        if (k === 98) { const q = ST3.infStep(e, side); if (q.dx) { e.x += q.dx * PX; const g = A.groundAt(e.x, e.y + 8 * PX); if (g > -1e8) e.y = g + 8 * PX; } if (q.fire) aimed(w, { x: e.x, y: e.y + 4 * PX }, ST3.INF.v, e.spec.dmg); }   // 歩兵 62：ステージ3 の歩兵と同じ処理（stage3.js の infStep。止まって 40・48 f 目に 2 発、傷 18。解析 82 の 3.4）
        else if (k === 100) { if (--e.lead >= 0) e.dir = sx > VAI.to64 ? -1 : 1; else if (sx < 64) e.dir = 1; else if (sx > 192) e.dir = -1; e.x += e.dir * 0.625 * PX; if (rnd(s) < 1 / 256) e.uv = 3; e.uv += e.y > e.hy ? -0.0625 : 0.0625; e.y += e.uv * PX; if (tlist(e, TLC38D)) aimed(w, { x: e.x + side * 32 * PX, y: e.y + 10 * PX }, 2.5, 18); }   // 種類 64：組 $83:C288、武器 $84:C544（$84:9FD5 と同じねらい撃ち）、間合いの表 $83:C38D（16 のあと 120・12。解析 41）。威力 18・銃口 (±32, −10)（組の ＋2C・＋26〜2A。解析 55 の 11 章）
        else if (k === 106) { e.hv = Math.max(-1.125, e.hv - 0.086); e.x += e.hv * PX; if (!e.drop && (sx < 128 || e.hp <= 0)) { e.drop = 1; const d = { type: 'suit', pset: 'v104', x: e.x, y: e.y, hp: HP12[104], hp0: HP12[104], age: 0, pilot: P7[104], cd: 16, k7: 104, face: -1 }; s.act.push(d); w.enemies.push(d); }   /* 落とす物は種類 68 の敵のアサルトスーツ（$84:C5A3 → $84:C57A：ひな形 $83:C397、組 $83:C3B2、処理 $82:9EE1、耐久力 600、左向き。解析 64） */ if (e.ty === undefined) e.ty = s.my(e.y); if (e.drop === 1) { e.drop = 2; e.uv += 4; } e.uv += s.my(e.y) > e.ty ? 0.0625 : -0.0625; e.y += e.uv * PX;   /* 高さ：出たときの高さ（＋34）へ毎フレーム 0.0625 ずつ寄せる（$82:D6EE。減衰なし）。落としたとき縦の速さを上へ 4（DEC $1E ×4）。原作は目標を 0x60 上げる計算をしているが書き戻していない（$82:D760〜D766）ので、上へはねてから元の高さへ戻る。解析 70 */ if (sx < -80 || s.my(e.y) < s.camT - 80) e.hp = 0; }
        else if (k === 18) { if (tlist(e, TL9293)) gun9FD5(w, e, [12, 20], V12.dmg); }   // 種類 12：撃つ前に自機の方を向く（武器 $84:9FD5 → $84:A104 → $84:9FD8）ので、向きを問わず撃つ。間合いの表と弾は種類 10 と同じ（検証 12.2）
        else if (tlist(e, k === 102 ? TLC38D : TL9293)) gun9FD5(w, e, [k === 108 ? 8 : 12, 20], 18); }   /* 威力 18（組 $83:C342・C3B2・C1E9 の ＋2C。解析 55 の 11 章） */   // 種類 66・68・6C：武器 $84:9FD5（自機をねらう。先頭 $84:A104 で毎 f 自機の方へ向き直すので、動く向きによらず撃つ。〔訂正 試作 232〕前は向いている側だけ。検証 16 章）。間合いの表は 66 が $83:C38D、68・6C が $83:9293（解析 41）
      for (const b of s.bombs) { if (b.hp <= 0) continue; b.t++; b.bvy -= S7.g * PX; b.y += b.bvy; if (Math.abs(m.x - b.x) < 12 * PX && Math.abs(m.y - b.y) < 22 * PX) { A.hurt(w, b.dmg); b.hp = 0; } else if ((b.t > 4 && A.solidAt(b.x, b.y)) || b.t > 600) { b.hp = 0; m.ev.push(['boom', b.x, b.y]); } }
      s.bombs = s.bombs.filter(b => b.hp > 0); s.act = s.act.filter(e => e.hp > 0); w.enemies = w.enemies.filter(e => e.hp > 0);
      if (px >= s.W - 40 && !s.next) s.next = next; },
    status() { return ''; } });
  SCN[12] = city(13); SCN[13] = city(14);
  // ── 場面 14：議事堂。敵のエースとの一騎打ち（解析 18 の実測） ──
  //  本体 耐久 5500 ＋ まわりを飛ぶ部品 2 個（各 1000）。横へ 3.0 px／f の連射（威力 6、12 フレームおき）、ねらう弾 2.5 px／f（威力 12、2 発同時）、体当たり（威力 32）
  //  倒すと場面 15（大統領の部屋。操作なしの会話、約 30 秒）→ 場面 16
  //  撃つ時・突進は ROM（解析 34・38・40）。体当たりは突進の間だけ・箱は原作（解析 69）。本体の歩き方は原作の入力（acePilot。解析 79）を脚の物理で動かす。部品は本体からの決まったずれ（表 $83:C7CC：(24,−40)(48,−64)(56,−24)(64,8)。512 フレームごとに組を替える）の位置に付き、突進のあとにねらう弾（威力 12）を撃つ（解析 27）
  // 相手の入力（$84:C933 が毎フレーム作る入力 $19E4。解析 79。プ＋実：st_sc14_play で自機の向きを替えると、相手の行き先が替わった）。左右のどちらかを必ず押す（止まらない）：
  //  自機の横（原作の座標）が 120 より左か 392 以上なら画面の横 128 へ、そうでなければ自機の向いている側（左なら画面の横 64、右なら 192）へ。
  //  跳ぶ（B）：自機が 112 px 以上下にいるとき（下も押す。床を抜ける）、横の差が 32 px より小さいとき、場面の時計の下 8 ビットが 0 のとき。上下（自機が上なら上、ほかは下）も押すが、この試作の地上の機体は上下を使わない（下＋跳ぶで床を抜ける動きも無い）ので入れていない
  //  突進の間（$82:DA2D）は入力が 0 で、突進は進行の係が動かす（下の dashT）
  const S14 = { mid: [120, 392], to: [64, 192, 128], near: 32, drop: 112 };
  function acePilot(s, m, e) { if (e.dashT > 0) return { mx: m.x > e.x ? 1 : -1, jump: false };
    const pw = s.mx(m.x), es = s.mx(e.x) - s.camL, ps = pw - s.camL, dy = s.my(m.y) - s.my(e.y);
    const to = pw < S14.mid[0] || pw >= S14.mid[1] ? S14.to[2] : m.facing < 0 ? S14.to[0] : S14.to[1];
    return { mx: to < es ? -1 : 1, jump: dy >= S14.drop || Math.abs(ps - es) < S14.near || (s.f & 255) === 0 }; }
  SCN[14] = {
    start(s, w) { const m = w.m; A.fullHp(w, 256); const x = A.clamp(m.x + 150 * PX, s.X(60), s.X(s.W - 60)); s.ace = { type: 'suit', vart: 'v14ace', x, y: m.y, hp: 5500, hp0: 5500, age: 0, pilot: (w2, e) => acePilot(s, w2.m, e) };
      s.bits = [0, 1].map(k => mk('v14bit', 1000, [8, 8], { x, y: m.y, ly: 1, col: '#c06a3a', k })); w.enemies.push(s.ace, ...s.bits); say(s, '敵のエースを倒せ', 5); },
    tick(s, w) { const m = w.m, e = s.ace;
      if (e.hp > 0) { e.age++; const c = e.age & 127, side = m.x > e.x ? 1 : -1, y = e.y + 20 * PX;
        if (tlist(e, TLC78A) && s.flag7a && Math.abs(m.y - y) < 32 * PX) shotH(w, e.x + side * 48 * PX, y - 13 * PX, side, 3, 6);
        // 武器（解析 40）：$84:C86A。印 $7A が立っていて（突進を 1 回終えたあと）、自機との縦の差が 32 px より小さいとき、間合いの表 $83:C78A（80・12・12・12・12・32 のくり返し）で、前へ横 3 px／f の弾。出る所は前 48 px・上 13 px。
        // 突進（$82:DA2D、$84:C9C3〜CA27。解析 34）：自機の横へ寄りつづける（原作は 0.125 px／f² の加速）。長くて 128 フレーム。当たると 32 の傷と、はじき飛ばし（自機 4 px／f）。突進が終わると印（$7E007A）が立ち、部品 2 個が 1 発ずつ撃つ。突進に入る条件（$84:C933。解析 38）：ふつうの状態で 104 フレーム（0x68）たつと突進。耐久力が 1833（0x729）より少ないと、120 フレームごとに前に 5 つ縦に並べて物を出す（$84:C8C1、ひな形 $83:C806。中身は下の解析 75 のとおり）
        if (!(e.dashT > 0)) { e.calm = (e.calm || 0) + 1; if (e.calm >= 104) { e.dashT = 128; e.calm = 0; } }
        // 耐久 1833 未満：120 フレームごとに 5 つの物（ひな形 $83:C806：耐久力 72）を出す（$84:C8C1）。出る所は相手の位置で、前 64 px・上 40 px から 18 px おきに縦に並ぶ目標へ寄る（$82:E6AF）。
        //  32 フレームたつと、そのとき自機のいる向きへ 1 px／f でまっすぐ飛ぶ（$82:DB8A：$82:E8AA で向き、$82:E7D7 で速さ 1）。自機に触れると傷 8 で消える（$82:DBDD。自機が $82:89CD の状態なら傷なし）。撃たれて耐久力が尽きても消える。解析 75（プ）。試作 194 までは横へ飛ぶ弾にしていた
        if (e.hp < 1833 && (e.wall = (e.wall || 0) + 1) % 120 === 0) for (let k = 0; k < 5; k++) { const d = mk('v14bit', 72, [8, 8], { x: e.x, y, ly: 1, col: '#c0a03a', tx: e.x + side * 64 * PX, ty: y + (40 - 18 * k) * PX, ph: 32, drone: 1 }); (s.drones = s.drones || []).push(d); w.enemies.push(d); }
        let endDash = 0; if (e.dashT > 0 && --e.dashT === 0) endDash = 1;
        if (e.dashT > 0 && Math.abs(m.x - e.x) < 26 * PX && Math.abs(m.y - y) < 36 * PX) { A.hurt(w, 32); if (!w.ghost) m.vx = side * 4 * VPF; e.dashT = 0; endDash = 1; }   /* 体当たりは突進の間だけ（$84:C9E6〜：当たると傷 32、自機を 4 px／f はじき、相手は 2 px／f で戻り、突進を終える）。箱は相手 32×32（$82:D9CF・D9EA の ＋08）と自機 20×40 の重なり。解析 69 */
        if (endDash) s.flag7a = 1;
        if (endDash) for (const b of s.bits) if (b.hp > 0) aimed(w, b, 2.5, 12);
        for (const b of s.bits) if (b.hp > 0) { const q = [[24, -40], [48, -64], [56, -24], [64, 8]][b.k * 2 + ((s.f >> 9) & 1)], tx = e.x + (b.k ? 1 : -1) * q[0] * PX, ty = y - q[1] * PX; b.svx = ((b.svx || 0) + (tx - b.x) / 32) / 2; b.svy = ((b.svy || 0) + (ty - b.y) / 32) / 2; b.x += b.svx; b.y += b.svy; } }   /* 寄り方は $82:E6AF（速さ ＝（速さ ＋ 目標までの距離÷32）÷2。縦横とも。$82:DB1E。解析 69） */
      for (const d of s.drones || []) { if (d.hp <= 0) continue; d.t++;
        if (d.ph > 0) { d.ph--; d.svx = ((d.svx || 0) + (d.tx - d.x) / 32) / 2; d.svy = ((d.svy || 0) + (d.ty - d.y) / 32) / 2; d.x += d.svx; d.y += d.svy; if (d.ph === 0) { const dx = m.x - d.x, dy = m.y - d.y, L = Math.hypot(dx, dy) || 1; d.fvx = dx / L * PX; d.fvy = dy / L * PX; } }
        else { d.x += d.fvx; d.y += d.fvy; }
        if (Math.abs(m.x - d.x) < 14 * PX && Math.abs(m.y - d.y) < 22 * PX) { A.hurt(w, 8); d.hp = 0; m.ev.push(['boom', d.x, d.y]); }
        if (d.t > 900 || Math.abs(s.mx(d.x) - s.camL - 128) > 400) d.hp = 0; }
      if (s.drones) s.drones = s.drones.filter(d => d.hp > 0);
      if (e.hp <= 0) { for (const b of s.bits) b.hp = 0; if (!s.result) { s.result = 'win'; s.endT = 0; say(s, '敵のエースを倒した', 5, '9F2A'); } }   // 試作 195〜202 は、ここが上の行の else になっていて、相手を倒す前（約 4 秒）に勝ちになっていた（試作 203 で直した。解析 79）
      w.enemies = w.enemies.filter(q => q.hp > 0); if (s.result && ++s.endT >= 240 && !s.next) s.next = 15; },
    status(s) { return s.ace.hp > 0 ? '　敵の耐久 ' + Math.ceil(s.ace.hp) + '/5500' : ''; } };
  // ── 場面 15：大統領の部屋（操作なしの会話、約 30 秒）→ 場面 16 ──  会話は時計の表 $83:97C4。次の場面へ移る時：原作の会話はボタンを押すまで止まり、B を 20 フレームごとに押すと 1914 フレームで場面 16 になった（会話の間は時計 $19C2 も止まり、移ったときは 584。実。解析 75）。試作は会話を押して送る作りが無いので 1914 フレームで移る。要約の文（原作の文が無いときだけ）は【案】
  SCN[15] = { start(s) { s.clock = 0; if (!T.has('v')) say(s, '（最後の相手と向き合う）', 8); },
    tick(s) { s.clock++; if (!T.has('v') && s.clock === 600) say(s, '（会話）こんなことで……', 8); if (!T.has('v') && s.clock === 1200) say(s, '（会話）第32AS隊の……中尉だ', 8);   /* 原作の文があるときは、時計の表 $83:97C4（260・516）の会話が出るので、要約は出さない */ if (s.clock >= 1914 && !s.next) s.next = 16; }, status() { return ''; } };
  // ── 場面 16：走り続ける通路（解析 27・33）。地図の 2048 px を右下へずらして 9 回くり返す。配置表：落ちる物 31、敵の機体 10、動かない物 8、相手（耐久力 6000）1 ──
  //  原作から：地形のくり返し、物の位置と数、耐久力（機体 300、相手 6000、落ちる物・動かない物 1）、機体は 64 フレームごと（横に 40 px 以上離れていれば）、動かない物は 32 フレームごとに撃つ。
  //  自機が走りつづける動きは SCN[16].input で入れた（右を押しつづける形。原作はダッシュへの書きかえ）。相手（7E）の動きと光線は ROM から（解析 43・57。試作 88・118 で入れた。前のこの注の仮の印は古かった）。種類 70（触れると 8）と 76（壊せる物）は解析 35 で足し、70・72・76 は解析 81 で原作に合わせた（試作 211：70 は乗れる塊、72・76 は触れると砕けて傷なし）。80 は飾りの爆発（解析 75。試作 195）、0E は箱（配置の副番号どおりの中身）。走りつづける動きは、原作では「立った状態をダッシュに書きかえる」作り（$82:A7D9。跳ぶことはできる：解析 36 で訂正）で、画面は勝手に 5 px／f で進む。試作にはダッシュが無いので、右を押しつづける形で代えている（ブースターの扱いが未決定）。
  // 種類 7E の光線（$82:FBF3〜$82:FDBA。解析 43）：128 フレームの周期。0〜94 は自機との縦の差で向きを決める（自機が 8 px 以上上：上向き、0〜7：少し上、−8〜−1：少し下、それより下：下向き。真横はない）。
  // 95〜127 は 1 フレームおきに光線。前の 24〜36 px・上の 12〜28 px から、2 区切りで横 24〜32 px・縦 ±8／±16 px ずつ伸び、画面の外か地形で止まる。自機に触れると 8 の傷（1 フレームに 1 回）。
  const B7E = { sx: [24, 36, 36, 32], sy: [28, 28, 16, 12], dx: [24, 32, 32, 24], dy: [16, 8, -8, -16] };
  const beam7e = (s, w, e) => { const m = w.m, c = e.t & 127; w.beams = [];
    if (c < 95) { const d = (m.y - e.y) / PX; e.bd = d >= 8 ? 0 : d >= 0 ? 1 : d >= -8 ? 2 : 3; e.bs = m.x >= e.x ? 1 : -1; return; }
    if (c & 1) return; const i = e.bd, sd = e.bs; let x = e.x + sd * B7E.sx[i] * PX, y = e.y + B7E.sy[i] * PX;
    for (let k = 0; k < 40; k++) { const nx = x + sd * B7E.dx[i] / 2 * PX, ny = y + B7E.dy[i] / 2 * PX, sxp = s.mx(nx) - s.camL;
      w.beams.push([x, y, nx, ny]);
      if (Math.abs(m.x - nx) < 10 * PX && Math.abs(m.y - ny) < 20 * PX) { A.hurt(w, 8); break; }
      if (sxp < 0 || sxp >= 256 || A.solidAt(nx, ny)) break; x = nx; y = ny; } };
  // 場面 16 の種類 78・7A の値（解析 83 の 1・4 章。px／f、フレーム）
  const K78 = { life: 640, cd0: 63, y: 128, ax: 0x2500 / 65536, back: 0x0F20 / 65536, vmax: 3, ay: 0x1000 / 65536, vy: [-3.125, 2.125] }, K7A = { len0: 8, a: 0.375 };   // 78 の値は解析 84 の 7 章（プ＋実）。vy：縦の速さの上限（上へ、下へ）
  SCN[16] = {
    input: runOn,
    start(s, w) { const m = w.m; A.fullHp(w, 256); s.act = []; s.todo = (s.d.objs || []).map(o => ({ k: o[0], x: o[1], y: o[2], sub: o[3] })); s.big = null; s.bigDead = 0; say(s, '（最後の戦い）', 5); },
    tick(s, w) { const m = w.m;
      // 勝手に進む画面（解析 36・37。実機：カメラの横＝時計×5）。原作は自機の位置を画面に合わせて決めている。
      // ユーザーの決定（2026-12-02）：「あくまで試作なので自機が進めなくてもよい」。斜めの通り道の段の天井に体が引っかかると、自機は置いていかれる（壁は自機をすりぬけて先へ行く）。
      autoScroll(s, !s.bigDead && s.camL < s.W - 400, m);
      const px = s.mx(m.x), py = s.my(m.y);
      if (py >= s.camT + 239 && m.hp > 0) A.hurt(w, 999);   // 画面の下（縦 239）に着くと耐久力が 0 になる（解析 36 の実測：何もしないと時計 1805 で足もとが無くなり、1837 に 0）
      if (s.auto && px < s.camL - 64 && !s.left) { s.left = 1; say(s, '置いていかれた（試作：この場面は通れないことがある）', 5); }
      for (const o of s.todo) { if (o.done || !band(s, o)) continue; o.done = 1; let e = null;
        if (o.k === 0x78) e = mk('v16k78', 300, [16, 8], { vart: 'v16k78', x: s.X(o.x), y: s.Y(o.y), ly: 1, col: '#6a7a6a', vxp: -2, vyp: 0, life: K78.life, cd: K78.cd0 });   // 種類 78（出す処理 $84:F7AA。耐久力 300、箱 32×16。解析 83 の 4 章）：浮いて漂う敵の機体（前は地面を歩く機体にしていた。訂正）
        else if (o.k === 0x72) e = mk('v16mine', 1, [8, 8], { x: s.X(o.x), y: s.Y(o.y), ly: 1, col: '#a05050' });
        else if (o.k === 0x7A) e = mk('v16fall', 1, [12, 4], { x: s.X(o.x), y: s.Y(o.y + 4), ly: 1, col: '#707a86', top: o.y, len: K7A.len0, v: 0, run: 1 });   // 種類 7A（$82:FA01。解析 83 の 1 章）：上の端は出た所のまま、下の端が伸びる柱。e.y は柱の真ん中
        else if (o.k === 0x76) e = mk('v16crate', 1, [14, 14.5], { ho: [2 * PX, 5.5 * PX], x: s.X(o.x), y: s.Y(o.y), ly: 1, col: '#8a7a4a' });   // 種類 76（ひな形 $83:F3F0）：箱は横 −12〜＋16、縦 −20〜＋9（$83:F42A。解析 81）
        else if (o.k === 0x70) { e = mk('v16haz', 1, [16, 20], { ho: [0, 4 * PX], x: s.X(o.x), y: s.Y(o.y), ly: 1, inv: 1, col: '#a04a4a' }); e.box = [s.X(o.x - 16), s.X(o.x + 16), s.Y(o.y - 24), s.Y(o.y + 16), 0]; s.dyn.push(e.box); s.solids(); }   // 種類 70（ひな形 $83:F320、箱 $83:F362 ＝ 横 −16〜＋16・縦 −24〜＋16、撃っても壊れない）：通路に置かれた塊。上に乗れ、横からは壁（解析 81）
        else if (o.k === ITEM) { itemBox(s, w, o); continue; }
        else if (o.k === 0x80) { s.boom80 = (s.boom80 || []).concat([[s.f + 8, o.x, o.y]]); continue; }   // 種類 80（解析 43・75）：出て 8 フレームで消え、消えるときに $84:9466 で物（ひな形 $83:8ADE。処理の組 $82:9AD7・$82:9D80 ＝ 爆発）を 1 つ出す。飾りの爆発（プ。爆発の処理 $82:9D80 は場面 10 の実測で爆発だった）
        else if (o.k === 0x7E) { e = s.big = mk('v16big', 6000, [26, 28], { x: s.X(s.camL - 32), y: s.Y(s.camT + 128), ly: 1, col: '#7a5a8a' }); say(s, '大型の敵が並んで走ってくる', 4, 'A28A'); }
        else continue;
        e.k = o.k; e.t = e.t || 0; s.act.push(e); w.enemies.push(e); }
      if (s.boom80) s.boom80 = s.boom80.filter(b => { if (s.f < b[0]) return true; m.ev.push(['boom', s.X(b[1]), s.Y(b[2])]); return false; });
      for (const e of s.act) { if (e.hp <= 0) continue; e.t++; const dx = (m.x - e.x) / PX, dy = (e.y - m.y) / PX, near = Math.abs(dx) < 20 && Math.abs(dy) < 28;
        if (e.k === 0x78) { const ex = s.mx(e.x) - s.camL, ey = s.my(e.y) - s.camT, r = Math.floor(rnd(s) * 256), tx = --e.life > 0 ? r : -128;   // 考える処理 $82:F97B：横は毎フレーム乱数の目標（640 f のあとは −128 ＝ 左へ去る）へ入力
          if (Math.abs(e.vxp) >= K78.vmax) e.vxp -= Math.sign(e.vxp) * K78.back; else e.vxp += (tx < ex ? -1 : 1) * K78.ax;   // 機体の共通の処理 $82:A11B（組 $83:F4C6）：3.0 px／f 以上なら毎フレーム 0.0591 ずつ戻し、そうでなければ入力の向きへ 0.1445 px／f²（〔訂正 試作 221〕前は寄せてから戻す【推定】）
          e.vyp += (ey > K78.y ? -1 : 1) * K78.ay; if (Math.floor(rnd(s) * 256) === 0) e.vyp = rnd(s) < 0.5 ? -2 : 2; e.vyp = A.clamp(e.vyp, K78.vy[0], K78.vy[1]);   // 縦の速さは組の ＋08・＋0A（上へ 3.125、下へ 2.125）で切る。縦は 128 へ 0.0625 px／f² ずつ（重力の代わり。$82:EA69・EA5B）、256 回に 1 回、縦の速さを ±2
          e.x = s.X(s.mx(e.x) + e.vxp); e.y = s.Y(s.my(e.y) + e.vyp); if (e.life < 0 && ex < -64) { e.hp = 0; e.gone = 1; continue; }
          if (--e.cd <= 0) { e.cd = 64; if (Math.abs(dx) >= 40) { const a = Math.round(Math.atan2(m.y - e.y, m.x - e.x) / (Math.PI / 8)) * (Math.PI / 8); w.shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 2.5 * VPF, vy: Math.sin(a) * 2.5 * VPF, life: 8, big: 1, own: 0, dmg: 6, art: 'shotEn' }); } } }   // 横の差 40 px 以上のとき、64 f ごとに自機へ 2.5 px／f（16 方位）、傷 6
        else if (e.k === 0x72) { if (e.t % 31 === 0) { const sd = m.x >= e.x ? 1 : -1; w.shots.push({ x: e.x, y: e.y, vx: sd * 8 * VPF, vy: 0, life: 1, big: 1, own: 0, dmg: 4, art: 'shotEn' }); }   /* 種類 72（ひな形 $83:F374、処理 $82:F8BA。解析 44）：31 f ごとに、自機の側へ横 8 px/f の弾（ひな形 $83:F386、60 f で消える、傷 4。ひな形の ＋0A。解析 81）。撃てない向きなら出さない（$84:A190。試作では見ていない） */ if (near) { e.hp = 0; m.ev.push(['boom', e.x, e.y]); } }
        else if (e.k === 0x7A) { if (e.run) { ST3.grow(e, s.Y(e.top), K7A.a); e.hr[1] = e.len / 2 * PX; e.y = s.Y(e.top + e.len / 2); }   // 下の端の速さは 0 から毎フレーム 0.375 ずつ速くなり、地形に着くと止まる（ステージ3 の隔壁と同じ grow。加速だけ違う）
          if (Math.abs(dx) < 12 + 10 && Math.abs(dy) < e.len / 2 + 20) { A.hurt(w, 4); e.hp = 0; m.ev.push(['boom', e.x, e.y]); } }   // 当たりは柱の全体（横 ±12、上の端〜下の端）と自機の箱（±10・±20）。触れると傷 4 で砕ける。撃つと砕ける（耐久力 1）
        else if (e.k === 0x76) { if (near) { e.hp = 0; m.ev.push(['boom', e.x, e.y]); } }   // 種類 76（$82:F868。解析 81）：自機に触れると、まわりに飾りを出して砕ける。傷は無い（プ＋実）
        else if (e.k === 0x70) { if (dx < 0 && dx >= -27 && Math.abs(dy) < 28 && s.mx(m.x) - s.camL < WALL + 32) { A.hurt(w, 8); e.hp = 0; m.ev.push(['boom', e.x, e.y]); } }   // 種類 70（$82:F7FF。解析 44・81）：原作は横から重なると自機を塊の中心 ±26 px に置きなおす（試作は当たりの壁）。塊の左の面に押しつけられ（塊が自機の右）、自機が画面の左 32 px より左なら、8 の傷で塊が砕ける（プ）。試作で自機を押すのは画面の左の端ではなく画面の左 WALL px の見えない壁なので、32 px はその壁から数える
        else if (e.k === 0x7E) { const ex = s.mx(e.x) - s.camL, ey = s.my(e.y) - s.camT; e.c36 = (e.c36 || 0) + 1; if (e.vxp == null) { e.vxp = -2; e.vyp = 0; }   // 種類 7E（考える処理 $82:FE04、組 $83:F99F。解析 57）
          if ((e.c36 & 127) < 0x5F) { const r = Math.floor(rnd(s) * 128), tx = r + (ex >= s.mx(m.x) - s.camL && ex >= 0 ? 128 : 0); e.vxp += (tx < ex ? -1 : 1) * 0x2500 / 65536; }   // 128 フレームのうち 95：毎フレーム乱数の目標（自機より右にいれば画面の右半分、左なら左半分）へ横に押す（0x2500）
          if (Math.abs(e.vxp) > 1.5) e.vxp -= Math.sign(e.vxp) * 0x0F20 / 65536;   // 横は 1.5 px／f を超えると戻す（$82:A1A1）
          e.vyp = A.clamp(e.vyp + (ey < 128 ? 1 : -1) * 0x1000 / 65536, -1.125, 1.125);   // 縦は画面の 128 へ 0x1000 ずつ（$82:FE3E）、±1.125 px／f まで（$82:A11B）
          e.x = s.X(s.mx(e.x) + e.vxp); e.y = s.Y(s.my(e.y) + e.vyp); e.mir = m.x > e.x; beam7e(s, w, e); } }
      for (const e of s.act) if (e.hp <= 0 && e.box) { s.dyn = s.dyn.filter(r => r !== e.box); e.box = null; s.solids(); }
      if (s.big && s.big.hp <= 0 && !s.bigDead) { s.bigDead = 1; say(s, '相手を倒した。先へ', 4, '9DAC'); }
      s.act = s.act.filter(e => e.hp > 0); w.enemies = w.enemies.filter(e => e.hp > 0);
      if (s.bigDead && px >= s.W - 160 && !s.next) s.next = 17; },
    status(s) { return s.big && s.big.hp > 0 ? '　相手の耐久 ' + Math.ceil(s.big.hp) + '/6000' : s.bigDead ? '　右の端へ' : '　右へ進め'; } };
  // 場面 17 の値（解析 83 の 7 章）。gun0：砲の初めの待ち、fly：飛ぶ弾の間、slow・fast：飛ぶ弾の遅い段と速い段の速さ【推定】、fwd：A の 2 段目が前へ出る画面の横【推定】、lock：壊せない耐久力 0x3FFF
  // 〔訂正 試作 221〕飛ぶ弾と A の 2 段目の前へ出る動きは解析 84 の 8 章（プ＋実）：fly の出る所と初めの向き（[横, 縦, 向き]。向きは 256 で 1 回り、画面の角度 ＝ 向き × 360/256 − 90°）は B（$83:CC92）と A（$83:CC7E）の表。
  //  32 フレームその場、次の 64 フレームは自機の方（32 方位）へ毎フレーム 2/256 回りながら 0.5 px／f、そのあとまっすぐ 5.5 px／f。A の 2 段目は目標（自機の横 ＋64、192 まで・自機の縦、画面の縦 24〜224）へ寄せ（表 $83:C9AC）、弾 1 発ごとに 6 px 下がる
  const K17 = { gun0: 272, fly: 200, wait: 32, turn: 64, slow: 0.5, fast: 5.5, rot: 2, fwd: 64, fwdMax: 192, fwdY: [24, 224], back: 6, lock: 0x3FFF,
    flyB: [[-7, 3, 0xB4], [-18, -6, 0xAC], [-29, -22, 0xA0]], flyA: [[-5, -16, 0xF2], [-16, -16, 0xEA], [-27, -10, 0xE0]] };
  SCN[17] = {
    start(s, w) { const m = w.m; A.fullHp(w, 256); const cx = s.X(256), cy = m.y + 80 * PX, P = (hp, ox, oy, o) => { const e = mk('v17part', hp, [22, 22], Object.assign({ x: cx + ox * PX, y: cy + oy * PX, ly: 1, col: '#8a4a4a' }, o)); w.enemies.push(e); return e; };
      s.core = P(4800, 0, 0, { col: '#d0a040' }); s.parts = [P(3200, -70, 30, { ram: 1, hx: cx - 70 * PX, hy: cy + 30 * PX }), P(3200, 70, 30, { lock: 1 }), P(3000, -60, -50, { low: 1 }), P(3000, 60, -50, { gun: 1, low: 1 })]; say(s, '最終機動兵器。芯を壊せ', 5); },
    tick(s, w) { const m = w.m;
      // 動く部品の動き（$82:E70F）：画面の (tx, ty) へ。突き（out）は表 $83:C9B4、ほかは $83:C9AC（解析 56 の 3 章）。目標へ向かうときは前の値、逆向きに動いているときは後の値で速さを変える。画面の左 16 px まで来たら、縦の速さを 0、横を右へ 1 px／f にする（$82:DD64〜DD77）
      const tow = (e, tx, ty, out) => { const T = out ? [0x2800, 0x4800, 0x1400, 0x2C00] : [0x900, 0x2800, 0x1400, 0x2C00], x = s.mx(e.x), y = s.my(e.y);
        if (e.vxp == null) { e.vxp = 0; e.vyp = 0; } e.vxp += (tx > x ? 1 : tx < x ? -1 : 0) * ((tx > x) === (e.vxp < 0) && e.vxp !== 0 ? T[1] : T[0]) / 65536; e.vyp += (ty > y ? 1 : ty < y ? -1 : 0) * ((ty > y) === (e.vyp < 0) && e.vyp !== 0 ? T[3] : T[2]) / 65536;
        if (x - s.camL < 16 && e.vxp < 0) { e.vxp = 1; e.vyp = 0; } e.x = s.X(x + e.vxp); e.y = s.Y(y + e.vyp); };
      const lowDead = s.parts.some(e => e.low && e.hp <= 0);
      for (const e of s.parts) if (e.ram && e.hp <= 0 && !e.second) { e.second = 1; e.inv = 1; e.hp = e.hp0 = K17.lock; e.col = '#b05a3a'; e.ph = 4; e.t = 0; m.ev.push(['boom', e.x, e.y]); }   // 動く部品 A の 2 段目は壊せない（状態 4・3 の処理が毎フレーム耐久力を 0x3FFF に書く。解析 83 の 7.4。前の「もう一度 3200」は誤り）
      for (const e of s.parts) { if (e.ram && e.second) e.hp = K17.lock; if (e.hp <= 0) continue; if (e.lock && !lowDead) e.hp = e.hp0;   // 動く部品の片方は、下の部品をどれか壊すまで耐久力が戻る（原作 $82:DED7）
        if (e.ram && e.second) {   // 2 段目：状態 4 は画面 (192, 165) で待ち、下の部品が壊れたら 112〜367 f 待って状態 3 へ。状態 3 は 176 f 前へ出て、終わりの 48 f に 4 f ごとに弾（横 −4.5、縦 −2〜＋2 px／f、傷 12）
          if (e.ph === 4) { tow(e, s.camL + 192, s.camT + 165, 1); if (lowDead) { if (e.w4 == null) e.w4 = 112 + Math.floor(rnd(s) * 256); if (--e.w4 < 0) { e.ph = 3; e.t = 176; e.w4 = null; } } }
          else { if (e.tx == null) { e.tx = Math.min(K17.fwdMax, s.mx(m.x) - s.camL + K17.fwd); e.ty = A.clamp(s.my(m.y) - s.camT, K17.fwdY[0], K17.fwdY[1]); } tow(e, s.camL + e.tx, s.camT + e.ty, 0); if (e.t <= 48 && e.t % 4 === 0) { w.shots.push({ x: e.x, y: e.y, vx: -4.5 * VPF, vy: (rnd(s) * 4 - 2) * VPF, life: 4, big: 1, own: 0, dmg: 12, art: 'shotEn' }); e.x += K17.back * PX; } if (--e.t <= 0) { e.ph = 4; e.tx = null; } }   // 状態 3（$84:D30C → $84:D293）：入るときに目標を決める
          continue; }
        if (e.ram) {   // 動く部品 A（$82:DD1D、$84:D1CE。解析 31）：待つ（112〜367 f の乱数）→ 構え 96 f → 突き 176 f（そのときの自機の高さで、画面の左の端へ）。当たると傷 16・左へ 4 px／f、そのあと 288 f 待つ
          if (e.ph == null) { e.ph = 0; e.t = 112 + Math.floor(rnd(s) * 256); }
          if (--e.t < 0) { if (e.ph === 0) { e.ph = 1; e.t = 96; } else if (e.ph === 1) { e.ph = 2; e.t = 176; e.ty = m.y; } else { e.ph = 0; e.t = 112 + Math.floor(rnd(s) * 256); } }
          const out = e.ph === 2; tow(e, out ? s.camL : s.mx(e.hx), s.my(out ? e.ty : e.hy), out);
          if (out && Math.abs(m.x - e.x) < 24 * PX && Math.abs(m.y - e.y) < 24 * PX) { A.hurt(w, 16); if (!w.ghost) m.vx = -4 * VPF; e.ph = 0; e.t = 288; } }
        else if (e.low && Math.abs(m.x - e.x) < 24 * PX && Math.abs(m.y - e.y) < 30 * PX && !w.ghost) { m.vx = -2 * VPF; m.vy = -2 * VPF; } }
      if (s.core.hp > 0) { const c = s.f - K17.gun0, g = s.parts.filter(e => e.gun && e.hp > 0); if (g.length && c >= 0 && c % 148 < 48 && c % 12 === 0) { const e = g[Math.floor(c / 148) % g.length], sx = m.x > e.x ? 1 : -1, v = 3.5 * VPF * Math.SQRT1_2; w.shots.push({ x: e.x, y: e.y, vx: sx * v, vy: (m.y > e.y ? 1 : -1) * v, life: 8, big: 1, own: 0, dmg: 20, art: 'shotEn' }); } }
      if (s.core.hp > 0 && lowDead) { s.flyT = (s.flyT || 0) + 1; if (s.flyT % K17.fly === 0) for (const e of s.parts.filter(q => (q.lock || q.ram) && q.hp > 0)) for (const [ox, oy, d] of e.lock ? K17.flyB : K17.flyA) w.shots.push({ x: e.x + ox * PX, y: e.y - oy * PX, vx: 0, vy: 0, life: 8, big: 1, own: 0, dmg: 24, art: 'shotEn', f17: 0, d17: d }); }   // 下の部品が壊れたあと、200 f ごとに B と A から 3 発ずつ飛ぶ弾（傷 24。$84:D19C・$84:D3F1。解析 83 の 7.3・84 の 8.1）
      for (const q of w.shots) if (q.f17 != null) { const t = ++q.f17; if (t <= K17.wait) continue;   // 飛ぶ弾（$82:DFA4 → DFCD → DFF9）：向き d17 は 256 で 1 回り、画面の下が正
        if (t <= K17.wait + K17.turn) { const want = Math.round(((Math.atan2(-(m.y - q.y), m.x - q.x) * 128 / Math.PI + 64) & 255) / 8) * 8 & 255, dd = ((want - q.d17 + 128) & 255) - 128; q.d17 = (q.d17 + Math.sign(dd) * Math.min(K17.rot, Math.abs(dd)) + 256) & 255; }
        const v = (t <= K17.wait + K17.turn ? K17.slow : K17.fast) * VPF, a = (q.d17 * 360 / 256 - 90) * Math.PI / 180; q.vx = Math.cos(a) * v; q.vy = -Math.sin(a) * v; }
      if (s.core.hp <= 0 && !s.result) { s.result = 'win'; s.endT = 0; for (const e of s.parts) e.hp = 0; say(s, '最終機動兵器を倒した', 5, 'A268'); }
      w.enemies = w.enemies.filter(q => q.hp > 0);
      if (s.result && ++s.endT === 256) { s.ending = GOALS.every(k => WON[k]) ? 'both' : 'normal'; say(s, s.ending === 'both' ? '結末（エンジンとシャトルの両方に成功）：再会' : '結末（普通）：燃える街をひとりで見ている', 600, s.ending === 'both' ? 'A3A6' : 'A5BD'); } },   // 結末の語り（場面 19 は $85:A3A6、場面 18 は $85:A5BD。中身から決めた。解析 50）
    status(s) { return s.core.hp > 0 ? '　芯の耐久 ' + Math.ceil(s.core.hp) + '/4800' : s.ending ? '　おわり' : ''; } };
  // ── レイノス2 の任務 1〜7（場面 21〜27）。解析 01〜12 ──
  //  原作から：任務の題、敵の配置（位置・種類・難しさによる出し分け。配置の表）、種類ごとの耐久力（実機の主記憶）、**地形の当たり（当たりの地図。解析 13）**、
  //   任務 1 の流れ（横 785 px で会話。その先に敵。時間では何も起きない。右の限界 5120 の壁）、任務 5〜7 は重力 0、任務 4 の補給部隊は 6 台（耐久力の合計 1600）で、横 3200〜3760 で合流する。
  //   任務 3 は相手 1 機（横 312 の上の足場に出る。物体の耐久力 10000）。任務 7 の QZ は本体 2 つ（耐久力 10000 ずつ）と部品 12 個（1000×4、2000×3、1800×2、7000×1 ほか）。試作では 14 個とも置いた（解析 30）。終わりは種類 8（物体 100）が倒れたとき（その処理は耐久力が 0 になると爆発へ移る。プログラム）。任務の時間 3:28 までに倒せないと GAME OVER（実）。
  //   種類ごとの「歩く・飛ぶ・動かない」と速さは、実機で物体の速さ（+10・+12）を見て決めた（解析 12 の 8 章）。
  //  任務 6 の最後の敵は本体と腕 3 本とも耐久力 10000（実：l2_m6_lastroom の物体 109〜112。解析 25 の 4 章）。〔訂正 試作 223・224〕任務 6 の最後は戦わない演出（R22）、敵の動きと撃ち方は種類ごとの表（L2H・R4〜R23）に入れた。残りの【仮】は勝ち負けの条件（任務 3 は、原作では点数で決まると思われる）、
  //   補給部隊の傷の受け方、壁が開く条件（それまでに出た敵を全部倒す）、自機（ヴァルケンの自機の物理のまま）。
  //   任務 5・6 の艦は背景の絵で、物体でも当たりでもない（解析 50 の 5 章。試作 207 までの「物体なので当たりの地図にない」は誤り）。試作は艦の絵を描いていない。始めにいる耐久力 30000 の味方の機体（任務 5 の 3 機・任務 6 の 1 機）は、動き方を読んでいないので入れていない【未】。
  // 倒したときの点と倒した量（$06032764 に渡す r1・r2。プ：レイノス2 解析 54）。表は任務ごと（s.d.l2.kill）、行は [型, 点, 倒した量]。型は記録の添え値の下 8 ビットで、合う行が無ければ型 null の行
  // 倒した量の上乗せ（$06032764。解析 54・56 の 10 章）：照準を前に固定していないとき、倒した量の 1/4 を足す（4 で割った端数は切り捨て【推定：原作の右へ 2 桁送り】）
  const L2KILL = { div: 4 };
  const l2Kill = (w, n) => n + (w.m.aimLock ? 0 : Math.floor(n / L2KILL.div));
  function r9Step(s, w, e) { const m = w.m, side = m.x > e.x ? 1 : -1, h = e.hr ? e.hr[1] / PX : 24, R = (a, b) => a + Math.floor(rnd(s) * (b - a + 1)), J = R9.jump;
    const land = (a, cap) => { e.vy = Math.min(cap, e.vy + a); e.y -= e.vy * PX; const g = e.vy > 0 && onGround(e, h); if (g != null && g !== false) { e.y = g + h * PX; e.vy = 0; return true; } return false; };
    const wall = () => { const nx = e.x + e.vx * PX; if (A.solidAt(nx, e.y)) e.vx = 0; else e.x = nx; };
    if (e.vy == null) { e.vy = 0; e.vx = 0; }
    if (!e.r9 || !e.r9.length) { const gnd = onGround(e, h + 1) != null; e.vx = 0;
      if (gnd && Math.abs(m.x - e.x) < R9.near[0] * PX && Math.abs(m.y - e.y) < R9.near[1] * PX) e.r9 = [[R9.run[1][0], R9.run[1][1]]];
      else { const k = Math.floor(rnd(s) * 4); e.r9 = k === 3 ? [['jump']] : (k === 0 ? R9.run : k === 1 ? R9.walk : R9.slow).map(q => [q[0], R(q[1], q[2])]); } }
    const q = e.r9[0];
    if (q[0] === 'jump') { e.vx = J.vx[Math.floor(rnd(s) * 4)]; e.vy = -(J.up[0] + rnd(s) * (J.up[1] - J.up[0])); e.r9.splice(0, 1, ['up'], ['down'], [0, R(J.land[0], J.land[1])]); }
    else if (q[0] === 'up') { wall(); land(L2GR, 6); if (e.vy >= J.skip) e.r9.shift(); else if (rnd(s) < J.toAir) e.r9.splice(0, 1, ['air', Math.floor(rnd(s) * (J.air + 1))]); }
    else if (q[0] === 'air') { if ((q[2] = (q[2] || 0) + 1) % J.turn === 1) e.fc = side; e.vx = A.clamp(e.vx + (e.fc || side) * J.airX, -J.airVx, J.airVx); wall();
      e.vy = Math.max(-J.airV, e.vy - J.airA); if (A.solidAt(e.x, e.y + J.head * PX)) e.vy = 0; else e.y -= e.vy * PX; if (--q[1] <= 0) { e.vy = 0; e.r9.shift(); } }
    else if (q[0] === 'down') { wall(); if (land(J.downA, J.down)) e.r9.shift(); }
    else { e.x += side * q[0] * PX; land(L2GR, 6); if (--q[1] <= 0) e.r9.shift(); }
    const cx = s.X(s.camL + R9.mid[0]), cy = s.Y(s.camT + R9.mid[1]), T = R9.tether;   // ひも
    if (Math.abs(e.y - cy) >= T[0] * PX) { e.y = cy; e.x = cx + Math.sign(e.x - cx || 1) * T[1] * PX; }
    e.x = A.clamp(e.x, cx - T[1] * PX, cx + T[1] * PX); }
  const L2K = (s, h, par) => { const r = (s.d.l2 && s.d.l2.kill[h]) || [], v = (par || 0) & 255, q = r.find(x => x[0] === v) || r.find(x => x[0] == null); return { pts: q ? q[1] || 0 : 0, glw: q ? q[2] || 0 : 0 }; };
  const L2E = (s, w, o, a) => { const x = s.X(o[0]), g = A.groundAt(x, s.Y(o[1] - 40)), hv = o[3] >= 1000; const e = Object.assign({ type: 'suit', x, y: g < -1e8 ? s.Y(o[1]) : g, hp: o[3], hp0: o[3], k7: 50, age: 0, pilot: P7[50], cd: 30 + Math.floor(rnd(s) * 60), hv, h: o[7] || '', par: o[8] || 0 }, L2K(s, o[7], o[8]), hv ? { col: '#7a6a4a' } : null, o[7] === '60A1D50' ? ((s.gl || 3) >= 4 ? { k7: 51, pilot: P7.l2w4, hp: R1B.hp, hp0: R1B.hp, h: '60A2BB4' } : { k7: 51, pilot: P7.l2w }) : o[7] === '60A4A84' ? { k7: 52, pilot: P7.l2hv } : null, a); if (w.enArms && (e.k7 === 51 || e.k7 === 52)) e.arms = 'l2';   /* 一式の武器（試作 191）：歩く機体と強い機体は MG-120 */
    s.act.push(e); w.enemies.push(e); return e; };
  const L2F = (s, w, o) => { const big = o[3] >= 1000, still = o[2] === 't' || o[2] === 'r' || o[2] === 'b', g = o[2] === 't' ? A.groundAt(s.X(o[0]), s.Y(o[1] - 40)) : -1e9, y = g > -1e8 ? g + 10 * PX : s.Y(o[1]);
    const e = mk(o[2] === 'b' ? 'l2part' : 'l2fly', o[3], big ? [22, 14] : [14, 10], Object.assign({ x: s.X(o[0]), y, ly: 1, col: o[2] === 'r' ? '#8a8a7a' : o[2] === 't' ? '#7a6a4a' : big ? '#6a7a8a' : '#8a6a4a', hy: y, k7: 100, dir: -1, uv: 0, age: 0, big, still, spd: o[5] || 0.625, h: o[7] || '', par: o[8] || 0 }, L2K(s, o[7], o[8]))); s.act.push(e); w.enemies.push(e); return e; };
  // 絵を選ぶための、原作の処理の番地（その種類の始めの処理）。試合の相手 5 機の順は、実機で 1 回戦ずつ撃って進めて見た（解析 18 の 12 章）
  const L2ART = { 21: '60A4924', 22: '60A5D58', 23: ['60A013C', '60A457C', '60A1CA8', '60A5BBC', '60A7810'], 25: '60A1CA8', 27: '60A05C4' };
  // QZ の本体と部品（実：l2_begin_m7 の物体 99〜112。位置は本体 2 つ目＝物体 100 からのずれ。y は下が正。部品は本体と一緒に動く。解析 30）
  //  [横, 縦, 耐久力, 芯]。物体 99（耐久力 10000、処理 $060A0A9C）を「芯」とした。芯には弾が当たらない（実：すぐ横から 60 秒撃っても減らなかった）。
  const QZP = [[-46, 3, 10000, 1], [-13, -89, 2000], [-51, 78, 2000], [-151, -49, 2000], [37, 1, 1000], [-136, 79, 1000], [-6, 91, 7000], [64, -18, 8000], [-42, 111, 1800], [-129, 3, 1800], [-21, 21, 1000], [-165, -77, 1000], [33, 61, 10000]];
  // レイノス2 の敵の動き：原作の処理の番地（配置の記録の 8 つ目 o[7] ＝ e.h）を鍵にした表。ここに無い種類は下の tick の中の分かれ（古い書き方）で動く
  //  重さ：原作の物は縦に 3/16 px／f² 足して落ちる（落石・かけら。解析 49 の 3 章）。人型の機体の跳びも同じ値（宙の共通の処理 $06032E50 が毎フレーム ＋3/16。解析 56 の 5 章。プ＋実。〔試作 222〕【推定】を外した）
  // 任務 2 の最後の敵のふだんの動き（選ぶ処理 $060A6164。解析 56 の 3 章。プ＋実）：止まって、地面にいて自機が横 56・縦 24 px の中なら near（自機の方へ 2.75 で寄り、走る段へ）。
  //  そうでなければ乱数で 4 つから 1 つ（各 1/4）。段は [横の速さ（自機の側が正）, フレーム数の幅]。長さは実機で見た幅の一様な乱数【推定】。走る・歩く向きは自機の側【推定】
  //  跳ぶ（67C0 → 6818 → 6838 → 6958 → 6880 → 69A0。解析 56 の 11 章。プ＋実。単位は px／f、縦は下が正）：横は (乱数&3)×16−24 の 4 つ（−1.5・−0.5・＋0.5・＋1.5。画面の向きそのまま）、縦は −6〜−3 で跳ぶ。
  //   昇り（6838）：重力 3/16。毎フレーム 1/8 で宙の段へ。縦が ＋1 以上になったら宙の段を飛ばして下りる段へ。
  //   宙の段（6958）：重力は無く、縦に −1/16 ずつ足して −2 で止める（上へ昇りつづける）。頭（40 px 上）が天井に入るフレームは縦 0。横は向いている側へ 3/16 ずつ、±4 で止める。向きは 64 f に 1 度自機の方へ。壁で横 0。長さは乱数&255 f。
  //   下りる段（6880）：横はそのまま、縦に 3/16 ずつ足して ＋6 で止める。着いたら止まる段。しゃがむ 6818 の長さは読んでいない（0 とした【未】）
  //  ひも（毎フレーム）：画面の中心から縦に 448 px 以上離れたら、縦を中心へ、横を中心から 640 px の同じ側へ置き直す。横はいつも中心 ±640 に収める。画面の中心は試作の画面（横 ＋128・縦 ＋112）とした【推定】
  const R9 = { near: [56, 24], run: [[0, 44, 156], [2.75, 45, 45], [0, 18, 18]], walk: [[0.625, 36, 61]], slow: [[0.3125, 61, 181]],
    jump: { vx: [-1.5, -0.5, 0.5, 1.5], up: [3, 6], toAir: 1 / 8, skip: 1, airA: 1 / 16, airV: 2, airX: 3 / 16, airVx: 4, turn: 64, air: 255, head: 40, downA: 3 / 16, down: 6, land: [37, 73] }, tether: [448, 640], mid: [128, 112] };
  const L2GR = 3 / 16, onGround = (e, h) => { const g = A.groundAt(e.x, e.y + 4 * PX); return g > -1e8 && e.y - h * PX <= g ? g : null; };
  //  任務 2 の落石（$060A9584。解析 49 の 3 章。プ＋実）：大きさ 0〜7（記録の添え値の下 3 ビット）、耐久力 1。表は [地面からの高さ, 当たりの半分の幅, 自機への傷（式の値。〔訂正 試作 228〕前は止まった自機の 24/16 倍の値）, 割れて出る岩]
  const ROCK = [[24, 20, 43, [1, 2, 3, 4]], [10, 8, 21, [5, 2]], [10, 8, 15, [5, 7]], [10, 8, 15, [6, 7]], [10, 8, 27, [2, 3]], [8, 8, 10, []], [6, 8, 10, []], [6, 8, 10, []]];   // 5〜7 の幅は【推定】
  const rockGo = (s, e) => { e.vx = -rnd(s) * 3.9; e.vy = -3.5 + rnd(s) * 7.9; const q = ROCK[e.sz]; e.hr = [q[1] * PX, q[1] * PX]; e.still = 0; };   // 出たとき：横 0〜−3.9、縦 −3.5〜＋4.4 px／f の乱数（縦は下が＋）
  const rockSplit = (s, w, e) => { for (const k of ROCK[e.sz][3]) { const c = mk('l2fly', 1, [8, 8], { x: e.x, y: e.y, ly: 1, col: '#8a8a7a', k7: 100, h: '60A9584', sz: k, age: 0 }); rockGo(s, c); s.act.push(c); w.enemies.push(c); } };   // 割れて出る岩は、割れた所から同じ乱数の速さで出す（出る所のずれは表にあるが読んでいない【推定】）。5〜7 はかけら（当たり無し）になるので出さない
  const H37 = [3, 3, 5, 10, 3];   // 人型の機体が選んだ回数（立つ・歩く・跳ぶ・速い移動・構え。実：m6_37a4_watch の 3000 f で 24 回。選ぶ表は読んでいない）
  // 誘導弾（物体 $06036454 → 動き $06036528。レイノス2 解析 55 の 8 章。プ＋実）。宇宙の大きい敵（R15）・耐久力 10000 の機体（R16・R20）・宇宙の小さい敵の型 1（R14）・試合の 4 人目・QZ の部品が出す。
  //  耐久力 1（撃って落とせる）、寿命 480 f。始め：横 1〜4.5 px／f（出した物の向き）、縦は無重力で −31〜＋32/16、重力のある所で 0〜−31/16（原作の向き。下が正）。
  //  押し出し：横を 1 f に 1/16 ずつ 0 まで減らす → 誘導：（曲がる間＋1）f ごとに、横と縦を自機の方へ 4/16 ずつ（重力のある所の縦は下へ 2/16・上へ 6/16）、上限 ±4 px／f。寿命が尽きると曲がらない（重力のある所では落ちる）。
  //  曲がる間が負の物（R14 の型 1・試合の 4 人目）は曲がらず、横に −間 px／f でまっすぐ飛ぶ
  //  傷（解析 57 の 1 章。プ＋実）：自機に当たった f に 1 回だけ「当たりの傷」。そのあと（地面に当たったときも）爆発に変わり、消えるまで毎 f「爆発の傷」。威力は出した物が渡す（MSLPW：[当たり, 爆発 1 f, 爆発の長さ f]。傷は式の値。倍率は L2HURT）。
  //   爆発の長さは R14 の 22 f と R15 の 19〜29 f が実測。ほかは 22 f とした【推定】。爆発の当たりの大きさは読んでいない（自機の箱と半径 16 px【推定】）
  const MSL = { hp: 1, life: 480, off: 320, vx: [16, 72], vyZ: [-31, 32], vyG: [-31, 0], dec: 1 / 16, step: 4 / 16, stepG: [2 / 16, 6 / 16], max: 4, hr: 4, blast: 16 };
  const MSLPW = { r14: [11, 8, 22], duel4: [11, 17, 22], big: [28, 1, 24], r11: [48, 12, 22], r19: [9, 6, 22] };   // 〔訂正 試作 228〕傷は式の値（前は ×1.5 の値）   // r19：R19 添え値 0（当たり 200・爆発 116 → 式の傷 9・6。解析 58 の 3 章。爆発の長さは 22 f【推定】）
  //  off：画面から離れて消える所（画面の外 320 px【推定】。原作の消え方は読んでいない）
  // 爆発（誘導弾と大きな飛ぶ艇の爆弾が変わる物。$06036A10。種類 2 の傷を毎 f）：その場に止まり、len f のあいだ自機が中にいれば毎 f dmg
  const l2blast = (e, dmg, len) => Object.assign(e, { ph: 'blast', t: len, bd: dmg, vx: 0, vy: 0, inv: 1 });
  const blastStep = (s, w, e) => { const m = w.m; if (!w.ghost && Math.abs(m.x - e.x) < (MSL.blast + 10) * PX && Math.abs(m.y - e.y) < (MSL.blast + 20) * PX) A.hurt(w, e.bd); if (--e.t <= 0) { e.hp = 0; e.gone = 1; } };
  const hitMe = (w, e, r) => !w.ghost && Math.abs(w.m.x - e.x) < (r + 10) * PX && Math.abs(w.m.y - e.y) < (r + 20) * PX;   // 自機の箱 20×40 px と半径 r px の物
  const R15 = { at: [[24, -13], [24, -7], [32, 1], [24, 9], [24, 15]] };   // 宇宙の大きい敵の誘導弾 5 発の出る所 [横, 縦]（$060A33BC。プ）
  // 任務 5 の最後の敵・任務 6 の 3 機（$060A1CA8。動き $060A1D58。レイノス2 解析 55 の 9 章。プ＋実）。値は表 $06039F42 を難しさ（GL）で引く（添字 0〜5。GL 1〜5 は 1〜5）
  //  耐久力：型（添え値の下 8 ビット）が 1 なら 10000、ほかは 4000。動き（無重力）：流れる（向いている方へ ±3/16 で 10 px／f まで、縦は自機の方へ ±1/16 で 0.5 px／f まで。32〜256 f）
  //   → 時間が尽きたら横を 3/16 ずつ落とし、1 px／f 以下で止まる【推定：落とし方は読んでいない】→ 16〜64 f 待つ → 4 つから乱数で 1 つ：流れる・誘導弾 3 発・狙い撃ち（r10+5 回）・子の物体（$060A25A8。解析 57 の 4 章：自機の方へ 16 px／f で 31 f まで飛び、自機に当たると傷 507 を 1 回与えて止まる → 30 f 止まる → 同じ速さで親へ戻り、17 px 以内で消える。戻る間は当たらない。撃っても壊れない。親は子が戻るまで待つ。腕の向きの範囲 FEAC〜011C は入れていない【未】）。
  //  カメラの横が 7680 以上の所（任務 5 の最後の場面）では考える処理を呼ばない（動かない。銃だけ）。
  //  銃：(r10+0)＋3 回待ち、横の速さが 3 px／f 以下のとき、向いている側 (48, +32) px から 7 方向（0・±40・±84・±128／1024 周）に記録 $06039308（6 px／f、命 133）。実測の 126 f は処理落ち（2 f に 1 回）で延びた数で、試作は回数で入れた（解析 57 の 10 章【案】）
  //  狙い撃ち：自機の方へ 1 回撃つと、記録 $0603931C の「続けて出す数」15 で 1 回おきに 15 発の列（L2COL）。これを r10+5 回、間 11 回でくり返す（腕を向け直す時間は入れていない【推定】）
  const R16 = { hp: [4000, 10000], wait: [60, 140, 120, 100, 80, 60], turn: [30, 8, 6, 4, 3, 2], aimN: [20, 2, 2, 3, 3, 4], flow: [32, 256], acc: 3 / 16, vmax: 10, vyAcc: 1 / 16, vyMax: 0.5, stop: 1, pause: [16, 64], still: 7680,
    fan: [0, 40, -40, 84, -84, 128, -128], kid: { hp: 30000, hr: 8, v: 16, fly: 31, dmg: 338, stop: 30, near: 17 }, fanAt: [48, 32], fanV: 6, fanLife: 133, sw: 3, aimGap: 11, gunV: 3, msl: [[24, -8], [32, -1], [40, 6]], aimV: 16, aimLife: 31 };
  // 任務 6 の 11 機の敵（$060A62B0。動き $060A634C。解析 35・55 の 10 章・57 の 11 章。プ＋実）：横は左へ動きつづける（(8,r11) を引く。速さは難しさの表 $06039F72）。
  //  自機が横 40 px（$0602085E の $FD80）の中に来ると、0〜127 f 待って上か下を乱数で選び、縦を acc ずつ vmax まで速める。離れたら待つ段へ戻る（縦の速さはそのまま【推定】）。
  //  銃：待ち（r10+4）＋3 回ごとに横へ 1 発（記録 $06039330、16 px／f、31 f で消える）。GL 3 で 93 f（実測と合う）。表の値は GL 1〜5
  const R18 = { near: 40, wait: [0, 127], vx: [0.5, 1, 1.5, 2, 3], acc: [1, 1, 2, 2, 3].map(a => a / 16), vmax: [8, 16, 24, 32, 40].map(a => a / 16), gun: [120, 100, 90, 60, 45], sw: 3, at: 12, v: 16, life: 31 };
  // 大きな飛ぶ艇（灰 $060A05D4・緑 $060A05D0）の銃の向き（解析 55 の 2 章。プ）：90 f ごとに自機への向きを決め直し、砲は 1 f に 20/1024 周ずつそちらへ回る。弾 6 px／f。向きの範囲 FF58〜01F0 は入れていない【未】
  //  爆弾（解析 57 の 3 章。プ＋実）：灰は自機との横の差が 80 px 以内の f に数えへ 1、緑は動いている f に 2 を足し、組の 1 発目は first・2・3 発目は next（GL 1〜5）に届くと落とす。
  //   爆弾は縦に 1/16 px／f² で 灰 3・緑 6 px／f まで落ち、自機か地形に当たると爆発（毎 f 式の値で灰 2・緑 5 の傷を 34・15 f。止まった自機では 3・7）。爆弾そのものは傷を与えない。撃てるかは読んでいない（撃てないとした【推定】）
  const R4 = { re: 90, turn: 20, v: 6, near: 80, first: [280, 240, 200, 180, 120], next: [200, 180, 150, 120, 90], bomb: { '60A05D4': ['60A0464', 1, 3, 2, 34], '60A05D0': ['60A0158', 2, 6, 5, 15] }, acc: 1 / 16, hr: 6 };
  // 任務 6 の最後（R22。解析 55 の 14 章。プ＋実）：戦う敵ではなく、腕 3 本が艦を離し、艦が下へ落ちて消える演出。4 つとも撃っても減らない。演出の間、自機は動かない（実）。
  //  腕（$060A8448・85C4・869A → 動き $060A8510）：段階の番号が 9 になると、30・50・118 f 待って、横に 0.5 px／f で 360 f 動いて止まる（向きは艦から離れる側【推定：r9 の欄は読んでいない】。縦 −0.5 px／f の段の長さ (12,r11) は読んでいない【未】：入れていない）。
  //  艦（$060A8764 → $060A87C8 → $060A8810）：番号が 9 になると 180 f 待ち、下へ 0.625 px／f で動き、画面から出たら消えて任務が終わる（$0602F9D0 ＝ 1）。
  //  番号を 9 にするものは読んでいないので、4 つが出た時とした【推定】
  const HOLD = { mx: 0, my: 0, jump: false, jumpPressed: false, fire: false, cannon: false, hit: false, dash: false, crouch: false, shield: false };   // 演出の間の入力（何も押していない）
  const R22 = { arm: { '60A8448': 30, '60A85C4': 50, '60A869A': 118 }, armV: 0.5, armT: 360, ship: '60A8764', wait: 180, down: 0.625 };
  // 砲台（$060A4190。解析 55 の 3 章。プ＋実）。任務 1 は戦車、任務 2 は門（耐久力 5000。壊すと限界が開く：門の決まりは上の gates）。
  //  戦車の動き（$060A4238。解析 57 の 11 章）：毎回自機の方へ向く。走る：向いた側へ 1/16 px／f² で 1 px／f まで、(乱数 & 3 ＋ 1) × 75 回。止まる：1/16 ずつ 0 へ、0 になったら同じ長さを、自機が横 320 px 以内の回だけ数える。
  //  戦車の銃：360 f 待つ。自機が前の 320 px 以内なら、8 f おきに 13 発（記録 $06039150、3 px／f）。砲は 1 f に 4/1024 周ずつ自機へ回る（範囲 FF00〜0054 は入れていない【未】）。
  //  門（配置の記録の 7 つ目の印＝e.gate）の銃（$060A4244・4468）：4 発を 1 回おき、組の間 575 f（実）、16 px／f（記録 $060391C8）。出る所は門から (−78, −66) px に、砲の向きへ 80 px と直角に −3〜＋4 px（乱数）を足した所（解析 57 の 11 章）。砲は自機へ向ける（範囲は入れていない【未】）
  const R5 = { run: 75, acc: 1 / 16, v: 1, near: 320, wait: 360, n: 13, every: 8, sv: 3, turn: 4, life: 60 /* 弾の命は読んでいない【推定】 */, gate: { n: 4, cyc: 575, v: 16, life: 40, at: [-78, -66], fwd: 80, side: [-3, 4] } };
  // 任務 3 の試合の相手 5 人の銃（レイノス2 解析 55 の 6・17 章。プ＋実）。銃の処理（r10+28）は動きと別に回るので、ここでは銃だけを入れる。動き（選ぶ表と跳ぶ動き）は物理の操縦で動かす段階 4 に回す（今は歩く機体の操縦 P7[50]）。
  //  1 人目：撃たない（跳んで踏みつける。踏みつけの傷は読んでいない【未】）。2 人目：止まって狙い、60 f のあいだ毎 f 撃つ（記録 $06039218、16 px／f、ばらつき (乱数 & 112) − 48 ／1024 周【推定：単位】）。組の間は実測 145〜289 f の幅の乱数【推定】。
  //  3 人目：284 f おきに 1 発（$060391F0、10 px／f）。4 人目：14 f おきにまっすぐの誘導弾（曲がる間 −6 → 6 px／f）を 6 発、1 回り 194 f（実）。5 人目：32 f おきに 1 発（$06039290、16 px／f）。動きの中で撃つ弾（3 人目 21C4、4 人目 64F4・6430、5 人目の跳ぶ動きの中）は段階 4
  const R12 = [null, { len: 60, gap: [145, 289], v: 16, rec: '06039218', spread: [-48, 112] }, { every: 284, v: 10, rec: '060391F0' }, { every: 14, n: 6, cyc: 194, turn: -6 }, { every: 32, v: 16, rec: '06039290' }];
  const r12Gun = (s, w, e) => { const q = R12[e.duel], m = w.m, f = m.x > e.x ? 1 : -1, x = e.x + f * 12 * PX, y = e.y + 20 * PX; if (!q) return;
    if (q.turn) { const k = e.age % q.cyc; if (k < q.every * q.n && k % q.every === 0) l2msl(s, w, x, y, f, q.turn, MSLPW.duel4); return; }
    if (q.every) { if (e.age % q.every === 0) aimed(w, { x, y }, q.v, 0, 40 / FPS, q.rec); return; }
    if (e.gt == null) e.gt = q.gap[0] + Math.floor(rnd(s) * (q.gap[1] - q.gap[0] + 1));
    if (--e.gt > 0) return; if (e.gt === 0) e.gn = q.len;
    if (e.gn > 0) { e.gn--; const a = Math.atan2(m.y - y, m.x - x) + ((rnd(s) * 256 & q.spread[1]) + q.spread[0]) / 1024 * 2 * Math.PI; w.shots.push(l2b({ x, y, vx: Math.cos(a) * q.v * VPF, vy: Math.sin(a) * q.v * VPF, life: 40 / FPS, big: 1, own: 0, dmg: 0, art: 'shotEn' }, q.rec)); if (e.gn === 0) e.gt = null; } };
  // 宇宙の小さい敵（$060A013C。動き $060A0234。レイノス2 解析 33・55 の 8 章・57 の 7 章。プ＋実）。型＝配置の添え値の下 8 ビット（添え値 0 でも GL 4 以上なら型 1）。
  //  銃の回り：待ち（r10+22）＋1 f のあいだ狙う → 撃つ長さ（r10+1）＋1 f のあいだ、型 0 は 5 f おきに弾（記録 $06039254）、型 1 は 25 f おきにまっすぐの誘導弾、型 2 は 10 f おきに誘導弾 → 切りかえ 2 f。GL 3 の型 0 で 1 回り 149 f（実測と合う）。
  //  値は表 $06039DF2（型ごと、GL 1〜5）。型 0 の弾の速さは実測（任務 5 で 4.4、任務 6 で 9 px／f。記録は同じで、速さの欄の読み方は確かめていない）。誘導弾の威力は MSLPW.r14（型 2 も同じとした【推定】）
  const R14 = { len: [[15, 20, 25, 35, 45], [10, 15, 20, 25, 30], [90, 100, 120, 160, 190]], wait: [180, 150, 120, 90, 60], turn: [[30, 20, 18, 12, 8], [-2, -3, -3, -4, -4], [20, 18, 12, 8, 4]], every: [5, 25, 10], sw: 2, v: { 25: 4.4, 26: 9 }, life: 35, at: [10, 18] };
  // 任務 1 の最後の敵（$060A4924。本体 物体 108・動き $060A4A6C。レイノス2 解析 55 の 5 章・57 の 5 章。プ＋実）
  //  本体：18 段の決まった並び（表 $060A4C24）をくり返す。dx ＝ 自機 − 本体の横。A：|dx| ≤ 176 なら速く離れる（480 まで）、≤ 480 ならゆっくり離れる 180 f、それより遠いと速く寄る（176 まで）。
  //   B：≤ 176 なら速く寄る 120 f、≤ 480 なら速く寄る 180 f、遠いとゆっくり寄って 176 で速く寄る 120 f。寄る：ゆっくり寄る（傷 100 か 360 f で終わる）。合わせる：ゆっくり ±16 px まで。止まる：1/16 ずつ 0 へ。待つ：60 f。
  //   ゆっくり＝1/16 ずつ 3 px／f まで、速く＝2/16 ずつ 7.875 px／f まで。向きは自機の方【推定】。止まった後の絵の終わりを待つ分は入れていない【未】
  //  部品（本体からのずれ。右向きのとき、左向きは横が逆。縦は原作の向き）：109（5000）・110 光線（1300）・111（800）・112 誘導弾の砲（1800）。部品は毎 f 本体に付いて動く。
  //   110：自機が前・横 90〜500 px・自機が本体の 50 px 上より下のとき、150 f のあいだ毎 f 前へ（記録 $06039164、16 px／f）。間は実測 414 f。
  //   111：自機が前のとき 240 f に 4 f おき 60 発（$06039178、10 px／f、自機へ）。間は実測 1176 f。
  //   112：900 f と 720 f を交互に待ち（自機が 64 px より上なら 3/4）、誘導弾を 32 f おきに 5 発（出る所は表の 3 つを順に【推定：4・5 発目はくり返し】、曲がる間 10、威力 MSLPW.r11）。
  //   109（解析 58 の 2 章。プ＋実）：600 f 待つ → 砲を向ける（部品の位置＋(0, 8 px) から自機への向きを −12〜＋56／1024 周に収める。原作の向き：前が 0、下が＋）→ 自機が下か同じ高さ・前・横 200 px 以上で、
  //    砲の向きにそって (194, 16) px から記録 $0603913C（6 px／f、命 106）を 1 発 → 撃つ絵のあいだ待って、待つへ戻る。撃つ絵の長さは実測の間 656 f − 600 の 56 f とした【推定】。砲は狙う向きへすぐ向く【推定：回る速さを読んでいない】
  //    109 は毎 f 耐久力を 5000 に戻す（$060A5A18。1 回に 5000 以上の傷でないとこわれない）
  //   〔訂正 試作 225〕前の「109 の 4 発（$06039128）と本体の誘導弾 3 発」は誤り（解析 58）：109 は 1 発だけ。誘導弾 3 発は近くの歩く機体の別種 $060A2BB4 の物（試作には出し方を問い合わせ中【未】）
  const R11 = { seq: ['A', 'stop', 'wait', 'near', 'B', 'stop', 'wait', 'match', 'stop', 'wait', 'wait', 'B', 'near', 'A', 'stop', 'wait', 'wait', 'match'], close: 176, far: 480, slow: [1 / 16, 3], fast: [2 / 16, 7.875], tol: 16, wait: 60, nearT: 360, nearHp: 100,
    parts: [[71, -77, 5000], [140, -157, 1300], [-182, -166, 800], [-103, -166, 1800]],
    beam: { x: [90, 500], up: 50, len: 150, cyc: 414, v: 16, rec: '06039164' }, gun: { len: 240, every: 4, cyc: 1176, v: 10, rec: '06039178' },
    msl: { wait: [900, 720], hi: 64, k: 3 / 4, n: 5, every: 32, at: [[56, -60], [32, -68], [8, -76]], turn: 10 },
    gun9: { wait: 600, aim: [-12, 56], up: 8, x: 200, at: [194, 16], v: 6, life: 106, rec: '0603913C', anim: 56, hp: 5000 } };
  // 任務 4 の補給部隊 6 台（R13。解析 55 の 7 章・57 の 6 章。プ＋実）：左から 13 最後（500）→ +63 14 小（100）→ +58 15 小 → +48 16 小 → +172 17 大きい車（600）→ +212 18 先頭（200）。同じ高さ、1.5 px／f で自機を待たずに進む。
  //  先頭の車の銃：60 f 待つ → 120 f のあいだ、前にいて縦の差 32 px 以内の敵がいれば 10 f おきに (+14, −23) px から横へ撃つ（記録 $060392CC、約 14 px／f、敵への傷 近 20・中 6・遠 1、近は 1 f・中は 3 f まで）→ 60 f 待つ。
  //  終わり：大きい車が着くと消えて任務は成功（原作は横 19456 px。試作の地図は 15808 px なので地図の右の端 −80 とした【推定】）。先頭・最後・小さい車が壊れると失敗の印（$002FFC35 のビット 2。失敗と読んだ【推定】）。大きい車が壊れたときは別の処理（読んでいない。失敗とした【推定】）。
  //  車が受ける傷：敵の弾が当たると、記録の式の値の傷を受ける（自機の状態の倍率はかけない）【推定：車の装甲は読んでいない】。$002FFC48 が 6500 をこえると大きい車の耐久力が減る処理は入れていない【未】
  const R13 = { cars: [[0, 500], [63, 100], [121, 100], [169, 100], [341, 600, 'big'], [553, 200, 'lead']], v: 1.5, gun: { wait: 60, len: 120, every: 10, dy: 32, at: [14, -23], v: 14, dmg: [20, 6, 1], rec: '060392CC' } };
  // QZ の部品ごとの銃（R23。レイノス2 解析 55 の 11・15・16 章。プ＋実）。部品の考える処理は「待つ（4,r10）f → 撃つ長さ（2,r10）f だけ撃つ処理を動かす → 切りかえ」を回る（1 回りは 待つ＋長さ＋4 f。実測の 424・126 f と合う）。
  //  撃つ処理の中の間は絵の数えで決まるので、1 回りの中の撃つ時（始め first・間 every・数 n）は実測から。right：自機が部品よりこの px 以上右にいるときだけ撃つ（QZ の後ろを守る砲。プ）。
  //  弾の命は 60 f とした【推定】。dirs：狙いからずらす向き（／1024 周。番号 41 の 2 方向のずらしは読んでいない：番号 38 と同じとした【推定】）。spread：(乱数 & 112) − 48 で散らす。
  //  112 は 1 回り（186 f）に 1 回撃ち、記録 $06039448 の「続けて出す数」15 で列になる（L2COL。実測の約 14 発）。部品 101〜103（解析 58 の 1 章。プ＋実）：240 f 待って 4 f おきに 15 発の誘導弾（威力 MSLPW.big ＝ R15・R16 と同じ、曲がる間 8）。msl：曲がる間
  //  本体 2 つ目（物体 100）が倒れると、芯（物体 99）が 240 f の「こわれる」状態（$060A06D4）へ：毎 f、1/8 で部品を 1 つ乱数でこわし（物体 100＋(乱数 & 15)。部品の外の番号は何も起きない）、1/4 で芯のまわりに爆発。
  //   240 f が尽きると芯と残りの部品が消え、任務の終わり（$0602F9D0 に 1【推定】）。部品は芯がこわれる間も自分の銃を回す【推定：付く先の芯は生きている】。爆発の出る所は芯のまわり ±64 px とした【推定】
  const QZG = { 1: { wait: 240, len: 60, first: 2, every: 4, n: 15, msl: 8 }, 4: { wait: 120, len: 90, first: 11, every: 11, n: 8, rec: '060393E4', v: 7, dirs: [-0x30, 0x20] }, 6: { wait: 240, len: 180, first: 29, every: 80, n: 2, rec: '060393F8', v: 7, right: 64 },
    7: { wait: 360, len: 60, first: 2, every: 42, n: 2, rec: '0603940C', v: 6, right: 128 }, 8: { wait: 120, len: 2, first: 2, every: 1, n: 1, rec: '06039420', v: 13, dirs: [-0x30, 0x20] }, 10: { wait: 180, len: 50, first: 0, every: 1, n: 50, rec: '06039434', v: 16, spread: [-48, 112] }, 12: { wait: 180, len: 2, first: 2, every: 1, n: 1, rec: '06039448', v: 8, right: 48 } };
  [2, 3, 5, 9, 11].forEach(k => { QZG[k] = Object.assign({}, QZG[k - 1]); }); QZG[11].len = QZG[11].n = 60;   // 105 は 104、109 は 108、111 は 110 と同じ（111 だけ長さ 60）
  const QZDIE = { len: 240, part: 0x70, boom: 0x30, pick: 15, near: 64 };   // 上の「こわれる」状態
  const qzGun = (s, w, e) => { const q = e.qg, m = w.m, cyc = q.wait + q.len + 4, k = (e.qt = (e.qt ?? Math.floor(rnd(s) * cyc)) + 1) % cyc - q.wait - q.first;
    if (k < 0 || k % q.every || k / q.every >= q.n || (q.right && (m.x - e.x) / PX < q.right)) return;
    if (q.msl) { l2msl(s, w, e.x, e.y, Math.sign(m.x - e.x) || 1, q.msl, MSLPW.big); return; }
    const a0 = Math.atan2(m.y - e.y, m.x - e.x); for (const d of q.dirs || [q.spread ? (rnd(s) * 256 & q.spread[1]) + q.spread[0] : 0]) { const a = a0 + d / 1024 * 2 * Math.PI; w.shots.push(l2b({ x: e.x, y: e.y, vx: Math.cos(a) * q.v * VPF, vy: Math.sin(a) * q.v * VPF, life: 60 / FPS, big: 1, own: 0, dmg: 0, art: 'shotEn' }, q.rec)); } };
  const l2zg = s => !!s.d.zeroG && !s.gOn;   // 今いる所が無重力か（任務 6 は要塞の中から重力あり）
  const l2msl = (s, w, x, y, face, turn, pw) => { const zg = l2zg(s), R = (a, b) => a + Math.floor(rnd(s) * (b - a + 1)), vy = zg ? MSL.vyZ : MSL.vyG;
    const e = mk('l2fly', MSL.hp, [MSL.hr, MSL.hr], { x, y, ly: 1, col: '#c0a060', k7: 100, h: '6036454', age: 0, pts: 0, glw: 0, turn, face, pw,
      vx: turn < 0 ? face * -turn : face * R(MSL.vx[0], MSL.vx[1]) / 16, vy: turn < 0 ? 0 : R(vy[0], vy[1]) / 16, ph: turn < 0 ? 'line' : 'push' });
    s.act.push(e); w.enemies.push(e); return e; };
  const r22arm = (s, e) => { e.inv = 1; s.cut22 = s.cut22 || s.f; const t = s.f - s.cut22 - R22.arm[e.h], z = s.act.find(q => q.h === R22.ship); if (t >= 0 && t < R22.armT) e.x += Math.sign(e.x - (z ? z.x : e.x) || 1) * R22.armV * PX; };   // 上の R22（腕）
  // 飛ぶ敵のふだんの動き（画面の横 64〜192 px を往復し、出た高さのまわりを上下にゆれる。前からの書き方で、原作の動きは種類ごとに違う：宇宙の小さい敵の 0A44・0AB4 などは読んだが速さの上限を入れていない【未】）
  const flyMove = (s, e) => { if (e.still) return; const sx = s.mx(e.x) - s.camL; if (sx < 64) e.dir = 1; else if (sx > 192) e.dir = -1; e.x += e.dir * e.spd * PX; e.uv += e.y > e.hy ? -0.0625 : 0.0625; e.y += e.uv * PX; };
  const r4bomb = (s, w, e) => { if (e.ph === 'blast') return blastStep(s, w, e); e.vy = Math.min(e.cap, e.vy + R4.acc); e.y -= e.vy * PX; if (hitMe(w, e, R4.hr) || A.solidAt(e.x, e.y)) l2blast(e, e.pw[0], e.pw[1]); else if (s.my(e.y) > s.camT + 224 + MSL.off) { e.hp = 0; e.gone = 1; } };   // 上の R4 の爆弾
  // 任務 6 の 68 機の敵（$060A66C4。レイノス2 解析 40・41・56 の 4 章・58 の 3 章。プ＋実）：待つ（表 $06039FA2 の 3 段目）→ 撃つ（2 段目）をくり返す。撃つ状態は添え値で選ぶ（表 $060A734C）。
  //  砲は毎 f、自機への向きを範囲に収めて、1 段目の量（1/1024 周）ずつ寄せる（$060A688E〜。撃つ間も回る）。範囲は撃つ状態ごと（実：解析 56 の 4 章）。添え値 0・3 の範囲は読んでいない（ほぼ 1 周とした【推定】）
  //  撃つ状態に入った回に 1 発目、そのあと「間」ごと。出る所は砲の向きにそって（at、原作の向き：前が横、下が＋）。表の 4 段目は添え値 0 の誘導弾の曲がる間（負はまっすぐ）
  //  表の 4 段のうち 1・4 段目は実装スレッドが主記憶から読んだ（l2_begin_m6。2・3 段目は解析 41 の表と同じ）。添え値 1 の弾は毎 f、向きを −1/1024 周ずつ変える（$06032878。spin。回る向きは原作の向きの値を減らす向き【推定】）
  //  添え値 5〜9 の撃つ状態を使う物は任務 6 で見ていない（解析 58 の残り）
  const R19 = { tab: [ // 添え値 0〜4 × [1 段目 回る量, 2 段目 撃つ長さ, 3 段目 待つ長さ, 4 段目]（列は難しさ 0〜5）
      [[30, 2, 4, 8, 10, 20], [40, 30, 60, 90, 120, 180], [420, 300, 240, 180, 180, 120], [120, -4, -5, -6, -8, -10]],
      [[-12, 4, 8, 12, 16, 20], [24, 60, 60, 60, 60, 120], [240, 300, 240, 180, 120, 120], [120, 30, 20, 18, 12, 8]],
      [[1, 1, 2, 3, 4, 8], [30, 15, 15, 15, 15, 15], [120, 300, 240, 180, 120, 60], [60, 30, 20, 18, 12, 8]],
      [[1, 6, 7, 8, 9, 10], [20, 20, 40, 60, 90, 120], [600, 180, 120, 120, 120, 120], [120, 30, 20, 18, 12, 8]],
      [[1, 2, 6, 8, 9, 10], [50, 10, 20, 30, 60, 60], [300, 180, 120, 120, 120, 120], [120, 30, 20, 18, 12, 8]]],
    fire: [{ every: 35, at: [[42, 0]], msl: 1, lim: [-508, 508] }, { every: 7, at: [[77, 0]], rec: '06039394', v: 3, life: 85, spin: 1, lim: [128, 384] }, { every: 105, at: [[72, -1]], rec: '060393A8', v: 8, life: 56, lim: [28, 424] },
      { every: 10, at: [[48, 0]], rec: '060393BC', v: 16, life: 40, lim: [-508, 508] }, { every: 10, at: [[16, -3], [16, 3]], rec: '060393D0', v: 7, life: 114, lim: [-508, 508] }] };
  const L2H = {
    '60A66C4'(s, w, e) { const m = w.m, g = s.gl || 3, T = R19.tab[e.par] || R19.tab[4], F = R19.fire[e.par] || R19.fire[4], U = 2 * Math.PI / 1024;   // 上の R19
      flyMove(s, e); if (e.ph == null) { e.ph = 0; e.pt = Math.floor(rnd(s) * T[2][g]); e.ga = Math.atan2(e.y - m.y, m.x - e.x) / U; }
      if (--e.pt <= 0) { e.ph ^= 1; e.pt = e.ph ? T[1][g] : T[2][g]; e.k10 = 0; }
      const want = A.clamp(Math.atan2(e.y - m.y, m.x - e.x) / U, F.lim[0], F.lim[1]); e.ga += A.clamp(want - e.ga, -T[0][g], T[0][g]);   // 角は原作の向き（1/1024 周、下が＋）
      if (!e.ph || e.k10-- > 0) return; e.k10 = F.every - 1; const a = e.ga * U, c = Math.cos(a), sn = Math.sin(a);
      for (const o of F.at) { const x = e.x + (o[0] * c - o[1] * sn) * PX, y = e.y - (o[0] * sn + o[1] * c) * PX;
        if (F.msl) l2msl(s, w, x, y, Math.sign(c) || 1, T[3][g], MSLPW.r19); else w.shots.push(l2b({ x, y, vx: c * F.v * VPF, vy: -sn * F.v * VPF, life: F.life / FPS, big: 1, own: 0, dmg: 0, art: 'shotEn', spin: F.spin || 0 }, F.rec)); } },
    '60A4924'(s, w, e) { const m = w.m, Q = R11, dx = (m.x - e.x) / PX, d = Math.abs(dx), to = Math.sign(dx) || 1;   // 上の R11
      if (e.si == null) { e.si = -1; e.st = null; e.vx = 0; e.parts = Q.parts.map(q => { const p = mk('l2part', q[2], [14, 10], { x: e.x, y: e.y, ly: 1, col: '#7a7a6a', qo: q }); w.enemies.push(p); return p; }); e.cb = 0; e.cg = 0; e.cm = Q.msl.wait[0]; e.mi = 0; e.mn = 0; e.c9 = Q.gun9.wait; }
      const mv = (dir, sp) => { e.vx = A.clamp(e.vx + dir * sp[0], -sp[1], sp[1]); };
      if (!e.st) { e.si = (e.si + 1) % Q.seq.length; const k = Q.seq[e.si]; e.st = { k, t: 0, hp: e.hp };
        if (k === 'A') Object.assign(e.st, d <= Q.close ? { dir: -to, sp: Q.fast, end: x => x >= Q.far - Q.tol } : d <= Q.far ? { dir: -to, sp: Q.slow, T: 180 } : { dir: to, sp: Q.fast, end: x => x <= Q.close + Q.tol });
        else if (k === 'B') Object.assign(e.st, d <= Q.close ? { dir: to, sp: Q.fast, T: 120 } : d <= Q.far ? { dir: to, sp: Q.fast, T: 180 } : { dir: to, sp: Q.slow, end: x => x <= Q.close + Q.tol, then: { sp: Q.fast, T: 120 } }); }
      const S = e.st; S.t++;
      if (S.k === 'A' || S.k === 'B') { mv(S.dir, S.sp); if ((S.T && S.t >= S.T) || (S.end && S.end(d))) { if (S.then) Object.assign(S, S.then, { t: 0, end: null, then: null }); else e.st = null; } }
      else if (S.k === 'near') { mv(to, Q.slow); if (S.t >= Q.nearT || S.hp - e.hp >= Q.nearHp) e.st = null; }
      else if (S.k === 'match') { mv(to, Q.slow); if (d <= Q.tol) e.st = null; }
      else if (S.k === 'stop') { e.vx -= Math.sign(e.vx) * Math.min(Math.abs(e.vx), Q.slow[0]); if (e.vx === 0) e.st = null; }
      else if (S.t >= Q.wait) e.st = null;
      e.x += e.vx * PX; e.face = to;
      for (const p of e.parts) { p.x = e.x + e.face * p.qo[0] * PX; p.y = e.y - p.qo[1] * PX; }
      const [p109, p110, p111, p112] = e.parts, front = (p, lo, hi) => { const q = (m.x - p.x) / PX * e.face; return q > lo && q < hi; };
      if (p109.hp > 0) { const G = Q.gun9; p109.hp = G.hp; if (--e.c9 <= 0) { const dx = (m.x - p109.x) / PX * e.face, dyD = (p109.y - m.y) / PX - G.up, a = A.clamp(dx > 0 ? Math.atan2(dyD, dx) / (2 * Math.PI) * 1024 : 0, G.aim[0], G.aim[1]) / 1024 * 2 * Math.PI;
        if (dx >= G.x && m.y <= p109.y) { const c = Math.cos(a), sn = Math.sin(a); w.shots.push(l2b({ x: p109.x + e.face * (G.at[0] * c - G.at[1] * sn) * PX, y: p109.y - (G.at[0] * sn + G.at[1] * c) * PX, vx: e.face * c * G.v * VPF, vy: -sn * G.v * VPF, life: G.life / FPS, big: 1, own: 0, dmg: 0, art: 'shotEn' }, G.rec)); e.c9 = G.wait + G.anim; } } }
      if (p110.hp > 0) { if (e.cb > 0) e.cb--; if (e.cb <= 0 && front(p110, Q.beam.x[0], Q.beam.x[1]) && m.y < e.y + Q.beam.up * PX) e.cb = Q.beam.cyc; if (e.cb > Q.beam.cyc - Q.beam.len) w.shots.push(l2b({ x: p110.x, y: p110.y, vx: e.face * Q.beam.v * VPF, vy: 0, life: 40 / FPS, big: 1, own: 0, dmg: 0, art: 'shotEn' }, Q.beam.rec)); }
      if (p111.hp > 0) { if (e.cg > 0) e.cg--; if (e.cg <= 0 && front(p111, 0, 1e9)) e.cg = Q.gun.cyc; const k = Q.gun.cyc - e.cg; if (e.cg > 0 && k < Q.gun.len && k % Q.gun.every === 0) aimed(w, p111, Q.gun.v, 0, 40 / FPS, Q.gun.rec); }
      if (p112.hp > 0) { if (e.mn > 0) { if (--e.mt <= 0) { const a = Q.msl.at[(Q.msl.n - e.mn) % Q.msl.at.length]; l2msl(s, w, p112.x + e.face * a[0] * PX, p112.y - a[1] * PX, e.face, Q.msl.turn, MSLPW.r11); e.mn--; e.mt = Q.msl.every; } }
        else if (--e.cm <= 0) { e.mn = Q.msl.n; e.mt = 1; e.mi ^= 1; e.cm = Math.round(Q.msl.wait[e.mi] * (m.y - p112.y > Q.msl.hi * PX ? Q.msl.k : 1)); } }
      },
    '60A25A8'(s, w, e) { const K = R16.kid, p = e.mom;   // 上の R16 の子の物体（速さは試作の座標の向き）
      if (e.ph === 'fly') { e.x += e.vx * PX; e.y += e.vy * PX; if (hitMe(w, e, K.hr)) { A.hurt(w, K.dmg); e.t = 0; } if (--e.t <= 0) { e.ph = 'stop'; e.t = K.stop; } }
      else if (e.ph === 'stop') { if (--e.t <= 0) e.ph = 'back'; }
      else { const dx = p.x - e.x, dy = p.y - e.y, vx = Math.abs(e.vx) * PX, vy = Math.abs(e.vy) * PX; e.x += A.clamp(dx, -vx, vx); e.y += A.clamp(dy, -vy, vy); if ((Math.abs(dx) <= K.near * PX && Math.abs(dy) <= K.near * PX) || p.hp <= 0) { e.hp = 0; e.gone = 1; } } },
    '60A0464'(s, w, e) { r4bomb(s, w, e); },
    '60A0158'(s, w, e) { r4bomb(s, w, e); },
    '60A013C'(s, w, e) { const g = gl1(w), m = w.m, f = m.x > e.x ? 1 : -1;   // 上の R14
      flyMove(s, e);
      if (e.ty == null) { e.ty = (e.par & 255) || (g + 1 >= 4 ? 1 : 0); e.k14 = -Math.floor(rnd(s) * (R14.wait[g] + R14.len[e.ty][g] + 4)); }
      const W = R14.wait[g] + 1, L = R14.len[e.ty][g] + 1, k = ++e.k14 - W; if (k >= L + R14.sw) { e.k14 = 0; return; } if (k < 0 || k >= L || k % R14.every[e.ty]) return;
      if (e.ty === 0) aimed(w, e, R14.v[s.n] || R14.v[26], 0, R14.life / FPS, '06039254'); else l2msl(s, w, e.x + f * R14.at[0] * PX, e.y + R14.at[1] * PX, f, R14.turn[e.ty][g], MSLPW.r14); },
    '60A4190'(s, w, e) { const m = w.m, dx = m.x - e.x, side = dx > 0 ? 1 : -1, R = (a, b) => a + Math.floor(rnd(s) * (b - a + 1)), want = Math.atan2(m.y - e.y, dx);   // 上の R5
      if (e.gate) { const G = R5.gate, k = e.age % G.cyc; if (k < 2 * G.n && k % 2 === 0) { const o = { x: e.x + G.at[0] * PX, y: e.y - G.at[1] * PX }, a = Math.atan2(m.y - o.y, m.x - o.x), sd = R(G.side[0], G.side[1]), c = Math.cos(a), sn = Math.sin(a);
        w.shots.push(l2b({ x: o.x + (c * G.fwd - sn * sd) * PX, y: o.y + (sn * G.fwd + c * sd) * PX, vx: c * G.v * VPF, vy: sn * G.v * VPF, life: G.life / FPS, big: 1, own: 0, dmg: 0, art: 'shotEn' }, '060391C8')); } return; }
      const nearP = Math.abs(dx) < R5.near * PX, len = () => R5.run * R(1, 4); if (e.ph == null) { e.ph = 'stop'; e.t = len(); e.gw = R5.wait; e.ga = want; e.vx = 0; }
      if (e.ph === 'run') { e.vx = A.clamp(e.vx + side * R5.acc, -R5.v, R5.v); if (--e.t <= 0) e.ph = 'brake'; }
      else if (e.ph === 'brake') { e.vx -= Math.sign(e.vx) * Math.min(Math.abs(e.vx), R5.acc); if (e.vx === 0) { e.ph = 'stop'; e.t = len(); } }
      else if (nearP && --e.t <= 0) { e.ph = 'run'; e.t = len(); }
      if (e.vx) { const nx = e.x + e.vx * PX, g = A.groundAt(nx, e.y + 20 * PX); if (g > -1e8) { e.x = nx; e.y = g + 10 * PX; } else e.vx = 0; }
      e.ga = turnTo(e.ga, want, R5.turn);
      if (e.gw > 0) e.gw--; else if (e.nS == null) { if (nearP && side === (Math.cos(e.ga) >= 0 ? 1 : -1)) { e.nS = 0; } }
      if (e.nS != null && e.age % R5.every === 0) { w.shots.push(l2b({ x: e.x, y: e.y, vx: Math.cos(e.ga) * R5.sv * VPF, vy: Math.sin(e.ga) * R5.sv * VPF, life: R5.life / FPS, big: 1, own: 0, dmg: 0, art: 'shotEn' }, '06039150')); if (++e.nS >= R5.n) { e.nS = null; e.gw = R5.wait; } } },
    '60A8764'(s, w, e) { e.inv = 1; s.cut22 = s.cut22 || s.f; if (s.f - s.cut22 < R22.wait) return; e.y -= R22.down * PX; if (s.my(e.y) - s.camT > 224 + e.hr[1] / PX) { e.hp = 0; e.gone = 1; s.dropped = 1; } },   // 上の R22（艦）
    '60A8448'(s, w, e) { r22arm(s, e); },
    '60A85C4'(s, w, e) { r22arm(s, e); },
    '60A869A'(s, w, e) { r22arm(s, e); },
    '60A62B0'(s, w, e) { const g = gl1(w), m = w.m, side = m.x > e.x ? 1 : -1, near = Math.abs(m.x - e.x) < R18.near * PX;   // 上の R18
      if (e.ph == null) { e.ph = 'wait'; e.t = -1; e.vy = 0; e.g6 = 0; }
      if (e.ph === 'wait') { if (!near) e.t = -1; else if (e.t < 0) e.t = R18.wait[0] + Math.floor(rnd(s) * (R18.wait[1] - R18.wait[0] + 1)); else if (e.t-- === 0) { e.ph = 'move'; e.ud = rnd(s) < 0.5 ? 1 : -1; } }
      else { e.vy = A.clamp(e.vy + e.ud * R18.acc[g], -R18.vmax[g], R18.vmax[g]); if (!near) { e.ph = 'wait'; e.t = -1; } }
      e.x -= R18.vx[g] * PX; e.y += e.vy * PX;
      if (++e.g6 % (R18.gun[g] + R18.sw) === 0) w.shots.push(l2b({ x: e.x + side * R18.at * PX, y: e.y, vx: side * R18.v * VPF, vy: 0, life: R18.life / FPS, big: 1, own: 0, dmg: 0, art: 'shotEn' }, '06039330')); },
    '60A1CA8'(s, w, e) { const m = w.m, g = s.gl || 3, R = (a, b) => a + Math.floor(rnd(s) * (b - a + 1)), side = m.x > e.x ? 1 : -1;   // 上の R16
      if (e.ph == null) { e.hp = e.hp0 = R16.hp[(e.par & 255) === 1 ? 1 : 0]; e.ph = 'flow'; e.t = R(R16.flow[0], R16.flow[1]); e.fc = side; e.vx = 0; e.vy = 0; e.gw = R16.wait[g]; e.nA = 0; }
      if (s.camL < R16.still) {
        if (e.ph === 'flow') { if (e.t > 0) { e.t--; e.vx = A.clamp(e.vx + e.fc * R16.acc, -R16.vmax, R16.vmax); } else { e.vx -= Math.sign(e.vx) * Math.min(Math.abs(e.vx), R16.acc); if (Math.abs(e.vx) <= R16.stop) { e.ph = 'pause'; e.t = R(R16.pause[0], R16.pause[1]); } }
          e.vy = A.clamp(e.vy + Math.sign(-(m.y - e.y)) * R16.vyAcc, -R16.vyMax, R16.vyMax); }
        else if (e.ph === 'pause') { e.vx -= Math.sign(e.vx) * Math.min(Math.abs(e.vx), R16.acc); if (--e.t <= 0) { const k = R(0, 3); e.fc = side;
          if (k === 1) R16.msl.forEach(q => l2msl(s, w, e.x + e.fc * q[0] * PX, e.y - q[1] * PX, e.fc, R16.turn[g], MSLPW.big));
          if (k === 2) { e.nA = R16.aimN[g]; e.aT = R16.aimGap; }
          if (k === 3) { const a = Math.atan2(m.y - e.y, m.x - e.x), kid = mk('l2fly', R16.kid.hp, [R16.kid.hr, R16.kid.hr], { x: e.x, y: e.y, ly: 1, inv: 1, col: '#8a8a9a', k7: 100, h: '60A25A8', age: 0, pts: 0, glw: 0, vx: Math.cos(a) * R16.kid.v, vy: Math.sin(a) * R16.kid.v, ph: 'fly', t: R16.kid.fly, mom: e }); s.act.push(kid); w.enemies.push(kid); e.kid = kid; e.ph = 'arm'; return; }
          e.ph = 'flow'; e.t = R(R16.flow[0], R16.flow[1]); } }
        else if (e.ph === 'arm') { if (!e.kid || e.kid.hp <= 0) { e.kid = null; e.ph = 'flow'; e.t = R(R16.flow[0], R16.flow[1]); } }
        if (e.nA > 0 && --e.aT <= 0) { e.nA--; e.aT = R16.aimGap + 2 * L2COL['0603931C']; aimed(w, e, R16.aimV, 0, R16.aimLife / FPS, '0603931C'); }
        e.x += e.vx * PX; e.y -= e.vy * PX; }
      if (--e.gw <= 0 && Math.abs(e.vx) <= R16.gunV) { e.gw = R16.wait[g] + R16.sw; const f = e.fc || side, x = e.x + f * R16.fanAt[0] * PX, y = e.y - R16.fanAt[1] * PX;
        for (const a of R16.fan) { const th = a / 1024 * 2 * Math.PI; w.shots.push(l2b({ x, y, vx: f * Math.cos(th) * R16.fanV * VPF, vy: -Math.sin(th) * R16.fanV * VPF, life: R16.fanLife / FPS, big: 1, own: 0, dmg: 0, art: 'shotEn' }, '06039308')); } }
      else if (e.gw <= 0) e.gw = 1; },
    '6036454'(s, w, e) { const m = w.m, zg = l2zg(s), dx = m.x - e.x, dy = -(m.y - e.y);   // 誘導弾（上の MSL）。縦は原作の向き（下が正）
      if (e.ph === 'blast') return blastStep(s, w, e);
      if (e.ph === 'push') { e.vx -= Math.sign(e.vx) * Math.min(Math.abs(e.vx), MSL.dec); if (e.vx === 0) { e.ph = 'home'; e.k = 0; } }
      else if (e.ph === 'home') { if (e.age > MSL.life) e.ph = 'free'; else if (++e.k > e.turn) { e.k = 0; e.vx = A.clamp(e.vx + Math.sign(dx) * MSL.step, -MSL.max, MSL.max); e.vy = A.clamp(e.vy + (zg ? Math.sign(dy) * MSL.step : dy > 0 ? MSL.stepG[0] : -MSL.stepG[1]), -MSL.max, MSL.max); } }
      else if (e.ph === 'free' && !zg) e.vy = Math.min(6, e.vy + L2GR);
      e.x += e.vx * PX; e.y -= e.vy * PX;
      const sx = s.mx(e.x) - s.camL, sy = s.my(e.y) - s.camT; if (sx < -MSL.off || sx > 320 + MSL.off || sy < -MSL.off || sy > 224 + MSL.off) { e.hp = 0; e.gone = 1; return; }
      if (hitMe(w, e, MSL.hr)) { A.hurt(w, e.pw[0]); l2blast(e, e.pw[1], e.pw[2]); } else if (A.solidAt(e.x, e.y)) l2blast(e, e.pw[1], e.pw[2]); },   // 自機か地形に当たると爆発に変わる
    '60A9584'(s, w, e) { const m = w.m, q = ROCK[e.sz = e.sz ?? (e.par & 7)]; if (e.vy == null || e.still) rockGo(s, e);
      e.vy = Math.min(6, e.vy + L2GR); e.x += e.vx * PX; e.y -= e.vy * PX;
      const g = e.vy > 0 && onGround(e, q[0]); if (g != null && g !== false) { e.y = g + q[0] * PX; const d = 4 * PX, th = Math.atan2(-(A.groundAt(e.x + d, e.y) - A.groundAt(e.x - d, e.y)), 2 * d), c = Math.cos(th), sn = Math.sin(th), a = e.vx, b = -e.vy; e.vx = Math.min(a * c - b * sn, -15 / 16); e.vy = -Math.abs(a * sn + b * c); }   // 地面で跳ねる（$060A9838。解析 56 の 8 章。プ＋実）：速さ (横, −縦) を地形の傾き（画面の向き、下が正）で回す。大きさは変わらない。横はいつも左へ 15/16 px／f 以上、縦は上向き
      if (s.mx(e.x) < 20) { e.hp = 0; e.gone = 1; return; }   // 地図の左の端で消える（実）
      if (!w.ghost && Math.abs(m.x - e.x) < (q[1] + 10) * PX && Math.abs(m.y - e.y) < (q[1] + 20) * PX) { A.hurt(w, q[2]); e.hp = 0; } },   // 自機に当たると割れる（自機の箱 20×40 px）
    '60A862C'(s, w, e) { const m = w.m, side = m.x > e.x ? 1 : -1, g = gl1(w);   // 任務 2 の飛ぶ敵（解析 49 の 5 章・52 の 3 章。実）：浮く → 寄る（約 65 f）→ 離れる（30 f）をくり返す
      if (e.ph == null) { e.ph = 0; e.t = 54 + Math.floor(rnd(s) * 546); e.up = 120 + rnd(s) * 80; e.cd = 15; }
      if (e.ph === 0) { const tx = m.x - side * 105 * PX, ty = m.y + e.up * PX; e.x += A.clamp(tx - e.x, -PX, PX); e.y += A.clamp(ty - e.y, -PX, PX) + Math.sin(e.age / 20) * 0.25 * PX;   // 自機の左右 約 105 px・上 120〜200 px に浮いて、縦にゆっくり揺れる（寄せる速さ 1 px／f と揺れは【推定】）
        if (--e.cd <= 0) { e.cd = 15; aimed(w, e, 16, 0, 40 / FPS, '060391DC'); }   // 浮いている間、15 f おきに自機へ 16 px／f（基地の中の実測。解析 52）
        if (--e.t <= 0) { e.ph = 1; e.t = 65; e.vx = e.vy = 0; } }
      else if (e.ph === 1) { const a = GLT.bAcc[g] * 3 / 16, vm = 3; e.vx = A.clamp(e.vx + side * a, -vm, vm); e.vy = A.clamp(e.vy + Math.sign(m.y - e.y) * a, -vm, vm); e.x += e.vx * PX; e.y += e.vy * PX; if (--e.t <= 0) { e.ph = 2; e.t = 30; } }   // 寄る：1 f に 3/16、最大 3 px／f（GL 3。解析 37）
      else { e.x -= side * 4 * PX; e.y += 7.9 * PX; if (--e.t <= 0) { e.ph = 0; e.t = 54 + Math.floor(rnd(s) * 546); } } },   // 離れる：横 4、上へ 7.9 px／f
    '60A5D58'(s, w, e) { const m = w.m, sx = s.mx(e.x) - s.camL;   // 任務 2 の最後の敵（解析 50 の 4 章・52。耐久力 5000）
      if (!e.flee && s.base && s.f - s.base.t > 60 * 60) { e.flee = 1; say(s, '（会話 4）最後の敵が退いていく', 4); }   // 基地に入ってから 60 秒（経過の秒 $002FFC4C が 60 をこえる。数えの始めは基地に入った時とした【推定】）
      if (e.flee) { e.x -= 0.47 * PX; if (s.camL + 128 - s.mx(e.x) > 1000) { e.hp = 0; e.gone = 1; s.fled = 1; } return; }   // 左へ離れ（実：1190 f で 561 px）、画面の基準から 1000 px で消える（プ）
      r9Step(s, w, e);   // 〔訂正 試作 222〕ふだんの動きは 5 つの分かれ（解析 56 の 3 章。前は飛ぶ敵と同じ往復【仮】）
      if (e.age % 284 === 0) aimed(w, e, 10, 0, 60 / FPS, '060391F0'); },   // 284 f おきに自機へ 10 px／f（実。解析 52）
    '60A37A4'(s, w, e) { const m = w.m, dx = (m.x - e.x) / PX, dy = (m.y - e.y) / PX;   // 任務 6 の人型の機体（解析 49 の 4 章・50 の 6-2・52 の 2 章。耐久力 4550）
      e.face = dx > 0 ? 1 : -1;   // いつも自機の方を向く（$060327E0）
      if (e.ph == null) { e.ph = 'wait'; e.vx = 0; e.vy = 0; e.gt = 509 + Math.floor(rnd(s) * 402); }
      const land = () => { e.vy = Math.min(6, e.vy + L2GR); e.y -= e.vy * PX; const g = e.vy > 0 && onGround(e, 24); if (g != null && g !== false) { e.y = g + 24 * PX; e.vy = 0; return true; } return false; };
      if (e.ph === 'wait') { land(); if (Math.abs(dx) < 150 && Math.abs(dy) < 110) { say(s, '（会話 10）人型の機体が動き出した', 4); e.ph = 'pick'; } return; }   // 横 150・縦 110 px の中に自機が来るまで待つ（プ＋実）
      if (e.ph === 'pick') { let r = rnd(s) * 24, k = 0; while (r >= H37[k]) r -= H37[k++]; const n = 30 * (1 + Math.floor(rnd(s) * 4)); e.ph = ['stand', 'walk', 'jump', 'dash', 'aim'][k]; e.t = n; e.d0 = 0;   // 選ぶ割合は実機で選ばれた回数（H37）
        if (e.ph === 'jump') { e.vy = -(3 + rnd(s) * 2); e.vx = -1.5 + rnd(s) * 2; } if (e.ph === 'dash') e.vx = e.face * 8.125; if (e.ph === 'aim') e.t = 16 + Math.floor(rnd(s) * 5); }
      const burst = e.ph === 'walk' || e.ph === 'dash';   // 4〜5 発の組は、速い移動と歩きの間に撃つ（実）
      if (burst && --e.gt <= 0) { e.bn = 4 + Math.floor(rnd(s) * 2); e.bc = 0; e.gt = 509 + Math.floor(rnd(s) * 402); }   // 組の間 509〜910 f（実）
      if (e.bn > 0 && --e.bc <= 0) { e.bn--; e.bc = 12; aimed(w, { x: e.x + e.face * 10 * PX, y: e.y + 24 * PX }, 14, 0, 40 / FPS, '06039344'); }   // 12 f おき、自機へ 14 px／f。出る所は本体の横 +10・縦 −17〜−30 px（実）
      if (e.ph === 'stand') { land(); if (--e.t <= 0) e.ph = 'pick'; }   // 立ち止まる 30×(1〜4) f
      else if (e.ph === 'walk') { e.x += e.face * 1.375 * PX; land(); if (--e.t <= 0) e.ph = 'pick'; }   // 自機の方へ 1.375 px／f、30×(1〜4) f
      else if (e.ph === 'jump') { e.x += e.vx * PX; if (land()) e.ph = 'pick'; }   // 跳ぶ：はじめ上へ 3〜5、横 −1.5〜＋0.5 px／f（実）。着地を待つ
      else if (e.ph === 'dash') { e.x += e.vx * PX; e.d0 += 8.125; land(); if (e.d0 >= 800) e.ph = 'pick'; }   // 画面を横切る速い移動：8.125 px／f で 800 px ほど（実）
      else if (e.ph === 'aim') { land(); if (--e.t <= 0) { w.shots.push(l2b({ x: e.x + e.face * 10 * PX, y: e.y + 24 * PX, vx: e.face * 12 * VPF, vy: 0, life: 60 / FPS, big: 1, own: 0, dmg: 0, art: 'shotEn' }, '06039358')); e.ph = 'pick'; } } } };   // 止まって構え 16〜20 f のあと、横へまっすぐ 12 px／f の大砲を 1 発（実）
  // 任務 2 の基地の中（解析 50 の 1〜3 章・52 の 4 章）：カメラの横が 5300 をこえると基地の段階（左の限界 4864）。敵を出す物 3 種と最後の敵がいる。
  //  敵を出す物：受け持ちの枠（15 は 3、17 は 9、18 は数えない）が空いて、待ちが 0 なら 1 機出す。出すたびに「出した数」を 1 増やす。18 は出した数が 24 未満の間だけ（プ）。待ちのはじめは 0〜255 f の乱数（出したあとも同じとした【推定】）
  //  置く所は実機で測った（状態 l2_m2_base の物体の表。位置は自機からの相対で持たれているので、自機の位置を足した。600 f 進めても地図の上で動かない。レイノス2 解析 53）。
  //  同じ種類が 2 つある（15 と 17）。枠の数（15 は 3、17 は 9）は種類ごとの合わせた数とした【推定：枠の範囲は物ごとの置いた時の値で決まるが、読んでいない】
  //  〔訂正 試作 222。解析 56 の 2 章〕種類 15（$060A8F84）は、待ちのバイトが毎フレーム 1 ずつ増えて 0 に戻る時（始めは 1〜256 f 後、そのあと 256 f ごと）に 1 回だけ出してみて、1 つの物が出せるのは合わせて 3 機まで（同時に 3 機ではない）。
  //   原作は受け持ちの範囲の続いた 2 枠が空いているときだけ出し、片方に部品（$06034FB8）を置く。試作は枠の表を持たないので、空きは見ず、部品も置かない【未】
  //  spawn：[種類, 出す物の処理, 枠, 横, 縦, 出す物の耐久力, 周期]。周期のある行（15）は、上の決まり（枠 ＝ 合わせて出せる数）。boss：最後の敵 [横, 縦, 耐久力, 点]（同じ状態の位置。出た所そのものではない）。lim：基地の中で自機が動ける左右（実：$060202E0〜）
  const BASE2 = { at: 5300, lim: [4864, 6144], made: 24, left5: 5, boss: [5962, 190, 5000],
    spawn: [[15, '60A05D4', 3, 6370, 245, 1000, 256], [15, '60A05D4', 3, 6370, 117, 1000, 256], [17, '60A1D50', 9, 6420, 371, 200], [17, '60A1D50', 9, 6212, 259, 200], [18, '60A862C', 0, 6562, 373, 200]] };
  // 任務 5・6 の味方の機体（耐久力 30000。減っても 30000 に戻す＝倒れない。解析 50・81）。3 機。動きの処理は任務 5 が $060A6338、任務 6 が $060A9684（中は同じ形：選ぶ $060A696C ↔ 動く $060A6A38）。
  //  選ぶ：待ち（乱数 0〜15 f）のあと、狙う敵がいればその敵へ（$060327E0）、いなければ自機との差で決める：横の差が 320 px 以上なら ±4、縦は 224 px 以上なら ±4、ほかは横 0・縦 −1〜＋2 の乱数（プ）。
  //  動く：その速さへ 1 f に 1/8 px／f ずつ寄せる（実：速さの変わり方の最も多い値）。最大 4 px／f（実）。
  //  〔試作 225〕狙う敵がいるとき（解析 58 の 4 章。プ＋実）：「自分＋(0, −16 px)＋ずれ」から的への向きに速さ 4。ずれは縦横とも ((乱数 & 112) − 48) × 16 px（−768〜＋1024 px、8 通り）なので、向きはほぼでたらめ。
  //   的はいちばん近い敵【推定：選ぶ処理 $06020B86 の中は読んでいない】。撃つ：30 f ごとに記録 $060392E0（13 px／f、命 49）を、砲の向きにそって (12, 0) px から 1 発。
  //   砲の向きは「自分＋(0, −20 px)」から的への向きを −240〜＋204／1024 周（前が 0、下が＋）に収めた値。敵への傷は先頭の車の弾と同じ威力（20・6・1）。前の「的へ ±4 で寄る【推定】・撃たない【未】」を置きかえた
  //  はじめの位置は自機からの相対（実：任務 5 は l2_run_m5_1500、任務 6 は l2_run_m6_1500。始めの演出のあいだの位置ではない）
  const R25 = { off: [112, 48, 16], up: 16, v: 4, every: 30, gunUp: 20, lim: [-240, 204], at: [12, 0], rec: '060392E0', sv: 13, life: 49, dmg: [20, 6, 1] };
  const ALLY = { 25: [[-225, -62], [-209, 162], [-193, 150]], 26: [[-97, 31], [-97, 88], [-213, -130]] };
  const allyStep = (s, w, a) => { const m = w.m, Q = R25, B = () => Math.floor(rnd(s) * 256), ax = s.mx(a.x), ay = s.my(a.y);
    let tg = null, bd = 1e9; for (const e of s.act) { if (e.hp <= 0) continue; const d = Math.hypot(s.mx(e.x) - ax, s.my(e.y) - ay); if (d < bd) { bd = d; tg = e; } }
    if (--a.t <= 0) { a.t = 1 + Math.floor(rnd(s) * 16); const px = s.mx(m.x), py = s.my(m.y);
      if (tg) { const ox = ((B() & Q.off[0]) - Q.off[1]) * Q.off[2], oy = ((B() & Q.off[0]) - Q.off[1]) * Q.off[2], dx = s.mx(tg.x) - (ax + ox), dy = s.my(tg.y) - (ay - Q.up + oy), L = Math.hypot(dx, dy) || 1; a.dvx = dx / L * Q.v; a.dvy = dy / L * Q.v; }
      else { const dx = px - ax, dy = py - ay; a.dvx = dx >= 320 ? 4 : dx <= -320 ? -4 : 0; a.dvy = dy >= 224 ? 4 : dy <= -224 ? -4 : Math.floor(rnd(s) * 4) - 1; } }
    a.vx += A.clamp(a.dvx - a.vx, -1 / 8, 1 / 8); a.vy += A.clamp(a.dvy - a.vy, -1 / 8, 1 / 8); a.x += a.vx * PX; a.y -= a.vy * PX; a.hp = a.hp0;   // 縦は原作の向き（下が＋）
    if (tg && --a.gt <= 0) { a.gt = Q.every; const f = s.mx(tg.x) >= ax ? 1 : -1, an = A.clamp(Math.atan2(s.my(tg.y) - (ay - Q.gunUp), Math.abs(s.mx(tg.x) - ax)) / (2 * Math.PI) * 1024, Q.lim[0], Q.lim[1]) / 1024 * 2 * Math.PI, c = Math.cos(an), sn = Math.sin(an);   // 上の R25
      w.shots.push({ x: a.x + f * Q.at[0] * c * PX, y: a.y - Q.at[0] * sn * PX, vx: f * c * Q.sv * VPF, vy: -sn * Q.sv * VPF, life: Q.life / FPS, big: 0, own: 1, ...l2wd(Q.rec, Q.dmg), eJ: w.enJ, art: 'shotEn' }); } };
  const L2DEF = {
    21: { win: 'reach', late: [6600, 5000] },   // 最後の敵：カメラの横が 6832 をこえると出て、倒れると終わる（本体 $06038CF8〜）。正体は種類 14（$060A4924、耐久力 5000、点 100）。倒れると「最後の敵が倒れた印」を立てるのがこの種類（プログラムで確かめた）
    22: { win: 'base', base: BASE2 },   // 基地の中で終わる：最後の敵が逃げた（$0602F9D0 が 2）か、出した数が 24 以上で残りの敵が 5 以下（$06038BDC〜。解析 50 の 3 章）。最後の敵を倒すことは条件に無い。試作 207 までの「最後の敵が倒れると終わる」は誤り（訂正）
    23: { duel: [10000, 10000, 8000, 4000, 5000], win: 'duel' },   // 5 試合。出る順と耐久力は実機で見た値（解析 18 の 12 章。解析 15 の「種類 11・14・12・13・15、2000〜20000」は誤り）。1 試合ごとに 120 秒の区切りがある（こえても負けではない）
    24: { escort: [3211, 3764], win: 'escort' },   // 合流の所（前の 3 つ目の 1600 は 1 台にまとめていた頃の耐久力。試作 224 で 6 台にした：R13）
    25: { win: 'reach', late: [0, 10000, 1] },   // 右の端まで進み、敵がいなくなると最後の敵（耐久力 10000）が出る。倒すと終わり（解析 15）。late の 3 つ目は添え値（型 1＝耐久力 10000。解析 55 の 9 章）
    26: { win: 'drop' },   // 〔訂正 試作 223〕最後は艦が落ちて画面から消えると終わる（R22 の演出。解析 55 の 14 章）。前の「最後の 4 つ（部品）を壊すと終わる」は誤り
    27: { boss: 10000, win: 'boss' } };
  const l2 = n => ({
    start(s, w) { const m = w.m, d = L2DEF[n], q = s.d.l2 || { sp: [], gates: [], talk: [] }; A.fullHp(w, 700); s.act = []; s.bombs = []; s.todo = q.sp.map(o => ({ o })); s.gates = q.gates.map(g => ({ at: g[0], x: g[1], key: g[2], pts: g[3] })); s.ep = 0; s.talk = (q.talk || []).map(q => ({ x: q[0], t: q[1] })); s.round = 0; s.wait = 120; s.gy = q.gy == null ? null : q.gy;
      if (d.boss) { s.qz = mk('l2qz', d.boss, [70, 60], { x: m.x + 260 * PX, y: m.y - 40 * PX, ly: 1, inv: 1, col: '#5a6a5a', vart: 'l2_7_' + L2ART[27], artOff: [-191, -113] }); w.enemies.push(s.qz); s.qzp = [];
        for (const q of QZP) { const e = mk(q[3] ? 'l2qzc' : 'l2part', q[2], q[2] >= 7000 ? [24, 18] : [14, 10], { x: s.qz.x + q[0] * PX, y: s.qz.y - q[1] * PX, ly: 1, inv: q[3] ? 1 : 0, col: q[3] ? '#6a5a5a' : '#7a7a6a', qo: [q[0], q[1]], qg: QZG[s.qzp.length] }); s.qzp.push(e); w.enemies.push(e); } }
      if (n === 27) w.aMag = 0;
      s.allies = (ALLY[n] || []).map(r => { const a = mk('l2ally', 30000, [14, 10], { x: m.x + r[0] * PX, y: m.y - r[1] * PX, ly: 1, ally: 1, col: '#5a7aa0', vx: 0, vy: 0, dvx: 0, dvy: 0, t: 1, gt: R25.every }); w.enemies.push(a); return a; });
      say(s, 'MISSION ' + (n - 20) + '　' + s.d.title, 6); },
    tick(s, w) { const m = w.m, d = L2DEF[n], px = s.mx(m.x);
      { const lo = s.X(12), hi = s.X(s.W - 12), yl = s.Y(s.H - 12), yh = s.Y(12);   // 広い面：速さが大きいと端の壁を通り抜けるので、地図の中に止める（端は壁）
        if (m.x < lo || m.x > hi) { const dx = A.clamp(m.x, lo, hi) - m.x; m.x += dx; for (const f of m.feet) f.x += dx; m.vx = 0; }
        if (m.y < yl || m.y > yh) { const dy = A.clamp(m.y, yl, yh) - m.y; m.y += dy; for (const f of m.feet) f.y += dy; m.vy = 0; } }
      for (const q of s.talk) if (!q.done && px >= q.x) { q.done = 1; say(s, q.t, 6); }
      for (const a of s.allies) allyStep(s, w, a);
      for (const t of s.todo) { const o = t.o; if (t.done) continue; if (n !== 22 && o[0] < s.camL - 600) { t.done = 1; continue; }   // 通りすぎた敵は出さない【案】
        if (o[0] > s.camL + 320 || o[0] < s.camL - 320 || o[1] < s.camT - 300 || o[1] > s.camT + 524) continue; if (o[9] && s.route && !(o[9] & s.route)) { t.done = 1; continue; } t.done = 1; const e = o[2] === 'g' ? L2E(s, w, o) : L2F(s, w, o); if (o[6]) e.gate = 1; if (o[7]) e.vart = 'l2_' + (n - 20) + '_' + o[7]; }
      const gateDead = s.todo.some(t => t.o[6] && t.done) && !s.act.some(e => e.gate);   // 門の敵（任務 2）を出して、壊した
      for (const g of s.gates) { if (!g.on && !g.open && px >= g.at) { g.on = 1; s.limR = g.x - 256; }                      // 右の限界（原作の -5 の命令）。【仮】それまでに出た敵を全部倒すと開く
        if (g.on && !g.open) { if (m.x > s.X(g.x - 8)) { const dx = s.X(g.x - 8) - m.x; m.x += dx; for (const f of m.feet) f.x += dx; }
          if (g.pts && s.ep < g.pts * (s.gl || 3) && !s.act.length && px > g.x - 700 && s.f % 180 === 0) { L2F(s, w, [g.x - 60, s.my(m.y) - 90, 'f', 1000, 8, 2, 0, '60A05D4', 0]); }   // 壁の所では、点が足りるまで飛ぶ敵が来つづける（原作の種類 15＝時間で敵を出す物。出す間隔は【仮】。出る敵は耐久力 1000・点 8 の $060A05D4 とした【推定】）
          if (g.key ? gateDead : g.pts ? s.ep >= g.pts * (s.gl || 3) : !s.act.length && !s.todo.some(t => !t.done && t.o[0] < g.x)) { g.open = 1; s.limR = null; say(s, g.key ? '門を壊した。先へ進める' : '敵を一掃した。先へ進める', 4); } } }
      if (s.gy != null) { if (s.my(m.y) < s.gy + 24) { const dy = s.Y(s.gy + 24) - m.y; m.y += dy; for (const f of m.feet) f.y += dy; if (m.vy > 0) m.vy = 0; }   // 任務 2：上の限界（実機の始めの値 1408）。門の敵を壊すと開く（プログラム）
        if (gateDead) s.gy = null; }
      const B = d.base; if (B && !s.base && s.camL >= B.at) { s.base = { t: s.f, made: 0, sp: B.spawn.map(q => ({ q, wait: Math.floor(rnd(s) * 256) + (q[6] ? 1 : 0), kids: [], n: 0 })) }; s.limL = B.lim[0]; say(s, '基地の中に入った', 4);   // 左の限界 4864（実）
        const b = B.boss; s.boss5 = L2F(s, w, [b[0], b[1], 'f', b[2], 0, 2, 0, '60A5D58', 0]); s.boss5.vart = 'l2_2_' + L2ART[22]; }   // 最後の敵の置き場は、状態 l2_m2_base の位置（実。出た所そのものではない。レイノス2 解析 53）
      if (s.base) { const lo = s.X(B.lim[0] + 12), hi = s.X(B.lim[1] - 12); if (m.x < lo || m.x > hi) { const dx = A.clamp(m.x, lo, hi) - m.x; m.x += dx; for (const f of m.feet) f.x += dx; m.vx = 0; } }   // 基地の段階で自機が動ける左右（$060202E0〜。実：4864〜6144）
      if (s.base) for (const p of s.base.sp) { const q = p.q; p.kids = p.kids.filter(e => e.hp > 0); const live = s.base.sp.filter(r => r.q[0] === q[0]).reduce((n, r) => n + r.kids.length, 0); if (--p.wait > 0) continue; if (q[6]) { p.wait = q[6]; if (p.n >= q[2]) continue; } else if ((q[2] && live >= q[2]) || (q[0] === 18 && s.base.made >= B.made)) continue;
        const y = q[0] === 15 ? q[4] + (8 + Math.floor(rnd(s) * 4)) * 16 : q[0] === 17 ? q[4] + 8 : q[4], o = [q[3], y, q[0] === 17 ? 'g' : 'f', q[5], 0, q[0] === 15 ? 2 : 1, 0, q[1], 0], e = o[2] === 'g' ? L2E(s, w, o) : L2F(s, w, o);   // 15 は自分の下 8〜11×16 px、17 は 8 px 下、18 は自分の位置（プ）
        e.vart = 'l2_2_' + q[1]; p.kids.push(e); p.n++; s.base.made++; if (!q[6]) p.wait = Math.floor(rnd(s) * 256); }
      if (n === 26 && !s.route && s.camL >= 8512 - 400) { const cy = s.camT + 400; s.route = cy <= 2048 ? 1 : cy >= 2560 ? 4 : 2; say(s, '要塞へ入る道：' + ['', '上', '中', '', '下'][s.route], 4); }   // 要塞の入り口（カメラの横 8512）で、カメラの縦が 2048 以下なら上、2560 以上なら下、間は中の道（$06037510。解析 50 の 6-1。プ＋実）。道の敵だけを出す（配置の記録の道の印）。カメラの縦の基準（上の端か中か）は確かめていない【推定】
      if (n === 26 && !s.gOn && px >= 7330 - 400) { s.gOn = 1; A.setGravity(A.G0); w.aMag = 0; say(s, '要塞の中に入った。ここからは重力がある', 5); }   // 原作：カメラの横が 8512 をこえると、面の印に 0x40（重力あり）を立てる（本体 $060374D2）
      if (n === 27 && s.f === 3600) say(s, 'QZ が地球へ向かう。大気圏に入る', 6);                                                   // 任務の時間が 60 秒になると下の限界が開く（本体 $06037100）。そのあと背景が赤くなる（大気圏）
      if (d.escort && !s.cars && px >= d.escort[0] - 200) { const x0 = (d.escort[0] + d.escort[1]) / 2 - R13.cars[R13.cars.length - 1][0] / 2, y = A.groundAt(s.X(d.escort[0]), s.Y(300)) + 14 * PX;   // 並びのまん中を前の 1 台の置き場（合流の所）にした【推定】
        s.cars = R13.cars.map(q => { const c = mk('l2conv', q[1], q[2] === 'big' ? [30, 14] : [20, 12], { x: s.X(x0 + q[0]), y, ly: 1, ally: 1, col: q[2] ? '#5a8a6a' : '#6a9a7a', role: q[2] || '', gt: 0 }); w.enemies.push(c); return c; }); say(s, '補給部隊と合流した。シャトル基地まで守れ', 5); }
      if (d.duel && !s.foe && s.round < d.duel.length && --s.wait <= 0) { s.foe = L2E(s, w, [312, 96, 'g', d.duel[s.round]], { cd: 40, duel: s.round }); s.foe.vart = 'l2_3_' + L2ART[23][s.round]; say(s, '第 ' + (s.round + 1) + ' 回戦', 3); }   /* 〔訂正 試作 224〕今の試合の相手は s.foe（前は s.cur で、地形の表 s.cur と名前が重なり、相手が出なかった） */
      if (s.foe && s.foe.hp <= 0) { s.foe = null; s.round++; s.wait = 150; }
      for (const e of s.act) { if (e.hp <= 0) continue; e.age++; const side = m.x > e.x ? 1 : -1, sx = s.mx(e.x) - s.camL;
        if (L2H[e.h]) L2H[e.h](s, w, e);
        else if (e.k7 === 100 && e.h === '60A3108') {   // 宇宙の大きい敵（$060A3108。解析 34。プ）：自機の横の位置へ 1/16 px／f² で寄る（最大 5 px／f）。上下は 0.375 px／f で自機の方へ。
          //  横の差が 32 px 未満になったら 1/16 px／f² で止まる。止まったときに自機の方を向いていれば 1 発撃ち、また寄りなおす（値は難しさ 3。表 $06039EB2）
          //  向きを変えるのは横の差が 48 px をこえたときだけ（$0602085E の $FD00）。だから寄って止まったあとは、向いている方へまた進み、通りすぎてからもどってくる
          const dx = (m.x - e.x) / PX; if (e.ph == null) { e.ph = 0; e.vx = 0; e.fc = Math.sign(dx) || -1; }
          const g = gl1(w), vm = GLT.bMax[g] / 16;
          if (e.ph === 0) { if (Math.abs(dx) > 48) e.fc = Math.sign(dx); e.vx = A.clamp(e.vx + e.fc * GLT.bAcc[g] / 16, -vm, vm); e.vy = Math.sign((m.y - e.y) / PX) * GLT.bVy[g] / 16; if (Math.abs(dx) < 32) e.ph = 1; }
          else if (e.ph === 1) { e.vx -= Math.sign(e.vx) * GLT.bDec[g] / 16; e.vy = 0; if (Math.abs(e.vx) < 7 / 16) { e.vx = 0; if (Math.sign(dx) === e.fc) { R15.at.forEach(q => l2msl(s, w, e.x + e.fc * q[0] * PX, e.y - q[1] * PX, e.fc, GLT.bTurn[g], MSLPW.big)); e.ph = 2; e.pt = 50; } else e.ph = 0; } }
          else if (--e.pt <= 0) e.ph = 0;   // 撃ったあと、次に動き出すまで約 50 f（実：$060A33BC から $060A3224 まで 26〜52 f）
          //  〔訂正 試作 223〕撃つのは誘導弾 5 発（$060A33BC。解析 55 の 8 章。プ＋実）。前の「弾 1 発・6.4 px／f【推定】」は誤り。出る所は R15.at（向いている側へ横、縦は原作の向き）
          e.x += e.vx * PX; e.y += e.vy * PX; }
        else if (e.k7 === 100) { flyMove(s, e); if (e.h === '60A05D4' || e.h === '60A05D0') { const g = gl1(w), B = R4.bomb[e.h]; e.nb = (e.nb || 0) + (e.h === '60A05D4' ? (Math.abs(m.x - e.x) <= R4.near * PX ? B[1] : 0) : (e.still ? 0 : B[1])); if (e.nb >= (e.bi ? R4.next[g] : R4.first[g])) { e.nb = 0; e.bi = ((e.bi || 0) + 1) % 3; const b = mk('l2fly', 1, [R4.hr, R4.hr], { x: e.x, y: e.y, ly: 1, inv: 1, col: '#5a5a4a', k7: 100, h: B[0], age: 0, pts: 0, glw: 0, vx: 0, vy: 0, cap: B[2], pw: [B[3], B[4]] }); s.act.push(b); w.enemies.push(b); } const want = Math.atan2(m.y - e.y, m.x - e.x); if (e.age % R4.re === 1 || e.ga == null) e.want = want; e.ga = turnTo(e.ga ?? want, e.want, R4.turn); if (e.rest == null) e.rest = GLT.fWait[g]; if (--e.rest < 0) { const k = -e.rest; if (k > 0 && k < GLT.fLen[g] && k % 8 === 0) w.shots.push(l2b({ x: e.x, y: e.y, vx: Math.cos(e.ga) * R4.v * VPF, vy: Math.sin(e.ga) * R4.v * VPF, life: 74 / FPS, big: 1, own: 0, dmg: 0, art: 'shotEn' }, '06039128')); if (k >= GLT.fLen[g]) e.rest = GLT.fWait[g]; } }   // 飛ぶ大きい敵（$060A05D4。解析 32）：180 f 待って、60 f の間 8 f おきに 7 発（6 px／f、自機へ）。これをくり返す。画面の外でも撃つ（実）。〔試作 223〕緑（$060A05D0）も同じ銃（解析 55 の 2 章：GL 5 で 150 f 待ち・120 f に 14 発、組の間 270 f。プ＋実）。撃つのは数えの 8・16・…（0 と終わりの時は撃たない。前は 1 発多かった）
          //  〔試作 223〕任務 5 の最後の敵・任務 6 の耐久力 10000 の機体（$060A1CA8）は L2H の表へ移した（前の「330〜470 f に 4 回に 1 回 15 発【仮】」は解析 55 の 9 章の決まりで置きかえた）
          //  〔試作 225〕任務 6 の 68 機（$060A66C4）は L2H の表へ移した（R19。添え値 0〜4 の撃ち方。前の「添え値 1＝319 f ごとに 8 発」は添え値 2 の姿だった：解析 58 の 3 章）
          //  〔試作 223〕任務 6 の 11 機の敵（$060A62B0）は L2H の表へ移した（1 回り 93 f に 1 発。前の「続く 3 フレームに 1 発ずつ」は近くの機体の弾が混じった数だった：解析 55 の 10 章）
          //  〔試作 224〕宇宙の小さい敵（$060A013C）は L2H の表へ移した（型 0・1・2。解析 57 の 7 章）
          else { if (e.rest == null) e.rest = 60; if (--e.rest < 0 && sx > -40 && sx < 300) { e.burst = (e.burst || 0) + 1; if (e.burst % 5 === 1) aimed(w, e, s.d.zeroG ? 9 : 6, L2U(e.big ? 7.1 : 3)); if (e.burst >= 15) { e.burst = 0; e.rest = 1080 + Math.floor(rnd(s) * 2220); } } } }   // 飛ぶ敵：3 発つづけて（5 フレームおき）撃ち、長く休む。弾の速さは地上 6、宇宙 9 px／f（実機）。休みの長さは実機の 1 機あたり 18〜55 秒に 1 回に合わせた（乱数。原作の決め方は未読）
        else if (e.duel != null) r12Gun(s, w, e);
        else if (e.k7 === 50 && --e.cd < 0 && (e.face || -1) === side) { shotH(w, e.x + side * 12 * PX, e.y + 20 * PX, side, 4, L2U(e.hv ? 7.1 : 6)); e.cd = 780 + Math.floor(rnd(s) * 840);   /* 歩く敵：実機では 1 機あたり 13〜27 秒に 1 発（弾の速さ 4 px／f）。その幅の乱数にした（原作の決め方は未読） */ } }
      for (const q of w.shots) if (q.spin) { const a = q.spin * 2 * Math.PI / 1024, c = Math.cos(a), sn = Math.sin(a), vx = q.vx; q.vx = vx * c - q.vy * sn; q.vy = vx * sn + q.vy * c; }   // 向きを毎 f 変える弾（R19 添え値 1）
      s.colq = s.colq || []; for (const q of w.shots) if (q.col) { for (let i = 1; i < q.col; i++) s.colq.push([s.f + 2 * i, Object.assign({}, q, { col: 0 })]); q.col = 0; }   // 上の L2COL の列
      for (const c of s.colq.filter(c => c[0] <= s.f)) w.shots.push(c[1]); s.colq = s.colq.filter(c => c[0] > s.f);
      if (s.cars) for (const c of s.cars) { if (c.hp <= 0) continue; c.x += R13.v * PX;   // 上の R13
        for (const q of w.shots) if (!q.own && q.life > 0 && A.hitEn(c, q.x, q.y)) { const a = q.age || 0; c.hp -= q.dA ? q.dA[a <= q.dB[0] ? 0 : a <= q.dB[1] ? 1 : 2] : q.dmg || 0; q.life = 0; }
        if (c.role === 'lead') { const G = R13.gun, k = c.gt++ % (G.wait * 2 + G.len) - G.wait; if (k >= 0 && k < G.len && k % G.every === 0 && s.act.some(e => e.hp > 0 && e.x > c.x && Math.abs(e.y - c.y) < G.dy * PX)) w.shots.push({ x: c.x + G.at[0] * PX, y: c.y - G.at[1] * PX, vx: G.v * VPF, vy: 0, life: 40 / FPS, big: 0, own: 1, ...l2wd(G.rec, G.dmg), eJ: w.enJ, art: 'shotEn' }); }
        if (c.role === 'big' && s.mx(c.x) >= s.W - 80) { c.hp = 0; c.gone = 1; s.arrived = 1; } }
      const c = s.cars && s.cars.find(q => q.hp <= 0 && !q.gone);
      const z = s.qz; if (z && z.hp > 0) { z.x += (s.mx(z.x) - px < 200 ? 1.2 : 0.3) * PX; z.x = Math.min(z.x, s.X(s.W - 80)); if (s.d.zeroG) z.y += A.clamp(m.y - z.y, -0.4 * PX, 0.4 * PX);
        const live = s.qzp.filter(e => e.hp > 0); for (const e of live) { e.x = z.x + e.qo[0] * PX; e.y = z.y - e.qo[1] * PX; }
        for (const e of live) if (e.qg) qzGun(s, w, e);   // 〔試作 224〕部品ごとの銃（QZG）。前の「110 f ごとに生きている部品から 1 発【仮】」を置きかえた
        if (s.f === 30 * 60) z.inv = 0;   // 本体 2 つ目は任務の時間 30 秒から撃てる（推定。$060A051C が 30 秒で +1E を 9 から 57 に変える。+1E が 9 の物体 99 には、すぐ横から撃っても当たらなかった。実）
        if (s.f === 204 * 60) say(s, 'QZ の落下が止められなくなる（原作の話 4）', 6); }   // 任務の時間 3:28 にこの話（話 4）が出て GAME OVER（実：l2_play_m7_9000 から進めた）。話は 240 こま待ってから出す（$060371AC）ので、決まるのは 204 秒ごろ（推定）
      if (z && z.hp <= 0 && !s.qzDone) { const D = QZDIE, core = s.qzp[0], B = () => Math.floor(rnd(s) * 256); s.qzDie = (s.qzDie ?? D.len) - 1;   // 上の QZDIE（〔訂正 試作 225〕前の「本体と一緒に部品もすぐ消す【仮】」を置きかえた）
        for (const e of s.qzp.slice(1)) if (e.hp > 0 && e.qg) qzGun(s, w, e);
        if (!(B() & D.part)) { const p = s.qzp[B() & D.pick]; if (p && p !== core && p.hp > 0) { p.hp = 0; w.m.ev.push(['boom', p.x, p.y]); } }
        if (!(B() & D.boom)) w.m.ev.push(['boom', core.x + (rnd(s) * 2 - 1) * D.near * PX, core.y + (rnd(s) * 2 - 1) * D.near * PX]);
        if (s.qzDie <= 0) { s.qzDone = 1; for (const e of s.qzp) if (e.hp > 0) { e.hp = 0; e.gone = 1; w.m.ev.push(['boom', e.x, e.y]); } } }
      for (const e of s.act.filter(e => e.hp <= 0 && e.h === '60A9584' && !e.gone)) rockSplit(s, w, e);   // 落石は割れて小さい岩になる（撃たれても、自機に当たっても）
      for (const e of s.act) if (e.hp <= 0 && e.parts) for (const p of e.parts) p.hp = 0;   // 本体が倒れると部品も消える（R11【推定】）
      for (const e of s.act) if (e.hp <= 0 && !e.gone) { s.ep = Math.min(9999, s.ep + (e.pts || 0) * (s.gl || 3)); s.kg = Math.min(255, (s.kg || 0) + l2Kill(w, e.glw || 0)); }   // 倒したとき（$06032764。プ）：点×GL を EP（上限 9999）へ、倒した量を $002FFC01（上限 255）へ。消えただけの敵（e.gone）は数えない
      //  〔訂正 試作 222〕自機の印（$06018994 の +0 の 4）は「照準を前に固定する」切りかえ（解析 56 の 10 章）。固定していない（上下に撃ち分ける）ときに倒すと 1/4 を足す（l2Kill。K の決定 2026-12-16：原作と同じ切りかえを入れ、固定していないときだけ足す）
      if (s.gl == null) { s.gl = 3; s.kg = 0; s.hurtSum = 0; s.hp0 = m.hp; }   // GL は 3 で始まる（実）
      if (m.hp < s.hp0) { s.hurtSum += (s.hp0 - m.hp) / w.dmgJ; s.lastHurt = s.f; }
      if (m.hp > 0 && m.hp < m.hpMax && s.f - (s.lastHurt || -999) > 66) { const h7 = m.hp / w.dmgJ; m.hp = Math.min(m.hpMax, m.hp + (0.150 + 0.000215 * (700 - h7)) * w.dmgJ); }   // 耐久力は、傷を受けて 66 f たつと少しずつもどる。減っているほど速い（実：耐久力 650 で 6.2 f、300 で 4.0 f、100 で 3.6 f に 1。その近似の直線。GL や操作では変わらない）
      s.hp0 = m.hp;   // 受けた傷の合計（$002FFC40。原作の耐久力 700 の単位でためる）
      if (s.f % 60 === 0 && s.kg > [8, 10, 15, 22, 200][s.gl - 1]) { if (s.gl < 5) s.gl++; s.kg = 0; }   // 倒した量がしきい値をこえたら GL を上げる（$060334A8。60 f ごとに見る）
      if (s.hurtSum >= 250) { if (s.gl > 1) s.gl--; s.hurtSum = 0; }   // 傷の合計が 250 で GL を下げる（実：700 → 476 で 3 → 2、→ 231 で 2 → 1）                                                                   // 倒した敵の点（原作の EP は 点 × そのときの GL。$06032764）。壁は「130 × そのときの GL」で開く（$06038CA0。解析 15）
      if (d.late && !s.boss5 && px >= (d.late[0] || s.W - 300) && (n !== 25 || (!s.act.length && !s.todo.some(t => !t.done)))) { s.boss5 = L2F(s, w, [Math.min(s.W - 120, px + 220), s.my(m.y) - (n === 21 ? 90 : 0), 'f', d.late[1], 11, 2, 0, L2ART[n], d.late[2] || 0]); if (L2ART[n]) s.boss5.vart = 'l2_' + (n - 20) + '_' + L2ART[n]; say(s, '大きい敵が来る', 4); }
      s.act = s.act.filter(e => e.hp > 0); w.enemies = w.enemies.filter(e => e.hp > 0);
      if (!s.result) { const left = s.act.length + s.todo.filter(t => !t.done).length;
        const win = d.win === 'base' ? !!s.base && (s.fled || (s.base.made >= d.base.made && s.act.length <= d.base.left5)) : d.win === 'all' ? left === 0 : d.win === 'duel' ? s.round >= d.duel.length : d.win === 'reach' ? !!s.boss5 && s.boss5.hp <= 0 : d.win === 'drop' ? !!s.dropped : d.win === 'escort' ? !!s.arrived : !!s.qzDone;
        if (win) { s.result = 'win'; s.endT = 0; say(s, 'MISSION COMPLETE', 5); } else if (z && s.f >= 208 * 60) { s.result = 'fail'; s.endT = 0; s.lost = 'QZ の落下を止められなかった'; say(s, 'GAME OVER　' + s.lost, 5); } else if (c) { s.result = 'fail'; s.endT = 0; s.lost = '補給部隊がやられた'; say(s, 'MISSION FAILED　' + s.lost, 5); } }
      else if (s.result === 'win' && ++s.endT >= 240) { if (n < 27) { if (!s.next) s.next = n + 1; } else if (!s.ending) { s.ending = 1; say(s, 'レイノス2　全任務 終わり', 600); } } },
    input(s, w, inp) { return s.cut22 ? Object.assign({}, inp, HOLD) : inp; },   // 任務 6 の最後の演出の間は自機を動かさない（R22。実）
    status(s) { const d = L2DEF[n], left = s.act.length + s.todo.filter(t => !t.done).length; return '　GL-' + (s.gl || 3) + (d.win === 'base' ? (s.base ? '　基地の中（出した ' + s.base.made + '/' + d.base.made + '、残り ' + s.act.length + '）' + (s.boss5 && s.boss5.hp > 0 ? '　最後の敵 ' + Math.ceil(s.boss5.hp) + '/' + d.base.boss[2] : '') : '　前線基地へ') : d.win === 'all' ? '　敵 残り ' + left : d.win === 'duel' ? '　試合' + (s.foe ? '　相手 ' + Math.max(0, Math.ceil(s.foe.hp)) + '/' + d.duel[Math.min(s.round, d.duel.length - 1)] : '') : d.win === 'escort' ? (s.cars ? '　補給部隊 ' + s.cars.filter(c => c.hp > 0).length + ' 台（' + s.cars.map(c => Math.max(0, Math.ceil(c.hp))).join('・') + '）' : '　補給部隊と合流せよ') : d.win === 'drop' ? (s.cut22 ? '　艦が離れていく' : '　要塞の奥へ（敵 残り ' + left + '）') : d.win === 'boss' && s.qz ? '　QZ ' + Math.max(0, Math.ceil(s.qz.hp)) + '/10000' : (s.boss5 ? '　大きい敵 ' + Math.max(0, Math.ceil(s.boss5.hp)) + '/' + d.late[1] : '　右の端へ（敵 残り ' + left + '）')); } });
  for (let n = 21; n <= 27; n++) SCN[n] = l2(n);
  const WON = {};
  const GOALS = [4, 8];   // 結末を分ける目標（場面 4 のエンジン、場面 8 のシャトル。成功の印 $19DC・$19DE。解析 19 の 13.3）。失敗しても次へ進む（ミッションの決まり 3.1：目標の一部が未達のクリア）
  let acc = 0;
  function step(w, dt) { const s = w.vs; s.t += dt; T.step(s, dt); acc += dt; while (acc >= 1 / FPS) { acc -= 1 / FPS; s.f++; if (SCN[s.n]) SCN[s.n].tick(s, w); dlgTick(s); if (!s.warn64 && w.m.hp > 0 && A.hpN(w) < 64 && w.m.hpMax / w.dmgJ >= 256 && w.game === 'v') { s.warn64 = 1; say(s, '（通信）機体の損傷が大きい', 4, '8805'); }   /* 耐久力が 64 未満になると 1 回だけ警告の会話（$82:93E2。解析 19 の 12.2・解析 51） */ if (s.result === 'win') WON[s.n] = 1; if (s.d.zeroG) A.keepInside(w.m, s.X(12), s.X(s.W - 12), s.Y(s.H - 12), s.Y(12)); cam(w); } }   // 無重力の場面は地図の端を壁にする（sim.js の keepInside）
  const status = w => { const s = w.vs; return SCN[s.n] && SCN[s.n].status ? SCN[s.n].status(s) : ''; };
  const input = (w, inp) => { const s = w.vs; return s && SCN[s.n] && SCN[s.n].input ? SCN[s.n].input(s, w, inp) : inp; };   // 場面が入力を書きかえる口（場面 16 の走りつづける状態）
  const api = { init, step, cam, status, input, goal: n => GOALS.includes(n) ? !!WON[n] : null, scripted: n => !!SCN[n], has: () => !!D, list: () => (D ? Object.keys(D).map(k => [parseInt(k, 10), D[k].name]) : []) };
  if (node) module.exports = api;
  return api;
})();
