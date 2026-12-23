# ヴァルケン ステージ3 の通路のあと（$84:BA6A／BA7A）：落ちてくる爆発の数・出る所・速さを数える（検証 512）。使い方：python3 v3blasts.py [f]
#  画面の位置を書いて下ろし（縦 2144 から始まる）、横 344 で終わるのを見る。
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
N = int((sys.argv + ['900'])[1]); e = Emu('v'); e.load(open('assets/original/romdata/states/st_s3_tour_end.bin', 'rb').read()); A = e.data.memory.assign
R = lambda: bytes(e.ram()[0x7E0000]); U = lambda r, a: struct.unpack_from('<H', r, a)[0]; S = lambda r, a: struct.unpack_from('<h', r, a)[0]
def cam(x, y):
    for a, v in ((0x7E19CE, y), (0x7E01BE, y), (0x7E19CC, x), (0x7E01BC, x), (0x7E14EC, 128), (0x7E14F0, 112), (0x7E14D4, 400), (0x7E14E4, 0), (0x7E14E6, 0)): A(a, '<u2', v)
for f in range(40): cam(208, 2009); e.step(['START'] if 5 <= f < 9 else [])   # 状態は地図を開いて止まっているので、動かす
SL = [*range(0x88E, 0x14CA, 0x3A), *range(0x1578, 0x2058, 0x3A)]; prev = {}; rows = []; seen = collections.Counter()
for f in range(N):
    r = R()
    if f % 60 == 0: print('f', f, '画面', U(r, 0x19CC), U(r, 0x19CE), '限り', [U(r, a) for a in (0x19C8, 0x19CA, 0x19C4, 0x19C6)], '自機', S(r, 0x14EC), S(r, 0x14F0), '係', ['%04X' % U(r, a) for a in SL if U(r, a) in (0xBA6A, 0xBA7A) and U(r, a + 2) == 0x8483])
    y = min(2009 + 2 * f, 2200); x = 208 if f < 500 else min(208 + 2 * (f - 500), 400)   # 状態の自機は動かないので、画面の値を直に書いて動かす
    cam(x, y)
    e.step([]); r = R()
    for a in SL:
        h = U(r, a); k = (h, U(r, a + 0x10))
        if h and prev.get(a) != h: seen['%04X' % h] += 1; rows.append((f, '%04X' % h, S(r, a + 0x22) + U(r, 0x19CC), S(r, a + 0x26), S(r, a + 0x1A), S(r, a + 0x1E)))
        prev[a] = h
    if len(sys.argv) > 2 and f in (300, 420, 640): from PIL import Image; e.img().save('/tmp/v3b_%d.png' % f)
print(seen.most_common(12)); D = [q for q in rows if q[1] == "9DAB" and q[0] > 60]; print("爆発", len(D), "f", D[0][0], "〜", D[-1][0], "地図の横", min(q[2] for q in D), "〜", max(q[2] for q in D), "画面の縦", min(q[3] for q in D), "〜", max(q[3] for q in D), "速さ", collections.Counter(q[4:] for q in D))
