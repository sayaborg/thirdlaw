# 原作との比較

開発版のテストは今の時期は行わない（[AGENTS.md](../AGENTS.md)）。原作の解析と、原作との比較は続ける。ここでは原作の ROM を使ってエミュレーターで再計測する。実機は使わない。コマンドはリポジトリ直下で必要な項目だけ実行する。

## 環境

展開済みなら `python3 tools/check_env.py` で3作品の起動を確認する。既定の場所は `../local-rom/`。変更する場合は `THIRDLAW_ROM_DIR` にリポジトリ外の絶対パスを設定する。

初回は次のファイルを同じフォルダに置き、Linux で `/path/to/archives` をそのパスに置き換える。

- `Juusou Kihei Valken Japan.zip`
- `Juusou Kihei Leynos Japan.zip`
- `Assault_Suit_Leynos_2_Japan.zip` または分割ファイル一式（`.part_aa` から `.part_ap`）
- `Saturn.7z.zip`

```sh
python3 -m venv ../thirdlaw-venv
. ../thirdlaw-venv/bin/activate
python3 -m pip install stable-retro==1.0.2 capstone py7zr numpy Pillow
sh tools/setup_env.sh /path/to/archives
```

[セットアップ](../tools/setup_env.sh)は保存状態も展開し、最後に起動を確認する。以降は仮想環境を有効にして使う。パスの定義は [rom_paths.py](../romtools/rom_paths.py)。補助実験の一部には固定パスが残る。

## 任務2の落石

```sh
python3 romtools/scratch/verify/l2rocktrack.py 500 14 > /tmp/thirdlaw-rocks.json
node tests/l2_rocks.js
```

Python は77軌道、計12,834フレームを出力する。初回の4軌道は初速を維持し、以降は開始時の岩の初速を原作の範囲内で変える。各軌道の `t` はフレーム、横位置、下方向の位置、横速度、下方向の速度の順。単位は px と px/f。原作の岩は約 11 倍の重力で落ち、当たっても速さを失わないので、開発版とは所要時間や到達数を合わせない。`l2_rocks.js` は最初に当たるまでの弧、エネルギー、分裂前後の運動量を確かめる。Node.js はリポジトリ内の [比較データ](../tests/fixtures/l2_rocks.json) を読む。再計測結果は自動で反映されない。

## 項目別コマンド

Python の出力を引数に取るテストは、同じ組のコマンドを上から実行する。条件変更時は比較用のファイルも作り直す。

### ヴァルケンとレイノス

```sh
python3 romtools/leynos_verify.py L59
python3 romtools/scratch/verify/vwalkershield.py
node tests/v_walker_guard.js
python3 romtools/scratch/verify/v14rush.py --profile
node romtools/scratch/verify/v14rush_proto.js --profile
```

### 無重力・気流・過熱

```sh
python3 romtools/scratch/verify/l2zgboost.py 0 16 24
python3 romtools/scratch/verify/l2zgboost.py --axes
python3 romtools/scratch/verify/l2coast.py
python3 romtools/scratch/verify/l2coast.py --wind
node tests/l2_zgboost.js
```

### 盾と修理

```sh
python3 romtools/scratch/verify/lregen.py --shield
python3 romtools/scratch/verify/l2repairbody.py --steps
python3 romtools/scratch/verify/l2repairbody.py --allocation --steps 120
python3 romtools/scratch/verify/l2shieldbox.py
python3 romtools/scratch/verify/l2shieldmsl.py
python3 romtools/scratch/verify/l2shieldmsl.py l2_run_m1_4500 体 -
```

### 照準と初弾

```sh
python3 romtools/scratch/verify/l2armroot.py l2_duel_m3_r4 640
node tests/l2_guns.js
python3 romtools/scratch/verify/l2gunorigin.py --fixed
python3 romtools/scratch/verify/l2gunlife.py
python3 romtools/scratch/verify/l2gunpose.py
python3 romtools/scratch/verify/l2gundisplay.py
python3 romtools/scratch/verify/l2gunedge.py
node tests/l2_shot_edge.js
```

### R25の発進・接触と味方の射撃

```sh
python3 romtools/scratch/verify/l2sortie.py
python3 romtools/scratch/verify/l2sortie.py --deck
node tests/l2_allies.js
node tests/l2_suit_contact.js
node tests/l2_formation.js
python3 romtools/scratch/verify/l2r25fly.py > /tmp/thirdlaw-r25.json
node tests/l2_r25_motion.js /tmp/thirdlaw-r25.json
node tests/l2_sortie.js /tmp/thirdlaw-r25.json
python3 romtools/scratch/verify/l2allyfire.py > /tmp/thirdlaw-ally.json
node tests/l2_ally_fire.js /tmp/thirdlaw-ally.json
```

### R28の跳躍と被弾

```sh
python3 romtools/scratch/verify/l2_r28jump.py --motion > /tmp/thirdlaw-r28.json
node tests/l2_r28_motion.js /tmp/thirdlaw-r28.json
python3 romtools/scratch/verify/l2_r28impact.py > /tmp/thirdlaw-r28-hit.json
node tests/l2_r28_hit.js /tmp/thirdlaw-r28-hit.json
```

### R14・R16・QZの移動

```sh
python3 romtools/scratch/verify/l2r14fly.py --motion > /tmp/thirdlaw-r14.json
node tests/l2_r14_motion.js /tmp/thirdlaw-r14.json
node tests/l2_fly.js
python3 romtools/scratch/verify/l2r16.py l2_run_m6_6000 60 --trace 105 > /tmp/thirdlaw-r16.json
node tests/l2_patrol.js /tmp/thirdlaw-r16.json
python3 romtools/scratch/verify/l2qzcharge.py --motion > /tmp/thirdlaw-qz.json
node tests/l2_qz_motion.js /tmp/thirdlaw-qz.json
```

### 散布・連続被弾・接触順

```sh
python3 romtools/scratch/verify/l2gunspread.py > /tmp/thirdlaw-spread.txt
node tests/l2_spread.js /tmp/thirdlaw-spread.txt
for k in 10 28 29 30 31 32 33 34; do python3 romtools/scratch/verify/l2gguns.py "$k" 30 16; done
python3 romtools/scratch/verify/l2gguns.py 28 30 5 729
node tests/l2_pellets.js
node tests/l2_incoming.js
python3 romtools/scratch/verify/l2hitgap.py
node tests/l2_hitgap.js
node tests/l2_impact.js
python3 romtools/scratch/verify/l2shotstep.py l2_run_m1_12000 240
node tests/l2_enemy_impact.js
python3 romtools/scratch/verify/l2shotorder.py
node tests/l2_contact_order.js
node tests/l2_crossing.js
```

### 反動・損傷・誘導弾

```sh
python3 romtools/scratch/verify/l2r14fire.py l2_run_m5_4500 l2_run_m5_6000
node tests/l2_enemy_launch.js
node romtools/scratch/verify/l2mass_proto.js
python3 romtools/scratch/verify/l2launchkick.py l2_go_m7 --weapon 60 --right --trace
python3 romtools/scratch/verify/l2launchkick.py l2_go_m7 --weapon 11 --right --fixed --trace
node tests/l2_muzzle_speed.js
# --sync-missiles は既存の誘導弾と新たな発射の初期値だけを渡す。射線から外す比較は --no-missiles。
# --fixed は初期位置、--level は照準、--no-spread は弾道の散らばりを固定。各フレームは --trace。
python3 romtools/scratch/verify/l2dmgdist.py 47,11,13,35 --compare --sync-missiles --fixed --level --no-spread
node tests/l2_muzzle.js
node tests/l2_missile.js
python3 romtools/scratch/verify/l2duel1msl.py --trace > /tmp/thirdlaw-launch.txt
node tests/l2_launch.js /tmp/thirdlaw-launch.txt
node tests/l2_guard.js
node tests/who_hit.js
```

### 装備と配分

```sh
python3 romtools/scratch/verify/l2weaponpower.py
python3 romtools/scratch/verify/l2allocation.py > /tmp/thirdlaw-power.txt
python3 romtools/scratch/verify/l2prepkeys.py --all > /tmp/thirdlaw-gear.txt
node tests/l2_power.js /tmp/thirdlaw-power.txt /tmp/thirdlaw-gear.txt
```

### レイノスの連続跳躍

```sh
python3 romtools/scratch/verify/lyhoptrack.py --series
```

### G-SONICと機動性

```sh
python3 romtools/scratch/verify/l2sonic.py
python3 romtools/scratch/verify/l2mobile.py --bodies > /tmp/thirdlaw-mobile.txt
python3 romtools/scratch/verify/l2mobile.py --expanded > /tmp/thirdlaw-expanded.txt
node tests/l2_mobile.js /tmp/thirdlaw-mobile.txt /tmp/thirdlaw-expanded.txt
```

G-SONIC の絵の再抽出には `python3 romtools/scratch/verify/l2sonic.py --export` を使う。その後に `python3 tools/add_leynos2_body.py` を実行する。
