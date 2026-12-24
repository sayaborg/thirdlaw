// 検証 586：assets/original のデータ（置き場・当たり・行の表）のうち、試作のどの面も読まない欄を拾う。データを見張り（Proxy）で包み、全部の面を動かして、触れられた欄を数える。
// 欄は道すじの形で束ねる（配列の番号は [] に、場面の鍵はそのまま）。 node datafields_proto.js [f 数]
const Module = require('module'), path = require('path'), hit = new Set(), raw = {};
const D = require('../../../src/data.js'), keys = Object.keys(D), norm = k => /^\d+$/.test(k) ? '[]' : k;
const cache = new WeakMap(); const wrap = (o, p) => { if (o === null || typeof o !== 'object') return o; let c = cache.get(o); if (c) return c;
  c = new Proxy(o, { get(t, k, r) { if (typeof k === 'string') { const own = Object.prototype.hasOwnProperty.call(t, k); if (own && !(Array.isArray(t) && k === 'length')) { const q = p + '.' + (Array.isArray(t) ? '[]' : k); hit.add(q); const d = Object.getOwnPropertyDescriptor(t, k); if (d && !d.configurable && !d.writable) return t[k]; return wrap(t[k], q); } } return Reflect.get(t, k, t); },
    ownKeys(t) { return Reflect.ownKeys(t); } }); cache.set(o, c); return c; };
for (const k of keys) { raw[k] = D[k]; try { Object.defineProperty(D, k, { value: wrap(D[k], k), configurable: true, enumerable: true, writable: true }); } catch (e) { console.log('包めない', k, e.message); } }
const { play, frame, GM } = (() => { const W = require('../../../tests/world.js'); return Object.assign({ GM: require('../../../src/game.js') }, W); })();
const N = +(process.argv[2] || 600); const ids = Object.keys(GM.STAGES).filter(i => !/^t:/.test(i)); let bad = 0;
for (const id of ids) { try { const w = play(id, { enter: false }); for (let f = 0; f < N; f++) { w.m.hp = w.m.hpMax || w.m.hp; frame(w, { right: f % 200 < 120, jump: f % 90 < 20, fire: f % 40 < 20 }); if (f % 60 === 30) for (const e of w.enemies.slice()) if (e.hp > 0 && f > 200) { e.hp = 0; try { require('../../../src/sim.js').felled(w, e); } catch (_) {} } } } catch (e) { bad++; console.log('止まった', id, String(e.message).slice(0, 120)); } }
const all = new Map(); const walk = (o, p, d) => { if (o === null || typeof o !== 'object' || d > 7) return; if (Array.isArray(o)) { const q = p + '.[]'; if (!all.has(q)) all.set(q, 0); all.set(q, all.get(q) + o.length); for (const v of o.slice(0, 400)) walk(v, q, d + 1); } else for (const k in o) { const q = p + '.' + k; all.set(q, (all.get(q) || 0) + 1); walk(o[k], q, d + 1); } };
for (const k of keys) walk(raw[k], k, 0);
const miss = [...all.keys()].filter(q => !hit.has(q)); const top = miss.filter(q => { const i = q.lastIndexOf('.'); return i < 0 || hit.has(q.slice(0, i)) || !all.has(q.slice(0, i)); });
console.log('面', ids.length, '止まった', bad, '欄', all.size, '読まれた', hit.size, '読まれない（一番上だけ）', top.length); for (const q of top) console.log(q, all.get(q));
