# このリポジトリで作業するときの決まり

製品：**重装機兵 THIRD LAW**（非公式のファンゲーム）。メサイヤの重装機兵シリーズ 3 作品を一つの物理で再現する。
まず `docs/HANDOFF.md` を読むこと。決定の経緯と数値はそこにある。

## 絶対に守ること

1. **原作から取り出したものは `assets/original/` にだけ置く。** 絵、音、マップの画像、エミュレータの状態ファイル。このリポジトリは今は非公開だが、いずれ公開する。そのとき `assets/original/` と、それを含む履歴を取り除く。だから、原作の絵やデータを他の場所（`src/`、`docs/`、`tests/`、仮の絵）に写したり埋め込んだりしない。`dist/` はコミットしない。**ROM はコミットしない。** リポジトリを公開に切り替える操作、原作のものを外へ出す操作はしない（ユーザーが行う）。
2. **物理で嘘をつかない。** 2 次元の物理で説明できない力を足さない。演出は演出として分ける。
3. **数値を変えたら必ず測る。** `sh tests/run_all.sh`。歩き・ジャンプ・着地・転倒の回数を、変える前と後で比べて報告する。歩きの調整は敏感で、少し変えると逆に悪くなる。
4. **ユーザーが「今の釣り合いを保つ」と決めたものを勝手に変えない。** 主噴射の位置と強さ、反動の大きさ。
5. **`P`／`B` の値の行の途中に `//` のコメントを書かない。** 後ろの値がコメントになって消え、NaN になる事故が 2 回あった。コメントは行の末尾か別の行に。変更後は値の抜けの検査（run_all.sh の最初の項目）を通す。

## 作業の進め方

- ユーザーへの説明は日本語。平易に、結論から。
- 決定（ユーザーが決めたこと）と案（こちらの提案）を区別して書く。
- 原作の数値は、プログラムの値と実測の両方で確かめる。片方だけのときはそう書く。
- 間違いに気づいたら、文書に訂正を残す（古い記述を黙って消さない）。
- コミットは小さく、何を変えて何を測ったかを書く。

## 構成

- `src/sim.js`：物理。`B` が基準の値（11 px ＝ 1 m の頃の単位）、`setWorld(g)` が長さを `PXM`×11 倍して `P` に入れる（`PXM` は絵の 1 px の長さ。縮尺はこの定数だけで決める。今は 0.14 m）。機体ごとの値の組は `PSETS`（`player`＝`valken`・`suit`・`walker`・`leynos`・`l2`・`lysuit`・`lyally`・`lyallyd`）で、`useP()` で切り替えて `step()` を呼ぶ。敵の機体も `stepSuit` で同じ物理を使う。武器は `VWPN`（ヴァルケン）・`LWPN`（レイノス）・`L2WPN`（レイノス2）、傷と押す力は運動エネルギー（J）で数える（換算は `docs/handoff/weapon-scale-proposal.md`）。
- `src/page.html`：`/*ART*/` `/*SIM*/` `/*STAGE*/` の 3 か所を `tools/build.py` が埋める。絵は `assets/original/art.json`（原作の絵）。`--placeholder` を付けると `assets/placeholder/art.json`（仮の絵）。出来上がりは `dist/thirdlaw_dev.html`。
- 絵を足すとき：`src/page.html` が使う名前を、仮の絵（`tools/make_placeholder_art.py` の `SPEC`）にも必ず足す。仮の絵は単純な図形だけにする。原作の絵をなぞった形・色にしない。
- ヴァルケン：`src/stage1.js`・`src/stage1boss.js`（ステージ1。当たりと配置は `assets/original/stage1data.js`、仮は `assets/placeholder/stage1data.js`）、`src/stage2.js`、`src/stage3.js`、`src/vscene.js`（`VS`：場面 4〜17）。
- レイノス：`src/leynos1.js`（1 面目と、敵・味方の共通の道具 `kit`）、`src/leynos.js`（`LS`：残りの場面。面ごとの進行は `SC['場面']`）。
- レイノス2：`src/vscene.js` の中（任務 1〜7。歩く機体 `l2w` など）。
- データは `tools/make_*.py`・`tools/add_*.py` が `assets/original/` に作る。原作の値が未確認のまま置いた所には【仮】、こちらで足した決まりには【案】と書く。
- `tests/`：`require('../src/sim.js')`。全部は `sh tests/run_all.sh`（5 分ほど）。描画の確かめは `tests/page_smoke.js`・`tests/vscene_smoke.js`。測定の出力は `docs/handoff/measure/` に残す。
- `romtools/`：解析の道具（`emu.py`：SFC・MD、`saturn_emu.py`：サターン、逆アセンブラ `dis65816.py`・`leynos_dis.py`・`sh2dis.py`）。ROM・ディスク・BIOS の場所は各自の環境に合わせる（リポジトリの外に置く）。状態ファイルは `assets/original/romdata/states/`。台本は `st_*.bin` を同じフォルダから読む書き方なので、使うときに場所を合わせる。
- 文書：入口は `docs/STATUS.md`（今の状態）・`docs/PLAN.md`（計画と、決めていただくこと）・`docs/HANDOFF.md`（決定の経緯と数値）・`docs/INDEX.md`（文書の一覧）。

## 段階

今の計画は `docs/PLAN.md` の 2 章（2026-12-04 の目標から立てた段階 1〜7）。
1 足場を固める → 2 武器の強さの統一 → 3 敵を同じ物理と武器へ → 4 機体・武器・ミッションの残り → 5 解析の残り → 6 動きの調整（解析のあと） → 7 製品にするかの判断と公開版。
最初の段階 A〜H（`docs/HANDOFF.md` の 7 章）は、A〜G をおおむね終えた。H（絵の描き直しと公開）は段階 7 に入っている。
