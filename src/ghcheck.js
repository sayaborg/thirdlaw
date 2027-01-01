'use strict';
// 「出足の重い車」（面 g:check）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。地図は原作の面 6-7 の、会議場の前の道。
//  和平会議の朝。会場へ入る車の列に、武器を積んだ車がまぎれている。外からは同じ車で、申告した荷の重さだけが見える。
//  車は、どれも同じ強さのエンジンとブレーキを持つ。だから重い車ほど、出足が遅く、止まるのに長くかかる（加速 ＝ 力 ÷ 重さ）。止まれの線と門の前の 2 度、どの車も止まって走り出す。申告が軽いのに出足が重い車を見つけて、しゃがむと、クラークが止めて中を調べる。
//  調べた車が何も積んでいなければ、列が遅れ、会議の始まりが近づく。武器の車は、見つかると兵を降ろし、門へ突っこむ。確かめていない車を撃ってはいけない。数は、書いてない限り地図の px と f（1/60 秒）、重さは t。
(function () {
  const node = typeof module !== 'undefined' && module.exports, GHS = node ? require('./gunhazard.js') : GH, CV = node ? require('./cam.js') : CAM;
  const MAP = ((node ? require('./data.js') : DATA).GUNHAZARD || {})['6-7']; if (!MAP) return;   // 地図の無い版
  const { A, T, RD, PL, PX, FPS, unit, thing, quiet, ground } = GHS.kit, { bodyOf } = PL;
  const tell = (s, ...L) => T.tell(s, 'g', L.map(text => ({ text })));   // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
  const ROAD = { from: 1520, line: 1310, gate: 1030, out: 900 }, VIEW = { z: 196, low: 520 }, START = [1180, 420];   // line：止まれの線、gate：門（車は東から西へ）
  // 車：body 空の重さ、push・brake エンジンとブレーキの力 kN、top 最高速 m/s、wait 線で止まっている f、space 前の車との間、long 長さ、high 荷台の高さ、ram 突っこむ時の最高速 m/s
  const CAR = { body: 3.5, push: 11, brake: 24, top: 11, wait: 50, space: 52, long: 42, high: 21, ram: 15, hp: 520, box: [-21, 42, -12, 24] };
  // 来る車：［申告, 申告の荷の重さ, 本当の荷の重さ, 積んだ兵の数（0 は武器無し）, 前の車からの間 f］
  const LINE = [['空車', 0, 0, 0, 60], ['水 4t', 4, 4, 0, 330], ['通訳 6人', 0.4, 0.4, 0, 330], ['空車', 0, 5, 2, 330], ['食料 3t', 3, 3, 0, 420], ['記者 8人', 0.6, 0.6, 0, 300], ['花 0.5t', 0.5, 5.5, 2, 300], ['水 4t', 4, 4, 0, 330], ['椅子 1t', 1, 1, 0, 280], ['楽団 9人', 0.7, 4.2, 3, 290], ['食料 3t', 3, 3, 0, 300], ['空車', 0, 0, 0, 260], ['水 2t', 2, 7.5, 3, 270], ['通訳 6人', 0.4, 0.4, 0, 260]];
  const LOOK = 170, MISS = 3, MEET = 3.4 * 60;   // LOOK：調べるのにかかる f、MISS：何も無い車をこれだけ止めると、列が詰まって失敗、MEET：会議の始まりまでの秒
  const CLARK = { hp: 620, post: 1130, near: 8, sight: 210 };
  const at = (s, m) => s.mx(m.x), cars = s => s.cars.filter(c => !c.gone), mass = c => CAR.body + c.load, ahead = (s, c) => cars(s).filter(q => q !== c && q.px < c.px && !q.ram).sort((a, b) => b.px - a.px)[0];
  function enter(w, s) { const [name, said, load, men] = LINE[s.sent++], x = ROAD.from, c = thing(s, 'ghradar', x, 0, { ...A.hpOf('g', CAR.hp), hide: 1, blip: 1, ally: 1, car: 1, thru: 1 /* 調べ終わるまで、弾の当たりは下の shotAt で見る */, name, said, load, men, v: 6, px: x, stop: 0, hold: 0, y: ground(s, x) + 15 * PX, hb: A.pxBoxes(CAR.box, PX), roll: 0 }); s.cars.push(c); w.enemies.push(c); }
  // 車を進める。加速も減速も、力 ÷ 重さを超えない。止まる所は、今の速さから止まれる長さで決める
  function drive(w, s, c) { if (c.hp <= 0) { c.gone = 1; return; } const q = ahead(s, c), marks = [ROAD.line, ROAD.gate], dec = CAR.brake / mass(c), acc = CAR.push / mass(c); let end = Infinity;
    if (c.ram) { c.v = Math.min(CAR.ram, c.v + acc / FPS); } else { if (c.stop < 2) end = c.px - marks[c.stop]; if (q) end = Math.min(end, c.px - q.px - CAR.space); if (c === s.held) end = 0;
      const can = Math.sqrt(Math.max(0, 2 * dec * 0.9 * (end - 1) * PX)); if (c.hold > 0) { c.v = 0; if (--c.hold === 0) { c.stop++; A.seOut(w.m, '62'); } } else { c.v = can < c.v ? Math.max(c === s.held ? 0 : can, c.v - dec / FPS) : Math.min(CAR.top, can, c.v + acc / FPS); if (c.stop < 2 && c.v < 0.25 && c.px - marks[c.stop] < 4) c.hold = CAR.wait; } }
    const d = c.v / FPS / PX; c.px -= d; c.roll += d; c.x = s.X(c.px); c.y = ground(s, c.px) + 15 * PX; if (c.px < ROAD.out) { c.gone = 1; c.hp = 0; c.after = null; if (c.men) s.lost ||= c.ram ? '武器の車が、会議場へ突っこんだ' : '武器の車が、会議場へ入った'; else s.passed++; } }
  // 自機の弾が、確かめていない車に当たったか。撃ち合いの間は、乗っている人が伏せているので数えない。終わってから 1 秒は、飛んでいる弾が残る
  function shotAt(w, s) { if (w.enemies.some(e => !e.ally && e.hp > 0)) s.fought = s.f; if (s.f - s.fought < FPS) return; const b = CAR.long / 2 * PX; for (const q of w.shots) if (q.own && q.by !== s.clark && cars(s).some(c => Math.abs(q.x - c.x) < b && Math.abs(q.y - c.y) < 12 * PX)) s.lost ||= '確かめていない車を撃った'; }
  const pickOf = (s, m) => cars(s).filter(c => !c.ram && !c.clean && c.px < ROAD.from - 90 && c.px > ROAD.gate - 40).sort((a, b) => Math.abs(a.px - at(s, m)) - Math.abs(b.px - at(s, m)))[0] || null;
  // クラーク：止めた車の横まで行き、調べる。ふだんは門の前に立つ
  function clark(w, e, em) { const s = w.st, f = PL.nearest(w.enemies.filter(q => !q.ally && q.hp > 0 && !A.isThru(q) && PL.dist(bodyOf(q), em) < CLARK.sight * PX && PL.open(em, bodyOf(q))), em), foe = f && bodyOf(f), h = s.held, to = h ? h.px : CLARK.post; e.at = !!h && Math.abs(at(s, em) - to) < 24; return { ...PL.walk(em, s.X(to), { near: CLARK.near * PX, run: 70 * PX, foe }), fire: !!f }; }
  function search(w, s) { const c = s.held; if (!c) return; if (c.hp <= 0) { s.held = null; return; } if (!s.clark.at) return; if (++s.look < LOOK) return; s.held = null; s.look = 0; c.open = 1;
    if (!c.men) { c.clean = 1; s.miss++; tell(s, s.miss === 1 ? 'クラーク：異常ありません。申告のとおりです。……列が遅れました' : 'クラーク：この車も、申告のとおりです。次に外すと、列が道をふさぎます'); if (s.miss >= MISS) s.lost ||= '列が道をふさぎ、首相の車が入れなくなった'; return; }
    c.ram = 1; c.thru = 0; c.ally = 0; c.foe = 1; s.found++; tell(s, s.found === 1 ? 'クラーク：床の下に武器です！　兵が出ます。車を止めてください、門へ行く気です！' : 'クラーク：武器です！　車を止めて！'); for (let i = 0; i < c.men; i++) w.enemies.push(unit(s, 'foe', c.px + 34 + 34 * i, { face: -1, prey: (w2, e) => PL.nearest([w2.m, ...(s.clark.hp > 0 ? [s.clark.w.m] : [])], bodyOf(e)) })); }
  const COL = { bed: ['#5c6a78', '#7a6a50', '#58705a', '#705858'], dark: '#1c1e20', cab: '#8c9298', glass: '#a8d0e0', tire: '#141414', hub: '#70747a' };
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(x0), y0, s.X(x1), y1, col, wide]), g0 = ground(s, ROAD.gate), g1 = ground(s, ROAD.line), slab = (x0, x1, g, u0, u1, col) => { const h = u1 - u0, a = (u0 + u1) / 2; if (x1 - x0 > h) ln(x0 + h / 2, g + a * PX, x1 - h / 2, g + a * PX, col, h); else ln((x0 + x1) / 2, g + (u0 + (x1 - x0) / 2) * PX, (x0 + x1) / 2, g + (u1 - (x1 - x0) / 2) * PX, col, x1 - x0); };
    slab(ROAD.line - 24, ROAD.line - 20, g1, -3, 1, '#f0f0e0'); slab(ROAD.gate - 26, ROAD.gate - 20, g0, 0, 30, '#c0b070'); const up = cars(s).some(c => c.stop === 2 && c.px > ROAD.gate - 70); ln(ROAD.gate - 22, g0 + 26 * PX, ROAD.gate - 22 + (up ? 6 : 34), g0 + (up ? 58 : 26) * PX, '#e05040', 3);
    for (const c of cars(s)) { const g = c.y - 15 * PX, h = CAR.long / 2, x = c.px, k = c.said > 1.5 ? 1 : c.men || c.name.length % 2 ? 0 : 2; slab(x - 6, x + h, g, 6, 24, COL.bed[k]); for (const d of [2, 10, 18]) ln(x + d - 2, g + 9 * PX, x + d - 2, g + 21 * PX, COL.dark + '60', 1); slab(x - h, x - 7, g, 6, 19, COL.cab); ln(x - h + 3, g + 15 * PX, x - h + 8, g + 15 * PX, COL.glass, 5); slab(x - h, x + h, g, 4, 7, COL.dark);
      for (const d of [-13, 8, 16]) { const a = c.roll / 4; ln(x + d, g + 4 * PX, x + d, g + 4 * PX, COL.tire, 8); ln(x + d + 2 * Math.cos(a), g + (4 + 2 * Math.sin(a)) * PX, x + d - 2 * Math.cos(a), g + (4 - 2 * Math.sin(a)) * PX, COL.hub, 1.5); } if (c.ram && s.f % 4 < 2) ln(x + h + 3, g + 6 * PX, x + h + 12, g + 8 * PX, '#605c58', 4); if (c.open) ln(x + h, g + 24 * PX, x + h + 10, g + 30 * PX, COL.bed[k], 3);
      if (c === s.pick && s.ph === 'line' && !s.held) for (const d of [-1, 1]) ln(x + d * 26, g + 2 * PX, x + d * 26, g + 28 * PX, '#80ff90', 2); if (c === s.held) { ln(x - 20, g + 34 * PX, x + 20, g + 34 * PX, '#202420', 4); ln(x - 20, g + 34 * PX, x - 20 + 40 * s.look / LOOK, g + 34 * PX, '#ffd060', 3); } } }
  GHS.STAGE.check = { map: '6-7', cast: 1, tier: 1, ph: 'line', van: null, d: { start: START },
    first(w, s) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); const mid = (ROAD.line + ROAD.gate) / 2 + 10; s.lim[0] = mid - s.vw / 2; s.lim[1] = mid + s.vw / 2; s.bound[0] = ROAD.gate - 10; s.bound[1] = ROAD.line + 60; s.lim[3] = VIEW.low; s.lim[2] = VIEW.low - s.vh;
      Object.assign(s, { lines: [], cars: [], sent: 0, due: 200, held: null, look: 0, miss: 0, found: 0, passed: 0, was: 0, pick: null, clock: MEET, fought: -FPS });
      s.clark = RD.mech(w, 'g', { pset: 'gh1', hp: A.GHBODY[1].hp }, A.ghArms(['cn2']), s.X(CLARK.post), ground(s, CLARK.post), { tag: 'クラーク', blip: 1, stay: 1, pilot: clark, after: { quiet: 1, go: () => { s.lost = 'クラークの機体を失い、車を調べる者がいなくなった'; } }, ...A.hpOf('g', CLARK.hp) }); s.clark.w.m.skin = 'ghclark';
      tell(s, 'ブレンダ：（通信）会場に武器を運び込む車がある、という知らせよ。今朝の車は14台。どれが、までは分からない', 'クラーク：申告書には、荷の重さが書いてあります。武器は重い。ですが、外からは見えません', 'アルベルト：車は全部、同じ型だな。……重ければ、出足が鈍るはずだ', 'クラーク：怪しい車の横で、しゃがんでください。自分が止めて、中を調べます。確かめるまでは、撃たないでください'); },
    tick(w, s) { s.lines = []; if (s.ph === 'line' && !s.lost) { if (!T.talking(s) || s.sent) { s.clock -= 1 / FPS; if (s.sent < LINE.length && !(cars(s).length && Math.max(...cars(s).map(c => c.px)) > ROAD.from - CAR.space) && --s.due <= 0) { enter(w, s); s.due = (LINE[s.sent] || [])[4] || 0; } } for (const c of s.cars) if (!c.gone) drive(w, s, c); shotAt(w, s);
        s.cars = s.cars.filter(c => !c.gone); s.pick = pickOf(s, w.m); if (s.low && !s.was && !s.held && s.pick && w.m.hp > 0 && s.clark.hp > 0) { s.held = s.pick; s.look = 0; A.seOut(w.m, '76'); } search(w, s); if (s.clock <= 0) s.lost ||= '会議の始まりに、列がさばけなかった';
        if (!s.hint && s.cars.some(c => c.men && c.stop === 1 && c.px < ROAD.line - 14)) { s.hint = 1; tell(s, 'アルベルト：今の車、空のはずなのに、出足が重い'); } } s.was = s.low; draw(w, s); },
    goal: { line: [(w, s) => { const c = s.held || s.pick, t = '会議まで ' + Math.floor(s.clock / 60) + ':' + String(Math.floor(s.clock % 60)).padStart(2, '0') + '　', r = s.cars.find(q => q.ram); return t + (r ? '武器の車を、門の前で止める' : s.held ? '「' + c.name + '」を調べている' : c ? '申告「' + c.name + '」' + (c.v > 0.3 ? '　' + Math.round(c.v * 3.6) + ' km/h' : '　止まっている') : '次の車を待つ'); }, (w, s) => { const c = s.cars.find(q => q.ram) || s.held || s.pick; return c ? { x: c.x, y: c.y + 12 * PX } : null; }], end: null },
    steps: {
      line(w, s) { if (s.lost || s.sent < LINE.length || s.cars.length || w.enemies.some(e => !e.ally && e.hp > 0)) return; tell(s, 'ブレンダ：（通信）14台、全部終わり。武器の車は' + s.found + '台。会議は時間どおり始められるわ', 'クラーク：申告書には「花 0.5トン」とありました', 'アルベルト：花を届けるつもりの奴は、あんなに重くない', 'ブレンダ：（通信）だれが送ったのか、書類の名前は全部うそよ。……会場でも、気をつけて'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
})();
