// 倒されずに消える物の、消える所と時間（検証 353。試作 380）。node tests/leave.js
const S = require('../src/sim.js'), L1 = require('../src/leynos1.js'), LS = require('../src/leynos.js'), VM = require('../src/vmove.js'), { sow, play, frame, put } = require('./world.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
// 1. 範囲の表 away（画面の px）：3 作品の原作の箱。ヴァルケンの箱 BOX9660（面の係が種類ごとに引く表）とも同じ
{ const box = g => { const u = S.GAME_U[g], [a, b, d] = u.away; return [u.ow / 2 - a, u.ow / 2 + a, u.oh / 2 + d - b, u.oh / 2 + d + b]; };
  say(box('v').join() === VM.BOX9660.join() && box('l').join() === '-48,368,-288,464', '居られる範囲：ヴァルケン ' + box('v').join('・') + '、レイノス ' + box('l').join('・')); }
// 2. 浮く敵・跳ねる敵：128 f ごとに向きを決め、768 f で右へ退いて、画面の右の外（横 368）で消える。768 f より前に、向きのくじで範囲の外へ出た物は、次の 1 機を見る。退くのにかかる長さは跳ねる所しだいで、くじを変えた 10 通りで 907〜1997 f なので、2068 f まで許す（設計の見直し 139）（〔訂正 試作 471〕前は最初の 1 機だけを見ていた）
for (const [st, type, was, at] of [['l:4b', 'lyfloat', 901, 1000], ['l:5', 'lyhop', 1038, 1500]]) { const w = play(st), s = w.st, R = []; w.ghost = 1; if (at) put(w, s.X(at), S.groundAt(s.X(at), s.Y(300)) + 5); /* 地図の中ほどで見る（始めの左の端では、浮く敵が最初の向きのくじの前に左へ出る） */ const T = new Map();
  for (let f = 0; f < 60 * 600 && !(R.length && R[R.length - 1][0] > 768); f++) { w.m.hp = w.m.hpMax; if (f % 6000 === 5999) sow(w, f); /* 同じ道ばかりをたどらないように */ s.rate = T.size ? 0 : 60000; for (const e of T.keys()) e.hp = e.hp0;   /* 味方の弾で倒れると、消える所を測れない */ frame(w, {}); for (const e of w.enemies) if (e.type === type && !T.has(e) && !T.size) T.set(e, { f });
    if (!T.size) { w.enemies = w.enemies.filter(e => !e.ly || e.keep || e.fix || e.ally); continue; }
    for (const [e, q] of T) { if (e.hp > 0) { const a = e.plan || e; q.x = s.mx(a.x) - s.camL; q.y = s.my(a.y) - s.camT; q.pd = q.pd || []; if (q.pd[q.pd.length - 1] !== e.pd && e.pd) q.pd.push(e.pd); } else { R.push([f - q.f, q.x, q.y]); T.delete(e); } } }
  const r = R[R.length - 1], early = R.slice(0, -1); say(r && r[0] > 768 && r[0] < 768 + 1300 && r[1] > 355 && early.every(q => q[1] < -40 || q[1] > 355 || q[2] < -280 || q[2] > 455), st + ' の ' + type + '：' + (r ? r[0] + ' f に画面の横 ' + r[1].toFixed(0) + '・縦 ' + r[2].toFixed(0) : '残った') + ' で消えた（原作 ' + was + ' f・横 369）' + (early.length ? '。その前に、退く前に範囲の外へ出た物 ' + early.length : '')); }
// 3. 飛ぶ敵：地図の左の端（6a の始め）を通りこして、画面の横 −48 で消える
{ const w = play('l:6a'), s = w.st; w.ghost = 1; s.rate = 0; let e = null, x = null, boom = 0; for (let i = 0; i < 5; i++) frame(w, {}); s.rate = 0; e = L1.kit.spawn(w, s, 'fly'); e.y = s.Y(s.camT + 20);
  for (let f = 0; f < 400 && e.hp > 0; f++) { w.m.hp = w.m.hpMax; s.rate = 0; x = s.mx(e.x) - s.camL; frame(w, {}); if (w.m.ev.some(q => q[0] === 'boom')) boom = 1; }
  say(e.hp <= 0 && x < -44 && x > -52, '6a の飛ぶ敵：画面の横 ' + x.toFixed(0) + ' で消えた（原作 −50。地図の左の端は画面の横 ' + (-s.camL).toFixed(0) + '）'); }
// 4. ヴァルケン場面 12 の落とされる機体：画面の外へ出ると消えて戻らない
{ const w = play('v:12', { enter: false }), s = w.st, T = new Map(), G = []; w.ghost = 1;
  for (let f = 0; f < 60 * 60 && !s.next; f++) { w.m.hp = w.m.hpMax; frame(w, { mx: 1 }); for (const e of s.act) if (e.once && e.pset === 'v104') T.set(e, s.mx(e.x) - s.camL); for (const [e, x] of T) if (e.hp <= 0) { G.push(x); T.delete(e); } }
  say(G.length > 0 && G.every(x => x < -40 || x > 296), '場面 12 の落とされた機体：消えた ' + G.length + ' 機の画面の横 ' + G.map(x => x.toFixed(0)).join('・') + '（原作 −48・303 の外）、残り ' + T.size); }
