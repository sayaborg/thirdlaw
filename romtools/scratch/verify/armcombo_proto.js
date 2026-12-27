// 坂・段差のある面を同じ操作で走り、撃つ・持ちかえる・撃たれるを足した時に、転倒・進み・撃った数がどう変わるか。敵は撃たない・壊れない
//  使い方：node armcombo_proto.js 面 種の始め 種の数   組み合わせ：なし・射撃・持ちかえ（撃ちながら 40 f ごと）・副（主と副の同時）・被弾（1.5 秒ごと。ヴァルケンの砲台の弾）・全部
const R = process.env.ROOT || '../../..', A = require(R + '/src/sim.js'), { play, frame, sow } = require(R + '/tests/world.js');
const [id, k0, K] = [process.argv[2], +process.argv[3] || 1, +process.argv[4] || 4], px = A.gameUnits(id.split(':')[0]).px;
const MODE = { なし: {}, 射撃: { fire: 1 }, 持ちかえ: { fire: 1, swap: 1 }, 副: { fire: 1, sub: 1 }, 被弾: { hit: 1 }, 全部: { fire: 1, swap: 1, sub: 1, hit: 1 } };
for (const name in MODE) { const o = MODE[name]; let fell = 0, far = 0, shots = 0, bad = 0, dry = 0, sec = 0;
  for (let k = k0; k < k0 + K; k++) { const w = play(id, { enter: false }), m = w.m, s = w.st, luck = { seed: k * 7919 + 1 }, rnd = () => A.rnd(luck); w.ghost = !o.hit; sow(w, k * 7919); let dir = 1, down = false, x0 = m.x, idle = 0, i = { mx: 1 }, was = new Set(), aim = [30, 0], lastX = m.x, last = 0;   // last：順の最後の、主砲を選んでいる（page.html の armStep と同じ）
    for (let f = 0; f < 3600 && !(s && s.clear); f++) {
      if (f % 30 === 0) { const a = rnd(), b = rnd(), c = rnd(), d = rnd(), e = rnd(); i = { mx: a < 0.75 ? dir : a < 0.85 ? 0 : -dir, dash: b < 0.4, jump: c < 0.35, crouch: d < 0.05 }; i.jp = i.jump; aim = [(e < 0.8 ? 1 : -1) * dir * 30, (d - 0.5) * 40]; }
      if (f % 240 === 239) { if (Math.abs(m.x - lastX) < 3) dir = -dir; lastX = m.x; }
      const fire = !!o.fire && f % 90 < 70, subs = o.sub && fire && m.wv && A.subSlots ? A.subSlots(m.wv) : []; if (o.swap && f % 40 === 39) { if (last) { last = 0; A.kitOf(m).first(m.wv); } else last = A.nextArm(m) ? 1 : 0; }
      w.enemies = w.enemies.filter(e => e.ally || e.fix || e.keep); w.shots = w.shots.filter(q => q.own || q.art === 'shotShell');   // shotShell：撃たれる操作 hit の弾
      frame(w, { mx: i.mx, dash: i.dash, crouch: i.crouch, jump: i.jump && f % 30 < 15, jumpPressed: i.jp && f % 30 === 0, aimX: m.x + aim[0], aimY: m.y + aim[1], fire: fire && !last, firePressed: fire && !last && f % 90 === 0, subs, cannon: !!o.sub && f % 90 === 20 || !!last && fire, hit: !!o.hit && f % 90 === 45 });
      m.hp = m.hpMax; if (![m.x, m.y, m.th, m.vx, m.om].every(isFinite)) { bad++; break; }
      let n = 0; for (const q of w.shots) if (q.own && !was.has(q)) { was.add(q); n++; } shots += n; idle = fire && !n ? idle + 1 : 0; if (idle === 180) dry++;
      const d = m.fallen || Math.abs(Math.atan2(Math.sin(m.th), Math.cos(m.th))) > 1.2; if (d && !down) fell++; down = d; sec++; }
    far += Math.abs(m.x - x0); }
  console.log(`${id} ${name} 秒 ${(sec / 60).toFixed(0)} 転倒 ${fell} 進み ${far.toFixed(0)} 弾 ${shots} 3秒出ない ${dry} 異常 ${bad}`); }
