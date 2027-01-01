// 組み立てた HTML を、ブラウザなしで node の中で動かす共通の道具（draw_hash.js と own_art.js が使う）。乱数は面ごとに決まった列から始める。
//  openPage(HTML の文, 描く命令を受ける関数 draw(名前, 引数の並び), 画面へ足す名前 more) → { els, sts 面の名前の並び, go(面), frames(進める f), key(キー, 押すか), run(画面の中で評価する文) }
const vm = require('vm'), path = require('path'), picsSync = require('./pics_sync.js'), { rnd } = require('../src/sim.js');
// 値を返す命令の答え：文字の幅は 1 字 6 px、画面の点は全部透明
const BACK = { measureText: text => ({ width: 6 * text.length }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * w * h) }) };
function openPage(html, draw, more = {}) {
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]); const luck = { seed: 1 }, rec = name => (...a) => draw(name, a);
const mkEl = id => ({ id, style: {}, value: id === 'selG' ? '1' : id === 'inBack' ? '77' : id === 'inSho' ? '40' : '', textContent: '', clientWidth: 1024, width: 0, height: 0, tabIndex: 0, _l: {},
  firstChild: { style: {} }, addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f); }, setAttribute() {}, appendChild() {}, focus() {}, blur() {}, play: () => ({ catch() {} }), pause() {}, click() { (this._l.click || []).forEach(f => f({})); },
  querySelector() { return { disabled: false }; }, getBoundingClientRect() { return { left: 0, top: 0, width: 768, height: 672 }; },
  getContext() { return new Proxy({}, { get: (t, k) => (k in t ? t[k] : BACK[k] ? (...a) => { draw(k, a); return BACK[k](...a); } : rec(String(k))), set: (t, k, v) => { t[k] = v; return true; } }); } });
const M = Object.create(Math); M.random = () => rnd(luck);
const els = {}, listeners = {}; let raf = null;
const ctx = { document: { getElementById: id => (els[id] = els[id] || mkEl(id)), createElement: () => mkEl('canvas'), body: { classList: { _s: new Set(), add(c) { this._s.add(c); }, contains(c) { return this._s.has(c); } } } },
  window: { devicePixelRatio: 1, innerHeight: 900 }, devicePixelRatio: 1, innerHeight: 900, addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); },
  requestAnimationFrame: f => { raf = f; }, setTimeout: f => f(), console, Math: M, JSON, ...picsSync(path.join(__dirname, '..', 'dist', 'thirdlaw_dev.html')), ...more };
ctx.window.addEventListener = ctx.addEventListener; vm.createContext(ctx);
for (const s of scripts) vm.runInContext(s, ctx);
let t = 0; const frames = k => { for (let i = 0; i < k; i++) { t += 1000 / 60; raf(t); } };
const key = (code, down) => (listeners[down ? 'keydown' : 'keyup'] || []).forEach(f => f({ code, repeat: false, preventDefault() {} }));
const run = s => vm.runInContext(s, ctx); frames(5); els.mClose.click(); run('TL_TEST').show(false, true);
const ORD = ['v', 'l', 't', 'l2'], gi = n => ORD.indexOf(n.split(':')[0]), sts = run('Object.keys(GM.STAGES)').sort((a, b) => gi(a) - gi(b) || (gi(a) === 2 ? 0 : parseInt(a.split(':')[1]) - parseInt(b.split(':')[1])));   // 面の並びは作品ごと、番号の順
const go = st => { luck.seed = 1; els.selStage.value = st; els.selStage._l.change.forEach(f => f({ target: els.selStage })); };
return { els, sts, go, frames, key, run }; }
module.exports = { openPage };
