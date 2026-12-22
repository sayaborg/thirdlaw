# 3 作品の自機の空中の動きを測る（検証 307 章）。使い方：python3 romtools/scratch/verify/airmove.py v|l|l2 [状態]
# 高さは縦の速さを足して出す（画面の送りの影響を受けない）。
import os, struct, sys
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..', '..')
sys.path[:0] = [D, os.path.join(ROOT, 'romtools')]
g = sys.argv[1]
if g == 'l2':
    import leynos2_weapon_fire as W
    e = W.e; J = 'A'; st = sys.argv[2] if len(sys.argv) > 2 else 'l2_m1_play.st'
    def load(): W.load(st); e.run(2)
    def snap(): return e.peek8(0x06018976), W.s16(e.peek16(0x0601899C)) / 256, W.s16(e.peek16(0x0601899E)) / 256
    AIR = (1, 3, 8)
else:
    from emu import Emu
    e = Emu(g); J = 'B'; raw = open(os.path.join(ROOT, 'assets/original/romdata/states', *(['leynos'] if g == 'l' else []), sys.argv[2] if len(sys.argv) > 2 else 'st_boot_22.bin' if g == 'l' else 'st_after11b.bin'), 'rb').read()
    def load():
        e.load(raw)
        for _ in range(20): e.step([])
    def snap():
        if g == 'v':
            r = e.ram()[0x7E0000]; o = 0x14CA; return struct.unpack_from('<H', r, o)[0], struct.unpack_from('<i', r, o + 0x18)[0] / 65536, struct.unpack_from('<i', r, o + 0x1C)[0] / 65536
        if FUEL: e.data.memory.assign(0xFF80A6, '>u2', 1)
        b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; o = 0xB030
        return struct.unpack_from('>H', b, o)[0], struct.unpack_from('>i', b, o + 0x1E)[0] / 65536, struct.unpack_from('>i', b, o + 0x22)[0] / 65536
    AIR = (0x885F, 0x8882, 0x88B8) if g == 'v' else (0x1BEE, 0x1B82)
FUEL = 0
def fly(pad, n=200):   # pad(f, 空中に出てからの f) → キー。空中の間の (横, 縦) の並び
    load(); out = []; a = None
    for f in range(n):
        e.step(pad(f, None if a is None else f - a)); s = snap()
        if s[0] in AIR:
            if a is None: a = f
            out.append(s[1:])
        elif a is not None: break
    return out
def top(o):
    y = m = 0
    for v in o: y -= v[1]; m = max(m, y)
    return m
for h in (1, 8, 40): o = fly(lambda f, a: [J] if f < h else []); print('その場で', h, 'f 押す：高さ %.0f px、空中 %d f' % (top(o), len(o)), flush=True)
r = lambda o: [round(v[0], 2) for v in o[::4]]
print('真上に跳んで空中で右：', r(fly(lambda f, a: ([J] if f < 40 else []) + (['RIGHT'] if a is not None else []))))
print('空中で右を 24 f、そのあと離す：', r(fly(lambda f, a: ([J] if f < 40 else []) + (['RIGHT'] if a is not None and a < 24 else []))))
print('空中で右を 24 f、そのあと左：', r(fly(lambda f, a: ([J] if f < 40 else []) + ([] if a is None else ['RIGHT'] if a < 24 else ['LEFT']))))
FUEL = 1
B = lambda f, a: ([J] if f < 8 else []) + ([J] if a is not None and 45 < a < 75 else []) + (['RIGHT'] if a is not None and 45 < a < 75 else [])
print('噴射と右を 30 f、そのあと全部離す（空中 44 f から）：', [(round(v[0], 2), round(v[1], 2)) for v in fly(B)[44::4]])
# 助走からの跳び（検証 327.4）：歩き・ダッシュを n f 続けてから跳ぶ。踏み切りの横の速さ、離れた時の縦の速さ、高さ、進んだ横
FUEL = 0
RUN = {'v': [('歩き', ['RIGHT']), ('ダッシュ', ['RIGHT', 'A'])], 'l': [('歩き', ['RIGHT'])], 'l2': [('歩き', ['RIGHT']), ('ダッシュ', ['RIGHT', 'R2'])]}[g]
for h in (1, 8, 40):
    o = fly(lambda f, a: [J] if 20 <= f < 20 + h else []); base = top(o); print('跳ぶを %d f 押す　立って：離れた時の縦 %.2f、高さ %.1f px、空中 %d f' % (h, o[0][1], base, len(o)))
    for nm, k in RUN:
        for n in (12, 20):
            for keep in (1, 0):   # 空中でも同じキーを押し続けるか、離すか
                o = fly(lambda f, a: (k if f < n or keep else []) + ([J] if n <= f < n + h else []))
                print('   %s %d f のあと%s：横 %.2f 縦 %.2f、高さ %.1f px（差 %+.1f）、空中 %d f、横に %.0f px' % (nm, n, '（押し続け）' if keep else '（離す）', o[0][0], o[0][1], top(o), top(o) - base, len(o), sum(v[0] for v in o)))
