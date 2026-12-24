# ヴァルケン：自機が噴く間に出る煙（$84:9AF8 → 処理 $82:9BE9）を、[f, 絵の語, 自機のまん中からの横・縦 px] で並べる。使い方：python3 -W ignore romtools/scratch/verify/vjetsmoke.py 状態 [向き]
import sys, os, struct; sys.path[:0] = ['romtools']
from emu import Emu
st = sys.argv[1]; d = sys.argv[2] if len(sys.argv) > 2 else ''; e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); L = {}
for f in range(130):
    k = [] if f < 10 or 28 <= f < 34 else ['B'] ; e.step(k + ([d] if d else [])); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
    if f in (0, 129): print('$019A', W(0x19A), '向き', W(0x14D8), '燃料', S(0x1962))
    for s in range(0x600, 0x1A00, 2):
        if W(s) in (0x9BE9, 0x9BE6) and W(s + 2) == 0x8203 or W(s) in (0x9BE9, 0x9BE6) and W(s + 2) == 0x0203: L.setdefault(s, []).append((f, '%04X' % W(s + 6), S(s + 0x22) - S(0x14EC), S(s + 0x26) - S(0x14F0)))
print('煙の枠', len(L)); [print('%04X' % s, len(v), v[:14]) for s, v in sorted(L.items())[:5]]
