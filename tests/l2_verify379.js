// レイノス2 任務 7 の QZ の部品の砲の回り（検証 379.1。試作 402）：出たあと表の待ちをまるごと待ち、撃つ段（長さ＋1 f）の first から every f おきに撃つ
const S = require('../src/sim.js'), { play, frame } = require('./world.js'); let ng = 0; const say = (ok, t) => { console.log(t + (ok ? '' : '　NG')); if (!ok) ng++; };
const w = play('l2:7'), s = w.st; w.ghost = 1; s.gl = 3; while (!(s.qzp && s.qzp.length)) frame(w, {});
const REC = { 4: '060393E4', 6: '060393F8', 7: '0603940C', 8: '06039420', 10: '06039434' }, seen = new Set([...w.shots, ...s.act]), T = {};
const note = (k, i) => { const a = T[k] = T[k] || []; if (a[a.length - 1] !== i) a.push(i); };
for (let i = 1; i <= 700; i++) { const c = s.qzp[0]; frame(w, {}); w.m.hp = w.m.hpMax; s.qz.hp = s.qz.hp0; for (const e of s.qzp) e.hp = e.hp0 || e.hp; s.pull = 0; w.m.x = c.x + 300 * S.gameUnits('l2').px; w.m.y = c.y; w.m.vx = w.m.vy = 0;   /* 自機は右に置く（106・107・112 は自機が右の時だけ撃つ） */
  for (const b of w.shots) if (!b.own && !seen.has(b)) { seen.add(b); for (const k in REC) if (b.rec === REC[k]) note(k, i); } for (const e of s.act) if (e.h === 'msl' && !seen.has(e)) { seen.add(e); note('msl', i); e.hp = 0; } }   // 誘導弾は出たらすぐ消す：原作の 16 回は、弾が遠くで消えて枠が空いている時の数（埋まっていれば出ない。設計の見直し 105）
const first = (k, len) => { const a = T[k] || []; return [a[0], a.filter(t => t - a[0] <= len).length, [...new Set(a.slice(0, 5).map((t, i, z) => i ? t - z[i - 1] : 0).slice(1))][0]]; };
const got = { msl: first('msl', 60), 4: first(4, 90), 6: first(6, 100), 7: first(7, 60), 8: first(8, 3), 10: first(10, 60) };
say(got.msl[1] === 16 && got.msl[2] === 4 && got[4][1] === 10 && got[4][2] === 10 && got[6][1] === 2 && got[7][1] === 2 && got[8][1] === 1 && got[10][1] === 61, 'QZ の砲が 1 回に撃つ数：誘導弾 ' + got.msl[1] + '（' + got.msl[2] + ' f おき）、104・105 ' + got[4][1] + '（' + got[4][2] + ' f おき）、106 ' + got[6][1] + '、107 ' + got[7][1] + '、108・109 ' + got[8][1] + '、110・111 ' + got[10][1] + '（原作 16・10・2・2・1・61）');
const st = [got[4][0], got[8][0], got[10][0], got.msl[0], got[6][0] - 27, got[7][0]], want = [121, 121, 181, 241, 241, 361];
say(st.every((v, i) => Math.abs(v - want[i]) <= 2), 'QZ の砲の撃ち始め：104 ' + st[0] + '・108 ' + st[1] + '・110 ' + st[2] + '・誘導弾 ' + st[3] + '・106 の段 ' + st[4] + '・107 ' + st[5] + ' f（原作 ' + want.join('・') + '）');
process.exitCode = ng ? 1 : 0;
