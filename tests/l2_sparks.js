// レイノス2 の弾が当たった火花（試作 539）：弾が持つ絵の名前が全部ある。地形では絵の右が面の中を向き、体では弾の向き。火花の無い弾は空の名前を渡す（ほかの作品の火花で代えない）
const S = require('../src/sim.js'), { play, GM } = require('./world.js'), D = require('../src/data.js'); let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
if (!D.VSCENES) process.exit(0);
const art = require('../assets/original/art.json'), miss = new Set(), n = { me: 0, foe: 0 }, see = fx => (fx || []).forEach(k => { if (k && !art['vx_shot_' + k + '_rot']) miss.add(k); });
for (const q of Object.values(S.L2WPN)) if (q.fx) { n.me++; see(q.fx); }
{ const src = require('fs').readFileSync(__dirname + '/../src/l2scene.js', 'utf8').match(/const L2SPK = (\[.*?\]), L2SPKN = '(\d+)'/), T = eval(src[1]); T.forEach(see); n.foe = src[2].length; if ([...src[2]].some(k => !T[k])) miss.add('番号'); }
say(!miss.size && n.me && n.foe, '火花のある自機の武器 ' + n.me + '、敵の弾の記録 ' + n.foe + [...miss].map(k => ' 絵が無い ' + k).join(''));
const w = play('l2:4', { enter: false }), m = w.m; w.ghost = 1; w.enemies.length = 0;
const shoot = q => { w.shots.length = 0; w.shots.push({ life: 1, dmg: 0, ...q }); for (let k = 0; k < 480; k++) { GM.tick(w, {}); w.enemies.length = 0; const e = m.ev.find(e => e[0] === 'spark' || e[0] === 'hit'); if (e) return e; } return []; };
const g = shoot({ x: m.x + 20, y: m.y + 3, vx: 10, vy: -20, own: 1, fx: ['l2hs', 'l2ha'] });
say(g[4] && g[4].art === 'l2ha' && g[4].own && g[4].v[1] < 0 && Math.abs(g[4].v[0]) < Math.abs(g[4].v[1]), '床に当たった弾：' + JSON.stringify(g.slice(3)));
const b = shoot({ x: m.x + 10, y: m.y, vx: -30, vy: 0, fx: ['l2hr', 'l2hr'] });
say(b[0] === 'hit' && b[4] && b[4].art === 'l2hr' && b[4].v[0] < 0, '体に当たった弾：' + b[0] + ' ' + JSON.stringify(b[4]));
const z = shoot({ x: m.x + 10, y: m.y, vx: -30, vy: 0, fx: ['', ''] }); say(z[4] && z[4].art === '', '火花の無い弾：' + JSON.stringify(z[4]));
process.exit(ok ? 0 : 1);
