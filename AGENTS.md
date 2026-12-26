# 開発手順

[README](README.md) で起動方法、[設計](docs/DESIGN.md) で変更先、[残作業](docs/PLAN.md) で優先順位を確認する。説明は日本語で結論から。決定と提案を区別する。

## 変更と確認

1. `stage2-zero-g` の最新から作業する。`main` は節目の版、`gh-pages` は配信専用。引き継ぎ時は資料と環境構築ツールのある枝 [`claude/project-thread-qcc016`](https://github.com/sayaborg/thirdlaw/tree/claude/project-thread-qcc016) も伝える。
2. 原作との動作比較と、力・運動量・エネルギーの検証を優先する。原作にあっても物理で説明できない挙動は採用しない。計測元が実機・エミュレーター・開発版のどれかを明記し、同じ条件で変更前後を測る。共通の仕組みで直し、面ごとの例外を増やさない。
3. ソースを変えたら先にビルドする。リポジトリ直下で以下を実行する（Python 3、Node.js 22 以上、Bash、GNU coreutils）。
   ```sh
   python3 tools/build.py
   python3 tools/make_l2wpn.py --check
   sh tests/run_all.sh
   ```
4. 物理の変更では歩行・跳躍・着地・転倒を比較する。進行や地形を変えた場合の補助確認として `sh tools/play_all.sh` で全 40 面の結果を数える。単独なら `node tools/playthrough.js l:5 36000`。進行が遅い面は `PLAY_TRACE=l2:6 sh tools/play_all.sh` のように指定し、1800 フレームごとの位置と目的番号を標準エラーで確認する。自動操縦は耐久と弾を補充するため、通常プレイの難易度は測れない。
5. 変更に関係する仕様と未完了項目だけを書き直す。完了項目は削除し、経緯や測定ログは文書に追記しない。試作番号は `tools/build.py` の `VER` で管理する。

## ROM と照合する場合

通常のビルドに ROM は不要。解析時は 3 作品の ZIP（レイノス2 は分割のままでも可）と `Saturn.7z.zip` を同じフォルダに置く。Linux の Python 仮想環境で実行する。

```sh
python3 -m pip install stable-retro==1.0.2 capstone py7zr numpy Pillow
sh tools/setup_env.sh /path/to/archives
python3 romtools/leynos_verify.py L59
python3 romtools/scratch/verify/vwalkershield.py
node tests/v_walker_guard.js
python3 romtools/scratch/verify/v14rush.py --profile
node romtools/scratch/verify/v14rush_proto.js --profile
python3 romtools/scratch/verify/l2zgboost.py 0 16 24
python3 romtools/scratch/verify/l2zgboost.py --axes
python3 romtools/scratch/verify/l2coast.py
python3 romtools/scratch/verify/l2coast.py --wind
node tests/l2_zgboost.js
python3 romtools/scratch/verify/lregen.py --shield
python3 romtools/scratch/verify/l2repairbody.py --steps
python3 romtools/scratch/verify/l2repairbody.py --allocation --steps 120
python3 romtools/scratch/verify/l2shieldbox.py
python3 romtools/scratch/verify/l2shieldmsl.py
python3 romtools/scratch/verify/l2shieldmsl.py l2_run_m1_4500 体 -
python3 romtools/scratch/verify/l2armroot.py l2_duel_m3_r4 640
node tests/l2_guns.js
python3 romtools/scratch/verify/l2gunorigin.py --fixed
python3 romtools/scratch/verify/l2gunlife.py
python3 romtools/scratch/verify/l2gunpose.py
python3 romtools/scratch/verify/l2gundisplay.py
python3 romtools/scratch/verify/l2gunedge.py
node tests/l2_shot_edge.js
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
python3 romtools/scratch/verify/l2_r28jump.py --motion > /tmp/thirdlaw-r28.json
node tests/l2_r28_motion.js /tmp/thirdlaw-r28.json
python3 romtools/scratch/verify/l2r14fly.py --motion > /tmp/thirdlaw-r14.json
node tests/l2_r14_motion.js /tmp/thirdlaw-r14.json
node tests/l2_fly.js
python3 romtools/scratch/verify/l2r16.py l2_run_m6_6000 60 --trace 105 > /tmp/thirdlaw-r16.json
node tests/l2_patrol.js /tmp/thirdlaw-r16.json
python3 romtools/scratch/verify/l2qzcharge.py --motion > /tmp/thirdlaw-qz.json
node tests/l2_qz_motion.js /tmp/thirdlaw-qz.json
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
python3 romtools/scratch/verify/l2weaponpower.py
python3 romtools/scratch/verify/l2allocation.py > /tmp/thirdlaw-power.txt
python3 romtools/scratch/verify/l2prepkeys.py --all > /tmp/thirdlaw-gear.txt
node tests/l2_power.js /tmp/thirdlaw-power.txt /tmp/thirdlaw-gear.txt
python3 romtools/scratch/verify/lyhoptrack.py --series
python3 romtools/scratch/verify/l2sonic.py
python3 romtools/scratch/verify/l2mobile.py --bodies > /tmp/thirdlaw-mobile.txt
python3 romtools/scratch/verify/l2mobile.py --expanded > /tmp/thirdlaw-expanded.txt
node tests/l2_mobile.js /tmp/thirdlaw-mobile.txt /tmp/thirdlaw-expanded.txt
```

G-SONIC の絵の再抽出には `l2sonic.py --export` を使う。その後に `python3 tools/add_leynos2_body.py` を実行する。

展開先は `../local-rom/`（変更は `THIRDLAW_ROM_DIR`）。起動の再確認は `python3 tools/check_env.py`。個別のパスは `romtools/rom_paths.py` を参照。補助実験の一部には固定パスが残る。

## 配信

開発用素材の公開範囲は限定しない。ROM はリポジトリ外に置き、それ以外のプロジェクトファイルはリポジトリで管理する。

配信時はビルドした `dist/` の `index.html`、`thirdlaw_dev.html`、`sound/`、`movie/` を `gh-pages` のルートに同期し、`.nojekyll` を残す。Pages のデプロイ成功後、`python3 tools/check_pages.py` で[開発版](https://sayaborg.github.io/thirdlaw/?dev=1) の版・出撃・移動・射撃・加速・音声の読み込みを確認する。全 22 ミッションの出撃・一時停止・再開と機体設定の保存は `--missions`、ヴァルケン場面 14 の初回突進は `--rush`、レイノス第 6 面の敵の着地・跳躍・退場は `--hop`、建物の番人の初回跳躍は `--guard`、任務 7 の気流中の上昇は `--climb`、通常速度と制動・過熱後の慣性・気流中の落下は `--coast`、任務 1・7 の MG-100 の初弾は `--gun`、任務 5・6 の R25 の腕の描画・射出位置・反動は `--r25` で測る。ローカル版は引数に `http://127.0.0.1:8124/` を指定する。Python の `playwright` と Chromium が必要。
