// 試作：傷が残らない間の部品（場面 17 の胸と口の閉じた芯）に弾の傷を入れ、撃たれた印 hitF が付くかと、耐久が戻るかを見る（検証 568 章）
const { play } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), GM = require('../../../src/game.js');
const w = play('v:17', { enter: false }), s = w.st || w.s || w, st = w.st;
for (let f = 0; f < 60; f++) GM.tick(w, {}, GM.DT);
const L = w.enemies.filter(e => e.type === 'v17part' && !e.inv);
for (const e of L) { const h = e.hp; (A.harmEn || ((w, e, d) => { throw Error('harmEn が出ていない'); }))(w, e, 18); const h1 = e.hp; GM.tick(w, {}, GM.DT); GM.tick(w, {}, GM.DT); console.log(e.vart, '耐久', h, '→', h1, '→ 2 回あと', e.hp, 'hitF', e.hitF); }
