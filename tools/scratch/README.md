# 書き捨ての台本（試作を動かして確かめた時の物）

`tools/render_shots.js`（画面をブラウザなしで動かす道具）に渡して使った台本 145 本。整えていない。場所の名前（`/tmp/…`）は作業したときのまま。

使い方（例）：

```
TL_NODRAW=1 TL_CANVAS=<…/node_modules/canvas> node tools/render_shots.js dist/thirdlaw_dev.html /tmp/shots $PWD/tools/scratch/<名前>.js
```

- `t204*.js`・`t208*.js`・`t210*.js`・`t126*.js` など：通しの確認で止まった面を 1 つずつ見た物（`docs/handoff/playthrough-1.md`）。
- `s*.js`・`v*.js`・`sc*.js`・`sh*.js`：ヴァルケンの場面。`l*.js`・`lfire*.js`：レイノス。`l2*.js`・`qz*.js`・`m5.js`・`m6*.js`・`gl*.js`：レイノス2。
- `ea_*.js`：敵の武器（原作どおり／一式）の比べと、面と機体ごとの耐久力の確かめ（試作 185・187）。
- 整えた道具は 1 つ上の `tools/`（`playthrough_plan.js` など）と `tests/`。

原作のデータは入っていない（台本だけ）。

- `tuning/`（2026-12-16 に `tools/tuning/` から移した）：試作 23 のころ、関節の位置を `src/sim.js` に書きこむのに使った台本と測定の手順。縮尺が 1 px ＝ 15 cm の頃の物で、`apply_*.py` は今の値の組の表（`PDEF`）の形を知らないので、そのままでは動かない。
