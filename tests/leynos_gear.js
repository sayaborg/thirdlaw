// レイノスの装備 ARMOR・SHIELD（解析 02。設計の見直し 125）：耐久の上限と回復は原作の式。重さは力を変えずに増えるので、跳び・上昇・走り出しが鈍る。枠の入れかえの決まりも見る
const { play, frame, put: put0, GM, S } = require('./world.js'), A = S || require('../src/sim.js'); let ok = true; const say = (c, t) => { ok = ok && c; console.log((c ? 'ok  ' : 'NG  ') + t); };
const SET = { 始め: [1, 3, 13, 0, 0, 0], 'ARMOR 1': [1, 3, 13, 16, 0, 0], SHIELD: [1, 3, 13, 15, 0, 0], 全部: [1, 15, 16, 16, 16, 16] }, HP = { 始め: 16, 'ARMOR 1': 20, SHIELD: 32, 全部: 64 }, R = {};
for (const k in SET) { const mk = (id = 'l:1') => { const w = play(id, { enter: false, gear: { l: SET[k] } }); w.ghost = 1; return w; }, r = R[k] = {};
  { const w = play('l:1', { enter: false, gear: { l: SET[k] } }), m = w.m; r.hp = m.hpMax / w.dmgJ; r.M = m.P.M; m.hp = m.hpMax / 2; w.enemies = []; const h = m.hp; for (let i = 0; i < 1280; i++) { w.enemies = []; w.shots = []; A.regen(w); } r.heal = (m.hp - h) / w.dmgJ; }
  // 平らな試験の面に、レイノスの機体で：跳ぶ高さ（短く・長く）、5 秒噴いて上がる高さ、2 秒走った速さ、転倒
  const flat = () => { const w = play('t:flat', { enter: false, mech: 'l', gear: { l: SET[k] } }); w.ghost = 1; w.enemies.length = 0; for (let i = 0; i < 90; i++) frame(w, {}); return w; };
  const top = pad => { const w = flat(), y = w.m.y; let t = y; for (let i = 0; i < 150; i++) { frame(w, pad(i)); t = Math.max(t, w.m.y); } return t - y; };
  r.tap = top(i => ({ jump: i < 4, jumpPressed: i === 0 })); r.hold = top(i => ({ jump: i < 30, jumpPressed: i === 0 }));
  r.fly = top(i => ({ jump: i < 20 || i > 40, jumpPressed: i === 0 || i === 41, boost: i > 40 }));
  { const w = flat(); let t = 0; for (let i = 0; i < 240; i++) { frame(w, { mx: 1, dash: i > 30 }); if (!t && w.m.vx > 15) t = i; r.v = w.m.vx; } r.t15 = t; r.fall = w.m.getup > 0; }
  console.log(k, Object.entries(r).map(([n, v]) => n + ' ' + (typeof v === 'number' ? +v.toFixed(2) : v)).join('　')); say(Math.abs(r.hp - HP[k]) < 1e-6, k + '：耐久 ' + r.hp + '（原作 ' + HP[k] + '）'); }
say(Math.abs(R.SHIELD.heal - 2 * R.始め.heal) <= 1, 'SHIELD の自然回復は 2 倍：' + R.始め.heal.toFixed(1) + ' → ' + R.SHIELD.heal.toFixed(1));
say(R.全部.M / R.始め.M === 1.375, '全部の重さ ' + (R.全部.M / R.始め.M));
const seq = ['始め', 'ARMOR 1', 'SHIELD', '全部']; for (const f of ['tap', 'hold', 'fly']) say(seq.every((k, i) => !i || R[k][f] < R[seq[i - 1]][f] + 0.01) && R.全部[f] > 0.6 * R.始め[f], { tap: '短く跳ぶ', hold: '長く跳ぶ', fly: '噴いて上がる' }[f] + '高さ m：' + seq.map(k => R[k][f].toFixed(1)).join(' → ') + '（重いほど低い。いちばん重くても飛べる）');
say(seq.every(k => !R[k].fall), '走って転ばない');
// 枠の入れかえ
{ const g0 = [1, 3, 13, 0, 0, 0], put = (g, i, v) => GM.gearPut('l', { l: g }, i, v).join(); say(put(g0, 0, 3) === '3,3,13,0,0,0' && put(g0, 1, 1) === '3,1,13,0,0,0' && put([1, 3, 3, 0, 0, 0], 3, 3) === '1,0,3,3,0,0' && put([1, 16, 16, 16, 16, 0], 5, 16) === '1,0,16,16,16,16' && put(g0, 3, 16) === '1,3,13,16,0,0' && put([1, 3, 13, 16, 0, 0], 4, 16) === '1,3,13,16,16,0' && put([1, 15, 0, 0, 0, 0], 2, 15) === '1,0,15,0,0,0', '持てる数（得点の表：LG-GUN 1・25-SC 2・ARMOR 4・SHIELD 1）までは同じ品が入り、こえると枠を入れかえる');
  say(put([1, 15, 0, 0, 0, 0], 0, 15) === '1,15,0,0,0,0' && put([1, 15, 0, 0, 0, 0], 1, 1) === '1,15,0,0,0,0' && !GM.gearOk('l', [1, 3, 13]) && !GM.gearOk('l', [16, 1, 0, 0, 0, 0]) && GM.gearOk('l2', GM.GAMES.l2.gear.init), '始めの枠はいつも武器');
  const w = play('l:1', { gear: { l: [1, 0, 3, 16, 0, 0] } }); say(w.m.wv.slots.join() === '1,3', '武器の切りかえは、武器の枠だけを回る：' + w.m.wv.slots.join()); }
// 外から受ける力（7b の艦の噴射）は、装甲を積んでも同じ力なので、押される速さは重さの分だけ小さい
{ const dv = g => { const w = play('l:7b', { enter: false, gear: { l: g } }), e = w.st.boss, v0 = w.m.vx; put0(w, e.x - 53, e.y - 6); w.shots = []; w.m.vx = v0; for (let i = 0; i < 4; i++) { w.enemies = w.enemies.filter(q => q === e); w.shots = []; frame(w, {}); } return w.m.vx - v0; }, a = dv(SET.始め), b = dv(SET.全部); say(a < -1 && Math.abs(a / b - 1.375) < 0.05, '艦の噴射で押される速さ m/s：' + a.toFixed(2) + ' → ' + b.toFixed(2)); }
process.exit(ok ? 0 : 1);
