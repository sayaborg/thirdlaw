# レイノス2：武器 52 種を枠 2 に入れて撃ち、効果音の頼みの番号を数える（検証 401 章。頼みの見方は l2sound.py と同じ） 〔415 章〕目じるしを 0xFF から 0x28（優先のいちばん低い番号）に直した
#  使い方：python3 -W ignore romtools/scratch/verify/l2weaponsnd.py 始め 終わり
import sys, gzip, json, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
R = json.load(open('assets/original/romdata/leynos2/weapon_rows.json')); N = json.load(open('assets/original/romdata/leynos2/weapon_names.json'))
e = Sat(); e.run(2); B = gzip.open('assets/original/romdata/states/leynos2/l2_m1_play.st.gz').read(); S = 0x060FB600 + 128
def P16(a, v): e.poke8(a, v >> 8 & 255); e.poke8(a + 1, v & 255)
def run(keys, n, F):
    for f in range(n):
        for c in range(8): P16(0x06004DB4 + 4 * c, 0x28)
        e.step(keys)
        for c in range(8):
            v = e.peek16(0x06004DB4 + 4 * c)
            if v != 0x28: F.append('%d:%02X' % (f, v))
for k in sorted(R, key=int)[int(sys.argv[1]):int(sys.argv[2])]:
    e.load(B); e.run(2)
    for i, v in enumerate(R[k]): P16(S + 2 * i, (int(k) << 8 | v & 255) if i == 0 else v)
    F0 = []; F = []; run([], 10, F0); run(['B'], 60, F); C = collections.Counter(q.split(':')[1] for q in F)
    print(k, N.get(k) if isinstance(N, dict) else N[int(k)], dict(C), ' '.join(F[:8]), '前', F0, flush=True)
