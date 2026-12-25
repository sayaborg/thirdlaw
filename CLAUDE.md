# このリポジトリで作業するときの決まり

製品：**重装機兵 THIRD LAW**（非公式のファンゲーム）。メサイヤの重装機兵シリーズ 3 作品を一つの物理で再現する。
**まず `docs/NEXT_THREAD.md`（引き継ぎ書）を読むこと。** 読む順番、環境の作り方、残りの作業はそこにある。K さん（持ち主）の決定は `docs/DECISIONS.md`。

## 絶対に守ること

1. 開発用素材の公開範囲は限定しない。ROM はリポジトリに置かず、それ以外のプロジェクトファイルはすべて置く。`assets/original/` とその履歴は公開時も残す。原作から取り出した素材は `assets/original/` にまとめる。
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

- `src/sim.js`：物理。基準の値は、絵から決めた寸法 `BODY`（絵の px）と、ほかの値 `B`（m・s・kg、1 G での値）。`setWorld(g)` が `BODY`×`PXM` と `B` を合わせて `BASE` を作り、重力で変わる値だけを表 `BY_G` で直す（`PXM` はヴァルケンの絵の 1 px の長さ 0.14 m。レイノスは `LY_PX` 0.19 m、レイノス2 は `L2_PX` 0.16 m）。機体ごとの値の組は `PSETS`（25 組。`player` は今の自機）で、表 `PDEF` の 1 行（もとの組・寸法の上書き・原作の歩き px／フレーム［平ら, 坂を上る時 1/2, 45 度, 2］・跳ぶ力）から作る。機体は自分の値の組の複製を `m.P` に持つ（自機も敵も `newWorld(組)`。`step(w, 入力, dt)` は `w.m.P` を使う。全体の `P` は無い。自機の機体は `game.js` の `mechOf` が決め、`makeWorld` がその組で作る）。原作の速さは `pxf(px／フレーム, 1 px の長さ)` で m/s に直す。敵の機体も `stepSuit` で同じ物理を使う。武器は `VWPN`（ヴァルケン）・`LWPN`（レイノス）・`L2WPN`（レイノス2。行は `tools/make_l2wpn.py` が作る。手で書きかえない）、傷と押す力は運動エネルギー（J）で数える（換算は `docs/handoff/weapon-scale-proposal.md`）。耐久力も J で持ち、作品の単位は `GAME_U`（`setGame(w, 作品)`・`fullHp`・`hurt`・`hpN`）。敵の耐久 `hp` は「倒れるまでに要る傷」で、原作の値から作るのは `needHp`・`hpOf` だけ（ちょうど 0 で生きている作品・物は 1 多い。欄 `at0`）。敵・味方・仕掛けの弾は `foeShot`（原作の px／フレーム、上が正）か `shotOut`（m/s）だけで出す（`w.shots.push` を直に書かない）。弾は撃つときに運動量 `p`（反動と同じ）を持ち、押す力は `shotP`。敵の攻撃（弾・誘導弾・爆発・火・落石）がだれに当たるかと傷は `struck(w, 点か箱の並び, 攻撃)` 1 つ（味方 → 盾 → 自機の誘導弾 → 自機の順に最初の 1 つ。弾が抜ける物は欄 `thru`、当たるが傷を受けない物は `hard`）。物の種類は表 `KINDS`（形・操縦者・動かし方・当たりの箱 `box`。`kindOf`）、触れる判定も同じ箱で見る（`touchEn`：触れた箱を返す。原作が触れる判定だけに別の箱を使う物は欄 `tb`。点は `touchPt`）。撃たれる箱は 3 作品とも原作の箱の行（[左, 幅, 上, 高さ] px、下が＋。いくつでも）から `pxBoxes` で作り、物の欄 `hb` に持つ（無ければ `KINDS` の `box`。当たりは `hitEn`、囲む 1 つは `enBox`。`mirB` の物は左向きで横を返す）。武器の一式は表 `KITS`（`none`・`v`・`l`・`l2`：撃つ `fire`・切りかえ・名前・表示・箱を取る `pick`。引くのは `kitOf(m)`、弾の威力 1 あたりの J は `kitJ(m)`＝`GAME_U[作品].hit × dmgJ`）。敵の武器 `en.arms` は一式そのもの。決まった動きを物理にした物（段階 4）は、原作の決まりを「計画」としてそのまま動かし（決まりは計画の状態にだけかける）、機体は計画の速さと位置を共通の操縦 `chasePad(機体, 速さ, 位置の差)` で追う（重力の中では主噴射を `throttle` 0〜1 でしぼる。自機は渡さず 1。追う所は体の入れる所 `bodyAt`）（計画は物の `e.plan`、離れ方は `tools/plan_gap.js`）。歩く操縦者が「的のどちら側にいるか」で向きを決める所は、今の位置でなく止まれる位置 `haltX(機体)` を見る。噴射の強さは機体の表 `PDEF` の欄 `acc`（原作の加速）から `thrustFromAcc`。車輪で滑る間の低さは欄 `low`（`rollH`）。乱数は `rnd(状態)` 1 つ（0〜n−1 の整数は `dice(状態, n)`）、足が床に着いているかは `planted(機体)`、原作のフレームの拍子は `perFrame`・`heldPerFrame`（端数はフレームの数）。面をまたいで持ち越す物は `w.carry`（`newCarry`）。尾・煙・火の粉（決まった間ごとに置く飾り）は、行の表と係 `trail` 1 つで出す（飛ぶ物の尾は表 `TRAIL`。弾の絵の名前か物の欄 `tail` で引く）。1 つだけ落ちる物は `fleck`。飾りが同時に出る数の限りは作品の欄 `fxN`（ヴァルケンだけ 33。`fxFree`）。ボスの出入りで場の敵を消すのは `clearField` 1 つ。装甲などの積む物の重さは `setLoad(機体, 倍)` 1 つで入れる（力は変えず、重さの倍数で書いた値を割る。外から受ける力を自機の重さの倍で書く所は `bareM`。レイノスの ARMOR・SHIELD は `leynosFit`。レイノス2 の装甲と装置は `l2Fit`：表 `L2PLATES`・`L2DEVS` は `tools/make_l2plates.py` が作る。照準の速さの組は武器の行の欄 `grpA` と表 `L2TURN`。値の組に掛ける数は `tuneTo` 1 つ。装備の組は 1 本の並びで、枠の番号は表 `L2AT`、始めの組は `l2Start`。品を足す時は、画面に出す値の文 `spec`（`game.js` の `GAMES` の `gear`）でも読めるか見る。レイノス2 の手に持たない武器は行の欄 `sub`・`subSlots`、入力 `subs`）。
  原作の重さ（px／f²）の数は `GAME_U` の欄 `g0` だけに書く（場面で違う所は `atOrig(原作の重さ)` を `setGravity` へ。今の場面の値は `origG()`、空の時間の速さは `airK()`）。
  大きさの違う機体（ヴァルケン）は全高 px の表 `VK_TALL` から `vSized` が寸法・重さを作り、動きの値は相似の決まり `alike` が合わせる（種類ごとに手で直さない。慣性 `I` は `buildPsets` が計算する）。脚の無い車は表 `VCAR`・係 `carStep`。
  脚の形（関節の角）は `legPose(機体, 足)` 1 つ。脚の向き `m.lf` は胴の向き `m.facing` と別で、決めるのは `faceTo` 1 つ（床で後ろへ進む間、脚は進む向きに残る）。画面の絵も試験もこれを使う。跳ぶ溜めと蹴りの間に、離れる時の姿勢（`boostTh`・`canBoost`）と足の位置（`leadJ`・`spot`）と横の速さ（`kickT`）を作る。関節の範囲は `jHip`・`jKnee`・`jAnkle`。宙で力を抜いた足は、届く範囲 `legReach` の中だけを動く（動きと絵で同じ関数）。床の滑りやすさは地形の箱の欄 `grip`（場面の表の欄 `grip` から。無ければ 1）で、摩擦に掛ける。滑り止めの足 `spike` の機体（`PDEF`）は受けない。重さのある所を無重力と同じ噴射で飛ぶ面は、世界の欄 `w.fly` を立てる（場面 17。始めから飛ぶ場面 8 は場面の表の欄 `fly`。敵は物の欄 `flies`、いつもそう飛ぶ機体は `PDEF` の欄 `flies`）。人型でない敵の体は `lyHull(足の裏, 箱)`（原作の撃たれる箱そのまま）。大きさの違う人型は `grown`・`vSized`。体と絵の大きさは `tests/body_size.js` が比べる。
- `src/game.js`（`GM`）：遊びの決まり。面ごとの違いは面の表 `STAGES`（面の名前は「作品:場面」：`v:0`〜`v:17`・`l:1`〜`l:8c`・`l2:1`〜`l2:7`・`t:zerog`・`t:flat`。作品・画面・重力・進行の係・クリアと次の面・曲・倒した数で落ちる箱 `drops`）に、機体は `MECHS`（人型の敵も。敵の行は、その敵を出す所の表 `VS.mechs` から。自機の耐久力を入れるのは `applyMech` 1 つ）、作品ごとの武器の一式の作り方と失敗の再開点（`restart`）は `GAMES` に置く（作品は面の名前から決まる）。進行の係の状態は `w.st` 1 つ、表示は係の `hud(w)`、画面の端で止まる・やられる決まりは作品の表 `GAME_U` の欄 `stop`（ヴァルケンとレイノス）・`die`（ヴァルケンだけ）（`sides`・`offScreen`。縦に止まるのは重さの無い所と噴射で飛ぶ面だけで、作品の欄 `floatY`（原作の点 `origY` の縦）、自機が動ける範囲は `range`：地図の四角か、面の状態の欄 `bound`。地図の外に、だれにも当たる壁は置かない。どれも `sides` が片側の面として `w.sides` に置き、自機の体だけに当たる。地形の一覧に自機だけの壁を混ぜない）。失敗は面の `lost(w)` が返すわけの文 1 つの道（自機がやられたのも「やられた」として同じ道）。面の結果は、成功と失敗の先に決まった方を `judge` が `w.over` に 1 度だけ書き、移る時と先は `after(w)` が返す（待ちは面の表の欄 `wait`。成功のあとは傷を受けない）。世界の進む速さは `pace(w)` 1 つ（ふだん 1。画面の側が 1 f に進める回数に掛ける。`DT` は変えない。失敗の数え `w.over.t` は画面の f、体の壊れ方 `down` は世界の f）。耐久が尽きた自機（sim.js の `spent`）は入力も力を出す物も全部切れる。係が操縦を切る所は、始まりは表 `ENTER` の欄 `hold`、レイノス2 の任務の段は欄 `hold`。勝手に進む画面の左右は `vscene.js` の `keepUp`（画面に対する速さ）。面の番号を直接比べる分かれは書かない。世界の作り方 `makeWorld`・機体の入れ方 `applyMech`（画面で選んだ値は引数 `opt`）、ミッションの表 `MISSIONS` もここ。
- `src/page.html`：描き方・入力・表示。始めに開く「ミッション選択」の画面の中身は表 `MISSIONS`・`MECHS`・`GAMES` の `gear`（装備の枠）から作る。背景は面の表の欄 `look` → 表 `BG`、暗さは `LIGHT`、効果音は原作の音の番号で鳴らす（武器の表と爆発の行の欄 `se`、敵・味方の弾は `foeShot`・`shotOut` に渡す `se`、鳴り続ける音は一式の欄 `hum`。武器によらない出来事だけ `SND[作品][出来事]`。ファイルは「作品_se番号」）、戦いの途中で替わる曲は面の状態の欄 `song`、敵の描き分けは `DRAW`。`/*ART*/` `/*SIM*/` `/*STAGE*/` の 3 か所を `tools/build.py` が埋める。絵は `assets/original/art.json`（原作の絵）。`--placeholder` を付けると `assets/placeholder/art.json`（仮の絵）。出来上がりは `dist/thirdlaw_dev.html`。
- 自機の体の絵：機体の表 `MECHS` の欄 `art` → `src/page.html` の表 `MECH_ART`（部品の絵の頭の名前・関節の位置・大きさ `sc`・腕 `arm`・盾 `shield`）を `drawSuit` が、物理の脚と腕の形に合わせて描く。`art` の無い機体はヴァルケンの絵。手に持つ武器の絵は一式の欄 `held`（`L2WPN` の欄 `gun`）。立ち姿の脚を部品に分けるのは `tools/pics.py` の `cut_leg`。
- 絵の向き：敵の 1 枚の絵は、作る道具（`tools/add_*_art.py`・`tools/art_pick.py`・`romtools/valken_shots.py` の表 `RIGHT`）が左向きにそろえる。画面は物の向き `face`（1 右、−1 左）が 1 の物だけ返す。`face` の無い物は向きが固定で、描いたまま。
- 絵を足すとき：`src/page.html` が使う名前を、仮の絵（`tools/make_placeholder_art.py` の `SPEC`）にも必ず足す。仮の絵は単純な図形だけにする。原作の絵をなぞった形・色にしない。
- `src/data.js`（`DATA`）：面の中身（当たり・配置・装甲の表）の読み口 1 つ。`assets/original/` が先、無ければ `assets/placeholder/`、どちらにも無ければ null。原作の面の中身を使う試験は `run_all.sh` の行の頭に `need 名前` を書く。
- `src/field.js`（`FLD`）：面の地図（3 作品で共通）。地図の px ⇔ 世界の m の直し方 `frame`（`s.X`・`s.Y`・`s.mx`・`s.my`）、地形 `ground`、始めの位置 `start`。地形を変えるのは `s.terrain`・`s.layout`・`s.patch`（書きかえ。絵も同じ行で替わる）と、動く当たりの `s.put`・`s.drop` だけ（`setSolids` を面のファイルから直に呼ばない。物理が地形を点で引くのは `rectsAt(x)`）。壊れると地図が書きかわる物は、物の欄 `brk`（行は `tools/breaks.py`）に持ち、`felled` → `s.breakMap` → 毎 f の `s.mapStep` が書く。地図の絵は `page.html` の `mapDraw` 1 つで描く。物より手前に出る所は型紙 `pri_<地図の絵の名前>`（`romtools/valken_front.py`・`leynos2_maps.py --front`）で、`frontPut` が物のあとに重ねる。描く順は 3 作品で 1 つ（敵 → 自機 → 弾 → 地形の手前。`draw` の注）。場面の移り方は 3 作品とも、面の状態の欄 `next` → 面の表の欄 `go`。
- 一時停止は画面の `setRest`（作品ごとの違いは表 `REST`）。ヴァルケンの小さい地図は `field.js` の `chart`、出す面と目標は `game.js` の表 `CHARTS`（`chartOf`）。
- 結末と始まり（題字とデモ）の動画：`romtools/movies.py` が実機の画面と音を `assets/original/movie/` に録り、`tools/build.py` が `dist/movie/` に写す。面の表の欄 `film` が名前を返し、画面の `filmPlay` が流す（動画の無い版では流さずに先へ進む）。
- `src/note.js`（`NOTE`）：計器の下の短い知らせの文（会話の `talk.js` とは別）。出来事は sim.js の `note(w, 行の名前)` で世界の欄 `w.note` に書き、文・長さ・出る条件は作品ごとの表 `ROWS`。
- `src/ship.js`（`VSHIP`）：ヴァルケンの母艦の甲板（足で立てる動く当たり）。ステージ1 の終わりと場面 5 が使う。
- `src/cam.js`（`CAM`）：画面の送り。自機を画面のどこに置くかの表 `EYE`（縦は原作の自機の点。sim.js の `origY(機体)`＝足の裏＋作品の表の欄 `org` px。画面・始めの位置・敵のねらい・画面の外の判定は、どれも `m.y` でなくこれを使う）と、送る係 `follow` 1 つ（3 作品で共通）。画面の限りは面の状態の欄 `s.lim`［左, 右, 上, 下］（見えてよい範囲の端）1 つで、始めに `view` が置き、原作の値（画面の左上が止まる所）は `hold` で書く。面の出来事はこの欄を書きかえる。
- ヴァルケン：`src/stage1.js`・`src/stage1boss.js`（ステージ1。地形は `stage1Ground`、面の終わりは表 `END`。当たりと配置は `assets/original/stage1data.js`、仮は `assets/placeholder/stage1data.js`）、`src/stage2.js`、`src/stage3.js`、`src/vscene.js`（`VS`：場面 4〜17）。
- レイノス：`src/leynos1.js`（1 面目と、敵・味方の共通の道具 `kit`。難しさ 3 段は世界の欄 `w.grade`、値は表 `GRADE`（出やすさ・拍子）と、敵の表 `FOE`（耐久と点。`hpL(w, 名前か数)`）、出やすさは `setRate(w, 段)`。選ぶのは作品の表の欄 `grade`）敵を出すくじは面ごとの表 `lot`（行は [乱数の桁, 出す物]。引くのは `kit` の `lots` 1 つ）、`src/leynos.js`（`LS`：残りの場面。面ごとの進行は `SC['場面']`）。
- レイノス2：`src/l2scene.js`（任務 1〜7。場面の表の 21〜27、面の名前 `l2:1`〜`l2:7`。歩く機体の操縦者は表 `P2`）。敵は種類の名前（`r1`・`gate` など。原作の番地から直す表は `tools/l2kinds.py` 1 つ）で見分け、番地では見分けない。敵の誘導弾・爆弾・撃ち出した腕・投げる物は `kidPut` だけで出す（原作の枠 15 個。空きが無ければ出ない）。場面の係（init・cam・step と道具 `VS.kit`）は `src/vscene.js` を使う。場面の作品と面の名前は場面の表の欄 `game`・`id`（段階 3 で分けた。前は `vscene.js` の中で、番号 21 以上で見分けていた）。
- データは `tools/make_*.py`・`tools/add_*.py` が `assets/original/` に作る。地形のますの形と、当たりの四角へのまとめ方は `tools/tiles.py` 1 つ（3 作品で共通）。原作の値が未確認のまま置いた所には【仮】、こちらで足した決まりには【案】と書く。
- `src/` の各ファイルは、node では `require('./sim.js')` を `A` にし、ブラウザでは 6〜9 行目の一覧 `{ … }` を `A` にする。sim.js の物を `A.名前` で使ったら、その一覧にも足す（`tests/a_lists.js` が抜けを見つける）。
- `tests/`：`require('../src/sim.js')`。全部は `sh tests/run_all.sh`（並行。4 CPU で 4 分ほど。最後に動きの物差しと描画の照合の値）。描画の確かめは `tests/page_smoke.js`・`tests/vscene_smoke.js`。測定の出力は `docs/handoff/measure/` に残す。面が最後まで進むかは `sh tools/play_all.sh`（全部の面を自動の操縦 `tools/playthrough.js` で動かし、着けなかった面を並べる。4 CPU で 5〜15 分）。
- `romtools/`：解析の道具（`emu.py`：SFC・MD、`saturn_emu.py`：サターン、逆アセンブラ `dis65816.py`・`leynos_dis.py`・`sh2dis.py`）。ROM・ディスク・BIOS の場所は各自の環境に合わせる（リポジトリの外に置く）。状態ファイルは `assets/original/romdata/states/`。台本は `st_*.bin` を同じフォルダから読む書き方なので、使うときに場所を合わせる。
- 文書：`docs/NEXT_THREAD.md`（引き継ぎ書）・`docs/DECISIONS.md`（K さんの決定と、答え待ちの事）・`docs/STATUS.md`（今の状態）・`docs/PLAN.md`（残りの作業）・`docs/LESSONS.md`（失敗と測り方のこつ）は、いつも今の形に書き直す。`docs/PROTO_LOG.md`（試作の記録。画面の試作の番号はここから）・`docs/HANDOFF.md`（試作 203 までの記録）・`docs/handoff/` は、足していく記録。一覧は `docs/INDEX.md`。
- 環境：`sh tools/setup_env.sh`（試作だけ）、`sh tools/setup_env.sh <ROM のフォルダ>`（原作の解析も）。確かめは `tools/check_env.py`。

## 段階

原作の解析、作りをそろえる段階、決まった動きを物理へ移す段階、動きの調整は済み。**今は横断の仕上げ**：原作との違いを見つけて直し、設計の見直しをくり返す。開発版を GitHub Pages で確かめられるようにし、公開版に仕上げる方針は `docs/DECISIONS.md` 1 章（2026-12-26。前は「公開せず手元で遊ぶ」）。残りと順番は `docs/PLAN.md`。前の計画は記録（`docs/handoff/plan-2026-12-24.md`）。
