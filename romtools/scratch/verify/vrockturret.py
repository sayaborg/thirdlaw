# ヴァルケン ステージ2：回る砲台の副番号 2（処理 $82:ADE0。岩に載った砲台）に自機が触れた時の耐久・横の速さ・物の行方と、撃つ間を測る（検証 370 章）
# 使い方：python3 romtools/scratch/verify/vrockturret.py 状態 最大 f [処理 16進（既定 ADE0。AE00＝副番号 0）] [作る：出ている AE00 へ、出す処理 $84:A93D が書く 2 語（処理 $ADE0・箱 $8014）を書く] [押す向き…]
import sys; sys.path[:0] = ['romtools']
from emu import Emu
S, F = sys.argv[1], int(sys.argv[2]); H = int(sys.argv[3], 16) if len(sys.argv) > 3 else 0xADE0; e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % S, 'rb').read())
w16 = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
R = lambda: e.ram()[0x7E0000]; W = lambda r, a: r[a] | r[a + 1] << 8; sg = lambda v: v - 65536 if v > 32767 else v
mk = '作る' in sys.argv; K = [k for k in sys.argv[4:] if k != '作る']; seen = {}; hit = None
for f in range(F):
    if hit is None: w16(0x14D4, 200)
    if mk and f == 5:
        a = next(a for a in range(0x610, 0x1A00, 0x3A) if W(R(), a) == 0xAE00); w16(a, 0xADE0); w16(a + 8, 0x8014)
    e.step(K if hit is None else []); r = R(); L = [a for a in range(0x610, 0x1A00, 0x3A) if W(r, a) == H]
    for a in L:
        if a not in seen: seen[a] = f; print('f', f, '%X' % a, '出た 画面', sg(W(r, a + 0x22)), sg(W(r, a + 0x26)), '耐久', W(r, a + 0xA), '箱 %X' % W(r, a + 8), '角 %02X' % W(r, a + 0x2A))
    if hit is None and L and f - seen[L[0]] > 40 and 30 < sg(W(r, L[0] + 0x22)) < 230:
        hit = (f, L[0]); e.shot('/tmp/rockgun_%X.png' % H); w16(L[0] + 0x22, W(r, 0x14EC)); w16(L[0] + 0x26, W(r, 0x14F0)); w16(0x14D4, 200)
    if hit and f - hit[0] < 14: r = R(); a = hit[1]; print('f', f, '自機 耐久', W(r, 0x14D4), '横の速さ %.2f' % (sg(W(r, 0x14E4)) + W(r, 0x14E2) / 65536), '物 %X' % W(r, a), '耐久', sg(W(r, a + 0xA)))
    if hit and f - hit[0] > 14: break
