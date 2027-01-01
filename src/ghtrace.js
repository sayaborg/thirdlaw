'use strict';
// 「足跡をたどる」（面 g:trace）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。地図は原作の面 3-3 の、エミルと初めて会った雪の谷。
//  エミルたちが埋めた地雷の谷を、東の診療所まで薬を運ぶ。地雷の所を覚えているのはエミルだけ。前を行くエミルの足跡の上だけが安全で、足跡の切れた所（エミルが跳び越えた所）には地雷がある。
//  決まりは 1 つ：エミルが踏まなかった所には、地雷がある。自機にも追っ手にも同じに働く。足跡は吹雪で消えていくが、地雷の無い所は変わらない。
//  数は、書いてない限り地図の px と f（1/60 秒）。
(function () {
  const node = typeof module !== 'undefined' && module.exports, GHS = node ? require('./gunhazard.js') : GH, WG = node ? require('./wing.js') : WING, WHO = WG.WHO.emil;
  const { A, T, RD, PL, PX, FPS, unit, quiet, sight, ground } = GHS.kit;
  const tell = (s, ...L) => T.tell(s, 'g', L.map(text => ({ text })));   // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
  const START = [70, 900], FIELDS = [[170, 900], [2150, 2390], [2960, 3250]], GOAL = 3330;   // FIELDS：地雷の埋まっている雪の地面。間の橋の上には無い
  // エミルが跳び越える所（跳び始める横）。ここに、足跡の切れ目が出来る
  const HOPS = [250, 400, 540, 690, 830, 2220, 2310, 3040, 3150];
  // EMIL：lead 先に行く長さ（これより離れると待つ）、run 跳ぶ前の助走、tap 跳ぶ操作の f、push 宙で前へ押す f
  const EMIL = { hp: 620, lead: 96, run: 30, tap: 4, push: 32, home: GOAL + 60 };
  // 足跡：near この近さに足跡があれば、地雷は無い。each 次の足跡を付ける間、fade 消えるまでの f（吹雪が強まる storm から先は short）、blown 爆ぜた跡の、もう安全な近さ
  const STEP = { near: 15, each: 9, fade: 900, short: 420, storm: 3000, blown: 26, wide: 5 };
  const KICK = 2.2;   // 爆ぜた時に機体が浮く速さ m/s
  // 追っ手：［自機がここまで来ると, 種類］。西から、足跡をたどって来る
  const COME = [[420, 'foe'], [760, 'foe'], [1080, 'raid'], [1660, 'foe'], [1800, 'shd'], [2460, 'foe'], [2620, 'raid'], [3000, 'foe']];
  const at = (s, m) => s.mx(m.x), inField = x => FIELDS.some(([l, r]) => x > l && x < r);
  const safe = (s, x) => !inField(x) || s.prints.some(p => Math.abs(p.x - x) < p.r);
  const leave = (s, x, y, r, t) => s.prints.push({ x, y, r, t });
  // エミル：自機が追いつくまで待ちながら東へ。跳び越える所では走って跳ぶ
  function guide(w, e, em) { const s = w.st, x = at(s, em), air = A.inAir(em), look = { ax: em.x + 10, ay: em.y };
    if (s.hop) { if (air) s.up++; if (s.up && !air) { s.hop = s.up = 0; s.past = x; } else return { mx: s.up < EMIL.push ? 1 : 0, dash: false, jump: !air && s.f - s.hop < EMIL.tap, ...look }; }   // 短く押して、脚だけで低く跳ぶ
    const next = HOPS.find(h => h > s.past), near = next - x < EMIL.run, wait = x - at(s, w.m) > EMIL.lead || s.ph !== 'go';
    if (x > next && !air) { s.hop = s.f; return { mx: 1, dash: false, ...PL.rise(em, true), ...look }; }
    if (x >= EMIL.home || wait && !near) return { mx: 0, jump: false, ...look };
    return { ...PL.walk(em, s.X(EMIL.home), { near: 6 * PX }), dash: false }; }
  // 床に着いた足を見て、足跡を付けるか、地雷を踏むか
  const soles = m => m.feet.filter(f => f.st === 'ST' || f.st === 'RL');
  function tread(w, s) { const em = s.mate.w.m;
    if (s.mate.hp > 0) for (const f of soles(em)) { const x = s.mx(f.x); if (!s.prints.some(p => Math.abs(p.x - x) < STEP.each)) leave(s, x, f.y, STEP.near, s.f); }
    const hit = (m, go) => { for (const f of soles(m)) { const x = s.mx(f.x); if (safe(s, x)) continue; leave(s, x, f.y, STEP.blown, -1e9); A.blastAdd(w, 'ghripples', f.x, f.y + 6 * PX); A.shove({ w: { m } }, f.x, f.y, 0, m.P.M * KICK); go(); return; } };
    if (w.m.hp > 0) hit(w.m, () => { A.hurt(w, GHS.kit.MINE.dmg); s.trod++; if (s.trod === 1) tell(s, 'エミル：そこは違います！　ぼくの足跡の上だけを！'); });
    for (const e of w.enemies) if (!e.ally && e.w && e.hp > 0) hit(e.w.m, () => { A.harmEn(w, e, e.hpMax || e.hp); if (!s.boom) { s.boom = 1; tell(s, 'エミル：追っ手が踏みました。……ぼくが埋めた物です'); } }); }
  // 絵：足跡。新しいほど濃い
  function draw(s) { const life = s.f > STEP.storm ? STEP.short : STEP.fade; for (const p of s.prints) { const k = 1 - (s.f - p.t) / life; if (k <= 0 || p.t < 0) continue; const x = s.X(p.x), w = STEP.wide * PX, y = p.y + 0.5 * PX; s.lines.push([x - w, y, x + w, y, `rgba(28,44,84,${Math.min(1, k * 1.4).toFixed(2)})`, 4]); } }
  GHS.STAGE.trace = { map: '3-3', cast: 1, tier: 2, ph: 'go', van: null, d: { start: START },
    first(w, s) { sight(s, [0, GOAL + 120]); s.rain = { pic: 'ghsnow', step: [8, -4], pace: [1, 1] }; s.shine = 'ghmist'; Object.assign(s, { lines: [], prints: [], past: 0, hop: 0, up: 0, trod: 0, boom: 0, came: 0 }); const x = START[0] + 60;
      s.mate = RD.mech(w, 'g', WHO.body, WHO.arms(), s.X(x), ground(s, x, START[1] - 40), { ...WHO.look, tag: 'エミル', blip: 1, stay: 1, ally: 1, pilot: guide, after: { quiet: 1, go: () => { s.lost = 'エミルの機体を失った。地雷の所を知る者は、もう居ない'; } }, ...A.hpOf('g', EMIL.hp) }); w.enemies.push(s.mate);
      tell(s, 'エミル：この谷の雪の下は、ぼくらが地雷で埋めました。印は付けていません。覚えているのは、ぼくだけです', 'アルベルト：撃って片づけられないのか', 'エミル：一つ爆ぜると、次々に続いて、雪崩になります。……ぼくの足跡の上だけを歩いてください。足跡が切れたら、そこは跳んで', 'ブレンダ：（通信）吹雪が強くなるわ。足跡は長くもたない。離れないで'); },
    tick(w, s) { s.lines = []; tread(w, s); draw(s); if (s.f === STEP.storm) tell(s, 'エミル：風が強くなった。足跡が早く消えます。急いで');
      const q = COME[s.came]; if (q && s.ph === 'go' && at(s, w.m) > q[0]) { s.came++; w.enemies.push(unit(s, q[1], Math.max(s.camL - 24, START[0] - 40), { face: 1 })); } },
    goal: { go: [(w, s) => (at(s, w.m) > at(s, s.mate.w.m) && inField(at(s, w.m)) ? '先へ出るな。エミルの後ろへ' : '足跡の上を歩く。切れた所は、跳び越える') + '　診療所まで ' + Math.max(0, Math.round((GOAL - at(s, w.m)) * PX)) + ' m', (w, s) => ({ x: s.X(GOAL), y: w.m.y })], end: null },
    steps: {
      go(w, s) { if (at(s, w.m) < GOAL || at(s, s.mate.w.m) < GOAL - 40 || A.inAir(w.m)) return; A.clearField(w, true); tell(s, 'ブレンダ：（通信）薬、届いたわ。朝までもつって', s.trod ? 'エミル：……歩きにくい道で、すみません' : 'エミル：一つも踏まずに来た人は、初めてです', 'エミル：雪が解けたら、全部掘り出しに来ます。ぼくが覚えているうちに'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
})();
