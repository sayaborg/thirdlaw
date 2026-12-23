# ヴァルケン：物の絵の番地（＋04・＋06）と左右の返し（＋0E）が、自機が左か右かで変わる処理を、全部の状態で拾う（検証 481 章）
# 使い方：python3 romtools/scratch/verify/vsidepic.py f数 状態…  自機を 60 f ごとに画面の左右へ置き直す。差（0＝同じ、1＝左右で全く別）の大きい順に、処理・f 数・差（絵、返し）・片側だけの絵の数
import sys, os, struct, collections; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); from emu import Emu
N = int(sys.argv[1]); e = Emu('v'); R = collections.defaultdict(lambda: [collections.Counter(), collections.Counter(), collections.Counter(), collections.Counter(), set()]); W = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v)
for st in sys.argv[2:]:
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); old = b''
    for f in range(N):
        W(0x14D4, 256); W(0x14FE, 256)
        if f % 60 == 0: W(0x14EC, 30 if f // 60 % 2 else 226)
        e.step(['A'] if f % 40 < 3 else []); r = bytes(e.ram()[0x7E0000]); g = lambda a: struct.unpack_from('<H', r, a)[0]; now = r[0x610:0x1A00]
        if now == old or f % 60 < 12: old = now; continue
        old = now; px = g(0x14EC)
        for b in range(0x610, 0x1A00, 0x3A):
            if g(b + 2) != 0x8283 or b == 0x14CA or not g(b): continue
            x = g(b + 0x22); x -= 65536 * (x > 32767)
            if not -20 < x < 276 or abs(px - x) < 8: continue
            q = R[g(b)]; i = int(px > x); q[i][(g(b + 4), g(b + 6))] += 1; q[2 + i][g(b + 0xE) & 0x4000] += 1; q[4].add(st)
def tv(a, b): A, B = sum(a.values()), sum(b.values()); return sum(abs(a[k] / A - b[k] / B) for k in set(a) | set(b)) / 2 if A and B else -1
L = [(max(tv(q[0], q[1]), tv(q[2], q[3])), h, q) for h, q in R.items()]
for d, h, q in sorted(L, key=lambda t: (-t[0], t[1])): print('%04X' % h, 'f 左 %d 右 %d' % (sum(q[0].values()), sum(q[1].values())), '絵 %.2f 返し %.2f' % (tv(q[0], q[1]), tv(q[2], q[3])), '片側だけの絵 %d/%d' % (len(set(q[0]) ^ set(q[1])), len(set(q[0]) | set(q[1]))), sorted(q[4])[:2])
