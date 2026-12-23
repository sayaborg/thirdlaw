// 描画の照合（段階 3）：組み立てた HTML を、ブラウザなしで全部の面について 600 フレームずつ動かし、描く命令（名前と引数）を全部つないだ照合の値を出す。
//   node tests/draw_hash.js [dist/thirdlaw_dev.html] [--stages]
// 動きを変えない作りの直し（描き分けを表にする など）で、描く物が 1 つも変わっていないことを確かめる。乱数は固定の列にする。
// 変わったら、直す前の HTML でも回して、--stages の面ごとの数と照合の値を比べる。
// 乱数の列は面ごとに初めからにする（2026-12-17。前は列が面をまたいで続き、1 つの面で乱数を引く回数が変わると、後の面の数も全部変わって見えた）。
const fs = require('fs'), vm = require('vm'), crypto = require('crypto'), path = require('path');
const file = process.argv.slice(2).find(a => !a.startsWith('--')) || path.join(__dirname, '..', 'dist', 'thirdlaw_dev.html');
const html = fs.readFileSync(file, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
let H = crypto.createHash('md5'), P = H, n = 0;   // H 全部、P 今の面だけ
const rec = name => (...a) => { n++; const q = name + a.map(v => typeof v === 'number' ? v.toFixed(3) : typeof v === 'string' ? v : typeof v).join(','); H.update(q); if (P !== H) P.update(q); };
const mkEl = id => ({ id, style: {}, value: id === 'selG' ? '1' : id === 'inBack' ? '77' : id === 'inSho' ? '40' : '', textContent: '', clientWidth: 1024, width: 0, height: 0, tabIndex: 0, _l: {},
  firstChild: { style: {} }, addEventListener(t, f) { (this._l[t] = this._l[t] || []).push(f); }, setAttribute() {}, appendChild() {}, focus() {}, blur() {}, click() { (this._l.click || []).forEach(f => f({})); },
  querySelector() { return { disabled: false }; }, getBoundingClientRect() { return { left: 0, top: 0, width: 768, height: 672 }; },
  getContext() { return new Proxy({}, { get: (t, k) => (k in t ? t[k] : rec(String(k))), set: (t, k, v) => { t[k] = v; return true; } }); } });
let seed = 1; const M = Object.create(Math); M.random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const els = {}, listeners = {}; let raf = null;
const ctx = { document: { getElementById: id => (els[id] = els[id] || mkEl(id)), createElement: () => mkEl('canvas'), body: { classList: { _s: new Set(), add(c) { this._s.add(c); }, contains(c) { return this._s.has(c); } } } },
  window: { devicePixelRatio: 1, innerHeight: 900 }, devicePixelRatio: 1, innerHeight: 900, addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); },
  requestAnimationFrame: f => { raf = f; }, setTimeout: f => f(), console, Math: M, JSON, Image: function () { this.width = 64; this.height = 64; } };
ctx.window.addEventListener = ctx.addEventListener; vm.createContext(ctx);
for (const s of scripts) vm.runInContext(s, ctx);
let t = 0; const frames = k => { for (let i = 0; i < k; i++) { t += 1000 / 60; raf(t); } };
const key = (code, down) => (listeners[down ? 'keydown' : 'keyup'] || []).forEach(f => f({ code, repeat: false, preventDefault() {} }));
frames(5); els.mClose.click(); vm.runInContext('TL_TEST', ctx).show(false, true);
const ORD = ['v', 'l', 't', 'l2'], gi = n => ORD.indexOf(n.split(':')[0]), sts = vm.runInContext('Object.keys(GM.STAGES)', ctx).sort((a, b) => gi(a) - gi(b) || (gi(a) === 2 ? 0 : parseInt(a.split(':')[1]) - parseInt(b.split(':')[1]))); const out = [];   // 面の表から（作品ごと、場面の順）
H = crypto.createHash('md5'); n = 0;   // 数えるのは面を動かす分だけ（始めの画面の分は入れない）
for (const st of sts) { seed = 1; els.selStage.value = st; els.selStage._l.change.forEach(f => f({ target: els.selStage })); const n0 = n; P = crypto.createHash('md5'); key('KeyD', true); frames(400); key('KeyD', false); frames(200); out.push(st + ':' + (n - n0) + ':' + P.digest('hex').slice(0, 6)); }
console.log('面 ' + sts.length + '・描く命令 ' + n + ' 回、照合の値 ' + H.digest('hex').slice(0, 10)); if (process.argv.includes('--stages')) console.log(out.join(' '));
