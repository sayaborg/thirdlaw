"""検証 362：ヴァルケンの「何機か倒すごとに箱が落ちる」表（場面の始めの表 ＋$2E → $19EE、今の残り $19F0。読むのは $84:D53E）を、置いてある状態ファイルごとに書き出す。
  行は（倒す数, 中身）の並び。数が n なら n＋1 機目で落ちる。$7FFF は出ない、$FFFF は次の語の番地へ戻る"""
import sys, struct, glob, os; sys.path[:0] = ['romtools']
from emu import Emu
rom = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read(); W = lambda a: rom[0x18000 + (a & 0x7FFF)] | rom[0x18001 + (a & 0x7FFF)] << 8
e = Emu('v'); G = {}
for p in sorted(glob.glob('assets/original/romdata/states/st_*.bin')):
    e.load(open(p, 'rb').read()); r = e.ram()[0x7E0000]; a = struct.unpack_from('<H', r, 0x19EE)[0]
    if a >= 0x8000: G.setdefault(a, []).append(os.path.basename(p)[3:-4])
for a, n in sorted(G.items()):
    o = []; q = a
    for _ in range(12):
        c = W(q)
        if c == 0x7FFF: o.append('もう出ない'); break
        if c == 0xFFFF: o.append('→$%04X' % W(q + 2)); break
        o.append('%d 機ごと %s' % (c + 1, {0: 'H', 2: 'P'}.get(W(q + 2), '%04X' % W(q + 2)))); q += 4
    print('$%04X' % a, ' '.join(o), '｜', ' '.join(n[:9]))
