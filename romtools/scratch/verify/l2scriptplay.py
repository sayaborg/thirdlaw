"""レイノス2：絵の台本の中で頼む音が、台本を始めてから何 f 目に鳴るかを数える（試作 461）。音の頼みの欄を毎 f 空にしておき、鳴った f に、その番号を含む台本を付けている物を探す
  python3 -W ignore romtools/scratch/verify/l2scriptplay.py f の数 音の番号,… 状態…   → 番号・物・処理・台本を付けた f からの f 数（自機の耐久は毎 f 満たす。自機は動かさない）"""
import sys, gzip, collections; sys.path[:0] = ['romtools']
from saturn_emu import Sat
OT = 0x06018824; e = Sat(); e.run(2); L = lambda p: e.peek16(p) << 16 | e.peek16(p + 2); W = set(sys.argv[2].split(','))
for st in sys.argv[3:]:
    e.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()); e.run(2); at = {}; old = {}; prev = {}; C = collections.defaultdict(list)
    for f in range(int(sys.argv[1])):
        for i, v in enumerate((700 >> 8, 700 & 255)): e.poke8(0x060189A8 + i, v)
        for c in range(8): e.poke8(0x06004DB4 + 4 * c, 0); e.poke8(0x06004DB5 + 4 * c, 0x28)
        e.step([]); q = {'%02X' % e.peek16(0x06004DB4 + 4 * c) for c in range(8)} & W
        for n in range(81, 113):
            p = OT + 120 * n; s = L(p + 40); r = L(p)
            if r != old.get(n): old[n] = r; at[n] = f   # 段の処理（＋0）が替わった f
            for k in q:
                if any(a >> 16 in (0x060A, 0x060B) and e.peek16(a) == 0x1407 and '%02X' % e.peek16(a + 8) == k for a in (prev.get(n, s), *(s - d for d in range(10, 34, 2)))): C[k].append('%d: 物%d 段 %06X ＋%d f' % (f, n, r & 0xFFFFFF, f - at[n]))   # 台本が命令の所にいた次の f か、命令を過ぎてすぐ（台本が替わった f に通った）
            prev[n] = s
    for k in sorted(C): print(st, '音', k, len(C[k]), '回', ' ／ '.join(C[k][:12]))
