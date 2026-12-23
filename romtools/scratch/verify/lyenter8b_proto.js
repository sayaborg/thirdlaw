// 試作：レイノス 8b の一騎打ちの始まり（検証 448 章）。カメラの横が 4480 に来た f からの、相手と味方の画面の位置（px。上から）
const { play, put, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), P = S.GAME_U.l.px, w = play('l:8b', { enter: false }), s = w.st; w.ghost = 1; let t0 = null;
put(w, s.X(4470), w.m.y);
for (let f = 0; f < 2500; f++) { for (let i = 0; i < 4; i++) GM.tick(w, { mx: t0 === null ? 1 : 0 }); w.m.hp = w.m.hpMax; if (t0 === null && s.rival) { t0 = f; console.log('相手が出た カメラの横', s.camL.toFixed(0), '前からの味方', w.enemies.filter(e => e.ally).length); }
  if (t0 !== null && (f - t0) % 20 === 0 && f - t0 <= 160) console.log('f', f - t0, w.enemies.filter(e => e === s.rival || e.ally).map(e => `${e === s.rival ? '相手' : '味方 ' + e.type} 画面 ${(s.mx(e.x) - s.camL).toFixed(0)} ${(s.my(e.y) - s.camT).toFixed(0)}`).join('、')); }
