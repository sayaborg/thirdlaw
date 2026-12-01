#!/bin/sh
# 数値を変えたら必ず回す。転倒の回数（fuzz）は乱数入力 10 分 × 5 本。
cd "$(dirname "$0")"
echo "== 値の抜け（undefined / NaN）"; node -e "const S=require('../src/sim.js');let bad=0;for(const n of ['player','suit','walker']){const b=Object.entries(S.PSETS[n]).filter(([k,v])=>v===undefined||(typeof v==='number'&&isNaN(v)));if(b.length){console.log(n,b);bad++}}console.log(bad?'NG':'ok')"
echo "== ジャンプ"; node jumph.js
echo "== 着地"; node jumpland.js
echo "== 着地で止まる"; node landstop.js | head -4
echo "== ステージ1"; node stage_test3.js | tail -2
echo "== 敵"; node enemy_test.js | tail -1
echo "== 転倒（乱数入力）"; for q in 7 8 9 10 11; do node fuzz.js $q | tail -1; done
echo "== 無重力（噴射口 3 基）"; node zerog.js
if [ -f ../assets/original/stage2data.js ]; then echo "== ステージ2"; node stage2_test.js | tail -2; fi
if [ -f ../dist/thirdlaw_dev.html ]; then echo "== 起動（ブラウザなし）"; node page_smoke.js | tail -1; fi
echo "== 関節の動いた範囲（自機）"; node joint_range.js
echo "== 磁石の靴（無重力の床）"; node magnet.js
if [ -f ../assets/original/stage3data.js ]; then echo "== ステージ3 の仕掛け"; node stage3_func.js; fi
echo "== ステージ1 の最後の敵"; node stage1boss_func.js
echo "== レイノス自機（平地）"; node leynos_walk.js
echo "== レイノス 1 面目の地形を渡る"; node leynos1_walk.js
echo "== レイノス 1 面目の進行"; node leynos1_play.js
echo "== ヴァルケンの残りの場面（地形だけ）"; node vscene_test.js
if [ -f ../assets/original/leynosdata.js ]; then echo "== レイノスの全部の場面（地形だけ）"; node leynos_scenes.js; fi
if [ -f ../assets/original/leynosdata.js ]; then echo "== レイノスの面の進行（2 面目以降）"; node leynos_stages.js; fi
echo "== レイノスの砲の表（向きと拍子）"; node leynos_guns.js | tail -1
if [ -f ../assets/original/vscenes.js ]; then echo "== ヴァルケン 場面 4（外壁）の進行"; node valken_scene4.js; fi
if [ -f ../assets/original/vscenes.js ]; then echo "== ヴァルケン 場面 5・6（大気圏突入）の進行"; node valken_scene56.js; fi
if [ -f ../assets/original/vscenes.js ]; then echo "== ヴァルケン・レイノス2 の場面を動かす（例外なし）"; node vscene_smoke.js; fi
