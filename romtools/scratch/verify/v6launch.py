# ヴァルケン場面 6：空を昇る船（$82:D614・D623）と、母艦から続けて出る味方（$84:8CD1・8CE4 → $82:99AB・99DC）の出る時計（検証 475 章）。使い方：python3 v6launch.py f数 キー(- は無し) 倒すか(0/1)
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_s6_start.bin', 'rb').read()); on = {}; seen = {}; K = [k for k in sys.argv[2].split('+') if k != '-']; lc = -1
for f in range(int(sys.argv[1])):
    m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]; e.data.memory.assign(0x7E14D4, '<u2', 250); c = W(0x19C2)
    for a in range(0x600, 0x1A00, 2):
        if m[a + 2] == 0x83 and m[a + 3] in (0x82, 0x84) and W(a) in (0x99AB, 0x99DC, 0x8CE4, 0x8CD1, 0xD614, 0xD623):
            k = (a, W(a)); q = seen.get(k)
            if q is None or f - q[0] > 2: print('f', f, '時計', c, '枠 %04X 処理 %04X' % k, '画面', S(a + 0x22), S(a + 0x26), '母艦', S(0x7A), S(0x7C), '数え', [S(a + o) for o in (8, 10, 12, 14, 16)])
            seen[k] = (f,)
    if sys.argv[3] == '1':
        for b in range(0x1578, 0x17BD, 0x3A):
            if not W(b): on.pop(b, None)
            elif 0 < W(b + 10) < 32768 and f - on.setdefault(b, f) >= 60: e.data.memory.assign(0x7E0000 + b + 10, '<u2', 0xFFFF)
    e.step((['A'] if f % 16 < 3 else []) if W(0x1B7A) else K)
