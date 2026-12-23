# レイノス2：効果音 $04 が何の音かを見る（検証 415 章）。毎 f、$04 の頼み・自機の耐久の減り・当たって消えかけの弾（枠の処理 $06036F34・$06036C04・$06036F58 の始め）・敵と味方の耐久の減りを並べ、$04 の出た f に何が起きたかを数える
# 使い方：python3 -W ignore romtools/scratch/verify/l2snd04.py f数 状態 …
import sys, gzip, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
e = Sat(); e.run(2); N = int(sys.argv[1]); s16 = lambda v: v - 65536 if v > 32767 else v
def P(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2); A = [0x06018824 + 120 * n for n in range(300)]
for st in sys.argv[2:]:
    e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()); e.run(1); C = collections.Counter(); T = collections.Counter(); H0 = {}; h0 = {}
    for f in range(N):
        P(0x060189A8, 700); [P(0x06004DB4 + 4 * c, 0x28) for c in range(8)]; e.step(['RIGHT'] if f % 200 < 60 else [])
        s4 = any(e.peek16(0x06004DB4 + 4 * c) == 4 for c in range(8)); own = 700 - e.peek16(0x060189A8) > 0; h = {n: L(A[n] + 4) for n in range(20, 300)}; hp = {n: s16(e.peek16(A[n] + 0x1C)) for n in list(range(9, 20)) + list(range(81, 128))}
        new = [n for n in range(20, 300) if h[n] != h0.get(n, h[n]) and h[n] in (0x06036F34, 0x06036C04, 0x06036F58)]; foe = any(hp[n] < H0.get(n, hp[n]) for n in hp if n >= 81); ally = any(hp[n] < H0.get(n, hp[n]) for n in hp if n < 20)
        k = '+'.join([t for t, b in (('自機の傷', own), ('敵の傷', foe), ('味方の傷', ally), ('消える弾', bool(new))) if b]) or 'なし'; T[k] += 1; C[k] += s4; h0, H0 = h, hp
    print(st, '［その f の出来事：$04 の回数／f 数］', ' '.join('%s %d/%d' % (k, C[k], T[k]) for k in T), flush=True)
