# レイノス：地図のますのうち「物の手前に出る印」（名前の表の優先の印）の付いた物を ROM の表で数え、画面の物（スプライト）の優先の印も数える（検証 411 章）
#  画面の部品の決まり：奥から B 面 → A 面 → 物 → 印つきの B 面 → 印つきの A 面 → 印つきの物
# 使い方：python3 -W ignore romtools/scratch/verify/lyprimap.py 場面=状態[,…]
import sys, collections; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
from leynos_watch import emu, mem, D
from mdgfx import parse, tile, w16 as v16, sprites
import leynos_maps_all as MA
e = emu()
for one in sys.argv[1].split(','):
    k, st = one.split('='); e.load(open(D + st + '.bin', 'rb').read()); e.run(3); P = parse(e.save()); full = {}
    def pic(t):
        if t not in full: full[t] = bool(tile(P, t, True).any())
        return full[t]
    sp = collections.Counter(s['pri'] for s in sprites(P, True) if -32 < s['x'] < 320 and -32 < s['y'] < 224); out = {}
    for nm, base in (('A', (P['reg'][2] & 0x38) << 10), ('B', (P['reg'][4] & 7) << 13)):
        c = collections.Counter(); [c.update([(w >> 15, pic(w & 0x7FF))]) for w in (v16(P, base + 2 * i, True) for i in range(64 * 64))]; out[nm] = {'印つき・絵あり': c[1, True], '印つき・空': c[1, False], '印なし・絵あり': c[0, True]}
    line = [k, st, '物の優先', dict(sp), '面', out]
    if k in MA.HDR:
        M = MA.stage_map(*MA.HDR[k]); B = M['addr']['blocks']; cells = [(r, c) for r in range(M['rows']) for c in range(M['cols']) if M['block'][r][c] and any(MA.W(B + M['block'][r][c] * 8 + 2 * i) & 0x8000 and pic(MA.W(B + M['block'][r][c] * 8 + 2 * i) & 0x7FF) for i in range(4))]
        line += ['地図の手前のます', len(cells), '／', sum(1 for r in M['block'] for b in r if b), '横', sorted({c * 16 // 256 * 256 for _, c in cells})[:16], '縦', sorted({r * 16 // 64 * 64 for r, _ in cells})[:12]]
    print(*line)
