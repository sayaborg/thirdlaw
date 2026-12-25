# 新しいスレッドへの引き継ぎ（2026-12-12、試作 188 の時点。2026-12-16 の整理で、今の形に合わない所を直した）

> **今の状態（2026-12-16、試作 202）**：下の 1 章の文は、前のスレッドから新しいスレッドへ移るときに使った物（記録として残す）。今の状態は `docs/STATUS.md`、計画は `docs/PLAN.md`。変わった所：
> - ROM・ディスク・BIOS は claude.ai のプロジェクトのファイル `knowledge/ROMS/` にある（ユーザーに渡してもらう必要はない）。展開して 3.2 の置き場に置く。
> - PR のマージは Claude が行う（決定 2026-12-16。測定で動きが変わっていないことを確かめてから）。`main` へ入れる PR #1 は開いたまま。
> - `sh tests/run_all.sh` は 13 分ほど。前の出力は `docs/handoff/measure/` の一番新しい物（2026-12-16 は `run_all_review_20261216.txt`）と `diff` で比べる。
> - 試作の番号は複数のスレッドが同時に上げるとぶつかる。上げる前に `stage2-zero-g` を取ってきて確かめる。
> - 面ごとの違いは `src/page.html` の面の表 `STAGES`、機体の値の組は `src/sim.js` の表 `PDEF` に置く（2026-12-16 の整理。`docs/handoff/review-2026-12-16.md`）。

前のスレッド（claude.ai のプロジェクト「ASSAULT SUITS: THIRD LAW」）は破棄する。**続きに要る物は、すべてこのリポジトリにある。** この文書は、新しいスレッドの最初に読む物と、環境の作り方をまとめた物。

## 1. 新しいスレッドの最初のメッセージ（そのまま貼る）

---

「重装機兵 THIRD LAW」の制作を続けます。メサイヤの重装機兵シリーズ 3 作品（ヴァルケン・レイノス・レイノス2）を一つの物理で遊べるようにする、非公式のファンゲームです。

リポジトリ `sayaborg/thirdlaw`（非公開）の枝 `stage2-zero-g` を使います。最初に、次の順で読んでください。

1. `CLAUDE.md`（作業の決まり。「絶対に守ること」5 つ）
2. `docs/NEXT_THREAD.md`（この引き継ぎ。環境の作り方）
3. `docs/STATUS.md`（今の状態、私の決定の一覧、決まっていないこと）
4. `docs/PLAN.md`（これからの計画）

守ってほしいこと。
- 私が決めたこと（`docs/STATUS.md` の 6 章）を勝手に変えない。とくに、主噴射の位置と強さ、反動の大きさ。
- 決定（私が決めたこと）と案（あなたの提案）を分けて書く。
- 数値を変えたら `sh tests/run_all.sh` で測って、前後を比べて報告する。
- 原作から取り出した物は `assets/original/` にだけ置く。ROM は入れない。公開に切り替える操作はしない。
- 説明は日本語で、結論から、平易に。
- 任せた作業は、報告や確認のために手を止めず、終わりまで続ける。

最初の作業：環境を作り（`docs/NEXT_THREAD.md` の 3 章）、`python3 tools/build.py` と `sh tests/run_all.sh` が通ることを確かめてから、`docs/PLAN.md` の段階 1 に進んでください。原作の解析に ROM が要るときは言ってください。渡します。

---

## 2. 今どこにいるか（短く）

- 試作 188。3 作の面 40 を 22 のミッションとして選べる。機体は主人公機 3 機から選べる。人型の敵の多くは自機と同じ物理で動く。武器の強さを J でそろえる途中。
- 最後のコミットは `git log -1` で見る。作業の枝は `stage2-zero-g`。`main` は最初の 2 コミットのままで、入れるかどうかは未決（`docs/PLAN.md` の 3 章）。
- 次にすること：`docs/PLAN.md` の段階 1（レイノス 1 面目を渡る試しが試作 186 から悪くなったわけを調べる、値の抜けの検査を値の組 9 つに広げる、通しの確認をやり直す、Q キーのぶつかりを直す）。
- ユーザーからの答えを待っている事：`docs/PLAN.md` の 3 章（跳ぶ力を作品ごとに変えるか、枝を `main` へ入れるか、`CLAUDE.md` の「構成」「段階」を直すか、敵の武器の初めの設定、など）。答えが無いあいだは、決まっている所から進める。

## 3. 環境の作り方（前のスレッドの作業環境で動いていた形）

### 3.1 試作を組み立てて試す（ROM は要らない）

```
python3 tools/build.py                 # dist/thirdlaw_dev.html（原作の絵。assets/original/ が要る）
python3 tools/build.py --placeholder   # dist/thirdlaw.html（仮の絵）
node tests/page_smoke.js && node tests/vscene_smoke.js
sh tests/run_all.sh > /tmp/ra.txt      # 7 分ほど。前の出力は docs/handoff/measure/run_all_proto188_20261204.txt。diff で比べる
```

- Node.js は 22、Python は 3.13 で動かしていた。
- 画面をブラウザなしで動かす道具（`tools/render_shots.js`）には node の `canvas` が要る：リポジトリの外で `mkdir -p /home/claude/nodelib && cd /home/claude/nodelib && npm i canvas`（3.2 系）。
  - 使い方：`TL_NODRAW=1 TL_CANVAS=/home/claude/nodelib/node_modules/canvas node tools/render_shots.js dist/thirdlaw_dev.html /tmp/shots <台本.js>`
  - 台本は `module.exports = ({ T, frames, sel, shot, key }) => { … }`。`T` は試験の入口（`w()`・`stage()`・`fire(v)`・`god(v)`・`mech(v)`・`mission(id)`・`mstate()`・`enArms(v)`）。例は `tools/scratch/`。
  - 通しの確認：`node tools/playthrough.js`（設計の見直し 105 で作り直し、106 で面の目的の表 `GOAL` を足した。前の `tools/playthrough_plan.js` は面の番号が古く、消した）。

### 3.2 原作を動かす（解析を続けるとき。ROM はユーザーが渡す）

- `pip install stable-retro==1.0.2 numpy pillow`（`--break-system-packages` が要る環境がある）。SFC・MD・サターンの本体（libretro のコア）は stable-retro に入っている。
- 置き場（道具の中の名前のまま。変えるなら道具の先頭の定数を直す）：

| 物 | 場所 | 使う道具 |
|---|---|---|
| ヴァルケンの ROM（.sfc） | `/home/claude/rom/valken/` | `romtools/emu.py` の `ROM['v']` |
| レイノスの ROM（.md） | `/home/claude/rom/leynos/` | `romtools/emu.py` の `ROM['l']` |
| レイノス2 のディスク（cue と 14 トラック） | `/home/claude/rom/leynos2/` | `romtools/saturn_emu.py` の `DISC` |
| サターンの BIOS（日本版 v1.00）。ファイル名は `sega_101.bin` にする（本体の決まり） | `/home/claude/rom/saturn_sys/` | `romtools/saturn_emu.py` の `SYS` |
| レイノス2 の状態ファイル | `/home/claude/rom/saturn_save/` | リポジトリの `assets/original/romdata/states/leynos2/*.st.gz` を `gunzip -k` して置く |
| ヴァルケン・レイノスの状態ファイル | リポジトリの `assets/original/romdata/states/` | 台本は同じフォルダの `st_*.bin` を読む書き方。使うときに場所を合わせる |

- ファイルの名前は、道具の中の名前（`romtools/emu.py` の `ROM`、`romtools/saturn_emu.py` の `DISC`）に合わせる。
- レイノス2 の音を取り出す道具（`romtools/leynos2_bgm.py`・`leynos2_se_*.py`）は、CD の音のトラック（2〜14）を同じ長さの 0 に置きかえたディスクの写しを `/home/claude/rom/leynos2_quiet/` に置いて使う（作り方は `docs/handoff/leynos2-analysis-24.md`）。
- サターンの主記憶の読み方：高位側は `ram(2)[0x100000:]`、2 バイトごとに入れかわっている。

### 3.3 dev 版（原作の絵入り）を見られる場所に置く

- 前のスレッドでは、claude.ai のアーティファクト（持ち主だけが見られる）に `dist/thirdlaw_dev.html` を `index.html` として置き、試作ごとに更新していた。題は「重装機兵 THIRD LAW(非公式ファンゲーム・試作 N・dev)」。
- 新しいスレッドでは、新しくアーティファクトを作るか、同じ持ち主なら前の物（題に「試作 188・dev」とある物）を更新する。**共有の範囲は持ち主だけのまま。変えない。**
- 試作の番号は `src/page.html` の題の「試作 N」。上げるときは `sed -i 's/試作 N/試作 N+1/' src/page.html`。

## 4. リポジトリに無い物

| 物 | 扱い |
|---|---|
| ROM 2 本、レイノス2 のディスク、サターンの BIOS | ユーザーの手元にある。解析を続けるときに渡してもらう |
| （2026-12-16 訂正）レイノス2 の状態ファイルの残り約 120 個 | 前のスレッドの終わりに、ユーザーへ 1 つの包みで渡した（`thirdlaw_l2_states_rest.tar`）。2026-12-16 にリポジトリの `assets/original/romdata/states/leynos2/rest_20261212/` へ入れた。今はリポジトリに全部ある |
| （2026-12-16 訂正）前のプロジェクトにだけあった文書 43 本（初期の試作の記録など） | 2026-12-16 に `docs/project-archive/` へ写した。今はリポジトリに全部ある（一覧はそのフォルダの `README.md`） |
| 前のスレッドの記憶（ユーザーの要望と決定の覚え書き） | 新しいプロジェクトからは読めない。中身は `docs/STATUS.md` の 6 章・7 章に写してある |
| `dist/` | 組み立てれば出来る |

## 5. 作業の型（前のスレッドで使っていた手順）

1. 直す → `python3 tools/build.py` → `node tests/page_smoke.js`・`node tests/vscene_smoke.js`。
2. 物理や数値を変えたら `sh tests/run_all.sh` を前の出力と `diff`。変わった行をそのまま報告する。
3. `docs/HANDOFF.md` の終わり（「- **次**：」の行の前）に「- **試作 N**（…）：…」を足す。測った値と、訂正があれば訂正も書く。
4. 題の試作の番号を上げて組み立て直し、コミット（小さく。何を変えて何を測ったか）、`git push`、dev 版を更新。
5. 解析の文書は `docs/handoff/<作品>-analysis-NN.md` に 1 本ずつ。状態が大きく変わったら `docs/STATUS.md`、計画が変わったら `docs/PLAN.md` を直す。
6. 報告は、計画のどこまで進んだかを先に。日本語で、結論から、平易に。

気をつけること（くり返した事故。`docs/STATUS.md` の 9 章）：
- 値の行や 1 行の関数の途中に `//` を書かない（後ろが消える）。1 行の関数の中は `/* */`。
- 新しい欄の名前は、先に全部のファイルを `grep` する（`dmg`・`mis`・`e.t`・`en.fire` でぶつかった）。
- 無敵は、無重力のとき地形をすり抜ける。通しの確認では使い方に気をつける。
- 原作の会話の文を `src/` や `docs/` に写さない（画面に出すのは、こちらで書いた短い説明）。
