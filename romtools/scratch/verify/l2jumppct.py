"""設計の見直し 165：レイノス2 の 8 機の跳ぶ高さを、動きの %（MOBILE を上の限りまで上げた時。検証 633.1）の跳ぶ速さで測る（実）
  python3 -W ignore l2jumppct.py 機体の番号,… [状態]   状態は、任務 1 の広い所に LEYNOS 2 が立つ物（l2_boss_m1_go.st）
  任務の中の動きの表（$06025326 ダッシュから・$06025328 立って・$0602532C 重さ・$0602537A ダッシュの最高速）に、機体ごとの値を書いて跳ぶ。
  確かめ：120 % の値を書くと、検証 328.2 の立って跳ぶ高さと 8 機とも同じになる。ダッシュからの高さは地面の傾きで 0〜2 px 違うので、試作の表には、その差を引いた値を入れた"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from rom_paths import SATURN_SAVE
from saturn_emu import Sat
s16 = lambda v: v - 65536 if v >= 32768 else v
G = [56, 52, 52, 48, 64, 52, 56, 52]   # 重さ（検証 633 の bodyvals.txt）
P120 = [(1535, 2150, 6), (1535, 2227, 7.2), (1612, 2303, 8.4), (1382, 1843, 9.6), (1382, 1996, 4.2), (1535, 2150, 6.6), (1382, 1996, 4.8), (1689, 2457, 9)]
PMAX = [(1407, 1971, 5.496), (1535, 2227, 7.199), (1612, 2303, 8.398), (1497, 1996, 10.398), (1267, 1830, 3.848), (1663, 2329, 7.148), (1497, 2163, 5.199), (1830, 2662, 9.746)]
def poke16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
e = Sat(); e.run(2); e.load(open(sys.argv[2] if len(sys.argv) > 2 else SATURN_SAVE / 'l2_boss_m1_go.st', 'rb').read()); e.run(30); base = e.save()
for n in map(int, sys.argv[1].split(',')):
    for tag, (a, b, d) in (('120 %', P120[n]), ('上の限り', PMAX[n])):
        r = []
        for run, k in ((0, []), (16, ['RIGHT', 'R2'])):
            for h in (1, 40):
                e.load(base)
                for adr, v in ((0x06025326, -a), (0x06025328, -b), (0x0602532C, G[n]), (0x0602537A, round(d * 256))): poke16(adr, v)
                for f in range(run): e.step(k)
                y = [s16(e.peek16(0x06018A02)) / 16]; st = []; v = []
                for f in range(110): e.step(k + (['A'] if f < h else [])); y.append(s16(e.peek16(0x06018A02)) / 16); st.append(e.peek8(0x06018976)); v.append(s16(e.peek16(0x0601899E)))
                i = st.index(8); r.append('%.1f（%d）' % (y[i] - min(y[i:]), v[i]))
        print('機体', n, tag, '立って 1 f・40 f、ダッシュから 1 f・40 f の高さ px（離れる速さ）：', '  '.join(r), flush=True)
