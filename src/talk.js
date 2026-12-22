'use strict';
// 会話の係（段階 3。docs/handoff/structure-proposal.md 2.3 の最後の行）。ヴァルケン・レイノス・レイノス2 の係が共通に使う。
// 前は係ごとに say・dlgTick・頁送りを書いていた（stage1boss・stage2・stage3・vscene・leynos1 の 5 つ。頁の時間の決め方が 3 通りあった）。
// 進行の係の状態 s に msg（今の文）・msgT（残りの秒）・pages（このあとの頁）を持たせる。画面は msgT > 0 の間 msg を出す。
//  原作は文が出ている間ゲームが止まり、ボタンで送る（検証 336）。試作は止めずに時間で送る（ユーザーの決定 2026-12-22「止めないまま」）：原作の文は 1 頁 3 秒（長い頁は 10 字に 1 秒）、
//  こちらで書いた短い文（原作の文が無い版と試験）は呼ぶ側が決めた秒。
// 原作の文の表は作品ごと（ヴァルケン VKTEXT・レイノス LYTEXT。tools/build.py が原作の絵の版にだけ入れる）。頁の取り出し方は作品の表 BOOKS の 1 行。
const TALK = (function () {
  const node = typeof module !== 'undefined' && module.exports;
  // 作品ごとの文の表と、番地 1 つから頁の並びを取り出す決まり（レイノスの文は〔…〕の制御の印を取り除く）
  const BOOKS = {
    v: { table: () => (typeof VKTEXT !== 'undefined' && VKTEXT) || null, pages: (T, id) => T[id] || [],
         lists: sc => (typeof VKDLG !== 'undefined' && VKDLG ? VKDLG.filter(L => L.scene === sc).map(L => [L.var, L.pairs]) : []) },   // 場面ごとの会話の表（assets/original/romdata/valken/dlg_lists.json）
    l: { table: () => (typeof LYTEXT !== 'undefined' && LYTEXT) || null, pages: (T, id) => (T[id] || []).map(q => q.text.replace(/〔[^〕]*〕/g, '')) },
  };
  const pageSec = t => Math.max(3, t.length / 10);
  // 番地（1 つか並び）から頁の並び。文の表が無い版では空
  function pagesOf(game, ids) { const b = BOOKS[game], T = b && b.table(); if (!T || !ids) return []; return [].concat(ids).reduce((a, id) => a.concat(b.pages(T, id)), []); }
  function show(s, pages) { s.pages = pages.slice(1); s.msg = pages[0]; s.msgT = pageSec(s.msg); }
  // 文を出す。ids（原作の文の番地）があり文の表がある版なら原作の文を頁ごとに。無ければ、こちらで書いた文 t を sec 秒
  function say(s, game, t, sec, ids) { const pg = pagesOf(game, ids); if (pg.length) show(s, pg); else { s.pages = null; s.msg = t; s.msgT = sec || 4; } }
  // 毎フレーム（物理の 1 歩ごと）：残りの秒を減らし、尽きたら次の頁
  function step(s, dt) { if (s.msgT > 0) { s.msgT -= dt; if (s.msgT <= 0 && s.pages && s.pages.length) show(s, s.pages); } }
  // 原作の会話の表（ヴァルケン 解析 47）：表ごとに [比べる値の名前, [[値, 番地], …]]。比べる値 v[名前] が次の組の値に届くたびに 1 つ出す。
  //  L を渡さないときは、作品の表の lists(場面) を使う（ヴァルケン ステージ1〜3）
  const listsOf = (game, sc) => (BOOKS[game] && BOOKS[game].lists ? BOOKS[game].lists(sc) : []);
  function lists(s, game, L, v) { if (!L || !L.length) return; s.dlgI = s.dlgI || L.map(() => 0);
    L.forEach(([key, pairs], k) => { const q = pairs[s.dlgI[k]]; if (q && v[key] !== undefined && v[key] >= q[0]) { s.dlgI[k]++; const pg = pagesOf(game, q[1]); if (pg.length) show(s, pg); } }); }
  // 面の始めの説明（原作は説明の画面で止まる。【案】最初に文として出す）。1 回だけ
  function brief(s, game, ids) { if (s.brief) return; const pg = pagesOf(game, ids); if (!pg.length) return; s.brief = 1; show(s, pg); }
  const has = game => !!(BOOKS[game] && BOOKS[game].table());
  const api = { say, step, lists, listsOf, brief, has, pagesOf };
  if (node) module.exports = api;
  return api;
})();
