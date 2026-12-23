# 3 作品の自機：ボタンを重ねて押した時に何が起きるか（検証 424 章）。撃った数（弾の残りの減り）・横の速さ・自機の処理の番地の移り変わりを書く
#  使い方：python3 romtools/scratch/verify/inputmix.py v|l|l2 [状態 [組の名前…]]
import os, struct, sys
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..', '..'); sys.path[:0] = [D, os.path.join(ROOT, 'romtools')]
g = sys.argv[1]
if g == 'l2':
    import leynos2_weapon_fire as W
    e = W.e; st = sys.argv[2] if len(sys.argv) > 2 else 'l2_m1_play.st'; K = dict(撃='B', 跳='A', 走='R2', 盾='R', 替='Y')
    def load(): W.load(st); e.run(30)
    def snap(): return e.peek8(0x06018976), W.s16(e.peek16(0x0601899C)) / 256, W.s16(e.peek16(0x0601899E)) / 256, W.slot(2)[4] + 100 * W.slot(2)[9]
    def keep(): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188)
else:
    from emu import Emu
    e = Emu(g); st = sys.argv[2] if len(sys.argv) > 2 else ('st_boot_22' if g == 'l' else 'st_after11b')
    raw = open(os.path.join(ROOT, 'assets/original/romdata/states', *(['leynos'] if g == 'l' else []), st + '.bin'), 'rb').read()
    def load(): e.load(raw); [e.step([]) for _ in range(20)]
    if g == 'v':
        K = dict(撃='Y', 跳='B', 走='A', 盾=os.environ.get('SH', 'R'), 替='X')
        def snap(): r = e.ram()[0x7E0000]; u = lambda a: struct.unpack_from('<H', r, a)[0]; return u(0x14CA), *(struct.unpack_from('<i', r, 0x14CA + o)[0] / 65536 for o in (0x18, 0x1C)), u(0x5C)
        def keep(): pass
    else:
        K = dict(撃='A', 跳='B', 走='C', 盾='DOWN', 替='C')
        def snap():
            b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; u = lambda a: struct.unpack_from('>H', b, a)[0]; return u(0xB030), *(struct.unpack_from('>i', b, 0xB030 + o)[0] / 65536 for o in (0x1E, 0x22)), int('%X' % u(0xD09A))
        def keep(): e.data.memory.assign(0xFFB044, '|u1', 16)
R = os.environ.get('DIR', 'RIGHT'); L = 'LEFT' if R == 'RIGHT' else 'RIGHT'
# 名前：(始めの f, 終わりの f, ボタン) の並び
T = {'何も': [], '撃つ': [(0, 90, '撃')], '盾': [(0, 90, '盾')], '盾＋撃つ': [(0, 90, '盾'), (20, 90, '撃')], '撃つ→盾も': [(0, 90, '撃'), (30, 90, '盾')], '歩く': [(0, 90, R)], '歩く＋盾': [(0, 90, R), (30, 90, '盾')], '歩く＋撃つ': [(0, 90, R), (0, 90, '撃')],
     '走る': [(0, 90, R), (10, 90, '走')], '走る＋撃つ': [(0, 90, R), (10, 90, '走'), (10, 90, '撃')], '走る＋盾': [(0, 90, R), (10, 90, '走'), (40, 90, '盾')], '走る→跳ぶ': [(0, 90, R), (10, 90, '走'), (40, 60, '跳')], '跳ぶ＋撃つ': [(0, 20, '跳'), (0, 90, '撃')], '盾＋跳ぶ': [(0, 90, '盾'), (20, 40, '跳')],
     '下＋撃つ': [(0, 90, 'DOWN'), (0, 90, '撃')], '下＋跳ぶ': [(0, 90, 'DOWN'), (20, 40, '跳')], '跳ぶ押しっぱなし': [(0, 300, '跳')], '歩く→左右同時': [(0, 90, R), (30, 90, L)], '左右同時': [(0, 90, R), (0, 90, L)],
     '跳ぶを 3 f': [(4, 7, '跳')], '持ちかえ→跳ぶを 3 f': [(0, 3, '替'), (4, 7, '跳')], '持ちかえ→走る': [(0, 3, '替'), (4, 90, R), (6, 90, '走')], '歩く→走る': [(4, 90, R), (6, 90, '走')], '持ちかえ→盾': [(0, 3, '替'), (4, 90, '盾')],   # 持ちかえの 1 f 後から（検証 427 章）
     '着く前に跳ぶを 3 f': 'pre', '着いて 3 f 後に跳ぶを 3 f': 'post', '走る押しっぱなし': [(0, 300, R), (10, 300, '走')], '宙で走る': [(0, 90, R), (0, 8, '跳'), (20, 90, '走')], '宙で盾': [(0, 8, '跳'), (20, 90, '盾')], '宙で盾＋撃つ': [(0, 8, '跳'), (20, 90, '盾'), (25, 90, '撃')], '盾を持ったまま撃ち、盾を離す': [(0, 40, '盾'), (20, 90, '撃')]}
T = {n: v for n, v in T.items() if len(sys.argv) < 4 or n in sys.argv[3:]}
AIR = {'v': (0x885F, 0x8882, 0x88B8), 'l': (0x1BEE, 0x1B82), 'l2': (1, 3, 8)}[g]
def run(ev, N):
    load(); p = snap(); shots = []; seq = [('%X' % p[0], 0)]; V = []; land = None; air = False
    for f in range(N):
        keep(); e.step([K.get(b, b) for a, z, b in ev if a <= f < z]); s = snap()
        if s[3] < p[3]: shots.append(f)
        if s[0] != p[0]: seq.append(('%X' % s[0], f))
        if air and s[0] not in AIR and land is None: land = f
        air = air or s[0] in AIR; V.append(s[1:3]); p = s
    return shots, seq, V, land
for n, ev in T.items():
    N = 90
    if isinstance(ev, str):   # 1 回跳んで着く f を測り、その前か後に、跳ぶを 3 f だけ押す
        t = run([(0, 8, '跳')], 200)[3]; a = t - 5 if ev == 'pre' else t + 3; print(g, n, '着く f', t, end=' '); ev = [(0, 8, '跳'), (a, a + 3, '跳')]; N = 260
    N = max([N] + [z for _, z, _ in ev]); shots, seq, V, _ = run(ev, N)
    print(g, n, '| 撃った f', shots[:14], '| 横の速さ', [round(V[i][0], 2) for i in range(9, len(V), 20)], '| 縦の速さの上', round(min(v[1] for v in V), 2), '| 処理', seq[:14], flush=True)
