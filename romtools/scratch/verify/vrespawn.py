# ヴァルケン：画面の外へ出て消えた敵の「出した印」$4208 と、配置表の位置（$19F2 の表）を見る（検証 315 章）。
# 使い方：python3 romtools/scratch/verify/vrespawn.py <状態> <右へ歩く f> <左へ戻る f>
import sys, struct
sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/' + sys.argv[1], 'rb').read())
R = lambda: e.ram()[0x7E0000]
def W(a, v):
    for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
def look():
    r = R(); g = lambda a: struct.unpack_from('<H', r, a)[0]; t = g(0x19F2); d = {}
    for i in range(0, 512, 2):
        if t: d[i] = (g(0x4208 + i),) + tuple(g(t + 4 * i + k) for k in (0, 2, 4, 6))
    en = {}
    for b in range(0x1578, 0x17BC, 0x3A):
        if g(b): en[b] = (g(b + 0x28), g(b), struct.unpack_from('<h', r, b + 0xA)[0])
    return d, en, g(0x19CC), g(0x19D0)
p, pe, cam, sc = look(); print('場面', sc, 'カメラ', cam)
for f in range(int(sys.argv[2]) + int(sys.argv[3])):
    W(0x14D4, 256)
    e.step((['RIGHT'] if f < int(sys.argv[2]) else ['LEFT']) + (['B'] if f % 60 < 14 else []))
    d, en, cam, _ = look()
    for i in d:
        if d[i] != p.get(i): print('f%d カメラ %d 件 %d 種類 %02X (印,x,y,副) %s → %s' % (f, cam, i // 2, d[i][1], (p[i][0],) + p[i][2:], (d[i][0],) + d[i][2:]))
    for b in en:
        if b not in pe or pe[b][0] != en[b][0]: print('f%d   枠 %X に件 %d 処理 %04X 耐久 %d' % (f, b, en[b][0] // 2, en[b][1], en[b][2]))
        elif en[b][2] > 0 and f == 200 and '--hurt' in sys.argv: W(b + 0xA, en[b][2] - 7); print('f200 枠 %X の耐久 %d → −7' % (b, en[b][2]))
    p, pe = d, en
