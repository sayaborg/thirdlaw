# レイノス2：物を倒した・得点が貯まった・味方がいなくなった時の会話を実機で見る（検証 515 章）。会話の番号 $06018A58 を毎 f 見る
# 物は 120 バイトの枠（$06018800 から。敵は 81〜112、味方 12〜18）。＋0 からの組の ＋40 が処理、＋2 が添え値、耐久は ＋64
# 使い方：python3 romtools/scratch/verify/l2forcetalk.py 状態 list ｜ hp:物の番号[,…] ｜ clear:12-18 ｜ pts:値   [f の数]
import sys, gzip, ctypes as C; sys.path[:0] = ['romtools']
import saturn_emu as S
st, what = sys.argv[1:3]; N = int((sys.argv + ['900'])[3])
q = S.Sat(); q.run(2); q.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()); q.run(1)
def r32(a): return q.peek16(a) << 16 | q.peek16(a + 2)
def P16(a, v): q.poke8(a, v >> 8 & 255); q.poke8(a + 1, v & 255)
def low(a, v):   # $002xxxxx へ 2 バイト
    p = q.L.retro_get_memory_data(2)
    for i, b in enumerate((v >> 8 & 255, v & 255)): C.memmove(p + ((a + i - 0x200000) ^ 1), bytes([b]), 1)
def objs(a=9, b=113): return [(n, 0x06018800 + 120 * n) for n in range(a, b) if r32(0x06018800 + 120 * n + 40)]
def show(): return ['%d:%X(%d) 耐久%d' % (n, r32(o + 40), q.peek8(o + 2), q.peek16(o + 64)) for n, o in objs()]
if what == 'list': q.step([]); print(show()); sys.exit()
k, v = what.split(':'); last = q.peek8(0x06018A58); out = []; done = None
for f in range(N):
    P16(0x060189A8, 700)   # 自機は倒れない
    if f >= 60 and done is None:
        if k == 'hp':
            hit = [o for n, o in objs() if str(n) in v.split(',')]
            for o in hit: P16(o + 64, 0)
            if hit: done = f
        elif k == 'clear':
            a, b = map(int, v.split('-')); [q.poke8(0x06018800 + 120 * n + 40 + i, 0) for n in range(a, b + 1) for i in range(4)]; done = f
        elif k == 'pts': low(0x2FFC46, int(v)); done = f
    q.step(['A'] if f % 40 < 2 else []); t = q.peek8(0x06018A58)
    if t != last: out.append((f, t)); last = t
print(st, what, '書いた f', done, '会話［f, 番号］', out)
