// 検証 575：試作の画面を面ごとに動かし（地図を渡り歩き、出た敵を倒し、撃つ）、描いた絵の名前と頼んだ音の番号を全部数える。別の作品の名前の絵が混じる面を見つける。
// 使い方（先に python3 tools/build.py）：node romtools/scratch/verify/gameleak_page.js 'l:1' 'l2:4' …
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../../..'), src = path.join(root, 'dist/thirdlaw_dev.html'), tmp = path.join(root, 'dist/_gameleak.html');
let h = fs.readFileSync(src, 'utf8');
const sub = (a, b) => { if (h.split(a).length !== 2) throw new Error('見つからない：' + a); h = h.replace(a, () => b); };
sub('IMG[k].src = v; }', 'IMG[k].src = v; IMG[k].__n = k; }');
sub('function seGet(id) {', 'function seGet(id) { if (id) { const K = w.game + "_se" + id; (window.__se = window.__se || {})[K] = (window.__se[K] || 0) + 1; }');
if (!fs.existsSync(tmp) || fs.statSync(tmp).mtimeMs < fs.statSync(src).mtimeMs) fs.writeFileSync(tmp, h);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 900 } });
  await p.addInitScript(() => {
    let q = [], t = 0; window.requestAnimationFrame = f => (q.push(f), q.length); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; const z = q; q = []; z.forEach(f => f(t)); } };
    window.__im = {}; const d = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (i) { const n = i && i.__n; if (n) window.__im[n] = (window.__im[n] || 0) + 1; return d.apply(this, arguments); }; });
  p.on('pageerror', e => console.log('ERR', e.message.slice(0, 200)));
  await p.goto('file://' + tmp); await p.waitForTimeout(800); await p.evaluate(() => document.getElementById('mClose').click());
  for (const id of process.argv.slice(2)) {
    const r = await p.evaluate(id => {
      TL_TEST.go(id); __step(30); window.__im = {}; window.__se = {}; const age = new Map(); let killed = 0;
      for (let k = 0; k < 2400; k++) {
        const w = TL_TEST.w(), s = w.st, m = w.m; if (!s || !s.mx) break; m.hp = m.hpMax; s.lost = null; TL_TEST.fire(k % 40 < 20); TL_TEST.keys.d = k % 200 < 120;
        if (k % 150 === 149 && s.W) { const x = s.X((k / 150 * 640) % s.W), y = s.Y(200 + (Math.floor(k / 150) % 5) * 80), dx = x - m.x, dy = y - m.y; m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; } m.vx = m.vy = 0; }
        for (const e of w.enemies.concat(s.act || [])) { if (!(e.hp > 0) || e.ally || typeof e.x !== 'number') continue; const x = s.mx(e.x) - s.camL, y = s.my(e.y) - s.camT; if (x < 0 || y < 0 || x > (s.vw || 256) || y > (s.vh || 224)) continue; const a = (age.get(e) || 0) + 1; age.set(e, a); if (a === 90) { e.hp = 0; try { felled(w, e); killed++; } catch (q) {} } }
        __step(1); }
      return { killed, game: TL_TEST.w().game, im: window.__im, se: window.__se }; }, id);
    const own = { l: /^(l(?!2)|ly|far_?l(?!2)|pri_l(?!2)|face_?l(?!2)|skin_?l(?!2))/, l2: /^(l2|far_?l2|pri_l2|face_?l2|skin_?l2)/, v: /^(?!l)/ }[r.game], N = Object.keys(r.im);
    if (process.env.OUT) fs.writeFileSync(process.env.OUT + '/imu_' + id.replace(':', '_') + '.json', JSON.stringify(r.im));   // OUT=/tmp：面ごとの絵の数を書き出す（palshare.py が読む）
    console.log('== ' + id + ' 倒した ' + r.killed + ' 絵 ' + N.length + '\n  名前の頭が作品と違う絵：' + N.filter(n => !own.test(n.replace(/^(vx_shot_|vx_|s_)/, ''))).map(n => n + '×' + r.im[n]).join(' ') + '\n  音：' + Object.entries(r.se).map(q => q.join('×')).join(' '));
  }
  await b.close(); })();
