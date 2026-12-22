// 跳ぶ高さが原作と合うか（ユーザーの決定 2026-12-16：本物の重力のもとで跳ぶ高さを原作に合わせる。設計の見直し 65）：立って、短く押す・押し続ける。目標は tools/fit_jump.js の表。合図は 8% 以内
const { GOAL, FOE, DASH, height } = require('../tools/fit_jump.js'); let ok = true; const near = (h, g) => Math.abs(h / g - 1) < 0.08;
for (const k in GOAL) { const [a, b, px] = GOAL[k], h = [height(k, false), height(k, true)], g = near(h[0], a * px) && near(h[1], b * px); ok = ok && g; console.log((g ? 'ok  ' : 'NG  ') + `${k}：短く ${h[0].toFixed(1)} m（原作 ${(a * px).toFixed(1)}）、押し続ける ${h[1].toFixed(1)} m（原作 ${(b * px).toFixed(1)}）`); }
// ローラーで走りながら（設計の見直し 73）。合図は 15% 以内（車輪で受けた姿勢の低さが、立って跳ぶ時と違う分）
for (const k in DASH) { const [a, b, px] = DASH[k], h = [height(k, false, 0, 0, 1), height(k, true, 0, 0, 1)], g = Math.abs(h[0] / (a * px) - 1) < 0.15 && Math.abs(h[1] / (b * px) - 1) < 0.15; ok = ok && g; console.log((g ? 'ok  ' : 'NG  ') + `${k}：ダッシュから短く ${h[0].toFixed(1)} m（原作 ${(a * px).toFixed(1)}）、押し続ける ${h[1].toFixed(1)} m（原作 ${(b * px).toFixed(1)}）`); }
const bad = Object.keys(FOE).filter(k => !near(height(k, false), FOE[k])); ok = ok && !bad.length; console.log((bad.length ? 'NG  ' : 'ok  ') + `敵と味方 ${Object.keys(FOE).length} 組：原作の高さから 8% より離れた組 ${bad.join('・') || 'なし'}`);
if (!ok) process.exitCode = 1;
