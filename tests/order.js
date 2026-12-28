// 任務の時刻と命令（src/order.js）：全部の任務に時刻があり、物語の順に進む。地上の任務は、その場所の太陽の高さが面の背景の明るさと合う。時計は一つの表から作られ、自機が動き出す時に 0 になる
const O = require('../src/order.js'), GM = require('../src/game.js'), { SIDE } = require('../src/story.js');
let bad = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) bad = 1; };
const ids = GM.MISSIONS.map(m => m.id), W = O.WHEN;
{ const no = ids.filter(q => !W[q]), over = Object.keys(W).filter(q => !ids.includes(q)); say(!no.length && !over.length, '時刻の表 ' + ids.length + ' 任務' + (no.length ? '、無い：' + no : '') + (over.length ? '、任務が無い：' + over : '')); }
{ const back = ids.filter((q, i) => i && GM.MISSIONS[i].game === GM.MISSIONS[i - 1].game && O.hour(q) <= O.hour(ids[i - 1])); say(!back.length, '同じ作品の中で、時刻は前へ進む' + back); }
{ const late = Object.keys(O.LIST).filter(q => !(W[q][3] > 0 && W[q][4])); say(!late.length, '命令のある任務には、発令の時刻と H 時がある' + late); }
{ const half = ids.filter(q => !(W[q][1] in O.AT) || (O.AT[W[q][1]].length === 4 ? !W[q][2] : W[q][2]) && q !== 'R3'); say(!half.length, '地上の任務には空の明るさがある（屋内の R3 を除く）' + half); }
// 太陽の高さ [度]（低い精度の式。誤差は 1 度ほど）
const D = Math.PI / 180, sun = (t, lat, lon) => { const n = t / 864e5 - 10957.5, g = (357.528 + 0.9856003 * n) * D, l = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * D, e = 23.4 * D, dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), h = (280.46061837 + 360.98564736629 * n + lon) * D - ra; return Math.asin(Math.sin(lat * D) * Math.sin(dec) + Math.cos(lat * D) * Math.cos(dec) * Math.cos(h)) / D; };
const SKY = { day: [6, 90], dusk: [-6, 8], night: [-90, -6] };
for (const q of ids.filter(q => W[q][2])) { const [, lat, lon] = O.AT[W[q][1]], a = sun(O.hour(q), lat, lon), [lo, hi] = SKY[W[q][2]]; if (a < lo || a > hi) say(false, q + '　太陽の高さ ' + a.toFixed(1) + '°、背景は ' + W[q][2]); }
say(!bad, '太陽の高さが、面の背景の明るさ（昼・夕・夜）と合う');
say(O.dtg(Date.parse('2000-01-23T02:20Z')) === '230220Z JAN 2000', '日時群の形：' + O.dtg(O.hour('V1')));
say(O.hms(-11.5) === 'H−00:00:12' && O.hms(0) === 'H＋00:00:00' && O.hms(3725.9) === 'H＋01:02:05' && O.clock('L5', 125) === '0102Z', 'H 時からの差と、H 時の無い任務の時刻');
{ const opt = { mech: 'auto', grade: 0, g: 1 }, t = GM.lead('v:0', opt); GM.carry.clock = -t; const w = GM.makeWorld('v:0', opt); while (w.enter) GM.tick(w); say(t > 5 && t < 60 && Math.abs(GM.carry.clock) < 0.01, 'V1 の時計は H−' + t.toFixed(1) + ' 秒から始まり、自機が動き出す時に 0（ずれ ' + GM.carry.clock.toFixed(3) + ' 秒）'); }
{ const r = O.rows(O.LIST.R7); say(r.length === 5 && r.filter(q => q[1] === '変更なし').length === 2, '断片命令は 5 つの項目を全部残し、変わらない項目は「変更なし」'); }
process.exitCode = bad;
