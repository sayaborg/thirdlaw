// 組み立てた HTML の中のスクリプトを、ブラウザなしで動かして、例外が出ないことを確かめる（描画は空の関数で受ける）。
//   node tests/page_smoke.js [dist/thirdlaw_dev.html]
// 絵が正しく見えるかは確かめられない。確かめるのは「起動する・ステージを切り替えられる・数百フレーム回しても止まらない」こと。
const fs = require('fs'), vm = require('vm'), path = require('path');
const file = process.argv[2] || path.join(__dirname, '..', 'dist', 'thirdlaw_dev.html');
const html = fs.readFileSync(file, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const els = {}, listeners = {};
const mkEl = id => ({ id, style: {}, value: id === 'selG' ? '1' : id === 'inBack' ? '77' : id === 'inSho' ? '40' : '', textContent: '', clientWidth: 1024, width: 0, height: 0, tabIndex: 0, _l: {},
  firstChild: { style: {} }, addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f); }, setAttribute() {}, focus() {}, blur() {}, click() { (this._l.click || []).forEach(f => f({})); },
  querySelector() { return { disabled: false }; }, getBoundingClientRect() { return { left: 0, top: 0, width: 768, height: 672 }; },
  getContext() { return new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } }); } });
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
frames(5); els.start.click();
els.cv._l.mousemove.forEach(f => f({ clientX: 600, clientY: 300 }));
key('KeyD', true); frames(240); key('KeyD', false); key('Space', true); frames(60); key('Space', false); frames(60);
console.log('ステージ1：360 フレーム 動いた。速度の表示「' + els.hSpd.textContent + '」');
const has2 = vm.runInContext('typeof STAGE2 !== "undefined" && !!STAGE2', ctx);
if (has2) {
  els.selStage.value = '2'; els.selStage._l.change.forEach(f => f({ target: els.selStage }));
  frames(60); key('KeyW', true); frames(90); key('KeyW', false); key('KeyG', true); key('KeyG', false);
  els.cv._l.mousedown.forEach(f => f({ clientX: 700, clientY: 300, button: 0, preventDefault() {} }));
  frames(3200);
  console.log('ステージ2：' + (60 + 90 + 3200) + ' フレーム 動いた。状態「' + els.hMode.textContent + '」 ' + els.hZg.textContent + '　表示「' + els.msg.textContent + '」');
} else console.log('ステージ2：この版には原作のデータがないので、選べない（確認のみ）');
const has3 = vm.runInContext('typeof STAGE3 !== "undefined" && !!STAGE3', ctx);
if (has3) for (const v of ['3', '4']) {
  els.selStage.value = v; els.selStage._l.change.forEach(f => f({ target: els.selStage }));
  key('KeyD', true); frames(600); key('KeyD', false); key('Space', true); frames(30); key('Space', false); frames(600);
  console.log('ステージ3（' + (v === '3' ? '外' : '中') + '）：1230 フレーム 動いた。状態「' + els.hMode.textContent + '」 ' + els.hZg.textContent);
} else console.log('ステージ3：この版には原作のデータがないので、選べない（確認のみ）');
// タッチ：無重力の試験場で、左スティックを右上へ、右スティックを触れるだけ（シールド）→ ずらす（射撃）
els.selStage.value = '5'; els.selStage._l.change.forEach(f => f({ target: els.selStage }));
const ptr = (type, id, x, y) => { const e = { pointerType: 'touch', pointerId: id, clientX: x, clientY: y, preventDefault() {}, stopPropagation() {} }; if (type === 'pointerdown') els.wrap._l.pointerdown.forEach(f => f(e)); else (listeners[type] || []).forEach(f => f(e)); };
ptr('pointerdown', 1, 100, 400); ptr('pointermove', 1, 140, 370); frames(120); const v1 = els.hSpd.textContent;
ptr('pointerdown', 2, 600, 400); frames(30); ptr('pointermove', 2, 650, 400); frames(60); els.bWeapon.click(); frames(60);
ptr('pointerup', 1, 0, 0); ptr('pointerup', 2, 0, 0); frames(240);
console.log('試験場（タッチ）：左スティックを右上へ 2 秒で「' + v1 + '」、離して 4 秒後「' + els.hSpd.textContent + '」、武器の表示「' + els.bWeapon.textContent + '」');
// 進行：ステージを終えたら次へ移るか（終わった印を立てて、数秒回す）
{ const T = vm.runInContext('TL_TEST', ctx), seq = [];
  els.selStage.value = '1'; els.selStage._l.change.forEach(f => f({ target: els.selStage })); frames(10); seq.push(T.stage());
  T.w().s1.clear = true; frames(300); seq.push(T.stage());
  if (has2) { T.w().s2.clear = true; frames(300); seq.push(T.stage()); }
  if (has3) { T.w().s3.next = 'inn'; frames(30); seq.push(T.stage()); { const q = T.w(); q.s3.exit = true; q.m.x = q.s3.X(1995); } frames(300); seq.push(T.stage() + '（' + els.msg.textContent + '）'); }
  console.log('進行：ステージ ' + seq.join(' → ')); }
console.log('ok（描画の呼び出し ' + calls + ' 回、例外なし）');
