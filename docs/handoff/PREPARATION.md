# 準備（リポジトリで制作を続けるために）

リポジトリ：`sayaborg/thirdlaw`（非公開）。

## 渡すもの

| ファイル | 中身 | 行き先 |
|---|---|---|
| `thirdlaw_repo.zip` | 一式（物理、画面の雛形、ステージ1 の地形と配置、テスト、道具、解析の台本、文書、原作から取り出した絵とデータ、仮の絵） | リポジトリの最上位にそのまま展開してコミット |

ROM は入れていない。解析を続ける環境には、手持ちの ROM を別に置く（リポジトリの外、または `local/`）。

## 決まったこと（2026-11-28）

- リポジトリは**非公開**にする。
- 原作から取り出した絵とデータを、リポジトリの `assets/original/` に入れる。
- 名前は、プロジェクトが「ASSAULT SUITS: THIRD LAW」、リポジトリが `thirdlaw`。

## 公開するときに必ずすること

原作の絵は履歴に残る。公開の前に、次のどちらかを行う。

1. 新しいリポジトリを作り、`assets/original/` を除いた中身だけを最初のコミットとして入れ直す（簡単で確実）。
2. 履歴から `assets/original/` を消してから公開に切り替える。

そのために、原作のものは `assets/original/` の外に置かない決まりにしてある（`CLAUDE.md`）。原作の絵なしでも、仮の絵で動く（`python3 tools/build.py --placeholder`）。

## 手順

1. `thirdlaw_repo.zip` をリポジトリに展開し、最初のコミットにする（Code に渡す指示文の「最初の作業」）。
2. `python3 tools/build.py` で `dist/thirdlaw_dev.html` ができる。試作23 とまったく同じものができることを確認済み。
3. `sh tests/run_all.sh` で物理のテストが通ることを確認する（Node.js が要る）。

## 残っている判断

- claude.ai のプロジェクトの文書（45 本）をリポジトリへ写すか。経緯と解析の詳細はそちらにある。次のスレッドの最初の作業として、`docs/project/` へ写すことを勧める。

## 環境に要るもの

- Node.js（テスト）。Python 3 と Pillow（組み立て、仮の絵）。
- 解析を続ける場合：Python の `stable-retro`（snes9x）、`numpy`。画面の確認に `playwright`（任意）。
- `romtools/emu.py` の `ROM` に、手持ちの ROM の場所を書く。
