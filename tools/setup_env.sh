#!/bin/sh
# 作業の環境を作る。何度動かしてもよい（もうある物は飛ばす）。
#   sh tools/setup_env.sh                 試作だけ（組み立てと試験に要る物を確かめ、画面を動かす道具の canvas を入れる）
#   sh tools/setup_env.sh <ROM のフォルダ>  原作の解析もする（下の 4 つのファイルが入ったフォルダを渡す）
#     Juusou Kihei Valken Japan.zip・Juusou Kihei Leynos Japan.zip・Assault_Suit_Leynos_2_Japan.zip・Saturn_BIOS_JP_v1.00.7z
#     これはリポジトリに入れない（CLAUDE.md の決まり 1）。持ち主（K さん）が渡す。
# 置く先は /home/claude（romtools/emu.py・romtools/saturn_emu.py と、測る道具がこの場所を読む）。レイノス2 の状態ファイルを広げるので約 2 GB 使う。
# 終わりに、3 作品を実機で少し動かして確かめる（tools/check_env.py）。
set -e
repo=$(cd "$(dirname "$0")/.." && pwd); home=/home/claude; roms=$1
node -e 'if (+process.versions.node.split(".")[0] < 22) { console.error("Node.js 22 以上が要る"); process.exit(1) }'
mkdir -p "$home/nodelib"
[ -d "$home/nodelib/node_modules/canvas" ] || (cd "$home/nodelib" && npm i --silent canvas@3.2)
if [ -z "$roms" ]; then echo "試作の環境はできた。次：python3 tools/build.py && sh tests/run_all.sh"; exit 0; fi

python3 -c 'import stable_retro, capstone, py7zr, numpy, PIL' 2>/dev/null || pip install --break-system-packages -q stable-retro==1.0.2 capstone py7zr numpy pillow
unpack() {   # unpack <包み> <sha256> <置く先> <できるファイルの 1 つ>
  [ -f "$3/$4" ] && return 0
  echo "$2  $roms/$1" | sha256sum -c --status || { echo "中身が違うか、無い：$roms/$1"; exit 1; }
  mkdir -p "$3"; python3 -I -m zipfile -e "$roms/$1" "$3"
}
unpack 'Juusou Kihei Valken Japan.zip' 2f31b7a2c11ace1c2dfd2dd9da699a8aa43c7a15000a31199fedabd2ff22365a "$home/rom/valken" 'Juusou Kihei Valken (Japan).sfc'
unpack 'Juusou Kihei Leynos Japan.zip' 054cd8e2b4a50b249ed134264abf292bded05e2003864b34185c4bdf9208ab19 "$home/rom/leynos" 'Juusou Kihei Leynos (Japan).md'
unpack 'Assault_Suit_Leynos_2_Japan.zip' 07b9920ad406ea09ed47e5ee3f16e6c0d41a1db75c706b491976efdbbb53cb00 "$home/rom/leynos2" 'Assault Suit Leynos 2 (Japan).cue'

bios="$home/rom/saturn_sys/sega_101.bin"   # 名前はエミュレータの本体の決まり
if [ ! -f "$bios" ]; then
  echo "5b63721c4bb3f1f5b4e41df170b8af4e1ac7ba83ce7e7100bbbfd5f5f202ad1c  $roms/Saturn_BIOS_JP_v1.00.7z" | sha256sum -c --status || { echo "中身が違うか、無い：Saturn_BIOS_JP_v1.00.7z"; exit 1; }
  tmp=$(mktemp -d); mkdir -p "$home/rom/saturn_sys"
  python3 -I -c 'import sys, py7zr; py7zr.SevenZipFile(sys.argv[1]).extractall(sys.argv[2])' "$roms/Saturn_BIOS_JP_v1.00.7z" "$tmp"
  mv "$tmp"/*.bin "$bios"; rmdir "$tmp"
fi

quiet="$home/rom/leynos2_quiet"   # 曲を鳴らさないディスク（効果音だけを録る道具が使う。解析 24）。音のトラック 2〜14 を同じ長さの 0 にする
if [ ! -d "$quiet" ]; then
  mkdir -p "$quiet"
  for f in "$home/rom/leynos2"/*; do
    case $f in
      *"(Track 01).bin"|*.cue) ln -s "$f" "$quiet/" ;;
      *) truncate -s "$(stat -c %s "$f")" "$quiet/$(basename "$f")" ;;
    esac
  done
fi

save="$home/rom/saturn_save"; from="$repo/assets/original/romdata/states/leynos2"   # レイノス2 の状態ファイル（測る道具は、広げた物をこのフォルダから名前で読む）と、本体の保存の記憶
mkdir -p "$save"; [ -f "$save/Assault Suit Leynos 2 (Japan).bkr" ] || cp "$from"/*.bkr "$save/"
for f in "$from"/*.st.gz "$from"/rest_20261212/*.st.gz; do   # 同じ名前が両方にある 5 つ（l2_body1_b など。中身は違う）は、先の方を使う
  t="$save/$(basename "$f" .gz)"; [ -f "$t" ] || gunzip -c "$f" > "$t"
done
python3 "$repo/tools/check_env.py"
