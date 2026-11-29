# 原作から取り出した背景（ステージ1〜3）

原作の絵。**このフォルダの外へ写さない。公開の前に履歴ごと取り除く。**

- `sceneN_bg1.png`：地形の面の全体（透明つき）。scene1 は前半の状態と設備の中の状態の 2 枚。
- `名前_bg2.png`／`名前_bg3.png`：その瞬間の遠景の面（BG2、512×256）と文字の面（BG3）。スクロール前のタイルの並びのまま。
  - s1_start・s1_boss：ステージ1 の遠景。s2_pod・s2_fly：ステージ2 前半の遠景（岩）。s2_inside・s2_boss：設備の中。
  - s3_out：地球。s3_in・s3_laser：艦内の壁。**s3_missile：通路の大きなミサイル（BG2 に描かれている）**。
- 作り方：`romtools/bgdump.py`、`romtools/bgdump2.py`、`romtools/extract_all.py`。
