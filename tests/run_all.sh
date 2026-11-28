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
