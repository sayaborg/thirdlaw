# ヴァルケン：自機の弾 1 発の傷 d を測り、耐久を d（撃つとちょうど 0）・d＋1・d−1 にして同じ弾を当て、倒れるか（得点と、枠の処理のその後）を見る（検証 416 章）
# 使い方：python3 -W ignore romtools/scratch/verify/vexact0.py 状態 …    的は枠 $1578〜$17BC の、画面の中の、耐久 1〜3000 の物（処理の番地ごとに 1 つ）
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); mem = lambda: bytes(e.ram()[0x7E0000])[:0x2000]; W = lambda m, a: struct.unpack_from('<H', m, a)[0]; S = lambda m, a: struct.unpack_from('<h', m, a)[0]; P = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
rom = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read(); SL = range(0x1578, 0x17BD, 0x3A); BL = range(0x10F0, 0x1287, 0x3A)
def after(s, n=12):
    seen = collections.Counter(); prev = {a: W(mem(), a) for a in range(0x600, 0x1A00, 2) if W(mem(), a + 2) in (0x8283, 0x8483)}; hist = []
    for f in range(n):
        P(0x14D4, 256); e.step([]); m = mem(); now = {a: W(m, a) for a in range(0x600, 0x1A00, 2) if W(m, a + 2) in (0x8283, 0x8483)}
        for a, h in now.items():
            if a not in prev: seen['%04X' % h] += 1
        prev = now; h = W(m, s)
        if not hist or hist[-1] != h: hist.append(h)
    return '%04X%04X' % (W(m, 0x1F4), W(m, 0x1F2)), dict(sorted(seen.items())), ' '.join('%04X' % h for h in hist[:6])
for st in sys.argv[1:]:
    e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); done = set()
    for f in range(1500):
        P(0x14D4, 256); e.step((['Y'] if f % 3 == 0 else []) + (['RIGHT'] if f % 200 < 80 else [])); m = mem()
        L = [s for s in SL if W(m, s) and W(m, s) not in done and 0 < S(m, s + 10) <= 3000 and 0x8000 <= W(m, s + 8) and 20 < S(m, s + 0x22) < 236 and 20 < S(m, s + 0x26) < 200]; bl = [a for a in BL if W(m, a) and S(m, a + 10) > 0]
        if not L or not bl: continue
        s = L[0]; done.add(W(m, s)); hp = S(m, s + 10); b = [int.from_bytes(rom[0x18000 + W(m, s + 8) - 0x8000 + i:][:2], 'little', signed=True) for i in (0, 2, 4, 6)]; sv = e.save(); res = []; sc0 = '%04X%04X' % (W(m, 0x1F4), W(m, 0x1F2))
        for how in ('測る', 'ちょうど', '+1', '-1'):
            e.load(sv)
            for c in BL:
                if c != bl[0]: P(c, 0)
            a = bl[0]; [P(a + o, 0) for o in (0x18, 0x1A, 0x1C, 0x1E)]; P(a + 0x22, S(m, s + 0x22) + b[0] + b[1] // 2); P(a + 0x26, S(m, s + 0x26) + b[2] + b[3] // 2)
            v = 4000 if how == '測る' else d + {'ちょうど': 0, '+1': 1, '-1': -1}[how]; P(s + 10, v)
            for g in range(6):
                P(0x14D4, 256); e.step([]); q = S(mem(), s + 10)
                if q != v: break
            if how == '測る': d = 4000 - q; print(st, 'f', f, '的 %04X 組 %04X' % (W(m, s), W(m, s + 0x2A)), '耐久', hp, '弾 1 発', d, 'わり切れる' if d and hp % d == 0 else '')
            if d <= 0 or d > 3000: break
            if how == '測る': continue
            res.append((how, after(s)))
        [print('   ', h, r[0], r[2]) for h, r in res]; e.load(sv); sys.stdout.flush()
        if len(done) > 7: break
