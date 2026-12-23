// 試作：場面 7 の始めの空の戦いを、v7sky.py と同じ操作で動かして並べる（検証 472 章）。使い方：node v7sky_proto.js [1＝何も押さず敵の出入りを見る]
const { play, frame } = require('../../../tests/world.js'), PX = 0.14, w = play('v:7'), s = w.st, m = w.m, idle = process.argv[2], seen = new Map(); let hp = m.hp, lf = 0, last = '';
const X = o => s.mx(o.x) - s.camL, Y = o => s.my(o.y) - s.camT, n = v => v.toFixed(0), V = 60 * PX;
for (let f = 0; f < 1900; f++) {
  const c = s.f, k = idle ? '' : c >= 355 && c < 455 ? 'L' : c >= 455 && c < 535 ? 'U' : c >= 535 && c < 615 ? 'D' : c >= 615 && c < 695 ? 'R' : '';
  const q = [!!w.enter, !!s.cruise, !!m.pack, s.talk && s.talk.id, m.feet.some(q => q.st !== 'AIR') ? '床' : ''].join();
  if (q !== last || (!idle && c % 40 === 15)) console.log('f', f, '時計', c, '始まり,流れる,噴射器,話,床', q, '押す', k, '自機', n(X(m)), n(Y(m)), '地図', n(s.mx(m.x)), '速さ', ((m.vx - (w.refVx || 0)) / V).toFixed(2), (-m.vy / V).toFixed(2), '傾き', (m.th * 57.3).toFixed(0), '耐久', A(m.hp), '画面', n(s.camL), n(s.camT));
  last = q;
  for (const e of [...(s.fly || []), ...w.enemies]) if (!seen.has(e)) seen.set(e, { c, x: X(e), y: Y(e), t: e.type, hp: e.hp, P: [] });
  for (const [e, q] of seen) { if (q.end) continue; if ((s.fly || []).includes(e) || w.enemies.includes(e)) q.P.push([c, +n(X(e)), +n(Y(e))]); else { q.end = 1; if (idle) console.log('  敵', q.t, '時計', q.c, '出た所', n(q.x), n(q.y), '居た', q.P.length, '終わり', q.P.at(-1), '途中', JSON.stringify(q.P.filter((_, i) => i && i % 60 === 0).slice(0, 6))); } }
  if (m.hp < hp && idle) console.log('  傷 時計', c, A(hp), '→', A(m.hp)); hp = m.hp; if (idle) m.hp = hp = m.hpMax;
  frame(w, { mx: k === 'L' ? -1 : k === 'R' ? 1 : 0, up: k === 'U', down: k === 'D', my: k === 'U' ? 1 : k === 'D' ? -1 : 0, boost: k === 'U' });
}
function A(h) { return (h / m.hpMax * 256).toFixed(0); }
