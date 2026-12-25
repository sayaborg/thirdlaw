# 設計

入力 → 世界の更新 → 描画・音声の順に処理する。画面とテストは同じ世界を動かす。

| 変更したいもの | 入口 |
|---|---|
| 起動・操作・描画・音声 | `pages/index.html` が開発版を選択。`src/page.html` が入力と表示を担当 |
| ミッション・機体・装備・勝敗 | `src/game.js` の `MISSIONS`、`STAGES`、`MECHS`、`GAMES` |
| 運動・武器・被弾 | `src/sim.js` の `PDEF`、`KITS`、`KINDS`、`struck` |
| 各面の進行 | `src/` のヴァルケンは `stage*.js`・`vscene.js`、レイノスは `leynos*.js`、レイノス2 は `l2scene.js` |
| カメラ・地形・会話 | `src/cam.js`、`src/field.js`、`src/talk.js`、`src/note.js` |
| 素材とビルド | `assets/original/` の絵・面・音声・動画を `tools/build.py` が組み立てる。仮素材は `assets/placeholder/` と `--placeholder` |
| 検証 | `tests/world.js` の `play` で世界を作り、`frame` で 1 フレーム進める。測定用データは `tests/fixtures/` |

スプライトは `assets/original/` の `cells/`（部品）、`frames/`（コマ）、`sprites/`（画像）、`bg/`（背景）を参照する。表示の基準点は `artmeta.js`、画像本体は `art.json` にある。関節位置の確認には `python3 tools/tuner/build_tuner.py` を使う。

## 共通の規則

- `makeWorld` → `applyMech` → `tick` → `after`。1 フレームは 1/60 秒、物理は 1/240 秒ずつ 4 回進める。
- 地図は左上原点の px、物理は上向きが正の m。1 px はヴァルケン 14 cm、レイノス 19 cm、レイノス2 16 cm。原作の自機基準点は `origY` を使う。
- 自機と敵で脚・噴射・反動の物理を共有する。質量は胴体と足先に持たせる。演出で物理を補正しない。主噴射の位置・強さと反動の大きさは固定。
- 敵の目標軌道は `e.plan`、実際の移動は機体の物理が決める。地形への接触と目標の到達を区別する。
- 武器は機体に属する。威力と耐久は J、反動は運動量で扱う。発射は `foeShot` または `shotOut` に集約する。
- `P`・`B` の定義中の行コメントは値の後か独立した行に置く。生成された表は生成元から更新する。
