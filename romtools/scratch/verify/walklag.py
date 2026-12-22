# 3 作品の自機の歩き出し・止まり・振り向き・ダッシュを測る（検証 306 章）。使い方：python3 romtools/scratch/verify/walklag.py v|l|l2 [状態]
# 右を押し続けて最高速を決め、半分・9 割に着く f、離してから止まる f と px、逆を押してから逆の半分に着く f を出す。ダッシュは v＝A、l2＝R2。
import os, struct, sys
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..', '..')
sys.path[:0] = [D, os.path.join(ROOT, 'romtools')]
g = sys.argv[1]; DASH = {'v': 'A', 'l2': 'R2'}.get(g)
if g == 'l2':
    import leynos2_weapon_fire as W
    e = W.e; st = sys.argv[2] if len(sys.argv) > 2 else 'l2_m1_play.st'
    def load(): W.load(st); e.run(2)
    def vx(): return W.s16(e.peek16(0x0601899C)) / 256
else:
    from emu import Emu
    e = Emu(g); raw = open(os.path.join(ROOT, 'assets/original/romdata/states', *(['leynos'] if g == 'l' else []), sys.argv[2] if len(sys.argv) > 2 else 'st_boot_22.bin' if g == 'l' else 'st_after11b.bin'), 'rb').read()
    def load():
        e.load(raw)
        for _ in range(20): e.step([])
    def vx():
        if g == 'v': return struct.unpack_from('<i', e.ram()[0x7E0000], 0x14CA + 0x18)[0] / 65536
        b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return struct.unpack_from('>i', b, 0xB030 + 0x1E)[0] / 65536
def play(*parts):   # (キー, フレーム数) の並びを続けて押し、毎フレームの横の速さを返す
    load(); out = []
    for keys, n in parts:
        s = []
        for _ in range(n): e.step(keys); s.append(vx())
        out.append(s)
    return out
def first(s, f): return next((i + 1 for i, v in enumerate(s) if f(v)), None)
def report(name, keys, back, top_n):
    a, b = play((keys, top_n), ([], 150)); top = max(a); z = first(b, lambda v: abs(v) < 0.02)
    _, c = play((keys, top_n), (back, 150))
    print(name, '最高速 %.3f' % top, '半分', first(a, lambda v: v >= top / 2), 'f 9割', first(a, lambda v: v >= .9 * top), 'f ／ 離して止まるまで', z, 'f', '%.1f px' % sum(b[:z or 150]), '／ 逆を押して速さ 0', first(c, lambda v: v <= 0), 'f 逆の半分', first(c, lambda v: v <= -top / 2), 'f', flush=True)
    return a, b
report('歩き', ['RIGHT'], ['LEFT'], 60)
if DASH:
    a, b = report('ダッシュ（押し続け）', ['RIGHT', DASH], ['LEFT'], 24 if g == 'l2' else 60)   # l2_m1_play は横へ約 400 px 進むと会話で止まるので短く
    load(); s = []
    for f in range(60 if g == 'l2' else 150): e.step(['RIGHT'] + ([DASH] if 20 <= f < 24 else [])); s.append(vx())
    print('歩いている間にダッシュを 4 f だけ押す：', [round(v, 2) for v in s[18::6]])
    s = play((['RIGHT', DASH], 24), ([], 60)); print('ダッシュ 24 f のあと離す：', [round(v, 2) for v in s[1][::4]])
    s = play((['RIGHT', DASH], 24), (['RIGHT'], 40)); print('ダッシュ 24 f のあと右だけ：', [round(v, 2) for v in s[1][::4]])
    s = play((['RIGHT', DASH], 60 if g == 'l2' else 150))[0]; print('押し続け 150 f：', [round(v, 2) for v in s[::8]])
