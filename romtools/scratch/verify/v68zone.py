"""検証 357：ヴァルケンの種類 68（組 $83:C3B2、考える処理 $82:A46E）を画面の横 X に置き直し、歩くか・どちらへ歩くか・どこで止まるかを見る。
   python3 v68zone.py 状態 X [f]。自機の耐久は戻す。＋22 を 1 回だけ書きかえる"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
st, X, N = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 500
e = Emu('v'); e.load(open('assets/original/romdata/states/' + st, 'rb').read())
W = lambda r, a: struct.unpack_from('<h', r, a)[0]
def put(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
done = {}; log = {}
for f in range(N):
    put(0x14D4, 0x100); e.step([]); r = e.ram()[0x7E0000]
    for s in range(0x600, 0x1A00, 2):
        if s in done or (W(r, s + 2) & 0xFFFF in (0x8283, 0x8483) and W(r, s + 0x2A) & 0xFFFF == 0xC3B2 and W(r, s)):
            if s not in done and f > 5: put(s + 0x22, X); done[s] = f; log[s] = []; continue
            if s in done: log[s].append((f - done[s], W(r, s + 0x22), W(r, s + 0x26), W(r, 0x14CA + 0x22), W(r, 0x19CC), W(r, s + 0xA)))
for s, t in log.items(): print('枠 %X' % s, '[f, 画面の横, 縦, 自機の横, カメラ, 耐久]', t[:3], *t[20::30])
if not log: print('いない')
