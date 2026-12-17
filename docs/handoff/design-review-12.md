# 設計の見直し 12 回目（2026-12-17、コミット 7287d36 の時点）

切り口：機体の値の組（`PSETS`、`B` から作る 106 欄）に、機体の値でない物が入っていないか。見直し 04 の案 m（組を分ける）の下調べの続き。

## 1. 見つけたこと

- 組は 34 組（自機・敵の機体）。106 欄のうち、組ごとに違うのは 23 欄（脚の寸法・立つ高さ・跳ぶ力・歩きの速さなど）。残り 83 欄はどの組でも同じ。
- 同じ 83 欄は、中身で 4 つに分かれる。

| 分け | 欄 | 今の読み方 | 置き場の案 |
|---|---|---|---|
| 機体の物理（今は全部の機体で同じだが、機体の値） | K M I sho uArm gunUp fArm noz head seg stance roll* kz cz kp kd aWalk kv vDash aDrive pw aBrake drag tSwing kCap kAcc noBack thrust gimbal fuel* rcs tDown tGetup dMag mFoot hipLim bp st tBack tSho bpHalf zg* gunM rcMax rcW aimRate lean* leadMax airKp airKd boostLean mu | `m.P` | 組のまま |
| 武器（武器なしのバルカンと主砲） | jMG jCN cdMG vMG spMG cdCN dmgMG dmgCN | `m.P`（`KITS.none.fire`・主砲・`shotDmg` の既定） | `KITS.none` と主砲の行 |
| 単位と世界の決まり | dmgJ dmgHit TG | `setGame`・`shotE`・当たった弾の既定 | `GAME_U` のそば（作品の単位） |
| 敵の種類と操縦者の決まり（ヴァルケンの原作の値） | enCd enShot enTurn enRangeX enRangeY enHp dmgSmall saV saTurn saCd wkJumpT | **自機の** `m.P`（砲台・円盤・盾持ちが、自機の組から自分の決まりを読んでいた） | 種類の表 `KINDS` の行と操縦者 |

4 つ目は読み方が嘘になっていた（砲台の撃つ間隔を「自機の値」として読む）。値はどの組でも同じなので数は変わらないが、機体を選ぶ・組を分けるときに壊れる所。`enHp` は src/ のどこも読んでおらず、試験 `enemy_test.js` だけが `B.enHp` を読んでいた。

## 2. 直したこと（4 つ目。動きは変えない）

- 砲台（`KINDS._`）に `cd`・`shot`・`turn`・`hp`、円盤（`KINDS.saucer`）に `v`・`turn`・`cd`・`shot`・`dmg`。`stepTurret`・`stepSaucer` は `kindOf(en)` の行から読む。
- 盾持ちの跳ぶ間は操縦者の決まり `walkerPilot.jumpT`（`walkerPilot.sleeps` と同じ形）。
- 自機が近いとみる範囲は 1 つの `NEAR`（砲台・眠る操縦者・円盤が同じ物を使う）。
- `B` から 11 欄を外した。`KINDS` を書き出し、`enemy_test.js` は `KINDS._.hp` を読む。

## 3. 測定

`run_all.sh` の出力は直す前（7287d36）と全部同じ（動き c2389365、描画 c8a5d24d3b、値の抜けの検査 ok）。

## 4. 次（同じ形で、動きを変えずに入れられる）

- 武器の 8 欄を `KITS.none` と主砲の行へ。
- `dmgJ`・`dmgHit`・`TG` を作品の単位・世界の決まりへ。
- そのあと組に残るのは機体の値だけになる（見直し 04 の案 m の「組を 3 つに分ける」の前提）。

## 5. 続き：武器と単位（2026-12-17）

- バルカン（武器なしの機体とヴァルケンの VULCAN が使う）と主砲の 8 欄を値の組から外し、表 `MG`（`j`・`v`・`cd`・`sp`・`dmg`）と `CANNON`（`j`・`v`・`cd`・`dmg`）にした。主砲の速さ 95 m/s は撃つ所に数で書いてあったのを `CANNON.v` に。`page.html` の主砲の溜まりの表示も `CANNON.cd`。
- 威力 1 あたりのエネルギー `dmgJ`（値の組、どの組でも同じ）は 1 つの定数 `DMGJ`。式は `MG` から（掛ける順は前の数の式と同じにした。順を変えると最後の桁が変わり、動きの照合がずれる）。`game.js` の `mechJ` も `A.DMGJ`。
- 残り：`dmgHit`（弾が威力を持たないときの既定 14）と `TG`・`K`（重力と縮尺の時間・長さの倍率。世界の値）は値の組に残っている。
- 測定：`run_all.sh` の出力は直す前（7a60077、と合流後の f067c41）と全部同じ。
