// 「停戦の夜」（src/vnight.js）：2 機とも運べば成功、1 機を失っても進む（未達）、撃たれるまで自機も僚機も撃てない、荷を引く間は遅い、終わりに声が入って結末へ
const { play, frame, GM } = require('./world.js'), S = require('../src/sim.js'), PX = S.gameUnits('v').px;
let bad = 0; const ok = (name, c, v = '') => { console.log((c ? 'ok  ' : 'NG  ') + name + '　' + v); if (!c) bad = 1; };
// 荷へ歩き、綱を掛け、左へ引き、撃たれたら撃ち返す。always：引き金を引きっぱなし。lose：1 つ目の荷を途中で壊す
function run({ always, lose } = {}) { const w = play('v:night'), s = w.st, m = w.m, r = { early: 0, tow: [], f: 0, texts: new Set() };
  for (; r.f < 60 * 240 && !s.ending && m.hp > 0; r.f++) { const L = s.load, inp = { mx: 0, aimX: m.x + 9, aimY: m.y, fire: !!always }, shot = w.enemies.some(e => e.shot);
    if (s.ph === 'seek') inp.mx = Math.sign(L.x - 5 - m.x); else if (s.ph === 'home') inp.mx = s.mx(m.x) > 1400 ? -1 : 0;
    else if (s.ph === 'tow' && L.hp > 0) { const d = L.x - 4 - m.x; if (L.ties?.length) inp.mx = -1; else if (Math.abs(d) > 1.5) inp.mx = Math.sign(d); else inp.crouch = r.f % 20 < 5; if (lose && !s.i && L.ties?.length && s.mx(L.x) < 2000) L.hp = 0; }
    const e = w.enemies.find(q => q.shot); if (e) Object.assign(inp, { aimX: e.x, aimY: e.y + 2, fire: true });
    const n = w.shots.filter(q => q.own).length; frame(w, inp); if (!shot && !w.enemies.some(q => q.shot) && w.shots.filter(q => q.own).length > n) r.early++;
    if (L.ties?.length) r.tow.push(Math.abs(m.vx)); if (s.msgT > 0) r.texts.add(s.msg); }
  return { w, s, ...r, goal: GM.STAGES['v:night'].goal(), go: GM.STAGES['v:night'].go(w) }; }
const a = run({ always: 1 });
ok('2 機とも運んで終わる', a.s.ending === 'night' && a.s.savedN === 2 && a.goal === true && a.go === GM.FIN, (a.f / 60).toFixed(0) + ' 秒');
ok('撃たれる前は、引き金を引いても弾が出ない（自機も僚機も）', a.early === 0, a.early + ' 発');
const mid = a.tow.sort((p, q) => p - q)[a.tow.length >> 1], walk = a.w.m.P.vWalk; ok('引く間は、歩きの半分より遅いが進む', mid > 2 && mid < walk / 2, '中ほどの値 ' + mid.toFixed(1) + '、歩き ' + walk.toFixed(1) + ' m/s');
ok('探査隊の声が入る', [...a.texts].some(t => t.includes('外宇宙探査隊')) && [...a.texts].some(t => t.includes('許可')));
const b = run({ lose: 1 }); ok('1 機を失っても進み、目標は未達になる', b.s.ending === 'night' && b.s.lostN === 1 && b.s.savedN === 1 && b.goal === false, '収容 ' + b.s.savedN);
process.exitCode = bad;
