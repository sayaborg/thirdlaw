"""検証 583：状態ファイルが、名前のとおり遊んでいる最中かを調べる。1 つの作品の全部の状態で、何も押さず 40 f 進め、時計が進むか・自機がいるか・耐久・会話・場面の番号を並べる。
 python3 statecheck.py v|l|l2 [名前の一部]
 印：止＝時計が進まない、黒＝画面がほぼ黒、会＝会話の印、0＝自機の耐久が 0、？＝右を押しても自機か画面が動かない"""
import sys, os, glob, gzip, warnings; warnings.filterwarnings('ignore'); sys.path[:0] = ['romtools', 'tools']
import numpy as np
g = sys.argv[1]; sub = sys.argv[2] if len(sys.argv) > 2 else ''; BASE = 'assets/original/romdata/states/'
def row(st, clk, lum, talk, hp, moved, extra):
    k = ('止' if clk[1] == clk[0] else '') + ('黒' if lum < 2 else '') + ('会' if talk else '') + ('0' if not hp else '') + ('' if moved else '？')
    print('%-26s %-5s 時計 %s→%s 明 %.0f 耐久 %s %s' % (st, k or '遊', clk[0], clk[1], lum, hp, extra), flush=True)
if g in 'vl' and g != 'l2':
    from emu import Emu
    e = Emu(g); D = BASE + ('leynos/' if g == 'l' else ''); FF = 0x7E0000 if g == 'v' else 0xFF0000
    if g == 'l': from leynos_watch import mem, w16
    for p in sorted(glob.glob(D + 'st_*.bin')):
        st = os.path.basename(p)[:-4]
        if sub not in st: continue
        try: e.load(open(p, 'rb').read())
        except Exception as q: print(st, '読めない', str(q)[:60]); continue
        e.step([])
        if g == 'v':
            R = lambda: bytes(e.ram()[0x7E0000]); W = lambda m, a: m[a] | m[a + 1] << 8
            s = lambda m: (W(m, 0x19C2), W(m, 0x14D4), W(m, 0x1B7A), W(m, 0x19D0), (W(m, 0x14EC), W(m, 0x14F0), W(m, 0x19CC)))
        else:
            R = lambda: mem(e); s = lambda m: (w16(m, 0x8076), m[0xB044], '%04X%04X' % (w16(m, 0x8000), w16(m, 0x8002)) in ('00015660',), '%04X%04X' % (w16(m, 0x8000), w16(m, 0x8002)), (w16(m, 0xB03C), w16(m, 0xB038), w16(m, 0xF098), w16(m, 0xF09C)))
        a = s(R()); [e.step([]) for _ in range(40)]; b = s(R()); lum = float(e.em.get_screen()[::4, ::4].mean()); [e.step(['RIGHT']) for _ in range(20)]; c = s(R())
        row(st, (a[0], b[0]), lum, b[2], b[1], c[4] != b[4], '場面 %s' % b[3])
else:
    from saturn_emu import Sat
    e = Sat(); e.run(2); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); D2 = '/home/claude/rom/saturn_save/'
    for p in sorted(glob.glob(D2 + 'l2_*.st')):
        st = os.path.basename(p)[:-3]
        if sub not in st: continue
        s = lambda: (L(0x0602FC4C), e.peek16(0x060189A8), 0, '%X・任務 %d' % (L(0x0602F9CC), (e.peek16(0x0605DE10) >> 8 & 127) + 1), (L(0x06018844), L(0x0601FA00)))
        try: e.load(open(p, 'rb').read()); e.run(2)
        except Exception as q: print(st, '読めない', str(q)[:60]); continue
        o = [e.peek16(0x06018824 + 120 * n + 0x20) for n in range(20, 160)]; a = s(); A0 = e.img().convert('L'); e.run(40); b = s(); q = e.img().convert('L'); lum = float(np.asarray(q)[::4, ::4].mean()); d = float(np.abs(np.asarray(q, int) - np.asarray(A0, int)).mean())
        [e.step(['RIGHT']) for _ in range(20)]; o2 = [e.peek16(0x06018824 + 120 * n + 0x20) for n in range(20, 160)]
        row(st, (0, round(d, 1)), lum, 0, b[1], o2 != o, b[3])
