// 僚機（src/wing.js）：出る・付いてくる・自機と別の敵を撃つ・傷か弾切れで引く・脱出しても任務は続く・次の場面へ様子を持ち越す・任務の始めとやり直しで戻る
const { play, frame, sow, GM } = require('./world.js'), S = require('../src/sim.js'), A = S, WG = require('../src/wing.js');
let bad = 0; const ok = (name, c, v = '') => { console.log((c ? 'ok  ' : 'NG  ') + name + '　' + v); if (!c) bad = 1; };
const ID = 'v:12', R = WG.ROLE.line, start = (opt = {}) => { const w = play(ID, { enter: false, ...opt }); sow(w, 977); frame(w, {}); return w; };
const calm = w => { (w.st.todo || []).forEach(o => { o.done = 1; }); w.st.act = []; w.enemies = w.enemies.filter(e => e.ally); };   // 敵の出ない面にする
const run = (w, n, inp, see) => { for (let f = 0; f < n; f++) { w.m.hp = w.m.hpMax; frame(w, typeof inp === 'function' ? inp(w, f) : inp); if (see) see(w, f); } };
const gap = w => Math.abs(w.wing.w.m.x - w.m.x);
{ const w = start(); calm(w); let far = 0; run(w, 1500, { mx: 1 }, (q, f) => { if (f > 300) far = Math.max(far, gap(q)); }); ok('走る自機に付いてくる', far < R.far + 4 && w.wing.w.m.x > w.m.x - R.far - 4, '一番離れた時 ' + far.toFixed(1) + ' m'); 
  run(w, 300, {}); const x = w.wing.w.m.x; run(w, 120, {}); ok('自機が止まれば、近くで止まる', gap(w) < R.lead + 3 && Math.abs(w.wing.w.m.x - x) < 0.5, '間 ' + gap(w).toFixed(1) + ' m'); }
{ const w = start(); calm(w); const y = w.m.y, put = d => { const e = { type: 'suit', pset: 'suit', ext: 1, x: w.m.x + d, y, hp: 1e6, hp0: 1e6, pilot: (q, o, em) => S.flyPad(em, {}) }; w.enemies.push(e); return e; }, a = put(12), b = put(-9); let n0 = 0, n1 = 0; run(w, 420, () => ({ aimX: a.x, aimY: a.y }), (q, f) => { if (f > 120) { n0 += q.wing.foe === a; n1 += q.wing.foe === b; } });
  ok('自機がねらう敵とは別の敵を撃つ', n1 > n0 * 2 && b.hp < b.hp0, '別の敵をねらった f ' + n1 + '、同じ敵 ' + n0 + '、別の敵の傷 ' + (b.hp0 - b.hp)); const n = w.wing.wing.rounds; ok('撃った分だけ弾が減る', n < R.rounds && n === R.rounds - w.wing.spent, '残り ' + n);
  w.wing.wing.rounds = 1; run(w, 900, {}); ok('弾が尽きると引いて、面から居なくなる', w.carry.wing.kurtz.out === 'empty' && w.wing.gone && !w.enemies.includes(w.wing), WG.status(w)); }
{ const w = start(); calm(w); w.wing.hp = w.wing.hp0 * 0.2; run(w, 900, {}); ok('耐久が 1/4 以下で引く', w.carry.wing.kurtz.out === 'hurt' && w.wing.gone && w.wing.hp > 0, WG.status(w)); }
{ const w = start(); calm(w); const said = new Set(); w.wing.hp = 0; run(w, 600, { mx: 1 }, q => { if (q.st.msgT > 0) said.add(q.st.msg); }); ok('倒れると脱出し、任務は続く', w.carry.wing.kurtz.out === 'lost' && !w.st.lost && !w.over && [...said].some(t => t.includes('脱出')), WG.status(w)); }
{ const w = start(); calm(w); w.wing.hp = 0; run(w, 60, {}); const man = w.wing.man, x = man && man.w.m.x; run(w, 300, { mx: 1 }); ok('脱出した人は、離れれば残って待つ', w.wing.man === man && Math.abs(man.w.m.x - x) < 0.5, WG.status(w)); let f = 0; for (; f < 1800 && w.wing.man; f++) { w.m.hp = w.m.hpMax; frame(w, { mx: Math.abs(man.w.m.x - w.m.x) < 3 ? 0 : Math.sign(man.w.m.x - w.m.x) }); }
  ok('そばで止まると、走ってきて乗る', w.carry.wing.kurtz.out === 'saved' && !w.enemies.includes(man), f + ' f　' + WG.status(w)); }
{ const lost = { kurtz: { out: 'lost', at: 'A' } }, saved = { kurtz: { out: 'saved', at: 'A' } }, b = WG.muster(lost, 'B'); ok('拾えば次の任務に戻る。拾えなければ 1 つ休む', !WG.muster(saved, 'B').kurtz && b.kurtz.out === 'rest' && !WG.muster(b, 'C').kurtz);
  ok('やり直しでは、始めた時の様子に戻る', !WG.muster(lost, 'A').kurtz && WG.muster(b, 'B').kurtz.out === 'rest'); }
{ let w = start(); w.wing.hp = w.wing.hp0 / 2; w.wing.wing.rounds = 100; frame(w, {}); GM.leave(w); w = play('v:13', { enter: false, keep: true }); frame(w, {}); const q = w.wing; ok('次の場面へ、耐久と弾を持ち越す', q && Math.abs(q.hp / q.hp0 - 0.5) < 0.01 && q.wing.rounds === 100, WG.status(w));
  w.carry.wing.kurtz.out = 'hurt'; const kept = GM.keep(); w = play('v:13', { enter: false, keep: true }); frame(w, {}); ok('引いた後の場面には出ない', !w.wing);
  GM.back(kept); GM.leave(w); w = play(ID, { enter: false, keep: true }); frame(w, {}); ok('任務の始めには、満ちて出る', w.wing && w.wing.hp === w.wing.hp0 && w.wing.wing.rounds === R.rounds); }
// 任務をまたぐ：ヴァルケン 6 の終わりの面で乗員を拾えなければ、7 を休む（艦から先に出る味方も居ない）。拾えば、7 にも出る
for (const [got, name] of [[0, '6 で拾えなければ、7 を休む'], [1, '6 で拾えば、7 にも出る']]) { let w = play('v:11', { enter: false }); frame(w, {}); calm(w); const there = !!w.wing; w.wing.hp = 0; frame(w, {}); const man = w.wing.man; for (let f = 0; got && f < 1800 && w.wing.man; f++) { w.m.hp = w.m.hpMax; frame(w, { mx: Math.abs(man.w.m.x - w.m.x) < 3 ? 0 : Math.sign(man.w.m.x - w.m.x) }); }
  GM.leave(w); w = play(ID, { keep: true }); let ship = 0; const said = new Set(); run(w, 900, {}, q => { ship = Math.max(ship, (q.deco || []).filter(e => e.type === 's1mate').length); if (q.st.msgT > 0) said.add(q.st.msg); });
  ok(name, there && (got ? ship === 1 && w.wing && !WG.resting(w) : ship === 0 && !w.wing && WG.status(w).includes('休み') && [...said].some(t => t.includes('艦に残り'))), WG.status(w) + '　艦から出た味方 ' + ship); }
{ const w = play('v:1', { enter: false }); frame(w, {}); ok('欄 wing の無い面には出ない', !w.wing && WG.status(w) === ''); }
// 任務 1：ハーマンは、原作の会話 89BA が終わると艦へ帰る。それまでは、弾が尽きても居て、倒されても失わない
for (const [name, hit, at] of [['会話で帰る', () => {}, ''], ['弾が尽きても、会話までは付いてくる', e => { e.wing.rounds = 0; }, ''], ['倒される傷でも、会話までは失わず、身を隠す', e => { e.hp = 0; }, 'hurt']]) {
  const w = play('v:0', { enter: false }), s = w.st; run(w, 3, {}); const e = w.wing, q = e.wing; hit(e); run(w, 300, {}); const o0 = q.out; Object.assign(s, { told: '89BA', conv: 'v', pages: [], msg: 'うわっ', msgT: 2, msgL: 2 }); run(w, 60, {}); const o1 = q.out; run(w, 120, {});
  ok('ハーマン：' + name, e.who.name === 'ハーマン' && o0 === at && o1 === at && q.out === (at || 'home') && !e.man && q.hp > 0 && !WG.muster(w.carry.wing, 'V2').harman, [o0, o1, q.out].join('／')); }
// 段差の多い面：自機が跳んで上がり、すり抜ける足場から降りても、通った道をたどって来る
{ const w = play('v:0', { enter: false }); w.enemies = []; run(w, 3, {}); const X = x => w.st.X(x), PLT = require('../src/stage1boss.js'), Y = PLT.Y, go = [[1560, 388], [1800, 388], [1975, 448], [2100, 388], [2230, 388], [2420, 488], [2700, 488]]; let i = 0, far = 0;
  run(w, 60 * 110, q => { const m = q.m, on = m.feet.some(f => f.st !== 'AIR'), g = go[i], near = Math.abs(X(g[0]) - m.x) < 2; m.fuel = 1; q.enemies = q.enemies.filter(e => e.ally); if (near && on && Math.abs(m.y - 3.5 - Y(g[1])) < 7 && i < go.length - 1) i++; return S.chaseWay(m, [0, 0], [X(g[0]), near ? Y(g[1]) - 1 : Y(Math.min(g[1], i ? go[i - 1][1] : g[1])) + 6]); }, q => { far = Math.max(far, gap(q)); });
  ok('段差を越えて付いてくる', i === go.length - 1 && gap(w) < R.far && Math.abs(w.wing.w.m.y - w.m.y) < 4, '着いた所 ' + i + '、終わりの間 ' + gap(w).toFixed(1) + ' m、一番離れた時 ' + far.toFixed(1) + ' m'); }
{ const w = play('g:2-7', { enter: false }); sow(w, 977); frame(w, {}); calm(w); A.placeBody(w.m, w.st.X(1400), A.groundAt(w.st.X(1400), w.st.Y(440))); let f = 0; const near = () => gap(w) < R.back + 2 * R.near && A.planted(w.wing.w.m) && Math.abs(A.footAt(w.wing.w.m) - A.footAt(w.m)) < 4; for (; f < 1500 && !near(); f++) { w.m.hp = w.m.hpMax; frame(w, {}); }
  ok('高さ 14 m の段を越えて、付いてくる', near(), f + ' f　' + WG.status(w)); }
process.exitCode = bad;
