// 試作：場面 7 の終わり。右へ歩いて、サイロの会話が出る所と、次の場面へ移る f を見る（検証 449 章）
const { play, put, GM } = require('../../../tests/world.js'), w = play('v:7', { enter: false }), s = w.st, m = w.m; w.ghost = 1; const x0 = +(process.argv[2] || 6900);
console.log('地図の幅', s.W, '高さ', s.H, '画面の限り', s.lim.map(v => Math.round(v)).join(',')); s.bossAt = null; s.lim[1] = s.W; s.lim[0] = 5000; let y = 0; put(w, s.X(x0), s.Y(+(process.argv[3] || 200)));
let r = 0; for (let f = 0; f < 3000 && !s.next; f++) { for (let i = 0; i < 4; i++) GM.tick(w, { mx: 1, jump: f % 120 < 50, jumpPressed: !i && f % 120 === 0 }); m.hp = m.hpMax; if (f % 100 === 0 || (s.result && !r)) console.log('f', f, '自機', s.mx(m.x).toFixed(0), s.my(m.y).toFixed(0), 'カメラ', s.camL.toFixed(0), s.camT.toFixed(0), s.result || ''); if (s.result && !r) r = f; }
console.log('会話から次の場面まで f', r ? '済' : '出ない', s.endT, '次', s.next);
