# 自機がやられたのではない失敗（母艦・基地・味方の艦が落ちた）のあと、操作が効くか、画面と音がどうなるかを実機で見る（検証 561 章）。やられた時（die）とも並べる
#  使い方：python3 -W ignore failkeys.py v11|v11die|l1|l1die|l2die [f 数 700]。1 本目は何も押さず、2 本目は右・撃つ・跳ぶを押す。会話は 30 f ごとの決定ボタンで送る
import sys, struct; sys.path[:0] = ['romtools']
from PIL import Image, ImageStat
import numpy as np
c = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 700; g = c[0]
if g == 'v':
    from emu import Emu
    e = Emu('v'); B = open('assets/original/romdata/states/st_sc11_play.bin', 'rb').read(); poke = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
    R = lambda: bytes(e.ram()[0x7E0000]); W = lambda m, a: struct.unpack_from('<h', m, a)[0]
    fail = lambda: poke(0x14D4, 0) if 'die' in c else poke(0x020A, 26396); keep = lambda: 'die' in c or poke(0x14D4, 256)
    see = lambda m: (W(m, 0x14EC) + W(m, 0x19CC), W(m, 0x14F0) + W(m, 0x19CE), sum(W(m, s) != 0 for s in range(0x10F0, 0x1286, 0x3A)), '係%04X 終わり%04X' % (W(m, 0x14CA) & 0xFFFF, W(m, 0x202) & 0xFFFF)); KEY = ['RIGHT', 'Y']; J = 'B'; OK = 'B'
else:
    from leynos_watch import emu, mem, w16, D
    e = emu(); B = open(D + ('st_stage2_play' if '2' in c else 'st_stage1') + '.bin', 'rb').read(); poke = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>i2', v); R = lambda: mem(e)
    fail = lambda: e.data.memory.assign(0xFFB044, '|u1', 255) if 'die' in c else poke(0x807A, -1); keep = lambda: 'die' in c or e.data.memory.assign(0xFFB044, '|u1', 16)
    see = lambda m: (w16(m, 0xB03C), w16(m, 0xB038), sum(w16(m, a) != 0 for a in range(0xB558, 0xB710, 0x2C)), '係%05X 自機%04X 曲%04X' % (w16(m, 0x8000) << 16 | w16(m, 0x8002), w16(m, 0xB030) & 0xFFFF, w16(m, 0x808A) & 0xFFFF)); KEY = ['RIGHT', 'A']; J = 'B'; OK = 'A'
for on in (0, 1):
    e.load(B); e.run(30) if hasattr(e, 'run') else None; fail(); q = None; last = None; vol = []
    for f in range(N):
        keep(); k = (KEY + ([J] if f % 60 < 20 else [])) if on else ([OK] if f % 30 < 3 else []); e.step(k); m = R(); v = see(m); a = np.abs(e.em.get_audio().astype(int)).mean(); vol.append(a)
        if v[3] != q or f % 80 == 0:
            e.shot('/tmp/_fk_%s.png' % c); print('押す' if on else '送るだけ', f, 'x%d y%d 弾%d' % v[:3], v[3], '明るさ%d' % ImageStat.Stat(Image.open('/tmp/_fk_%s.png' % c).convert('L')).mean[0], '音量%d' % np.mean(vol[-20:]), flush=True); q = v[3]
