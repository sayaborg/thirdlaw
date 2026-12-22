# レイノス：自機の武器 1 つを撃ち、弾（枠 $ACC0〜$AE4C の 10 個）の始まり・終わりと、的（敵の枠）の耐久の減りを測る（検証 321 章）。
# 使い方：python3 romtools/scratch/verify/lyweapon.py 品 f 数 [横,縦のずれ／- 的を置く所。自機からの px] [照準 ＋$1A（16 進）／-] [押す f] [途中も書く間の f／-] [状態] [2 つ目の的 横,縦／-]
#  的は敵の枠の先頭 $B3A0 に、当たりの箱 6 番（24×24）・動かない処理（rts だけの番地）で置く。耐久は 100 に戻し続ける（1 バイト）。ほかの敵は毎 f 消す。
import sys, os
sys.path.insert(0, 'romtools')
from leynos_watch import emu, mem, w16, s32, D
A = sys.argv + ['-'] * 8; I, N = int(A[1]), int(A[2]); xy = lambda s: [int(v) for v in s.split(',')] if s != '-' else None
T = [t for t in (xy(A[3]), xy(A[8])) if t]; aim = int(A[4], 16) if A[4] != '-' else None; on = int(A[5]) if A[5] != '-' else N; ev = int(A[6]) if A[6] != '-' else 0
e = emu(); e.load(open(D + (A[7] if A[7] != '-' else 'st_stage2_play') + '.bin', 'rb').read()); e.run(1)
put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>i2', v - 65536 if v > 32767 else v); byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
S = 0xB030; EN = list(range(0xB3A0, 0xB558, 0x2C)); s16 = lambda v: v - 65536 if v > 32767 else v; ammo = int(os.environ.get('AMMO', '99'), 16); keep = 'AMMO' not in os.environ   # 弾の数（BCD）。環境変数 AMMO を渡すと、その数から始めて減るままにする
def hold(m, first=False):
    byte(S + 0x14, 16); put(0xD056, I); put(0x8096, 0)
    if keep or first: put(0xD09A, ammo)
    if 'LEFT' in os.environ: put(S + 6, 0)   # 環境変数 LEFT：左を向かせる
    if aim is not None: put(S + 0x1A, aim)
    for i, a in enumerate(EN):
        if i < len(T):
            for o in range(0, 0x2C, 2): put(a + o, 0)
            put(a, RTS); put(a + 8, w16(m, S + 8) + T[i][1]); put(a + 0xC, w16(m, S + 0xC) + T[i][0]); byte(a + 0x10, 6); byte(a + 0x14, 100)
        else: put(a, 0)
RTS = 0x6F82   # rts だけの番地
for f in range(90): hold(mem(e), True); e.step([])
m = mem(e); print('品', I, '自機の画面', s16(w16(m, S + 0xC)), s16(w16(m, S + 8)), '向き', w16(m, S + 6), '照準 %04X' % w16(m, S + 0x1A)); p = {}; tot = [0, 0]
for f in range(N):
    hold(m); e.step(['A'] if f < on else []); m = mem(e); c = {}
    for a in range(0xA950, 0xB030, 0x2C):
        h = w16(m, a)
        if h and (a >= 0xACC0 and a < 0xAE78 or h in (0x7A30, 0x7A24, 0x7A1A, 0x7364)): c[a] = (h, s16(w16(m, a + 0xC)) - s16(w16(m, S + 0xC)), s16(w16(m, a + 8)) - s16(w16(m, S + 8)), s32(m, a + 0x1E), s32(m, a + 0x22), int(m[a + 0x13]))
    for a in c:
        if a not in p or p[a][0] != c[a][0]: print('f%d 出 %X 処理 %04X 位置 %d,%d 速さ %.3f,%.3f 威力 %d' % ((f, a) + c[a]))
        elif ev and f % ev == 0: print('f%d   %X 位置 %d,%d 速さ %.3f,%.3f' % ((f, a) + c[a][1:5]))
    for a in p:
        if a not in c: print('f%d   消 %X %04X 最後 %d,%d' % (f, a, *p[a][:3]))
    for i in range(len(T)):
        d = 100 - int(m[EN[i] + 0x14])
        if d: tot[i] += d; print('f%d      的%d 耐久 −%d' % (f, i + 1, d))
    p = c
print('合計', tot[:len(T)], '弾の数', '%X' % w16(m, 0xD09A))
