// レイノス2 の PUNCH と SCREEN（検証 299.2・299.3。試作 410）
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.gameUnits('l2').px;
let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + s); };
const mk = nm => { const w = play('l2:1'), m = w.m, s = w.st; s.todo.forEach(t => { t.done = 1; }); frame(w, {}); s.act = []; w.enemies.length = 0; m.wv = S.l2Arms([].concat(nm)); for (let i = 0; i < 200; i++) frame(w, {}); return { w, m, s }; };
const A = m => ({ aimX: m.x + 100 * m.facing, aimY: m.y + 60 });
// VDP1 の光は装甲の効果と独立。短押し・長押し・再入力・14 f 周期を照合する。
for (const name of ['SCREEN', 'SCREEN_2']) {
  for (const [hold, gap, again, expected] of [
    [1, 0, 0, '-00--'],
    [2, 4, 3, '-001---1223--'],
    [5, 1, 5, '-001122-33445--'],
    [30, 0, 0, '-0011223344556600112233445566001--'],
  ]) {
    const { w, m } = mk(name);
    let shown = '';
    for (let f = 1; f <= expected.length; f++) {
      frame(w, { ...A(m), fire: f <= hold || f > hold + gap && f <= hold + gap + again });
      shown += S.KITS.l2.screen(m.wv) ?? '-';
    }
    say(shown === expected, name + ' の光（押す・離す・押す ' + [hold, gap, again] + ' f）' + shown);
  }
}
{ // SCREEN：残りごとに、威力 10000・種類 0 の弾が入れる傷（原作の実測の係数と、引く値 400 × 装甲の番号から）
  const { w, m } = mk('SCREEN'), a = m.wv.ws.SCREEN, out = []; let ok = true; const row = S.armOf(w, m), T = { pw: [10000, 10000, 10000], pt: 0 }, J = S.shotDmg(T, row) * w.dmgJ, dmg = () => Math.round(S.thruScreen(w, T, m, J, row) / w.dmgJ);
  for (const [n, k] of [[500, 0], [449, 28], [399, 64], [299, 136], [199, 214], [99, 286], [49, 328]]) { a.mag = n; a.on = true; const want = Math.max(0, Math.round((10000 * k - 400 * (1000 - k) / 6) / 10000)), d = dmg(); ok = ok && Math.abs(d - want) <= 1; out.push(n + '：' + d + '（' + want + '）'); }
  a.on = false; say(ok && dmg() === 583, 'SCREEN の残りと傷（原作）：' + out.join('、') + '、使わない時 ' + dmg());
  a.mag = 500; let n = 0; while (a.mag > 0 && n < 600) { frame(w, { fire: true, ...A(m) }); n++; } say(Math.abs(n - 500) <= 1 && a.rest > 0, '押し続けて ' + n + ' f で切れる（原作 500）'); 
  let r = 0; while (a.rest > 0 && r < 90) { frame(w, A(m)); r++; } const g0 = a.mag, p0 = m.wv.pow; for (let f = 0; f < 60; f++) frame(w, A(m)); say(Math.abs(r - 40) <= 1 && a.mag - g0 === 120 && p0 - m.wv.pow === 60, '切れたあと ' + r + ' f 使えない（原作 40）、60 f で ' + (a.mag - g0) + ' 戻り、力を ' + (p0 - m.wv.pow) + ' 使う（原作 120・60）'); }
{ // 弾を受けた時：SCREEN を張ると傷が無く、弾の勢いは同じだけ伝わる
  const hit = on => { const { w, m } = mk('SCREEN'), h = m.hp, v = m.vx; frame(w, { fire: on, ...A(m) }); w.shots.push({ x: m.x, y: m.y, vx: -200, vy: 0, life: 1, big: 0, own: 0, box: null, solidFrom: Infinity, pw: [886, 286, 86], pt: 0, age: 0 }); frame(w, { fire: on, ...A(m) }); return [(h - m.hp) / w.dmgJ, m.vx - v]; }, a = hit(false), b = hit(true);
  say(a[0] > 0 && b[0] === 0 && a[1] < -1e-4 && Math.abs(a[1] - b[1]) < 1e-3, '威力 886 の弾の傷：ふだん ' + a[0].toFixed(1) + '、SCREEN ' + b[0].toFixed(1) + '。受けた勢い ' + a[1].toFixed(4) + '・' + b[1].toFixed(4) + ' m/s'); }
{ // 触れた傷・爆発（hurt）も減る
  const { w, m } = mk('SCREEN'), h0 = m.hp; S.hurt(w, 100); const a = h0 - m.hp; frame(w, { fire: true, ...A(m) }); const h1 = m.hp; w.safe = null; S.hurt(w, 100); say(a > 0 && h1 - m.hp === 0, '触れた傷 100：ふだん ' + (a / w.dmgJ).toFixed(0) + '、SCREEN ' + ((h1 - m.hp) / w.dmgJ).toFixed(0)); }
{ // PUNCH：1 回押すと 1 回。目の前の敵に 1 度だけ当たり、敵と自機が押し合う。回数は 44 f に 1 回戻る
  const { w, m } = mk('PUNCH_4'), a = m.wv.ws.PUNCH_4, f = m.facing, F = S.frame(m), e = { type: 'l2fly', ext: 1, h: 'x', par: 0, hp: 9999, hp0: 9999, hb: S.pxBoxes([20 * PX, 30 * PX], 1), x: F.sho[0] + f * 40 * PX, y: F.sho[1], vx: 0, vy: 0, ly: 1, age: 0, pts: 0 }; w.enemies.push(e);
  let hits = 0, n = 0, h = e.hp; frame(w, { fire: true, ...A(m) }); const c1 = a.mag; for (let i = 0; i < 34; i++) { frame(w, { fire: true, ...A(m) }); if (e.hp < h) { hits++; h = e.hp; } }
  say(c1 === 3 && hits === 1, '押し続けて 1 回だけ殴る：敵に ' + hits + ' 度、傷 ' + (9999 - e.hp) + '、残り ' + c1 + '/4'); while (a.mag < 4 && n < 200) { frame(w, A(m)); n++; } say(Math.abs(n - 44) <= 3, '振り終えてから 1 回戻るまで ' + n + ' f（原作 44）');
  a.mag = 0.5; const q = w.shots.length; frame(w, { fire: true, ...A(m) }); say(w.shots.length === q, '回数が無ければ殴れない'); }
{ // 準備画面で装備した V-SHIELD（l2vshieldtiming.py --launch）
  const name = 'V-SHIELD', { w, m } = mk(name);
  for (const dir of ['original', 'placeholder']) {
    const art = require('../assets/' + dir + '/art.json');
    say(art.l2vplate && art.l2plate && art.l2vplate !== art.l2plate, dir + ' の通常盾と V-SHIELD の絵');
  }
  const active = (power, pressed, frames) => {
    m.wv = S.l2Arms([name, 'MG-120']);
    m.wv.pow = power;
    const times = [], sounds = [], plates = [];
    for (let f = 0; f < frames; f++) {
      for (let i = 0; i < 4; i++) {
        S.step(w, { fire: pressed(f), ...A(m) }, 1 / 240);
        for (const ev of m.ev) if (ev[0] === 'se' && ev[1] === '82') sounds.push(f);
      }
      if (m.wv.ws[name].on) times.push(f);
      if (S.KITS.l2.guardPic(m.wv) === 'l2vplate') plates.push(f);
    }
    return [times, sounds, plates];
  };
  for (const [hold, power, expected] of [[1, 650, 9], [7, 650, 9], [8, 650, 9], [19, 650, 20], [23, 1, 24], [23, 0, 0]]) {
    const [on, sounds, plates] = active(power, f => f < hold, hold + 14);
    const drawn = expected ? expected - 2 : 0;
    say(plates.length === drawn && plates.every((f, i) => f === i + 7) && !m.shield,
      'V-SHIELD の表示 ' + plates.length + ' f、通常の盾は使わない');
    say(on.length === expected && on.every((f, i) => f === i) && sounds.join() === (power ? '0' : '') && m.wv.pow === power,
      'V-SHIELD 押す ' + hold + ' f、力 ' + power + ' → ' + m.wv.pow + '、防御 ' + on.length + ' f、音 ' + sounds.join());
  }
  for (const f of [12, 13, 14]) {
    const [on, sounds, plates] = active(650, i => i === 0 || i === f, 30);
    say(plates.join() === (f === 14 ? '7,8,9,10,11,12,13,21,22,23,24,25,26,27' : '7,8,9,10,11,12,13'),
      '再入力 ' + f + ' f、盾の表示期間を確認');
    say(on.length === (f === 14 ? 18 : 9) && sounds.join() === (f === 14 ? '0,14' : '0'),
      'V-SHIELD 再入力 ' + f + ' f、防御 ' + on.length + ' f、音 ' + sounds.join());
  }
  const swap = mk(['MG-120', name]);
  S.nextArm(swap.m);
  frame(swap.w, { fire: true, ...A(swap.m) });
  const started = swap.m.wv.ws[name].on;
  swap.m.wv.cur = 0;
  frame(swap.w, A(swap.m));
  const hp = swap.m.hp;
  S.hurt(swap.w, 20);
  say(started && swap.m.hp < hp, 'V-SHIELD を選んで発動し、別の武器に戻すと防御が切れる');
  const impact = power => {
    const { w, m } = mk(name), h = m.hp;
    m.wv.pow = power;
    const fire = { fire: true, ...A(m) };
    frame(w, fire);
    const v = m.vx;
    // 次の接地や転倒処理に進む前に、被弾直後の運動量を比べる。
    S.struck(w, [[m.x, m.y]], { vx: -200, vy: 0, pw: [10000, 10000, 10000], pt: 2, age: 0 });
    const hit = h - m.hp;
    w.safe = null;
    S.hurt(w, 20);
    return { hit, total: h - m.hp, dv: m.vx - v, power: m.wv.pow };
  };
  const open = impact(0), guard = impact(1);
  say(open.hit > 0 && guard.total === 0 && guard.power === 1 && guard.dv < 0 && Math.abs(open.dv - guard.dv) < .001,
    'V-SHIELD 力 1 で防御、0 で被弾。衝撃 ' + open.dv.toFixed(3) + ' / ' + guard.dv.toFixed(3));
}
process.exit(bad ? 1 : 0);
