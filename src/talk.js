'use strict';
// 会話の係。ヴァルケン・レイノス・レイノス2 の係が共通に使う。
// 進行の係の状態 s に msg（今の文）・msgT（残りの秒）・pages（このあとの頁）を持たせる。画面は msgT > 0 の間 msg を出す。原作の会話の頁は、話し手の顔の絵の名前 who も持つ（faceOf。無ければ顔なし。画面には 1 つの文に顔 1 つ）。
//  原作は文が出ている間ゲームが止まり、ボタンで送る（検証 336）。試作は止めずに時間で送り（ユーザーの決定 2026-12-22「止めないまま」）、読み終えたら先へ送れる（next）：原作の文は 1 頁 3 秒（長い頁は 10 字に 1 秒）、
//  こちらで書いた短い文（原作の文が無い版と試験）は呼ぶ側が決めた秒。
// 原作の文の表は作品ごと（ヴァルケン VKTEXT・レイノス LYTEXT・ガンハザード GHTEXT。tools/build.py が原作の絵の版にだけ入れる）。頁の取り出し方は作品の表 BOOKS の 1 行。
const TALK = (function () {
  const node = typeof module !== 'undefined' && module.exports;
  // 作品ごとの文の表と、番地 1 つから頁の並び［{ text 文, who 話し手 }］を取り出す決まり。between：任務か面の前（before）と後（after）の会話の番地。面の外で話す作品だけにある（レイノスの文は〔…〕の制御の印を取り除く）
  const BOOKS = {
    v: { table: () => (typeof VKTEXT !== 'undefined' && VKTEXT) || null, pages: (T, id) => (T[id] || []).map(q => ({ text: q.text, who: q.face && 'v_' + q.face })),
         lists: sc => (typeof VKDLG !== 'undefined' && VKDLG ? VKDLG.filter(L => L.scene === sc).map(L => [L.var, L.pairs]) : []) },   // 場面ごとの会話の表（assets/original/romdata/valken/dlg_lists.json）
    l: { table: () => (typeof LYTEXT !== 'undefined' && LYTEXT) || null, pages: (T, id) => (T[id] || []).filter(q => !q.equip /* 装備を選ぶ窓を開くページ。試作は面の途中で装備を選ばない */).map(q => ({ text: q.text.replace(/〔[^〕]*〕/g, ''), who: 'l_' + q.speaker })) },
    g: { table: () => (typeof GHTEXT !== 'undefined' && GHTEXT) || null, pages: (T, id) => (T[id] || []).map(q => ({ text: q.text, who: 'g_' + q.who })), between: (id, side) => id + ':' + side },   // id は「面:会話の名前」か「任務か面:before・after」（romtools/gunhazard_between.py）
    l2: { table: () => (typeof L2TALKS !== 'undefined' && L2TALKS) || null, pages: (T, id) => { const [k, n] = id.split(':'), m = k.split('.')[0]; return ((T[k] || {})[n] || T[m][n] || []).map(q => ({ text: q.text, who: 'l2_' + m + '_' + q.face, sec: q.f && q.f / 60 })); } },   // id は「組:会話の番号」。組は「任務」か「任務.区域か試合の番号」で、その組に無い会話は任務の組から引く（romtools/leynos2_faces.py の PARTS）。ボタンを待たない頁は、原作の長さ sec を持つ
  };
  // 会話の出方と音（作品ごと。プ＋実：romtools/scratch/verify/vtalksnd.py・lytalksnd.py・l2talksnd.py。試作 463）：
  //  open・close 窓が開く・閉じる音の番号、type [1 文字ごとの f, その音の番号]（無ければ文は一度に出る）。ヴァルケンは 5 f、レイノスは 4 f に 1 文字ずつ出て鳴る。レイノス2 は 1 f に 8 px ＝ 1.5 f に 1 文字（$06033A30。文字の音も声も、原作に無い）
  //  next 読み終えた人が先へ送った時の音
  const HEAR = { v: { open: '10', close: '10', type: [5, '20'] }, l: { type: [4, '00'] }, l2: { open: '0c', type: [1.5, ''] }, g: { type: [2, ''], next: '16' } };
  const pageSec = p => p.sec || Math.max(3, p.text.length / 10);
  // 番地（1 つか並び）から頁の並び。文の表が無い版では空
  function pagesOf(game, ids) { const b = BOOKS[game], T = b && b.table(); if (!T || !ids) return []; return [].concat(ids).reduce((a, id) => a.concat(b.pages(T, id)), []).map(q => ({ ...q, text: worded(game, q.text) })); }
  // 用語の読みかえ：作品 → ［元の言葉, 読みかえ］の並び（src/story.js の WORDS）。null なら原作の文のまま。頁を取り出すここ 1 か所だけで置きかえる
  let words = null; const reword = W => { words = W; }, worded = (game, t) => ((words && words[game]) || []).reduce((a, [from, to]) => a.split(from).join(to), t);
  const between = (game, id, side) => BOOKS[game].between ? pagesOf(game, BOOKS[game].between(id, side)) : [];   // 任務の前後の会話の頁。無ければ空
  function put(s, t, sec, who) { s.msg = t; s.msgT = s.msgL = sec; s.who = who || null; }   // msgL：この文を出す長さ（下の shown が使う）
  function begin(s, game, pages, id) { s.told = id || null; s.convA = null; s.conv = game; s.convN = (s.convN || 0) + 1; if (pages.length) show(s, pages); }   // 原作の会話を始める。conv：会話の作品（こちらで書いた短い知らせの間は無い）、convN：何回目の会話か、told：原作の会話の番地（僚機が帰る時など、会話に合わせて動く物が見る。次の会話が始まるまで残る）
  function show(s, pages) { s.pages = pages.slice(1); put(s, pages[0].text, pageSec(pages[0]), pages[0].who); }
  // 文を出す。ids があれば原作の会話。ids（原作の文の番地）があり文の表がある版なら原作の文を頁ごとに。無ければ、こちらで書いた文 t を sec 秒
  //  今の様子で替わる会話：面の状態の欄 tags（連れている僚機の名、機体を降りている foot。src/game.js の tick）の札が付いた分「番地+札」があれば、そちらの頁を出す。番地そのもの（欄 told）は替わらない
  const fits = (s, game, ids) => { const b = BOOKS[game], T = b && b.table(); return !T || !ids || !s.tags ? ids : [].concat(ids).map(id => { const q = s.tags.find(t => T[id + '+' + t]); return q ? id + '+' + q : id; }); };
  function say(s, game, t, sec, ids) { const pg = pagesOf(game, fits(s, game, ids)); if (!ids && talking(s)) return 0; s.conv = null; if (ids) begin(s, game, pg, ids); if (pg.length) return pg.reduce((a, p) => a + pageSec(p), 0); s.pages = null; put(s, t, sec || 4); return s.msgL; }   // 返すのは、全部の頁を出し終わるまでの秒。原作の会話が出ている間は、こちらで書いた知らせは出さない（会話を途中で切らない）
  // 毎フレーム（物理の 1 歩ごと）：残りの秒を減らし、尽きたら次の頁
  function step(s, dt) { if (s.msgT > 0) { s.msgT -= dt; if (s.msgT <= 0 && s.pages && s.pages.length) show(s, s.pages); } }
  // 読み終えた人が先へ送る（原作の会話だけ。こちらで書いた知らせは時間で消える）：次の頁へ。最後の頁なら会話を終える。返すのは、その時に鳴る音
  function next(s) { if (!talking(s) || !s.conv) return ''; if (s.pages.length) show(s, s.pages); else s.msgT = 0; return HEAR[s.conv].next || ''; }
  // 画面に今出す分。遊びは止まらない（ユーザーの決定 2026-12-22）ので、長い頁は文の切れ目で PART 字までの小分けにし、頁の長さの中で字の数に比例して順に出す（頁の時間は変わらない）。
  //  原作の文の字送りの空き（2 つ以上の空白）も切れ目とみなす
  const PART = 64, partsOf = t => t.split(/(?<=[。！？!?」])|[ \u3000]{2,}|\n/).map(q => q.trim()).filter(q => q).reduce((a, q) => { const e = a[a.length - 1]; if (e != null && e.length + q.length <= PART) a[a.length - 1] = e + q; else a.push(q); return a; }, []);
  //  会話は、小分けの頭から 1 文字ずつ出す（上の type）。小分けの時間は 10 字に 1 秒より短くならないので、いつも出し終わってから次へ移る
  function shown(s) { if (!(s.msgT > 0)) return ''; const P = partsOf(s.msg), n = P.reduce((a, q) => a + q.length, 0), K = s.pages && s.conv && HEAR[s.conv].type; let k = (1 - s.msgT / s.msgL) * n, i = 0; while (i < P.length - 1 && k >= P[i].length) k -= P[i++].length;
    return !P.length ? '' : K ? P[i].slice(0, 1 + Math.floor(k / n * s.msgL * 60 / K[0])) : P[i]; }
  // 画面に出ている分が前（o）から変わった時に鳴る音の番号。返す { now：次に渡す o, ids }
  function heard(s, o) { const on = !!(s && s.conv && s.msgT > 0), now = { s, on, n: on ? s.convN : 0, t: on ? shown(s) : '', g: on ? s.conv : null }, H = HEAR[now.g || (o && o.g)] || {}, ids = [];
    if (on && !(o && o.on && o.s === s && o.n === now.n)) ids.push(H.open); else if (!on && o && o.on && o.s === s) ids.push(H.close);
    if (on && H.type && now.t && now.t !== (o && o.t)) ids.push(H.type[1]); return { now, ids: ids.filter(q => q) }; }
  // 原作の会話の表（ヴァルケン 解析 47）：表ごとに [比べる値の名前, [[値, 番地], …]]。比べる値 v[名前] が次の組の値に届くたびに 1 つ出す。
  //  L を渡さないときは、作品の表の lists(場面) を使う（ヴァルケン ステージ1〜3）
  const listsOf = (game, sc) => (BOOKS[game] && BOOKS[game].lists ? BOOKS[game].lists(sc) : []);
  function lists(s, game, L, v) { if (!L || !L.length) return; s.dlgI = s.dlgI || L.map(() => 0);
    L.forEach(([key, pairs], k) => { const q = pairs[s.dlgI[k]]; if (q && v[key] !== undefined && v[key] >= q[0]) { s.dlgI[k]++; const pg = pagesOf(game, q[1]); if (pg.length) begin(s, game, pg, q[1]); } }); }
  const faceOf = s => (s && s.msgT > 0 && s.who) || null;   // 今の頁の話し手の顔の絵の名前。ヴァルケンは絵の資源の番号（会話の印 FA・FF）、レイノスは頁の頭の話し手の番号、レイノス2 は任務ごとの話し手の番号
  const talking = s => !!(s && s.pages && s.msgT > 0);   // 原作の会話の文が出ている間（こちらで書いた短い知らせは含めない）
  // 会話の場面（AUTO PILOT）：この会話が終わるまで、自機の操作を預かる。A：{ to 立つ所の横 m（無ければその場に止まる）, look 見る物 }。動かすのは src/game.js の actor。次の会話が始まるか、会話が終わる（読み終えて先へ送っても）と操作が返る。時間も敵も止めない（K の決定 2026-12-30）。会話が済むまで、自機が先へ進めないだけ。
  //  話の山場だけに使う。ふだんの無線は、操作を預からずに流す
  const act = (s, A) => { if (talking(s)) s.convA = A; }, acting = s => (talking(s) && s.convA) || null;
  const has = game => !!(BOOKS[game] && BOOKS[game].table());
  const tell = begin;   // こちらで書いた会話を、原作の会話と同じ出し方（顔・字送り・音）で出す
  const api = { HEAR, heard, say, act, acting, tell, step, next, talking, faceOf, shown, lists, listsOf, has, pagesOf, between, reword };
  if (node) module.exports = api;
  return api;
})();
