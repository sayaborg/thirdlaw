// 組み立てた HTML の中のスクリプトを、ブラウザなしで動かして、例外が出ないことを確かめる（描画は空の関数で受ける）。
//   node tests/page_smoke.js [dist/thirdlaw_dev.html]
// 絵が正しく見えるかは確かめられない。確かめるのは「起動する・ステージを切り替えられる・数百フレーム回しても止まらない」こと。
const fs = require('fs'), vm = require('vm'), path = require('path');
const file = process.argv[2] || path.join(__dirname, '..', 'dist', 'thirdlaw_dev.html');
const html = fs.readFileSync(file, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const els = {}, listeners = {};
const mkEl = id => ({ id, style: {}, value: id === 'selG' ? '1' : id === 'inBack' ? '77' : id === 'inSho' ? '40' : '', textContent: '', clientWidth: 1024, width: 0, height: 0, tabIndex: 0, _l: {},
  firstChild: { style: {} }, addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f); }, setAttribute() {}, appendChild() {}, focus() {}, blur() {}, scrollIntoView() {}, click() { (this._l.click || []).forEach(f => f({})); },
  querySelector() { return { disabled: false }; }, getBoundingClientRect() { return { left: 0, top: 0, width: 768, height: 672 }; },
  getContext() { return new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? q => ({ width: 22 * q.length }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } }); } });
let raf = null, calls = 0;
const ctx = {
  document: { getElementById: id => (els[id] = els[id] || mkEl(id)), createElement: () => mkEl('canvas'), body: { classList: { _s: new Set(), add(c) { this._s.add(c); }, contains(c) { return this._s.has(c); } } } },
  window: { devicePixelRatio: 1, innerHeight: 900 }, devicePixelRatio: 1, innerHeight: 900,
  addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); },
  requestAnimationFrame: f => { raf = f; }, setTimeout: (f) => { f(); }, console, Math, JSON,
  Image: function () { this.width = 64; this.height = 64; },
};
ctx.window.addEventListener = ctx.addEventListener; vm.createContext(ctx);
for (const s of scripts) vm.runInContext(s, ctx, { filename: path.basename(file) });
let t = 0; const frames = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const f = raf; f(t); calls++; } };
const key = (code, down) => (listeners[down ? 'keydown' : 'keyup'] || []).forEach(f => f({ code, repeat: false, preventDefault() {} }));
// ミッション選択の画面（段階 6-4）：始めは開いていて進まない。出撃で、選んであるミッション（始めは V1）が始まり、M で開くと止まる
{ const T = vm.runInContext('TL_TEST', ctx); els.wayFree.click(); frames(5); const t0 = T.w().t, a = T.menu(); els.start.click(); els.orderGo.click(); frames(5); const b = [T.menu(), T.mstate().mission], t1 = T.w().t; key('KeyM', true); key('KeyM', false); frames(5); const t2 = T.w().t, c = T.menu(); key('KeyM', true); key('KeyM', false); T.mission('');
  const ok = a && !b[0] && b[1] === 'V1' && !(t0 > 0) && t1 > 0 && t2 === t1 && c && !T.menu(); console.log('ミッション選択の画面：始めは開いている・出撃で V1・M で止まる' + (ok ? '　ok' : '　NG ' + JSON.stringify([a, b, t0, t1, t2, c]))); if (!ok) process.exitCode = 1; }
// 物語（docs/STORY.md）：始めは序の段。「読む」で頁が出て、読み終えると一件目の始めの任務 G1 で止まる。出撃して終えると、記録を読んでから、次の任務 G2 で止まる。
{ const T = vm.runInContext('TL_TEST', ctx), S = () => T.mstate(); els.bMenu.click(); els.wayStory.click(); const a = [S().step, S().reading]; els.start.click(); els.orderGo.click(); const b = S().reading; for (let i = 0; i < 99 && S().reading; i++) els.readN.click(); const c = S().step, d = S().story.length; els.start.click(); els.orderGo.click(); frames(5); const e = [T.menu(), S().mission];
  T.clear(); const f = [T.menu(), S().reading, els.readP.textContent.startsWith('発表：')]; for (let i = 0; i < 99 && S().reading; i++) els.readN.click(); const h = [S().step, S().reading]; els.wayFree.click(); els.mClose.click(); T.mission(''); T.go('v:0');
  const ok = a.join() === 'c0.open,false' && b && c === 'G1' && d === 2 && e.join() === 'false,G1' && f.every(q => q) && h.join() === 'G2,false'; console.log('物語：序から読んで G1、終えると記録、次は G2' + (ok ? '　ok' : '　NG ' + JSON.stringify([a, b, c, d, e, f, h]))); if (!ok) process.exitCode = 1; }
els.cv._l.mousemove.forEach(f => f({ clientX: 600, clientY: 300 }));
key('KeyD', true); frames(240); key('KeyD', false); key('Space', true); frames(60); key('Space', false); frames(60);
console.log('ステージ1：360 フレーム 動いた。速度の表示「' + els.hSpd.textContent + '」');
const has2 = vm.runInContext('!!DATA.STAGE2', ctx);
if (has2) {
  els.selStage.value = 'v:1'; els.selStage._l.change.forEach(f => f({ target: els.selStage }));
  frames(60); key('KeyW', true); frames(90); key('KeyW', false); key('KeyG', true); key('KeyG', false);
  els.cv._l.mousedown.forEach(f => f({ clientX: 700, clientY: 300, button: 0, preventDefault() {} }));
  frames(3200);
  console.log('ステージ2：' + (60 + 90 + 3200) + ' フレーム 動いた。状態「' + els.hMode.textContent + '」 ' + els.hZg.textContent + '　表示「' + els.msg.textContent + '」');
} else console.log('ステージ2：この版には原作のデータがないので、選べない（確認のみ）');
const has3 = vm.runInContext('!!DATA.STAGE3', ctx);
if (has3) for (const v of ['v:2', 'v:3']) {
  els.selStage.value = v; els.selStage._l.change.forEach(f => f({ target: els.selStage }));
  key('KeyD', true); frames(600); key('KeyD', false); key('Space', true); frames(30); key('Space', false); frames(600);
  console.log('ステージ3（' + (v === 'v:2' ? '外' : '中') + '）：1230 フレーム 動いた。状態「' + els.hMode.textContent + '」 ' + els.hZg.textContent);
} else console.log('ステージ3：この版には原作のデータがないので、選べない（確認のみ）');
// タッチ：無重力の試験場で、左スティックを右上へ、右スティックを触れるだけ（シールド）→ ずらす（射撃）
els.selStage.value = 't:zerog'; els.selStage._l.change.forEach(f => f({ target: els.selStage }));
const ptr = (type, id, x, y) => { const e = { pointerType: 'touch', pointerId: id, clientX: x, clientY: y, preventDefault() {}, stopPropagation() {} }; if (type === 'pointerdown') els.wrap._l.pointerdown.forEach(f => f(e)); else (listeners[type] || []).forEach(f => f(e)); };
ptr('pointerdown', 1, 100, 400); ptr('pointermove', 1, 140, 370); frames(120); const v1 = els.hSpd.textContent;
ptr('pointerdown', 2, 600, 400); frames(30); ptr('pointermove', 2, 650, 400); frames(60); els.bWeapon.click(); frames(60);
ptr('pointerup', 1, 0, 0); ptr('pointerup', 2, 0, 0); frames(240);
console.log('試験場（タッチ）：左スティックを右上へ 2 秒で「' + v1 + '」、離して 4 秒後「' + els.hSpd.textContent + '」、武器の表示「' + els.bWeapon.textContent + '」');
// キーのぶつかり（試作 189）：Q を 1 回押して切り替わるのは武器だけ、T を 1 回押して切り替わるのはスローだけ
{ let nS = 0, nW = 0; els.bSlow.addEventListener('click', () => nS++); els.bWeapon.addEventListener('click', () => nW++);
  key('KeyQ', true); key('KeyQ', false); const q = [nS, nW]; key('KeyT', true); key('KeyT', false); const ok = q[0] === 0 && q[1] === 1 && nS === 1 && nW === 1;
  console.log('キー：Q で スロー ' + q[0] + ' 回・武器 ' + q[1] + ' 回、続けて T で スロー ' + (nS - q[0]) + ' 回・武器 ' + (nW - q[1]) + ' 回' + (ok ? '' : '　NG')); if (!ok) process.exitCode = 1; key('KeyT', true); key('KeyT', false); }
// 機体を選んだあとの値（試作 189）：面（3 作と試験場）× 機体 3 機で、耐久力・威力 1 あたりの J・値の組に抜けが無いこと。無限大は「限り無し・戻らない」の値として認める（psets_check.js と同じ決まり）
{ const T = vm.runInContext('TL_TEST', ctx), bad = []; let n = 0; const fin = v => typeof v === 'number' && isFinite(v);
  const sts = ['v:0', 't:zerog']; if (vm.runInContext('typeof LEYNOS1 !== "undefined" && !!LEYNOS1', ctx)) sts.push('l:1'); if (vm.runInContext('typeof VSCENES !== "undefined" && !!VSCENES', ctx)) sts.push('v:4', 'l2:1');
  for (const st of sts) for (const mc of ['auto', 'v', 'l', 'l2']) { els.selStage.value = st; els.selStage._l.change.forEach(f => f({ target: els.selStage })); T.mech(mc); frames(3); n++;
    const q = T.w(), m = q.m, P_ = m.P, lost = Object.entries(P_).filter(([k, v]) => v === undefined || (typeof v === 'number' && Number.isNaN(v))).map(e => e[0]);
    if (!fin(m.hp) || !fin(m.hpMax) || !(m.hpMax > 0) || !fin(q.dmgJ) || !fin(q.enJ) || !fin(m.x) || lost.length) bad.push('面 ' + st + '・機体 ' + mc + '（hp ' + m.hp + '／' + m.hpMax + '、dmgJ ' + q.dmgJ + '、enJ ' + q.enJ + (lost.length ? '、P の抜け ' + lost : '') + '）'); }
  els.selMech.value = 'auto'; console.log('機体を選んだあとの値：面 ' + sts.length + ' × 機体 4 通り ＝ ' + n + ' 通り、' + (bad.length ? 'NG ' + bad.join('／') : 'ok')); if (bad.length) process.exitCode = 1; }
// 磁石の靴（試作 189）：画面の版で、無重力の床のある面（ステージ3 の外・大気圏突入・レイノス2 任務 6）に入ったとき、機体を替えても磁石が入っていること。試作 177〜188 は、機体の値の組を入れるときに消えていた
if (vm.runInContext('typeof VSCENES !== "undefined" && !!VSCENES', ctx) && has3) { const T = vm.runInContext('TL_TEST', ctx), r = [];
  for (const st of ['v:2', 'v:5', 'l2:6']) for (const mc of ['auto', 'l']) { els.selStage.value = st; els.selStage._l.change.forEach(f => f({ target: els.selStage })); T.mech(mc); frames(5); r.push(st + '/' + mc + '=' + T.w().aMag); }
  T.mech('auto'); const ok = r.every(q => parseFloat(q.split('=')[1]) > 0); console.log('磁石の靴（面/機体＝引く強さ m/s²）：' + r.join('、') + (ok ? '　ok' : '　NG')); if (!ok) process.exitCode = 1; }
// 進行：ステージを終えたら次へ移るか（終わった印を立てて、数秒回す）
//  次へ移る待ちは、会話の文が出ている間は数えない（game.js の judge）ので、始めの説明や会話の文は消しながら数える。〔訂正 設計の見直し 104〕前は出すだけで、進まなくても合格になっていた
{ const T = vm.runInContext('TL_TEST', ctx), seq = [], want = ['v:0'], end = () => { const from = T.stage(); T.w().st.clear = true; for (let k = 0; k < 60 && T.stage() === from; k++) { T.w().st.pages = null; frames(5); } seq.push(T.stage()); };
  els.selStage.value = 'v:0'; els.selStage._l.change.forEach(f => f({ target: els.selStage })); frames(10); seq.push(T.stage()); want.push(has2 ? 'v:1' : 'v:0');
  end(); if (has2) { end(); want.push(has3 ? 'v:2' : 'v:1'); }
  if (has3) { T.w().st.next = 'inn'; frames(65); seq.push(T.stage()); end(); want.push('v:3', vm.runInContext('typeof VSCENES !== "undefined" && !!VSCENES', ctx) ? 'v:4' : 'v:3'); }
  const ok = seq.join() === want.join(); console.log('進行：ステージ ' + seq.join(' → ') + (ok ? '　ok' : '　NG（' + want.join(' → ') + ' のはず）')); if (!ok) process.exitCode = 1; }
// ミッションの決まり：失敗の再開点（ヴァルケンは場面、レイノスはミッションの始め）、再開点の武器に戻す、失敗のわけの文
if (vm.runInContext('typeof VSCENES !== "undefined" && !!VSCENES', ctx) && has3 && vm.runInContext('typeof LEYNOS !== "undefined" && !!LEYNOS', ctx)) { const T = vm.runInContext('TL_TEST', ctx), r = [];
  T.god(false); T.mission('V3'); frames(5); T.go('v:3'); frames(5); const a0 = JSON.stringify(T.w().m.wv.lv); T.w().m.wv.lv[2] = 3; T.w().m.hp = 0; frames(60); const msg = els.msg.textContent; frames(240);
  r.push('V3 の v:3 でやられた → ' + T.stage() + '（武器のレベル ' + (JSON.stringify(T.w().m.wv.lv) === a0 ? '入った時に戻った' : '戻らない NG') + '。表示「' + msg + '」）');
  T.mission('L4'); frames(5); T.go('l:4b'); frames(5); T.w().st.lost = '試しの失敗'; frames(300); r.push('L4 の l:4b で失敗 → ' + T.stage());
  // 耐久の持ち越し（検証 363。試作 387）：場面が替わっても割合のまま。やられたら（爆発の合図 dead も出す）3.5 秒後に再開点へだけ戻り、満タン（レイノスの中の場面は、係が同じ世界のまま替えるので、もとから残る）
  const die = () => { const m = T.w().m; m.hp = 0; m.ev.push(['dead', m.x, m.y]); }, at = () => T.stage() + ' ' + (T.w().m.hp / T.w().m.hpMax).toFixed(2);
  T.mission('V4'); frames(5); T.w().m.hp /= 2; T.w().st.next = 6; frames(65);   /* 画面が消える 60 f のあとに移る */  const h1 = at(); die(); frames(120); const h2 = at(); frames(180); const h3 = at();
  T.mission('L4'); frames(5); T.go('l:4b'); frames(5); die(); frames(300); const h4 = at(), hok = [h1, h2, h3, h4].join() === 'v:6 0.50,v:6 0.00,v:6 1.00,l:4a 1.00';
  console.log('耐久の持ち越し：半分で v:5 から次へ → ' + h1 + '、やられて 2 秒後 ' + h2 + '、5 秒後 ' + h3 + '、l:4b でやられて ' + h4 + (hok ? '　ok' : '　NG')); if (!hok) process.exitCode = 1;
  T.mission('V3'); frames(5); T.go('v:4'); frames(5); T.w().st.next = 5; frames(65); r.push('V3 を終えた：' + T.mstate().msg.slice(0, 40));
  const ok = r[0].includes('→ v:3') && !r[0].includes('NG') && r[1].endsWith('l:4a') && r[2].includes('未達') && T.menu();
  console.log('ミッションの決まり：' + r.join('／') + (ok ? '　ok' : '　NG')); if (!ok) process.exitCode = 1; T.mission(''); els.mClose.click(); }
{ const T = vm.runInContext('TL_TEST', ctx), run = []; for (const id of ['v:0', 'l:1', 'l2:1']) { T.go(id); frames(5); const a = T.w().t; key('KeyP', true); key('KeyP', false); frames(40); const b = T.w().t; els.bPause.click(); frames(5); run.push(a === b && T.w().t > b); }   // 一時停止：キーで止まり、ボタンで動く（試作 654）
  console.log('一時停止（ヴァルケン・レイノス・レイノス2）：' + run.map(q => q ? '止まって動いた' : 'NG').join('／') + (run.every(q => q) ? '　ok' : '　NG')); if (!run.every(q => q)) process.exitCode = 1; }
console.log('ok（描画の呼び出し ' + calls + ' 回、例外なし）');
