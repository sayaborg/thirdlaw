// ステージ1 の最後の敵（原作の種類 16）。規則と数値は docs/HANDOFF.md 5 章「最後の敵」（実測）から。
//  世界 (5504, 549) に出て、上へ昇り続ける。2 段階：耐久力 1000・昇る速さ 0.109 px/f → 尽きると耐久力 1000 に戻り、付属物が外れて 0.156 px/f。
//  砲台 2 基（耐久力 72）：本体の中心から ±64 px。横は動かず、自機の高さへ上下（最大 3 px/f）。240 フレーム周期で 2 発（32 フレーム間隔）。弾は威力 14、2.5 px/f。
//  世界 y 77 まで昇りきると失敗。2 段階目が尽きると成功。
// 座標はステージ1 の試作と同じ：X = (x − 968 − px0) × 0.15、Y = (py0 − y) × 0.15。
const S1B = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { P, gameUnits, clamp };
  const ST = node ? require('./stage1.js').STAGE1 : STAGE1;
  const { px: PX, fps: FPS, vpf: VPF } = A.gameUnits('v');   // 換算は作品の単位の表から（sim.js の gameUnits）
  const X = x => (x - 968 - ST.px0) * PX, Y = y => (ST.py0 - y) * PX;
  const TRIG = 5360, TOP = 77;                   // 自機がマップ x 5360 を超えたら出す（原作は配置表 x 5488 がカメラに入ったとき。仮）／昇りきる高さ
  // 時間で円盤を出す仕掛け（種類 02。ヴァルケン解析 82 の 4.1・84 の 11 章。プ＋実）：仕掛けが画面の枠（表 $83:9660：画面に対して x −48〜303、y −32〜271）の中にいる間だけ毎フレーム数え、
  //  32768 フレーム目（台本 $83:97DC の時刻 32767 を数えがこえた時）に円盤（種類 18）を画面の左の外 x −16、画面の上から 64＋(乱数 & 127) px に出して、数えを 0 に戻す（くり返す）。枠から出ると仕掛けは消え、地図から出直すと数えは 0 から。
  //  画面の位置は、試作には画面が無いので会話の表と同じく自機の原作の位置から取る（横 − 128・縦 − 112：画面のまん中【推定】）
  const SAUCER = { kind: 0x02, at: 32767, win: [-48, 304, -32, 272], pos: [-16, 64, 127] };
  const rnd = s => { s.seed = (s.seed * 1103515245 + 12345) & 0x7fffffff; return s.seed / 0x7fffffff; };
  const scr = w => [w.m.x / PX + 968 + ST.px0 - 128, ST.py0 - w.m.y / PX - 112];   // 画面の左上（原作の地図の px）
  function timers(w) { const s = w.s1, [L, T] = scr(w), q = SAUCER.win;
    for (const c of s.tm) { const x = c.o[1] - L, y = c.o[2] - T; if (x < q[0] || x >= q[1] || y < q[2] || y >= q[3]) { c.n = 0; continue; }
      if (++c.n > SAUCER.at) { c.n = 0; const p = SAUCER.pos; w.enemies.push({ type: 'saucer', x: X(L + p[0]), y: Y(T + p[1] + Math.floor(rnd(s) * (p[2] + 1))), hp: 1 }); } } }
  function init(w) { w.s1 = { on: false, boss: null, guns: [], t: 0, acc: 0, msg: '', msgT: 0, clear: false, lost: false, seed: 1, tm: ST.objs.filter(o => o[0] === SAUCER.kind).map(o => ({ o, n: 0 })) }; }
  // id（結果の画面から続く会話の番地。解析 49）があり原作の文がある版なら、原作の文を頁ごとに 3 秒ずつ。最後の頁は残す
  const say = (s, t, sec, id) => { const pg = id && typeof VKTEXT !== 'undefined' && VKTEXT && [].concat(id).reduce((a, k) => a.concat(VKTEXT[k] || []), []); if (pg && pg.length) { s.pages = pg.slice(1); s.msg = pg[0]; s.msgT = pg.length > 1 ? 3 : sec; } else { s.msg = t; s.msgT = sec; } };
  // 原作の会話の表（解析 47）：場面 0 の表 $96C8 は画面の横（$19CC）で比べる。試作には画面の位置が無いので、自機の原作の横 − 128（画面のまん中）を使う【推定】。原作の文がある版だけ
  const VKT = (typeof VKTEXT !== 'undefined' && VKTEXT) || null, VKD = (typeof VKDLG !== 'undefined' && VKDLG) || null;
  const dlgTick = (s, w) => { if (VKT && !s.brief) { s.brief = 1; const pg = [].concat(VKT['820F'] || [], VKT['838F'] || [], VKT['839E'] || [], VKT['8835'] || [], VKT['8824'] || []);   /* ゲームの始めの語り $85:820F（解析 20 の並びの先頭。解析 50）を説明の前に */ if (pg.length) { s.pages = pg.slice(1); s.msg = pg[0]; s.msgT = Math.max(3, s.msg.length / 10); } }   /* ステージの始めの説明（題と説明。表 $81:C1E2。解析 48）【案：説明の画面の代わりに文で出す】 */ if (!VKT || !VKD) return; const Ls = VKD.filter(L => L.scene === 0); s.dlgI = s.dlgI || Ls.map(() => 0); const cx = w.m.x / PX + 968 + ST.px0 - 128;
    Ls.forEach((L, k) => { const q = L.pairs[s.dlgI[k]]; if (q && L.var === 'camX' && cx >= q[0]) { s.dlgI[k]++; const pg = VKT[q[1]]; if (pg && pg.length) { s.pages = pg.slice(1); s.msg = pg[0]; s.msgT = Math.max(3, s.msg.length / 10); } } });
    if (s.msgT <= 0 && s.pages && s.pages.length) { s.msg = s.pages.shift(); s.msgT = Math.max(3, s.msg.length / 10); } };

  function spawn(w) {
    const s = w.s1, b = { ext: 1, type: 'boss1', hp: 1000, hp0: 1000, hr: [40 * PX, 50 * PX], x: X(5504), y: Y(549), ph: 1, fr: 0, art: 's1boss', t: 0, vx: 0, vy: 0 };
    s.boss = b; w.enemies.push(b);
    for (const side of [-1, 1]) { const g = { side, ext: 1, type: 'gun1', hp: 72, hp0: 72, hr: [8 * PX, 16 * PX], x: b.x + side * 64 * PX, y: b.y, art: 's1bossGun', t: side > 0 ? 120 : 0, vx: 0, vy: 0 }; s.guns.push(g); w.enemies.push(g); }
    s.on = true; say(s, '（通信）敵艦の艦首に大きな反応', 3);
  }
  function tick(w) {
    const s = w.s1, m = w.m;
    timers(w);
    if (!s.on) { if (m.x > X(TRIG) && !s.clear) spawn(w); return; }
    const b = s.boss; if (!b || s.clear || s.lost) return;
    b.t++;
    if (b.hp <= 0) {
      if (b.ph === 1) { b.ph = 2; b.hp = b.hp0 = 1000; b.fr = 1; m.ev.push(['boom', b.x, b.y - 30 * PX]); m.ev.push(['boom', b.x - 2, b.y - 40 * PX]); m.ev.push(['boom', b.x + 2, b.y - 40 * PX]); }
      else { s.clear = true; say(s, 'MISSION COMPLETE', 1e9, ['8A90', '8A9F']); for (let k = 0; k < 8; k++) m.ev.push(['boom', b.x + (Math.random() - .5) * 10, b.y + (Math.random() - .5) * 12]); w.enemies = w.enemies.filter(e => e !== b && !s.guns.includes(e)); s.boss = null; return; }
    }
    b.y += (b.ph === 1 ? 0.109 : 0.156) * VPF / FPS;
    for (const g of s.guns) {
      g.x = b.x + g.side * 64 * PX;
      if (g.hp <= 0) continue; g.t++;
      g.y += A.clamp(m.y - g.y, -3 * PX, 3 * PX); g.y = A.clamp(g.y, b.y - 50 * PX, b.y + 40 * PX);
      const c = g.t % 240; if (c === 0 || c === 32) { const dx = m.x - g.x, dy = m.y - g.y, L = Math.hypot(dx, dy) || 1; w.shots.push({ x: g.x + dx / L * 1.2, y: g.y + dy / L * 1.2, vx: dx / L * 2.5 * VPF, vy: dy / L * 2.5 * VPF, life: 6, big: 1, own: 0, dmg: 14, art: 'shotShell' }); }
    }
    w.enemies = w.enemies.filter(e => !(e.type === 'gun1' && e.hp <= 0));
    s.guns = s.guns.filter(g => g.hp > 0);
    if (b.y > Y(TOP) && !s.lost) { s.lost = '最後の敵が昇りきった'; say(s, 'MISSION FAILED', 1e9, '8AB0'); }
  }
  function step(w, dt) { const s = w.s1; if (s.msgT > 0) s.msgT -= dt; dlgTick(s, w); s.acc += dt; while (s.acc >= 1 / FPS) { s.acc -= 1 / FPS; tick(w); } }
  const api = { init, step, X, Y, SAUCER };
  if (node) module.exports = api;
  return api;
})();
