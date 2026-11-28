# 重装機兵 THIRD LAW（ASSAULT SUITS: THIRD LAW）

メサイヤの「重装機兵」シリーズ 3 作品（重装機兵ヴァルケン、重装機兵レイノス2、重装機兵レイノス）を、**一つの物理**で通して遊べるようにする**非公式のファンゲーム**です。権利者とは関係ありません。

- 機体には質量があり、脚で地面を押し、噴射の反作用で動き、撃てば反動を受けます。THIRD LAW は作用・反作用の法則のことです。
- ステージ（地形・当たり・敵の配置と考え方）は原作を解析して再現します。
- **このリポジトリは非公開です。** 開発のために、原作から取り出した絵とデータを `assets/original/` に入れています。**公開するときは、このフォルダと、それを含む履歴を必ず取り除きます**（公開する版の絵はすべて描き直します）。ROM は入っていません。
- 公開に備えて、原作の絵を使わない仮の絵（単純な四角。`assets/placeholder/`）でも動くようにしてあります。

## 状態

試作の段階。ヴァルケンのステージ1 が途中まで遊べます。無重力の試験場（噴射口 3 基で動く。段階 A）に、開いたときの入り口から入れます。

## 動かし方

```
python3 tools/build.py                 # dist/thirdlaw_dev.html（原作の絵とステージ）
python3 tools/build.py --placeholder   # dist/thirdlaw.html（仮の絵と仮のステージ）
sh tests/run_all.sh                    # 物理のテスト（Node.js）
python3 tools/tuner/build_tuner.py     # dist/mech_tuner.html（関節と噴射口の位置を決める画面）
python3 tools/make_placeholder_art.py  # 仮の絵を作り直す（仮のステージを変えたとき）
```

できた HTML をブラウザで開きます。A/D 歩く、W ジャンプ（押し続けると噴射）、S しゃがむ、Shift ローラー、マウスで照準、左クリックでバルカン、右クリックで主砲、J で開発用の表示。無重力の試験場では W/A/S/D で押したい向き（8 方向）、T で「自動で止める」の入り切り。

## 中身

| 場所 | 内容 |
|---|---|
| `src/sim.js` | 物理（機体、脚、噴射、反動、敵）。Node.js でもブラウザでも動く |
| `src/arena.js` | 無重力の試験場（壁と岩。原作のデータは使わない） |
| `src/page.html` | 画面の雛形（描画、入力、HUD） |
| `src/stage.js` | ステージの読み込み（当たりの四角を物理の形に直す）。地形と配置の中身は `assets/original/stage1.js`（原作）か `assets/placeholder/stage1.js`（仮） |
| `assets/original/` | 原作から取り出した絵とデータ（`art.json`、マップ画像、部品の絵、エミュレータの状態ファイル）。**公開前に取り除く** |
| `assets/placeholder/` | 仮の絵（`tools/make_placeholder_art.py` が作る）と仮のステージ（`stage1.js`。原作の地形を使わない単純な地形） |
| `tests/` | 測定とテスト |
| `tools/` | 組み立て、調整画面、調整に使った台本 |
| `romtools/` | 原作の解析に使った自作の道具（逆アセンブラ、RAM への書き込みなど）。ROM は含まない |
| `docs/` | 設計と引き継ぎ |

設計の全体は `docs/HANDOFF.md` から。
