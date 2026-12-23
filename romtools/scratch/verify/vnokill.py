# ヴァルケン：敵の耐久と自機の耐久を保ったまま長く走らせ、場面の番号（$0218 など）・印・敵の処理がいつ変わるかを見る（検証 400 章）。倒さないと終わらないのか、時間で終わるのか
#  使い方：python3 -W ignore romtools/scratch/verify/vnokill.py 状態 f数 [押すボタン,…]
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); st, N = sys.argv[1], int(sys.argv[2]); K = sys.argv[3].split(',') if len(sys.argv) > 3 else []
e.load(open('assets/original/romdata/states/' + st + '.bin', 'rb').read()); hp = {}; last = None; n = 0
def W(a, v): e.data.memory.assign(0x7E0000 + a, '|u1', v & 255); e.data.memory.assign(0x7E0001 + a, '|u1', v >> 8 & 255)
for f in range(N):
    W(0x14D4, 200); e.step([k for k in K if not (k == 'B' and f % 60 > 30)]); r = bytes(e.ram()[0x7E0000]); g = lambda a: r[a] | r[a + 1] << 8; ob = []
    for a in range(0x600, 0x1400, 2):
        if g(a + 2) in (0x8283, 0x8483) and 0x9E00 <= g(a):
            h = g(a + 0xA); k = a
            if k in hp and 0 < h < hp[k] and hp[k] - h < 0x4000: W(a + 0xA, hp[k])
            elif 0 < h < 0x7FFF: hp[k] = h
            else: hp.pop(k, None)
            if 32 < h < 0x7FFF: ob.append('%04X' % g(a))
    key = (g(0x19CA), g(0x19A0), g(0x1FE), g(0x1F6), g(0x19DC), g(0x19DE))
    if key != last and n < 16: print(st, 'f', f, '時計 %d' % g(0x19C2), '（右の限り,型,$01FE,$01F6,$19DC,$19DE）', key, 'カメラ', g(0x19CC), '耐久 33 以上の物', ob[:6], flush=True); n += 1
    last = key
print(st, '終わり f', N, '時計', g(0x19C2), key, 'カメラ', g(0x19CC), ob[:6])
