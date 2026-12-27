#!/bin/sh
# sh tools/setup_env.sh <原作ファイルのフォルダ>。展開先はリポジトリ外。再実行可。
set -eu
repo=$(cd "$(dirname "$0")/.." && pwd -P)
node -e 'if (+process.versions.node.split(".")[0] < 22) throw Error("Node.js 22 以上が必要")'
[ "$#" -gt 0 ] || { echo '開発環境の確認完了。ビルドは python3 tools/build.py'; exit 0; }
roms=$(cd "$1" && pwd -P)
cd "$repo"
root=$(python3 -c 'import os,sys; print(os.path.realpath(sys.argv[1]))' "${THIRDLAW_ROM_DIR:-$repo/../local-rom}")
case "$root/" in "$repo/"*) echo 'ROM の展開先にはリポジトリ外を指定してください' >&2; exit 1;; esac
export THIRDLAW_ROM_DIR="$root"
python3 -c 'import stable_retro, capstone, py7zr, numpy, PIL'
mkdir -p "$root"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
verify() { echo "$2  $1" | sha256sum -c --status || { echo "ファイルを確認してください $1" >&2; exit 1; }; }
unpack() {
  [ -f "$root/$3/$4" ] && return 0
  verify "$1" "$2"
  python3 -I -m zipfile -e "$1" "$tmp/$3"
  mkdir -p "$root/$3"
  cp "$tmp/$3"/* "$root/$3/"
}
unpack "$roms/Juusou Kihei Valken Japan.zip" 2f31b7a2c11ace1c2dfd2dd9da699a8aa43c7a15000a31199fedabd2ff22365a valken 'Juusou Kihei Valken (Japan).sfc'
unpack "$roms/Juusou Kihei Leynos Japan.zip" 054cd8e2b4a50b249ed134264abf292bded05e2003864b34185c4bdf9208ab19 leynos 'Juusou Kihei Leynos (Japan).md'
gun="$roms/Front Mission Series - Gun Hazard Japan.zip"   # 調査中の 4 作目。無ければ飛ばす
[ ! -f "$gun" ] || unpack "$gun" 9360e5566186dfdd2727b31425d7732f6a5ff523a00c4995065f5c5956371e19 gunhazard 'Front Mission Series - Gun Hazard (Japan).sfc'
disc="$roms/Assault_Suit_Leynos_2_Japan.zip"
cue='Assault Suit Leynos 2 (Japan).cue'
if [ ! -f "$root/leynos2/$cue" ] && [ ! -f "$disc" ]; then
  LC_ALL=C; export LC_ALL
  cat "$disc".part_?? > "$tmp/disc.zip"
  disc="$tmp/disc.zip"
fi
unpack "$disc" 07b9920ad406ea09ed47e5ee3f16e6c0d41a1db75c706b491976efdbbb53cb00 leynos2 "$cue"

bios="$root/saturn_sys/sega_101.bin"
if [ ! -f "$bios" ]; then
  src="$roms/Saturn_BIOS_JP_v1.00.7z"
  if [ ! -f "$src" ]; then
    python3 -I -c 'import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extract("Saturn.7z", sys.argv[2])' "$roms/Saturn.7z.zip" "$tmp"
    src="$tmp/Saturn.7z"
  fi
  verify "$src" 5b63721c4bb3f1f5b4e41df170b8af4e1ac7ba83ce7e7100bbbfd5f5f202ad1c
  python3 -I -m py7zr x "$src" "$tmp/bios"
  mkdir -p "$root/saturn_sys"
  cp "$tmp/bios"/*.bin "$bios"
fi

save="$root/saturn_save"
states="$repo/assets/original/romdata/states/leynos2"
mkdir -p "$save"
[ -f "$save/Assault Suit Leynos 2 (Japan).bkr" ] || cp "$states"/*.bkr "$save/"
for f in "$states"/*.st.gz "$states"/rest_*/*.st.gz; do
  target="$save/$(basename "$f" .gz)"
  [ -f "$target" ] && continue
  gunzip -c "$f" > "$tmp/state"
  mv "$tmp/state" "$target"
done
python3 tools/check_env.py
