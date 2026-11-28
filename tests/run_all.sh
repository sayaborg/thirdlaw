#!/bin/sh
# 数値を変えたら必ず回す。転倒の回数（fuzz）は乱数入力 10 分 × 5 本。
cd "$(dirname "$0")"
echo "== 値の抜け（undefined / NaN）"; node -e "const S=require('../src/sim.js');let bad=0;for(const n of ['player','suit','walker']){const b=Object.entries(S.PSETS[n]).filter(([k,v])=>v===undefined||(typeof v==='number'&&isNaN(v)));if(b.length){console.log(n,b);bad++}}console.log(bad?'NG':'ok')"
echo "== 歩き（平地、1 G）"; node walk.js
echo "== ジャンプ"; node jumph.js
echo "== 着地"; node jumpland.js
echo "== 着地で止まる"; node landstop.js | head -4
# ステージ1 と敵のテストは原作の地形の上の位置を使うので、原作のステージ（assets/original/stage1.js）があるときだけ回す
if [ -f ../assets/original/stage1.js ] && [ "$THIRDLAW_STAGE" != "placeholder" ]; then
echo "== ステージ1"; node stage_test3.js | tail -2
echo "== 敵"; node enemy_test.js | tail -1
else
echo "== ステージ1・敵：原作のステージがないので省く"
fi
echo "== 仮のステージ（読み込みと、開始地点に立つ）"; THIRDLAW_STAGE=placeholder node stage_placeholder_test.js
echo "== 転倒（乱数入力）"; for q in 7 8 9 10 11; do node fuzz.js $q | tail -1; done
echo "== 無重力の試験場"; node space_test.js
