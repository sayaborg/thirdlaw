// 試作：自機の操作を 2 つずつ、押す時と長さを変えて重ね、倒れた・大きく傾いた・そのあと歩けない回数を組ごとに数える（検証 655 章）。使い方：node oppairs_proto.js 版の置き場 機体
//  先の操作 A を 1 秒から 0.3・0.8・1.6 秒、あとの操作 B を A の始めから 0.1・0.4・0.8・1.4 秒あとに 0.15・0.7 秒。離したあと前へ歩き、9 秒のうちに歩きの半分の速さに着かなければ「歩けない」。平らな床、天井なし
const R = require('path').resolve(process.argv[2]), mech = process.argv[3], { play, frame } = require(R + '/tests/world.js'), S = require(R + '/src/sim.js');
const OP = { 前歩: { mx: 1 }, 後歩: { mx: -1 }, 前ダ: { mx: 1, dash: true }, 後ダ: { mx: -1, dash: true }, 跳: { jump: true }, 屈: { crouch: true }, 撃: { fire: true }, 後撃: { fire: true, back: 1 }, 後向: { back: 1 }, 盾: { shield: true } };
const T = {}, ks = Object.keys(OP); let all = [0, 0, 0, 0];
for (const a of ks) for (const b of ks) { if (a === b) continue; const q = T[a + '→' + b] = [0, 0, 0, 0];
  for (const la of [18, 48, 96]) for (const gap of [6, 24, 48, 84]) for (const lb of [9, 42]) { const w = play('t:flat', { enter: false, mech }), m = w.m; let fell = 0, tip = 0, ok = 0, pj = false; const top = m.P.vWalk, end = Math.max(la, gap + lb);
    for (let k = -30; k < end + 540 && !ok; k++) { const i = {}; if (k >= 0 && k < la) Object.assign(i, OP[a]); if (k >= gap && k < gap + lb) { const o = OP[b]; Object.assign(i, o); } if (k >= end) i.mx = 1; const back = i.back; delete i.back; i.jumpPressed = !!i.jump && !pj; pj = !!i.jump;
      m.hp = m.hpMax; frame(w, { aimX: m.x + (back ? -30 : 30), aimY: m.y, ...i }); if (m.fallen) fell = 1; if (Math.abs(S.wrap(m.th)) > 0.9) tip = 1; if (k > end + 5 && m.vx > 0.5 * top && m.feet.some(f => f.st === 'ST' || f.st === 'RL')) ok = 1; if (!isFinite(m.x)) break; }
    q[0]++; q[1] += fell; q[2] += tip; q[3] += !ok; } q.forEach((v, i) => all[i] += v); }
console.log(R.split('/').pop(), mech, '試し', all[0], '倒れた', all[1], '50 度をこえて傾いた', all[2], '歩けない', all[3]);
for (const k in T) if (T[k][1] || T[k][2] > 2 || T[k][3]) console.log('  ', k, '倒', T[k][1], '傾', T[k][2], '歩けない', T[k][3], '/', T[k][0]);
