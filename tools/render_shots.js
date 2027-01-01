// 使い方：npm i canvas（リポジトリの外の好きな場所で。場所は TL_CANVAS=<…/node_modules/canvas> で渡せる）→ node tools/render_shots.js dist/thirdlaw_dev.html <出力のフォルダ（先に作る）> <台本.js の絶対パス>
// 台本は module.exports = ({ frames, key, shot, sel, vm, ctx }) => { sel(201); frames(200); shot("名前"); } の形（sel は面の番号、frames は進めるフレーム数、shot は PNG を書く）
// 組み立てた HTML を node-canvas で動かし、場面ごとに画面を PNG に描く（見た目の確認用。出力は /tmp/shots、リポジトリには入れない）
const fs = require('fs'), vm = require('vm'), path = require('path');
const { createCanvas, Image } = require(process.env.TL_CANVAS || 'canvas');
const file = process.argv[2], outDir = process.argv[3] || '/tmp/shots';
const html = fs.readFileSync(file, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const els = {}, listeners = {};
const mkEl = id => { const c = id === 'cv' && !process.env.TL_NODRAW ? createCanvas(256, 224) : null;   // TL_NODRAW=1 のときは描かない（通しの確認など、絵の要らない試験を速くする）
  const e = { id, style: {}, value: id === 'selG' ? '1' : id === 'inBack' ? '77' : id === 'inSho' ? '40' : '', textContent: '', clientWidth: 1024, tabIndex: 0, _l: {},
  firstChild: { style: {} }, addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f); }, setAttribute() {}, focus() {}, blur() {}, click() { (this._l.click || []).forEach(f => f({})); },
  querySelector() { return { disabled: false }; }, getBoundingClientRect() { return { left: 0, top: 0, width: 768, height: 672 }; } };
  if (c) { Object.defineProperty(e, 'width', { get: () => c.width, set: v => { c.width = v; } }); Object.defineProperty(e, 'height', { get: () => c.height, set: v => { c.height = v; } }); e.getContext = () => c.getContext('2d'); e._c = c; }
  else { e.width = 0; e.height = 0; e.getContext = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } }); }
  return e; };
const mkCanvas = () => { const c = createCanvas(1, 1); c.style = {}; return c; };
let raf = null;
const ctx = { document: { getElementById: id => (els[id] = els[id] || mkEl(id)), createElement: () => mkCanvas(), body: { classList: { _s: new Set(), add(c) { this._s.add(c); }, contains(c) { return this._s.has(c); } } } },
  window: { devicePixelRatio: 1, innerHeight: 900 }, devicePixelRatio: 1, innerHeight: 900,
  addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); }, requestAnimationFrame: f => { raf = f; }, setTimeout: f => f(), console, Math, JSON, ...require('../tests/pics_sync.js')(file, Image) };
ctx.window.addEventListener = ctx.addEventListener; vm.createContext(ctx);
for (const s of scripts) vm.runInContext(s, ctx, { filename: path.basename(file) });
let t = 0; const frames = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; raf(t); } };
const key = (code, down) => (listeners[down ? 'keydown' : 'keyup'] || []).forEach(f => f({ code, repeat: false, preventDefault() {} }));
frames(5); els.mClose.click(); vm.runInContext('TL_TEST', ctx).show(true, true); frames(2);
const T = vm.runInContext('TL_TEST', ctx);
const shot = name => { const c = els.cv._c; fs.writeFileSync(path.join(outDir, name + '.png'), c.toBuffer('image/png')); console.log('wrote', name, c.width + 'x' + c.height, '|', ctx.document.getElementById('hMode').textContent, '|', ctx.document.getElementById('hZg').textContent, '|', ctx.document.getElementById('msg').textContent); };
const sel = v => { els.selStage.value = String(v); els.selStage._l.change.forEach(f => f({ target: els.selStage })); frames(2); };
module.exports = { T, frames, key, shot, sel, els, vm, ctx };
const plan = require(process.argv[4] || '/tmp/render/plan.js'); plan(module.exports);
