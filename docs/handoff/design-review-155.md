# 設計の見直し 155 回目（2026-12-24）：使われていない物を消す（検証 586.3）

検証 586.3 の一覧を 1 つずつ確かめて、使われていない物だけを消した。遊びは変わらない。

| 物 | どうしたか |
|---|---|
| 欄 `LWPN.boomR`、`s.bombs`、`m.legPhi`・`m.legOm`、`noflip` | 消した |
| 絵 `enemy1a`・`enemy1aWalk`・`enemy10Walk` | `art.json` と仮の絵から消した（仮の絵の「コマの帯」を作る所も要らなくなった） |
| ステージ2 のデータ `gateX`、`art` の `s2boss`・`s2mineB` | 作る道具とデータの両方から消した |
| 絵 `itembox`、部品 `e10…`・`e1a…` | **使っている**ので残した。586.3 に訂正を書いた |
| 絵 `itemP` | 仮の絵の版で使うので残した |
| 欄 `s.tkF`・`m.dbg.rcF`、`stage2.js` の `SCROLL` | 試験が読むので残した |

教訓：部品の絵の名前は「頭 ＋ 部品」でつないで引く（表 `MECH_ART` の欄 `pre`）。名前の検索で見つからなくても、使っていないとは言えない。画面で描いた絵の名前を数える。

## 測ったこと

- 描画の照合 a27f429afe、動きの物差し c17253b4。どちらも、直す前の同じ版（試作 627）と同じ。
- 試験 12 本が合格：`draw_hash`・`page_smoke`・`vscene_smoke`・`own_art`・`a_lists`・`art_names`・`clear_field`・`stage2_test`・`valken_s2_kinds`・`leynos_weapons`・`motion_matrix`・`psets_check`。`run_all.sh` は回していない。
