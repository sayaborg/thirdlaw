# ヴァルケンとレイノス：画面に居る物 1 つずつについて、その枠を消した時に変わる画面の点の範囲＝見た目の大きさを測る（検証 558）。
# 使い方：python3 objsize.py v|l 状態…  出力：状態 f 処理と組（v は +2A）物の位置からの [左, 上, 右, 下] px と 幅×高さ
# 同じ状態から 2 f 進めた画面を、枠を 0 にした物としない物で比べる。物の位置から R px より遠い差は、ほかの物の動きとして捨てる
import sys, struct, os; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
g, STS = sys.argv[1], sys.argv[2:]; FS = [int(x) for x in os.environ.get('FS', '5,60,150,300,500').split(',')]; R = int(os.environ.get('R', '80')); KEY = [k for k in os.environ.get('KEY', '').split('+') if k]
if g == 'v':
    from emu import Emu
    e = Emu('v'); D = 'assets/original/romdata/states/'; load = lambda s: e.load(open(D + s + '.bin', 'rb').read()); save, restore = e.save, e.load
    ram = lambda: bytes(e.ram()[0x7E0000]); step = lambda n, k=(): e.run(n, k); shot = lambda: np.asarray(e.img()).astype(int)
    SL = [(s, 0) for s in range(0x1578, 0x17BC, 0x3A)]
    def look(m, s): W = lambda a: struct.unpack_from('<h', m, a)[0]; return (W(s) & 0xFFFF) << 16 | W(s + 0x2A) & 0xFFFF, W(s + 0x22), W(s + 0x26)
    def wipe(s): [e.data.memory.assign(0x7E0000 + s + i, '<u2', 0) for i in (0, 2)]
    safe = lambda: e.data.memory.assign(0x7E14D4, '<u2', 250)
elif g == 'l':
    from leynos_watch import emu, mem, w16, s16, SLOTS
    e = emu(); D = 'assets/original/romdata/states/leynos/'; load = lambda s: e.load(open(D + s + '.bin', 'rb').read()); save, restore = e.save, e.load
    ram = lambda: mem(e); step = lambda n, k=(): e.run(n, k); shot = lambda: np.asarray(e.img()).astype(int)
    SL = [(s, 0) for s in SLOTS]
    look = lambda m, s: (w16(m, s), s16(w16(m, s + 0xC)), s16(w16(m, s + 8)))
    def wipe(s): e.data.memory.assign(0xFF0000 + s, '>u2', 0)
    safe = lambda: e.data.memory.assign(0xFFB044, '|u1', 100)
last = {}
for st in STS:
    try: load(st)
    except Exception as x: print(st, '読めない', x); continue
    t = 0
    for f in FS:
        for _ in range(f - t): safe(); step(1, KEY)
        t = f; S0 = save(); m = ram(); L = [(s, *look(m, s)) for s, _ in SL]; L = [q for q in L if q[1] >> (16 if g == 'v' else 0) and -20 < q[2] < 276 and -20 < q[3] < 244]
        if not L: continue
        step(2); A = shot(); restore(S0)
        for s, h, x, y in L:
            wipe(s); step(2); B = shot(); restore(S0)
            d = np.abs(A - B).sum(2) > 24; yy, xx = np.nonzero(d); k = (abs(xx - x) <= R) & (abs(yy - y) <= R); xx, yy = xx[k], yy[k]
            if len(xx) < 12: continue
            q = [int(np.percentile(xx, .5)) - x, int(np.percentile(yy, .5)) - y, int(np.percentile(xx, 99.5)) - x, int(np.percentile(yy, 99.5)) - y]
            print(st, f, '%08X' % h, q, '%d×%d' % (q[2] - q[0] + 1, q[3] - q[1] + 1), '画面', x, y, '点', len(xx), flush=True)
