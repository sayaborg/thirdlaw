# レイノス2 任務 1 の最後の敵 R11 を 1 行ずつ読んで見つけた違いを実機で見る（検証 428 章）
#  使い方：python3 romtools/scratch/verify/l2r11line.py far|beam|gun|high
#   far：行 A（480 px より遠い時）の動き。自機から 560 px に置いて行 A に入れ、止まるまでの横の差を書く
#   beam・gun：部品 110・111 の砲の向き（r11＋12）とねらう向き（r10＋20）を、待つ間と撃つ間で書く。自機は待つ間に高さを変える
#   high：自機を部品 110 の前 300 px・部品からいろいろな高さに置き、撃つ段へ入るか
import os, sys; sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')]
import leynos2_weapon_fire as W
e = W.e; M = sys.argv[1]; O = lambda n: 0x06018824 + 120 * n; P, B = O(3), O(108)   # r10＝先頭−36、r11＝先頭＋8、r9＝先頭＋44
L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); s = lambda v: v - 65536 if v > 32767 else v; g = lambda a: s(e.peek16(a))
def w(a, v, n=2):
    for i in range(n): e.poke8(a + i, v >> 8 * (n - 1 - i) & 255)
def load(): W.load('l2_boss_m1_go.st'); e.run(5); print('本体の段 %08X' % L(B + 4), '強さの段', e.peek8(B - 36 + 3), '部品 110 の回る量', e.peek8(O(110) - 36))
face = lambda: -1 if e.peek8(B + 8 + 6) & 1 else 1
def put(dx, dy, n=108): w(P + 0x20, g(O(n) + 0x20) + dx * 16 & 65535); w(P + 0x22, g(O(n) + 0x22) + dy * 16 & 65535)
if M == 'far':
    for dx in (560, -560):
        load(); w(B - 36 + 1, 0, 1); w(B, 0x060A4C00, 4); w(B + 8 + 8, 0); out = []; q = None
        for f in range(400):
            w(P + 0x1C, 700)
            if f == 0: w(B + 0x20, g(P + 0x20) - dx * 16 & 65535)
            e.step([]); d = (g(P + 0x20) - g(B + 0x20)) / 16; st = L(B) & 0xFFFF
            if st != q or f % 20 == 0: out.append((f, '%04X' % st, round(d), g(B + 16) / 16))
            q = st
        print('自機 − 本体', dx, '（f, 段, 横の差 px, 速さ）', out, flush=True)
elif M in ('beam', 'gun'):   # 111 は後ろ 60 px（200 px へ飛ばすと面の進みごと止まる）
    n = 110 if M == 'beam' else 111; load(); q = None; w(O(n), 0x060A6418 if n == 110 else 0x060A6A08, 4)
    for f in range(1100):
        st = L(O(n)) & 0xFFFF; hi = f // 100 % 2; w(P + 0x1C, 700); put((300 if n == 110 else -60) * face(), -120 if hi else 60, n); e.step([])
        if st != q or f % 25 == 0: print(f, '段 %04X' % st, '自機は部品の', '上 120' if hi else '下 60', '砲', g(O(n) + 8 + 12), 'ねらい', g(O(n) - 36 + 20), '横の差（自機 − 部品）', round((g(P + 0x20) - g(O(n) + 0x20)) / 16), '本体の向き', face())
        q = st
else:
    for dy in (120, 40, 0, -40, -60, -100):   # 部品から下が＋ px
        load(); got = None; w(O(110), 0x060A6444, 4)   # 自機を待つ段から
        for f in range(60):
            w(P + 0x1C, 700); put(300 * face(), dy, 110); e.step([])
            if L(O(110)) == 0x060A64A4: got = f; break
        print('自機の高さ 部品から下へ', dy, 'px：撃った f', got, flush=True)
