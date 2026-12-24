"""検証 646：ヴァルケンの物を 1 つ倒し（耐久に −1）、そのあと N f の間に得点 $01F2:$01F4 がいつ・いくつ増えたかを、倒さない時と並べる（倒れるまでに長くかかる物のため。短い方は vkillscore.py）
  使い方：python3 vkilllate.py 状態 処理(16 進) [探す f 1200] [見る f 500]"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
st, H = sys.argv[1], int(sys.argv[2], 16); A = int(sys.argv[3]) if len(sys.argv) > 3 else 1200; N = int(sys.argv[4]) if len(sys.argv) > 4 else 500
e = Emu('v'); e.load(open('assets/original/romdata/states/' + st + '.bin', 'rb').read())
R = lambda: e.ram()[0x7E0000]; U = lambda a: struct.unpack_from('<H', R(), a)[0]; S = lambda a: struct.unpack_from('<h', R(), a)[0]
def put(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
def sc(): return int('%X%04X' % (U(0x1F2), U(0x1F4)))
k = None
for f in range(A):
    put(0x14D4, 0x100); e.step([])
    k = next((s for s in range(0x600, 0x1A00, 2) if U(s) == H and U(s + 2) in (0x8283, 0x8483) and 0 < S(s + 0x22) < 256 and 0 < S(s + 10) < 12000), None) if f % 3 == 0 else None
    if k: break
if not k: print(st, '%X' % H, '出てこない'); sys.exit()
Z = e.save()
for kill in (0, 1):
    e.load(Z); e.step([]); a = sc(); L = []; pt = U(k + 12); hs = []
    if kill: put(k + 10, 0xFFFF)
    for f in range(N):
        put(0x14D4, 0x100); e.step([]); b = sc(); h = U(k)
        if b != a: L.append((f, b - a)); a = b
        if not hs or hs[-1] != '%X' % h: hs.append('%X' % h)
    print(st, '%X' % H, '点 %X' % pt, '倒す' if kill else 'そのまま', '増えた', L[:8], '処理', ' '.join(hs[:9]), flush=True)
