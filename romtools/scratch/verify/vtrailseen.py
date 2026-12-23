"""検証 505：ヴァルケンの状態を順に進め、飾りの行（vtrails.py。共通の処理 $84:9D33）から出た飾りを数える。
飾りの枠（$0854〜$1285、0x3A バイトずつ）に新しく出た物を、処理・絵の表・ずれ・速さで行に当て、いちばん近い物の処理を並べる。
使い方：python3 vtrailseen.py 何番目:全部でいくつ [f=240]（状態を分けて並行に回す）"""
import sys, struct, glob, os, collections; sys.path[:0] = ['romtools']
import emu
from emu import Emu
k, n = map(int, sys.argv[1].split(':')); N = int(sys.argv[2]) if len(sys.argv) > 2 else 240
r = open(emu.ROM['v'] if isinstance(emu.ROM, dict) else emu.ROM, 'rb').read(); r = r[512:] if len(r) % 0x8000 else r
ROWS = [0x9D02]; i = -1
while (i := r.find(b'\x22\x33\x9d\x84', i + 1)) >= 0:
    if r[i - 3] == 0xA0: ROWS.append(struct.unpack_from('<H', r, i - 2)[0])
R = {a: struct.unpack_from('<9H', r, 0x18000 + a - 0x8000) for a in sorted(set(ROWS))}
S = lambda v: v - 65536 if v > 32767 else v
e = Emu('v'); C = collections.defaultdict(collections.Counter)
for p in sorted(glob.glob('assets/original/romdata/states/st_*.bin'))[k::n]:
    st = os.path.basename(p)[:-4]
    try: e.load(open(p, 'rb').read())
    except Exception: continue
    old = {}
    for f in range(N):
        try: e.data.memory.assign(0x7E14D4, '<u2', 400); e.step(['RIGHT', 'Y'] if f % 40 < 30 else [])
        except Exception: break
        m = bytes(e.ram()[0x7E0000]); w = lambda a: m[a] | m[a + 1] << 8
        O = None
        for a in range(0x854, 0x1286, 0x3A):
            h, t, c = w(a), w(a + 0x10), w(a + 0x12); q = (h, t)
            if h and (old.get(a, (0, 0, 0))[:2] != q or c < old[a][2]) and c < 3:
                hit = [b for b, v in R.items() if v[2] == h and (v[3] == t or v[3] == 0) and w(a + 4) == v[4]]
                if hit and len(hit) > 1:
                    z = [b for b in hit if (R[b][7] == 0x7FFF or w(a + 0x19) & 0xFFFF == R[b][7]) and (R[b][8] == 0x7FFF or w(a + 0x1D) == R[b][8])]; hit = z or hit
                if hit:
                    x, y = S(w(a + 0x22)), S(w(a + 0x26))
                    O = O or [('%04X' % w(b), S(w(b + 0x22)), S(w(b + 0x26))) for b in [*range(0x1286, 0x1578, 0x3A), *range(0x1578, 0x1A00, 0x3A)] if w(b)] + [('自機', S(w(0x14EC)), S(w(0x14F0)))]
                    o = min(O, key=lambda o: abs(o[1] - x) + abs(o[2] - y)); C['/'.join('%04X' % b for b in hit)][(st, o[0], (o[1] - x) // 16 * 16, (o[2] - y) // 16 * 16)] += 1
            old[a] = (h, t, c)
for b in sorted(C):
    own = collections.Counter(); sts = collections.Counter()
    for (st, h, dx, dy), c in C[b].items(): own[h] += c; sts[st] += c
    print(b, sum(own.values()), '近い物', own.most_common(4), '状態', sts.most_common(5), 'ずれ', C[b].most_common(1)[0][0][2:])
