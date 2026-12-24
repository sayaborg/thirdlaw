# ヴァルケン：円盤（処理 $82:A92B）の向き ＋2A と動きを毎 f 読み、$82:E955 の式（128 f のうち 32 f は目標が反対）と比べる（検証 592 章）。自機は動かさない
#  使い方：python3 vsaucerpath.py 状態 f 数 [始めに置く所 自機から px 横 縦（下が＋）]（置いた時は向き 0（上）・全体の数え 32 から）   出力：式と合った f の数、自機からの距離、32 f ごとの位置
import sys, math; sys.path[:0] = ['romtools']
from emu import Emu
S, F = sys.argv[1], int(sys.argv[2]); e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % S, 'rb').read())
w16 = lambda a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
W = lambda r, a: int(r[a]) | int(r[a + 1]) << 8; sg = lambda v: v - 65536 if v > 32767 else v; s8 = lambda v: (v + 128) % 256 - 128
AT = [int(v) for v in sys.argv[3:5]]; done = not AT
p = None; ok = [0, 0]; plain = [0, 0]; D = []; rows = []; t0 = None; sp = []
for f in range(F):
    w16(0x14D4, 200); e.step([]); r = e.ram()[0x7E0000]; L = [a for a in range(0x610, 0x1A00, 0x3A) if W(r, a) == 0xA92B]
    if not L: p = None; continue
    if not done:
        done = True; a = L[0]; w16(a + 0x22, (W(r, 0x14EC) + AT[0]) & 65535); w16(a + 0x26, (W(r, 0x14F0) + AT[1]) & 65535); w16(a + 0x2A, 0); w16(0x19C2, 32); continue
    a = L[0]; c = W(r, 0x19C2); h = r[a + 0x2A]; x, y = [sg(W(r, a + k)) + W(r, a + k - 2) / 65536 for k in (0x22, 0x26)]; X, Y = sg(W(r, 0x14EC)), sg(W(r, 0x14F0))
    if p and p[4] == a:
        # 向き 0 ＝ 上、64 ＝ 右（32 方位 ×8）。前の f の位置から目標を出す
        th = math.degrees(math.atan2(X - p[1], -(Y - 48 - p[2]))) / 360 * 256; g = round(th / 8) % 32 * 8; turn = s8(h - p[0]); away = not c & 0x60
        for T, k in ((ok, (g + (128 if away else 0)) % 256), (plain, g)):
            want = s8(k - p[0]); want = 0 if want == 0 else math.copysign(2, want); T[0] += abs(want - turn) < 1 or abs(abs(s8(k - p[0])) - 128) < 9 or abs(s8(k - p[0])) <= 8; T[1] += 1
        sp.append(math.hypot(x - p[1], y - p[2]))
    if t0 is None: t0 = f
    D.append(math.hypot(X - x, Y - 48 - y)); p = (h, x, y, c, a)
    if (f - t0) % 32 == 0: rows.append((f - t0, c & 127, h, round(x - X), round(y - Y), round(D[-1])))
print(S, '円盤のいた f', len(D), '反対を入れた式', ok, '入れない式', plain, '速さ %.3f〜%.3f' % (min(sp or [0]), max(sp or [0])), '目標からの距離 平均 %.0f 最大 %.0f' % (sum(D) / max(1, len(D)), max(D or [0])))
for q in rows[:40]: print('  f %d 数え&7F %d 向き %d 自機から %d,%d 目標まで %d' % q)
