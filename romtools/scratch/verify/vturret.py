# ヴァルケン：固定砲台（処理 $82:9F7A）を実機で測る（検証 369 章）。副番号の行 ＋16 ごとに、砲身の角 ＋2A の動いた範囲・撃った間隔（数え ＋12 が 0 に戻った間）・伸び ＋2C・自機との距離と、間に壁があったか
# 使い方：python3 romtools/scratch/verify/vturret.py 状態 f [周る]   （周る：自機を砲台のまわりの円の上へ毎 f 置く。枠の画面の位置だけを書きかえる）
import sys, collections, math; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from emu import Emu
S, F = sys.argv[1], int(sys.argv[2]); turn = len(sys.argv) > 3; e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % S, 'rb').read()); w16 = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
R = lambda: e.ram()[0x7E0000]; W = lambda r, a: int(r[a]) | int(r[a + 1]) << 8; sg = lambda v: v - 65536 if v > 32767 else v
D = {}
for f in range(F):
    w16(0x14D4, 200); e.step([]); r = R(); px, py = sg(W(r, 0x14CA + 0x22)), sg(W(r, 0x14CA + 0x26))
    for a in range(0x610, 0x1A00, 0x3A):
        if W(r, a) != 0x9F7A: D.get(a, {}).pop('c', None); continue
        d = D.setdefault(a, dict(row=W(r, a + 0x16), ang=[], shots=[], dist=[], t0=f, ext=0)); c = W(r, a + 0x12); g = int(r[a + 0x2A]); dx, dy = px - sg(W(r, a + 0x22)), py - sg(W(r, a + 0x26))
        if 'c' in d and c < d['c']: d['shots'].append((f, g, dx, dy))
        d['c'] = c; d['ang'].append(g); d['dist'].append((dx, dy)); d['ext'] = max(d['ext'], W(r, a + 0x2C))
        if turn and a == min(D):
            th = f / 700 * 2 * math.pi; q = W(r, a + 0x22) + int(90 * math.cos(th)), W(r, a + 0x26) + int(90 * math.sin(th))
            for i, v in enumerate(q): w16(0x14CA + 0x22 + 4 * i, v)
for a, d in sorted(D.items()):
    sh = d['shots']; g = d['ang']; print(S, '%X 行 %X' % (a, d['row']), len(g), 'f 角 始め %02X 出た角の数 %d（%s）' % (g[0], len(set(g)), ' '.join('%02X' % v for v in sorted(set(g))[::max(1, len(set(g)) // 10)])), '撃つ間', [y[0] - x[0] for x, y in zip(sh, sh[1:])][:6], '伸び', d['ext'], '撃った時（角・自機の横縦）', ['%02X %d,%d' % s[1:] for s in sh[:3]])
