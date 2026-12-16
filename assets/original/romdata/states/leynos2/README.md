# レイノス2（サターン）の実機の状態ファイル

`romtools/saturn_emu.py`（Beetle Saturn を直接呼ぶ入れ物）で保存した状態。原作の主記憶の写しなので、**公開の前に取り除く**（`assets/original/` の決まり）。

- 入っている物（27 個、gzip で約 45 MB。元は 1 個 約 4.7 MB）：
  - 任務の始め：`l2_begin_m1`〜`m7`
  - 文書（`docs/handoff/leynos2-analysis-*.md`、`docs/HANDOFF.md`）と道具（`romtools/*.py`）が名前で参照している 20 個
  - `*.bkr`：本体の中の記録（バックアップ RAM）
- 入っていない物：作業環境の `/home/claude/rom/saturn_save/` にあった残り約 120 個（合わせて約 550 MB。任務を流した途中の `l2_run_*`・`l2_play_*`、試合ごとの `l2_duel*`、機体ごとの `l2_body*` など）。大きいので入れていない。上の状態と道具から作り直せる見込み【推定：全部は試していない】。
- 使い方：`gunzip -k` で戻し、道具が読む場所（各台本の中の `/home/claude/rom/saturn_save/`）へ置く。ディスクの写しと BIOS は別に要る（リポジトリには入れない）。

- 2026-12-16 追記：ユーザーの決定「状態ファイルも入れてよい」で方針が変わった。機体を替えて 1 面目に入った状態 `l2_body1_b`・`2`・`3`・`5`・`6` を足した（解析 44。`romtools/leynos2_bodies.py` で作った）。前に渡した残りの包みは、届いたら入れる。
