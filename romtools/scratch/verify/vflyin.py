# ヴァルケン場面 11 の飛ぶボスの出入り（$82:CE10・$82:CE2B・$82:D045）と、ステージ3 の入口の扉（$82:BE43・$82:BE80）を実機で見る（検証 445 章）
#  入：st_sc11_play のボスの処理を CE10、数え ＋34 を 2 に書きかえる。落：耐久 −1。扉：st_s3_dome2 の BE43 の耐久を −1
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); D = 'assets/original/romdata/states/'
def mem(): return bytes(e.ram()[0x7E0000])
def w(a, v): e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
W = lambda m, a: struct.unpack_from('<H', m, a)[0]; S16 = lambda m, a: struct.unpack_from('<h', m, a)[0]; L = lambda m, a: struct.unpack_from('<i', m, a)[0] / 65536
def find(m, hs): return next((s for s in range(0x1578, 0x17BC, 0x3A) if W(m, s) in hs), None)
def run(st, hs, setup, n, keep=lambda s: None, every=20, hold=()):
    e.load(open(D + st + '.bin', 'rb').read()); [e.step([]) for _ in range(3)]; s = find(mem(), hs); setup(s); last = None; hp0 = W(mem(), 0x14D4)
    for f in range(n):
        w(0x14D4, hp0); keep(s); e.step(list(hold)); m = mem(); h = W(m, s)
        if h != last or f % every == 0: print(st, 'f%d' % f, '%04X' % h, '画面', S16(m, s + 0x22), S16(m, s + 0x26), '速さ', round(L(m, s + 0x18), 2), round(L(m, s + 0x1C), 2), '画面の上端', S16(m, 0x19CE), '向き', W(m, s + 0xE), '218', hex(W(m, 0x218)), '自機', S16(m, 0x14EC), S16(m, 0x14F0))
        if h == 0: break
        last = h
B = (0xCE58, 0xCF7F)
print('== 出てくる'); run('st_sc11_play', B, lambda s: (w(s, 0xCE10), w(s + 0x34, 2), w(s + 0x26, 400)), 260)
for st in ('st_sc11_play', 'st_sc11_guns_shot'): print('== 落ちる'); run(st, B, lambda s: w(s + 0xA, 0xFFFF), 400, every=15)
print('== 扉'); run('st_s3_dome2', (0xBE43,), lambda s: w(s + 0xA, 0xFFFF), 60, every=10)
print('== 扉に触れる（自機を扉へ歩かせる）'); run('st_s3_dome2', (0xBE43,), lambda s: w(s + 0xA, 0xFFFF), 240, every=15, hold=('RIGHT',))
print('== 左向き（＋0E を 0）で落ちる'); run('st_sc11_guns_shot', B, lambda s: (w(s + 0xA, 0xFFFF), w(s + 0xE, 0)), 400, keep=lambda s: None, every=60)
print('== 扉を壊したあと（会話 8E09 は A を何度か押して閉じ、そのあと hold だけを押す）。1FE：次の場面の番号の欄')
for hold in ([], ['LEFT'], ['RIGHT']):
    e.load(open(D + 'st_s3_dome2.bin', 'rb').read()); [e.step([]) for _ in range(3)]; s = find(mem(), (0xBE43,)); w(s + 0xA, 0xFFFF); x0 = S16(mem(), 0x14EC); moved = None
    for f in range(900):
        w(0x14D4, 400); e.step((['A'] if f % 16 < 3 else []) if moved is None else hold); m = mem()
        if moved is None and S16(m, 0x14EC) != x0: moved = f; print('押す', hold, '自機が動きだした f', f)
        if W(m, 0x1FE): print('  場面が替わる f', f, '扉', S16(m, s + 0x22), S16(m, s + 0x26), '自機', S16(m, 0x14EC), S16(m, 0x14F0)); break
        if f % 60 == 0: print('  f', f, '自機', S16(m, 0x14EC), S16(m, 0x14F0), '速さ', round(L(m, 0x14E2), 2), '画面の上端', W(m, 0x19CE))
print('== 天井から落ちる物（$82:BEB8）：自機を横 dx・縦 dy に置いた時、始まるか')
for dx, dy in ((0, 60), (0, -60), (23, 60), (24, 60), (-23, -60), (-24, -60)):
    e.load(open(D + 'st_s3_k44.bin', 'rb').read()); [e.step([]) for _ in range(3)]; s = find(mem(), (0xBEB8,)); seq = []
    for f in range(60):
        m = mem(); h = '%04X' % W(m, s)
        if not seq or seq[-1][1] != h: seq.append((f, h))
        w(0x14EC, S16(m, s + 0x22) + dx); w(0x14F0, S16(m, s + 0x26) + dy); w(0x14D4, 400); e.step([])
    print((dx, dy), seq)
