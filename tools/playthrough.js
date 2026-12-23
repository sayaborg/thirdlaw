// 通しの確認（設計の見直し 105）：全部の面を、自動の操縦で始めから動かし、終わり（次の面・クリア・失敗）まで進めるかを表にする。
//  node tools/playthrough.js [面,面,…（既定は全部）] [上限の f（既定 18000 ＝ 5 分）]
//  世界の作り方・1 フレーム・面の結果は、画面と同じ道（tests/world.js の play・frame と GM.after）だけを使い、面の番号や種類の名前では分けない。
//  操縦（どの面も同じ）：機体の体が入るますを自機からたどり、まだ行っていない所のうち、近くて「目ざす向き」にある所へ向かう。着けない所は一度あきらめて別へ。近い敵をねらって撃ち続ける。
//  目ざす向きは右・左・下・上の順に試し、先へ進めた所で止める（表の「向き」）。
//  耐久は毎 f、満タンの 1000 倍にする（腕前ではなく、面が先へ進むかを見る。1 f に大きな弾が 2 つ当たっても倒れない）。だから「やられた」は、画面の端など、傷と別の決まりのときだけ出る。
//  全部の面は、分けて並行に動かすと早い（1 面ずつ xargs -P4。18000 f で 3 分ほど）。
//  表の「回」：耐久を満たさなかったら倒れていた回数（受けた傷の合計 ÷ 耐久）。上限で止まった面は、壊れているとは限らない（操縦が下手なだけのことがある）。そこを人が見る。
const S = require('../src/sim.js'), { play, frame, GM } = require('../tests/world.js'), C = 2, RAD = 45, LIM = +(process.argv[3] || 18000);
const free = (x, y, P) => { for (const dx of [-P.box[2] * 0.9, 0, P.box[2] * 0.9]) for (let h = -P.hStand + P.hip[1] + 0.8; h <= P.head; h += 1.2) if (S.solidAt(x + dx, y + h)) return false; return true; };
const WAY = { 右: [1, 0], 左: [-1, 0], 下: [0, -1], 上: [0, 1] };
function pilot(w, H) { const m = w.m, seen = new Map(), bad = new Map(), key = (i, j) => i + ',' + j, ix = v => Math.round(v / C); let path = null, since = 0, tgt = null, f = 0, dirX = H[0] || 1, tJ = 0;
  const plan = () => { const occ = new Map(), P = m.P, ok = (i, j) => { const k = key(i, j); let v = occ.get(k); if (v === undefined) occ.set(k, v = free(i * C, j * C, P)); return v; };
    const r = w.range || GM.range && GM.range(w), i0 = ix(m.x), j0 = ix(m.y), R = Math.round(RAD / C), prev = new Map([[key(i0, j0), null]]), q = [[]]; q[0].push([i0, j0]); let best = null, bs = 1e9;
    for (let c = 0; c < q.length; c++) for (const [i, j] of q[c] || []) { const k = key(i, j), s = seen.get(k) || 0; if (!s && !(bad.get(k) > f) && (i !== i0 || j !== j0)) { const v = c - 2.5 * ((i - i0) * H[0] + (j - j0) * H[1]); if (v < bs) { bs = v; best = [i, j]; } }
      for (const [di, dj, cost] of [[dirX, 0, 1], [-dirX, 0, 2], [0, -1, 2], [0, 1, 3]]) { const a = i + di, b = j + dj, kk = key(a, b); if (Math.abs(a - i0) > R || Math.abs(b - j0) > R || prev.has(kk) || !ok(a, b)) continue; prev.set(kk, [i, j]); (q[c + cost] = q[c + cost] || []).push([a, b]); } }
    path = null; tgt = best; since = f; if (best) { path = []; for (let p = best; p; p = prev.get(key(p[0], p[1]))) path.unshift(p); } else { seen.clear(); bad.clear(); dirX = -dirX; } };
  return () => { f++; const i = ix(m.x), j = ix(m.y); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) seen.set(key(i + a, j + b), 1);
    if (!tgt || seen.get(key(...tgt)) || f % 60 === 0 && f - since < 600) { const t0 = tgt, s0 = since; if (f % 20 === 0 || tgt && seen.get(key(...tgt))) { plan(); if (t0 && tgt && t0[0] === tgt[0] && t0[1] === tgt[1]) since = s0; } }
    if (tgt && f - since > 480) { for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) bad.set(key(tgt[0] + a, tgt[1] + b), f + 3600); plan(); }
    const o = { mx: 0, my: 0, fire: true };
    if (path) { let k = 0, d = 1e9; path.forEach((p, n) => { const e = Math.hypot(p[0] * C - m.x, p[1] * C - m.y); if (e < d) { d = e; k = n; } }); const p = path[Math.min(path.length - 1, k + 2)], dx = p[0] * C - m.x, dy = p[1] * C - m.y; o.mx = Math.abs(dx) > 0.6 ? Math.sign(dx) : 0; o.my = Math.abs(dy) > 0.6 ? Math.sign(dy) : 0; if (o.mx) dirX = o.mx;
      const up = path.slice(k, k + 5).some(p => p[1] * C > m.y + 1.5), stuck = Math.abs(m.vx) < 1 && o.mx; if (up || stuck && f % 120 < 60) { if (f > tJ) tJ = f + 100; o.jump = f < tJ - 10; o.jumpPressed = f === tJ - 100 + 0 || f === tJ - 99; } if (dy < -1.5 && !o.mx) { o.crouch = f % 60 > 10; if (f % 60 === 30) o.jumpPressed = o.jump = true; } }
    let q = null, b = 1e9; const all = w.st && w.st.act ? w.enemies.concat(w.st.act) : w.enemies; for (const e of all) if (e.hp > 0 && !e.ally && !e.inv && isFinite(e.x)) { const d = Math.hypot(e.x - m.x, e.y - m.y); if (d < b) { b = d; q = e; } } if (q && b < 40) { o.aimX = q.x; o.aimY = q.y; } else { o.aimX = m.x + dirX * 30; o.aimY = m.y; }
    return o; }; }
function run(id, way) { const w = play(id), T = GM.STAGES[id], drive = pilot(w, WAY[way]), full = w.m.hpMax * 1000; w.m.hp = full; let f = 0, err = '', end = ''; const at = [];
  try { for (; f < LIM; f++) { const m = w.m; frame(w, drive()); if (m.hp > 0) m.hp = full; if (!isFinite(m.x + m.y + m.th)) { end = '位置が数でない'; break; } if (f % 1800 === 0) at.push(Math.round(m.x) + ',' + Math.round(m.y));
    const r = GM.after(w); if (r) { end = r.to ? '次へ ' + r.to : '失敗（' + w.over.why + '）'; break; } if (T.end(w) && w.over && w.over.t > 300) { end = '終わり'; break; } } } catch (e) { end = '例外'; err = String(e.stack).split('\n').slice(0, 3).join(' / '); }
  return [end && !/^失敗|^位置|^例外/.test(end), `| ${id} | ${way} | ${end || '上限'} | ${f} | ${(w.hurtSum / w.m.hpMax).toFixed(1)} | ${end ? '' : at.join(' ')} ${err} |`]; }
console.log('| 面 | 向き | 終わり方 | f | 回 | 止まった面の道のり（30 秒ごとの位置 m） |\n|---|---|---|---|---|---|');
const ids = process.argv[2] ? process.argv[2].split(',') : Object.keys(GM.STAGES).filter(n => GM.STAGES[n].game && GM.STAGES[n].has !== false && !GM.STAGES[n].test); for (const id of ids) { const out = []; for (const way in WAY) { const [ok, row] = run(id, way); if (ok) { out.length = 0; out.push(row); break; } out.push(row); } console.log(out.join('\n')); }   // 進めた向きがあればその行だけ、無ければ 4 つとも出す
