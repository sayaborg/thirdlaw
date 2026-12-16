# プロジェクトから写した文書

claude.ai のプロジェクト「ASSAULT SUITS: THIRD LAW」にだけあった文書の写し。リポジトリを作る前（2026-11-27〜28）の文書と、ヴァルケンの解析 01〜14 など。

- **原本はプロジェクトの文書（`claude/<同じ名前>`）。** ここの写しは、2026-12-12 に読み直して書き写した物。写しに誤りがあれば、原本が正しい。
- 古い文書には、あとで改めた中身が残っている（縮尺 1 px ＝ 15 cm、走りの実装、当たりの決まり方など）。食い違うときは `docs/STATUS.md` と `docs/HANDOFF.md` の新しい記録が正しい。
- 原作の絵とデータは写していない（文書の中の番地と数値は、解析の結果として `docs/handoff/` の文書と同じ扱い）。

写し終えた物と、まだの物の一覧は、この下に書く。

## 写し終えた物（18 本。2026-12-12）

- `design-00-overview.md`：最初の設計書（2026-11-28）
- `valken-code-analysis-01.md`〜`14.md`：ヴァルケンの解析の 1〜14（15 から先は `docs/handoff/`）
- `art-extraction-stage1-3.md`：ステージ1〜3 の絵の取り出しと、磁石の靴の決定
- `prototype-05-scale.md`、`stage1-proto01-notes.md`：初期の試作の記録（2 本だけ）

写すときに変えた所：解析 06〜10・13・14 にあった**原作の会話と説明の文の引用は、内容の短い説明に置きかえた**（〔原作の文は写していない〕と書いた所）。原作の文を `assets/original/` の外に置かない決まりのため。番地と数値は変えていない。

## 写し終えた物・2 回目（42 本。2026-12-16）

プロジェクトを新しい形へ移した（2026-12-16）のに合わせて、残っていた 43 本を写した。プロジェクトのファイル `knowledge/claude/<同じ名前>.md` から、中身を変えずにそのまま写した（原作の会話や画面の文の引用が無いことを確かめた。試作の表示「STAGE 3 CLEAR」は試作の文で、原作の文ではない）。

- 試作の記録（21 本）：`prototype-01-notes`、`prototype-02-changes`、`prototype-03-valken-art`、`prototype-04-knee`、`prototype-09-notes`、`stage1-proto02`・`05`・`06`・`07`・`11`・`15`・`16`・`17`・`18`・`21`・`22`・`23-notes`、`leynos-stages-proto48-notes`、`leynos-stages-proto50-notes`、`handoff-proto53-next-thread`、`handoff-proto55-next-thread`
- 原作の調べ（7 本）：`original-motion-survey-01`（歩きの速さなどに誤りがあると、あとの文書が訂正している）、`valken-scale-notes`、`valken-leg-joints`、`valken-map-format`、`valken-data-format-02`、`stage1-extraction-notes`、`art-extraction-stage1-3-part2`
- 設計と決定（14 本）：`depth-drawing-rule`、`zero-g-thruster-plan`、`backpack-thruster`・`-2`・`-3`・`-4`、`stageA-zero-g-design`、`stageA-code-instructions`（`docs/handoff/CODE_INSTRUCTIONS.md` の元の版。題と前書きが違う）、`product-research-and-name`、`valken2-research`、`product-decisions-01`〜`04`

写さなかった物：`stage1-3-proto35-notes` は `docs/handoff/proto35-notes.md` と中身が同じ。`status-2026-12-12`・`plan-2026-12-12` は `docs/STATUS.md`・`docs/PLAN.md` の古い版。

**これで、プロジェクトの文書（`knowledge/claude/`、201 本）は全部リポジトリにある。** リポジトリが正本。プロジェクトの写しのうち 11 本（`leynos2-analysis-01`・`02`・`18`、`valken-code-analysis-06`〜`10`・`13`・`14`、`weapon-scale-proposal`）は、リポジトリの方が新しい（訂正の追記、原作の文の引用を説明に置きかえた所、計画の段階 2 の追記）。

ユーザーの決定は、これらの文書とは別に `docs/STATUS.md` の 6 章にまとめてある。

## 2026-12-16 精査：ユーザーの手元にあった包み 3 つ

- `thirdlaw_handoff_kit_20261212.zip`（引き継ぎの包み）：文書 10 本（`CLAUDE.md`・`README.md`・`docs/STATUS.md`・`PLAN.md`・`INDEX.md`・`HANDOFF.md`・`NEXT_THREAD.md`・`handoff/weapon-scale-proposal.md`・この `README.md`）はコミット 3412ff2 の物と一字も違わない。`FIRST_MESSAGE.txt` は `docs/NEXT_THREAD.md` の 1 章と同じ。入れる物は無かった。
- `thirdlaw_repo_3412ff2.bundle`（リポジトリの控え）：枝 `stage2-zero-g` の 3412ff2 までで、今の `stage2-zero-g` の祖先。リポジトリに無いコミットは無かった。
- `thirdlaw_l2_states_rest.tar`（レイノス2 の状態ファイルの残り 120 個）：`assets/original/romdata/states/leynos2/rest_20261212/` へ入れた（そのフォルダの `README.md`）。
