# ヴァルケンの打ち出しの始まり：自機（画面の横・縦、速さ）・処理・艦の奥の面の送り（$08B0・$08B4 と $08AC・$08AE）を f ごとに書く（試作 517）。使い方：python3 -W ignore romtools/scratch/verify/vship23.py 状態 f数 間隔
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % sys.argv[1], 'rb').read()); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; V = lambda m, a: struct.unpack_from('<i', m, a)[0] / 65536; last = None; g = -1
for f in range(int(sys.argv[2])):
    m = bytes(e.ram()[0x7E0000]); t = W(m, 0x1B7A) != 0; h = '%04X' % (W(m, 0x14CA) & 0xFFFF)
    if not t:
        g += 1
        if h != last or g % int(sys.argv[3]) == 0: print('会話のあと %d 時計 %d 処理 %s 自機 (%d, %d) 速さ (%.2f, %.2f) カメラ %d 面 %s 音 %d' % (g, W(m, 0x19C2), h, W(m, 0x14EC), W(m, 0x14F0), V(m, 0x14E2), V(m, 0x14E6), W(m, 0x19CC), [W(m, a) for a in (0x8AC, 0x8AE, 0x8B0, 0x8B4)], W(m, 0x7E)))
        last = h
    e.step(['A'] if t and f % 16 < 3 else [])
