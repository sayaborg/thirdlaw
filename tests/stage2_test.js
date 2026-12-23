// ステージ2 を通しで動かす（異常の検査）。node tests/stage2_test.js
// 1) 何もしない  2) 耐久力を固定して最後まで（後半は右へ飛ぶ）  3) ボスを倒す
const S = require('../src/sim.js'), S2 = require('../src/stage2.js'), { play, GM } = require('./world.js');   // 〔訂正 試作 370〕面は画面と同じ道で作り、GM.tick で進める（始めの打ち出しが面の表の欄 enter になったので）
const DT = GM.DT, inp = o => Object.assign({ mx: 0, my: 0, jump: false, jumpPressed: false, crouch: false, dash: false, fire: false, cannon: false, aimX: null, aimY: null }, o);
function run(label, ctl, tmax, god) {
  const w = play('v:1'), s = w.st; let t = 0, bad = 0, hits = 0, ev = {}, tGate = null, tBoss = null, minHp = 999;
  while (t < tmax) {
    const i = inp(ctl(w, s, t)); GM.tick(w, i); t += DT;
    for (const e of w.m.ev) { const k = Array.isArray(e) ? e[0] : e; ev[k] = (ev[k] || 0) + 1; }
    if (!isFinite(w.m.x) || !isFinite(w.m.th) || !isFinite(w.m.vx)) { bad++; break; }
    minHp = Math.min(minHp, S.hpN(w));
    if (god) { w.m.hp = 256 * w.dmgJ; s.lost = false; }
    else if (w.m.hp <= 0) break;
    if (s.phase === 2 && tGate === null) tGate = t;
    if (s.boss && tBoss === null) tBoss = t;
    if (s.clear) break;
  }
  console.log(`${label}: ${t.toFixed(1)} 秒, 進んだ距離 ${s.camL.toFixed(0)} px, 段階 ${s.phase}, 耐久 ${S.hpN(w)}（最小 ${minHp}）, 入口 ${tGate && tGate.toFixed(1)} 秒, ボス ${tBoss && tBoss.toFixed(1)} 秒, クリア ${s.clear}, 異常 ${bad}, 傾き ${(w.m.th * 57.3).toFixed(0)}°, 敵 ${w.enemies.length}, 弾 ${w.shots.length}, 出来事 ${JSON.stringify(ev)}`);
  return { w, s };
}
run('何もしない', () => ({}), 60, false);
run('撃ち続ける（前を狙う）', (w) => ({ fire: true, aimX: w.m.x + 20, aimY: w.m.y }), 60, false);
{ // 前半を耐久力固定で通す
  const r = run('耐久力を固定して前半を通す', (w, s, t) => ({ fire: true, aimX: w.m.x + 20, aimY: w.m.y, my: Math.sin(t * 0.7) > 0.6 ? 1 : Math.sin(t * 0.7) < -0.6 ? -1 : 0 }), 49, true);
}
{ // ボス：手前へ移して、本当に弾を当てて倒す
  const w = play('v:1'), s = w.st; w.enter = s.cruise = null; s.phase = 2; s.camL = S2.OFF + 5440; s.next = require('../src/data.js').STAGE2.objs.length - 1;   /* 残りの配置は、終わりの敵の行だけ */ w.refVx = 0;
  w.m.x = S2.X(S2.OFF + 5520); w.m.y = S2.Y(120); w.m.vx = 0; let t = 0, minHp = 999, shots = 0, tKill = null, rocks0 = null;
  while (t < 240 && !s.clear) {
    const b = s.boss; const i = inp(b && b.aim !== 'wait' ? { fire: true, aimX: b.x, aimY: b.y, mx: s.mx(w.m.x) < 11700 ? 1 : 0 } : { mx: 1 })   /* 敵は決まった所で待つので、近づいてから戦う。反動で下がったら前へ */;
    GM.tick(w, i); t += DT; minHp = Math.min(minHp, S.hpN(w)); w.m.hp = 256 * w.dmgJ;
    if (b && rocks0 === null) rocks0 = b.rocks.length;
    if (!isFinite(w.m.x)) { console.log('異常'); break; }
  }
  console.log(`ボス: クリア ${s.clear}（${t.toFixed(1)} 秒）, 自機の耐久の最小 ${minHp}, 残った岩 ${s.boss ? s.boss.rocks.filter(r => r.hp > 0).length : '-'}/${rocks0}, カメラ ${(s.camL - S2.OFF).toFixed(0)}, 自機 画面(${S2.sx(s, w.m.x).toFixed(0)}, ${S2.sy(s, w.m.y).toFixed(0)}) 傾き ${(w.m.th * 57.3).toFixed(0)}°`);
}
