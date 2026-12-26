// レイノス2 の弾が当たった火花（試作 539）、敵の銃口の光と体に付く点（試作 540）：弾が持つ絵の名前が全部ある。地形では絵の右が面の中を向き、体では弾の向き。火花の無い弾は空の名前を渡す（ほかの作品の火花で代えない）
const S = require('../src/sim.js'), { play, GM } = require('./world.js'), D = require('../src/data.js'); let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
if (!D.VSCENES) process.exit(0);
const art = require('../assets/original/art.json'), miss = new Set(), n = { me: 0, foe: 0 }, see = fx => (fx || []).forEach(k => { if (k && !art['vx_shot_' + k + '_rot']) miss.add(k); });
for (const q of Object.values(S.L2WPN)) if (q.fx) { n.me++; see(q.fx); }
{ const src = require('fs').readFileSync(__dirname + '/../src/l2scene.js', 'utf8').match(/const L2SPK = (\[.*?\]), L2SPKN = '(\d+)'/), T = eval(src[1]); T.forEach(q => see(q.slice(0, 2))); n.foe = src[2].length; if ([...src[2]].some(k => !T[k])) miss.add('番号'); }
say(!miss.size && n.me && n.foe, '火花のある自機の武器 ' + n.me + '、敵の弾の記録 ' + n.foe + [...miss].map(k => ' 絵が無い ' + k).join(''));
const w = play('l2:4', { enter: false }), m = w.m; w.ghost = 1; w.enemies.length = 0;
const shoot = q => { w.shots.length = 0; w.shots.push({ life: 1, dmg: 0, ...q }); for (let k = 0; k < 480; k++) { GM.tick(w, {}); w.enemies.length = 0; const e = m.ev.find(e => e[0] === 'spark' || e[0] === 'hit'); if (e) return e; } return []; };
const g = shoot({ x: m.x + 20, y: m.y + 3, vx: 10, vy: -20, own: 1, fx: ['l2hs', 'l2ha'] });
say(g[4] && g[4].art === 'l2ha' && g[4].own && g[4].v[1] < 0 && Math.abs(g[4].v[0]) < Math.abs(g[4].v[1]), '床に当たった弾：' + JSON.stringify(g.slice(3)));
const b = shoot({ x: m.x + 10, y: m.y, vx: -30, vy: 0, fx: ['l2hr', 'l2hr'] });
say(b[0] === 'hit' && b[4] && b[4].art === 'l2hr' && b[4].v[0] < 0, '体に当たった弾：' + b[0] + ' ' + JSON.stringify(b[4]));
const z = shoot({ x: m.x + 10, y: m.y, vx: -30, vy: 0, fx: ['', ''] }); say(z[4] && z[4].art === '', '火花の無い弾：' + JSON.stringify(z[4]));
// 敵と味方の銃口の光（試作 540・621）：表 L2LIT の絵がある。敵が撃った弾の出た所に出来事 pic が出る
{ const src = require('fs').readFileSync(__dirname + '/../src/l2scene.js', 'utf8').match(/const L2LIT = (\{.*?\});/), T = eval('(' + src[1] + ')'), no = Object.values(T).filter(q => !art['vx_shot_' + q[0] + '_rot']);
  let n = 0, at = 0; for (let q = 0; q < 8 && !(n >= 5 && at >= n - 1); q++) {   // くじの種を替えて 8 回まで：近くの物へ出た f に当たって消える弾が多い回がある
  const w = play('l2:1', { enter: false }), m = w.m; w.st.seed += q * 97; w.ghost = 1; n = at = 0; for (let k = 0; k < 240 * 60 && n < 5; k++) { GM.tick(w, { mx: n ? 0 : 1 });   /* 1 つ目の光を見たら止まる：離れると弾は画面の外で消える */ for (const e of m.ev) if (e[0] === 'pic' && /^l2f/.test(e[3]) && !(e[4] && e[4].own)) { n++; at += w.shots.some(s => !s.own && Math.hypot(s.x - e[1], s.y - e[2]) < 1); } } }
  say(!no.length && n >= 5 && at >= n - 1 /* 出た f に物へ当たって消える弾がある */, '光る敵・味方の銃 ' + Object.keys(T).length + ' 種類。任務 1 で見た光 ' + n + '、弾の出た所 ' + at); }
// 体に付く点（検証 496。試作 540）：立っている自機の、足もとの中心から [前, 上] px
{ const w = play('l2:1', { enter: false }), m = w.m, up = m.P.hStand - m.P.hip[1], px = q => { const b = S.onBody(m.P, q); return [b[0] / S.gameUnits('l2').px, (b[1] + up) / S.gameUnits('l2').px]; };
  const T = [[[-3, 34], [-1.4, 34]], [[26, 32], [27.6, 32]], [[10, 16], [11.6, 16]], [[0, 53], [1.6, 53]]], bad = T.filter(([a, b]) => px(a).some((v, i) => Math.abs(v - b[i]) > 0.2));
  say(!bad.length, '体に付く点：誘導弾 ' + px([-3, 34]).map(v => v.toFixed(1)) + '、盾の角 ' + px([26, 32]).map(v => v.toFixed(1)) + '・' + px([10, 16]).map(v => v.toFixed(1)) + '、浮く砲 ' + px([0, 53]).map(v => v.toFixed(1))); }
// 割れた岩のかけら（検証 506。試作 552）：1 つ、岩の大きさの絵で、4 枚を 29 f ずつ送りながら煙を引く
{ const w = play('l2:2', { enter: false }), m = w.m, P = S.gameUnits('l2').px, got = []; w.ghost = 1; for (const [sz, y] of [[0, 90], [5, 110], [6, 130]]) { w.loose.length = 0; const e = { type: 'l2fly', ext: 1, h: 'r7', par: sz, sz, vart: 'l2_rock', face: 1, hp: 0, x: m.x + 20 * P, y: m.y + y * P, vx: -1, vy: 0, om: 0, th: 0, k7: 100, age: 0 }; w.st.act.push(e); w.enemies.push(e); for (let k = 0; k < 8 && !w.loose.length; k++) GM.tick(w, {}); const c = w.loose.filter(o => /^l2rockchip/.test(o.pic)); got.push([c.length, c[0] && c[0].pic.slice(-1), c[0] && c[0].tail, c[0] && Math.round(c[0].life * 60 / 29)].join(' ')); }
  say(got.join() === '1 7 l2trail 4,1 5 l2trail 4,1 6 l2trail 4', '割れた岩のかけら（数・絵の組・煙・枚数）' + got.join('／')); }
process.exit(ok ? 0 : 1);
