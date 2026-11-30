# 書き捨ての台本（作業の途中で使ったもの）

解析の途中で一度だけ使った台本を、消さずに置いている。整えていないので、そのままでは動かないものがある（ROM と状態ファイルの場所、読みこむ台本の名前が、作業したときの環境のまま）。
整えた道具は 1 つ上の `romtools/` にある。まずそちらを使う。

- `leynos/`：レイノス（MD）。`stages2.py`・`autoall.py`（面を順に流す）、`s2board.py`（2 面目の乗りこみの条件を確かめたもの）、`s7*.py`（7 面目）、`probe49.py`・`anchor7.py`（`../leynos_probe_objs.py`・`../leynos_anchor.py` の元）など。
- `valken/`：ヴァルケン（SFC）。ステージ2 の絵の取り出しと確かめ（`s2*.py`）、絵の一覧（`sh*.py`、`stitchs2.py`）。

原作のデータは入っていない（台本だけ）。状態ファイルは `assets/original/romdata/states/`、途中の結果は `assets/original/romdata/work/`。
