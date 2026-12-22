# レイノス2 任務 4：罰点 DP が 6500 をこえている間、大きい車（物 17）の耐久が毎 f 1 減るか（検証 366 章）
# 使い方：python3 romtools/scratch/verify/l2dpcar.py 状態
import sys, ctypes as C; sys.path[:0]=['romtools','romtools/scratch/verify']
import leynos2_weapon_fire as W
e=W.e; st=sys.argv[1]; OT=0x06018824
def low8(a,v): C.memmove(e.L.retro_get_memory_data(2)+((a-0x00200000)^1),bytes([v&255]),1)
r32=lambda a:e.peek16(a)<<16|e.peek16(a+2)
for dp in (None,6400,6500,6501,7000):
    W.load(st); e.run(2); L=e.peekL8; h=[]
    tk=0x06018A58
    for f in range(240):
        if dp is not None: low8(0x2FFC48,dp>>8); low8(0x2FFC49,dp)
        e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step(['A'] if f%16<4 and e.peek16(tk)&1 else [])
        h.append(W.s16(e.peek16(OT+120*17+0x1C)))
    print(st,'DP',dp if dp is not None else 'そのまま %d'%(L(0x2FFC48)<<8|L(0x2FFC49)),'処理 %08X'%r32(OT+120*17+4),'耐久 始め %d 60f %d 120f %d 240f %d'%(h[0],h[60],h[120],h[239]),'会話 %04X'%e.peek16(tk))
