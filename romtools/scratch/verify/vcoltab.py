# ヴァルケン場面 5・6 の機体を出す表（$83:BB47・$83:BB6D。読む処理 $84:C2EE）を出す（検証 394 章）。使い方：python3 romtools/scratch/verify/vcoltab.py
#  1 行 6 語：＋12・＋0E（色の組と向き）・＋34・＋28・処理・組。0 の行で終わる
import sys, struct; sys.path[:0] = ['romtools']
import emu
r = open(emu.ROM['v'] if isinstance(emu.ROM, dict) else emu.ROM, 'rb').read(); r = r[512:] if len(r) % 0x8000 == 512 else r
for sc, a in ((5, 0xBB47), (6, 0xBB6D)):
    o = 3 * 0x8000 + (a & 0x7FFF)
    while struct.unpack_from('<H', r, o)[0]: v = struct.unpack_from('<6H', r, o); print('場面', sc, ' '.join('%04X' % x for x in v), '色の組', v[1] >> 9 & 7); o += 12
