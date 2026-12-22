"""検証 297：自機の力の量 gbr＋160（満タン ＋162）を、保存データの中の SH-2 の内蔵の記憶（gbr＝$C0000000）から毎 f 読む。
  python3 romtools/scratch/verify/l2energy.py
内蔵の記憶は peek で読めない。保存データでは 4 バイトの中が逆順に並び、16 バイトの行ごとに 64 バイト離れて入る（検証 300。gbr＋183 が 7 つの状態で $002FFC19 と一致）。番地の計算は off(a)。
BASE は、gbr＋160〜169 が 力・満タン・耐久 700・700・700 と並ぶ所から決める。"""
import sys, os, struct
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
import leynos2_weapon_fire as W
e = W.e
W.load('l2_m1_play.st'); e.run(2); b = e.save()
def word(b, base, a): return struct.unpack_from('<H', b, base + (a ^ 2))[0]
c = [p for p in range(0, 65536) if [word(b, p, a) for a in (164, 166, 168)] == [700, 700, 700] and word(b, p, 160) == word(b, p, 162) > 0]
assert len(c) == 1, c
BASE = c[0]
def off(a): return BASE + 160 + ((a >> 4) - 10) * 64 + (a & 15 ^ 3)   # gbr＋a のバイトの、保存データの中の場所
def gb(b, a): return b[off(a)]
def g(a): b = e.save(); return gb(b, a) << 8 | gb(b, a + 1)
def main():
    print('任務 1 の始め：力 %d／%d、耐久 %d' % (g(160), g(162), g(164)))
    print('枠 4（JP/BST）の行', [W.slot(4)[i] for i in (4, 5, 13)], '+19', e.peek8(W.SLOT + 256 + 19))
    print('— A を押し続ける（跳んで、離して、噴く）')
    W.load('l2_m1_play.st'); e.run(2)
    for f in range(260):
        e.step(['A'] if f < 8 or 14 < f < 90 else [])
        if f % 10 == 0: print('  f=%d 力 %d JP/BST %d' % (f, g(160), W.slot(4)[4]), end='')
    print()
    for k in (51, 52, 54):
        W.load('l2_m1_play.st'); e.run(2); W.setslot(2, k); e.run(10); a = g(160)
        for f in range(150): e.step(['B'])
        m = g(160); q = W.slot(2)[4]; n = 0
        while W.slot(2)[4] < W.slot(2)[5] and n < 400: e.step([]); n += 1
        q2 = W.slot(2)[4]; r = g(160)
        print('— %s：力 始め %d、150 f 撃ったあと %d（レーザーの量 %d）、%d f 戻したあと %d（量 %d）。減り %.3f／f（行の語 13／256＝%.3f）' % (W.N[str(k)], a, m, q, n, r, q2, (m - r)/max(n, 1), W.R[str(k)][13]/256))
if __name__ == '__main__': main()
