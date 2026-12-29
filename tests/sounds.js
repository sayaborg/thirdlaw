// 音の番号と曲（検証 401 章。試作 439）：武器ごとに撃って、出る音の番号を原作の測った表と比べる。番号と曲の名前のファイルがそろっているかも見る。node tests/sounds.js
const S = require('../src/sim.js'), fs = require('fs'), path = require('path'), { play, frame, GM, put, sow } = require('./world.js'), PER = Math.round(1 / 60 / GM.DT);
const say = (ok, t) => { console.log((ok ? '✓ ' : '✗ ') + t); if (!ok) process.exitCode = 1; };
const used = { v: new Set(), l: new Set(), l2: new Set() }, root = path.join(__dirname, '..', 'assets', 'original', 'sound');
// 音の名前「作品:番号」（武器と爆発の音。作品の無い番号は面の作品の音）から番号だけにする。作品が g でなければ、そのまま残して違いに出す
const bare = (g, n) => (n.startsWith(g + ':') ? n.slice(g.length + 1) : n);
// 撃つ：press f だけ押し、n f のあいだに出た音 [f, 番号] と、鳴り続けた音 hum
const shoot = (stage, arms, press, n = 60, set) => { const w = play(stage, { enter: false }), m = w.m, g = w.game; w.ghost = 1; w.enemies.length = 0; if (w.st && w.st.todo) w.st.todo.forEach(t => { t.done = 1; }); m.wv = arms(m.wv) || m.wv; if (set) set(w); const out = []; let hum = '';
  for (let f = 0; f < n; f++) for (let k = 0; k < PER; k++) { GM.tick(w, { fire: f < press, mx: 0, aimX: m.x + 50, aimY: m.y }); for (const e of m.ev) { const n = e[0] === 'se' ? e[1] : set && e[0] === 'boom' ? e[6] : '', [from, id] = GM.seOf(g, n || ''); if (n) { out.push([f, bare(g, n)]); used[from].add(id); } } hum = S.kitOf(m).hum && S.kitOf(m).hum(m.wv) || hum; }
  if (hum) used[g].add(hum); return { ids: [...new Set(out.map(q => q[1]))].join('・'), at: out.map(q => q[0]), hum }; };
{ const want = ['40', '23', '1b', '13', '19'], got = want.map((_, k) => shoot('v:3', a => { a.lv = a.lv.map(() => 1); a.cur = a.use = k; }, 30));
  say(got.every((r, k) => r.ids === want[k]) && got[1].hum === '3d' && got[2].at.length <= 2, 'ヴァルケン：' + got.map((r, k) => S.VWPN.name[k] + ' ' + r.ids + (r.hum ? '（光る間 ' + r.hum + '）' : '')).join('、')); }
// レイノス2 の PUNCH の音は、押してから 0 f 目（番号 2。拳は 13 f 目）と 4 f 目（PUNCH_1〜4。拳はすぐ出る。実測：romtools/scratch/verify/l2weaponsnd.py）
{ const nm = ['PUNCH', 'PUNCH_1', 'PUNCH_2', 'PUNCH_3', 'PUNCH_4'], got = nm.map(k => shoot('l2:1', () => S.l2Arms([k]), 30, 30).at.join('・'));
  say(got.join() === '0,4,4,4,4', 'レイノス2 の PUNCH の音が出る f：' + nm.map((k, i) => k + ' ' + got[i]).join('、')); }
// PUNCH の当たった音 36 は、拳が敵か地形に当たった時だけ（検証 549.1）
{ const PX = S.PXM, hit = (set = () => {}) => shoot('t:zerog', () => { const a = S.valkenArms(); a.cur = a.use = 3; return a; }, 30, 30, set).ids, at = w => S.frame(w.m).sho;
  const got = [hit(), hit(w => S.setSolids([[w.m.x + 30 * PX, w.m.x + 145 * PX, w.m.y + 300 * PX, w.m.y - 300 * PX]])), hit(w => w.enemies.push({ type: 'fly', ext: 1, hp: 1e6, hp0: 1e6, hb: S.pxBoxes([16 * PX, 40 * PX], 1), x: at(w)[0] + 40 * PX, y: at(w)[1], ly: 1 }))];
  say(got.join() === '13,13・36,13・36', 'PUNCH の音：空振り ' + got[0] + '、壁 ' + got[1] + '、敵 ' + got[2]); }
{ const want = [, '01', '01', '01', '01', '04', '04', '04', '04', '04', '04', '09', '09', '04', '04'], got = want.map((_, id) => shoot('l:1', () => S.leynosArms([id]), 30));
  say(want.every((v, k) => got[k].ids === v), 'レイノス：' + want.map((_, k) => S.LWPN.name[k] + ' ' + got[k].ids).filter(Boolean).join('、')); }
{ const want = { 'MG-100': '90', 'GG-5714': '89', 'SG-V20': '8f', 'ASR-15': '8e', 'PR-AT2': '8d', 'NPM-310': '8c', 'GL-3B': '8b', PUNCH: '83', PUNCH_1: 'a4', 'MSL.45-A': '8a' }, got = {}; for (const nm in want) got[nm] = shoot('l2:1', () => S.l2Arms([nm]), 30).ids; const la = shoot('l2:1', () => S.l2Arms(['L-10000']), 60);
  say(Object.keys(want).every(k => got[k] === want[k]) && la.hum === '74' && !la.ids, 'レイノス2：' + Object.entries(got).map(q => q[0] + ' ' + (q[1] || '無し')).join('、') + '、L-10000 は光る間 ' + la.hum); }
// 別の作品の面で使っても、武器の作品の音が鳴る：4 作品の武器を、4 作品の面で撃つ。盾を構えた音などの出来事 ev も一式の作品
{ const ARM = { 'v:40': S.valkenArms, 'l:01': () => S.leynosArms([1]), 'l2:90': () => S.l2Arms(['MG-100']), 'g:19': () => S.ghArms(['vg1']) }, at = ['v:3', 'l:1', 'l2:1', 'g:1-1'].filter(n => GM.STAGES[n]), bad = [];
  for (const n of at) for (const id in ARM) { const w = play(n, { enter: false }), m = w.m, got = new Set(); w.ghost = 1; w.enemies.length = 0; m.wv = ARM[id](); m.ev.length = 0; for (let f = 0; f < 20; f++) for (let k = 0; k < PER; k++) { GM.tick(w, { fire: f < 4, aimX: m.x + 50, aimY: m.y }); for (const e of m.ev) if (e[0] === 'se' && e[1].includes(':')) got.add(e[1]); }
    if (!got.has(id) || [...got].some(q => GM.seOf('', q)[0] !== GM.seOf('', id)[0])) bad.push(n + ' の ' + id + ' は ' + ([...got].join('・') || '無し')); }
  // バズーカの弾が敵に当たると、爆発の音 13（$76EC）
  const bz = shoot('l:1', () => S.leynosArms([7]), 3, 60, w => { const P = S.gameUnits('l').px; w.enemies.push({ type: 'fly', ext: 1, hp: 1e6, hp0: 1e6, hb: S.pxBoxes([24 * P, 60 * P], 1), x: w.m.x + 40 * P, y: w.m.y, ly: 1 }); }).ids; if (bz !== '04・13') bad.push('150BZ ' + bz);
  const ev = Object.values(S.KITS).filter(K => K.ev && Object.keys(K.ev).some(k => !['swap', 'lock', 'reload', 'guard', 'lower'].includes(k))); if (ev.length) bad.push('知らない出来事');
  say(!bad.length && at.length === 4, '別の作品の面でも武器の作品の音：' + at.length + ' 面 × ' + Object.keys(ARM).length + ' 作品の武器' + (bad.length ? '：違う ' + bad.join(' ／ ') : '')); }
// 連射の間の撃つ音の間 seGap と、弾が体に当たった音・盾を構えた音（検証 415。試作 453）
{ const gap = nm => { const w = play('l2:1'); w.st.todo.forEach(t => { t.done = 1; }); w.m.wv = S.l2Arms([nm]); const at = [], q = S.L2WPN[nm]; for (let f = 0; f < 90; f++) { w.st.act = []; w.enemies.length = 0; let on = 0; for (let k = 0; k < PER; k++) { GM.tick(w, { fire: true, aimX: w.m.x + 100 * w.m.facing, aimY: w.m.y + 60 }); on += w.m.ev.filter(e => e[0] === 'se' && e[1] === 'l2:' + q.se).length; } for (; on > 0; on--) at.push(f); } at.shift(); return [...new Set(at.slice(1).map((f, i) => f - at[i]))].join('・'); };   /* 始めの 1 回は f の途中で鳴るので、2 回目からの間を見る */
  const got = ['MG-100', 'GG-9044', 'GG-XR1', 'NPM-310', 'G-VIPER'].map(nm => nm + ' ' + gap(nm)); say(got.slice(1).join() === 'GG-9044 5,GG-XR1 5,NPM-310 12,G-VIPER 12', '連射の音の間 f：' + got.join('、') + '（原作 GG の 2 つは 5、火は 12）');
  const w = play('l2:1'), m = w.m, body = I => { let n = 0; for (let k = 0; k < PER; k++) { GM.tick(w, I || {}); n += m.ev.filter(e => e === 'body').length; } return n; }; for (let i = 0; i < 60; i++) { w.st.act = []; w.enemies.length = 0; w.shots.length = 0; body(); }
  const put = o => { w.shots.length = 0; w.shots.push({ vx: 0, vy: 0, life: 1, big: 0, solidFrom: Infinity, age: 0, ...o }); return body(); }, T = { type: 'l2fly', ext: 1, h: 'x', par: 0, hp: 9999, hp0: 9999, hb: S.pxBoxes([20 * S.PXM, 30 * S.PXM], 1), x: m.x + 20, y: m.y, vx: 0, vy: 0, ly: 1, age: 0, pts: 0 }; w.enemies.push(T);
  const me = put({ x: m.x, y: m.y, own: 0, dmg: 1 }), foe = put({ x: T.x, y: T.y, own: 1, wd: 1 }), miss = put({ x: m.x + 10, y: m.y + 5, own: 0, dmg: 1 }); let up = 0; for (let f = 0; f < 10; f++) for (let k = 0; k < PER; k++) { GM.tick(w, { shield: true, aimX: m.x + 100, aimY: m.y }); up += m.ev.filter(e => e === 'guard').length; }
  say(me === 1 && foe === 1 && miss === 0 && up === 1, '弾が体に当たった印：自機 ' + me + '、敵 ' + foe + '、外れ ' + miss + '。盾を構えた印 ' + up + ' 回'); }
// 敵・味方の弾の撃つ音（試作 441。原作のプログラム：ヴァルケン $84 の COP #n、レイノス $FF8088、レイノス2 $06004FFC）。foe：src/ に書いた番号の全部（ファイルがあるかを下で見る）
const read = f => fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'), ids = t => [...t.matchAll(/(?:\bseB?: |seOut\((?:w\.)?m, |null, )'([0-9a-f]{2})'/g)].map(q => q[1]), l2t = read('l2scene');
const foe = { v: ids(['game', 'stage1boss', 'stage2', 'stage3', 'vscene'].map(read).join('\n')).concat('0b', Object.values(S.PACK).map(q => q.se), Object.values(S.VARM).flatMap(r => r.se || [])),   /* 銃の表 VARM と、その既定の音（sim.js の vShot） */ l: [S.GAME_U.l.se, ...ids(['leynos1', 'leynos'].map(read).join('\n'))], l2: [...l2t.slice(l2t.indexOf('const L2B = '), l2t.indexOf('const l2shot')).matchAll(/, '([0-9a-f]{2})'\]/g), ...l2t.matchAll(/'s(?:8|16)', '([0-9a-f]{2})'\]/g)].map(q => q[1]).concat(ids(l2t)) };
const L2MOVE = ['13', '16', '17', '20', '28', '2a', '2f', '30', '37', '41'];   // レイノス2 の、動きで鳴る音（撃つ音と分けて、下の 2 つで見る）
{ const want = { 'v:1': ['61', '0b'], 'v:8': ['61', '4e'], 'v:9': ['09', '02'], 'l:1': ['01', '04'], 'l:3': ['01'], 'l:4c': ['01'], 'l:7b': ['09', '27'], 'l2:1': ['18'], 'l2:3': ['2e'], 'l2:5': ['18', '19'] }, bad = [];   // 面を 40 秒、くじの種 3 通りで進めて、鳴った番号
  for (const k in want) { const got = new Set(); for (const seed of [1000, 1077, 1154]) { const w = play(k, { enter: false }); sow(w, seed); w.ghost = 1; for (let f = 0; f < 2400 * PER; f++) { w.m.hp = w.m.hpMax; GM.tick(w, { mx: 1 }); for (const e of w.m.ev) if (e[0] === 'se') got.add(e[1]); } }
    const g = k.split(':')[0]; for (const id of Object.values(S.GAME_U[g].gait || {}).concat(L2MOVE)) got.delete(id);   // 機体の足まわりの音は下で見る
    if (want[k].some(n => !got.has(n)) || [...got].some(n => !foe[g].includes(n)) || (!want[k].length && got.size)) bad.push(k + ' ' + [...got].join('・')); }
  say(!bad.length && foe.l2.length > 25, '敵の弾の撃つ音：' + Object.entries(foe).map(([g, u]) => g + ' ' + new Set(u).size + ' 種').join('、') + (bad.length ? '：違う面 ' + bad.join(' ／ ') : '')); }
// 撃つ音のほかの、出来事の音（ヴァルケン。試作 444。原作のプログラムの COP #n）：面を進めるか、その出来事を起こして、番号が 1 回鳴るのを見る
{ const heard = (w, n, ev) => { const got = []; for (let f = 0; f < n * PER; f++) { w.m.hp = w.m.hpMax; GM.tick(w, {}); if (ev) ev(w); for (const e of w.m.ev) { const id = e[0] === 'se' ? e[1] : e[0] === 'boom' ? e[6] : ''; if (id) got.push(id); } } return got; }, bad = [], cnt = (g, n) => g.filter(q => q === n).length;
  const see = (nm, g, n, lo, hi) => { const c = cnt(g, n); if (c < lo || c > hi) bad.push(nm + ' ' + n + ' が ' + c + ' 回'); };
  for (const [k, f, n] of [['v:1', 80, 1], ['v:2', 80, 1], ['v:7', 80, 1], ['v:12', 380, 2]]) see(k + ' の打ち出し', heard(play(k), f), '28', n, n);   // 場面 12 は味方と自機
  see('場面 9 の噴射器', heard(play('v:9'), 400), '2f', 1, 1); { const g = heard(play('v:6'), 460); see('母艦が着く', g, '4d', 1, 12); }
  { const w = play('v:4', { enter: false }); w.ghost = 1; for (let k = 0; k < 2 * PER; k++) GM.tick(w, {}); const s = w.st; if (s.boss) { s.boss.ph = 1; s.boss.pt = 384; s.arm.st = 2; s.arm.at = 2; } else bad.push('場面 4 の大型機が居ない'); see('場面 4 の腕', heard(w, 10), '21', 1, 1); }
  { const w = play('v:1', { enter: false }); heard(w, 180); const r = w.enemies.find(e => e.type === 'rock'); if (r) { r.hp = 0; S.felled(w, r); see('岩', heard(w, 3), 'v:29', 1, 1); } else bad.push('岩が居ない'); }
  say(!bad.length, '出来事の音（ヴァルケン）：打ち出し・噴射器・母艦・腕・岩' + (bad.length ? '：' + bad.join(' ／ ') : '')); }
// レイノス・レイノス2 の出来事の音（試作 445）：8c の 2 回目の相手の輪 2a と殴り 2f、6c の大きい機体の打撃 1c、落石の跳ね 10 と割れ 29、任務 6 の大きい敵の腕 17・16
{ const PXL = S.gameUnits('l').px, got = (w, n, ev) => { const g = {}; for (let f = 0; f < n * PER; f++) { w.m.hp = w.m.hpMax; if (ev) ev(w, f); GM.tick(w, {}); for (const e of w.m.ev) if (e[0] === 'se') g[e[1]] = (g[e[1]] || 0) + 1; } return g; }, bad = [], ck = (nm, g, ns) => { for (const n of ns) if (!g[n]) bad.push(nm + ' ' + n); };
  { const w = play('l:8c'), s = w.st, mk = s.mark.rival2, hug = w => { const e = s.rival; if (e) { w.enemies = [e]; put(w, e.x - 20 * PXL, e.y); } }; put(w, s.X(mk[0] + 20), s.Y(mk[1] - 40)); ck('2 回目の相手', got(w, 700, hug), ['2a', '2f']); }
  { const w = play('l:6c', { enter: false }), e = w.st.mech; ck('大きい機体', got(w, 200, w => { e.awake = 1; w.m.x = e.x - 40 * PXL; }), ['1c']); }
  { const w = play('l2:2', { enter: false }), s = w.st; got(w, 5); const e = { type: 'l2fly', ext: 1, h: 'r7', par: 0, sz: 0, hp: 1, x: w.m.x + 200 * S.PXM, y: w.m.y + 40 * S.PXM, vx: 0, vy: 0, om: 0, th: 0, k7: 100, age: 0 }; s.act.push(e); w.enemies.push(e); const a = got(w, 60); e.hp = 0; ck('落石', { ...a, ...got(w, 3) }, ['10', '29']); }
  ck('任務 6 の大きい敵', (() => { const w = play('l2:6', { enter: false }), g = {}; w.ghost = 1; for (let f = 0; f < 3000 * PER && !(g['16'] && g['17']); f++) { w.m.hp = w.m.hpMax; GM.tick(w, { mx: 1 }); for (const e of w.m.ev) if (e[0] === 'se') g[e[1]] = 1; } return g; })(), ['16', '17']);
  say(!bad.length, '出来事の音（レイノス・レイノス2）：輪・殴り・打撃・落石・腕' + (bad.length ? '：鳴らない ' + bad.join(' ／ ') : '')); }
// 命中音と爆発音。降下中は銃口が画面外で弾が消えるため、着地した機体で撃つ。
{ const PX = S.gameUnits('l2').px, bad = [], hear = (nm, want) => {
    const w = play('l2:1', { enter: false }), m = w.m;
    w.st.todo.forEach(t => { t.done = 1; }); w.ghost = 1; w.st.act = []; w.enemies.length = 0;
    m.wv = S.l2Arms([nm]);
    const d = /^PUNCH/.test(nm) ? 40 : 80;
    w.enemies.push({ type: 'fly', ext: 1, hp: 1e6, hp0: 1e6, hb: S.pxBoxes([24 * PX, 60 * PX], 1), x: m.x + d * PX, y: m.y, ly: 1 });
    const got = new Set(); for (let f = 0; f < 150; f++) for (let k = 0; k < PER; k++) { GM.tick(w, { fire: f === 5, mx: 0, aimX: m.x + 50, aimY: S.frame(m).sho[1] }); for (const e of m.ev) { const id = e === 'body' ? e : bare('l2', e[0] === 'se' ? e[1] : e[0] === 'boom' ? e[6] || 'boom' : ''); if (id && id !== S.L2WPN[nm].se) got.add(id); } }
    const g = [...got].sort().join('・'); if (g !== want) bad.push(nm + '：' + (g || '無し') + '（' + (want || '無し') + '）'); };
  for (const [nm, q] of [['MG-120', 'body'], ['SG-V20', 'body'], ['PUNCH_1', '92'], ['MSL.45-A', '05'], ['MSL.89-C', '07'], ['GL-3B', '07'], ['A101-BZ', '05'], ['G-SONIC', '']]) hear(nm, q);
  const src = read('l2scene'), T = ['s8', 's16', 'crawl'].map(k => (src.match(new RegExp('\\b' + k + ": \\{[^}]*se: '(\\w+)'")) || [])[1]); if (T.join() !== '05,07,07') bad.push('爆発の行 ' + T); used.l2.add('05'); used.l2.add('07'); used.l2.add('92');
  say(!bad.length, 'レイノス2 の当てた音と爆発の音' + (bad.length ? '：違う ' + bad.join(' ／ ') : '：機関砲・散弾はふつう、拳 92、小さい爆発 05、大きい爆発 07')); }
// 会話の窓と文字の音（talk.js の HEAR）、場面の始めの音（試作 463）
{ const T = require('../src/talk.js'), bad = [], run = (g, id, F) => { const s = {}; let o = null; const L = []; T.say(s, g, '（会話）', 4, id); for (let f = 0; f < F; f++) { const q = T.heard(s, o); o = q.now; for (const k of q.ids) L.push([f, k]); for (let k = 0; k < PER; k++) T.step(s, 1 / 60 / PER); } return L; };
  global.VKTEXT = { x: [{ text: 'あいうえおかきくけこ', face: 'd4' }, { text: '了解', face: 'ed' }] }; global.LYTEXT = { x: [{ text: 'あいうえおかきくけこ' }] }; const v = run('v', 'x', 480), l = run('l', 'x', 300), l2 = run('l2', '1:1', 300), own = run('v', undefined, 300); delete global.VKTEXT; delete global.LYTEXT;
  const n = (L, k) => L.filter(q => q[1] === k), tv = n(v, '20'), tl = n(l, '00'); if (n(v, '10').length !== 2 || v[0][1] !== '10' || tv.length !== 12 || Math.abs(tv[9][0] - 45) > 1) bad.push('ヴァルケン'); if (tl.length !== 10 || Math.abs(tl[9][0] - 36) > 1) bad.push('レイノス'); if (l2.map(q => q[1]).join() !== '0c') bad.push('レイノス2'); if (own.length) bad.push('知らせ');
  global.L2TALKS = { 1: { 2: [{ face: '4', text: 'あいうえおかきくけこ', f: 60 }] } }; const z = {}; let full = 0; T.say(z, 'l2', '（会話）', 4, '1:2'); while (T.shown(z).length < 10 && full < 60) { T.step(z, 1 / 60); full++; } delete global.L2TALKS; if (Math.abs(full - 13.5) > 1) bad.push('レイノス2 の文字 ' + full + ' f');   // 1.5 f に 1 文字
  const IN = ['17', '1b'], st = ['v:0', 'v:9', 'v:12', 'v:4'].map(k => { const w = play(k), L = []; for (let i = 0; i < 8; i++) { GM.tick(w, {}); for (const e of w.m.ev) if (e[0] === 'se' && used.v.add(e[1]) && IN.includes(e[1])) L.push(i + ':' + e[1]); } return L.join('+'); }).join(); if (st !== ',0:1b,0:1b,') bad.push('場面の始め ' + st);   /* 場面の物が同じ時に鳴らす音は数えない */
  used.v.add('10'); used.l.add('00'); used.l2.add('0c');
  say(!bad.length, '会話の音：10 文字と 2 文字の 2 頁で、ヴァルケンは開く・閉じる ' + n(v, '10').length + ' 回と文字 ' + tv.length + ' 回（5 f おき）、レイノスは文字 ' + tl.length + ' 回（4 f おき）、レイノス2 は開く音だけ。場面の始めの音 ' + st + (bad.length ? '：違う ' + bad.join(' ／ ') : '')); }
// 会話の話し手の顔（talk.js の faceOf。試作 551）：頁ごとに替わり、話し手の無い頁・知らせ・文が消えたあとは無い
{ const T = require('../src/talk.js'), run = (g, id) => { const s = {}, L = []; T.say(s, g, '（会話）', 4, id); for (let i = 0; i < 700; i++) { const q = T.faceOf(s); if (!L.length || L[L.length - 1] !== q) L.push(q); T.step(s, 1 / 60); } return L.join('→'); };
  global.VKTEXT = { x: [{ text: 'あ', face: 'd4' }, { text: 'い', face: 'ed' }, { text: 'う' }] }; global.LYTEXT = { x: [{ text: 'あ', speaker: 3 }] }; global.L2TALKS = { 1: { 2: [{ face: '4', text: 'あ' }, { face: '0', text: 'い', f: 30 }] } };
  const a = [run('v', 'x'), run('l', 'x'), run('l2', '1:2'), run('l2', '1:9'), run('v')]; delete global.VKTEXT; delete global.LYTEXT; delete global.L2TALKS;
  say(a.join() === 'v_d4→v_ed→,l_3→,l2_1_4→l2_1_0→,,', '会話の話し手の顔 ' + a.map(q => q || 'なし').join('／')); }
// ヴァルケンの自機の音（試作 464）：走っている間だけ 2D が続く、盾 31・箱 12（表 SND）、レベルが上がる 01、場面 6 の始まりのとどろき 63
{ const w = play('v:3', { enter: false }), m = w.m; w.ghost = 1; w.enemies.length = 0; const at = []; for (let f = 0; f < 200; f++) { w.enemies.length = 0; for (let k = 0; k < PER; k++) GM.tick(w, f < 30 ? {} : f < 90 ? { mx: -1, dash: true } : {}); if (S.humsOf(w).includes('2d')) at.push(f); }
  const up = S.VWPN.need[0][0], a = m.wv; a.cur = 0; a.lv[0] = 1; a.p[0] = up; let n = 0, k = 0; m.ev.length = 0; while (a.lv[0] < 2 && k < 50) { S.kitOf(m).pick(w, m, 'P'); k++; } n = m.ev.filter(e => e[0] === 'se' && e[1] === 'v:01').length;
  const v6 = play('v:6'); let h6 = 0; for (let f = 0; f < 600; f++) for (let k = 0; k < PER; k++) { GM.tick(v6, {}); h6 += S.humsOf(v6).includes('63') ? 1 / PER : 0; }
  ['2d', '01', '63', '31', '12', '17l', '26', '19'].forEach(q => used.v.add(q)); say(at.length > 40 && at[0] >= 30 && at[0] < 45 && at[at.length - 1] < 140 && n === 1 && Math.abs(h6 - 444) < 3, 'ヴァルケンの自機の音：走る 30〜90 f に 2D が ' + at[0] + '〜' + at[at.length - 1] + ' f、P ' + k + ' 個でレベルが上がって 01 が ' + n + ' 回、場面 6 の 63 は ' + Math.round(h6) + ' f（原作 442）');
  let ha = 0; for (let f = 600; f < 1200; f++) for (let k = 0; k < PER; k++) { v6.m.hp = v6.m.hpMax; GM.tick(v6, {}); ha += S.humsOf(v6).includes('17a') ? 1 / PER : 0; } used.v.add('17a'); say(Math.abs(ha - 162) < 2, '場面 6 の、空を落ちる物が終わるとどろき 17：' + Math.round(ha) + ' f（原作 162）'); }
// レイノス2：種類ごとの動きの音（絵の台本の中で頼む音。試作 461）：敵を 1 つ置いて、鳴る順と間を見る
{ const P = S.PXM, bad = [], got = {}, one = (st, h, o, F, each) => { const w = play(st, { enter: false }), s = w.st, m = w.m, L = []; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); w.enemies.length = 0; s.act = [];
    const e = { type: 'l2fly', ext: 1, h, par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([14 * P, 10 * P], 1), x: m.x + 150 * P, y: m.y + 60 * P, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, face: -1, ...o }; s.act.push(e); w.enemies.push(e); let tone = 0;
    for (let f = 0; f < F; f++) for (let k = 0; k < PER; k++) { m.hp = m.hpMax; GM.tick(w, {}); if (each) each(e, f); if (e.tone !== tone) { if (e.tone) L.push([f, e.tone]); else if (tone) L.push([f, '-' + tone]); tone = e.tone; } for (const v of m.ev) if (v[0] === 'se') L.push([f, v[1]]); } return L; };
  const ids = (L, set) => L.filter(q => set.includes(q[1])), gap = (L, a, b) => { const i = L.findIndex(q => q[1] === a), j = L.findIndex((q, k) => k > i && q[1] === b); return i < 0 || j < 0 ? null : L[j][0] - L[i][0]; };
  const A6 = ids(one('l2:1', 'r6', {}, 300), ['37']).length; if (A6 < 2) bad.push('R6 ' + A6);
  const B = one('l2:5', 'r15', {}, 900), b = [gap(B, '16', '2e'), gap(B, '2e', '30')]; if (b.join() !== '3,17') bad.push('R15 ' + b);
  const C = one('l2:1', 'r11', { x: play('l2:1', { enter: false }).m.x + 200 * P }, 1000), c = [ids(C, ['28']).length > 1, gap(C, '20', '-20')]; if (!c[0] || Math.abs(c[1] - 32) > 1) bad.push('R11 ' + c);
  const D = one('l2:2', 'gate', {}, 1500), d = [gap(D, '20', '2a'), gap(D, '2a', '41'), gap(D, '20', '-20')]; if (Math.abs(d[0] - 30) > 1 || Math.abs(d[2] - 30) > 1 || !(d[1] > 0)) bad.push('門 ' + d);
  for (const id of L2MOVE) used.l2.add(id); say(!bad.length, 'レイノス2 の種類ごとの動きの音：R6 ' + A6 + ' 回、R15 の構え→撃つ→音 ' + b.join('・') + ' f（原作 3・17）、R11 走り出し ' + ids(C, ['28']).length + ' 回、門の開く→撃つ→閉じる ' + d.join('・') + ' f（原作の開くは 30）' + (bad.length ? '：違う ' + bad.join(' ／ ') : '')); }
// 鳴り続ける音 20（同じ口の次の音まで鳴る。物の欄 tone。検証 584.2。試作 625）：QZ の突進の間（実機 約 32〜40 f）と、R21 の構えの間（16 f）
{ const P = S.gameUnits('l2').px, spans = (w, F, who, pre) => { const o = []; let on = null; for (let f = 0; f < F && o.length < 3; f++) { w.m.hp = w.m.hpMax; if (pre) pre(); frame(w, {}); const e = who(), t = e && e.tone; if (t && on == null) on = f; if (!t && on != null) { o.push(f - on); on = null; } if (t && !S.humsOf(w).includes(t)) o.push('音が無い'); } return o; };
  const a = play('l2:7', { enter: false }), c = () => a.st.qzp && a.st.qzp[0]; a.ghost = 1; const qz = spans(a, 5000, c, () => { const q = c(); if (q && q.ph !== 'charge') put(a, q.x + 110 * P, a.m.y); });
  const b = play('l2:6', { enter: false }), T = require('../src/vscene.js').kit.l2t; b.ghost = 1; b.st.gOn = 1; S.setGravity(S.G0); b.aMag = 0; T.l2free(b.st, 1); b.st.todo.forEach(t => { t.done = 1; }); frame(b, {}); const o = b.st.d.l2.sp.find(q => q[7] === 'r21'), e = T.humMk({ h: o[7], x: b.m.x + 100 * P, y: b.m.y, hp: 4550, hp0: 4550, age: 0, par: o[8] }, T.HUM.r21); b.st.act.push(e); if (!b.enemies.includes(e)) b.enemies.push(e);
  e.hum = { ...e.hum, pick: e.hum.pick.map(() => 'shoot') }; let woke = 0;   // 起きたあとは、大砲の構えだけを選ばせる
  const r21 = spans(b, 3000, () => e, () => { e.hp = e.hp0; if (!woke && e.plan && e.plan.ph !== 'wait') { woke = 1; e.plan.ph = 'pick'; } });
  say(qz.length && qz.every(n => n >= 25 && n <= 41) && r21.length && r21.every(n => Math.abs(n - 16) <= 1), 'レイノス2 の鳴り続ける音 20：QZ の突進 ' + qz.join('・') + ' f（実機 約 32〜40）、R21 の構え ' + r21.join('・') + ' f（16）'); }
// レイノス2：機体の足まわりの音（跳ぶ・着く・強く着く・滑り出す）、噴いて浮く音、連射の銃の音の間、盾が壊れる音（試作 459）
{ const bad = [], Q = S.GAME_U.l2.gait, w = play('l2:3', { enter: false }), n = {}, want = { land: 0, jump: 0, dash: 0, thrust: 0 }; w.ghost = 1; let ph, st = null, t = 0, dash = false, pad = false, up = false; const hear = () => { GM.tick(w, {}); for (const e of w.m.ev) if (e[0] === 'se') n[e[1]] = (n[e[1]] || 0) + 1; };
  for (let f = 0; f < 4800; f++) for (let k = 0; k < PER; k++) { w.m.hp = w.m.hpMax; hear();
    const e = w.enemies.find(q => q.plan && q.w); if (!e) continue; const m = e.w.m, air = S.inAir(m);   // 体が実際にした事を、別に数える
    if (ph === 'hover' && e.plan.ph !== 'hover') want.thrust++; ph = e.plan.ph;   /* 噴く長さのくじが 0 なら、噴く段は同じ拍に終わって次の段になる。それも 1 回 */
    if (air) { if (!st) { t = 0; up = false; } t++; if (!up && m.vy > Q.up) { up = true; want.jump++; } } else if (st && t > Q.min * 60 * PER) want.land++;
    if (pad && !dash && !air && st !== null) want.dash++; dash = pad; pad = e.pad.dash; st = air; }   // 体は、操縦の出した操作を次の拍に受けとる。床にいるかは、その拍で見る
  hear();   // 音は動いた次の拍に鳴るので、終わりの拍の分を聞く
  const got = { land: (n[Q.land] || 0) + (n[Q.hard] || 0), jump: n[Q.jump] || 0, dash: (n[Q.dash] || 0) + (n['13'] || 0), thrust: n['37'] || 0 }; for (const k in want) if (!want[k] || got[k] !== want[k]) bad.push(k + ' ' + got[k] + '/' + want[k]);
  const v = play('l2:1', { enter: false }), m = v.m, P = S.PXM; v.ghost = 0; for (let f = 0; f < 60; f++) for (let k = 0; k < PER; k++) GM.tick(v, { shield: true }); v.st.act = []; v.enemies.length = 0; m.wv.sh.hp = 5; let broke = '';
  v.shots = [{ x: m.x + m.facing * 20 * P, y: m.y - 5 * P, vx: 0.01, vy: 0, life: 0.05, big: 0, own: 0, dmg: 10, box: null }]; for (let k = 0; k < 2 * PER; k++) { GM.tick(v, { shield: true }); for (const e of m.ev) if (e[0] === 'boom') broke = e[6]; }
  if (broke !== 'l2:08') bad.push('盾の壊れる音 ' + broke); for (const id of [Q.jump, Q.land, Q.hard, Q.dash]) used.l2.add(id);
  say(!bad.length, 'レイノス2 の機体の足まわりの音（体がした数と同じ）：跳ぶ ' + got.jump + '・着く ' + got.land + '・滑り出す ' + got.dash + '・噴く ' + got.thrust + '、盾が壊れる ' + broke + (bad.length ? '：違う ' + bad.join(' ／ ') : '')); }
// レイノス2 の自機の、鳴り続ける音と印（検証 519.2。試作 567）：噴いている間 71、走っている間 72、固定の切りかえ・弾倉の入れ替えは 1 回ずつ
{ const go = (stage, inp, n, ev = () => {}) => { const w = play(stage, { enter: false }), m = w.m, h = new Set(), c = {}; w.ghost = 1; w.st.todo && w.st.todo.forEach(t => { t.done = 1; }); w.enemies.length = 0; ev(w);
    for (let f = 0; f < n; f++) for (let k = 0; k < PER; k++) { GM.tick(w, inp(f, k)); for (const q of S.humsOf(w)) h.add(q); for (const e of m.ev) if (typeof e === 'string') c[e] = (c[e] || 0) + 1; } return { h: [...h].join('・'), c }; };
  const stand = go('l2:1', () => ({}), 40), jet = go('l2:1', (f, k) => ({ jumpPressed: f === 30 && !k, jump: f >= 30 }), 90), run = go('l2:1', f => ({ mx: 1, dash: f > 30 }), 120), zg = go('l2:7', f => ({ mx: f > 20 ? 1 : 0 }), 80), lock = go('l2:1', (f, k) => ({ lockPressed: f === 10 && !k }), 20), rel = go('l2:1', f => ({ fire: true }), 90, w => { w.m.wv = S.l2Arms(['MG-100']); w.m.wv.ws['MG-100'].mag = 3; });
  for (const q of [S.GAME_U.l2.roll, S.GAME_U.l2.burn, S.GAME_U.v.roll]) used[q === S.GAME_U.v.roll ? 'v' : 'l2'].add(q);
  say(stand.h === '' && jet.h === '71' && run.h === '72' && zg.h === '71' && lock.c.lock === 1 && rel.c.reload === 1, 'レイノス2 の自機の音：立つ ' + (stand.h || '無し') + '、噴く ' + jet.h + '、走る ' + run.h + '、無重力で動く ' + zg.h + '、固定 ' + lock.c.lock + ' 回、入れ替え ' + rel.c.reload + ' 回'); }
if (fs.existsSync(root)) {   // ファイル：武器・爆発の行と、画面の表 SND の番号、src/ に書いた曲の名前
  const files = new Set(fs.readdirSync(root, { recursive: true }).map(f => path.basename(f, '.mp3'))), src = fs.readdirSync(path.join(__dirname, '../src')).map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n');
  for (const q of S.VWPN.se) if (q) used.v.add(q); for (const q of [...S.LWPN.se, ...S.LWPN.seH]) if (q) used.l.add(q); for (const k in S.L2WPN) if (S.L2WPN[k].se) used.l2.add(S.L2WPN[k].se); used.v.add('69'); used.v.add('29'); for (const n of foe.l) used.l.add(n); for (const n of foe.l2) used.l2.add(n); for (const n of foe.v) used.v.add(n); used.l2.add('08'); for (const g of ['v', 'l', 'l2']) foe[g].forEach(q => used[g].add(q));
  used.g = new Set(Object.values(S.GHWPN).flatMap(q => [q.se, q.hum, q.ricSe]).concat('1b' /* 薬莢 */, S.GAME_U.g.burn, S.GAME_U.g.roll).filter(q => q));
  for (const q of src.matchAll(/\bse: '(v|l2|l|g):([0-9a-f]{2})'/g)) used[q[1]].add(q[2]); for (const K of Object.values(S.KITS)) for (const n of Object.values(K.ev || {})) used[K.game].add(n);   // 爆発の行と、武器と盾の出来事
  const snd = src.slice(src.indexOf('SND = {'), src.indexOf('seBuf = {}')); for (const g of ['v', 'l', 'l2', 'g']) for (const q of (snd.match(new RegExp('\\b' + g + ': \\{([^}]*)\\}')) || [, ''])[1].matchAll(/'([0-9a-f]{2})'/g)) used[g].add(q[1]);
  const mid = [['v', 'stage1boss'], ['v', 'stage2'], ['v', 'vscene'], ['l', 'leynos'], ['l2', 'l2scene'], ['g', 'gunhazard']].flatMap(([g, f]) => [...fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8').matchAll(/\{ no: '(\w+)' \}/g)].map(q => g + '_song' + q[1]));   // 途中で替わる曲
  const songs = [...new Set([...Object.values(GM.STAGES).map(q => q.bgm(null)), ...mid, ...GM.PLAYED.flatMap(g => [GM.menuSong(g).key, GM.menuSong(g, 1).key]), ...GM.PLAYED.map(g => GM.GAMES[g].lose.song && g + '_song' + GM.GAMES[g].lose.song), ...[0, 1, 2, 3, 4].map(k => 'l2_song' + (10 + k))].filter(q => q))];
  const miss = [...Object.entries(used).flatMap(([g, u]) => [...u].map(n => g + '_se' + n)), ...songs].filter(f => !files.has(f));
  say(!miss.length && mid.length === 26 && songs.length === 49, '音 ' + Object.values(used).reduce((a, u) => a + u.size, 0) + ' 個と、曲 ' + songs.length + '（途中で替わる所 ' + mid.length + '）のファイルがそろう' + (miss.length ? '：無い物 ' + miss.join(' ') : ''));
  // 曲の大きさ：効果音を 1 として、レイノス2 のディスクの曲だけ 0.85（実。romtools/leynos2_song_vol.py）。画面の側は全体の大きさ VOL 1 つだけを持つ
  const page = require('fs').readFileSync(__dirname + '/../src/page.html', 'utf8'), disc = songs.filter(k => GM.songVol(k) !== 1);
  say(disc.length > 0 && disc.every(k => k.startsWith('l2_song') && GM.songVol(k) === 0.85) && GM.songVol('l2_songm2') === 1 && GM.songVol('l2_songres') === 1 && !/(gain\.value|volume) = [\d.]/.test(page), '曲の大きさ：ディスクの曲 ' + disc.length + ' 曲だけ 0.85 倍、ほかは効果音と同じ 1 倍'); }
{ // 効果音の口（試作 668。決まりは game.js の VOICE・seTake）：頼んだ順に、鳴る口を並べる（鳴り終わりは無しとして）
  const seq = (g, ids) => { const on = {}; return ids.map(i => { const q = GM.seTake(on, g, i); if (q) on[q.at] = q.p; return q ? q.at.split(':')[1] : '-'; }).join(); };
  const l = seq('l', ['01', '1d', '04', '09']), v = seq('v', ['40', '53', '40']), gun = seq('l2', ['8d', '8e']), full = seq('l2', ['04', '05', '05', '05', '05', '04']);
  say(l === '0,1,0,1' && v === '40,53,40' && gun === '1,1' && full === '4,5,6,7,4,-', '効果音の口：レイノス ' + l + '、ヴァルケン ' + v + '（同じ番号だけが切る）、レイノス2 の銃 ' + gun + '、口 4 つの物 ' + full + '（弱い音は、強い音で埋まると鳴らない）'); }
{ const B = w => GM.STAGES[w.stage].bgm(w), run = (w, n) => { w.ghost = 1; for (let f = 0; f < n * PER; f++) { w.m.hp = w.m.hpMax; GM.tick(w, {}); } return B(w); };   // 途中で替わる曲（検証 401.4）
  const a = play('l2:3', { enter: false }), a1 = run(a, 700); a.st.foe && (a.st.foe.hp = 0); const a2 = run(a, 700);   /* 勝ちの曲は、会話 5 のあと 180 f で出る会話 8 といっしょ（検証 515） */ const b = play('v:8', { enter: false }), b0 = B(b); b.st.clock = 2162; const b1 = run(b, 6);
  const by = (n, w) => GM.songReq(n, w).by, l4 = play('l:4b', { enter: false }), v13 = play('v:13', { enter: false });   // 頼み直し：ヴァルケンは場面ごと（12・13 は同じ曲でも頭から）、レイノスの 4a → 4b は鳴り続ける
  say(by('v:13', v13) === v13 && by('l:4b', l4) === null && GM.STAGES['v:12'].bgm(null) === GM.STAGES['v:13'].bgm(null) && GM.STAGES['v:15'].bgm(null) === '', '曲の頼み直し：場面 13 は頭から、レイノス 4b は 4a から鳴り続ける、場面 15 は曲が無い');
  say(a1 === 'l2_song10' && a2 === 'l2_song03' && b0 === 'v_song08' && b1 === 'v_song0F', '曲：試合 1 人目 ' + a1 + ' → 勝つと ' + a2 + '、場面 8 は ' + b0 + ' → 残り 2160 f で ' + b1); }
// 噴き始めの印 burn は、跳ぶボタンを新しく押してから 1 回だけ（ヴァルケン $82:9372。検証 542.2。試作 586）。押し続けたまま噴き直しても出ない
{ const w = play('v:10', { enter: false }), m = w.m, at = []; let on = 0, was = false; for (let f = 0; f < 700; f++) { m.hp = m.hpMax; const jump = f > 60 && !(f >= 75 && f < 78);
    for (let k = 0; k < PER; k++) { GM.tick(w, { mx: 0, my: 0, jump, jumpPressed: !k && (f === 61 || f === 78), aimX: m.x + 50, aimY: m.y }); if (m.ev.includes('burn')) at.push(f); const b = !!m.boost; if (b && !was) on++; was = b; } }
  say(on > 1 && at.length === 1, '噴き始めの印：押し続ける間に ' + on + ' 回噴き始め、印は ' + at.length + ' 回（f ' + at.join('・') + '）'); }
