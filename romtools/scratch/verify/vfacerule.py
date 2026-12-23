# ヴァルケン：物の ＋0E の左右の返し（0x4000）が、自機の側・進む方のどちらに従うかを数える（検証 395 章）。使い方：python3 -W ignore … [場面…]
#  自機は 100 f ごとに画面の左右へ置き直す。1 行 1 処理：自機が左／右の時に返しが立つ割合、進む方が左／右の時の割合、途中で返しが変わった物の数／物の数
import sys, struct, glob, os; sys.path[:0] = ['romtools']
from multiprocessing import Pool
from emu import Emu
SD = 'assets/original/romdata/states/'
H = {5: 'D348', 7: 'B7E3 B880', 9: 'CB84', 10: 'CAEE CBFD CDBC', 11: 'CE58 F71B', 12: 'D683 C183 D6E1', 13: 'D683 C183', 14: 'D9CF DAD7 D961', 16: 'F8E0 F8BA FBF3 F868 F7FF', 17: 'DD1D', 8: 'B981 BAC4'}
CLK = {'D348', 'D9CF', 'CE58', 'CB84', 'DD1D'}
def job(n):
    e = Emu('v'); C = {}; old = b''; stop = 0; sts = sorted({os.path.basename(f) for p in ('st_s%d_*', 'st_sc%02d_*', 'st_sc%d_*') for f in glob.glob(SD + p % n + '.bin')}); al = {}
    for st in sts[:10]:
        try: e.load(open(SD + st, 'rb').read())
        except Exception: continue
        P = {}
        for f in range(600):
            for q, v in ((0x7E14D4, 250), (0x7E14D5, 1)): e.data.memory.assign(q, '|u1', v)
            if f % 100 == 50: e.data.memory.assign(0x7E14EC, '|u1', 40 if f // 100 % 2 else 210)
            e.step((['RIGHT', 'B'] if f % 200 < 45 else []) + (['A', 'START'][f // 40 % 3 % 2:][:1] if f % 20 < 3 and f % 60 >= 40 else []) + (['Y'] if f % 20 < 3 and f % 60 < 40 else [])); m = bytes(e.ram()[0x7E0000]); W = lambda q: struct.unpack_from('<H', m, q)[0]; S = lambda q: struct.unpack_from('<h', m, q)[0]; px = S(0x14EC); now = m[0x600:0x1A00]
            if now == old: stop += 1; continue   # 会話で止まっている f は数えない
            old = now
            for q in range(0x600, 0x1A00, 2):
                if W(q + 2) != 0x8283: continue
                h = '%04X' % W(q); x = S(q + 0x22)
                if q == 0x14CA or not -40 < x < 296: P.pop(q, None); continue
                if W(q) == 0: continue
                fl = W(q + 0xE) >> 14 & 1; v = S(q + 0x1A) * 65536 + W(q + 0x18); p = P.get(q); c = C.setdefault(h, {'L': [0, 0], 'R': [0, 0], 'vL': [0, 0], 'vR': [0, 0], 'obj': 0, 'chg': 0})
                clk = W(q + 0x12), m[q + 0x18:q + 0x28]
                if p and p[0] == h and p[2] == clk and h in CLK: continue   # 自分の時計（＋12）を毎 f 進める処理は、物ごとに止まりを見る（会話の間も、ほかの物は動く）
                if not p or p[0] != h: c['obj'] += 1
                elif p[1] != fl: c['chg'] += 1
                P[q] = (h, fl, clk)
                if f % 100 > 60 or f % 100 < 50: k = 'L' if px < x else 'R'; c[k][0] += 1; c[k][1] += fl
                if v: k = 'vL' if v < 0 else 'vR'; c[k][0] += 1; c[k][1] += fl
    C['止まった f'] = stop; return n, C
if __name__ == '__main__':
    L = [int(x) for x in sys.argv[1:]] or list(H); pc = lambda a: '%3d%%(%d)' % (100 * a[1] / a[0], a[0]) if a[0] else '—'
    with Pool(4) as p:
        for n, C in p.imap_unordered(job, L):
            print('場面', n, '会話などで止まった f', C.pop('止まった f'))
            for h in sorted(C):
                c = C[h]
                if h in H[n].split() or (c['chg'] and c['L'][0] + c['R'][0] > 200): print('  $82:%s%s 返しの割合 自機が左 %s 右 %s｜進む方 左 %s 右 %s｜変わった %d／物 %d' % (h, '*' if h in H[n].split() else '', pc(c['L']), pc(c['R']), pc(c['vL']), pc(c['vR']), c['chg'], c['obj']))
