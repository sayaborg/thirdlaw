# 無重力・飛ぶ面で、右へ飛びながらやられた時の自機の位置（画面）を f ごとに（検証 564 章）。使い方：python3 -W ignore zgdeath.py v|l|l2 倒すまでの f 状態 [状態…]
#  f 0 は、やられた処理へ替わった f（v 8A07、l 2078。l2 は耐久を書いた f）。SHOT=置き場 で 20 f おきの画面（コミットしない）。会話は 16 f おきのボタンで送る
import sys, struct, os; sys.path[:0] = ['romtools/scratch/verify', 'romtools']
g, K = sys.argv[1], int(sys.argv[2]); s16 = lambda v: v - 65536 if v > 32767 else v; SH = os.environ.get('SHOT')
if g == 'v':
    from emu import Emu
    e = Emu('v'); load = lambda s: e.load(open('assets/original/romdata/states/%s.bin' % s, 'rb').read()); shot = e.shot
    W = lambda a: struct.unpack_from('<H', bytes(e.ram()[0x7E0000]), a)[0]
    look = lambda: ('%04X' % W(0x14CA), s16(W(0x14EC)), s16(W(0x14F0)), W(0x1958)); dead = '8A07'
    kill = lambda: e.data.memory.assign(0x7E14D4, '<u2', 0); hold = lambda: e.data.memory.assign(0x7E14D4, '<u2', 256); pad = ['B', 'RIGHT']; tap = 'A'
elif g == 'l':
    from leynos_watch import emu, mem, w16, D
    e = emu(); load = lambda s: e.load(open(D + s + '.bin', 'rb').read()); shot = e.shot
    P = lambda v: e.data.memory.assign(0xFFB044, '|u1', v); u = lambda a: w16(mem(e), a) & 65535
    look = lambda: ('%04X' % u(0xB030), s16(u(0xB03C)), s16(u(0xB038)), u(0xF096)); dead = '2078'
    kill = lambda: P(255); hold = lambda: P(16); pad = ['B', 'RIGHT']; tap = 'A'
else:
    import leynos2_weapon_fire as WF
    e = WF.e; load = lambda s: WF.load(s + '.st'); w = e.peek16; L = lambda a: w(a) << 16 | w(a + 2); shot = lambda n: e.img().save(n); dead = None
    look = lambda: ('%08X' % L(0x06018990), L(0x060189FC) / 16, L(0x06018A00) / 16, w(0x06018A58))
    kill = lambda: (e.poke8(0x060189A8, 255), e.poke8(0x060189A9, 255)); hold = lambda: (e.poke8(0x060189A8, 2), e.poke8(0x060189A9, 188)); pad = ['A', 'RIGHT']; tap = 'START'
for st in sys.argv[3:]:
    load(st); f0 = None; o = []; pre = []
    for f in range(K + 520):
        if f < K: hold()
        elif f0 is None: kill()
        e.step(pad if f < K else [tap] if f0 is None and f % 16 < 2 else []); p = look()
        if f0 is None and f >= K - 24 and f % 8 == 0: pre.append(p[1:3])
        if f0 is None and f >= K and (dead is None or p[0] == dead): f0 = f
        if f0 is not None:
            n = f - f0
            if n % 16 == 0 or (o and p[0] != o[-1][1]): o.append((n, *p))
            if SH and n % 20 == 0: shot('%s/%s_%s_%03d.png' % (SH, g, st, n))
            if n > 230: break
    print(st, '倒す前', pre, 'やられた f', f0, *('%d:%s(%.0f,%.0f)%X' % q for q in o), flush=True)
