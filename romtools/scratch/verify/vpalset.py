# ヴァルケン：同じ処理・同じ組（＋2A）の物で、＋0E の色の組（0x0E00）が 2 通り以上ある物を拾う（検証 395 章）。使い方：python3 -W ignore …
#  全部の状態を 300 f ずつ。会話で止まった f も色は同じなので除かない。組が 0 の物は処理だけで分ける
import sys, struct, glob, os, collections; sys.path[:0] = ['romtools']
from multiprocessing import Pool
def job(L):
    from emu import Emu
    e = Emu('v'); C = {}
    for f in L:
        try: e.load(open(f, 'rb').read())
        except Exception: continue
        st = os.path.basename(f)[3:-4]
        for i in range(300):
            e.step((['RIGHT'] if i % 80 < 40 else []) + (['Y'] if i % 9 < 3 else []) + (['A'] if i % 40 < 3 else []))
            if i % 3: continue
            m = bytes(e.ram()[0x7E0000]); W = lambda q: struct.unpack_from('<H', m, q)[0]
            for q in range(0x600, 0x1A00, 2):
                if W(q + 2) == 0x8283 and q != 0x14CA and 0x8000 <= W(q) and -32 < struct.unpack_from('<h', m, q + 0x22)[0] < 288 and W(q + 4):
                    g = W(q + 0x2A); C.setdefault(('%04X' % W(q), '%04X' % g if g >= 0x8000 else '—'), {}).setdefault(W(q + 0xE) >> 9 & 7, set()).add(st)
    return C
if __name__ == '__main__':
    F = sorted(glob.glob('assets/original/romdata/states/st_*.bin')); G = {}
    with Pool(2) as p:
        for C in p.imap_unordered(job, [F[i::8] for i in range(8)]):
            for k, v in C.items():
                for a, b in v.items(): G.setdefault(k, {}).setdefault(a, set()).update(b)
    print('処理・組の種類', len(G))
    for (h, g), v in sorted(G.items()):
        if len(v) > 1: print('$82:%s 組 %s' % (h, g), {a: (len(b), sorted(b)[:4]) for a, b in sorted(v.items())})
