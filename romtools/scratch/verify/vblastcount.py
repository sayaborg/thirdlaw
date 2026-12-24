"""検証 577：ボスを倒したあと、飾りの枠（$088E〜$107C の 36 個）に爆発（輪・1 つ・飛ぶ）がいくつ生まれ、枠がいくつ埋まっているかを 10 f ごとに出す。
 python3 vblastcount.py 状態 枠(16 進) [f 数] [先に壊す枠 …]   場面 17 は st_sc17_fight 169A 200 15EC 1660 16D4（口が開くまで待つ）"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
st, B, N = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3]) if len(sys.argv) > 3 else 200; pre = [int(q, 16) for q in sys.argv[4:]]
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); mem = lambda: bytes(e.ram()[0x7E0000])
u = lambda m, a: struct.unpack_from('<H', m, a)[0]; s = lambda m, a: struct.unpack_from('<h', m, a)[0]
def W(a, v): [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
def run(n):
    for _ in range(n): W(0x14D4, 0x100); e.step([])
run(60)
for p in pre: W(p + 10, -1); run(150)
if pre:
    f = 0
    while not (u(mem(), B) == 0xDDC9 and u(mem(), 0x84) >= 2) and f < 1500: run(1); f += 1
    W(B + 0x2C, -1)
SL = range(0x88E, 0x107D, 0x3A); H = {0x9A6E: '輪', 0x9D80: '1つ', 0x9DA8: '飛ぶ', 0x9AD7: '1つ音'}
W(B + 10, -1); P = mem(); n = {}; top = 0
for f in range(1, N + 1):
    run(1); m = mem(); full = sum(1 for a in SL if u(m, a)); top = max(top, full); at = {}
    for a in SL:
        h = u(m, a)
        if h in H and (u(P, a) != h or u(m, a + 0x12) > u(P, a + 0x12) + 4 or abs(s(m, a + 0x22) - s(P, a + 0x22)) > 24): n[H[h]] = n.get(H[h], 0) + 1; at[H[h]] = at.get(H[h], 0) + 1
    if at.get('輪', 0) >= 4: print('   f%d 輪 %d 個' % (f, at['輪']), '埋まった枠', full, '/', len(SL))
    if f % 10 == 0: print(' f%d' % f, n, '埋まった枠の最大', top, '時計', u(m, 0x19C2)); n = {}; top = 0
    P = m
