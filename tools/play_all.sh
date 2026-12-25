#!/bin/sh
# sh tools/play_all.sh [出力ファイル]。完走できない面や結果の欠落があれば失敗する。
set -eu
cd "$(dirname "$0")/.."
D=$(mktemp -d)
trap 'rm -rf "$D"' EXIT
node -e "const { GM } = require('./tests/world.js'); console.log(Object.keys(GM.STAGES).filter(n => GM.STAGES[n].game && GM.STAGES[n].has !== false && !GM.STAGES[n].test).join('\n'))" > "$D/ids"
grep -q . "$D/ids" || { echo '対象の面がありません' >&2; exit 1; }

status=0
xargs -P "${JOBS:-$(nproc)}" -I{} sh -c 'node tools/playthrough.js "$1" 36000 > "$2/$1.log" && touch "$2/$1.ok"' _ {} "$D" < "$D/ids" || status=1
failed=''
while read -r id; do
  log="$D/$id.log"
  grep '^| [vl]' "$log" >> "$D/results" || status=1
  if [ ! -f "$D/$id.ok" ] || ! grep -Eq '^\| [vl][^|]*\|[^|]*\| (次へ [^ ]+|終わり) \|' "$log"; then
    failed="$failed $id"
    status=1
  fi
done < "$D/ids"
tee ${1:+"$1"} < "$D/results"
echo "着けなかった面：$failed"
exit "$status"
