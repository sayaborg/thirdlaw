# 文書と成果物の索引（2026-12-12）

## 1. まず読む物

| 文書 | 中身 |
|---|---|
| `CLAUDE.md`（リポジトリの一番上） | このリポジトリで作業するときの決まり。**絶対に守ること 5 つ** |
| `docs/NEXT_THREAD.md` | 新しいスレッドへの引き継ぎ：最初のメッセージ、環境の作り方、作業の型 |
| `docs/STATUS.md` | 今の状態のまとめ：目標ごとの進み具合、遊べる中身、決定の一覧、決まっていないこと、リポジトリの中と外 |
| `docs/PLAN.md` | これからの計画：精査で分かったこと、順番、決めていただくこと |
| `docs/HANDOFF.md` | 試作ごとの記録（試作 1〜188）。数値と経緯。1〜9 章は 2026-11-28 の時点のまとめで、古い所がある。食い違うときは `STATUS.md` と、HANDOFF の後ろの記録が正しい |

## 2. 題ごとの入口

| 知りたいこと | 文書 |
|---|---|
| 武器の強さを J でそろえる考え方と値 | `docs/handoff/weapon-scale-proposal.md`（1〜13 章） |
| 全部の面を自動で流した結果 | `docs/handoff/playthrough-1.md` |
| 前の計画（終わった物） | `docs/handoff/plan-2026-12-03.md`、`plan-2026-12-04.md`、`plan-2026-12-04b.md`、`plan-2026-12-12.md`（2026-12-12 の計画と、2026-12-16 までの PLAN の全文） |
| ヴァルケンの武器 | `valken-code-analysis-73.md` |
| レイノスの武器 13 種 | `leynos-code-analysis-02.md`、`-30.md` |
| レイノス2 の機体 8 機の名前と値 | `leynos2-analysis-04.md`、`-05.md` |
| レイノス2 の武器の名前と表 | `leynos2-analysis-07.md`、`-42.md` |
| レイノス2 を実機で動かす道具 | `docs/HANDOFF.md` の「レイノス2 が実機で動くようになった」、`romtools/saturn_emu.py` |
| 開発版の確認と公開方針 | `docs/handoff/PREPARATION.md` |
| 最初の設計（2026-11-28） | `docs/project-archive/design-00-overview.md` |
| 測定の出力 | `docs/handoff/measure/`（縮尺を変えた前後、試作 188） |

## 3. 文書のほかの成果物

| 物 | 場所 |
|---|---|
| 試作の本体 | `src/`（組み立ては `python3 tools/build.py`。できる物は `dist/thirdlaw_dev.html`、仮の絵の版は `--placeholder` で `dist/thirdlaw.html`） |
| 測定と試験 | `tests/`（`sh tests/run_all.sh`） |
| 絵とデータを作る道具 | `tools/make_*.py`、`tools/add_*_art.py`、`tools/art_pick.py` |
| 画面をブラウザなしで動かす道具 | `tools/render_shots.js`、通しの確認は `tools/playthrough_plan.js` |
| 関節と噴射口の位置を決める画面 | `tools/tuner/`、調整に使った台本は `tools/scratch/tuning/`（試作 23 のころの書き捨て。今の値の組の形には当てはまらない） |
| 文書の索引を作り直す道具 | `tools/make_docs_index.py` |
| 原作の解析の道具 | `romtools/`（説明は各ファイルの先頭。書き捨ては `romtools/scratch/`） |
| 原作から取り出した物 | `assets/original/`（絵 `art.json`・`sprites/`・`frames/`・`cells/`・`bg/`、音 `sound/`、文 `text/`、面のデータ `*.js`、解析の途中の結果と状態ファイル `romdata/`） |
| 仮の絵 | `assets/placeholder/` |
| dev 版（原作の絵入り） | GitHub Pages の `/thirdlaw/?dev=1`（確認先の仕様） |

## 4. プロジェクトの文書との対応

claude.ai のプロジェクト「ASSAULT SUITS: THIRD LAW」には、文書が 199 本あった（2026-12-12。2026-12-16 にプロジェクトを新しい形へ移したあとは、プロジェクトのファイル `knowledge/claude/` に 201 本）。**今は全部がリポジトリにある。リポジトリが正本。**

- そのうち 138 本は、同じ名前で `docs/handoff/` にある（解析の 3 つの組、計画、通しの確認、武器の物差し、試作 58・61 の記録など）。いくつかはリポジトリの方が新しい（`docs/project-archive/README.md`）。
- `status-2026-12-12.md`・`plan-2026-12-12.md` の 2 本は、`docs/STATUS.md`・`docs/PLAN.md` の 2026-12-12 の版（今はリポジトリの方が新しい）。
- 残りの 61 本は、リポジトリを作る前の文書（2026-11-27〜28）、ヴァルケンの解析 01〜14、同じ中身を HANDOFF にまとめ直した文書。`docs/project-archive/` に写した（2026-12-12 に 18 本、2026-12-16 に 42 本。1 本は `docs/handoff/proto35-notes.md` と同じ）。**一覧は、そのフォルダの `README.md`。**
- リポジトリにだけある文書：`docs/STATUS.md`、`docs/PLAN.md`、この索引、`docs/HANDOFF.md`、`docs/NEXT_THREAD.md`、`docs/handoff/NEXT_THREAD-2026-11-28.md`・`PREPARATION.md`・`CODE_INSTRUCTIONS.md`・`proto35-notes.md`、`docs/handoff/measure/`。

## 5. 一覧

下の表は `python3 tools/make_docs_index.py` が、各文書の 1 行目の見出しから作る。

<!-- LIST -->

### ヴァルケン（SFC）の解析（`docs/handoff/`、72 本）

| 文書 | 見出し |
|---|---|
| `handoff/valken-code-analysis-15.md` | ヴァルケン プログラム解析 15（2026-11-29）：ステージ3 の最後（場面 4）と、ステージ4「大気圏突入」（場面 5・6）の下調べ |
| `handoff/valken-code-analysis-16.md` | ヴァルケン プログラム解析 16（2026-11-30）：場面 4 の数値、場面 5〜7 の進み方 |
| `handoff/valken-code-analysis-17.md` | ヴァルケン プログラム解析 17（2026-11-30）：原作のステージ5（場面 7・8）の下調べ |
| `handoff/valken-code-analysis-18.md` | ヴァルケン プログラム解析 18（2026-11-30）：原作のステージ6（場面 9〜11）と、最後のステージ（場面 12〜16）の下調べ |
| `handoff/valken-code-analysis-19.md` | ヴァルケン プログラム解析 19（2026-11-30）：進行の仕組み（時刻の表、場面の終わり、成功の印、結末の分かれ方） |
| `handoff/valken-code-analysis-20.md` | ヴァルケン プログラム解析 20（2026-11-30）：会話の文の取り出し |
| `handoff/valken-code-analysis-21.md` | ヴァルケン プログラム解析 21（2026-12-01）：場面 7（地上の基地）の敵と中ボス |
| `handoff/valken-code-analysis-22.md` | ヴァルケン プログラム解析 22（2026-12-01）：場面 8（シャトルを追う）の残り |
| `handoff/valken-code-analysis-23.md` | ヴァルケン プログラム解析 23（2026-12-01）：場面 9（雪の森）の読みはじめ ［途中］ |
| `handoff/valken-code-analysis-24.md` | ヴァルケン プログラム解析 24（2026-12-01）：場面 9 の敵の台本、試作 60（場面 9・11） |
| `handoff/valken-code-analysis-25.md` | ヴァルケン プログラム解析 25（2026-12-01）：場面 10（洞くつと基地）の敵（一部） |
| `handoff/valken-code-analysis-26.md` | ヴァルケン プログラム解析 26（2026-12-01）：場面 12・13 の敵（処理の頭）、試作 61（場面 12〜17、結末まで） |
| `handoff/valken-code-analysis-27.md` | ヴァルケン プログラム解析 27（2026-12-01）：場面 14 の敵のエースと部品、場面 16 の物体（処理の頭） |
| `handoff/valken-code-analysis-28.md` | ヴァルケン プログラム解析 28（2026-12-01）：最後の敵（場面 17）の部品 |
| `handoff/valken-code-analysis-29.md` | ヴァルケン プログラム解析 29（2026-12-01）：場面 11 の飛ぶボスと $7E0218（一部） |
| `handoff/valken-code-analysis-30.md` | ヴァルケン プログラム解析 30（2026-12-01）：場面 11 の飛ぶボスの攻め方。$84:BEA4 の正体（訂正） |
| `handoff/valken-code-analysis-31.md` | ヴァルケン プログラム解析 31（2026-12-01）：最後の敵の「動く部品 A」の動き |
| `handoff/valken-code-analysis-32.md` | ヴァルケン プログラム解析 32（2026-12-01）：場面 10 の種類 58 は「穴にひそむ 1 匹の長い敵」。場面 10 が止まる不具合の訂正 |
| `handoff/valken-code-analysis-33.md` | ヴァルケン解析 33：場面 9 の 4 機、場面 16 のくり返す通路（試作 70） |
| `handoff/valken-code-analysis-34.md` | ヴァルケン解析 34：場面 10 の種類 5A・5E、場面 14 の突進（試作 71） |
| `handoff/valken-code-analysis-35.md` | ヴァルケン解析 35：「走りつづける」の正体はダッシュの強制。場面 16 の残りの種類（試作 72） |
| `handoff/valken-code-analysis-36.md` | ヴァルケン解析 36：場面 16 を実機で動かした ― 勝手に進む画面、時刻の台本、解析 35 の訂正 |
| `handoff/valken-code-analysis-37.md` | ヴァルケン解析 37：場面 16 を実機で最後まで通した。道すじと「勝手に進む画面」を試作に入れられなかった理由 |
| `handoff/valken-code-analysis-38.md` | ヴァルケン解析 38：場面 10 の 5E が出す物、場面 14 の相手が突進に入る条件（試作 83） |
| `handoff/valken-code-analysis-39.md` | ヴァルケン解析 39：場面 10 の種類 12（敵の機体と、出す条件の印 $7E19D4）（試作 84） |
| `handoff/valken-code-analysis-40.md` | ヴァルケン解析 40：敵の武器の組（＋1E と間合いの表）、場面 10 の機体と場面 14 の相手の武器（試作 85） |
| `handoff/valken-code-analysis-41.md` | ヴァルケン解析 41：残りの間合いの表と、場面 12 の敵の武器（試作 86） |
| `handoff/valken-code-analysis-42.md` | ヴァルケン解析 42：場面 10 の印 $7E19D4 を立てる出来事（長い敵のあと）（試作 87） |
| `handoff/valken-code-analysis-43.md` | ヴァルケン解析 43：場面 16 の相手（種類 7E）の光線、種類 78・80（試作 88） |
| `handoff/valken-code-analysis-44.md` | ヴァルケン解析 44：場面 16 の種類 70・72（試作 90） |
| `handoff/valken-code-analysis-45.md` | ヴァルケン解析 45：場面 10 の暗い画面（試作 92） |
| `handoff/valken-code-analysis-46.md` | ヴァルケン解析 46：会話を出す処理と、呼んでいる所（試作 95） |
| `handoff/valken-code-analysis-47.md` | ヴァルケン解析 47：場面ごとの会話の表（時計・画面の位置で出る会話）（試作 96） |
| `handoff/valken-code-analysis-48.md` | ヴァルケン解析 48：ステージの始めの説明の会話（試作 100） |
| `handoff/valken-code-analysis-49.md` | ヴァルケン解析 49：結果の画面から続く会話（試作 101） |
| `handoff/valken-code-analysis-50.md` | ヴァルケン解析 50：始めの語りと結末の語り（試作 102） |
| `handoff/valken-code-analysis-51.md` | ヴァルケン解析 51：直接呼ぶ会話をさらに 6 個当てた（試作 103） |
| `handoff/valken-code-analysis-52.md` | ヴァルケン解析 52：直接呼ぶ会話の残りを、中身と呼ぶ所から当てた（試作 104） |
| `handoff/valken-code-analysis-53.md` | ヴァルケン解析 53：絵の無い種類と、前に撮ってあった絵の見直し（試作 109） |
| `handoff/valken-code-analysis-54.md` | ヴァルケン解析 54：ひな形を書きこんで「その物の絵だけ」を集める（場面 16 の種類 7E）（試作 111） |
| `handoff/valken-code-analysis-55.md` | ヴァルケン 解析 55：場面 4 の大型機（種類 4C）の出方・動き・当たり |
| `handoff/valken-code-analysis-56.md` | ヴァルケン 解析 56：場面 16 の落ちる物（種類 7A）と画面の下での死 |
| `handoff/valken-code-analysis-57.md` | ヴァルケン 解析 57：場面 16 の相手（種類 7E）の動き |
| `handoff/valken-code-analysis-58.md` | ヴァルケン 解析 58：絵の無かった種類のうち 4 つに原作の絵、2 つは地図の一部と分かった（試作 119） |
| `handoff/valken-code-analysis-59.md` | ヴァルケン 解析 59：場面ごとの音楽を録って、試作で鳴らす（試作 123） |
| `handoff/valken-code-analysis-60.md` | ヴァルケン 解析 60：曲のくり返しの切れ目（試作 124） |
| `handoff/valken-code-analysis-61.md` | ヴァルケン 解析 61：効果音を取り出す（試作 125） |
| `handoff/valken-code-analysis-62.md` | ヴァルケン 解析 62：場面 10 の「走ってくる物」（種類 5C）は BG に描かれた大きな腕（試作 128） |
| `handoff/valken-code-analysis-63.md` | ヴァルケン 解析 63：場面 10 の「流れる物」の絵（試作 129） |
| `handoff/valken-code-analysis-64.md` | ヴァルケン 解析 64：場面 12・13 の種類 6A が落とす物（試作 137） |
| `handoff/valken-code-analysis-65.md` | ヴァルケン 解析 65：場面 11 の対空砲の位置（試作 138） |
| `handoff/valken-code-analysis-66.md` | ヴァルケン 解析 66：自機の当たりの箱と、場面 10 の腕の当たり（試作 139） |
| `handoff/valken-code-analysis-67.md` | ヴァルケン 解析 67：場面 9 の敵の速い弾と当たりの箱（試作 141） |
| `handoff/valken-code-analysis-68.md` | ヴァルケン 解析 68：敵の当たりの箱の一覧（試作 142） |
| `handoff/valken-code-analysis-69.md` | ヴァルケン 解析 69：場面 14 の体当たりと部品の寄り方（試作 143） |
| `handoff/valken-code-analysis-70.md` | ヴァルケン 解析 70：場面 12・13 の輸送機（種類 6A）の動き（試作 147） |
| `handoff/valken-code-analysis-71.md` | ヴァルケン 解析 71：場面 10 の長い敵の頭が向きを決め直す時（試作 148） |
| `handoff/valken-code-analysis-72.md` | ヴァルケン 解析 72：場面 12・13 の歩兵（試作 150） |
| `handoff/valken-code-analysis-73.md` | ヴァルケン解析 73：自機の武器 5 種とレベル、アイテムの中身（試作 171） |
| `handoff/valken-code-analysis-74.md` | ヴァルケン解析 74：場面 10 の「崩れる岩」と、組 $83:BB87 を出す所（試作 194） |
| `handoff/valken-code-analysis-75.md` | ヴァルケン解析 75：場面 10・14・15・16 の【仮】を確かめる（試作 195） |
| `handoff/valken-code-analysis-76.md` | ヴァルケン解析 76：場面 9 の「滑りつづける」は、画面が 5 px／f で進む区間（場面 16 と同じ作り） |
| `handoff/valken-code-analysis-77.md` | ヴァルケン 解析 77：場面 8（シャトル）の残りの【仮】（試作 200） |
| `handoff/valken-code-analysis-78.md` | ヴァルケン 解析 78：場面 4（アーク・ノバの外壁）の残りの【仮】（試作 201） |
| `handoff/valken-code-analysis-79.md` | ヴァルケン 解析 79：場面 9・10・14 の残りの【仮】（試作 203。6 章は場面 13 の種類 6E） |
| `handoff/valken-code-analysis-80.md` | ヴァルケン 解析 80：場面 10 を抜ける所（試作 206） |
| `handoff/valken-code-analysis-81.md` | ヴァルケン 解析 81：場面 16 の種類 70・72・76、ステージ3 の脚の多い敵（種類 52） |
| `handoff/valken-code-analysis-82.md` | ヴァルケン プログラム解析 82（2026-12-16）：「片方だけ」の物を両方で確かめる（その 1） |
| `handoff/valken-code-analysis-83.md` | ヴァルケン 解析 83：残りの 5 行を「両方」に（場面 10 の 60、場面 11 の 00、場面 16 の 70・72・7A・78、場面 17 の最後の敵） |
| `handoff/valken-code-analysis-84.md` | ヴァルケン 解析 84：浅かった所を両方で深める（V16・V19・V24・V26・V28・V50・V69・V71） |
| `handoff/valken-code-analysis-85.md` | ヴァルケン 解析 85：実装スレッドの問い（V46 場面 7 の樽、V28 副番号 8） |
| `handoff/valken-code-analysis-86.md` | ヴァルケンのプログラム解析 86：一時停止と、小さい地図（2026-12-24） |

### レイノス（MD）の解析（`docs/handoff/`、36 本）

| 文書 | 見出し |
|---|---|
| `handoff/leynos-code-analysis-01.md` | レイノス（MD）プログラムの解析 01：自機の動き・機体の値の組・操縦・物体の枠・面の設定と時刻表 |
| `handoff/leynos-code-analysis-02.md` | レイノス（MD）プログラムの解析 02：武器・当たりとダメージ・装備・地形・面の終わり |
| `handoff/leynos-code-analysis-03.md` | レイノス（MD）プログラムの解析 03：敵の出方・難しさ・1 面目の骨組み |
| `handoff/leynos-code-analysis-04.md` | レイノス（MD）プログラムの解析 04：1 面目の残り（艦の砲・敵の弾・味方・画面の送り・地図の絵・縮尺・文の形） |
| `handoff/leynos-code-analysis-05.md` | レイノス（MD）プログラムの解析 05：全 8 面の骨組み（面の設定・時刻表・敵の出方・出す処理の一覧） |
| `handoff/leynos-code-analysis-06.md` | レイノス（MD）プログラムの解析 06：全部の面の地図、面の中の場面の切り替わり、位置で置く物 |
| `handoff/leynos-code-analysis-07.md` | レイノス（MD）プログラムの解析 07：操縦の種類の全部、成功の旗を立てる物体、2・3 面目の作り、物体の処理の特徴の一覧 |
| `handoff/leynos-code-analysis-08.md` | レイノス（MD）プログラムの解析 08：機体の値の組の全部、砲の表の全部、弾の速さの表、弾の動き |
| `handoff/leynos-code-analysis-09.md` | レイノス（MD）プログラムの解析 09：2〜8 面目を実機で始める方法、地図の形式の訂正、地図の絵 |
| `handoff/leynos-code-analysis-10.md` | レイノス（MD）プログラムの解析 10：2〜8 面目を実機で通しで動かした記録と、「艦に乗る」仕組み |
| `handoff/leynos-code-analysis-11.md` | レイノス（MD）プログラムの解析 11：番人（面の最後の敵）の動き |
| `handoff/leynos-code-analysis-12.md` | レイノス（MD）プログラムの解析 12：建物の中に置かれる物、7・8 面目に置かれる物、無重力の敵、最後の相手 |
| `handoff/leynos-code-analysis-13.md` | レイノス（MD）プログラムの解析 13：くじで出るふつうの敵と味方（3〜6 面目） |
| `handoff/leynos-code-analysis-14.md` | レイノス（MD）プログラムの解析 14：4 面目の最後の場面と 7 面目の全体を実機で出した |
| `handoff/leynos-code-analysis-15.md` | レイノス（MD）プログラムの解析 15：2〜8 面目の物体の絵の取りこみ、3 面目の作り、解析のまとめ |
| `handoff/leynos-code-analysis-16.md` | レイノス（MD）プログラムの解析 16：残りの細部（進行に関わる味方、秒の数え、水、艦の絵、文の字） |
| `handoff/leynos-code-analysis-17.md` | レイノス（MD）プログラムの解析 17：砲の表の読み方の確定と訂正（8 方位）、回る砲台、試作 54 への反映 |
| `handoff/leynos-code-analysis-18.md` | レイノス（MD）プログラムの解析 18：残りの砲、当たりの箱、大きい物の「段階」、入口が開く仕掛け、3 面目の艦（試作 55） |
| `handoff/leynos-code-analysis-19.md` | レイノス（MD）プログラムの解析 19：時刻表の通信の文、3 面目の終わり、面と面をつなぐ（試作 56） |
| `handoff/leynos-code-analysis-20.md` | レイノス（MD）プログラムの解析 20：3 面目の大気の線と終わり方、残り時間の表示、絵 4 つ（試作 57） |
| `handoff/leynos-code-analysis-21.md` | レイノス（MD）プログラムの解析 21：まだ当てていなかった通信の文 8 本（試作 91） |
| `handoff/leynos-code-analysis-22.md` | レイノス（MD）プログラムの解析 22：地図の書きかえ（表 $88E）を呼ぶ所の全部（試作 105） |
| `handoff/leynos-code-analysis-23.md` | レイノス（MD）プログラムの解析 23：置く物を枠に書きこんで絵を撮る（光の柵）（試作 107） |
| `handoff/leynos-code-analysis-24.md` | レイノス 解析 24：光の砲・4a の撃つ敵の弾・7b の艦の砲（プログラム） |
| `handoff/leynos-code-analysis-25.md` | レイノス 解析 25：面ごとの音楽を録って、試作で鳴らす（試作 123） |
| `handoff/leynos-code-analysis-26.md` | レイノス 解析 26：効果音を取り出す（試作 126） |
| `handoff/leynos-code-analysis-27.md` | レイノス 解析 27：敵の山なりの弾の威力（試作 140） |
| `handoff/leynos-code-analysis-28.md` | レイノス 解析 28：飛ぶ味方の操縦と撃ち方（試作 145） |
| `handoff/leynos-code-analysis-29.md` | レイノス 解析 29：無重力の機体の動き（試作 146） |
| `handoff/leynos-code-analysis-30.md` | レイノス 解析 30：品が増える得点の表、D-D の中身、自機の武器を試作へ（試作 172） |
| `handoff/leynos-code-analysis-31.md` | レイノス 解析 31：爆発する弾が直に当たったとき（GL・MGL・BZ）（試作 190） |
| `handoff/leynos-code-analysis-32.md` | レイノス 解析 32：BURST の中身（試作 192） |
| `handoff/leynos-code-analysis-33.md` | レイノス 解析 33：残りの【仮】を確かめた（試作 202） |
| `handoff/leynos-code-analysis-34.md` | レイノス 解析 34：地図の書きかえ表 $88E の残りと、敵の弾の当たりの大きさ |
| `handoff/leynos-code-analysis-35.md` | レイノス 解析 35：「プだけ」の物を実機で確かめ、46 行を「両方」に |
| `handoff/leynos-code-analysis-36.md` | レイノス 解析 36：脚で歩く敵・別の種類（L20）の跳ぶ条件と速さ |

### レイノス2（SS）の解析（`docs/handoff/`、59 本）

| 文書 | 見出し |
|---|---|
| `handoff/leynos2-analysis-01.md` | レイノス2（SS）解析 01（2026-12-01）：実機で動かす、ゲームの中に入る、自機の値の最初の実測 |
| `handoff/leynos2-analysis-02.md` | レイノス2（SS）解析 02（2026-12-01）：機体ごとの値の表を見つけた（8 機ぶん） |
| `handoff/leynos2-analysis-03.md` | レイノス2（SS）解析 03（2026-12-01）：機体 8 種類を 1 面目に出して確かめた |
| `handoff/leynos2-analysis-04.md` | レイノス2（SS）解析 04（2026-12-01）：機体の名前が分かった。ヴァルケンがいる |
| `handoff/leynos2-analysis-05.md` | レイノス2（SS）解析 05（2026-12-01）：操作と、機体 4 種の動きの実測（ヴァルケンを含む） |
| `handoff/leynos2-analysis-06.md` | レイノス2（SS）解析 06（2026-12-01）：設定の画面、MOBILE の倍率、武器の表、動きの値の使われ方 |
| `handoff/leynos2-analysis-07.md` | レイノス2（SS）解析 07（2026-12-01）：武器の名前と表の対応 |
| `handoff/leynos2-analysis-08.md` | レイノス2（SS）解析 08（2026-12-01）：ゲームの本体の場所（BANK00.BIN）と、動きの処理の入口 |
| `handoff/leynos2-analysis-09.md` | レイノス2（SS）解析 09（2026-12-01）：物体の表と、敵の種類の記録（入口） |
| `handoff/leynos2-analysis-10.md` | レイノス2（SS）解析 10（2026-12-01）：任務 7 つの題、任務ごとのファイル、試作 62（任務 1〜7 を仮の場面で入れた） |
| `handoff/leynos2-analysis-11.md` | レイノス2（SS）解析 11（2026-12-01）：任務 2〜7 を実機で始められた。任務ごとの面の見た目 |
| `handoff/leynos2-analysis-12.md` | レイノス2（SS）解析 12（2026-12-01）：敵の配置の表を読んだ。耐久力の欄。任務ごとの中身 |
| `handoff/leynos2-analysis-13.md` | レイノス2（SS）解析 13（2026-12-01）：地形の当たりの地図を読んだ |
| `handoff/leynos2-analysis-14.md` | レイノス2（SS）解析 14（2026-12-01）：任務の進み方（動ける範囲、壁、試合の回数、終わり方） |
| `handoff/leynos2-analysis-15.md` | レイノス2（SS）解析 15（2026-12-01）：任務の進行を受けもつ処理（本体の中）。壁が開く条件、終わる条件、点 |
| `handoff/leynos2-analysis-16.md` | レイノス2（SS）解析 16（2026-12-01）：任務 6 の進行（道の分かれ、重力の切りかえ）、任務 2 の後半、弾、補給部隊の速さ |
| `handoff/leynos2-analysis-17.md` | レイノス2 解析 17：機体と敵の絵は取り出せる（スプライトの命令の表を読めた） |
| `handoff/leynos2-analysis-18.md` | レイノス2 解析 18：背景（地形の絵）も取り出せる。任務 1〜4 を試作に入れた（試作 74） |
| `handoff/leynos2-analysis-19.md` | レイノス2 解析 19：任務 1 の最後の敵（$060A4924）の始まり方（絵は取れていない） |
| `handoff/leynos2-analysis-20.md` | レイノス2 解析 20：敵の耐久力を任務ごとのプログラムの値に揃えた（試作 110） |
| `handoff/leynos2-analysis-21.md` | レイノス2 解析 21：敵の撃つ間を実機の幅に戻した（試作 117） |
| `handoff/leynos2-analysis-22.md` | レイノス2 解析 22：任務 1 の最後の敵（$060A4924）の絵が撮れた（試作 121） |
| `handoff/leynos2-analysis-23.md` | レイノス2 解析 23：任務ごとの音楽（試作 123） |
| `handoff/leynos2-analysis-24.md` | レイノス2 解析 24：効果音を取り出す（試作 127） |
| `handoff/leynos2-analysis-25.md` | レイノス2 解析 25：消えていた敵の絵を戻す、任務 6 の最後の部品の絵（試作 130） |
| `handoff/leynos2-analysis-26.md` | レイノス2 解析 26：任務 1・2 の砲台の絵（試作 133） |
| `handoff/leynos2-analysis-27.md` | レイノス2 解析 27：ずらして比べる道具、任務 6 の残りの 1 種類（試作 133 のまま） |
| `handoff/leynos2-analysis-28.md` | レイノス2 解析 28：任務 2・4・5・6 の曲を、敵を消しながら録る試み（未完） |
| `handoff/leynos2-analysis-29.md` | レイノス2 解析 29：会話 8 番を書く所（プ） |
| `handoff/leynos2-analysis-30.md` | レイノス2 解析 30：任務 7 の QZ（本体 2 つと部品 12 個） |
| `handoff/leynos2-analysis-31.md` | レイノス2 解析 31：歩く機体（種類 $060A1D50）の動きと撃ち方 |
| `handoff/leynos2-analysis-32.md` | レイノス2 解析 32：飛ぶ大きい敵（種類 $060A05D4）の撃ち方と、敵の弾の見つけ方 |
| `handoff/leynos2-analysis-33.md` | レイノス2 解析 33：宇宙の小さい敵（種類 $060A013C）の撃ち方 |
| `handoff/leynos2-analysis-34.md` | レイノス2 解析 34：宇宙の大きい敵（種類 $060A3108）の動きと撃ち方 |
| `handoff/leynos2-analysis-35.md` | レイノス2 解析 35：任務 6 の 11 機の敵（種類 $060A62B0。初めは $060A66C4 と書いた）の撃ち方 |
| `handoff/leynos2-analysis-36.md` | レイノス2 解析 36：任務 4 の強い機体（種類 $060A4A84）の撃ち方 |
| `handoff/leynos2-analysis-37.md` | レイノス2 解析 37：任務 2 の飛ぶ敵（種類 $060A862C）（途中） |
| `handoff/leynos2-analysis-38.md` | レイノス2 解析 38：難しさ（GL）は遊びの途中で上下する |
| `handoff/leynos2-analysis-39.md` | レイノス2 解析 39：任務 6 の耐久力 10000 の機体（種類 $060A1CA8） |
| `handoff/leynos2-analysis-40.md` | レイノス2 解析 40：任務 6 の 68 機の敵（種類 $060A66C4）と、解析 35 の取りちがえ |
| `handoff/leynos2-analysis-41.md` | レイノス2 解析 41：任務 6 の $060A66C4 は GL で撃つ長さが変わる（解析 40 の続き） |
| `handoff/leynos2-analysis-42.md` | レイノス2 解析 42：任務 1 の始めの装備を撃って測った（試作 173） |
| `handoff/leynos2-analysis-43.md` | レイノス2 解析 43：傷の式（自機の武器も敵の弾も）。「表の値 ÷ 40」は誤りだった（試作 190） |
| `handoff/leynos2-analysis-44.md` | レイノス2 解析 44：機体 8 機を 1 面目で測った・ボタンの働き（試作 194） |
| `handoff/leynos2-analysis-45.md` | レイノス2 解析 45：散弾（SG-V20）は Y ボタンで撃つ。粒・間・込め直しを測った。武器の間の 1 フレームのずれ（試作 198） |
| `handoff/leynos2-analysis-46.md` | レイノス2 解析 46：盾は前から来た弾を防ぐ（試作 199） |
| `handoff/leynos2-analysis-47.md` | レイノス2 解析 47：盾の耐久力の減り方（実） |
| `handoff/leynos2-analysis-48.md` | レイノス2 解析 48：重い歩く敵（l2hv）の跳ぶ割合とねらいの幅（試作 203。プ） |
| `handoff/leynos2-analysis-49.md` | レイノス2 解析 49：自機の武器 70 行を撃って測った。任務 2 の落石と飛ぶ敵、任務 6 の $060A37A4 |
| `handoff/leynos2-analysis-50.md` | レイノス2 解析 50：任務 2 の基地の中（最後の敵・敵を出す物 3 種・終わる条件）、任務 5・6 の艦、任務 6 の上の道と `$060A37A4` の動き |
| `handoff/leynos2-analysis-51.md` | レイノス2 解析 51：散弾（SG-V20）の 1 発は、同じ敵に 1 回だけ傷を与える |
| `handoff/leynos2-analysis-52.md` | レイノス2 解析 52：敵の弾を撃った物に結びつけた（任務 2 の最後の敵、任務 6 の `$060A37A4`）。最後の敵が逃げると任務が終わる所を実機で見た |
| `handoff/leynos2-analysis-53.md` | レイノス2 解析 53：任務 2 の基地の中の置き場所、任務 5・6 の味方の機体（試作 209） |
| `handoff/leynos2-analysis-54.md` | レイノス2 解析 54：倒したときの点と「倒した量」（全種類） |
| `handoff/leynos2-analysis-55.md` | レイノス2 解析 55：残りの敵を読んで実機で確かめた（coverage の R4〜R26） |
| `handoff/leynos2-analysis-56.md` | レイノス2 解析 56：残っていた浅い所（R2・R8・R9・R19・R21）を両方で深めた |
| `handoff/leynos2-analysis-57.md` | レイノス2 解析 57：試作へ入れるときに足りなかった値（実装スレッドの問い 1〜8・11・12） |
| `handoff/leynos2-analysis-58.md` | レイノス2 解析 58：実装スレッドの問い 13〜17（QZ の部品、任務 1 の最後の敵、任務 6 の 68 機、任務 5・6 の味方） |
| `handoff/leynos2-analysis-59.md` | レイノス2 解析 59：任務のあとの成績の画面（RESULT） |

### 計画・引き継ぎ・そのほか（`docs/handoff/`、190 本）

| 文書 | 見出し |
|---|---|
| `handoff/CODE_INSTRUCTIONS.md` | Claude Code に渡す指示文 |
| `handoff/NEXT_THREAD-2026-11-28.md` | 次のスレッドに渡す文（2026-11-28 の版。古い。今の版は docs/NEXT_THREAD.md） |
| `handoff/PREPARATION.md` | 準備（リポジトリで制作を続けるために） |
| `handoff/coverage.md` | 解析の進み具合の表（coverage。2026-12-16、試作 203・コミット a9a1dab の時点） |
| `handoff/design-review-01.md` | 設計の見直し 1 回目（2026-12-16、コミット 0f30820 の時点。【案】） |
| `handoff/design-review-02.md` | 設計の見直し 2 回目（2026-12-16、コミット 42fec95 の時点。【案】） |
| `handoff/design-review-03.md` | 設計の見直し 3 回目（2026-12-16、コミット 433e348 の時点。【案】） |
| `handoff/design-review-04.md` | 設計の見直し 4 回目（2026-12-16、コミット 241d649 の時点。【案】） |
| `handoff/design-review-05.md` | 設計の見直し 5 回目（2026-12-16、コミット b52dd23 の時点。【案】） |
| `handoff/design-review-06.md` | 設計の見直し 6 回目（2026-12-16、コミット 82228e9 の時点。【案】） |
| `handoff/design-review-07.md` | 設計の見直し 7 回目（2026-12-16、コミット ccfd3bd の時点。【案】） |
| `handoff/design-review-08.md` | 設計の見直し 8 回目（2026-12-16、コミット 620c6aa の時点。【案】） |
| `handoff/design-review-09.md` | 設計の見直し 9 回目（2026-12-16、コミット 02b4751 の時点） |
| `handoff/design-review-10.md` | 設計の見直し 10 回目（2026-12-17、コミット bfcd24a の時点） |
| `handoff/design-review-11.md` | 設計の見直し 11 回目（2026-12-17、コミット 8c10d45 の時点） |
| `handoff/design-review-12.md` | 設計の見直し 12 回目（2026-12-17、コミット 7287d36 の時点） |
| `handoff/design-review-13.md` | 設計の見直し 13 回目（2026-12-17、コミット 2b2d6d5 の時点） |
| `handoff/design-review-14.md` | 設計の見直し 14 回目（2026-12-17、コミット bd06ed7 の時点） |
| `handoff/design-review-15.md` | 設計の見直し 15 回目（2026-12-17、コミット 64d74b5 の時点） |
| `handoff/design-review-16.md` | 設計の見直し 16 回目（2026-12-17、コミット 0cd0afb の時点） |
| `handoff/design-review-17.md` | 設計の見直し 17 回目（2026-12-17、コミット d0a7785 の時点） |
| `handoff/design-review-18.md` | 設計の見直し 18 回目（2026-12-17、コミット 7981176 の時点） |
| `handoff/design-review-19.md` | 設計の見直し 19 回目（2026-12-17） |
| `handoff/design-review-20.md` | 設計の見直し 20 回目（2026-12-17） |
| `handoff/design-review-21.md` | 設計の見直し 21 回目（2026-12-17） |
| `handoff/design-review-22.md` | 設計の見直し 22 回目（2026-12-17） |
| `handoff/design-review-23.md` | 設計の見直し 23 回目（2026-12-17） |
| `handoff/design-review-24.md` | 設計の見直し 24 回目（2026-12-17） |
| `handoff/design-review-25.md` | 設計の見直し 25 回目（2026-12-17） |
| `handoff/design-review-26.md` | 設計の見直し 26 回目（2026-12-17） |
| `handoff/design-review-27.md` | 設計の見直し 27 回目（2026-12-17） |
| `handoff/design-review-29.md` | 設計の見直し 29 回目（2026-12-17）：段階 4-1 人型の味方を物理の機体に |
| `handoff/design-review-30.md` | 設計の見直し 30 回目（2026-12-17）：段階 4-1 の残り R32、無重力で飛ぶ動き、注の中に入った文 |
| `handoff/design-review-31.md` | 設計の見直し 31 回目（2026-12-17）：段階 4-3 動く地形（V38 の母艦の甲板） |
| `handoff/design-review-32.md` | 設計の見直し 32 回目（2026-12-17）：段階 4-2 試合の相手（R12）を共通の決まりで |
| `handoff/design-review-33.md` | 設計の見直し 33 回目（2026-12-17）：段階 5 の始め　計画を体の近くに留める |
| `handoff/design-review-34.md` | 設計の見直し 34 回目（2026-12-17）：試合の相手の残り（検証 222・225・226・228） |
| `handoff/design-review-35.md` | 設計の見直し 35 回目（2026-12-17）：任務 6 の要塞の中の R14（検証 206・208） |
| `handoff/design-review-36.md` | 設計の見直し 36 回目（2026-12-17）：任務 6 の人型 R21 を人型の決まりの 1 行に |
| `handoff/design-review-37.md` | 設計の見直し 37 回目（2026-12-17）：場の印で飛ぶ形と地面の形を切りかえる決まりを 1 つに（R14・R25） |
| `handoff/design-review-38.md` | 設計の見直し 38 回目（2026-12-17）：任務 2 の最後の敵 R9 を人型の決まりの行に |
| `handoff/design-review-39.md` | 設計の見直し 39 回目（2026-12-17）：試合 3 人目（と R9）の近くの打撃の拍。場の限界の壁は保留 |
| `handoff/design-review-40.md` | 設計の見直し 40 回目（2026-12-17）：場の限界を自機とカメラだけの壁に、逃げる R9 は向きを裏返す（検証 250・253） |
| `handoff/design-review-41.md` | 設計の見直し 41 回目（2026-12-17）：近くの打撃は銃の数えが 0 の時だけ、を試験で押さえる（検証 254） |
| `handoff/design-review-42.md` | 設計の見直し 42 回目（2026-12-17）：近くの打撃の段は入った所を覚える（検証 256） |
| `handoff/design-review-43.md` | 設計の見直し 43 回目（2026-12-17）：画面と試験の 1 拍を 1 つに（GM.tick） |
| `handoff/design-review-44.md` | 設計の見直し 44 回目（2026-12-17）：任務 2 の味方の体が、地図の端の壁ぎわで噴いても上がれない件（調べた結果と案） |
| `handoff/design-review-45.md` | 設計の見直し 45 回目（2026-12-17）：ひもの置き先は地図の中、味方の試験も画面と同じ刻みへ |
| `handoff/design-review-46.md` | 設計の見直し 46 回目（2026-12-17）：残りの試験も画面と同じ刻みへ |
| `handoff/design-review-47.md` | 設計の見直し 47 回目（2026-12-17）：場面 10 の出口の試験を作り直す（見直し 46 の残り） |
| `handoff/design-review-48.md` | 設計の見直し 48 回目（2026-12-17）：物ごとの印 { 放す, 左を向く } と、前の向け直しの道具 1 つ（検証 261〜266） |
| `handoff/design-review-49.md` | 設計の見直し 49 回目（2026-12-17）：味方にもひもをかける（検証 264.3。見直し 48 の残り） |
| `handoff/design-review-50.md` | 設計の見直し 50 回目（2026-12-19）：空中で体が計画についていけない件（段階 5 のいちばん大きい残り）、会話の終わりを待つ段、任務 6 の 11456 px |
| `handoff/design-review-51.md` | 設計の見直し 51 回目（2026-12-19）：レイノスの浮く物が計画から離れる件 |
| `handoff/design-review-52.md` | 設計の見直し 52 回目（2026-12-22）：計画を追う機体は主噴射をしぼる（K の決定「案 A」） |
| `handoff/design-review-53.md` | 設計の見直し 53 回目（2026-12-22）：ヴァルケン ステージ2 の敵の機体が地形に引っかかる |
| `handoff/design-review-54.md` | 設計の見直し 54 回目（2026-12-22）：原作の「押し」を、当たった物との力積に |
| `handoff/design-review-55.md` | 設計の見直し 55 回目（2026-12-22）：機体の値をメートルと秒で書く |
| `handoff/design-review-56.md` | 設計の見直し 56 回目（2026-12-22）：脚の形の計算を 1 つに。足首の範囲を守る |
| `handoff/design-review-57.md` | 設計の見直し 57 回目（2026-12-22）：ローラーの姿勢を関節の範囲の中に |
| `handoff/design-review-58.md` | 設計の見直し 58 回目（2026-12-22）：かかとが上がった足は、つま先だけで支える |
| `handoff/design-review-59.md` | 設計の見直し 59 回目（2026-12-22）：跳ぶ速さは機体ごとに 1 つ |
| `handoff/design-review-60.md` | 設計の見直し 60 回目（2026-12-22）：倒れた機体が勝手に速くなる誤りと、レイノス2 のダッシュ跳び |
| `handoff/design-review-61.md` | 設計の見直し 61 回目（2026-12-22）：ローラーの支えの嘘をなくす |
| `handoff/design-review-62.md` | 設計の見直し 62 回目（2026-12-22）：当たりを脚まで広げる・噴射の長さを原作に合わせる |
| `handoff/design-review-63.md` | 設計の見直し 63 回目（2026-12-22）：照準の回る速さに、武器の重さの差を付ける |
| `handoff/design-review-64.md` | 設計の見直し 64 回目（2026-12-22）：走りながらの跳びの誤り 3 つ |
| `handoff/design-review-65.md` | 設計の見直し 65 回目（2026-12-22）：跳ぶ高さを原作に合わせる |
| `handoff/design-review-66.md` | 設計の見直し 66 回目（2026-12-22）：無重力の加速をどの向きにも同じに・レイノスの胴体の寸法 |
| `handoff/design-review-67.md` | 設計の見直し 67 回目（2026-12-22）：画面の送りを 1 つに |
| `handoff/design-review-68.md` | 設計の見直し 68 回目（2026-12-22）：触れる判定を共通の 1 つに（1）場面 10 |
| `handoff/design-review-69.md` | 設計の見直し 69 回目（2026-12-22）：レイノス2 の砲と振り向きを、共通の係 1 つに |
| `handoff/design-review-70.md` | 設計の見直し 70 回目（2026-12-22）：触れる判定を、物の箱と自機の体の形だけで見る |
| `handoff/design-review-71.md` | 設計の見直し 71 回目（2026-12-22）：受けた傷を親へ渡す部品 |
| `handoff/design-review-72.md` | 設計の見直し 72 回目（2026-12-22）：崖で伸びる脚と、壁に張りつく機体 |
| `handoff/design-review-73.md` | 設計の見直し 73 回目（2026-12-22）：ダッシュからの跳びの高さと、すり抜け足場 |
| `handoff/design-review-74.md` | 設計の見直し 74 回目（2026-12-22）：人型の敵の機体も選べるように（段階 6-3） |
| `handoff/design-review-75.md` | 設計の見直し 75 回目（2026-12-22）：ミッション選択の画面（段階 6-4） |
| `handoff/design-review-76.md` | 設計の見直し 76 回目（2026-12-22）：敵の弾を出す道を 1 つに |
| `handoff/design-review-77.md` | 設計の見直し 77 回目（2026-12-22）：会話の出し方と、ヴァルケンの残りの機体 |
| `handoff/design-review-78.md` | 設計の見直し 78 回目（2026-12-22）：面の中身の読み口を 1 つに |
| `handoff/design-review-79.md` | 設計の見直し 79 回目（2026-12-22）：倒した数で落ちる箱（ヴァルケン） |
| `handoff/design-review-80.md` | 設計の見直し 80 回目（2026-12-22）：レイノス2 の滑る床 |
| `handoff/design-review-81.md` | 設計の見直し 81 回目（2026-12-22）：敵の攻めの強さと、レイノス2 の歩く機体の段 |
| `handoff/design-review-82.md` | 設計の見直し 82 回目（2026-12-22）：ヴァルケンの画面の端でやられる決まりを 1 つに |
| `handoff/design-review-83.md` | 設計の見直し 83 回目（2026-12-22）：進む画面で自機を押す壁も同じ係に |
| `handoff/design-review-84.md` | 設計の見直し 84 回目（2026-12-22）：レイノス2 任務 2 の落石は、当たるたびに勢いを失う |
| `handoff/design-review-85.md` | 設計の見直し 85 回目（2026-12-22）：自機だけに当たる壁を 3 作品で 1 つに |
| `handoff/design-review-86.md` | 設計の見直し 86 回目（2026-12-22）：地図の外の決まりを 3 作品で 1 つに |
| `handoff/design-review-87.md` | 設計の見直し 87 回目（2026-12-22）：面の地図の扱いと、場面の移り方を 1 つに |
| `handoff/design-review-88.md` | 設計の見直し 88 回目（2026-12-22）：地形の中に出た機体が弾き飛ばされる |
| `handoff/design-review-89.md` | 設計の見直し 89 回目（2026-12-22）：足を置く所を、足首の範囲から決める |
| `handoff/design-review-90.md` | 設計の見直し 90 回目（2026-12-22）：計画を追う飛ぶ敵が、揺れて倒れる |
| `handoff/design-review-91.md` | 設計の見直し 91 回目（2026-12-22）：空の段の追い方を 3 作品でそろえる |
| `handoff/design-review-92.md` | 設計の見直し 92 回目（2026-12-22）：上がれない段の手前では、歩く速さを落とす |
| `handoff/design-review-93.md` | 設計の見直し 93 回目（2026-12-23）：原作が地形を見ない敵は、体も地形に当てない |
| `handoff/design-review-94.md` | 設計の見直し 94 回目（2026-12-23）：原作が床に乗る飛ぶ敵は、1 つの決まりで床に乗せる |
| `handoff/design-review-95.md` | 設計の見直し 95 回目（2026-12-23）：飛ぶ敵を、壁と天井でも止める |
| `handoff/design-review-96.md` | 設計の見直し 96 回目（2026-12-23）：地形を見ない敵は、操縦も地形を見ない |
| `handoff/design-review-97.md` | 設計の見直し 97 回目（2026-12-23）：低い天井の下では、天井に届く分だけ跳ぶ |
| `handoff/design-review-98.md` | 設計の見直し 98 回目（2026-12-23）：床から押し返す力は、坂の傾きも数える |
| `handoff/design-review-99.md` | 設計の見直し 99 回目（2026-12-23）：敵は、勢いだけで天井に届く間は噴かない |
| `handoff/design-review-100.md` | 設計の見直し 100 回目（2026-12-23）：縮みきった脚の当たりは、はね返さない |
| `handoff/design-review-101.md` | 設計の見直し 101 回目（2026-12-23）：機体が画面の中で一瞬で別の所へ移らない |
| `handoff/design-review-102.md` | 設計の見直し 102 回目（2026-12-23）：無重力の計算を軽くする |
| `handoff/design-review-103.md` | 設計の見直し 103 回目（2026-12-23）：地形を、横の位置で引く |
| `handoff/design-review-104.md` | 設計の見直し 104 回目（2026-12-23）：面の結果は、先に決まった方 |
| `handoff/design-review-105.md` | 設計の見直し 105 回目（2026-12-23）：どの面も最後まで進めるか。敵の誘導弾は同時に 15 発まで |
| `handoff/design-review-106.md` | 設計の見直し 106 回目（2026-12-23）：全部の面を終わりまで通す。面の誤り 4 つ |
| `handoff/design-review-107.md` | 設計の見直し 107 回目（2026-12-23）：段の角ではじかれる・宙で脚が流れて倒れる。測って、変えない |
| `handoff/design-review-108.md` | 設計の見直し 108 回目（2026-12-23）：残っていた面を、終わりまで通す |
| `handoff/design-review-109.md` | 設計の見直し 109 回目（2026-12-23）：レイノス2 の任務の終わり方を、台本の最後の段 1 つの形に |
| `handoff/design-review-110.md` | 設計の見直し 110 回目（2026-12-23）：ヴァルケンの最後の敵を、測り直して作り直した |
| `handoff/design-review-111.md` | 設計の見直し 111 回目（2026-12-23）：ヴァルケンの最後の敵を倒したあと |
| `handoff/design-review-112.md` | 設計の見直し 112 回目（2026-12-23）：3 作品の結末を入れる |
| `handoff/design-review-113.md` | 設計の見直し 113 回目（2026-12-23）：今の版で、全部の面が終わりまで進むか |
| `handoff/design-review-114.md` | 設計の見直し 114 回目（2026-12-23）：機体どうしのぶつかりに、作用と反作用をそろえる |
| `handoff/design-review-115.md` | 設計の見直し 115 回目（2026-12-23）：先へ進めなくなる誤りを、1 つの命令でさがす |
| `handoff/design-review-116.md` | 設計の見直し 116 回目（2026-12-23）：通路のミサイルの待ちを、原作と同じ余りにする |
| `handoff/design-review-117.md` | 設計の見直し 117 回目（2026-12-23）：母艦の甲板が支えるのは自機だけ |
| `handoff/design-review-118.md` | 設計の見直し 118 回目（2026-12-23）：自機が受ける傷の点検 |
| `handoff/design-review-119.md` | 設計の見直し 119 回目（2026-12-23）：遊べる版の画面を全 40 面、目で見る |
| `handoff/design-review-120.md` | 設計の見直し 120 回目（2026-12-23）：絵の動きと結末の動画を目で見る。宙の脚の関節の範囲・尻もち・段の角の当たり |
| `handoff/design-review-121.md` | 設計の見直し 121 回目（2026-12-23）：場面 8 に重さを戻す |
| `handoff/design-review-122.md` | 設計の見直し 122 回目（2026-12-23）：レイノスの自機も画面の端で止まる |
| `handoff/design-review-123.md` | 設計の見直し 123 回目（2026-12-23）：重さの無い所で、宙の脚を弱く立つ向きへ戻す |
| `handoff/design-review-124.md` | 設計の見直し 124 回目（2026-12-23）：尾・煙・火の粉を、行の表と係 1 つで出す |
| `handoff/design-review-125.md` | 設計の見直し 125 回目（2026-12-23）：レイノスの装備 ARMOR と SHIELD を、耐久と重さの品として入れる |
| `handoff/design-review-126.md` | 設計の見直し 126 回目（2026-12-23）：全 40 面の通し直しと、装甲を積んだ時の外からの力 |
| `handoff/design-review-127.md` | 設計の見直し 127 回目（2026-12-23）：計画を追う機体が、要る高さより跳びすぎる |
| `handoff/design-review-128.md` | 設計の見直し 128 回目（2026-12-23）：機体の動きの値を ROM と突き合わせ直す。坂を上る速さ |
| `handoff/design-review-129.md` | 設計の見直し 129 回目（2026-12-23）：レイノス2 の自機 8 機のダッシュの速さ |
| `handoff/design-review-130.md` | 設計の見直し 130 回目（2026-12-23）：場面の重さを 1 つの値に、飛ぶ場面の縦の限りを作品の決まりに |
| `handoff/design-review-131.md` | 設計の見直し 131 回目（2026-12-23）：3 作品の自機を入れかえた通し |
| `handoff/design-review-132.md` | 設計の見直し 132 回目（2026-12-23）：滑る間の低い姿 |
| `handoff/design-review-133.md` | 設計の見直し 133 回目（2026-12-23）：歩いて止まる長さ |
| `handoff/design-review-134.md` | 設計の見直し 134 回目（2026-12-23）：試作 580 までの通し直し |
| `handoff/design-review-135.md` | 設計の見直し 135 回目（2026-12-23）：歩く敵は、止まれる位置を見て向きを決める（検証 539） |
| `handoff/design-review-136.md` | 設計の見直し 136 回目（2026-12-23）：宙での横の加速は足さない（検証 540・541） |
| `handoff/design-review-138.md` | 設計の見直し 138 回目（2026-12-24）：坂へ着く時は、床に沿った速さで足か車輪かを決める |
| `handoff/design-review-139.md` | 設計の見直し 139 回目（2026-12-24）：坂では、床の力を面で分ける |
| `handoff/design-review-140.md` | 設計の見直し 140 回目（2026-12-24）：レイノス2 の任務の始まりの画面を、置く点の表の 1 行で |
| `handoff/design-review-144.md` | 設計の見直し 144・145（2026-12-24）：操縦が切れる時と、勝手に進む画面 |
| `handoff/design-review-148.md` | 設計の見直し 148（2026-12-24）：人型でない敵の体を、原作の当たりの箱から作る |
| `handoff/design-review-149.md` | 設計の見直し 149 回目（2026-12-24）：止まり方 |
| `handoff/design-review-150.md` | 設計の見直し 150 回目（2026-12-24）：触れる判定を 1 つの係に |
| `handoff/design-review-151.md` | 設計の見直し 151 回目（2026-12-24）：転びやすい敵 |
| `handoff/design-review-152.md` | 設計の見直し 152 回目（2026-12-24）：全 40 面の画面をもう一度目で見る |
| `handoff/design-review-153.md` | 設計の見直し 153 回目（2026-12-24）：試作 623・624 の確かめと、dist の作り方 |
| `handoff/design-review-154.md` | 設計の見直し 154 回目（2026-12-24）：コード全体の重なりと、番号・名前で分かれる所 |
| `handoff/design-review-155.md` | 設計の見直し 155 回目（2026-12-24）：使われていない物を消す（検証 586.3） |
| `handoff/design-review-156.md` | 設計の見直し 156 回目（2026-12-24）：起き上がりを物理にする |
| `handoff/design-review-157.md` | 設計の見直し 157 回目（2026-12-24）：レイノスの「1 段回す」計算を 1 つに（検証 589.4） |
| `handoff/design-review-158.md` | 設計の見直し 158 回目（2026-12-24）：運動量と回る勢いの釣り合い |
| `handoff/design-review-159.md` | 設計の見直し 159 回目（2026-12-24）：坂で、足の裏を床に沿わせる |
| `handoff/design-review-160.md` | 設計の見直し 160 回目（2026-12-24）：レイノスの無重力の機体の加速を、機体の表に（検証 599.1） |
| `handoff/design-review-161.md` | 設計の見直し 161 回目（2026-12-24）：ヴァルケンの敵 2 体の跳び方（検証 603.1・605.1） |
| `handoff/design-review-162.md` | 設計の見直し 162 回目（2026-12-24）：足は滑り出す手前で蹴る（検証 610.2） |
| `handoff/design-review-163.md` | 設計の見直し 163 回目（2026-12-24）：上半身と脚の向きを分ける（検証 612.1・613） |
| `handoff/design-review-164.md` | 設計の見直し 164 回目（2026-12-24）：跳ぶ前の姿勢・足の位置と、ダッシュの離し方（検証 611・618・620） |
| `handoff/design-review-165.md` | 設計の見直し 165 回目（2026-12-24）：レイノス2 の 8 機の動きの %（検証 633.1） |
| `handoff/design-review-166.md` | 設計の見直し 166 回目（2026-12-24）：飛ぶ敵が折り返せずに去ってしまう（検証 630.2） |
| `handoff/design-review-167.md` | 設計の見直し 167 回目（2026-12-24）：坂へ走りこむと倒れる（検証 644 章） |
| `handoff/design-review-168.md` | 設計の見直し 168 回目（2026-12-24）：自機を見る点を、原作の点 1 つにそろえる（検証 650.1・650.3） |
| `handoff/design-review-169.md` | 設計の見直し 169 回目（2026-12-24）：最近の直しで悪くなった 3 つを戻す（検証 652.1・653.2・654.1） |
| `handoff/enemy-arms.md` | 敵を自機と同じ物理と武器へ（計画 2026-12-12 の段階 3。試作 191） |
| `handoff/full-review-20261223.md` | 全面の突き合わせ：ROM・解析文書・試作（2026-12-23 から） |
| `handoff/handoff-proto61-next-thread.md` | 次のスレッドへの引き継ぎ（試作 61、2026-12-01） |
| `handoff/handoff-stage5-20261219.md` | 段階 5 の引き継ぎ（2026-12-19。別のプロジェクトで進めた分を、もとの THIRD LAW プロジェクトへ戻す） |
| `handoff/hitbox-body-20261216.md` | 当たり判定を機体の胴体の形から作る（試作 218、2026-12-16） |
| `handoff/leynos1-walk-drift.md` | レイノス 1 面目を渡る試しが、試作 186 から悪くなったわけ（計画 2026-12-12 の 1-1。試作 189） |
| `handoff/mission-rules-proposal.md` | ミッションの決まりの案（失敗・やり直し・コンティニュー） |
| `handoff/old-notes-20261223.md` | 注から外した「前は…」の文（試作 473） |
| `handoff/plan-2026-12-03.md` | これからの計画（2026-12-03、試作 153 の時点）【案】 |
| `handoff/plan-2026-12-04.md` | これからの計画（2026-12-04、試作 166 の時点）【案】 |
| `handoff/plan-2026-12-04b.md` | これからの計画（2026-12-04 の 2 つ目、試作 176 の時点） |
| `handoff/plan-2026-12-12.md` | これからの計画（2026-12-12、試作 188 の時点。段階 1 の進みは試作 189、段階 2 は 190、段階 3 は 191。2026-12-16 に精査して 5 章（分担）を足した） |
| `handoff/playtest-sheet.md` | 人の手で遊ぶ確認の表（playtest sheet。2026-12-23、試作 573 の時点。始めの版は 2026-12-16、試作 202） |
| `handoff/playthrough-1.md` | 通しの確認 1 回目（計画 2026-12-04 の 1 番。試作 167） |
| `handoff/playthrough-2.md` | 通しの確認 2 回目（計画 2026-12-12 の 1-3。試作 189） |
| `handoff/proposals-list.md` | 【案】の一覧（段階 6-2。2026-12-22、PR #701 の時点） |
| `handoff/proto35-notes.md` | 試作 35 の記録（2026-11-29）：ステージ1〜3 を通しで |
| `handoff/review-2026-12-16.md` | 成果物の再整理（2026-12-16、試作 202 の時点） |
| `handoff/stage4-5-design.md` | 段階 4・5 の下調べと設計（PLAN 6 章。2026-12-16、コミット cc4119d の時点。【案】） |
| `handoff/stage6-prep.md` | 段階 6 の下調べ（横断の仕上げ。PLAN 6 章。2026-12-16、コミット 267d7c4 の時点。【案】） |
| `handoff/stage7-prep.md` | 段階 7 の下調べ：公開版に要る物（2026-12-22） |
| `handoff/structure-proposal.md` | 作りをそろえる下調べ（PLAN 6 章の段階 3 と 6-2。2026-12-16、コミット 883dd77 の時点。【案】） |
| `handoff/valken-scenes-proto58-notes.md` | ヴァルケン：場面 4〜6 に進行を入れた（試作 58、2026-12-01） |
| `handoff/verify-20261216.md` | 解析の検証（2026-12-16 の 2 回目） |
| `handoff/weapon-scale-proposal.md` | 武器の強さを 3 作で 1 つの物差しに（計画 E の案。2026-12-04、試作 181 の時点） |

### プロジェクトから写した文書（`docs/project-archive/`、60 本）

| 文書 | 見出し |
|---|---|
| `project-archive/art-extraction-stage1-3.md` | ステージ1〜3 の絵の取り出しと、決定の追加（2026-11-29。同日 2 回目の更新） |
| `project-archive/art-extraction-stage1-3-part2.md` | ステージ1〜3 の絵の取り出し・続き（2026-11-29、3 回目）：部品ごとの取り出しと、残りの穴 |
| `project-archive/backpack-thruster-2.md` | 噴射口の構成 2：左右は同じ向き／もう 1 機（2026-11-28） |
| `project-archive/backpack-thruster-3.md` | 噴射口の構成 3：確定した 3 基（2026-11-28） |
| `project-archive/backpack-thruster-4.md` | 噴射口の構成 4：肩の噴射口は上腕と一緒に回る（2026-11-28） |
| `project-archive/backpack-thruster.md` | 背中の噴射口（2026-11-28） |
| `project-archive/depth-drawing-rule.md` | 奥行きの描き方（ユーザー確定）とプロトタイプ 08 |
| `project-archive/design-00-overview.md` | 重装機兵 THIRD LAW　設計書 0：全体 |
| `project-archive/handoff-proto53-next-thread.md` | 次のスレッドへの引き継ぎ（試作 53、2026-11-30） |
| `project-archive/handoff-proto55-next-thread.md` | 次のスレッドへの引き継ぎ（試作 57、2026-12-01） |
| `project-archive/leynos-stages-proto48-notes.md` | レイノス：2〜8 面目の進行を入れた記録（試作 47・48、2026-11-30） |
| `project-archive/leynos-stages-proto50-notes.md` | レイノス：仮の位置と出やすさを確かめて直した記録（試作 49・50、2026-11-30） |
| `project-archive/original-motion-survey-01.md` | 原作の動きの調査 01（重装機兵レイノス／ヴァルケン／レイノス2） |
| `project-archive/product-decisions-01.md` | 製品の決定 1（2026-11-28） |
| `project-archive/product-decisions-02.md` | 製品の決定 2（2026-11-28） |
| `project-archive/product-decisions-03.md` | 製品の決定 3：リポジトリへ移す（2026-11-28） |
| `project-archive/product-decisions-04.md` | 決定の記録 4：段階 A（無重力の試験場）の前提（2026-11-28） |
| `project-archive/product-research-and-name.md` | 製品化に向けた調査と名前の案（2026-11-28） |
| `project-archive/prototype-01-notes.md` | ASSAULT SUITS 物理プロトタイプ 01 ― 構成メモ |
| `project-archive/prototype-02-changes.md` | プロトタイプ 02 ― 01 からの変更 |
| `project-archive/prototype-03-valken-art.md` | プロトタイプ 03 ― ヴァルケンの絵で物理を動かす（参照用） |
| `project-archive/prototype-04-knee.md` | プロトタイプ 04 ― 脚を大腿部・膝から下・足に分ける（参照用） |
| `project-archive/prototype-05-scale.md` | プロトタイプ 05 ― 1 px = 15 cm・実数値・重力切り替え・高解像度描画 |
| `project-archive/prototype-09-notes.md` | プロトタイプ 09 ― 足を開いた立ち姿・走りの拍子・速いローラーダッシュ・関節の表示 |
| `project-archive/stage1-extraction-notes.md` | ステージ1の取り出し（進行中） |
| `project-archive/stage1-proto01-notes.md` | ステージ1 試作 01 ― 最初の区画を実物理で |
| `project-archive/stage1-proto02-notes.md` | ステージ1 試作 02 ― ユーザーの指示の反映と ROM 解析の経過 |
| `project-archive/stage1-proto05-notes.md` | ステージ1 試作05 のメモ（2026-11-28） |
| `project-archive/stage1-proto06-notes.md` | ステージ1 試作06 のメモ（2026-11-28） |
| `project-archive/stage1-proto07-notes.md` | ステージ1 試作07 のメモ（2026-11-28） |
| `project-archive/stage1-proto11-notes.md` | ステージ1 試作10・11 のメモ（2026-11-28） |
| `project-archive/stage1-proto15-notes.md` | ステージ1 試作15 のメモ（2026-11-28） |
| `project-archive/stage1-proto16-notes.md` | 試作16・調整画面 第2版・解析メモ（2026-11-28） |
| `project-archive/stage1-proto17-notes.md` | 試作17（2026-11-28）：敵メカ（盾なし、種類 10）を逆関節に |
| `project-archive/stage1-proto18-notes.md` | 試作18（2026-11-28）：盾持ち（種類 1A）を逆関節・物理の歩きに |
| `project-archive/stage1-proto21-notes.md` | 試作21（2026-11-28）：ジャンプの溜め／ステージ1の最後の結末 |
| `project-archive/stage1-proto22-notes.md` | 試作22（2026-11-28）：脚の出力を上げる／歩き出しが鈍い原因 |
| `project-archive/stage1-proto23-notes.md` | 試作23（2026-11-28）：歩き出しの蹴り出し |
| `project-archive/stageA-code-instructions.md` | Claude Code に渡す指示文：段階 A（無重力の試験場） |
| `project-archive/stageA-zero-g-design.md` | 段階 A：無重力の試験場　設計（2026-11-28 初版） |
| `project-archive/valken-code-analysis-01.md` | ヴァルケン（SFC）のプログラム解析・その1（2026-11-28） |
| `project-archive/valken-code-analysis-02.md` | ヴァルケン（SFC）のプログラム解析・その2（2026-11-28） |
| `project-archive/valken-code-analysis-03.md` | ヴァルケン（SFC）のプログラム解析・その3 と 試作09（2026-11-28） |
| `project-archive/valken-code-analysis-04.md` | ヴァルケン（SFC）のプログラム解析・その4 と 試作12・13（2026-11-28） |
| `project-archive/valken-code-analysis-05.md` | ヴァルケン（SFC）のプログラム解析・その5 と 試作14（2026-11-28） |
| `project-archive/valken-code-analysis-06.md` | ヴァルケン プログラム解析 6（2026-11-28）：ステージ1の最後の敵（種類 16） |
| `project-archive/valken-code-analysis-07.md` | ヴァルケン プログラム解析 7（2026-11-28）：ステージ1の最後を本来の場所で実測／試作20 |
| `project-archive/valken-code-analysis-08.md` | ヴァルケン プログラム解析 8（2026-11-28）：ステージ1の決着からステージ2の開始まで |
| `project-archive/valken-code-analysis-09.md` | ヴァルケン プログラム解析 9（2026-11-28）：ステージ1 の失敗側／ステージ2 の自機の動き |
| `project-archive/valken-code-analysis-10.md` | ヴァルケン プログラム解析 10（2026-11-29）：ステージ2 の構造と、無重力の 2 つの動き |
| `project-archive/valken-code-analysis-11.md` | ヴァルケン プログラム解析 11（2026-11-29）：ステージ2 前半の岩と地形 |
| `project-archive/valken-code-analysis-12.md` | ヴァルケン プログラム解析 12（2026-11-29）：ステージ2 前半の敵 3 種と弾 |
| `project-archive/valken-code-analysis-13.md` | ヴァルケン プログラム解析 13 と 試作 24（2026-11-29）：ステージ2 の後半・ボス、遊べる版 |
| `project-archive/valken-code-analysis-14.md` | ヴァルケン プログラム解析 14（2026-11-29）：ステージ3（アーク・ノバ） |
| `project-archive/valken-data-format-02.md` | ヴァルケン（SFC）のデータ形式・その2（2026-11-28） |
| `project-archive/valken-leg-joints.md` | ヴァルケン自機の脚の関節位置（確定）とプロトタイプ 06 |
| `project-archive/valken-map-format.md` | ヴァルケンの面データの形式（解析結果） |
| `project-archive/valken-scale-notes.md` | ヴァルケンの縮尺メモ（機体の全高と 1 px の長さ） |
| `project-archive/valken2-research.md` | 重装機兵ヴァルケン2 の調査（2026-11-28） |
| `project-archive/zero-g-thruster-plan.md` | 無重力の動き：噴射による慣性の計画（2026-11-28） |
