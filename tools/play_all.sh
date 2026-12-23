#!/bin/sh
# 全部の面を自動の操縦で終わりまで動かし、着けなかった面を並べる（設計の見直し 115）。使い方：sh tools/play_all.sh [出力のファイル]
#  先へ進めなくなる誤りをさがす道具。run_all.sh には入れない（長いので）。試作が 20 版ほど進むか、敵の出方・地形の当たりを変えたら動かす。
cd "$(dirname "$0")/.." || exit 1
D=$(mktemp -d); trap 'rm -rf "$D"' EXIT
node -e "const { GM } = require('./tests/world.js'); console.log(Object.keys(GM.STAGES).filter(n => GM.STAGES[n].game && GM.STAGES[n].has !== false && !GM.STAGES[n].test).join('\n'))" > "$D/ids"
xargs -P "${JOBS:-$(nproc)}" -I{} sh -c 'node tools/playthrough.js "$1" 36000 | grep "^| [vl]" > "$2/$1.txt"' _ {} "$D" < "$D/ids"
while read -r n; do cat "$D/$n.txt"; done < "$D/ids" | tee ${1:+"$1"}
echo "着けなかった面：$(while read -r n; do grep -q '次へ\|終わり' "$D/$n.txt" || printf '%s ' "$n"; done < "$D/ids")"
