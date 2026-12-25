# 開発手順

[README](README.md) で起動方法、[設計](docs/DESIGN.md) で変更先、[残作業](docs/PLAN.md) で優先順位を確認する。説明は日本語で結論から。決定と提案を区別する。

## 変更と確認

1. `stage2-zero-g` の最新から作業する。`main` は節目の版、`gh-pages` は配信専用。
2. 不具合を再現し、同じ条件で変更前後を測る。共通の仕組みで直し、面ごとの例外を増やさない。
3. ソースを変えたら先にビルドする。リポジトリ直下で以下を実行する（Python 3、Node.js、Bash、GNU coreutils）。
   ```sh
   python3 tools/build.py
   sh tests/run_all.sh
   ```
4. 物理の変更では歩行・跳躍・着地・転倒を比較する。進行や地形を変えたら `sh tools/play_all.sh` で全 40 面の結果を数える。単独なら `node tools/playthrough.js l:5 36000`。自動操縦は耐久と弾を補充するため、通常プレイの難易度は測れない。
5. 変更に関係する仕様と未完了項目だけを書き直す。完了項目は削除し、経緯や測定ログは文書に追記しない。試作番号は `tools/build.py` の `VER` で管理する。

## ROM と照合する場合

- 解析用の Python 環境に `stable-retro==1.0.2`、`capstone`、`Pillow` を入れる。環境変数 `LEYNOS_ROM` と `VALKEN_ROM` は展開済み ROM の絶対パス。通常のビルド・テストには不要。
- 静的な値とエミュレータの挙動を照合する。例として `python3 romtools/leynos_dis.py 4298 34` で合流処理を読み、`romtools/leynos_watch.py` で状態を追う。状態ファイルは `assets/original/romdata/states/`。補助実験は `romtools/scratch/verify/` にあり、個別のパス指定が必要なものもある。
- レイノス2 は `romtools/saturn_emu.py` にコア・BIOS・ディスク・保存先を設定する。状態は使うファイルだけを作業先で展開する。

## 配信

開発用素材の公開範囲は限定しない。ROM はリポジトリ外に置き、それ以外のプロジェクトファイルはリポジトリで管理する。

配信時はビルドした `dist/` の `index.html`、`thirdlaw_dev.html`、`sound/`、`movie/` を `gh-pages` のルートに同期し、`.nojekyll` を残す。Pages のデプロイ成功後、[開発版](https://sayaborg.github.io/thirdlaw/?dev=1) で選択・出撃・移動・射撃・音声の読み込みを実ブラウザで確認する。
