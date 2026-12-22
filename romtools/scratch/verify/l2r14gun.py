# レイノス2：小さい敵 R14（$060A013C）の銃を実機で見る（検証 378 章）。撃った物の向き・速さ・出た所・当たりと爆発の威力を、その f の腕の向き（r11＋12）と自機への向き（r10＋20）に並べる。
# 使い方：python3 romtools/scratch/verify/l2r14gun.py 状態 f 数 型（−1 はそのまま。0〜3 は始めの処理をその型でもう一度通す）[難しさ]
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
st,N,ty=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); T=0x06018824; e=Sat(); e.run(2); e.load(open(f'/home/claude/rom/saturn_save/{st}.st','rb').read()); e.run(1)
P32=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); S=lambda v:v-65536 if v&0x8000 else v; D=lambda a:((S(a)+512)%1024)-512
if ty>=0:
    for k in range(40,240):
        o=T+120*k
        if P32(o+4)==0x060A0234:
            e.poke8(o-36+16,0); e.poke8(o-36+17,ty)
            for i,b in enumerate((0x06,0x0A,0x01,0x3C)): e.poke8(o+4+i,b)
old={}; n=0; lag=collections.Counter(); face={}
print(st,'難しさ',e.peekL8(0x002FFC00))
for f in range(N):
    e.poke8(0x060189A8,0x0B); e.poke8(0x060189A9,0xB8); e.step([])
    g=[(T+120*k) for k in range(40,240) if P32(T+120*k+4)==0x060A0234]
    for o in g: lag[min(300,abs(D(e.peek16(o+0x14)-e.peek16(o-36+20))))//10*10]+=1
    for k in range(40,240):
        o=T+120*k; p=P32(o+4); q=old.get(k); old[k]=p
        hit=p in(0x06035374,0x06035380) and q not in(0x06035374,0x06035380) or p==0x06036528 and q!=0x06036528
        if not hit or not g: continue
        x,y=S(e.peek16(o+0x20)),S(e.peek16(o+0x22)); b=min(g,key=lambda a:abs(S(e.peek16(a+0x20))-x)+abs(S(e.peek16(a+0x22))-y)); bx,by=S(e.peek16(b+0x20)),S(e.peek16(b+0x22))
        if abs(bx-x)+abs(by-y)>1600: continue
        n+=1
        if n<=40: print(' f',f,'誘導弾' if p==0x06036528 else '弾 記録 %08X'%P32(o),'型',e.peek8(b-36+2),'顔',e.peek8(b+0xE)&1,'向き',D(e.peek16(o+0x14)),'腕',D(e.peek16(b+0x14)),'自機へ',D(e.peek16(b-36+20)),'速さ',S(e.peek16(o+0x10)),S(e.peek16(o+0x12)),'出た所',round((x-bx)/16,1),round((y-by)/16,1),'当たり',e.peek16(o-36+16),'曲がる間',S(e.peek16(o-36+18)),'爆発',e.peek16(o-36+26))
print('撃った物',n,'腕と自機への向きの差（10 きざみ）',sorted(lag.items())[:12],'…計',sum(lag.values()))
