# ヴァルケン：状態ファイルを何も押さずに（または右を押して）動かし、出て来た物の処理の番地を全部集める（検証 470 章）。使い方：python3 vhandlers.py f数 キー 状態…  環境変数 KILL=1 で、出て 60 f たった敵を倒し続ける（475 章）
import sys, os, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<H', m, a)[0]; R = collections.defaultdict(lambda: [0, set(), None])
for s in sys.argv[3:]:
    e.load(open('assets/original/romdata/states/%s.bin' % s, 'rb').read())
    on = {}
    for f in range(int(sys.argv[1])):
        m = bytes(e.ram()[0x7E0000]); e.data.memory.assign(0x7E14D4, '<u2', 250)
        for b in range(0x600, 0x1A00, 2):
            if m[b + 2] == 0x83 and m[b + 3] in (0x82, 0x84) and W(m, b) >= 0x8000:
                q = R['%02X:%04X' % (m[b + 3], W(m, b))]; q[0] += 1; q[1].add(W(m, 0x19D0)); q[2] = q[2] or (s, f, W(m, b + 0x22), W(m, b + 0x26), W(m, b + 0xA))
        for b in range(0x1578, 0x17BD, 0x3A) if os.environ.get('KILL') else ():
            if not W(m, b): on.pop(b, None)
            elif 0 < W(m, b + 10) < 32768 and f - on.setdefault(b, f) >= 60: e.data.memory.assign(0x7E0000 + b + 10, '<u2', 0xFFFF)
        e.step((['A'] if f % 16 < 3 else []) if W(m, 0x1B7A) else [k for k in sys.argv[2].split('+') if k != '-'] + (['Y'] if f % 8 < 4 else []))
for h, q in sorted(R.items()): print(h, q[0], sorted(q[1]), *q[2])
