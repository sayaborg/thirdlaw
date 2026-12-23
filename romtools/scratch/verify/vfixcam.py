# ヴァルケン場面 5・17：画面（$19CC・$19CE）と自機の画面の位置（$14EC・$14F0）の動く範囲を、押す向きごとに見る（検証 454 章）。使い方：python3 vfixcam.py 状態 f
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; s0 = open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read()
for keys in ([], ['RIGHT'], ['LEFT'], ['UP'], ['DOWN'], ['UP', 'RIGHT'], ['RIGHT', 'B'], ['B']):
    e.load(s0); R = []
    for f in range(int(sys.argv[2])):
        m = bytes(e.ram()[0x7E0000]); e.data.memory.assign(0x7E14D4, '<u2', 400); e.step((['A'] if f % 16 < 3 else []) if W(m, 0x1B7A) else keys); m = bytes(e.ram()[0x7E0000])
        if not W(m, 0x1B7A): R.append((W(m, 0x19CC), W(m, 0x19CE), W(m, 0x14EC), W(m, 0x14F0), W(m, 0x1998), W(m, 0x199A)))
    if R: print('+'.join(keys) or 'なし', '処理 %04X 型 %X 点 %d %d' % (W(m, 0x14CA) & 0xFFFF, W(m, 0x19A0), W(m, 0x19A2), W(m, 0x19A4)), '限り', [W(m, a) for a in (0x19C8, 0x19CA, 0x19C4, 0x19C6)], *('%s %d→%d（%d〜%d）' % (n, R[0][i], R[-1][i], min(r[i] for r in R), max(r[i] for r in R)) for i, n in enumerate(('画面横', '画面縦', '自機横', '自機縦', '送り横', '送り縦'))))
