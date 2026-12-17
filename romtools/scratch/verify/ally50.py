"""検証 264：任務 5 の台本の段 $06037954（中心 ≥ 0x2AB00 かつ敵の枠に生きている物 0）が味方 9〜11 の物＋50 に 2 を書くこと、
その後の味方の向き（物＋14 のビット 0）と ＋50（実）。引数：状態 フレーム数 [kill]。kill なら敵の枠 81〜112 の耐久を毎 f 0 にする（任務 4 の片づけと同じ書き方）。"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
import leynos2_weapon_fire as W
e = W.e
OT = 0x06018824
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
def L32(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
W.load(sys.argv[1]); e.run(1)
N = int(sys.argv[2]); kill = len(sys.argv) > 3
prev = None; cnt = {}
for f in range(N):
    W16(0x060189A8, 700)
    if kill and L32(0x0602F954) >= 0x2AB00:
        for k in range(81, 113):
            b = OT + 120 * k
            if L32(b + 4): W16(b + 0x1C, 0)
    e.step(['RIGHT'] + (['B'] if f % 2 == 0 else []))
    al = tuple((e.peek8(OT + 120 * k + 50), e.peek8(OT + 120 * k + 14) & 1, hex(L32(OT + 120 * k + 4))) for k in (9, 10, 11))
    s = (e.peek8(0x06018A58), hex(L32(0x0601FDB8)), al)
    if s[:2] != (prev[:2] if prev else None) or [a[0] for a in al] != ([a[0] for a in prev[2]] if prev else None) or f % 300 == 0:
        print(f, 'msg', s[0], 'step', s[1], 'cx', L32(0x0602F954) / 16 - 1024, 'ally(+50,facing,h)', al)
    if al[0][0] == 2:
        for a in al: cnt[a[1]] = cnt.get(a[1], 0) + 1
    prev = s
print('after +50=2 facing counts (0=right,1=left):', cnt)
