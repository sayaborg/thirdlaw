# 作業を始める前に

[現在の成果と起動方法](README.md) → [次の課題](docs/PLAN.md) → [変更先と物理の規則](docs/DESIGN.md) の順に読む。日本語で結論から説明し、決定と提案を区別する。

## 今の時期：何を作るかを、作って遊びながら決める

K が「仕上げに入る」と言うまで続く決定。4 作品が共有する物理や操縦の変更にも、同じく当てはまる。

- **テストはしない。** 全テスト（`tests/run_all.sh`）、関係するテストだけの実行、自動操縦で面を通す確認（`tools/play_all.sh`）、転倒などの回数の比べ、クリアできるかの確認のどれもしない。マージや公開の条件にもしない。
- **新しいテストを足さない。** 今ある `tests/` は消さずに残す。仕上げに入ってからの回し方は、`tests/run_all.sh` と `tests/pick.js` の頭の注にある。
- **公開の前に見るのは 2 つだけ。** 画面が開くことと、変えた所が動くこと。
- 難しさの細かい調整はしない。不具合は、K が遊んで気になった物から直す。
- 頼まれていない確認や作業を足さない。
- 原作の解析と、原作との比較は続ける。

## 決定事項

- 開発は `stage2-zero-g`。開始時に `git status -sb` と `git log -1 --oneline` で枝と未保存の作業を確認する。`main` は節目の版、`gh-pages` は配信専用。引き継ぎ時は資料と環境構築ツールのある枝 [`claude/project-thread-qcc016`](https://github.com/sayaborg/thirdlaw/tree/claude/project-thread-qcc016) も伝える。現行の手順は開発枝だけで読める。
- 原作の挙動と物理を優先する。実機・エミュレーター・開発版を区別し、同じ初期条件と入力で比較する。力の出所、作用点、運動量、エネルギーを確認する。面ごとの例外を増やさず、共通の仕組みで直す。
- 物理で説明できない効果は採用しない。V-SHIELD は廃止。SCREEN と SCREEN_2 も採用しない。通常の盾は接触で防ぐ。
- ROM はリポジトリ外に置く。その他のプロジェクトファイルはリポジトリで管理し、開発用素材の公開範囲は限定しない。

## 実装と検証

リポジトリ直下で実行する。ビルドは Python 3、比較ツールは Node.js 22 以上を使う。ROM なしで着手できる。原作を再計測する場合は[比較手順](docs/VERIFY.md)を参照。

```sh
python3 tools/build.py
python3 tools/make_l2wpn.py --check
```

ソース変更後は再ビルドし、画面が開くことと、変えた所が動くことを見て、マージして配信する。確かめはこれだけにする（「今の時期」）。

試作番号は `tools/build.py` の `VER` で管理する。変更した仕様と現状を更新し、完了した課題は残作業から削除する。履歴やログは追記しない。

## ブラウザと配信

[ローカル起動](README.md)後、別の端末で実行する。Python の `playwright` と Chromium が必要。インストール済みの `chromium` が PATH にあればそれを使う。

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tools/check_pages.py 'http://127.0.0.1:8124/?dev=1'
```

配信時は `dist/` の `index.html`、`thirdlaw_dev.html`、`art/`、`sound/`、`movie/` を `gh-pages` のルートに同期し、`.nojekyll` を残す。`index.html` は開くたびに、置いてある `thirdlaw_dev.html` の印（ETag）を尋ねて番地に付けるので、版ごとに直す所は無い。通常 URL は公開準備中の案内を維持する。Pages のデプロイ成功後に[開発版](https://sayaborg.github.io/thirdlaw/?dev=1)の試作番号と実際の操作を確認する。

```sh
python3 tools/check_pages.py
```

オプションを付けた細かい測定（`--missions` など）は、今の時期は使わない。
