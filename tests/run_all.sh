#!/bin/sh
# 数値を変えたら必ず回す。転倒の回数（fuzz）は乱数入力 10 分 × 5 本。
# 下の表の 1 行が 1 つの項目。項目は並行に動かし（同時に JOBS 個。既定は CPU の数）、
# 出力は表の順に並べる。標準出力は一本ずつ動かしたときと同じになる。
# どれかの項目が失敗（終わりの値が 0 でない）すると、最後に「== 失敗した項目」を出して 1 で終わる（段階 3。前は | tail で失敗が消えていた）。
# 長い台本は場合ごとに分けて並べる（--case。tests/cases.js）。最後の行は N- にして、場合が増えても漏れないようにする。
cd "$(dirname "$0")"
out=$(mktemp -d) || exit 1
trap 'rm -rf "$out"' EXIT
n=0
while IFS= read -r line; do
  n=$((n + 1)); printf '%s\n' "$line" > "$out/$n.sh"
done <<'ITEMS'
echo "== 値の抜け（undefined / NaN。全部の値の組）"; node psets_check.js
echo "== ブラウザ用の A の一覧の抜け"; node a_lists.js
echo "== 地形の形（天井の坂・下から抜けられる床。検証 316）"; node terrain.js
echo "== 注の中に入った文"; node comment_code.js
echo "== ジャンプ"; node jumph.js
echo "== 着地"; node jumpland.js
echo "== 着地で止まる"; node landstop.js | head -4
echo "== ステージ1"; node stage_test3.js | tail -2
echo "== 敵"; node enemy_test.js | tail -1
echo "== 転倒（乱数入力）"
node fuzz.js 7 | tail -1
node fuzz.js 8 | tail -1
node fuzz.js 9 | tail -1
node fuzz.js 10 | tail -1
node fuzz.js 11 | tail -1
echo "== 無重力（噴射口 3 基）"; node zerog.js
if [ -f ../assets/original/stage2data.js ]; then echo "== ステージ2"; node stage2_test.js | tail -2; fi
if [ -f ../assets/original/stage2data.js ]; then echo "== ステージ2 の物（射出機・回る砲台・近接機雷・ボス。解析 82）"; node valken_s2_kinds.js; fi
if [ -f ../assets/original/stage2data.js ]; then echo "== 面の始まりの動き（跳びこむ・流れて入る・打ち出し。検証 335）"; node stage_enter.js; fi
if [ -f ../dist/thirdlaw_dev.html ]; then echo "== 起動（ブラウザなし）"; node page_smoke.js | grep -v '^進行' | tail -4; fi
echo "== 関節の動いた範囲（自機）"; node joint_range.js
echo "== 転倒と跳びの速さ（倒れて滑る間に速くならない・ダッシュから跳ぶ速さの比。設計の見直し 60）"; node tumble_jump.js
echo "== 弾の当たりの形（脚まで。設計の見直し 62）"; node leg_hit.js
echo "== 照準の回る速さと武器の重さ（設計の見直し 63）"; node aim_weight.js
echo "== 走りながら跳ぶ（設計の見直し 64）"; node jump_go.js
echo "== 崖から歩いて出る・壁ぎわを噴いて上がる（設計の見直し 72）"; node ledge.js
echo "== すり抜け足場（設計の見直し 73）"; node thin_floor.js
echo "== 跳ぶ高さ（原作と比べる。設計の見直し 65・73）"; node jump_height.js
echo "== 選べる機体（段階 6-3）"; node mechs.js
echo "== 磁石の靴（無重力の床）"; node magnet.js
if [ -f ../assets/original/stage3data.js ]; then echo "== ステージ3 の仕掛け"; node stage3_func.js; fi
if [ -f ../assets/original/stage3data.js ]; then echo "== ステージ3 の物（落ちる物・壊せる足場・歩く人・歩兵。解析 82）"; node valken_s3_kinds.js; fi
echo "== ステージ1 の最後の敵"; node stage1boss_func.js
if [ -f ../assets/original/stage1data.js ]; then echo "== 受けた傷を親へ渡す物（設計の見直し 71）"; node pass_harm.js; fi
echo "== レイノス自機（平地）"; node leynos_walk.js
echo "== レイノス2 自機（平地）"; TL_PSET=l2 node leynos_walk.js
echo "== レイノス 1 面目の地形を渡る"; node leynos1_walk.js
echo "== レイノス 1 面目の進行"; node leynos1_play.js
echo "== ヴァルケンの残りの場面（地形だけ）"; node vscene_test.js
if [ -f ../assets/original/leynosdata.js ]; then echo "== レイノスの全部の場面（地形だけ）"; node leynos_scenes.js; fi
if [ -f ../assets/original/leynosdata.js ]; then echo "== レイノスの敵の弾と失敗の文（検証 146・147・160）"; node leynos_shots.js; fi
if [ -f ../assets/original/leynosdata.js ]; then echo "== レイノスの光・横切る艦・浮く砲台（検証 313・314）"; node leynos_ray.js; fi
if [ -f ../assets/original/leynosdata.js ]; then echo "== レイノス 8c の 2 回目の相手と最後の相手、7b の噴射（検証 340〜342）"; node leynos_8c.js; fi
if [ -f ../assets/original/leynosdata.js ]; then echo "== レイノスのくじで出る物の、出る所（検証 351。試作 378）"; node leynos_lot.js; fi
if [ -f ../assets/original/leynosdata.js ] && [ -f ../assets/original/vscenes.js ]; then echo "== 物理の機体の出方（検証 352。試作 379）"; node suit_enter.js; fi
if [ -f ../assets/original/leynosdata.js ] && [ -f ../assets/original/vscenes.js ]; then echo "== 倒されずに消える物の、消える所と時間（検証 353。試作 380）"; node leave.js; fi
if [ -f ../assets/original/leynosdata.js ] && [ -f ../assets/original/vscenes.js ]; then echo "== レイノスの機体の種類の表（検証 354・355.4。試作 381）"; node leynos_unit.js; fi
if [ -f ../assets/original/vscenes.js ]; then echo "== 着地で止まる（ヴァルケンの敵の機体。検証 359.1。試作 384）"; node land_hold.js; fi
if [ -f ../assets/original/leynosdata.js ]; then echo "== レイノスの面の進行（2 面目以降）"; node leynos_stages.js --case=0; fi
if [ -f ../assets/original/leynosdata.js ]; then node leynos_stages.js --case=1; fi
if [ -f ../assets/original/leynosdata.js ]; then node leynos_stages.js --case=2; fi
if [ -f ../assets/original/leynosdata.js ]; then node leynos_stages.js --case=3; fi
if [ -f ../assets/original/leynosdata.js ]; then node leynos_stages.js --case=4; fi
if [ -f ../assets/original/leynosdata.js ]; then node leynos_stages.js --case=5; fi
if [ -f ../assets/original/leynosdata.js ]; then node leynos_stages.js --case=6; fi
if [ -f ../assets/original/leynosdata.js ]; then node leynos_stages.js --case=7; fi
if [ -f ../assets/original/leynosdata.js ]; then node leynos_stages.js --case=8; fi
if [ -f ../assets/original/leynosdata.js ]; then node leynos_stages.js --case=9; fi
if [ -f ../assets/original/leynosdata.js ]; then node leynos_stages.js --case=10-; fi
echo "== レイノスの砲の表（向きと拍子）"; node leynos_guns.js | tail -1
echo "== レイノスの操縦の拍子（\$F0CE。検証 14 章。試作 235）"; node leynos_beat.js
if [ -f ../assets/original/vscenes.js ]; then echo "== ヴァルケン 場面 4（外壁）の進行"; node valken_scene4.js; fi
if [ -f ../assets/original/vscenes.js ]; then echo "== ヴァルケン 場面 5・6（大気圏突入）の進行"; node valken_scene56.js; fi
if [ -f ../assets/original/vscenes.js ]; then echo "== ヴァルケン 場面 7（地上の基地）の飛ぶ機体とミサイル"; node valken_scene7.js; fi
if [ -f ../assets/original/vscenes.js ]; then echo "== ヴァルケン 場面 10 を抜ける所（終わりの物体）"; node valken_exits.js; fi
if [ -f ../assets/original/vscenes.js ]; then echo "== 面の終わり方（検証 327・329・330。試作 362）"; node scene_ends.js; fi
if [ -f ../assets/original/vscenes.js ]; then echo "== ヴァルケン 場面 10 の触れる物：走ってくる腕・長い敵（検証 342.2）"; node valken_sc10.js; fi
if [ -f ../assets/original/vscenes.js ]; then echo "== ヴァルケン 場面 14 の部品の砲・画面の送り（検証 134・148）"; node valken_sc14.js; fi
if [ -f ../assets/original/vscenes.js ]; then echo "== ヴァルケン 場面 16 の種類 70・72・76（解析 81）"; node valken_s16.js; fi
if [ -f ../assets/original/vscenes.js ]; then echo "== ヴァルケン 場面 16 の 7A・78、場面 10 の 60、場面 17（解析 83）"; node valken_83.js; fi
echo "== ヴァルケン ステージ1 の時間で円盤を出す仕掛け（解析 84 の 11 章）"; node valken_saucer.js
echo "== ヴァルケン 場面 12 の機体の考える処理（検証 13 章。試作 231）"; node valken_pilots.js
if [ -f ../assets/original/vscenes.js ]; then echo "== 全部の面を動かす（例外なし）"; node vscene_smoke.js; fi
echo "== レイノス2 の飛ぶ敵の動き R14・R3・R4、試合の 2 人目の弾の出る所（検証 15・20・23 章。試作 237・238）"; node l2_fly.js
echo "== レイノス2 の決まり：車の装甲・爆発の点・逃げる本体と罰点 DP・任務 6 の腕・試合の 2 人目の組の間（検証 27〜31 章。試作 241）"; node l2_rules.js
echo "== レイノス2 の人型の味方 R26・R27・R30：倒れない・銃の間・指図 9（段階 4-1。検証 138〜140 章）"; node l2_allies.js
echo "== レイノス2 の味方の銃：始めの艦の砲台・部隊の味方 R28（試作 366。検証 334 章）"; node l2_guns.js
echo "== 撃たれる箱：原作の箱の行から作る 1 つの仕組み（試作 367。検証 339〜341 章）"; node boxes.js
echo "== レイノス2 任務 3 の試合の相手 1・3・4・5 人目：足の段・体・1 人目の誘導弾（段階 4-2。検証 203〜210 章）"; node l2_duel.js
echo "== レイノス2 の傷の式・レイノスの爆発する弾"; node l2_damage.js
echo "== 敵の武器（ヴァルケンの敵メカ：原作／一式）"; node enemy_arms.js
echo "== レイノス2 の任務 2・6（基地の中・落石・人型の機体）"; node l2_missions.js
echo "== レイノス2 の宇宙の敵・戦車・任務 6 の最後（解析 55）"; node l2_space.js
echo "== レイノス2 の武器（表の全部。間・込め直し・1 回の弾・40 px の傷・反動）"; node l2_weapons.js
echo "== レイノス2 の誘導弾・続く爆発・武器ごとの画面の倍率（検証 296・297.3）"; node l2_missiles.js
echo "== ヴァルケンの武器（検証 316・319・320。試作 354）"; node valken_weapons.js
echo "== レイノスの武器（検証 321。試作 357）"; node leynos_weapons.js
echo "== レイノスの爆発の傷（検証 322・323。試作 359）"; node leynos_blast.js
echo "== 触れる判定：物の箱・点と、自機の体の形（設計の見直し 70）"; node touch.js
echo "== ヴァルケンの得点と NAPALM の手に入れ方（検証 315。試作 355）"; node valken_score.js
echo "== レイノス2 のレーザー・機体の力・耐久の自然な戻り（検証 296.4・297.1・297.2）"; node l2_laser.js
echo "== 押し出す物に当たる（近づく分だけ、重なった面に。設計の見直し 54）"; node knock.js
echo "== レイノス2 の特別な武器・噴射の熱（検証 298・301・302）"; node l2_special.js
echo "== 敵の弾の居られる範囲と、同時に居られる数（3 作品。試作 347）"; node shot_slots.js
echo "== 動きの物差し（機体 10 × 重力 6 × 地形 3 の照合の値。変わったら node motion_matrix.js の表を docs/handoff/measure/ の前の表と比べる）"; node motion_matrix.js | tail -1
if [ -f ../dist/thirdlaw_dev.html ]; then echo "== 描画の照合（全部の面 × 600 フレームの描く命令。変わったら node draw_hash.js --stages を直す前の HTML と比べる）"; node draw_hash.js; fi
ITEMS
# 項目は bash -o pipefail で動かす（| tail などを通しても、試験の失敗の値が消えないように）。失敗した項目は最後に並べ、終わりの値を 1 にする
seq "$n" | xargs -P "${JOBS:-$(nproc)}" -I{} sh -c 'bash -o pipefail "$1/$2.sh" > "$1/$2.out" 2> "$1/$2.err" || echo "$2" >> "$1/fail"' sh "$out" {}
for i in $(seq "$n"); do cat "$out/$i.out"; cat "$out/$i.err" >&2; done
if [ -f "$out/fail" ]; then echo "== 失敗した項目"; for i in $(sort -n "$out/fail"); do echo "$i: $(cat "$out/$i.sh")"; done; exit 1; fi
