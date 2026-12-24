"""検証 577：ヴァルケンの状態から、耐久のいちばん大きい敵（か 16 進で渡した枠）を倒し、そのあとの画面（/tmp/vb_*.png。原作の絵なので外へ出さない）と、
処理の移り変わり・生まれた爆発の数を f ごとに出す。 python3 vbosspix.py 状態 [枠 16 進|-] [倒す回数] [撮る f …]"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
from PIL import Image
st = sys.argv[1]; sl = sys.argv[2] if len(sys.argv) > 2 else '-'; K = int(sys.argv[3]) if len(sys.argv) > 3 else 1
F = [int(q) for q in sys.argv[4:]] or [4, 14, 24, 36, 50, 64, 80, 100, 130, 160, 200, 240, 300, 360, 420, 500]
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); A = e.data.memory
mem = lambda: bytes(e.ram()[0x7E0000]); u = lambda m, a: struct.unpack_from('<H', m, a)[0]; s = lambda m, a: struct.unpack_from('<h', m, a)[0]
def W(a, v): [A.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
def step(): W(0x14D4, 0x100); e.step([]); return mem()
m = None
for f in range(60): m = step()
SL = [a for a in range(0x1578, 0x17BC, 0x3A) if u(m, a) >= 0x8000]; print(st, [('%X' % a, '%04X' % u(m, a), s(m, a + 0xA), s(m, a + 0x22), s(m, a + 0x26)) for a in SL])
B = int(sl, 16) if sl != '-' else max(SL, key=lambda a: s(m, a + 0xA))
for k in range(K - 1):
    W(B + 0xA, -1)
    for f in range(150): m = step()
W(B + 0xA, -1); I = []; P = m; N = {0x9A6E: '輪', 0x9D80: '1つ', 0x9DA8: '飛ぶ', 0x9AD7: '1つ音'}; row = {}
for f in range(1, max(F) + 1):
    m = step(); o = []
    if u(m, B) != u(P, B) or u(m, B + 2) != u(P, B + 2): o.append('本体 %04X→%04X' % (u(P, B), u(m, B)))
    for a in range(0x88E, 0x107C, 0x3A):
        h = u(m, a)
        if h and (h != u(P, a) or u(m, a + 0x12) > u(P, a + 0x12) + 4) and h in N: row[N[h]] = row.get(N[h], 0) + 1
    if s(m, 0x1EBE) and not s(P, 0x1EBE): o.append('★火の玉')
    if f % 20 == 0 or o:
        if row or o: print('  f%d' % f, ' '.join(o), ' '.join('%s×%d' % q for q in row.items())); row = {}
    P = m
    if f in F: I.append(Image.fromarray(e.em.get_screen()[:, :, :3].copy()))
c = Image.new('RGB', (8 * 200, 2 * 176))
for i, q in enumerate(I[:16]): c.paste(q.resize((198, 173)), (i % 8 * 200, i // 8 * 176))
c.save('/tmp/vb_%s.png' % st)
