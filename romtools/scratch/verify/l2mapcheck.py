# レイノス2：取り出した地形（col.json、区域は place_zones.json の欄 col）を、実機の主記憶の窓 $060FB800（128×64 ます）と比べる（検証 318 章）
#  窓の左上（px）は $0602F998／$0602F99C。画面は窓の中ほど（左から 44〜84 ます・上から 18〜46 ます）。
#  画面のまわりと、窓の全部を、横のずれ −70〜70 ます・縦のずれ −2〜2 ますで比べ、いちばん合うずれを出す。空きだけの所はずれを決められないので「空き」の割合も出す
# 使い方：python3 romtools/scratch/verify/l2mapcheck.py 状態の名前（任務の番号を名前から読む）[…]
import sys, json, zlib, base64, re; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import leynos2_weapon_fire as W
import numpy as np
e = W.e; D = 'assets/original/romdata/leynos2/'; C = json.load(open(D + 'col.json')); Z = json.load(open(D + 'place_zones.json'))
dec = lambda c: np.frombuffer(zlib.decompress(base64.b64decode(c['z'])), np.uint8).reshape(c['h'], c['w'], 2)
p32 = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
def window():
    """窓の左上のます（横・縦）と、窓の中身 [64][128]（形×256＋材質）"""
    wx, wy = p32(0x0602F998) // 16, p32(0x0602F99C) // 16
    return wx, wy, np.array([[e.peek16(0x060FB800 + (((wy + r) & 63) * 128 + ((wx + c) & 127)) * 2) for c in range(128)] for r in range(64)])
if __name__ == '__main__':
    for st in sys.argv[1:]:
        m = re.search(r'_m(\d)', st).group(1)
        try: W.load(st + '.st'); e.run(8)
        except Exception as x: print(st, '読めない', str(x)[:60]); continue
        wx, wy, L = window(); bad = lambda nm: print(st, nm)
        if wx > 9999: bad('地形の窓は使われていない（画面が遊びの中でない）'); continue
        for nm, A in [('始め', dec(C[m]))] + [('区域%d' % i, dec(z['col'])) for i, z in enumerate(Z.get(m, []))]:
            G = A[:, :, 0].astype(int) * 256 + A[:, :, 1]; h, w = G.shape; out = []
            for dy in range(-2, 3):
                Y = G[np.arange(wy + dy, wy + dy + 64) % h]
                for dx in range(-70, 71):
                    q = L == Y[:, np.arange(wx + dx, wx + dx + 128) % w]; out.append((int(q.sum()), dx, dy, int(q[18:46, 44:84].sum())))
            now = [t for t in out if t[1:3] == (0, 0)][0]; out.sort(key=lambda t: (-t[0], abs(t[1])))
            print(st, nm, '窓', wx, wy, 'ずれなし：窓', now[0] * 100 // 8192, '% 画面', now[3] * 100 // 1120, '%｜いちばん ずれ', out[0][1:3], out[0][0] * 100 // 8192, '%', out[0][3] * 100 // 1120, '%｜空き', int((L == 0x8080).sum()) * 100 // 8192, '%')
