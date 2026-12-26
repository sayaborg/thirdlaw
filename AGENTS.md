# 作業を始める前に

[現在の成果と起動方法](README.md) → [次の課題](docs/PLAN.md) → [変更先と物理の規則](docs/DESIGN.md) の順に読む。日本語で結論から説明し、決定と提案を区別する。

## 決定事項

- 開発は `stage2-zero-g`。開始時に `git status -sb` と `git log -1 --oneline` で枝と未保存の作業を確認する。`main` は節目の版、`gh-pages` は配信専用。引き継ぎ時は資料と環境構築ツールのある枝 [`claude/project-thread-qcc016`](https://github.com/sayaborg/thirdlaw/tree/claude/project-thread-qcc016) も伝える。現行の手順は開発枝だけで読める。
- 原作の挙動と物理を優先する。実機・エミュレーター・開発版を区別し、同じ初期条件と入力で比較する。力の出所、作用点、運動量、エネルギーを確認する。面ごとの例外を増やさず、共通の仕組みで直す。
- 物理で説明できない効果は採用しない。V-SHIELD は廃止。SCREEN と SCREEN_2 も採用しない。通常の盾は接触で防ぐ。
- ROM はリポジトリ外に置く。その他のプロジェクトファイルはリポジトリで管理し、開発用素材の公開範囲は限定しない。

## 実装と検証

リポジトリ直下で実行する。ビルドは Python 3、テストは Node.js 22 以上、Bash、GNU coreutils を使う。ROM なしで着手できる。原作を再計測する場合は[比較手順](docs/VERIFY.md)を参照。

```sh
python3 tools/build.py
python3 tools/make_l2wpn.py --check
node tests/l2_rocks.js
node tests/l2_zgboost.js
node tests/l2_r28_hit.js
```

ソース変更後は先に再ビルドし、対象のテストと `sh tests/run_all.sh` を実行する。長時間かかるため、終了コードとスキップ数も確認する。並列数は `JOBS` で調整できる。

物理の変更では歩行・跳躍・着地・転倒を比較する。進行や地形を変えた場合の補助確認として `sh tools/play_all.sh` で全 40 面の結果を数える。単独なら `node tools/playthrough.js l:5 36000`。進行が遅い面は `PLAY_TRACE=l2:6 sh tools/play_all.sh` のように指定し、1800 フレームごとの位置と目的番号を標準エラーで確認する。自動操縦は耐久と弾を補充するため、通常プレイの難易度は測れない。

試作番号は `tools/build.py` の `VER` で管理する。変更した仕様と現状を更新し、完了した課題は残作業から削除する。履歴やログは追記しない。

## ブラウザと配信

[ローカル起動](README.md)後、別の端末で実行する。Python の `playwright` と Chromium が必要。インストール済みの `chromium` が PATH にあればそれを使う。

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tools/check_pages.py 'http://127.0.0.1:8124/?dev=1' --missions --coast --r25
```

配信時は `dist/` の `index.html`、`thirdlaw_dev.html`、`sound/`、`movie/` を `gh-pages` のルートに同期し、`.nojekyll` を残す。通常 URL は公開準備中の案内を維持する。Pages のデプロイ成功後に[開発版](https://sayaborg.github.io/thirdlaw/?dev=1)の試作番号と実際の操作を確認する。

```sh
python3 tools/check_pages.py --missions --coast --climb --gun --r25 --hop --guard --rush
```

各オプションは `python3 tools/check_pages.py --help` を参照。全22ミッションの出撃・一時停止・再開と、最後まで遊べるかの確認は分けて報告する。
