// 試作 ステージ3 の艦内：歩兵と敵の弾が、隔壁（種類 40）を通りぬけるか（検証 474 章）。原作は vwallpass.py。使い方：node vwallpass_proto.js
const { play, frame, put } = require('../../../tests/world.js');
const w = play('v:3'), s = w.st; w.ghost = true; const PX = 0.14; let min = 1e9, hit = 0;
for (let f = 0; f < 1200; f++) { if (f === 60) put(w, s.X(300), s.Y(139)); frame(w, {}); w.m.hp = w.m.hpMax; const wall = w.enemies.find(e => e.type === 'wall' && Math.abs(s.mx(e.x) - 344) < 2), I = w.enemies.filter(e => e.wk !== undefined && s.mx(e.x) > 200 && s.mx(e.x) < 560);
  for (const b of w.shots) if (b.x0 === undefined) b.x0 = s.mx(b.x); else if (b.x0 > 344 && s.mx(b.x) < 330 && !b.c) { b.c = 1; hit++; }
  if (f % 60 === 0) console.log(f, '自機', s.mx(w.m.x).toFixed(0), s.my(w.m.y).toFixed(0), '歩兵', I.map(e => [e.type, s.mx(e.x).toFixed(0), s.my(e.y).toFixed(0)].join(' ')).join(' / '), '隔壁', wall && wall.hp.toFixed(0), wall && wall.len); }
console.log('隔壁を越えた敵の弾', hit);
