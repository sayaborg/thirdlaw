# 重装機兵 THIRD LAW（ASSAULT SUITS: THIRD LAW）

メサイヤの「重装機兵」シリーズ 3 作品（重装機兵ヴァルケン、重装機兵レイノス2、重装機兵レイノス）を、**一つの物理**で通して遊べるようにする**非公式のファンゲーム**です。権利者とは関係ありません。

- 機体には質量があり、脚で地面を押し、噴射の反作用で動き、撃てば反動を受けます。THIRD LAW は作用・反作用の法則のことです。
- ステージ（地形・当たり・敵の配置と考え方）は原作を解析して再現します。

## 開発・公開方針（決定）

GitHub Pages の `/?dev=1` で開発版を開き、実ブラウザで挙動を確認できることを開発の前提とする。プロジェクトサイトでの確認先は `/thirdlaw/?dev=1`。まずこの環境を整え、次にスプライトを高精細化し、音を差し替えて公開版に仕上げる。

開発用素材の公開範囲は限定しない。ROM はリポジトリに置かず、それ以外のプロジェクトファイルはすべて置く。`assets/original/` とその履歴は公開時も残す。

## 状態

引き継ぎ時点は試作 669・設計の見直し 169（2026-12-25）。

- 3 作品の面 40（ヴァルケン 18、レイノス 15、レイノス2 7）を、22 のミッションとして選べます。
- 機体は主人公機 3 機（ヴァルケン、レイノス、レイノス2）と、レイノス2 の機体 8 機から選べます。どの面にも、どの機体でも出られます。
- 人型の敵の多くは、自機と同じ物理と脚で動きます。
- 武器の強さは、弾のエネルギー（J）で 3 作をそろえる途中です。
- 人の手で通して遊んだ確認は、まだありません。

今の状態のまとめは `docs/STATUS.md`、これからの計画は `docs/PLAN.md`、文書の一覧は `docs/INDEX.md`。

## 動かし方

```
python3 tools/build.py                 # dist/thirdlaw_dev.html（原作の絵）
python3 tools/build.py --placeholder   # dist/thirdlaw.html（仮の絵）
sh tests/run_all.sh                    # 物理のテスト（Node.js）
python3 tools/tuner/build_tuner.py     # dist/mech_tuner.html（関節と噴射口の位置を決める画面）
python3 tools/make_placeholder_art.py  # 仮の絵を作り直す（地形を変えたとき）
```

できた HTML をブラウザで開きます。A/D 歩く、W ジャンプ（押し続けると噴射）、S しゃがむ、Shift ローラー、C 盾、マウスで照準、左クリックで撃つ、右クリックか E で主砲、Q で武器の切り替え、G で無敵、J で開発用の表示、T でスロー（1/4 の速さ）。タッチでも操作できます。画面の上の欄で、面・ミッション・機体・重力・敵の武器を選びます。

## 中身

| 場所 | 内容 |
|---|---|
| `src/sim.js` | 物理（機体、脚、噴射、反動、敵）。Node.js でもブラウザでも動く |
| `src/page.html` | 画面の雛形（描画、入力、HUD） |
| `src/stage1.js`・`stage1boss.js`・`stage2.js`・`stage3.js` | ヴァルケン ステージ1〜3（ステージ1 の当たりと配置は `assets/original/stage1data.js`、仮の地形は `assets/placeholder/stage1data.js`） |
| `src/vscene.js` | ヴァルケンの場面 4〜17 と、レイノス2 の任務 1〜7 |
| `src/leynos1.js`・`src/leynos.js` | レイノスの 1 面目と共通の道具、残りの面 |
| `assets/original/` | 原作から取り出した絵とデータ（`art.json`、マップ画像、部品の絵、エミュレータの状態ファイル） |
| `assets/placeholder/` | 仮の絵（`tools/make_placeholder_art.py` が作る） |
| `tests/` | 測定とテスト |
| `tools/` | 組み立て、調整画面、調整に使った台本 |
| `romtools/` | 原作の解析に使った自作の道具（逆アセンブラ、RAM への書き込みなど）。ROM は含まない |
| `docs/` | 設計と引き継ぎ |

作業を続けるときは、`CLAUDE.md`（決まり）→ `docs/NEXT_THREAD.md`（引き継ぎと環境の作り方）→ `docs/STATUS.md` → `docs/PLAN.md` の順に読みます。試作ごとの記録と数値は `docs/HANDOFF.md`。
