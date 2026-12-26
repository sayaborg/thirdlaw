// レイノス2 の任務 2・6 の決まり（解析 49・50・52。試作 208）
//  1. 任務 2 の基地の中：何もしないと、最後の敵が約 60 秒で逃げて任務は成功。敵を倒し続けると、出した数 24・残り 5 以下で成功（最後の敵は倒さない）
//  2. 任務 2 の落石：左へ転がり、地面で跳ね、撃たれると割れて小さい岩になる
//  3. 任務 6 の人型の機体：自機が近づくまで待ち、そのあと動いて、14 px／f の弾（組）と 12 px／f の大砲を撃つ
//  4. 任務 5・6 の味方の機体 3 機：倒れず、4 px／f までで自機のまわりを動く
const S = require('../src/sim.js'), VS = require('../src/vscene.js');
const { play, frame, launchTeam } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
function move(w, s, x, y) { const m = w.m, tx = s.X(x), g = S.groundAt(tx, s.Y(y)), dx = tx - m.x, dy = (g + (m.y - Math.min(m.feet[0].y, m.feet[1].y))) - m.y; m.x += dx; m.y += dy; m.vx = m.vy = 0; for (const f of m.feet) { f.x += dx; f.y += dy; } }
const run = (w, n, f) => { const m = w.m; for (let i = 0; i < n; i++) { frame(w, { mx: 0, aimX: m.x + 10, aimY: m.y }); m.hp = m.hpMax; if (f && f(i)) return i; } return -1; };   // 1 フレーム＝画面と同じ 1/240 秒 4 回（world.js の frame。見直し 43）
const inBase = (w, s) => { move(w, s, 3800, 400); VS.cam(w, Infinity); run(w, 600, () => !s.movers.length); move(w, s, 4100, 400); VS.cam(w, Infinity); run(w, 600, () => s.zk === 1 && !s.movers.length); };   // 門のあとの限界を寄せ終えてから、区域の入れかわる所（中心 4000）の先で区域を読みこませ、区域の組が置く右の限界（6144）を寄せ終えてから運ぶ（読みこんだ区域は今の中心までの組を処理しない。試作 253）
const free = VS.kit.l2t.l2free;   // 限界を開けて運ぶ（試験の操作。試作 249。l2scene.js の l2free。2 つ目を 1 にすると任務の段階も止める）
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
for (const kill of [0, 1]) {
  const w = play('l2:2'), s = w.st; w.ghost = 1; VS.kit.l2t.l2free(s); for (const t of s.todo) if (t.o[7] === 'gate') t.done = 1;   // 限界は開けて運び、門は壊したことにする（壊した印も立て、基地の中の区域へ入れかわるように。試作 248）
  inBase(w, s); move(w, s, 5700, 400); VS.cam(w, Infinity); let fleeAt = -1;   // 敵を出す物（横 6212〜6420）が画面の中心から 1000 px の中にある所（5450 だと出た機体がすぐ逃げた扱いで消える。L2PEN。試作 242）
  const f = run(w, 60 * 150, i => { if (kill) for (const e of s.act) if (e !== s.boss5) e.hp = 0; if (s.boss5 && s.boss5.rel && fleeAt < 0) { fleeAt = s.f - s.base.t; move(w, s, 4990, 400); }   /* 逃げ始めたら自機を左の限界の近くへ（検証 249 の 2 つ目の走らせ方。R9 はひもが外れ向きが裏返り、中心から 1000 px の外へ出ると消える。原作は 1219 f） */   /* 基地の段階の始め（時計の始め）から */ return s.result; });
  if (!kill) say(s.result === 'win' && s.boss5.fled && fleeAt > 61 * 61 - 60 && fleeAt < 61 * 61 + 60, '任務 2 の基地（何もしない）：基地の段階から ' + (fleeAt / 60).toFixed(1) + ' 秒で逃げ始め（原作 時計 61＝62.0 秒）、' + (f / 60).toFixed(1) + ' 秒で ' + s.result + '（逃げた ' + !!s.boss5.fled + '）');
  else say(s.result === 'win' && !s.boss5.fled && s.made >= 24 && s.boss5.hp > 0, '任務 2 の基地（出た敵を倒し続ける）：' + (f / 60).toFixed(1) + ' 秒で ' + s.result + '（出した数 ' + s.made + '、最後の敵は残る）');
}
{ const w = play('l2:2'), s = w.st; w.ghost = 1; const sp = s.d.l2.sp.find(o => o[7] === 'r7');
  run(w, 1); move(w, s, sp[0] + 200, sp[1]);   VS.cam(w, Infinity);   /* 自機は岩の右に置く（転がる先の左にいると、当たって先に割れることがある） */ let rock = null, x0 = 0, minUp = Infinity;   // 始めの所で 1 f 回してから運ぶ（任務 2 の置き場の組は縦の鍵。下から登って越えた時に出る）
  run(w, 30, () => { rock = rock || s.act.find(e => e.h === 'r7'); return !!rock; }); x0 = s.mx(rock.x);
  run(w, 120, () => { const g = S.groundAt(rock.x, rock.y + 40 * S.gameUnits('l2').px); if (g > -1e8) minUp = Math.min(minUp, (rock.y - g) / S.gameUnits('l2').px); });
  const moved = s.mx(rock.x) - x0; rock.hp = 0; const before = new Set(s.act); run(w, 1); const kids = s.act.filter(e => e.h === 'r7' && !before.has(e)).length;
  say(moved < -20 && kids === [4, 2, 2, 2, 2, 0, 0, 0][rock.sz], '任務 2 の落石（大きさ ' + rock.sz + '）：2 秒で横 ' + moved.toFixed(0) + ' px、地面からいちばん低く ' + minUp.toFixed(1) + ' px、撃つと ' + kids + ' 個に割れた'); }
{ const w = play('l2:6'), s = w.st; w.ghost = 1; free(s, 1); s.gOn = 1; S.setGravity(S.G0); w.aMag = 0; const o = s.d.l2.sp.find(q => q[7] === 'r21');   /* R21 は要塞の中（重力のある所）。運ぶので、通りすぎる段（中心の横 7488 の grav）と同じに重力を入れる */
  move(w, s, o[0] - 170, o[1]); VS.cam(w, Infinity); let e = null; const shots = {};   // 横 150 px より遠く、出る範囲（カメラの横 ＋320 まで。カメラの横は自機 −128）の中
  run(w, 10, () => (e = s.act.find(q => q.h === 'r21')));
  const waited = (run(w, 120), e.plan.ph === 'wait'); move(w, s, o[0] - 140, o[1]);   /* 横 150 px の中。本体と同じ段（置き場の縦 o[1] の床。〔試作 249〕前は ＋40 px で、下の段へ落ちていた） */
  const seen = new Set(), da = new Set(); let dv = 0, pv = null, cur = null, len = 0, fired = 0; const runs = { crouch: new Set(), land: new Set() }; run(w, 60 * 240, () => { const q = e.plan; seen.add(q.ph); if (q.ph === cur) len++; else { if (runs[cur]) runs[cur].add(len); cur = q.ph; len = 1; } if (q.ph === 'dash' && !q.pull) { dv = Math.max(dv, Math.abs(q.vx)); if (pv != null && Math.abs(q.vx) > Math.abs(pv) && Math.abs(q.vx) < 130 / 16) da.add(Math.round(Math.abs(q.vx - pv) * 16)); } pv = q.ph === 'dash' && !q.pull ? q.vx : null; if (q.ph === 'shoot' && q.shot && !q.cnt) { q.cnt = 1; fired++; } if (q.ph !== 'shoot') q.cnt = 0;   /* 速めは速めた拍だけ（壁で 0・置き直しの拍は除く）。fired：撃つ段で撃った回数 */ for (const q of w.shots) if (!q.own && !q.seen37) { q.seen37 = 1; const v = Math.round(Math.hypot(q.vx, q.vy) / (S.gameUnits('l2').px * 60)); shots[v] = (shots[v] || 0) + 1; } return seen.has('walk') && seen.has('slide') && runs.crouch.size && runs.land.size && shots[14] > 0 && fired > 0; });   // 大砲は体の向きのまま出るので、倒れている時は地形の中に出て消えることがある（撃った回数 fired で見る）   // 〔試作 295〕撃つのは選ぶ 8 つのうち 1 つなので、そろうまで（240 秒まで。設計の見直し 88：8 とおりの始め方で測り、120 秒では 1 とおりが撃つ番に当たらなかった）見る（前は 40 秒で、乱数の並びによっては撃たなかった）
  say(waited && seen.has('walk') && seen.has('slide') && shots[14] > 0 && fired > 0 && Object.keys(shots).every(v => v === '12' || v === '14') && dv * 16 <= 130 + 1e-9 && [...da].join() === '5' && [...runs.crouch].join() === '10' && runs.land.size && [...runs.land].every(v => v === 9 || v === 26), '任務 6 の人型の機体：遠いと待つ ' + waited + '、跳ぶ構え ' + [...runs.crouch].join('・') + '・着地 ' + [...runs.land].join('・') + ' 拍（原作 10・9／26。検証 232）、近づいたあとの動き ' + [...seen].join('・') + '、速い移動の 1 f の速め ' + [...da].join('・') + '/16（原作 5/16）・いちばん速い ' + (dv * 16).toFixed(0) + '/16 px／f（原作 130/16 まで。体が追いつかない時は計画を体の所へ戻す＝設計の見直し 33。〔試作 298〕止まりぎわ。〔設計の見直し 36〕人型の決まりの計画の段 slide）、撃つ段で撃った ' + fired + ' 回、見えた弾（px／f：数） ' + JSON.stringify(shots)); }
for (const n of [25, 26]) { const w = launchTeam(n - 20), s = w.st; let far = 0, vmax = 0, path = 0;
  const prev = s.allies.map(a => [a.x, a.y]);
  run(w, 60 * 60, () => { s.allies.forEach((a, k) => { const d = Math.hypot(a.x - prev[k][0], a.y - prev[k][1]) / S.gameUnits('l2').px; vmax = Math.max(vmax, Math.abs(a.vx), Math.abs(a.vy)); path += d; prev[k] = [a.x, a.y]; far = Math.max(far, Math.abs(a.x - w.m.x) / S.gameUnits('l2').px); }); });
  const alive = s.allies.every(a => a.hp === 30000);
  say(s.allies.length === 3 && alive && vmax <= 4 && path > 600 && far < 900, '任務 ' + (n - 20) + ' の味方 ' + s.allies.length + ' 機：60 秒で動いた道のり（3 機の合計）' + path.toFixed(0) + ' px、目標速度の最大 ' + vmax.toFixed(2) + ' px／f、自機から横にいちばん遠く ' + far.toFixed(0) + ' px、耐久力 ' + (alive ? '30000 のまま' : '減った')); }
// 倒したときの点と倒した量（プ：レイノス2 解析 54）：記録の表から、種類と型（添え値）で引く
{ const pk = (n, h, par) => { const k = VS.init(S.newWorld(), n).d.l2.kill[h] || [], v = par & 255, q = k.find(x => x[0] === v) || k.find(x => x[0] == null); return q ? q[1] + '/' + q[2] : '0/0'; };
  const got = [pk(26, 'r14', 0), pk(26, 'r19', 4), pk(26, 'r19', 1), pk(22, 'r9', 0), pk(22, 'r6', 0), pk(22, 'r7', 0), pk(24, 'r2', 0)].join(' ');
  say(got === '8/2 8/2 40/4 200/10 2/2 0/0 20/4', '点/倒した量：任務 6 の $060A013C・$060A66C4 型 4・型 1、任務 2 の最後の敵・飛ぶ敵・落石、任務 4 の $060A4A84 ＝ ' + got); }
// ボスの部品と QZ の点・倒した量（検証 586。実機で砲を 101 から順に全部倒すと、点 0 → 6200・GL 1 → 4、体で GL 5。照準は固定）
{ const w = play('l2:7'), s = w.st, L = []; w.ghost = 1; run(w, 2); w.m.aimLock = 1; s.gl = 1; s.kg = 0; s.ep = 0;
  for (const p of s.qzp.slice(1)) { p.hp = 0; S.felled(w, p); run(w, 1); L.push(s.ep); run(w, 59); } const g = s.gl; s.qz.hp = 0; S.felled(w, s.qz); run(w, 61);
  say(L.join() === '100,200,300,500,700,1700,2700,3300,3900,4200,4600,6200' && g === 4 && s.gl === 5 && s.ep === 6240, '任務 7：QZ の砲を順に倒した時の点 ' + L.join('・') + '、難しさ GL 1 → ' + g + '、体を倒して ' + s.gl + '（原作 4・5）、点の合計 ' + s.ep + '（原作 6240）'); }
{ const PX = S.gameUnits('l2').px, R = [0, 1].map(early => { const w = play('l2:1', { enter: false }), s = w.st, m = w.m; w.ghost = 1; VS.kit.l2t.l2free(s); s.todo.forEach(t => { t.done = 1; }); run(w, 2); if (!early) s.clk0 = s.f - 1e5;
    const b = { type: 'l2fly', ext: 1, h: 'r11', par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * PX, 14 * PX], 1), x: m.x + 300 * PX, y: m.y, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 100, glw: 10, big: 1 }; s.act.push(b); w.enemies.push(b); run(w, 2); s.ep = 0;
    b.parts[1].hp = 0; S.felled(w, b.parts[1]); run(w, 2); const one = s.ep; b.hp = 0; S.felled(w, b); run(w, 4); return [one, s.ep - one].map(v => v / s.gl).join('・'); });
  say(R.join(' ') === '100・200 300・400', '任務 1 の最後の敵：砲 110 を壊した点・本体と、一緒に壊れる残りの部品の点の和（GL を掛ける前）は、遅く着いた時 ' + R[0] + '、早く着いた時 ' + R[1] + '（原作 100・200 と 300・400。早い方は実。原作は残りの部品が本体の 1 f 後）'); }
// 種類の表の値が物に付いているか（検証 587。プ＋実）：任務 4 の緑の艇は耐久 1000・装甲 0（灰の艇と同じ）、試合の相手 5 人の点・量、倒した量で GL が上がる
{ const d = play('l2:4', { enter: false }).st, r4 = d.todo.map(t => t.o).filter(o => o[7] === 'r4'); say(r4.length === 6 && r4.every(o => o[3] === 1000) && d.d.l2.ar.r4 === 0, '任務 4 の緑の艇 ' + r4.length + ' 機：耐久 ' + [...new Set(r4.map(o => o[3]))].join('・') + '、装甲 ' + d.d.l2.ar.r4 + '（原作 1000・0）');
  const w = play('l2:3', { enter: false }), s = w.st, L = []; w.ghost = 1; w.m.aimLock = 1; s.gl = 1; s.kg = 0; let last = null;
  for (let i = 0; i < 14000 && L.length < 5; i++) { w.m.hp = 1e9; frame(w, {}); const e = s.foe; if (!e || e === last || e.hp <= 0 || !e.w || S.waiting(w)) continue; const g = s.gl, e0 = s.ep, k = s.kg; e.hp = 0; S.felled(w, e); frame(w, {}); L.push((s.ep - e0) / g + '/' + (s.kg - k)); last = e; }
  say(L.join(' ') === '170/10 200/10 380/10 430/10 600/10' && s.gl > 1, '任務 3 の試合の相手の点/倒した量：' + L.join(' ') + '、GL 1 → ' + s.gl + '（原作 170/10 200/10 380/10 430/10 600/10）'); }
// 5. 照準を前に固定する切りかえ（解析 56 の 10 章。試作 222。K の決定）：押すたびに印が反転し、固定の間は照準が前（上下の入力を無視）。固定していないときに倒すと倒した量に 1/4 を足す
{ const r = [];
  for (const lock of [0, 1]) { const w = play('l2:1'), s = w.st, m = w.m; w.ghost = 1; run(w, 2);
    if (lock) S.step(w, { mx: 0, lockPressed: true, aimX: m.x + 10, aimY: m.y }, 1 / 60);
    S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y + 30 }, 1 / 60); const up = m.aim;
    const kg0 = s.kg || 0, e = { type: 'suit', x: m.x + 50, y: m.y, hp: 0, hp0: 1, pts: 0, glw: 8, age: 0 }; s.act.push(e); w.enemies.push(e); S.felled(w, e); run(w, 1);   /* 倒れた敵を 1 機置く（倒した量 8） */ r.push({ lock: !!m.aimLock, up, dk: (s.kg || 0) - kg0 }); }
  say(r[0].lock === false && r[1].lock === true && r[0].dk === 10 && r[1].dk === 8 && Math.abs(r[1].up) < Math.abs(r[0].up), '照準の固定：固定なしで倒した量 8 → +' + r[0].dk + '、固定ありで +' + r[1].dk + '（原作：固定なしは 1/4 を足す）。上へ向けたときの照準の角度 固定なし ' + (r[0].up * 57.3).toFixed(0) + '°・固定あり ' + (r[1].up * 57.3).toFixed(0) + '°'); }
// 5. 任務 2 の最後の敵 R9（検証 17.4・165・245・246。〔設計の見直し 38〕人型の行 HUM.r9＝試合 3 人目と同じ）：跳ぶ構え 14 拍、着地 重い 19・軽い 8 拍、歩き 10/16（自機の側）、遅い歩き 5/16（自機と逆の側）、滑り 1/16 ずつ 44/16 まで
{ const w = play('l2:2'), s = w.st; w.ghost = 1; VS.kit.l2t.l2free(s); for (const t of s.todo) if (t.o[7] === 'gate') t.done = 1;
  inBase(w, s); move(w, s, 5500, 400); VS.cam(w, Infinity); run(w, 120); const e = s.boss5; const runs = { crouch: new Set(), land: new Set() }, wv = new Set(), cv = new Set(), da = new Set(); let cur = null, len = 0, pv = null;   // 最後の敵は区域の表の鍵 5456 を中心が越えた時に、表の所（上の端の外）から下りてくるので、着くまで回す（試作 248）
  run(w, 12000, () => { const q = e && e.plan; if (!q) return false; e.hp = e.hp0; s.clk0 = s.f; if (q.ph === 'near') move(w, s, s.mx(e.x) + 200, 400);   /* 逃げる時計を止め、近くの打撃が続けば自機を 200 px 離す */ if (q.ph === cur) len++; else { if (runs[cur]) runs[cur].add(len); cur = q.ph; len = 1; }
    const away = Math.sign(q.vx) === -Math.sign(w.m.x - e.x); if (q.ph === 'walk' && !q.pull && q.vx) wv.add(Math.abs(q.vx) * 16 + (away ? '離' : '寄')); if (q.ph === 'creep' && !q.pull && q.vx) cv.add(Math.abs(q.vx) * 16 + (q.wd === -q.face ? '逆' : '前'));
    if (q.ph === 'dash' && !q.pull && pv != null && Math.abs(q.vx) > Math.abs(pv) && Math.abs(q.vx) < 44 / 16) da.add(Math.round(Math.abs(q.vx - pv) * 16)); pv = q.ph === 'dash' && !q.pull ? q.vx : null;
    return runs.land.size >= 2 && cv.size && wv.size && da.size; });
  const L = [...runs.land], ok = e && e.hum && [...runs.crouch].join() === '14' && L.length && L.every(v => v === 19 || v === 8) && [...cv].every(v => v === '5逆') && [...wv].every(v => v.startsWith('10')) && [...da].join() === '1';
  say(ok, '任務 2 の最後の敵：人型の行 ' + !!(e && e.hum) + '、跳ぶ構え ' + [...runs.crouch].join('・') + ' 拍（原作 14）、着地 ' + L.join('・') + ' 拍（原作 重い 19・軽い 8）、歩き ' + [...wv].join('・') + '/16（原作 10）、遅い歩き ' + [...cv].join('・') + '/16（原作 5・自機と逆）、滑りの速め ' + [...da].join('・') + '/16（原作 1）'); }
// 任務 2 の段と敵を出す物の枠（検証 74 章。試作 257）：左を 2064 へ寄せ終えると上を 256 へ。基地の中の 17 は枠 2 つずつなので同時に 2 機まで、18 は印 $002FFC19 のビット 7 が無いので出さない、15 の子は自分の下 (8〜11)×16 px から 127/16 px 上
{ const w = play('l2:2'), s = w.st; w.ghost = 1; move(w, s, 2300, 400); VS.cam(w, Infinity); run(w, 900, () => s.lim[2] === 256 - s.d.l2.o[1] + 1024 && !s.movers.length); const top = s.lim[2] + s.d.l2.o[1] - 1024;
  const w2 = play('l2:2'), s2 = w2.st; w2.ghost = 1; VS.kit.l2t.l2free(s2); for (const t of s2.todo) if (t.o[7] === 'gate') t.done = 1; inBase(w2, s2); move(w2, s2, 5700, 400); VS.cam(w2, true);
  const most = {}, made = {}; let dy15 = []; run(w2, 3000, () => { for (const p of s2.gens) { const k = p.o[7] + '@' + p.o[0]; most[k] = Math.max(most[k] || 0, p.kids.length); made[k] = p.n; if (p.o[7] === 'gen3') for (const e of p.kids) if (!e.dy15) { e.dy15 = 1; dy15.push(Math.round((s2.my(e.y) - p.o[1]) * 16) + '/' + Math.round((e.y - e.hy0) / S.gameUnits('l2').px)); } } });
  const g17 = Object.keys(most).filter(k => k.startsWith('gen1')), g18 = Object.keys(made).filter(k => k.startsWith('gen6'));
  say(top === 256 && g17.length === 2 && g17.every(k => most[k] <= 2) && g18.every(k => made[k] === 0) && dy15.length > 0 && dy15.every(v => { const [a, b] = v.split('/').map(Number); return Math.abs(a + 127) <= 16 && [128, 144, 160, 176].some(j => Math.abs(b - j) <= 1); }),
    '任務 2：上の限界 ' + top + '（原作 256）、17 の同時の最多 ' + g17.map(k => most[k]).join('・') + '（原作 2 まで）、18 の出した数 ' + g18.map(k => made[k]).join('・') + '（原作 0）、15 の子の縦のずれ（1/16 px）／下の限りまで（px）' + dy15.join('・') + '（原作 −127／128〜176）'); }
// 物ごとの印「放す」rel（検証 262〜266。〔設計の見直し 48〕）：任務 1 は中心 5808 px で、いる敵すべてに立つ（総退却）。印のある敵は向きの決め直しが裏返り、画面の中心から遠くで消える
{ const w = play('l2:1'), s = w.st; w.ghost = 1; free(s); s.seq = s.seq.map((q, k) => k === 2 ? q : null);   // 3 本目（総退却）の段だけ残す
  move(w, s, 5700, 300); VS.cam(w, Infinity); run(w, 60); const before = s.act.filter(e => e.rel).length, n0 = s.act.length;
  move(w, s, 5900, 300); VS.cam(w, Infinity); run(w, 2); const after = s.act.filter(e => e.rel).length, n1 = s.act.length;
  say(before === 0 && n1 > 0 && after === n1, '任務 1 の総退却：中心 5808 px より前は放す印 ' + before + '/' + n0 + '、越えると ' + after + '/' + n1 + '（原作：越えた拍にいる敵すべて。検証 265）');
  // 次の段（$06038D2C）：中心 6528 px で、会話が出ていない時に会話 8（検証 265：会話 7 が出ている間は進まず、6669 px で出た。〔設計の見直し 50〕段の条件 calm）
  { s.tk = 7; s.tkF = s.f; s.tkEnd = s.f + 100; const end7 = s.tkEnd; move(w, s, 6800, 300); VS.cam(w, Infinity); run(w, 50); const during = s.tk; let t8 = -1; const seen = [during]; run(w, 400, () => { if (seen[seen.length - 1] !== s.tk) seen.push(s.tk); if (s.tk === 8) { t8 = s.f; return 1; } });
    say(during === 7 && t8 >= end7 && t8 >= s.tkEnd - 240, '任務 1 の会話 8：6528 px を越えても会話 7 の間は ' + during + '、会話の番号 ' + seen.join('→') + '、試験で出した会話の終わりから ' + (t8 - end7) + ' 拍で会話 8（原作：会話 7 の終わりを待つ。検証 265）'); } }
// R11 本体の処理は毎 f 物＋50 に 0 を書く（$060A4948。検証 266）：放す印を立てても次の f に消える（総退却の印は本体に残らない。〔試作 317〕）
{ const w = play('l2:1'), s = w.st; w.ghost = 1; free(s); s.seq = s.seq.map((q, k) => k === 2 ? q : null); move(w, s, 6700, 300); VS.cam(w, Infinity); let at = null; run(w, 900, () => s.act.some(e => e.h === 'r11'));
  const r11 = s.act.find(e => e.h === 'r11'); if (r11) { at = [s.tk, Math.round((r11.x - s.X(s.camL + s.vw / 2)) / S.gameUnits('l2').px)]; run(w, 600); at.push(+((r11.y - S.groundAt(Math.min(r11.x, s.X(s.W) - S.gameUnits('l2').px), r11.y)) / S.gameUnits('l2').px).toFixed(2)); }
  say(!!at && at[0] === 8 && Math.abs(at[1] - 640) <= 8 && at[2] >= 3 && at[2] <= 4, '任務 1 の最後の敵：出た時の会話 ' + (at && at[0]) + '、画面の中心から ' + (at && at[1]) + ' px、10 秒後の地面からの高さ ' + (at && at[2]) + ' px（原作 会話 8・640・3〜4。$060A494E・$060A4A96）');
  if (r11) { r11.rel = 1; run(w, 1); }
  say(!!r11 && !r11.rel, 'R11 本体に放す印を立てた次の f：' + (r11 ? (r11.rel ? '残る' : '消える') : '本体がいない') + '（原作：本体の処理が毎 f 0 を書く。検証 266）'); }
// 任務 1 の種類 15（$060A0060。検証 279。〔試作 328〕）：中心が置き場の横 4608 ±512 px の中の間、256 拍ごとに画面の中心＋480 px へ灰の艇を出す。枠は 4 組（艇 4 つまで）
{ const w = play('l2:1'), s = w.st, m = w.m; w.ghost = 1; free(s); move(w, s, 4850, 400); VS.cam(w, Infinity); const seen = new Set(), at = [];
  run(w, 1400, () => { for (const e of s.act) if (e.h === 'r3' && !seen.has(e)) { seen.add(e); at.push(s.f + '@' + Math.round(s.mx(e.x) - (s.camL + s.vw / 2))); } });
  const g = s.gens.find(q => q.h === 'gen3b'); move(w, s, 3900, 400); VS.cam(w, Infinity); run(w, 2);
  say(seen.size === 4 && at.every(a => a.endsWith('@480')) && g && g.done, '任務 1 の種類 15：出した艇 ' + seen.size + '（' + at.join('・') + '）、窓の外へ出たら止む ' + !!(g && g.done) + '（原作 4 つまで、中心＋480 px、窓の外で消える）'); }
// 任務 4 の地図の右の端（検証 60・252。〔試作 338〕）：右の限界 15616 は動かず、地図の幅 15808 の中。置き場の物もみな限界より左。着く所 18432 は画面の外
{ const { VSCENES } = require('../src/data.js'), d = VSCENES[24], lim = d.l2.lim, xs = d.l2.sp.map(q => q[0] + d.l2.o[0] - 1024);
  say(lim[1] <= d.W && Math.max(...xs) < lim[1] && VS.kit.l2t.R13.big.goal - VS.kit.l2t.R13.big.hide > lim[1], '任務 4 の地図：右の限界 ' + lim[1] + '・地図の幅 ' + d.W + '・置き場のいちばん右 ' + Math.max(...xs) + '・着く所 ' + VS.kit.l2t.R13.big.goal); }
// 置き場の敵の枠（検証 295。〔試作 342〕）：81〜112 を上から、記録の数だけ続けて空いた所に入る（灰の艇は 2 つ）。枠が埋まっていれば置かず、空いたあと組を通り直すと置く
{ const go = (full) => { const w = play('l2:1'), s = w.st, P = S.gameUnits('l2').px; w.ghost = 1; const dummy = { hp: 1 }; let top = 0, n1 = 0; if (full) for (let i = 81; i <= 112; i++) s.slot[i] = dummy;
    for (let i = 0; i < 1200; i++) { w.m.x += 3 * P; for (const f of w.m.feet) f.x += 3 * P; frame(w, { mx: 1 }); w.m.hp = w.m.hpMax; top = Math.max(top, ...Object.keys(s.slot).filter(k => s.slot[k] !== dummy && s.slot[k].hp > 0).map(Number)); }   /* top：置かれたいちばん上の枠（あとで倒れても数える） */
    const n0 = s.act.filter(e => e.hp > 0 && e.h).length; if (full) { dummy.hp = 0; for (const [d, x] of [[-3, 3400], [3, 4400]]) for (let i = 0; i < 900 && (s.mx(w.m.x) - x) * d < 0; i++) { w.m.x += d * P; for (const f of w.m.feet) f.x += d * P; frame(w, { mx: d > 0 ? 1 : -1 }); w.m.hp = w.m.hpMax; n1 = Math.max(n1, s.act.filter(e => e.hp > 0 && e.h).length); } }   /* 空けて組を通り直す。〔訂正 設計の見直し 98〕前は 300 f ずつと決めていて、自機が途中で倒れると組（地図の横 3550 のあたり）まで戻れなかった。今は場所で決め、置かれた数のいちばん多い時を見る */ return { s, top, n0, n1 }; };
  const A1 = go(0), B1 = go(1), live = Object.entries(A1.s.slot).filter(([k, v]) => v.hp > 0 && !v.done), ks = live.map(([k]) => +k), boat = live.filter(([k, v]) => v.h === 'r3');
  const pairs = boat.every(([k, v]) => A1.s.slot[+k + (boat.some(([j]) => +j === +k + 1 && A1.s.slot[j] === v) ? 1 : -1)] === v);
  say(A1.top === 112 && Math.max(...ks) <= 112 && Math.min(...ks) >= 81 && pairs && B1.n0 === 0 && B1.n1 > 0, '置き場の敵の枠：' + live.map(([k, v]) => k + ' ' + v.h).join('・') + '、全部埋まっていると置かれた敵 ' + B1.n0 + '・空けて通り直したあと ' + B1.n1 + '（原作 上から、灰の艇は 2 つ。任務 1 の実は 98〜108）'); }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
