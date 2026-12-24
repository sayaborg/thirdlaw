"""検証 555：「使われていない」と書いた番地の全部に、通ると止まるわな（554 章）を仕掛けた ROM の写し（/tmp。コミットしない）で、手もとの状態を全部流す（実）。止まった状態は、番地を 1 つずつ仕掛けてどれを通ったかを出す。
 python3 unusedtrap.py v|l 番地[,…] [f の数] [分ける数 何番目]"""
import sys, os, glob, random; sys.path[:0] = ['romtools']
import emu
g, AA = sys.argv[1], sys.argv[2].split(','); N = int(sys.argv[3]) if len(sys.argv) > 3 else 600; D, K = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (1, 0)
R0 = open(emu.ROM[g], 'rb').read(); d = 'assets/original/romdata/states/' + ('' if g == 'v' else 'leynos/')
def off(a): b, w = a.split(':') if ':' in a else ('0', a); return (int(b, 16) & 0x7F) * 0x8000 + (int(w, 16) & 0x7FFF) if g == 'v' else int(w, 16)
def make(L):
    r = bytearray(R0)
    for a in L: r[off(a):off(a) + 2] = b'\x80\xfe' if g == 'v' else b'\x60\xfe'
    p = '/tmp/_u%d.%s' % (os.getpid(), 'sfc' if g == 'v' else 'md'); open(p, 'wb').write(r); emu.ROM[g] = p; e = emu.Emu(g); os.unlink(p); return e
BT = ['Y', 'B', 'A', 'X', 'R'] if g == 'v' else ['A', 'B', 'C', 'X', 'Y']
def run(e, B):
    e.load(B); R = random.Random(5); k = 0x7E0000 if g == 'v' else 0xFF0000; q = None; s = 0; ks = []
    for f in range(N):
        if f % 20 == 0: ks = [R.choice(['RIGHT', 'RIGHT', 'LEFT', 'UP', 'DOWN'])] + [b for b in BT if R.random() < .35] + (['START'] if 0 else [])
        if g == 'v': e.data.memory.assign(0x7E14D4, '<u2', 250)
        e.step(ks if f % 20 < 16 else []); m = e.ram()[k]; c = hash(m[0x0:0x100] + m[0x14CA:0x1504] + m[0x19C0:0x19E4] if g == 'v' else m[0x8000:0x8100] + m[0xB000:0xB800] + m[0xE000:0xF100])
        s = s + 1 if c == q else 0; q = c
        if s >= 20: return f - 20
    return None
# 1 つの処理で動かせるエミュレータは 1 つだけなので、わなの有る・無しで順に作り直す
S = sorted(glob.glob(d + 'st_*.bin'))[K::D]; e = make(AA); H = {p: run(e, open(p, 'rb').read()) for p in S}; del e
h = [p for p in S if H[p] is not None]; e = make([]); P = {p: run(e, open(p, 'rb').read()) for p in h}; del e
b = [p for p in h if P[p] != H[p]]; print(g, '状態', len(S), '止まった', len(h), 'わな無しでも同じ f に止まる', len(h) - len(b), flush=True)
for a in AA if b else []:
    e = make([a])
    for p in b:
        f = run(e, open(p, 'rb').read())
        if f is not None and f != P[p]: print('通った', a, os.path.basename(p), 'f%d' % f, flush=True)
    del e
