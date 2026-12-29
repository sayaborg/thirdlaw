#!/bin/sh
# 数値を変えたら必ず回す。転倒の回数（fuzz）は乱数入力 10 分 × 5 本。
# 下の表の 1 行が 1 つの項目。項目は並行に動かし（同時に JOBS 個。既定は CPU の数）、
# 出力は表の順に並べる。標準出力は一本ずつ動かしたときと同じになる。
# どれかの項目が失敗（終わりの値が 0 でない）すると、最後に「== 失敗した項目」を出して 1 で終わる（段階 3。前は | tail で失敗が消えていた）。
# 長い台本は場合ごとに分けて並べる（--case。tests/cases.js）。最後の行は N- にして、場合が増えても漏れないようにする。
# 行の頭の need は、その項目が使う原作の面の中身（assets/original/ のファイルの名前）。1 つでも無ければ項目を飛ばし、数を最後に出す（原作の物を除いた版でも、残りの項目は全部通る。設計の見直し 78）
# 行の頭の on は、その項目が見る物の印（pick.js）。--changed を付けると、変えたファイルに合う印の項目だけを回す。印を忘れた行は、いつも回る。
#  使い方：sh tests/run_all.sh（全部）、sh tests/run_all.sh --changed [比べる枝。既定は origin/stage2-zero-g]
cd "$(dirname "$0")"
PICK=all; if [ "$1" = --changed ]; then PICK=$(node pick.js ${2:+"$2"}) || exit 1; echo "== 回す印：every $PICK"; fi; export PICK
out=$(mktemp -d) || exit 1
trap 'rm -rf "$out"' EXIT
n=0
while IFS= read -r line; do
  n=$((n + 1)); printf '%s\n' 'on() { [ "$PICK" = all ] && return; for q in every $PICK; do for d; do [ "$d" = "$q" ] && return; done; case "$q" in *.js) grep -q "node $q" "$0" && return;; esac; done; : > "$0.off"; exit 0; }' 'need() { for d; do [ -f "../assets/original/$d.js" ] || { : > "$0.skip"; exit 0; }; done; }' "$line" > "$out/$n.sh"
done <<'ITEMS'
on v l l2 gh text; echo "== 物語の順番・記録・用語の読みかえ（docs/STORY.md）"; node story.js
on v l l2 gh text; echo "== 任務の時刻・命令・時計（src/order.js）"; node order.js
on body; echo "== 値の抜け（undefined / NaN。全部の値の組）"; node psets_check.js
on every; echo "== ブラウザ用の A の一覧の抜け"; node a_lists.js
on v l l2 gh page; need vscenes; echo "== 絵の名前の抜け（試作 496）"; node art_names.js
on v l l2 gh; need vscenes; echo "== 地形の形（天井の坂・下から抜けられる床。検証 316）"; node terrain.js
on every; echo "== 項目の印（pick.js）"; node pick.js --check
on every; echo "== 注の中に入った文"; node comment_code.js
on gh; echo "== ガンハザードの 5 機と主武器（撃つ間・戻り・跳ね返り・転倒）と、面 1-1 の通し（docs/GUNHAZARD.md）"; node gunhazard.js
on gh; echo "== ガンハザードの全部の面を、不規則な操作で走らせる（止まらない・地面の中に湧かない）"; node ghwild.js 0 4
on gh; node ghwild.js 1 4
on gh; node ghwild.js 2 4
on gh; node ghwild.js 3 4
on gh text; echo "== アトラスが切れる日：守る・切り離し・連れて帰る（src/ghcut.js）"; node ghcut.js
on v l l2; echo "== 引き綱（動けない機体を引く。src/tow.js）"; node tow.js
on v; need vscenes; echo "== 僚機（付いてくる・別の敵を撃つ・引く・脱出した人を拾う・持ち越す。src/wing.js）"; node wing.js
on v text; need vscenes; echo "== 停戦の夜（運ぶ・撃たれるまで撃てない・失っても進む）"; node vnight.js
on v text; need vscenes; echo "== 見張りの目（2 機で入れかわる・レーザーは 1 機だけ・ハーマンが引いても進む）"; node veye.js
on l2 text; need vscenes; echo "== 落ちる 1 機（軌道・3 機で引く・足りない引き方）"; node l2fall.js
on l2 text; need vscenes; echo "== 二つの火（同時に撃つ・先に撃つ・助けに行かない）"; node l2fire.js
on l text; need vscenes; echo "== 漂う人たち（引いて止める・銃を向けた機体・空気が切れた艇）"; node ldrift.js
on l text; need vscenes; need leynosdata; echo "== 黙った観測所（持つ・守る・持ちかえる）"; node lquiet.js
on v l l2 text; need vscenes; echo "== 次にする事の表示（全部の面に出るか）"; node goals.js
on body; echo "== ジャンプ"; node jumph.js
on body; echo "== 着地"; node jumpland.js
on body; echo "== 着地で止まる"; node landstop.js | head -4
on body; echo "== ダッシュからの制動"; node roll_brake.js
on v; echo "== ステージ1"; node stage_test3.js | tail -2
on v; echo "== 敵"; node enemy_test.js | tail -1
on body; echo "== 転倒（乱数入力）"
on body; node fuzz.js 7 | tail -1
on body; node fuzz.js 8 | tail -1
on body; node fuzz.js 9 | tail -1
on body; node fuzz.js 10 | tail -1
on body; node fuzz.js 11 | tail -1
on body; echo "== 無重力（噴射口 3 基）"; node zerog.js
on v; need stage2data; echo "== ステージ2"; node stage2_test.js | tail -2
on v; need stage2data; echo "== ステージ2 の物（射出機・回る砲台・近接機雷・ボス。解析 82）"; node valken_s2_kinds.js
on v l l2 gh; need vscenes; echo "== 面の結果は、先に決まった方（検証 413。設計の見直し 104）"; node outcome.js
on v l l2 gh; need stage2data; echo "== ヴァルケンの画面の端でやられる決まり（どの面も同じ。検証 371.2。設計の見直し 82）"; node off_screen.js
on v l l2; need stage2data vscenes; echo "== 操縦が切れる所と、勝手に進む画面での操縦（検証 556・557。設計の見直し 144・145）"; node hands_off.js
on v l l2 gh; need vscenes stage1data stage2data; echo "== 体の大きさと絵（検証 559）"; node body_size.js | grep -v "^ok  "
on v l l2 gh page; need vscenes; echo "== 敵の弾の絵（名ざした絵が全部あるか。試作 422）"; node shot_art.js
on v l l2 gh; need stage2data; echo "== 面の始まりの動き（跳びこむ・流れて入る・打ち出し。検証 335）"; node stage_enter.js
on v; need stage2data vscenes stage3data; echo "== ヴァルケンの面の始めの会話（検証 517.1。試作 564）"; node v_opening.js
on v; need stage2data vscenes stage3data; echo "== ヴァルケンの爆発の形と音（検証 518。試作 566）"; node v_booms.js
on v; need stage2data vscenes stage3data; echo "== ヴァルケンの弾が当たった時の形（検証 521。試作 569）"; node v_hitform.js
on every; if [ -f ../dist/thirdlaw_dev.html ]; then echo "== 起動（ブラウザなし）"; node page_smoke.js | grep -v '^進行' | tail -5; fi
on body; echo "== 関節の動いた範囲（自機）"; node joint_range.js
on body; echo "== 起き上がり（倒れた機体が、床の形・重さ・滑りやすさを変えても、手足で床を押して立てる。設計の見直し 156）"; node getup.js
on body; echo "== 急な下り坂を歩いて、踏み出した足が床に着くか"; node downhill_step.js
on body; echo "== 続く段を上りながら跳んで、着いて立てるか"; node stair_jump.js
on body; echo "== 坂の上に倒れても、ずり落ちながら起き始めて立てるか"; node slope_getup.js
on body; echo "== 段のすぐ手前へ飛び降りて、段に触れても跳ね上がらないか"; node ledge_hop.js
on body; echo "== 運動量と回る勢いの釣り合い（重さも噴射も無い所で、機体・弾・当たりの合計が変わらない。設計の見直し 158）"; node balance.js
on body; echo "== 転倒と跳びの速さ（倒れて滑る間に速くならない・ダッシュから跳ぶ速さの比。設計の見直し 60）"; node tumble_jump.js
on body; echo "== 弾の当たりの形（脚まで。設計の見直し 62）"; node leg_hit.js
on v; echo "== ヴァルケンの盾持ちの被弾と衝撃"; node v_walker_guard.js
on body; echo "== 低重力での段差への着地"; node step_landing.js
on body; echo "== 宙の脚が関節の範囲の中だけを動くか（設計の見直し 120）"; node leg_air.js
on v; need stage3data; echo "== 画面の端に押しつけられても外へ抜けない（設計の見直し 120）"; node edge_push.js
on v l; need leynos1data stage1data vscenes; echo "== 場面の出来事で画面がゆれる長さ（検証 398.4。試作 457）"; node quake.js
on v l l2 gh; need leynos1data stage1data; echo "== 倒すのに要る弾の数（検証 416.3。試作 456）"; node need_hits.js
on v l l2; need leynos1data vscenes; echo "== 照準の回る速さと武器の重さ（設計の見直し 63）"; node aim_weight.js
on body; echo "== 走りながら跳ぶ（設計の見直し 64）"; node jump_go.js
on body; echo "== 方向を押して跳ぶ・離して止まる（設計の見直し 164）"; node jump_side.js
on body; echo "== 坂を歩く速さ（設計の見直し 128）"; node slope_walk.js
on body; echo "== 崖から歩いて出る・壁ぎわを噴いて上がる（設計の見直し 72）"; node ledge.js
on body; echo "== すり抜け足場（設計の見直し 73）"; node thin_floor.js
on body; echo "== 跳ぶ高さ（原作と比べる。設計の見直し 65・73）"; node jump_height.js
on v l l2 gh; echo "== 選べる機体（段階 6-3）"; node mechs.js
on v l l2 gh; echo "== 倒した数で落ちる箱（検証 362。設計の見直し 79）"; node drops.js
on body; echo "== 磁石の靴（無重力の床）"; node magnet.js
on v; need stage3data; echo "== ステージ3 の仕掛け"; node stage3_func.js
on v; need stage3data; echo "== ステージ3 の外のレールの発射機のミサイル（検証 383.3）"; node stage3_rail.js
on v; need vscenes stage3data; echo "== ヴァルケンの煙・尾・火の粉（検証 505.3）"; node valken_trails.js
on v; need stage3data; echo "== ステージ3 の物（落ちる物・壊せる足場・歩く人・歩兵。解析 82）"; node valken_s3_kinds.js
on v; echo "== ステージ1 の最後の敵"; node stage1boss_func.js
on v l2; need stage1data; echo "== 受けた傷を親へ渡す物（設計の見直し 71）"; node pass_harm.js
on body; echo "== レイノス自機（平地）"; node leynos_walk.js
on body; echo "== レイノス2 自機（平地）"; TL_PSET=l2 node leynos_walk.js
on l; need leynos1data; echo "== レイノス 1 面目の地形を渡る"; node leynos1_walk.js
on l; need leynos1data; echo "== レイノス 1 面目の進行"; node leynos1_play.js
on v; echo "== ヴァルケンの残りの場面（地形だけ）"; node vscene_test.js
on l; need leynosdata; echo "== レイノスの全部の場面（地形だけ）"; node leynos_scenes.js
on l; need leynosdata; echo "== レイノスの敵の弾と失敗の文（検証 146・147・160）"; node leynos_shots.js
on l; need leynosdata; echo "== レイノスの光・横切る艦・浮く砲台（検証 313・314）"; node leynos_ray.js
on l; need leynosdata; echo "== レイノス 8c の 2 回目の相手と最後の相手、7b の噴射（検証 340〜342）"; node leynos_8c.js
on l; need leynosdata; echo "== レイノスのくじで出る物の、出る所（検証 351。試作 378）"; node leynos_lot.js
on l; need leynosdata; echo "== レイノス：6a の終わりの壁、左へ戻れなくなる所（検証 406。試作 442）"; node leynos_406.js
on l; need leynosdata; echo "== レイノス：地形を見る点（検証 453。試作 493）"; node leynos_453.js
on l; need leynosdata; node leynos_contact.js
on l; need leynosdata; node leynos_guard.js
on l; need leynosdata; echo "== レイノス 4a：いっしょに落ちている間の物の動き（検証 497・498。試作 541）"; node leynos_fall.js
on v l; need leynosdata vscenes; echo "== 物理の機体の出方（検証 352。試作 379）"; node suit_enter.js
on v l; need leynosdata vscenes; echo "== 倒されずに消える物の、消える所と時間（検証 353。試作 380）"; node leave.js
on l; need leynosdata vscenes; echo "== レイノスの機体の種類の表（検証 354・355.4。試作 381）"; node leynos_unit.js
on l; need leynosdata; echo "== レイノスの敵と味方の姿・建物の砲台の向き（試作 647）"; node leynos_pose.js
on l; need leynosdata; echo "== レイノスの、飛ぶだけの味方（試作 648）"; node leynos_flyby.js
on l2; need vscenes; echo "== レイノス2 の、1 f に何度も進む弾（試作 649）"; node l2_fastshot.js
on l; need leynosdata vscenes; echo "== レイノスの機体は、壁に止められたら跳ぶ（検証 368。試作 390）"; node leynos_wall.js
on v l; need leynosdata vscenes; echo "== 着く・出る時に強くはじかれない（検証 431.3。試作 471）"; node no_kick.js
on body; echo "== 倒れた機体は起きるまで操縦を出さない（検証 435.4。試作 472）"; node fallen.js
on v; echo "== ヴァルケンの敵の銃（検証 439。試作 476）"; node valken_guns.js
on v l l2 gh; echo "== 物が撃つ弾の重さと反動"; node foe_recoil.js
on v; need vscenes; echo "== 着地で止まる（ヴァルケンの敵の機体。検証 359.1。試作 384）"; node land_hold.js
on v; need vscenes; echo "== 着地から 256 f ごとに跳ぶ（ヴァルケンの敵の機体。検証 367。試作 389）"; node jump_beat.js
on v; need vscenes; echo "== 固定砲台の行と円盤の撃ち方（検証 369。試作 391）"; node turret_rows.js
on v; need vscenes; echo "== 場面 10 の穴ごとの出方と、ステージ2 の岩に載った砲台（検証 370。試作 392）"; node valken_holes.js
on v l l2 gh page; need stage1data vscenes leynosdata; echo "== 表示の言葉（検証 412 章。試作 450）"; node hud.js
on v; need stage3data; echo "== 触れて押す物（検証 467 章。試作 512）"; node push_forms.js
on v l l2; need vscenes; echo "== 武器の持ちかえ（検証 373.3。試作 395）"; node arm_swap.js
on l2; need vscenes; echo "== レイノス2 の飛ぶ敵 R6 と戦車 R5 の砲（検証 374。試作 396）"; node l2_verify374.js
on l2; need vscenes; echo "== レイノス2 の大きい敵 R16 の攻撃の段（検証 376。試作 398）"; node l2_verify376.js
on l2; need vscenes; echo "== レイノス2 任務 6 の人型の敵 R21 と砲 R19（検証 377。試作 399）"; node l2_verify377.js
on l2; need vscenes; echo "== レイノス2 の砲 R19 と小さい敵 R14 の撃つ回り（検証 378。試作 401）"; node l2_verify378.js
on l2; need vscenes; echo "== レイノス2 任務 7 の QZ の砲の回り（検証 379。試作 402）"; node l2_verify379.js
on v l; need leynosdata; echo "== ステージ2 の射出機・レイノスの浮いて撃つ敵・物の数え（検証 380。試作 403）"; node verify380.js
on body; echo "== 引く力の無い床では足が立たない（検証 382。試作 406）"; node zg_feet.js
on body; echo "== 着地したあと、入力が無ければ止まるか（設計の見直し 89）"; node stand_still.js
on body; echo "== 飛ぶ体が、床と壁に強くぶつからずに計画を追うか（設計の見直し 90）"; node chase_way.js && node chase_hover.js
on body; echo "== 上がれない段へ歩いて入っても、つまずいて倒れないか（設計の見直し 92）"; node step_trip.js
on body; echo "== 段の角へ胴から降りても跳ね飛ばないか"; node corner_land.js
on body; echo "== 横に速いまま落ちても足が着くか"; node fast_land.js
on body; echo "== ダッシュで床の端から出ても、宙で回って倒れないか"; node edge_run.js
on body; echo "== レイノス2 のダッシュと宙の動きに背中の噴射を使うか"; node dash_jet.js
on body; echo "== 背中の噴射で押すダッシュが、下り坂で床を離れないか"; node downhill_jet.js
on body; echo "== 天井の低い所で跳んでも、頭を強く打たず、倒れないか（設計の見直し 97）"; node low_roof.js
on body; echo "== 坂へ走りこんで倒れないか（設計の見直し 167）"; node slope_run.js
on body; echo "== 急な坂を、横を押すだけで歩いて越えられるか"; node steep_walk.js
on body; echo "== 急な坂の途中に止まった所から、歩きでもダッシュでも登り切れるか"; node steep_mid.js
on body; echo "== 上がれない段へ押し続けてから跳んで、倒れずに上がれるか"; node wall_jump.js
on body; echo "== 足の荷重が抜けて体が回された時、噴射で起こせるか"; node unload_right.js
on body; echo "== 向きを固定して後ろへ進んでも、歩きとダッシュが前と同じ速さか"; node back_speed.js
on body; echo "== 速いまま宙から上り坂へ着いて、倒れずに受けられるか"; node slope_land.js
on body; echo "== 立ち止まって速さが 0 に限りなく近づいても、値が壊れないか"; node still.js
on body; echo "== 斜めの天井や、坂と壁の境へ深く入った体が、挟まらず、飛ばされずに戻るか"; node ceil_stuck.js
on body; echo "== 段の手前で跳んで、倒れずに段へ上がれるか"; node step_jump.js
on body; echo "== 上がれない段・浮いた箱・崖の向かいの壁の手前で、歩く速さを落とすか"; node wall_slow.js
on body; echo "== 台の縁へ落ちた時に、足を台へ着けて倒れずに済むか"; node edge_land.js
on body; echo "== 立てない急な坂の縁で、向きを変えても倒れないか"; node edge_turn.js
on v l l2 gh; echo "== 坂と坂のすき間にはさまれても、抜け出せるか"; node wedge.js
on v l l2 gh; echo "== 立てない高さのすき間から、這うか噴射で抜け出せるか"; node crawl.js
on body; echo "== 急な坂の中に埋まった床へ足を着けないか"; node buried_step.js
on body; echo "== ダッシュで上り坂へ入り、倒れずに越えられるか"; node slope_dash.js
on body; need vscenes; echo "== 坂の途中で跳んで、倒れずに足が離れるか"; node slope_jump.js
on body; need vscenes; echo "== 坂の終わりの低い崖へ滑って出て、体を突き上げないか"; node crest_leg.js
on body; echo "== 選べる全機体が、ダッシュ・逆ダッシュ・跳躍・停止で倒れないか"; node mech_dash.js
on body; echo "== 立った所から歩き出す速さ"; node walk_start.js
on body; echo "== 崖へダッシュで走り出す速さ"; node cliff_dash.js
on body; echo "== 床の上で計画を追う機体が壁の手前で止まる"; node foot_wall.js
on body; echo "== 坂の四角の境目を横の壁と取り違えない"; node slope_seam.js
on body; echo "== 谷へ下る坂では、着くまでに速さを落とす"; node valley_dash.js
on body; echo "== 緩い坂の終わりで床を離れる前に、先の急な坂に合わせて速さを落とす"; node crest_slow.js
on l; need leynosdata vscenes; echo "== レイノスの面の下り坂で、立ち止まってから歩き出す・撃つ"; node hill_start.js
on body; echo "== 下り坂で、跳ぶ・振り返る・止まるをして、倒れないか（設計の見直し 98）"; node downhill.js
on body; echo "== 縮みきった脚の当たりがはね返さないか（設計の見直し 100）"; node bottom.js
on v; need vscenes; echo "== ヴァルケンの最後の敵と、動かない場面 5 の画面（設計の見直し 110）"; node valken_giant.js
on v; need vscenes; echo "== 場面 9 の 4 機目（設計の見直し 113）"; node valken_scene9.js
on v l l2 gh; need vscenes; echo "== 結末の動画の名前（設計の見直し 112）"; node films.js
on v l; need stage2data vscenes; echo "== 地形を見ない敵が地形の手前で止まらず、床に乗る敵が沈まないか（設計の見直し 93・94）"; node noterr.js
on v l l2 gh; need stage2data; echo "== 地形の中に出る機体が弾き飛ばされないか（設計の見直し 88）"; node spawn_clear.js
on v; need vscenes; echo "== 撃つはずの物が撃つか（全部の面。検証 380・381。試作 405）"; node shooters.js v:
on l; need leynosdata; node shooters.js l:
on l2; need vscenes; node shooters.js l2:
on l2; need vscenes; echo "== レイノス2 任務 2 の落石（エミュレーターの 77 軌道と比較）"; node l2_rocks.js
on l2; need vscenes; echo "== 機体が画面の中で一瞬で別の所へ移らないか（レイノス2 任務 2 の味方。見直し 101）"; node warp.js
on l; need leynosdata; echo "== レイノスの面の進行（2 面目以降）"; node leynos_stages.js --case=0
on l; need leynosdata; node leynos_stages.js --case=1
on l; need leynosdata; node leynos_stages.js --case=2
on l; need leynosdata; node leynos_stages.js --case=3
on l; need leynosdata; node leynos_stages.js --case=4
on l; need leynosdata; node leynos_stages.js --case=5
on l; need leynosdata; node leynos_stages.js --case=6
on l; need leynosdata; node leynos_stages.js --case=7
on l; need leynosdata; node leynos_stages.js --case=8
on l; need leynosdata; node leynos_stages.js --case=9
on l; need leynosdata; node leynos_stages.js --case=10-
on l; echo "== レイノスの砲の表（向きと拍子）"; node leynos_guns.js | tail -1
on l; echo "== レイノスの操縦の拍子（\$F0CE。検証 14 章。試作 235）"; node leynos_beat.js
on v; need vscenes; echo "== ヴァルケン 場面 4（外壁）の進行"; node valken_scene4.js
on v; need stage1data vscenes; echo "== ヴァルケン：壊すと地図のますが書きかわる物（検証 371・407。試作 443）"; node valken_breaks.js
on v; need vscenes; echo "== ヴァルケン 場面 5・6（大気圏突入）の進行"; node valken_scene56.js
on v; need vscenes; echo "== ヴァルケン 場面 7 の始めの空の戦い・場面 14 の小さいミサイル・場面 6 の射撃（検証 468・469）"; node valken_sky7.js
on v; need vscenes; echo "== ヴァルケン 場面 7（地上の基地）の飛ぶ機体とミサイル"; node valken_scene7.js
on v; need vscenes; echo "== ヴァルケン 場面 10 を抜ける所（終わりの物体）"; node valken_exits.js
on v l l2; need vscenes; echo "== 面の終わり方（検証 327・329・330。試作 362）"; node scene_ends.js
on l; need leynosdata; echo "== レイノスの面の始め：1 面目に降るミサイルと、いる味方（試作 640）"; node ly_open.js
on l; need leynosdata; echo "== レイノスの艦：向きで替わる砲、扉の段、シャトルから出る機体（試作 641）"; node ly_ship.js
on v; need vscenes; echo "== ヴァルケン 場面 10 の触れる物：走ってくる腕・長い敵（検証 342.2）"; node valken_sc10.js
on v; need vscenes; echo "== ヴァルケンの、倒した時・画面の位置で出る会話と、画面の左の限り（検証 451）"; node valken_events.js
on v; need vscenes; echo "== ヴァルケン 場面 14 の部品の砲・画面の送り（検証 134・148）"; node valken_sc14.js
on v; need vscenes; echo "== ヴァルケン 場面 16 の種類 70・72・76（解析 81）"; node valken_s16.js
on v; need vscenes; echo "== ヴァルケン 場面 16 の 7A・78、場面 10 の 60、場面 17（解析 83）"; node valken_83.js
on v; echo "== ヴァルケン ステージ1 の時間で円盤を出す仕掛け（解析 84 の 11 章）"; node valken_saucer.js
on v; need vscenes; echo "== ヴァルケン 場面 12 の機体の考える処理（検証 13 章。試作 231）"; node valken_pilots.js
on v; need vscenes; echo "== ヴァルケン 大きさの違う機体と車（試作 603）"; node valken_suits.js
on v l l2 gh; need vscenes; echo "== 全部の面を動かす（例外なし）"; node vscene_smoke.js
on v; need vscenes; echo "== ヴァルケン 着くまで弾が当たらない敵（場面 7・8・11）"; node valken_afar.js
on v l; need vscenes stage3data; echo "== 物の向き（絵の返し）"; node facing.js
on v l2; need stage1data stage2data vscenes stage3data; echo "== 場を片づける係と、飾りの数の限り"; node clear_field.js
on l l2; need vscenes leynosdata; echo "== レイノス2 の白い光と、レイノス 6c の番人の終わり"; node boss_white.js
on v l l2; need vscenes stage3data; echo "== 倒れた時・撃たれた時の見せ方"; node fell.js
on v l l2 gh page; need leynosdata vscenes stage3data; echo "== 音の番号と、途中で替わる曲（検証 401。試作 439）"; node sounds.js
on every; echo "== 会話の文に、字に直せない符号が残っていないか（試作 608）"; node talk_text.js
on v l l2 gh; echo "== 傷を受けない物（欄 hard）は、原作で撃たれる箱を持つ物だけか"; node hard.js
on v l l2 gh; echo "== 壊せる物が、得点と装甲の番号を持つか"; node rows.js
on v l l2 gh; need vscenes stage3data; echo "== 画面の限り"; node cam_lim.js
on l2; need vscenes; echo "== レイノス2 の飛ぶ敵の動き R14・R3・R4、試合の 2 人目の弾の出る所（検証 15・20・23 章。試作 237・238）"; node l2_fly.js
on l2; need vscenes; echo "== レイノス2 の爆発と打撃から飛ぶかけら、任務 1 の最後の敵の砂煙（試作 543・544）"; node l2_chip.js
on l2; need vscenes; echo "== レイノス2 の決まり：車の装甲・爆発の点・逃げる本体と罰点 DP・任務 6 の腕・試合の 2 人目の組の間（検証 27〜31 章。試作 241）"; node l2_rules.js
on l2; need vscenes; echo "== レイノス2 の人型の味方 R26・R27・R30：倒れない・銃の間・指図 9（段階 4-1。検証 138〜140 章）"; node l2_allies.js
on l2; need vscenes; echo "== レイノス2 の味方の銃：始めの艦の砲台・部隊の味方 R28（試作 366。検証 334 章）"; node l2_guns.js
on l2; need vscenes; echo "== レイノス2 の当たっても消えない弾と、大きい傷のあとの無敵（試作 638。検証 599.2）"; node l2_stay.js
on v l l2; need leynosdata vscenes; echo "== 撃たれる箱：原作の箱の行から作る 1 つの仕組み（試作 367。検証 339〜341 章）"; node boxes.js
on l2; need vscenes; echo "== レイノス2 の滑る床：止まり方の倍率と、滑り止めの足（検証 364・365。設計の見直し 80）"; node l2_floor.js
on l2; need vscenes; echo "== レイノス2：薬莢と見る物・任務 7 の火花（検証 450.4。試作 494）"; node l2_deco.js
on v l; need vscenes; echo "== 煙と爆発は、まわりの空気の速さで流れる（検証 595。試作 634）"; node air_flow.js
on v; need vscenes; echo "== 場面 12 の機体を吊る敵（試作 496）"; node carry6a.js
on v l2; need vscenes; echo "== エースの落ち方・場面 9 の浮く敵・緑の艇の地雷（検証 454。試作 495）"; node round454.js
on v; need vscenes; echo "== 場面 8 の護衛が戻る・場面 4 の腕が流れる（検証 455。試作 497）"; node round455.js
on l2; need vscenes; echo "== レイノス2 の、倒れた体が残る決まり（検証 457。試作 500）"; node l2_stay.js
on v; need vscenes leynosdata; echo "== シャトルの絵の置き場・噴射の柱・煙と、4c の番人の爆発（検証 449・452。試作 501）"; node v_shuttle.js
on v; need vscenes leynosdata; echo "== 相手が画面へ入ってくる動き（検証 458。試作 502）"; node v458.js
on v; need vscenes; echo "== レイノス2 の縦の揺れと、QZ の出る所（検証 461。試作 506）"; node v461.js
on v l l2 gh page; need vscenes leynosdata; echo "== 一時停止の小さい地図（試作 654）"; node v_chart.js
on v; need vscenes leynosdata; echo "== 飾り：集まる火花・橋げた・燃える火・8c の遠景（試作 494）"; node v_deco.js
on v l l2 gh; need vscenes leynosdata; echo "== やられた自機の壊れ方（試作 602）"; node ruin.js
on l2; need vscenes; echo "== レイノス2 任務 3 の試合の相手 1・3・4・5 人目：足の段・体・1 人目の誘導弾（段階 4-2。検証 203〜210 章）"; node l2_duel.js
on l2; need vscenes; echo "== レイノス2 の傷の式・レイノスの爆発する弾"; node l2_damage.js
on v; echo "== 敵の武器（ヴァルケンの敵メカ：原作／一式）"; node enemy_arms.js
on l2; need vscenes; echo "== レイノス2 の任務 2・6（基地の中・落石・人型の機体）"; node l2_missions.js
on l2; need vscenes; echo "== レイノス2 の任務の終わり方（検証 452.3）"; node l2_endings.js
on v l; echo "== 描くだけの小さい物の動き（試作 535）"; node fleck.js
on l; echo "== レイノスの銃口の光と水しぶき（試作 536）"; node leynos_fx.js
on l2; need vscenes; echo "== レイノス2 の銃口の光（試作 538）"; node l2_glow.js
on l2; need vscenes; echo "== レイノス2 の弾が当たった火花・敵の銃口の光・体に付く点（試作 539・540）"; node l2_sparks.js
on l2; need vscenes; echo "== レイノス2 の地図の点滅する灯り（試作 534）"; node l2_lamps.js
on l2; need vscenes; echo "== レイノス2 の小さい地図に出る形（試作 643）"; node l2_blip.js
on l2; need vscenes; echo "== レイノス2 の置き場の行をいつ使うか（試作 644）"; node l2_use.js
on v; need stage2data; echo "== ヴァルケンのボスの見た目と動き（試作 645）"; node valken_boss_look.js
on l2; need vscenes; echo "== レイノス2 の宇宙の敵・戦車・任務 6 の最後（解析 55）"; node l2_space.js
on l2; echo "== レイノス2 の武器（表の全部。間・込め直し・1 回の弾・40 px の傷・反動）"; node l2_weapons.js
on l2; need vscenes; echo "== レイノス2 の装甲（検証 625.2）"; node l2_plates.js
on l2; echo "== レイノス2 の機動力と跳躍高"; node l2_mobile.js
on l2; echo "== レイノス2 の武器と盾の必要点"; node l2_power.js
on l2; need vscenes; echo "== レイノス2 の成績（解析 59）"; node l2_tally.js
on l2; need vscenes; echo "== レイノス2 の手に持たない武器（検証 625.1）"; node l2_subarm.js
on l2; need vscenes; echo "== レイノス2 の誘導弾・続く爆発・武器ごとの画面の倍率（検証 296・297.3）"; node l2_missiles.js
on v; echo "== ヴァルケンの武器（検証 316・319・320。試作 354）"; node valken_weapons.js
on l; need leynosdata; echo "== レイノスの武器（検証 321。試作 357）"; node leynos_weapons.js
on l; need leynosdata; echo "== レイノスの装備 ARMOR・SHIELD の耐久と重さ（設計の見直し 125）"; node leynos_gear.js
on l; need leynosdata; echo "== レイノスの難しさ（検証 332.4・403.2。試作 661）"; node leynos_grade.js
on l; need leynosdata; echo "== レイノスのミッションのあとの成績（検証 512。試作 662）"; node leynos_tally.js
on l; echo "== レイノスの爆発の傷（検証 322・323。試作 359）"; node leynos_blast.js
on v l l2; need vscenes leynosdata; echo "== 敵の攻撃が、だれに当たるか：味方・盾・自機の誘導弾・自機（検証 414。試作 452）"; node who_hit.js
on v; echo "== 触れる判定：物の箱・点と、自機の体の形（設計の見直し 70）"; node touch.js
on v; need stage2data; echo "== ヴァルケンの得点と NAPALM の手に入れ方（検証 315。試作 355）"; node valken_score.js
on l2; need leynos1data vscenes; echo "== レイノス2 のレーザー・機体の力・耐久の自然な戻り（検証 296.4・297.1・297.2）"; node l2_laser.js
on l2; need vscenes; echo "== レイノス2 の PUNCH と通常の盾"; node l2_guard.js
on l2; need vscenes; echo "== レイノス2 の銃口と弾の発射位置"; node l2_muzzle.js
on l2; need vscenes; echo "== レイノス2 の散布と反動"; node l2_spread.js
on l2; need vscenes; echo "== レイノス2 の銃口の速度"; node l2_muzzle_speed.js
on l2; need vscenes; echo "== レイノス2 の通常弾と動く標的"; node l2_impact.js
on l2; need vscenes; echo "== 敵の通常弾の射出速度と力積"; node l2_enemy_impact.js
on l2; need vscenes; echo "== 敵と味方の砲の初速と反動"; node l2_enemy_launch.js
on l2; need vscenes; echo "== レイノス2 の散弾の衝撃と損傷"; node l2_pellets.js
on l2; need vscenes; echo "== 敵の散弾を受けた機体と盾"; node l2_incoming.js
on l2; need vscenes; echo "== 通常の盾・味方・自機の連続被弾"; node l2_hitgap.js
on l2; need vscenes; echo "== レイノス2 の誘導弾の直撃と爆発"; node l2_missile.js
on l2; need vscenes; echo "== レイノス2 の敵の誘導弾の発射と軌道"; node l2_launch.js
on body; echo "== 押し出す物に当たる（近づく分だけ、重なった面に。設計の見直し 54）"; node knock.js
on l2; need vscenes; echo "== レイノス2 の特別な武器・噴射の熱（検証 298・301・302）"; node l2_special.js
on l2; need vscenes; echo "== 無重力の方向入力・加速・過熱と冷却"; node l2_zgboost.js
on v l l2; need leynosdata vscenes; echo "== 敵の弾の居られる範囲と、同時に居られる数（3 作品。試作 347）"; node shot_slots.js
on l2; need vscenes; echo "== 倍率と通常弾の消える位置"; node l2_shot_edge.js
on l2; echo "== 飛行中の機体どうしの接触"; node l2_suit_contact.js
on l2; need vscenes; echo "== 味方の射出順と反動"; node l2_ally_fire.js
on l2; need vscenes; echo "== R25 の発進"; node l2_sortie.js
on l2; need vscenes; echo "== R25 の目標選択・噴射・反動"; node l2_r25_motion.js
on l2; need vscenes; echo "== R28 の踏み切り・着地・反動"; node l2_r28_motion.js
on l2; need vscenes; echo "== R28 の被弾時の損傷・速度と離床"; node l2_r28_hit.js
on l2; need vscenes; echo "== R14 の速度指令と重力復帰"; node l2_r14_motion.js
on l2; need vscenes; echo "== 画面外での艇の折り返しと歩兵の位置"; node l2_patrol.js
on l2; need vscenes; echo "== QZ の突進軌道と制動"; node l2_qz_motion.js
on l2; need vscenes; echo "== 弾が誘導弾と機体に当たる順序"; node shot_order.js
on l2; need vscenes; echo "== 胴と誘導弾が重なる位置の境界"; node l2_contact_order.js
on l2; need vscenes; echo "== 飛行中の誘導弾と実弾の接触時刻"; node l2_crossing.js
on body; echo "== 動きの物差し（機体 10 × 重力 6 × 地形 3 の照合の値。変わったら node motion_matrix.js の表を変更前後で比べる）"; node motion_matrix.js | tail -1
on v l l2 gh page; if [ -f ../dist/thirdlaw_dev.html ]; then echo "== 描画の照合（全部の面 × 600 フレームの描く命令。変わったら node draw_hash.js --stages を直す前の HTML と比べる）"; node draw_hash.js; fi
on v l l2 gh page; if [ -f ../dist/thirdlaw_dev.html ]; then need vscenes; echo "== 面が描く絵と頼む音は、その作品の物だけ（検証 575。試作 617）"; node own_art.js; fi
ITEMS
# 項目は bash -o pipefail で動かす（| tail などを通しても、試験の失敗の値が消えないように）。失敗した項目は最後に並べ、終わりの値を 1 にする。NG で始まるか終わる行を出した項目は、終わりの値が 0 でも失敗に数える（設計の見直し 98。場面 14 の試験が NG のまま通っていた）
seq "$n" | xargs -P "${JOBS:-$(nproc)}" -I{} sh -c 'bash -o pipefail "$1/$2.sh" > "$1/$2.out" 2> "$1/$2.err" && ! grep -q "^NG\|NG$" "$1/$2.out" || echo "$2" >> "$1/fail"' sh "$out" {}
for i in $(seq "$n"); do cat "$out/$i.out"; cat "$out/$i.err" >&2; done
[ "$PICK" = all ] || echo "== 回した項目：$((n - $(ls "$out" | grep -c '\.off$')))/$n"
skip=$(ls "$out" | grep -c '\.skip$'); [ "$skip" -eq 0 ] || echo "== 原作の面の中身が無いので飛ばした項目：$skip"
if [ -f "$out/fail" ]; then echo "== 失敗した項目"; for i in $(sort -n "$out/fail"); do echo "$i: $(tail -n 1 "$out/$i.sh")"; done; exit 1; fi
