"""検証 351：味方 $40EC（出す処理 $AD42・$AD2C）が、画面のどこに出て、どう動くか。くじの値を引いた直後に書きかえず、自然に出るのを待つ（出やすさだけ上げる）。敵は 1 f で消す。
 python3 lyallypos.py 状態 f"""
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, s32, D
S, F = sys.argv[1], int(sys.argv[2]); e = emu(); e.load(open(D + S + '.bin', 'rb').read())
def w(a, v): e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
T = {}; prev = {}; n = 0
for f in range(F):
    w(0xF0BC, 0x1000); e.step([]); m = mem(e)
    for a in range(0xB030, 0xB710, 0x2C):
        h = w16(m, a); 
        if a < 0xB1E8:
            if h and not prev.get(a): T[a] = [f, '%X' % h, []]
            if h and a in T and len(T[a][2]) < 90: T[a][2].append((s32(m, a + 0xC), s32(m, a + 8), s32(m, a + 0x1E), s32(m, a + 0x22), int(m[a + 0x14])))
            if a in T and (not h or len(T[a][2]) >= 90):
                q = T.pop(a); n += 1
                if n < 14: print(S, '出 %d f %s' % (q[0], q[1]), '横,縦,＋1E,＋22,耐久', [tuple(round(v, 2) for v in q[2][i]) for i in (0, 1, 2, 10, 30, 60, 89) if i < len(q[2])])
        elif h and 0xB3A0 <= a: w(a, 0); h = 0
        prev[a] = h
