# 設計の見直し 17 回目（2026-12-17、コミット d0a7785 の時点）

切り口：種類の名前で分ける `if` の連なり（`e.type === '…'`、原作の種類の番号 `e.k === …`）。

## 1. 見つけたこと

`src/` の `.type` の直接の比べは 90 か所ほど。多いのは、毎フレームの係が「物の種類ごとの動き」を `if (e.type === 'A') {…} else if (e.type === 'B') {…}` と長く連ねている所だった。

| ファイル | 係 | 連なりの種類の数 |
|---|---|---|
| `stage2.js` | `tick` | 8（rock・e1e・e22・e28・mine・gun・turret・boss） |
| `stage3.js` | `tick` | 11（rail・e3e・door・wall・drop・mine・inf・walker48・blow48・laun・carrier） |
| `leynos1.js` | `units` | 4（lywalk・lycarry・lysuit・lyfly。`continue` で抜ける形） |
| `leynos.js` | `common` | 10（`e.kind`・`e.vmax` の判定と混ざる） |
| `vscene.js` | 場面 7・10・12・16 の出す所と動かす所 | 原作の種類の番号 `o.k`・`e.k` で 30 ほど |

種類を足すたびに連なりへ 1 つ足す形で、`sim.js` の種類の表 `KINDS`（`step` を行に持つ）と作りがそろっていない。ほかの比べ（「この種類の物を探す」`E.find(q => q.type === 'carrier')`、数える、など）は種類を名指しする決まりそのものなので、そのままでよい。

## 2. 直したこと（動きは変えない）

- `stage2.js`・`stage3.js`・`leynos1.js` の連なりを、係ごとの表 `MOVE`（種類の名前 → その種類の 1 フレームの動き）にした。係は `const mv = MOVE[e.type]; if (mv) mv(…)` の 1 行で引く。各行の中身は前の分かれの中身そのまま（字下げだけ変えた）。`leynos1.js` の `continue` は、連なりのあとに何も無いので、関数の終わりと同じ。
- 書きかえは道具で行い、連なりを全部読み切れたこと（間に別の文が無いこと）を確かめてから置きかえた。

## 3. 測定

`run_all.sh`（`docs/handoff/measure/run_all_stage3_movetable_20261217.txt`）は直す前（d0a7785）と全部同じ（動き c2389365、描画 b02deb1065）。

## 4. 残り（次の周回）

- `leynos.js` の `common`：`e.kind`（置いた物）・`e.vmax`（無重力の機体）の判定が種類の名前と混ざっている。判定を種類の欄にしてから表へ。
- `vscene.js`：場面ごとに、出す所（`o.k` → 作り方）と動かす所（`e.k` → 動き）が同じ番号で 2 つの連なりになっている。番号を鍵にした表 1 つ（作り方と動きを 1 行に）にまとめられる。
