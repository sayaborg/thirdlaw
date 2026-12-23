// 音の番号と曲（検証 401 章。試作 439）：武器ごとに撃って、出る音の番号を原作の測った表と比べる。番号と曲の名前のファイルがそろっているかも見る。node tests/sounds.js
const S = require('../src/sim.js'), fs = require('fs'), path = require('path'), { play, GM, put } = require('./world.js'), PER = Math.round(1 / 60 / GM.DT);
const say = (ok, t) => { console.log((ok ? '✓ ' : '✗ ') + t); if (!ok) process.exitCode = 1; };
const used = { v: new Set(), l: new Set(), l2: new Set() }, root = path.join(__dirname, '..', 'assets', 'original', 'sound');
// 撃つ：press f だけ押し、n f のあいだに出た音 [f, 番号] と、鳴り続けた音 hum
const shoot = (stage, arms, press, n = 60) => { const w = play(stage, { enter: false }), m = w.m, g = w.game; w.ghost = 1; w.enemies.length = 0; if (w.st && w.st.todo) w.st.todo.forEach(t => { t.done = 1; }); m.wv = arms(m.wv) || m.wv; const out = []; let hum = '';
  for (let f = 0; f < n; f++) for (let k = 0; k < PER; k++) { GM.tick(w, { fire: f < press, mx: 0, aimX: m.x + 50, aimY: m.y }); for (const e of m.ev) if (e[0] === 'se') { out.push([f, e[1]]); used[g].add(e[1]); } hum = S.kitOf(m).hum && S.kitOf(m).hum(m.wv) || hum; }
  if (hum) used[g].add(hum); return { ids: [...new Set(out.map(q => q[1]))].join('・'), at: out.map(q => q[0]), hum }; };
{ const want = ['40', '23', '1b', '13・36', '19'], got = want.map((_, k) => shoot('v:3', a => { a.lv = a.lv.map(() => 1); a.cur = a.use = k; }, 30));
  say(got.every((r, k) => r.ids === want[k]) && got[1].hum === '3d' && [3, 4].includes(got[3].at[1] - got[3].at[0]) /* 4 f（拍の境で 3.75） */ && got[2].at.length <= 2, 'ヴァルケン：' + got.map((r, k) => S.VWPN.name[k] + ' ' + r.ids + (r.hum ? '（光る間 ' + r.hum + '）' : '')).join('、')); }
{ const want = [, '01', '01', '01', '01', '04', '04', '04', '04', '04', '04', '09', '09', '04', '04'], got = want.map((_, id) => shoot('l:1', () => S.leynosArms([id]), 30));
  say(want.every((v, k) => got[k].ids === v), 'レイノス：' + want.map((_, k) => S.LWPN.name[k] + ' ' + got[k].ids).filter(Boolean).join('、')); }
{ const want = { 'MG-100': '90', 'GG-5714': '89', 'SG-V20': '8f', 'ASR-15': '8e', 'PR-AT2': '8d', 'NPM-310': '8c', 'GL-3B': '8b', PUNCH: '83', PUNCH_1: 'a4', SCREEN: '82', 'MSL.45-A': '' }, got = {}; for (const nm in want) got[nm] = shoot('l2:1', () => S.l2Arms([nm]), 30).ids; const la = shoot('l2:1', () => S.l2Arms(['L-10000']), 60);
  say(Object.keys(want).every(k => got[k] === want[k]) && la.hum === '74' && !la.ids, 'レイノス2：' + Object.entries(got).map(q => q[0] + ' ' + (q[1] || '無し')).join('、') + '、L-10000 は光る間 ' + la.hum); }
// 敵・味方の弾の撃つ音（試作 441。原作のプログラム：ヴァルケン $84 の COP #n、レイノス $FF8088、レイノス2 $06004FFC）。foe：src/ に書いた番号の全部（ファイルがあるかを下で見る）
const read = f => fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'), ids = t => [...t.matchAll(/(?:\bseB?: |seOut\((?:w\.)?m, |null, )'([0-9a-f]{2})'/g)].map(q => q[1]), l2t = read('l2scene');
const foe = { v: ids(['game', 'stage1boss', 'stage2', 'stage3', 'vscene'].map(read).join('\n')), l: ids(read('leynos')), l2: [...l2t.slice(l2t.indexOf('const L2B = '), l2t.indexOf('const l2shot')).matchAll(/, '([0-9a-f]{2})'\]/g), ...l2t.matchAll(/'s(?:8|16)', '([0-9a-f]{2})'\]/g)].map(q => q[1]).concat(ids(l2t)) };
{ const want = { 'v:1': ['61', '0b'], 'v:8': ['61', '4e'], 'v:9': ['09', '02'], 'l:1': [], 'l:7b': ['09', '27'], 'l2:1': ['18'], 'l2:3': ['2e', '37'], 'l2:5': ['18', '19'] }, bad = [];   // 面を 20 秒進めて、鳴った番号
  for (const k in want) { const w = play(k, { enter: false }), got = new Set(); w.ghost = 1; for (let f = 0; f < 1200 * PER; f++) { w.m.hp = w.m.hpMax; GM.tick(w, { mx: 1 }); for (const e of w.m.ev) if (e[0] === 'se') got.add(e[1]); }
    if (want[k].some(n => !got.has(n)) || [...got].some(n => !foe[w.game].includes(n)) || (!want[k].length && got.size)) bad.push(k + ' ' + [...got].join('・')); }
  say(!bad.length && foe.l2.length > 25, '敵の弾の撃つ音：' + Object.entries(foe).map(([g, u]) => g + ' ' + new Set(u).size + ' 種').join('、') + (bad.length ? '：違う面 ' + bad.join(' ／ ') : '')); }
// 撃つ音のほかの、出来事の音（ヴァルケン。試作 444。原作のプログラムの COP #n）：面を進めるか、その出来事を起こして、番号が 1 回鳴るのを見る
{ const heard = (w, n, ev) => { const got = []; for (let f = 0; f < n * PER; f++) { w.m.hp = w.m.hpMax; GM.tick(w, {}); if (ev) ev(w); for (const e of w.m.ev) { const id = e[0] === 'se' ? e[1] : e[0] === 'boom' ? e[6] : ''; if (id) got.push(id); } } return got; }, bad = [], cnt = (g, n) => g.filter(q => q === n).length;
  const see = (nm, g, n, lo, hi) => { const c = cnt(g, n); if (c < lo || c > hi) bad.push(nm + ' ' + n + ' が ' + c + ' 回'); };
  for (const k of ['v:1', 'v:7', 'v:12']) see(k + ' の打ち出し', heard(play(k), 40), '28', 1, 1);
  see('場面 9 の噴射器', heard(play('v:9'), 400), '2f', 1, 1); { const g = heard(play('v:6'), 460); see('母艦が着く', g, '4d', 1, 12); }
  { const w = play('v:4', { enter: false }); w.ghost = 1; for (let k = 0; k < 2 * PER; k++) GM.tick(w, {}); const s = w.st; if (s.boss) { s.boss.ph = 1; s.boss.pt = 384; s.arm.st = 2; s.arm.at = 2; } else bad.push('場面 4 の大型機が居ない'); see('場面 4 の腕', heard(w, 10), '21', 1, 1); }
  { const w = play('v:1', { enter: false }); heard(w, 180); const r = w.enemies.find(e => e.type === 'rock'); if (r) { r.hp = 0; S.felled(w, r); see('岩', heard(w, 3), '29', 1, 1); } else bad.push('岩が居ない'); }
  say(!bad.length, '出来事の音（ヴァルケン）：打ち出し・噴射器・母艦・腕・岩' + (bad.length ? '：' + bad.join(' ／ ') : '')); }
// レイノス・レイノス2 の出来事の音（試作 445）：8c の 2 回目の相手の輪 2a と殴り 2f、6c の大きい機体の打撃 1c、落石の跳ね 10 と割れ 29、任務 6 の大きい敵の腕 17・16
{ const PXL = S.gameUnits('l').px, got = (w, n, ev) => { const g = {}; for (let f = 0; f < n * PER; f++) { w.m.hp = w.m.hpMax; if (ev) ev(w, f); GM.tick(w, {}); for (const e of w.m.ev) if (e[0] === 'se') g[e[1]] = (g[e[1]] || 0) + 1; } return g; }, bad = [], ck = (nm, g, ns) => { for (const n of ns) if (!g[n]) bad.push(nm + ' ' + n); };
  { const w = play('l:8c'), s = w.st, mk = s.mark.rival2, hug = w => { const e = s.rival; if (e) { w.enemies = [e]; put(w, e.x - 20 * PXL, e.y); } }; put(w, s.X(mk[0] - 120), s.Y(mk[1] - 40)); ck('2 回目の相手', got(w, 700, hug), ['2a', '2f']); }
  { const w = play('l:6c', { enter: false }), e = w.st.mech; ck('大きい機体', got(w, 200, w => { e.awake = 1; w.m.x = e.x - 40 * PXL; }), ['1c']); }
  { const w = play('l2:2', { enter: false }), s = w.st; got(w, 5); const e = { type: 'l2fly', ext: 1, h: 'r7', par: 0, sz: 0, hp: 1, x: w.m.x + 200 * S.PXM, y: w.m.y + 40 * S.PXM, vx: 0, vy: 0, still: 0, k7: 100, age: 0 }; s.act.push(e); w.enemies.push(e); const a = got(w, 60); e.hp = 0; ck('落石', { ...a, ...got(w, 3) }, ['10', '29']); }
  ck('任務 6 の大きい敵', (() => { const w = play('l2:6', { enter: false }), g = {}; w.ghost = 1; for (let f = 0; f < 1500 * PER; f++) { w.m.hp = w.m.hpMax; GM.tick(w, { mx: 1 }); for (const e of w.m.ev) if (e[0] === 'se') g[e[1]] = 1; } return g; })(), ['16', '17']);
  say(!bad.length, '出来事の音（レイノス・レイノス2）：輪・殴り・打撃・落石・腕' + (bad.length ? '：鳴らない ' + bad.join(' ／ ') : '')); }
if (fs.existsSync(root)) {   // ファイル：武器・爆発の行と、画面の表 SND の番号、src/ に書いた曲の名前
  const files = new Set(fs.readdirSync(root, { recursive: true }).map(f => path.basename(f, '.mp3'))), src = fs.readdirSync(path.join(__dirname, '../src')).map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n');
  for (const q of S.VWPN.se) if (q) used.v.add(q); for (const q of [...S.LWPN.se, ...S.LWPN.seH]) if (q) used.l.add(q); for (const k in S.L2WPN) if (S.L2WPN[k].se) used.l2.add(S.L2WPN[k].se); used.v.add('69'); used.v.add('29'); for (const n of foe.l) used.l.add(n); for (const n of foe.l2) used.l2.add(n); for (const n of foe.v) used.v.add(n); used.l2.add('08'); for (const g of ['v', 'l', 'l2']) foe[g].forEach(q => used[g].add(q));
  const snd = src.slice(src.indexOf('SND = {'), src.indexOf('seBuf = {}')); for (const g of ['v', 'l', 'l2']) for (const q of (snd.match(new RegExp('\\b' + g + ': \\{([^}]*)\\}')) || [, ''])[1].matchAll(/'([0-9a-f]{2})'/g)) used[g].add(q[1]);
  const songs = [...new Set([...src.matchAll(/'((?:v_sc\d|l_\d|l2_[mt]\d)\w*)'/g)].map(q => q[1]))], tr = [0, 1, 2, 3, 4].map(k => 'l2_t' + (10 + k));
  const miss = [...Object.entries(used).flatMap(([g, u]) => [...u].map(n => g + '_se' + n)), ...songs, ...tr].filter(f => !files.has(f));
  say(!miss.length && songs.length > 6, '音 ' + Object.values(used).reduce((a, u) => a + u.size, 0) + ' 個と、途中で替わる曲 ' + (songs.length + 5) + ' 曲のファイルがそろう' + (miss.length ? '：無い物 ' + miss.join(' ') : '')); }
{ const B = w => GM.STAGES[w.stage].bgm(w), run = (w, n) => { w.ghost = 1; for (let f = 0; f < n * PER; f++) { w.m.hp = w.m.hpMax; GM.tick(w, {}); } return B(w); };   // 途中で替わる曲（検証 401.4）
  const a = play('l2:3', { enter: false }), a1 = run(a, 700); a.st.foe && (a.st.foe.hp = 0); const a2 = run(a, 5); const b = play('v:8', { enter: false }), b0 = B(b); b.st.clock = 2162; const b1 = run(b, 6);
  say(a1 === 'l2_t10' && a2 === 'l2_t03' && b0 === 'v_sc08' && b1 === 'v_sc03', '曲：試合 1 人目 ' + a1 + ' → 勝つと ' + a2 + '、場面 8 は ' + b0 + ' → 残り 2160 f で ' + b1); }
