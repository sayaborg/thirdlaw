# ヴァルケン：敵が出す銃口の光 $82:9DF0 と薬莢 $82:9E2B を、いちばん近い敵の処理・組・光のコマの表（＋10）・敵からの横縦で数え、同じ f に生まれた敵の弾の処理も並べる（検証 555）。自機は撃たない。使い方：python3 vfoelit.py f数 状態[,…]
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); N = int(sys.argv[1]); C = collections.Counter(); B = collections.Counter(); BL = collections.Counter(); BS = collections.defaultdict(set); ST = collections.defaultdict(set)
for st in sys.argv[2].split(','):
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); old = {}; born = {}
    for f in range(N):
        q = f % 480; e.data.memory.assign(0x7E14D4, '<u2', 250); e.step((['RIGHT'] if q < 300 else ['LEFT'] if q < 420 else []) + (['B'] if f % 90 < 25 else [])); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; S = lambda a: struct.unpack_from('<h', m, a)[0]
        nb = [W(b) for b in range(0x1286, 0x14CA, 0x3A) if W(b) and old.get(b) is not None and not old[b][0]]
        for s in range((0x9B0 - 0x600) % 0x3A + 0x600, 0x1286, 0x3A):
            h = W(s) if W(s + 2) == 0x8283 else 0; o = old.get(s, (None, 0))
            if h == 0x9DF0 and o[0] is not None and (o[0] != h or W(s + 0x12) < o[1]): born[s] = f
            if o[0] is not None and h in (0x9DF0, 0x9E2B) and (o[0] != h or W(s + 0x12) < o[1]):
                c = sorted((abs(S(s + 0x22) - S(t + 0x22)) + abs(S(s + 0x26) - S(t + 0x26)), t) for t in list(range(0x1578, 0x17BC, 0x3A)) + [0x14CA] if W(t))
                if c: t = c[0][1]; k = ('自機' if t == 0x14CA else '%04X 組%04X' % (W(t), W(t + 0x2A)), '%04X' % h, '表%04X 語%04X' % (W(s + 0x10), W(s + 6)) , '弾' + ','.join('%04X' % x for x in nb)); C[k] += 1; ST[k].add(st[3:]); 
            old[s] = (h, W(s + 0x12))
        L = [s for s in range((0x9B0 - 0x600) % 0x3A + 0x600, 0x1286, 0x3A) if born.get(s) == f]
        for b in range(0x1286, 0x14CA, 0x3A):   # 弾 1 つごと：近い敵と、同じ f に 24 px 以内で光が生まれたか
            if W(b) and W(b + 2) & 0x7F7F == 0x0203 and b in old and old[b][0] != W(b) and (not old[b][0] or W(b + 0x12) == 0):
                c = sorted((abs(S(b + 0x22) - S(t + 0x22)) + abs(S(b + 0x26) - S(t + 0x26)), t) for t in range(0x1578, 0x17BC, 0x3A) if W(t))
                k = ('%04X 組%04X' % (W(c[0][1]), W(c[0][1] + 0x2A)) if c and c[0][0] < 120 else '近い敵なし', '弾%04X' % W(b)); B[k] += 1; BS[k].add(st[3:])
                if any(abs(S(s + 0x22) - S(b + 0x22)) + abs(S(s + 0x26) - S(b + 0x26)) < 24 for s in L): BL[k] += 1
            old[b] = (W(b), 0)
print('弾の数と、光も出た数'); [print(n, BL[k], *k, sorted(BS[k])[:3]) for k, n in B.most_common(60)]; print('光・薬莢')
for k, n in C.most_common(60): print(n, *k, sorted(ST[k])[:4])
