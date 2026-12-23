# ヴァルケン ステージ3：敵と敵の弾が、撃って壊す隔壁（種類 40、処理 $82:BF52 など）を通りぬけるか（検証 474 章）。自機は隔壁の左に居る。使い方：python3 vwallpass.py f の数
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_s3_at_4A.bin', 'rb').read()); prev = {}; seen = []
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0x7E14D4, '<u2', 300); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<h', m, a)[0]; cam = W(0x19CC); now = {}
    for a in range(0x1578, 0x1960, 0x3A):
        h = W(a) & 0xFFFF
        if h: now[a] = (h, W(a + 0x22) + cam, W(a + 0x26) + W(0x19CE), W(a + 0xA))
    wall = next((v for v in now.values() if v[1] == 344), None)
    for a, v in now.items():
        if a in prev and prev[a][1] >= 344 > v[1] and abs(prev[a][1] - v[1]) < 20: print('f', f, '横 344 を右から左へ：枠 %04X 処理 %04X' % (a, v[0]), v[1:], '隔壁', wall)
        if v[0] in (0xC170, 0xC183, 0xC1A0) and f % 60 == 0: print('f', f, '歩兵 %04X' % v[0], v[1:3], '自機', W(0x14EC) + cam, W(0x14F0) + W(0x19CE), '隔壁', wall)
    prev = now; e.step([])
