# 3 作品：自機の位置を毎 f 書いて固定すると、画面の送り・敵の出方・敵の動きが変わるかを見る（検証 417 章）
#  始めに 60 f 何も押さずに待ち、その時の位置を「自分の位置」とする。何も書かない時と、次の時を、同じ f どうしで比べる。
#   自：自分の位置を毎 f 書く   歩：右へ歩いた時の位置の記録を、歩かせずに毎 f 書く（比べる相手は、ふつうに歩いた時）   左・右：画面の左・右の端の近くに置き続ける
#  出力：初めて違った f（カメラ／敵の枠の処理の並び／敵の位置）と、終わりのカメラ
# 使い方：python3 -W ignore romtools/scratch/verify/posholddiff.py v|l|l2 f数 状態…
import sys, struct, gzip; sys.path[:0] = ['romtools', 'romtools/scratch/verify']; G, F = sys.argv[1], int(sys.argv[2])
if G == 'v':
    from emu import Emu
    e = Emu('v'); mem = lambda: bytes(e.ram()[0x7E0000]); g = lambda m, a, k='<h': struct.unpack_from(k, m, a)[0]
    def P(a, v): e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
    load = lambda st: e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); hold = lambda: P(0x14D4, 256) if g(mem(), 0x14D4) < 100 else None
    look = lambda m: ((g(m, 0x1C0), g(m, 0x1C2)), [(a, g(m, a, '<H'), g(m, a + 0x22), g(m, a + 0x26)) for a in range(0x1578, 0x17BD, 0x3A) if g(m, a)])
    pos = lambda m: (g(m, 0x14EC), g(m, 0x14F0)); setp = lambda x, y: (P(0x14EC, x), P(0x14F0, y)); EDGE = (40, 210)
elif G == 'l':
    from leynos_watch import emu, mem as M, w16, s16, D
    e = emu(); mem = lambda: M(e)
    def P(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
    load = lambda st: e.load(open(D + st + '.bin', 'rb').read()); hold = lambda: e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
    look = lambda m: ((s16(w16(m, 0x8010)), s16(w16(m, 0x8014))), [(a, w16(m, a), s16(w16(m, a + 0xC)), s16(w16(m, a + 8))) for a in range(0xB3A0, 0xB558, 0x2C) if w16(m, a)])
    pos = lambda m: (s16(w16(m, 0xB03C)), s16(w16(m, 0xB038))); setp = lambda x, y: (P(0xB03C, x), P(0xB038, y)); EDGE = (40, 280)
else:
    from saturn_emu import Sat
    e = Sat(); e.run(2); O = 0x06018824; p16 = e.peek16
    def P(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
    load = lambda st: e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()); hold = lambda: P(0x060189A8, 160); mem = lambda: None
    look = lambda m: ((), [(n, p16(O + 120 * n + 4) << 16 | p16(O + 120 * n + 6), p16(O + 120 * n + 0x20) - p16(O + 380), p16(O + 120 * n + 0x22)) for n in range(81, 128) if p16(O + 120 * n + 4)])
    pos = lambda m: (p16(O + 360 + 0x20), p16(O + 360 + 0x22)); setp = lambda x, y: (P(O + 360 + 0x20, x), P(O + 360 + 0x22, y)); EDGE = ()
def run(sv, put=None, keys=()):
    e.load(sv); L = []
    for f in range(F):
        hold()
        if put: setp(*put(f))
        e.step(list(keys)); m = mem(); L.append((*look(m), pos(m)))
    return L
def cmp(A, B):
    d = [next((f for f in range(F) if k(A[f]) != k(B[f])), '—') for k in (lambda q: q[0], lambda q: [z[:2] for z in q[1]], lambda q: q[1])]
    ka, kb = ({z[1] for q in L for z in q[1]} for L in (A, B)); return 'カメラ %s 処理 %s 位置 %s｜終わり %s／%s｜片方だけの種類 %s' % (*d, A[-1][0], B[-1][0], ' '.join('%X' % h for h in ka ^ kb) or 'なし')
for st in sys.argv[3:]:
    try: load(st)
    except Exception: print(st, 'なし'); continue
    for f in range(60): hold(); e.step([])
    sv = e.save(); p = pos(mem()); A = run(sv); print(st, '自分の位置', p); print('  もう一度', cmp(A, run(sv))); print('  自', cmp(A, run(sv, lambda f: p)))
    W = run(sv, None, ['RIGHT']); print('  歩', cmp(W, run(sv, lambda f: W[f - 1][2] if f else p))); [print('  端 %d' % x, cmp(A, run(sv, lambda f: (x, p[1])))) for x in EDGE]; sys.stdout.flush()
