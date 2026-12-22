# レイノス2 任務 2 の門 $060A4190 の銃：難しさ GL ごとの待ち・発数と、撃つ間を測る（検証 331 章）
# 使い方：python3 romtools/scratch/verify/l2gategl.py GL [f の数]   （romtools/scratch/leynos2/gate.py と同じ出し方。GL $002FFC00 を書いてから出す）
import sys,ctypes as C; sys.path[:0]=['romtools']
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824; gl=int(sys.argv[1]); N=int(sys.argv[2]) if len(sys.argv)>2 else 1700
e=Sat(); e.run(2); e.load(open(SAVE+'l2_run_m2_1500.st','rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
def low8(a,v): C.memmove(e.L.retro_get_memory_data(2)+((a-0x00200000)^1),bytes([v&255]),1)
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
def W32(a,v):
    for i in range(4): e.poke8(a+i,(v>>(24-8*i))&255)
print('前の GL',e.peekL8(0x002FFC00)); low8(0x002FFC00,gl); r1=0x0601ADF8
W32(r1+32,0); W32(r1+44+32,0); W16(r1+44+24,0x4000+800*16); W16(r1+44+26,0x4000-40*16); W16(r1+16,1); W32(r1+40,0x060A4190); e.step([])
g=None; last=None; t=0
for f in range(N):
    low8(0x002FFC00,gl); W16(OT+360+0x1C,700); e.run(1)
    if g is None:
        c=[n for n in range(81,113) if 0x060A4190<=L(OT+120*n+4)<0x060A4700]
        if not c: continue
        g=c[0]; b=OT+g*120-36; print('門は物',g,'待ち r10+18',e.peek16(b+18),'r10+0',e.peek8(b),'r10+1',e.peek8(b+1),'GL',e.peekL8(0x002FFC00))
    k=L(OT+g*120)
    if k!=last: print('f',f,'段 %X'%k,'前の長さ',f-t,'会話 %X'%e.peek16(0x06018A58)); last=k; t=f
