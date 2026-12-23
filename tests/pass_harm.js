// 受けた傷を親へ渡す物（設計の見直し 71。検証 346.6・347。sim.js の pass）。node tests/pass_harm.js
const S = require('../src/sim.js'), VS = require('../src/vscene.js'); require('../src/l2scene.js'); const { play, frame } = require('./world.js'); let bad = 0;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) { bad++; process.exitCode = 1; } };
const shoot = (w, x, y, o) => { w.shots.push(Object.assign({ x, y, vx: 0.01, vy: 0, life: 0.05, own: 1, big: 0, age: 0 }, o)); frame(w, { mx: 0, aimX: w.m.x + 50, aimY: w.m.y }); w.m.hp = w.m.hpMax; };
{ // レイノス2 任務 1 の最後の敵：部品 110・112 は壊れると残骸になり、傷を本体へ渡す。109 は壊れず、111 は消える
  const w = play('l2:1'), s = w.st, m = w.m, P = S.PXM; w.ghost = 1; VS.kit.l2t.l2free(s); s.todo.forEach(t => { t.done = 1; }); const b = { type: 'l2fly', ext: 1, h: 'r11', par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * P, 14 * P], 1), x: m.x + 300 * P, y: m.y, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, big: 1 }; s.act.push(b); w.enemies.push(b); frame(w, {});
  const hold = () => { b.vx = 0; b.st = { k: 'wait', t: -5 }; b.r5 = b.r4 = 0; }, hit = k => { hold(); w.shots.length = 0; const p = b.parts[k], h = [p.hp, b.hp], q = S.boxAt(p, S.enBoxes(p)[0]); shoot(w, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2, { pw: [5000, 5000, 5000], pt: 0, wdB: [99, 99] }); return [h[0] - p.hp, h[1] - b.hp]; };
  const live = [1, 3].map(hit); for (const k of [1, 2, 3]) b.parts[k].hp = 0; hold(); frame(w, {}); hold(); frame(w, {});
  const wreck = [1, 3].map(hit), g = b.parts.map(p => p.hp > 0 ? (p.pass ? '残骸' : '生') : '無'), d = S.armDmg(5000, 0, VS.kit.l2t.L2AR.en[13]);
  say(live.every(r => r[0] > 0 && r[1] === 0) && wreck.every(r => r[0] === 0 && r[1] === d) && g.join() === '生,残骸,無,残骸', '任務 1 の最後の敵：生きた 110・112 に当てると [部品, 本体] の減り ' + JSON.stringify(live) + '、残骸では ' + JSON.stringify(wreck) + '（装甲 13 の式で ' + d + '）、部品 ' + g.join('・'));
  // 残骸を撃って本体を倒しても、残骸は作り直されない
  for (let f = 0; f < 30; f++) { hold(); frame(w, {}); m.hp = m.hpMax; }   // 直前の傷のあとの、傷を受けない間（検証 211）が過ぎるまで
  S.harmEn(w, b.parts[1], 1e6); let back = 0; for (let f = 0; f < 240; f++) { m.hp = m.hpMax; frame(w, {}); if (f > 2 && [1, 3].some(k => b.parts[k].hp > 0 || w.enemies.includes(b.parts[k]))) back++; }
  say(b.hp <= 0 && !back && !b.parts.some(p => p.hp > 0), '残骸を撃って本体を倒す：本体 ' + (b.hp > 0 ? '生' : '倒れた') + '、そのあと 240 f で残骸が残った f ' + back); }
{ // ヴァルケン ステージ1 の最後の敵：付属物は本体の 32〜64 px 下を往復し、傷を本体へ渡す。本体の耐久が 1 回尽きると外れる
  const w = play('v:0', { enter: false }), B1 = require('../src/stage1boss.js'), s0 = w.st; B1.init(w); const s = w.st, m = w.m, P = S.PXM; w.ghost = 1; m.x = B1.X(5270); m.y = B1.Y(244); const go = () => { B1.step(w, 1 / 60); }; go(); m.x = B1.X(5400); m.y = B1.Y(500); go(); const b = s.boss, p = s.pod; let lo = 1e9, hi = -1e9; for (let i = 0; i < 300; i++) { go(); const d = (b.y - p.y) / P; lo = Math.min(lo, d); hi = Math.max(hi, d); }
  const h = b.hp; S.harmEn(w, p, 100); const down = [h - b.hp, p.hp]; b.hp = 0; go(); go();
  say(Math.abs(lo - 32) < 0.5 && Math.abs(hi - 64) < 0.5 && down.join() === '100,1' && !p.pass && b.ph === 2, 'ステージ1 の最後の敵の付属物：本体の下 ' + lo.toFixed(0) + '〜' + hi.toFixed(0) + ' px、傷 100 で本体の減り ' + down[0] + '、2 段目で外れる ' + !p.pass); }
console.log(bad ? 'NG' : 'ok');
