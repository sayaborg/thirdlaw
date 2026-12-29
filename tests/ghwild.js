// ガンハザードの全部の面を、くじで決めた操作（歩く・走る・待つ・引き返す・しゃがむ・跳ぶ・撃つ）で走らせる。途中で止まらない（落ちない）こと、湧いた敵が地面の中に居ないこと、置き場へ戻った敵の足もとに床があること
//  使い方：node ghwild.js [組 組の数]（面を分けて並べる時）
//  決まった通し（gunhazard.js）では、いつも右へ急ぐので、自機が画面の端で待つ時や、敵を置いて行く時の誤りが出ない
const S = require('../src/sim.js'), { play, frame, sow, GM } = require('./world.js'), N = 5400; let bad = 0;
const run = (id, seed) => { let a = seed * 7919 + 3, i = {}, left = 0, j = 0, was = false, f = 0; const r = () => (a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, w = play(id, { mech: ['g', 'gh2', 'gh4'][seed % 3] }), s = w.st, PX = S.gameUnits('g').px, met = new WeakSet(), out = []; sow(w, seed * 31);
  try { for (; f < N && !s.clear; f++) { const m = w.m; m.hp = m.hpMax;
    if (seed === 3) { i = { mx: f % 900 < 500 ? 1 : 0 }; j = i.mx && f % 130 < 40 ? 1 : 0; }   // 3 番：進んでは長く待つのをくり返す（画面が先へ寄って、自機が左の端に残る）
    else if (left-- <= 0) { const q = r(); i = q < 0.62 ? { mx: 1, dash: r() < 0.4 } : q < 0.8 ? { mx: 0 } : q < 0.93 ? { mx: -1, dash: r() < 0.3 } : { mx: 0, crouch: 1 }; left = 15 + r() * 150 | 0; j = r() < 0.45 ? 8 + r() * 70 | 0 : 0; }
    const jump = j-- > 0; frame(w, { ...i, jump, jumpPressed: jump && !was, throttle: jump ? 1 : 0, aimX: m.x + 9 * (r() < 0.9 ? 1 : -1), aimY: m.y + (r() - 0.5) * 8, fire: f % 90 < 60 }); was = jump;
    if (!isFinite(m.x + m.y)) throw Error('自機の位置が数でない');
    for (const e of w.enemies) if (e.wave && !met.has(e)) { met.add(e); if (S.solidAt(e.x, e.y)) out.push(`f ${f}：${e.type} が地面の中に湧いた`); }
    for (const q of s.todo || []) if (Math.abs(q.at[2]) > 1e5 && !met.has(q)) { met.add(q); out.push(`f ${f}：${q.at[0]} の置き場に床が無い`); } } }
  catch (e) { out.push(`f ${f}：止まった（${e.stack.split('\n').slice(0, 2).join(' ').trim()}）`); }
  if (out.length) bad++; console.log((out.length ? 'NG  ' : 'ok  ') + id + '：' + (out.join('、') || `${f} f、${s.ph || '終わり'}`)); };
const [part, parts] = process.argv.slice(2).map(Number);
Object.keys(GM.STAGES).filter(id => id.startsWith('g:') && GM.STAGES[id].has !== false).forEach((id, n) => { if (!parts || n % parts === part) for (const seed of [1, 2, 3]) run(id, seed); });
process.exit(bad ? 1 : 0);
