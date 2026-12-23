# レイノス2 任務 3：相手を倒してから次の相手が出るまでを、耐久 1/3 の会話（4）がもう出たあとと、まだの時で比べる（検証 515 章。292 の測り直し）
# 使い方：python3 romtools/scratch/verify/l2duelend.py 倒す前の耐久（3000：会話 4 を先に済ませる。9000：済ませない）
import sys, gzip; sys.path[:0] = ['romtools']
import saturn_emu as S
pre = int(sys.argv[1]); q = S.Sat(); q.run(2); q.load(gzip.open('assets/original/romdata/states/leynos2/l2_go_m3.st.gz').read()); q.run(1)
r32 = lambda a: q.peek16(a) << 16 | q.peek16(a + 2)
def P16(a, v): q.poke8(a, v >> 8 & 255); q.poke8(a + 1, v & 255)
O = 0x06018800 + 120 * 112; last = None
for f in range(1700):
    P16(0x060189A8, 700)
    if f == 60: P16(O + 64, pre)
    if f == 400: P16(O + 64, 0)
    q.step(['A'] if f % 40 < 2 else [])
    now = (q.peek8(0x06018A58), '%X' % r32(O + 40), '%X' % r32(0x0601FDA8 + 16))
    if now != last and f > 390: print(f - 400, '会話 %d 物 112 の処理 %s 段 %s 任務の f %d 耐久 %d' % (*now, q.peek16(0x0601FDA8), q.peek16(O + 64)))
    last = now
