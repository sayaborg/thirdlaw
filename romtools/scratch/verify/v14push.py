"""ヴァルケン場面 14：相手（エース）が左右の入力で得る横の加速と、保つ最高の速さを、床・宙・突進に分けて測る。使い方：python3 v14push.py [f 数]"""
import sys, struct, collections; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); e.load(open('assets/original/romdata/states/st_sc14_play.bin', 'rb').read()); A = 0x1578; N = int(sys.argv[1]) if len(sys.argv) > 1 else 6000
W = lambda m, a: struct.unpack_from('<h', m, a)[0]; V = lambda m: struct.unpack_from('<i', m, A + 0x18)[0] / 65536
KIND = {0xD9CF: '宙', 0xD9EA: '床', 0xDA2D: '突進'}; acc = collections.defaultdict(collections.Counter); top = collections.defaultdict(collections.Counter); old = None; f = 0
for n in range(N):
    m = bytes(e.ram()[0x7E0000]); talk = W(m, 0x1B7A); h = W(m, A) & 0xFFFF
    for a in (0x14D4, 0x14FE): e.data.memory.assign(0x7E0000 + a, '<u2', 384)
    if h: e.data.memory.assign(0x7E0000 + A + 0xA, '<u2', 5500)
    now = (h, V(m), W(m, 0x19E4) >> 8 & 3)
    if not talk and old and old[0] == h and h in KIND:
        d = {1: 1, 2: -1}.get(now[2], 0) or (1 if now[1] > 0 else -1); k = KIND[h]
        acc[k][round((now[1] - old[1]) * d, 3)] += 1; top[k][round(now[1] * d, 1)] += 1
    old = None if talk else now
    e.step((['A'] if n % 16 < 3 else []) if talk else (['RIGHT'] if n % 480 < 240 else ['LEFT'])); f += 1
for k in KIND.values(): print(k, '加速 px/f²（押す向きが正）', acc[k].most_common(6), '速さの上位', sorted(top[k].items())[-6:])
