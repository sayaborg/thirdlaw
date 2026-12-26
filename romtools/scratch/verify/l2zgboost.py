# レイノス2 任務 7：下へ引く段 n の中で、上だけ・上＋跳ぶを押した時に上がれるか。引数は気流の段、--axes（無風で縦横の加速と最高速）、または --cooling（加速をやめた直後の熱）。
# 段は gbr＋206・上がり終えた値 gbr＋208 に「段×64」を、保存データの中で 1 度だけ書く（l2energy.off）。位置は 1/16 px、下が＋。熱は gbr＋178。
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import l2energy as G
e = G.e
from rom_paths import SATURN_SAVE
raw = (SATURN_SAVE / 'l2_begin_m7.st').read_bytes(); s16 = lambda a: (e.peek16(a) ^ 0x8000) - 0x8000
def word(s, a): return s[G.off(a)] << 8 | s[G.off(a + 1)]

if sys.argv[1:] == ['--axes']:
    # 気流が始まる前に 12 f 測る。加速は両軸別で、斜めも同じ速さに達する。
    e.load(raw)
    e.run(21)
    start = e.save()
    def position():
        return [(e.peek16(a) << 16 | e.peek16(a + 2)) / 16 for a in (0x060189FC, 0x06018A00)]
    for keys, direction in [(['RIGHT'], (1, 0)), (['LEFT'], (-1, 0)), (['UP'], (0, -1)),
                            (['DOWN'], (0, 1)), (['UP', 'RIGHT'], (1, -1))]:
        for boost, acc, top in [([], 0.375, 4), (['A'], 1.5, 8)]:
            e.load(start)
            last = position()
            for f in range(1, 13):
                e.step(keys + boost)
                pos = position()
                speed = [x - prev for x, prev in zip(pos, last)]
                if speed != [d * min(acc * f, top) for d in direction]:
                    raise ValueError(f'{keys + boost} {f} f 速度 {speed}')
                last = pos
            print('+'.join(keys + boost), '加速', acc, '速度', *speed)
    sys.exit(0)

if sys.argv[1:] == ['--cooling']:
    # 方向だけ残した場合と、方向を離した場合を同じ状態から比べる。
    e.load(raw)
    e.run(20)
    e.run(20, ['RIGHT', 'A'])
    base = e.save()
    for keys in ([], ['A'], ['RIGHT'], ['RIGHT', 'A']):
        e.load(base)
        heat = [word(base, 178)]
        for _ in range(5):
            e.step(keys)
            heat.append(word(e.save(), 178))
        print('+'.join(keys) or '無入力', *heat)
    sys.exit(0)

for n in map(int, sys.argv[1:]):
    for name, k in (('離す', []), ('上', ['UP']), ('上＋跳ぶ', ['UP', 'A']), ('右＋跳ぶ', ['RIGHT', 'A'])):
        # 開始直後は入力を受け付けない。加速50フレームで熱が4000増える時点から測る。
        e.load(raw); e.run(20); s = bytearray(e.save())
        for a in (206, 208):
            s[G.off(a)] = n * 64 >> 8; s[G.off(a + 1)] = n * 64 & 255
        e.load(bytes(s)); e.run(1); h0 = word(e.save(), 178); y = [s16(0x06018A02) / 16]
        for f in range(50): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step(k); y.append(s16(0x06018A02) / 16)
        t = bytes(e.save()); print('段', n, name, '動いた縦', round(y[-1] - y[0]), '縦の速さ', [round(y[i + 5] - y[i], 1) / 5 for i in (0, 10, 20, 30, 45)], '熱', h0, '→', word(t, 178), '段の値', word(t, 206), word(t, 208), flush=True)
if len(sys.argv) == 1:   # 段を書かない時：過熱（状態 gbr＋176 ＝ 3）まで跳ぶ＋方向を押し、そのあと方向だけ・跳ぶ＋方向で動けるか
    e.load(raw); e.run(2); f = 0
    while bytes(e.save())[G.off(176)] != 3 and f < 400: e.step([('RIGHT', 'LEFT')[f // 15 % 2], 'A']); f += 1
    print('過熱になった f', f); e.step([])
    for lab, k in (('離す', []), ('上', ['UP']), ('下', ['DOWN']), ('左', ['LEFT']), ('右', ['RIGHT']), ('右＋跳ぶ', ['RIGHT', 'A']), ('撃つ', ['B'])) * 3:
        x, y = e.peek16(0x060189FC) + 0, s16(0x06018A02); x1 = lambda: (e.peek16(0x060189FC) << 16 | e.peek16(0x060189FE)); x = x1()
        for _ in range(30): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step(k); f += 1
        s = bytes(e.save()); print('f', f, lab, '30 f で 横', round((x1() - x) / 16, 1), '縦', round((s16(0x06018A02) - y) / 16, 1), '熱', word(s, 178), '状態', s[G.off(176)], '止まり %04X' % e.peek16(0x06018A58), flush=True)
