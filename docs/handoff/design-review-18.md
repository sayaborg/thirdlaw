# 設計の見直し 18 回目（2026-12-17、コミット 7981176 の時点）

切り口：見直し 17 の残り、レイノスの面に共通の係 `common`（`src/leynos.js`）。

## 1. 見つけたこと

`common` は物ごとに、`e.kind`（地図に置いた物）→ 名前 `lyboss` → `e.vmax`（無重力の機体）→ 名前 `lycruA`・`lycruE` → `lylob` → `lyfloat` → `lylower` → `lyhop` → `lyflyally` → `lyace` の順に見て、動かし方を選んでいた。

- 名前の表にするだけでは足りない。**同じ名前でも動かし方が違う物がある**。`lyflyally` は、`flyAlly` で作った味方（飛ぶ味方）は `flyAllyStep`、`guard` で作った護衛（`zg` で作り `vmax` を持つ）は `zgStep` で動いていた。どちらになるかは判定の順（`e.vmax` が名前より先）で決まっていた。
- つまり動かし方を決めているのは名前ではなく「どの作り方で作ったか」で、それが判定の順の中に隠れていた。

## 2. 直したこと（動きは変えない）

- 物を作るときに、動かし方を欄 `move` に入れる（作り方ごとに 1 か所。`zg` は `zgStep`、置いた物は `placedStep`、`cruiser` は `cruStep`、`boss` は `bossStep`、`floater`・`lowerer`・`hopper`・`flyAlly`、山なりの弾の機体 `lobMove`・強い機体 `aceMove`）。`common` は `e.move` を呼ぶだけ。
- 確かめ方：置きかえの途中で、前の判定の順で選んだ動かし方と `e.move` が同じかを毎回比べる確かめを入れ、レイノスの試験（`leynos_stages.js`・`leynos_scenes.js`・`leynos_guns.js`・`leynos_beat.js`・`vscene_smoke.js`）を回した。141 万回比べて食い違いは 0。確かめは消した。

## 3. 測定

`run_all.sh`（`docs/handoff/measure/run_all_stage3_lymove_20261217.txt`）は直す前（7981176）と全部同じ（動き c2389365、描画 b02deb1065）。試作の変更（e57e645）と合流したあとも合流先と全部同じ（描画 9088684885）。

## 4. 残り

- `vscene.js` の場面 7・10・12・16：出す所（`o.k`）と動かす所（`e.k`）が同じ番号で 2 つの連なり。同じ形（作るときに `move` を入れる）か、番号の表 1 つにまとめる。
- `stage2.js`・`stage3.js`・`leynos1.js` の表 `MOVE`（見直し 17）は名前で引く。名前と作り方が 1 対 1 なのでそのままでよいが、作り方ごとに `move` を持たせる形にそろえるかは次に考える。
