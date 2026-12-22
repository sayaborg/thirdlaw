# レイノス2：任務 2 の落石（$060A9838）のはね返りを実機で見て、地形の角 r1 を絶対値で使うか・横の速さが必ず左向きの |横| になるか・縦が 1/16 減るかを確かめる（検証 376 章）
# 使い方：python3 romtools/scratch/verify/l2rockbounce.py 状態 f 数 [入れる横の速さ(1/16 px)]（入れるときは、はね返る前の岩の横の速さを毎 f この値にする）
import sys,math; sys.path[:0]=['romtools']
from saturn_emu import Sat
st,N=sys.argv[1],int(sys.argv[2]); VX=int(sys.argv[3]) if len(sys.argv)>3 else None
T=0x06018824; e=Sat(); e.run(2); e.load(open(f'/home/claude/rom/saturn_save/{st}.st','rb').read()); e.run(1)
P32=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); S=lambda v:v-65536 if v&0x8000 else v
def pk(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
def terr(x,y):   # $06030064 と同じ計算。x・y は 1/16 px（画面の中の座標）
    X=((x+P32(0x060189FC))&0xffffffff)>>4; Y=((y+P32(0x06018A00))&0xffffffff)>>4
    t=0x060FB800+(((Y<<4)&0x3F00)|((X>>3)&0xFE)); a=e.peek8(t); k=e.peek8(t+1)
    if k&128: return None
    yy=Y&15; xx=X&15
    if a&64: yy=15-yy
    if a&32: xx=15-xx
    v=e.peekL8(0x002D1000+((a&31)<<8)+yy*16+xx)
    if v==0: return None
    r=((v-1)&255)*2; return -r if (a&96) in(32,64) else r
H=[384,160,160,160,160,128,96,96]; n=0; ok=[0,0]; ex=[]
prev={}
for f in range(N):
    pk(0x060189A8,3000); cur={}
    for k in range(20,250):
        o=T+120*k
        if P32(o)==0x060A9838 and P32(o+4)==0x060A9668:
            if VX is not None: pk(o+0x10,VX&65535)
            cur[k]=(S(e.peek16(o+0x10)),S(e.peek16(o+0x12)),S(e.peek16(o+0x20)),S(e.peek16(o+0x22)),e.peek16(o-36+16)&7)
    cam=(P32(0x060189FC),P32(0x06018A00)); e.run(1)
    for k,(vx,vy,x,y,sz) in cur.items():
        o=T+120*k
        if P32(o)!=0x060A9838: continue
        nx,ny=S(e.peek16(o+0x10)),S(e.peek16(o+0x12)); v2=min(96,vy+3)
        if (nx,ny)==(vx,vy) or ny==v2: continue   # はね返らない f・処理落ち
        X,Y=S(e.peek16(o+0x20)),S(e.peek16(o+0x22)); a=terr(X,Y+H[sz])
        if a is None: continue
        res=[]
        for j,A in enumerate((abs(a),a)):
            th=A*2*math.pi/1024; c,s=math.cos(th),math.sin(th); best=None
            for sg in(1,-1):
                rx=vx*c-sg*(-v2)*s; ry=sg*vx*s+(-v2)*c
                px=-max(abs(rx),15); py=-abs(ry+1); d=max(abs(px-nx),abs(py-ny)); best=min(best or (9e9,),(d,sg,round(rx,1),round(ry,1)))
            res.append(best)
        n+=1; ex.append((f,k,sz,'角',a,'前',(vx,v2),'後',(nx,ny),'絶対値',res[0],'符号つき',res[1],'地図 px',((X+cam[0]&0xffffffff)>>4,(Y+cam[1]&0xffffffff)>>4)))
import collections
A=collections.defaultdict(lambda:[0,0,0,0])   # 角 → [数, 絶対値の式に合う, 符号つきの式に合う, 右向きが左へ返った（|回した横|＞15/16）]
for q in ex:
    r=A[q[4]]; r[0]+=1; r[1]+=q[10][0]<=1.01; r[2]+=q[12][0]<=1.01; r[3]+=q[10][2]>15
print(st,'入れた横',VX,'はね返り',n)
for a in sorted(A): print('  角 %d/1024'%a,A[a])
print('  絶対値の式に 1/16 より大きく合わない例'); print(*[q for q in ex if q[10][0]>1.01][:5],sep='\n')
print('  右向きが返った例'); print(*[q for q in ex if q[10][2]>15 and abs(q[4])!=256][:6],sep='\n')
P=collections.defaultdict(list)
for q in ex: P[q[1]].append((q[0],q[14],q[4]))
print('  岩ごと（f・地図の位置・角）'); [print('   枠',k,*v[:14]) for k,v in P.items()]
