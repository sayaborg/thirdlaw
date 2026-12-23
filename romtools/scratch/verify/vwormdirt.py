# ヴァルケン場面 10 の長い敵（頭 $82:CA2A、体 $82:CA85）：土くず（$82:9E44・$82:9E58。表 $83:B708）の出る数を f ごとに数える（検証 509）。穴を自機の所へ動かして出す（vwormhole.py と同じやり方）
#  使い方：python3 vwormdirt.py 状態 [f] [出力.png]。画面の絵は docs に置かない
import sys, collections, glob; sys.path[:0] = ['romtools']
from emu import Emu
from PIL import Image
st, N, out = sys.argv[1], int((sys.argv + ['900'])[2]), sys.argv[3] if len(sys.argv) > 3 else None
Z = open(glob.glob('/home/claude/rom/valken/*.sfc')[0], 'rb').read(); Z = Z[len(Z) % 1024:]; rw = lambda a: Z[0x18000 + (a & 0x7FFF)] | Z[0x18001 + (a & 0x7FFF)] << 8; g = lambda v: v - 65536 if v > 32767 else v
e = Emu('v'); e.load(open(f'assets/original/romdata/states/{st}.bin', 'rb').read()); put = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF); R = lambda: bytes(e.ram()[0x7E0000]); W = lambda r, a: r[a] | r[a + 1] << 8; SL = range(0x610, 0x2058, 0x3A)
for f in range(2400):
    if any(W(R(), a) == 0xC981 for a in SL): break
    put(0x14D4, 400); e.step(['RIGHT'] + (['B'] if f % 90 < 60 else []))
r = R(); a = next(a for a in SL if W(r, a) == 0xC981); b = W(r, a + 8); put(a + 6, 0); put(a + 0x22, W(r, 0x14EC) - g(rw(b)) - rw(b + 2) // 2); put(a + 0x26, W(r, 0x14F0) - g(rw(b + 4)) - rw(b + 6) // 2)
prev = {}; row = []; pics = []; t = 0
for f in range(N):
    put(0x14D4, 400); e.step([]); r = R(); S = [(a, W(r, a), g(W(r, a + 0x22)), g(W(r, a + 0x26))) for a in SL]; H = [q for q in S if q[1] == 0xCA2A]; B = [q for q in S if q[1] == 0xCA85]
    new = [q for q in S if q[1] in (0x9E44, 0x9E58) and prev.get(q[0]) != q[1]]; prev = {q[0]: q[1] for q in S}
    if not H and not B: continue
    t += 1; row.append((len(H), len(B), len(new), min((min(abs(q[2] - k[2]) + abs(q[3] - k[3]) for k in H + B) for q in new), default=None)))
    if out and t % 10 == 5 and len(pics) < 16: pics.append(Image.fromarray(e.em.get_screen()))
print(st, '敵のいた f', len(row), '土くず', sum(q[2] for q in row), '出た f', sum(q[2] > 0 for q in row)); print('10 f ごと（頭・体・出た数・敵までの px の最小）', [(row[i][0], row[i][1], sum(q[2] for q in row[i:i + 10]), min((q[3] for q in row[i:i + 10] if q[3] is not None), default=None)) for i in range(0, len(row), 10)][:60])
if pics: c = Image.new('RGB', (4 * 256, 4 * 224)); [c.paste(p, (i % 4 * 256, i // 4 * 224)) for i, p in enumerate(pics)]; c.save(out)
