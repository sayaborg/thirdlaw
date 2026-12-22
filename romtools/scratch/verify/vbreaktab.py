# ヴァルケン：壊せる区画（種類 00）の書きかえ表（バンク $85、行 6 バイト：区画の番号・横・縦。負で終わり）を解いて、壊れると当たりが消えるますを計算し、試作（STAGE3.out.secs）と全部比べる（検証 371 章）
# 使い方：python3 romtools/scratch/verify/vbreaktab.py。計算の正しさは vbreakmap.py（実機）と合うかで見る
import json, subprocess, numpy as np
Z = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read(); w = lambda b, a: int.from_bytes(Z[(b & 127) * 0x8000 + (a & 0x7FFF):(b & 127) * 0x8000 + (a & 0x7FFF) + 2], 'little'); s = lambda v: v - 65536 if v > 32767 else v
A = np.load('assets/original/romdata/scenes/scene_02_attr.npy'); M = np.load('assets/original/romdata/scenes/scene_02_raw.npy'); 
import sys; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_s3_dome.bin', 'rb').read()); e.step([]); V = dict(enumerate(int(v) for v in e.ram()[0x7E0000][0x11112:0x11312]))   # 番号 → 当たりの値の表 $7F:1112
bad = sum(V[int(m)] != int(a) for m, a in zip(M.ravel(), A.ravel())); print('場面の地図との食い違い', bad)
def rows(sub):
    a = w(0x83, 0xEE0C + sub); L = []
    while w(0x85, a) < 0x8000: L.append((w(0x85, a), s(w(0x85, a + 2)), s(w(0x85, a + 4)))); a += 6
    return L
J = json.loads(subprocess.run(['node', '-e', "const D=require('./src/data.js').DATA||require('./src/data.js');console.log(JSON.stringify(D.STAGE3.out.secs))"], capture_output=True, text=True).stdout); tot = [0, 0, 0]
for q in J:
    B = {}; un = 0
    for n, dx, dy in rows(q['sub']): B[((q['y'] + dy) // 16, (q['x'] + dx) // 16)] = n
    gone = {k for k, n in B.items() if 0 <= k[0] < 62 and 0 <= k[1] < 112 and A[k] and V.get(n, -1) == 0}; un = [n for n in B.values() if n not in V]
    P = {(c[1] // 16, c[0] // 16) for c in q['cells']}; tot[0] += len(P); tot[1] += len(gone); tot[2] += len(P & gone); r = lambda L: sorted({k[0] * 16 - q['y'] // 16 * 16 for k in L})
    print('副番号 %X (%d,%d) 耐久 %d' % (q['sub'], q['x'], q['y'], q['hp']), '原作で消える', len(gone), '試作', len(P), '一致', len(P & gone), '試作だけ', len(P - gone), '段', r(P - gone), '原作だけ', len(gone - P), '段', r(gone - P), '番号が場面に無い', len(un))
print('計 試作', tot[0], '原作', tot[1], '一致', tot[2])
