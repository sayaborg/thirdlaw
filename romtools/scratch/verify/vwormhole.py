# ヴァルケン場面 10：長い敵（種類 58）の穴（処理 $82:C981）を副番号の行 ＋2A ごとに測る（検証 370 章）。穴を自機が箱に入る所へ動かし、出るまでの f・頭（$82:CA2A）の始めの向き・始めの 30 f の速さ・体の出る間を取る
# 使い方：python3 romtools/scratch/verify/vwormhole.py 状態 [行 16進（その行に書きかえる）]
import sys, math; sys.path[:0] = ['romtools']
from emu import Emu
S = sys.argv[1]; ROW = int(sys.argv[2], 16) if len(sys.argv) > 2 else None; e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % S, 'rb').read()); Z = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read()
rw = lambda a: Z[0x18000 + (a & 0x7FFF)] | Z[0x18001 + (a & 0x7FFF)] << 8; sg = lambda v: v - 65536 if v > 32767 else v
w16 = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]; R = lambda: e.ram()[0x7E0000]; W = lambda r, a: r[a] | r[a + 1] << 8
SL = range(0x610, 0x1A00, 0x3A); t0 = None; P = []; B = []; hole = None
# 穴が画面の帯に入るまで、右へ進みながら跳ぶ
for f in range(2400):
    if any(W(R(), a) == 0xC981 for a in SL): break
    w16(0x14D4, 200); e.step(['RIGHT'] + (['B'] if f % 90 < 60 else []))
for f in range(1200):
    w16(0x14D4, 200); r = R(); L = [a for a in SL if W(r, a) == 0xC981]
    if f == 0: print(S, '穴', [('%X' % a, '%04X' % W(r, a + 0x2A), sg(W(r, a + 0x22)), sg(W(r, a + 0x26))) for a in L], '$7A', W(r, 0x7A), '$7C', W(r, 0x7C))
    if L and hole is None:
        hole = L[0]
        if ROW: w16(hole + 0x2A, ROW); w16(hole + 8, rw(ROW)); w16(hole + 0xC, rw(ROW + 12)); w16(hole + 0x10, rw(ROW + 12))
        r = R(); b = W(r, hole + 8); w16(hole + 6, 0); w16(hole + 0x22, W(r, 0x14EC) - sg(rw(b)) - rw(b + 2) // 2); w16(hole + 0x26, W(r, 0x14F0) - sg(rw(b + 4)) - rw(b + 6) // 2); t0 = f
    e.step([]); r = R(); cam = (W(r, 0x19CE), W(r, 0x19D2))
    H = [a for a in SL if W(r, a) == 0xCA2A]; N = [a for a in SL if W(r, a) == 0xCA85]
    if len(N) > len(B): B.append(f)
    if H: P.append((f, W(r, H[0] + 0x2A) >> 8, sg(W(r, H[0] + 0x22)) + W(r, H[0] + 0x20) / 65536 + cam[0], sg(W(r, H[0] + 0x26)) + W(r, H[0] + 0x24) / 65536 + sg(cam[1]), W(r, H[0] + 0x2C), W(r, H[0] + 0x2E)))
    if len(P) > 70: break
if P:
    q = P[30]; p = P[1]; print(' 行 %04X' % W(R(), hole + 0x2A) if hole else '', '出るまで', P[0][0] - t0, 'f  始めの向き %02X' % P[0][1], '速さ %.2f px/f（画面の送りを足した）' % (math.hypot(q[2] - p[2], q[3] - p[3]) / (q[0] - p[0])), '段', P[0][4], '回る', P[0][5], '体の間', [b - a for a, b in zip(B, B[1:])][:4], '向き', ['%02X' % x[1] for x in P[::10]])
else: print(' 頭は出なかった')
