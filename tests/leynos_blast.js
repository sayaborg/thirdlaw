// レイノスの爆発の傷（検証 322・323。試作 359）：爆発はだれが起こした物でも、自機・味方・敵の順に見て、点を箱に含む最初の 1 つから 1 引く。node tests/leynos_blast.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.LY_PX; let bad = 0;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) { bad++; process.exitCode = 1; } };
const mk = (ph = 0) => { const w = play('t:flat'), m = w.m; w.enemies.length = 0; m.wv = S.leynosArms([1]); S.setGame(w, 'l'); S.fullHp(w, 1000); for (let f = 0; f < 60 || S.clockOf(w) % 16 !== ph; f++) frame(w, { mx: 0, aimX: m.x + 50, aimY: m.y }); return { w, m, lost: () => Math.round((m.hpMax - m.hp) / w.dmgJ * 100) / 100 }; };
const foe = (w, x, y, o = {}) => { const e = Object.assign({ type: 'fly', ext: 1, hp: 50, hp0: 50, hb: S.pxBoxes([12 * PX, 12 * PX], 1), x, y, ly: 1 }, o); w.enemies.push(e); return e; };
const go = (w, n, f) => { for (let i = 0; i < n; i++) { frame(w, { mx: 0, aimX: w.m.x + 50, aimY: w.m.y }); if (f) f(i); } };
{ // 倒した敵の爆発：自機に重なれば自機から、離れていれば隣の敵から
  const kill = (d, near) => { let out = [], n = 0; for (let k = 0; k < 12; k++) { const { w, m, lost } = mk(k), e = foe(w, m.x + d * PX, m.y, { hp: 0 }), q = near ? foe(w, m.x + d * PX, m.y) : null; w.seed = k * 7919 + 1; S.felled(w, e); go(w, 60); out.push([lost(), q ? Math.round(50 - q.hp) : 0]); n = Math.max(n, w.blasts.length); } const g = i => [Math.min(...out.map(o => o[i])), Math.max(...out.map(o => o[i]))].join('〜'); return { me: g(0), foe: g(1), left: n }; };
  const a = kill(0), b = kill(120, 1), c = kill(0, 1); say(+a.me.split('〜')[1] >= 1 && b.me === '0〜0' && +b.foe.split('〜')[0] >= 1 && +c.me.split('〜')[1] >= 1 && a.left === 0, '倒した敵の爆発：重なっていた自機の減り ' + a.me + '（原作の実測 1〜2）、120 px 先では自機 ' + b.me + '・隣の敵 ' + b.foe + '、60 f 後に残る爆発 ' + a.left); }
{ // 敵の弾：砲弾（ly1、威力 3）は当たって 3、爆発で 0〜2。山なりの砲弾（[null, lyw1]、威力 5）は当たって 5 だけ
  const hit = (bl, dmg) => { const r = []; for (let k = 0; k < 16; k++) { const { w, m, lost } = mk(k); w.shots.push({ x: m.x + 30 * PX, y: m.y, vx: -2 * 60 * PX, vy: 0, life: 3, own: 0, big: 0, dmg, bl }); go(w, 70); r.push(lost()); } return [Math.min(...r), Math.max(...r)]; };
  const a = hit('ly1', 3), b = hit([null, 'lyw1'], 5), c = hit(undefined, 1); say(a[0] >= 3 && a[1] <= 5 && a[1] > 3 && b.join() === '5,5' && c.join() === '1,1', '敵の弾の合わせた減り：砲弾 ' + a.join('〜') + '（原作の実測 5）、山なりの砲弾 ' + b.join('〜') + '（5）、ふつうの弾 ' + c.join('〜')); }
{ // 落ちる物・機雷・番人の倒れた爆発
  const at = (row, dx = 0) => { const r = []; for (let k = 0; k < 16; k++) { const { w, m, lost } = mk(k); S.blastAdd(w, row, m.x + dx * PX, m.y); go(w, 60); r.push(lost()); } return [Math.min(...r), Math.max(...r)]; };
  const rock = at('lyrock'), mine = at('ly3'), far = at('ly9', 200); say(rock.join() === '4,4' && mine[1] >= 1 && mine[1] <= 6 && far.join() === '0,0', '動かずに中心にいた時：落ちる物の爆発 ' + rock.join('〜') + '（原作 4）、機雷・番人の爆発 1 組 ' + mine.join('〜') + '（機雷の実測 1〜2）、離れた番人の爆発 ' + far.join('〜')); }
{ // 味方にも当たる。順は自機 → 味方 → 敵。箱は縦に長くする（爆発は地形を見ずに落ちるので、短いと途中で箱から出る。検証 574.1）
  const { w, m } = mk(), a = foe(w, m.x + 200 * PX, m.y, { ally: 1, hb: S.pxBoxes([40 * PX, 120 * PX], 1) }), b = foe(w, m.x + 200 * PX, m.y, { hb: S.pxBoxes([40 * PX, 120 * PX], 1) }); S.blastAdd(w, 'ly8', a.x, a.y); go(w, 50); say(a.hp === 46 && b.hp === 50, '重なった味方と敵：味方 ' + a.hp + '・敵 ' + b.hp + '（50 から。味方だけが減る）'); }
{ // 火の付いた破片：8 回に 1 回。20 f の間 4 f ごとに爆発を残す
  const { w, m } = mk(); let n = 0; for (let i = 0; i < 4000; i++) { w.blasts.length = 0; S.blastAdd(w, 'lyd', 0, 0); if (w.blasts.some(b => b.B.drop)) n++; } w.blasts.length = 0; S.blastAdd(w, 'ember', m.x + 300 * PX, m.y + 60 * PX); w.blasts[0].vx = 2; const all = new Set(); go(w, 30, () => w.blasts.forEach(b => b.B.drop || all.add(b))); say(Math.abs(n / 4000 - 1 / 8) < 0.02 && all.size === 5, '火の付いた破片：' + (n / 40).toFixed(1) + '%（原作 12.5%）、残した爆発 ' + all.size + ' つ（原作 5）'); }
{ // ヴァルケンとレイノス2 では絵だけ
  const r = ['v', 'l2'].map(g => { const { w } = mk(); S.setGame(w, g); const e = foe(w, w.m.x, w.m.y, { hp: 0 }); S.felled(w, e); return w.blasts.length + ':' + w.blasts.filter(b => b.B.every).length; }); say(r.join() === '1:0,1:0', 'ヴァルケン・レイノス2 の倒した敵の爆発は絵だけ（組の数:そのうち傷のある物）：' + r.join('・')); }
{ // 倒れた時の形と、残骸の終わり（検証 519.1。試作 567）。雲の数は原作の数
  const L1 = require('../src/leynos1.js').kit, n = row => { const { w, m } = mk(); w.blasts.length = 0; w.seed = 4; S.blastAdd(w, row, m.x, m.y); return w.blasts.length; };
  const nine = (() => { const { w } = mk(); w.blasts.length = 0; S.blastAdd(w, 'ly9', 0, 0); return [...new Set(w.blasts.map(b => Math.round(b.x / PX) + ',' + Math.round(b.y / PX)))].join(' '); })();
  const wreck = (q, high) => { const { w, m } = mk(); w.blasts.length = 0; w.enemies.length = 0; const y = m.y + high * PX, e = foe(w, m.x + 100 * PX, y, { hp: 0 }); w.enemies.length = 0; S.wreckOf(w, e, 0, 0, q); let f = 0, c = 0; go(w, 240, () => { if (!c) { if (w.blasts.length) c = w.blasts.length; else f++; } }); return [c, f]; };
  const air = wreck({ burst: 'ly3', life: 0.5 }, 3000), ground = wreck({ burst: 'ly9' }, 20);
  say(n(['lyd', 'ly9']) === 12 && n(['lyd', 'ly3']) === 6 && nine === '50,0 -50,-8 0,8' && air[0] === 3 && Math.abs(air[1] - 30) <= 1 && ground[0] === 9 && L1.wreckL(48).life > 0.8, '雲の数：横切る艦 ' + n(['lyd', 'ly9']) + '（原作 12）、破片を出す物 ' + n(['lyd', 'ly3']) + '（6）、大きい爆発の 3 か所 ' + nine + '、残骸は宙で命が尽きて ' + air[0] + ' つ（' + air[1] + ' f）、地面で ' + ground[0] + ' つ'); }
console.log(bad ? 'NG' : 'ok');
