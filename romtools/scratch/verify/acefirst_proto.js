// 試作 場面 14：エースを先に倒した時、残った部品がいつ消え、何の爆発とアイテムが出るか（検証 523 章）
const { play, frame } = require('../../../tests/world.js'), A = require('../../../src/sim.js');
const w = play('v:14', { enter: false }); w.ghost = true; let f = 0; for (; f < 600; f++) frame(w, {}); const s = w.st, n0 = w.items.length; console.log('部品', s.bits.map(b => b.hp)); s.ace.hp = -1; A.felled(w, s.ace); w.m.ev.length = 0;
for (let k = 0; k < 200; k++) { frame(w, {}); const e = w.m.ev.filter(v => /boom|se|blast/.test(v[0])).map(v => v[0] + ':' + (typeof v[1] === 'number' ? '' : v[1])); if (e.length || w.items.length > n0) console.log('f', k, e.join(' '), '部品', s.bits.map(b => b.hp + (b.gone ? '×' : '')).join(','), '爆発', (w.blasts || []).length, 'アイテム', w.items.length - n0); w.m.ev.length = 0; if (k > 6 && k < 140) k = k; }
