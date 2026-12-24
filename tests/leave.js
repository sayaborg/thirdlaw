// 倒されずに消える物の、消える所と時間（検証 353。試作 380）。node tests/leave.js
const S = require('../src/sim.js'), L1 = require('../src/leynos1.js'), LS = require('../src/leynos.js'), VM = require('../src/vmove.js'), { play, frame, put } = require('./world.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
// 1. 範囲の表 away（画面の px）：3 作品の原作の箱。ヴァルケンの箱 BOX9660（面の係が種類ごとに引く表）とも同じ
{ const box = g => { const u = S.GAME_U[g], [a, b, d] = u.away; return [u.ow / 2 - a, u.ow / 2 + a, u.oh / 2 + d - b, u.oh / 2 + d + b]; };
  say(box('v').join() === VM.BOX9660.join() && box('l').join() === '-48,368,-288,464', '居られる範囲：ヴァルケン ' + box('v').join('・') + '、レイノス ' + box('l').join('・')); }
// 2. 浮く敵・跳ねる敵：128 f ごとに向きを決め、768 f で右へ退いて、画面の右の外（横 368）で消える。向きのくじで 768 f より前に範囲の外へ出る物が多いので、画面のまん中を通った時に数え pt を 768 にして、退く所だけを見る（設計の見直し 162。前は 768 f まで残る 1 機が出るのを待っていて、出るまでの運しだいだった）。左へ動いている所から向きを替えるので、退く長さは原作で見た物（901 − 768・1038 − 768 f。向きが違う）とは比べず、1500 f のうちに出ることだけを見る
for (const [st, type, at] of [['l:4b', 'lyfloat', 1000], ['l:5', 'lyhop', 1500]]) { const w = play(st), s = w.st; w.ghost = 1; put(w, s.X(at), S.groundAt(s.X(at), s.Y(300)) + 5); /* 地図の中ほどで見る */ let e = null, t = 0, x = 0, y = 0, end = 0;
  for (let f = 0; f < 60 * 120 && !end; f++) { w.m.hp = w.m.hpMax; s.rate = e ? 0 : 60000; if (e) e.hp = e.hp0;   /* 味方の弾で倒れると、消える所を測れない */ frame(w, {});
    if (!e) { e = w.enemies.find(q => q.type === type && q.hp > 0 && Math.abs(s.mx(q.x) - s.camL - 160) < 20); if (e) { [e, e.plan].find(q => q && q.pt).pt = 768; t = f; } w.enemies = w.enemies.filter(q => q === e || q.type === type || !q.ly || q.keep || q.fix || q.ally); continue; }
    if (e.hp > 0) { const a = e.plan || e; x = s.mx(a.x) - s.camL; y = s.my(a.y) - s.camT; } else end = f - t; }
  say(end > 0 && end < 1500 && x > 355, st + ' の ' + type + '：退き始めて ' + end + ' f で、画面の横 ' + x.toFixed(0) + '・縦 ' + y.toFixed(0) + ' で消えた（原作 横 369）'); }
// 3. 飛ぶ敵：地図の左の端（6a の始め）を通りこして、画面の横 −48 で消える
{ const w = play('l:6a'), s = w.st; w.ghost = 1; s.rate = 0; let e = null, x = null, boom = 0; for (let i = 0; i < 5; i++) frame(w, {}); s.rate = 0; e = L1.kit.spawn(w, s, 'fly'); e.y = s.Y(s.camT + 20);
  for (let f = 0; f < 400 && e.hp > 0; f++) { w.m.hp = w.m.hpMax; s.rate = 0; x = s.mx(e.x) - s.camL; frame(w, {}); if (w.m.ev.some(q => q[0] === 'boom')) boom = 1; }
  say(e.hp <= 0 && x < -44 && x > -52, '6a の飛ぶ敵：画面の横 ' + x.toFixed(0) + ' で消えた（原作 −50。地図の左の端は画面の横 ' + (-s.camL).toFixed(0) + '）'); }
// 4. ヴァルケン場面 12 の落とされる機体：画面の外へ出ると消えて戻らない
{ const w = play('v:12', { enter: false }), s = w.st, T = new Map(), G = []; w.ghost = 1;
  for (let f = 0; f < 60 * 60 && !s.next; f++) { w.m.hp = w.m.hpMax; frame(w, { mx: 1 }); for (const e of s.act) if (e.once && e.pset === 'v104') T.set(e, s.mx(e.x) - s.camL); for (const [e, x] of T) if (e.hp <= 0) { G.push(x); T.delete(e); } }
  say(G.length > 0 && G.every(x => x < -40 || x > 296), '場面 12 の落とされた機体：消えた ' + G.length + ' 機の画面の横 ' + G.map(x => x.toFixed(0)).join('・') + '（原作 −48・303 の外）、残り ' + T.size); }
// 5. 跳ねて飛ぶ敵と飛ぶ味方は、折り返して画面に長く居る（検証 630.2。原作 1038・1033 f。設計の見直し 166）：撃たれず、自機は動かない。種 4 つの全部の機体の中央の値で見る。前は 250 f ほどで反対側へ抜けていた
for (const type of ['lyhop', 'lyflyally']) { const L = []; for (let z = 1; z <= 4; z++) { const w = play('l:5', { enter: false }), s = w.st, born = new Map(); s.seed = z * 7919; if (s.luck) s.luck.seed = z * 7919; if (s.wait) put(w, s.wait.x, w.m.y);
    for (let f = 0; f < 3600; f++) { w.m.hp = w.m.hpMax; frame(w, {}); for (const e of w.enemies) if (e.type === type && e.hp > 0) { if (!born.has(e)) born.set(e, f); e.hp = Math.max(e.hp, e.hp0 || 0); }
      for (const [e, b] of born) if (!w.enemies.includes(e) || e.gone) { born.delete(e); L.push(f - b); } } }
  L.sort((a, b) => a - b); const mid = L[L.length >> 1]; say(L.length >= 2 && mid > 700, '5 面目の ' + type + '：' + L.length + ' 機、居た長さの中央 ' + mid + ' f'); }
