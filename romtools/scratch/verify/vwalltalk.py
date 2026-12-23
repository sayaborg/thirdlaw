# ヴァルケン：自機の処理 $82:8C31（引く力の無い、画面が流れる所）で壁のマスに触れた f に、会話 87EF が 1 度だけ出るか（検証 446 章）
#  見る欄：$195C 壁の印、$020C 出した印。各状態から 8 方向へ押し続ける。使い方：python3 vwalltalk.py 状態…
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<H', m, a)[0]
for st in sys.argv[1:]:
    for d in (['RIGHT'], ['LEFT'], ['UP'], ['DOWN'], ['UP', 'RIGHT'], ['DOWN', 'RIGHT'], ['UP', 'LEFT'], ['DOWN', 'LEFT']):
        e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); o = []; n = 0; f0 = None; stop = 0; c = 0
        for f in range(1500):
            e.data.memory.assign(0x7E14D4, '<u2', 400); e.step(d); m = bytes(e.ram()[0x7E0000])
            if f == 0: m0 = m; o.append('始めの 020C=%d' % W(m, 0x20C))
            if W(m, 0x195C): n += 1; f0 = f if f0 is None else f0
            if W(m, 0x20C) != c and f: o.append('020C→%d f%d 処理 %04X 自機 (%d,%d) カメラ (%d,%d)' % (W(m, 0x20C), f, W(m, 0x14CA), W(m, 0x14EC), W(m, 0x14F0), W(m, 0x19CC), W(m, 0x19CE))); 
            c = W(m, 0x20C)
            if W(m, 0x14CA) != 0x8C31: o.append('処理が %04X に f%d' % (W(m, 0x14CA), f)); break
        print(st, '+'.join(d), o, '壁の印の f', n, '初め', f0)
