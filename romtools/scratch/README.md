# 書き捨ての台本（作業の途中で使ったもの）

解析の途中で一度だけ使った台本を、消さずに置いている。整えていないので、そのままでは動かないものがある（ROM と状態ファイルの場所、読みこむ台本の名前が、作業したときの環境のまま）。
整えた道具は 1 つ上の `romtools/` にある。まずそちらを使う。

- `leynos/`：レイノス（MD）。`stages2.py`・`autoall.py`（面を順に流す）、`s2board.py`（2 面目の乗りこみの条件を確かめたもの）、`s7*.py`（7 面目）、`probe49.py`・`anchor7.py`（`../leynos_probe_objs.py`・`../leynos_anchor.py` の元）など。
- `leynos2/`：レイノス2（サターン）。解析 55 で使った台本（物体の値を読む `prm*.py`、弾や誘導弾を追う `big.py`・`mis.py`・`conv*.py`、倒した量を測る `kill.py`、状態を作る `go.py`・`move.py`・`gate.py` など）。状態ファイルの置き場は `/home/claude/rom/saturn_save/`（作業したときのまま）。
- `valken/`：ヴァルケン（SFC）。ステージ2 の絵の取り出しと確かめ（`s2*.py`）、絵の一覧（`sh*.py`、`stitchs2.py`）。

原作のデータは入っていない（台本だけ）。状態ファイルは `assets/original/romdata/states/`、途中の結果は `assets/original/romdata/work/`。

## 2026-12 に足した物（2026-12-12）

- `2026-12/`：2026-12-01〜04 の作業で使った書き捨ての台本 134 本。`l2*.py`・`sat*.py`・`lshim_*.py` はレイノス2（サターン）、ほかはヴァルケン（`s16*.py`・`vw*.py`・`b5*.py` など）とレイノス（`le.py`・`fix4b.py` など）。場所の名前（`/home/claude/rom/…`、`/tmp/…`）は作業したときのまま。
- レイノス2 の状態ファイルは `assets/original/romdata/states/leynos2/`（説明はそこの README）。
