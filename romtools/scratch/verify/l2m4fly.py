# レイノス2 任務 4 の $060A4190（終わりの 6 つ。試作は戦車）を出して、動きと銃を測る（検証 332 章）
# 使い方：python3 romtools/scratch/verify/l2m4fly.py 任務(4|2) GL [f の数]   （出す頼み $0601ADF8。任務 2 は同じ形の $060A862C）
import sys,ctypes as C; sys.path[:0]=['romtools']
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824; mi,gl=int(sys.argv[1]),int(sys.argv[2]); N=int(sys.argv[3]) if len(sys.argv)>3 else 900
H={4:0x060A4190,2:0x060A862C}[mi]
e=Sat(); e.run(2); e.load(open(SAVE+{4:'l2_run_m4_1500.st',2:'l2_run_m2_1500.st'}[mi],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v&32768 else v
def low8(a,v): C.memmove(e.L.retro_get_memory_data(2)+((a-0x00200000)^1),bytes([v&255]),1)
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
def W32(a,v):
    for i in range(4): e.poke8(a+i,(v>>(24-8*i))&255)
low8(0x002FFC00,gl); r1=0x0601ADF8; P=OT+360
W32(r1+32,0); W32(r1+76,0); W16(r1+68,0x4000+300*16); W16(r1+70,(0x4000-150*16)&65535); W16(r1+16,0); W32(r1+40,H); e.step([])
g=None; last=None; shots=[]; old=set(); xs=[]
for f in range(N):
    low8(0x002FFC00,gl); W16(P+0x1C,700); e.run(1)
    if g is None:
        c=[n for n in range(4,130) if H<=L(OT+120*n+4)<H+0x700]
        if not c: continue
        g=c[-1]; b=OT+g*120-36; print('物',g,'r10+0..2',[e.peek8(b+k) for k in(0,1,2)],'耐久',e.peek16(OT+g*120+0x1C))
    o=OT+g*120; k=L(o); x,y=s16(e.peek16(o+0x20))/16-s16(e.peek16(P+0x20))/16,s16(e.peek16(o+0x22))/16-s16(e.peek16(P+0x22))/16
    if k!=last and len(xs)<14: xs.append((f,'%X'%k,round(x),round(y))); last=k
    w=e.peek16(o-36+18); shots.append(w)
print(xs); r=[i for i in range(1,len(shots)) if shots[i]>shots[i-1]]; print('銃の数え r10+18 が戻った f',r[:14])
