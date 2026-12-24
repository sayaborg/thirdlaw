# ヴァルケン：動く物を処理の番地ごとに、位置の差の速さ・枠の速さ（+18 横・+1C 縦、1/65536 px）を測る（検証 629 章）
# 使い方：python3 romtools/scratch/verify/vshotstep.py 状態 [f の数]   自機の耐久は毎 f 満たす。動かずに撃つ。画面の送りは引く
import sys,struct,collections,math,warnings; sys.path[:0]=['romtools']; warnings.filterwarnings('ignore')
from emu import Emu
st=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 1200
e=Emu('v'); e.load(open('assets/original/romdata/states/'+st+'.bin','rb').read()); s16=lambda v:v-65536 if v>32767 else v
out=collections.defaultdict(list); prev={}; run=0; c0=None
for f in range(N):
    for a in(0x7E14D4,0x7E14FE): e.data.memory.assign(a,'|u1',0); e.data.memory.assign(a+1,'|u1',1)
    e.step(['Y'] if f%8<4 else ['A'] if f%64==5 else []); r=e.ram()[0x7E0000]; w=lambda a:struct.unpack_from('<H',r,a)[0]; now={}; fr=[]
    run+=w(0x19C2)!=c0; c0=w(0x19C2); x0,y0=s16(w(0x19CC)),s16(w(0x19CE))
    for a in list(range(0x088E,0x107C,0x3A))+list(range(0x112A,0x17BC,0x3A)):
        h=w(a)
        if not h: continue
        p=(s16(w(a+0x22))+w(a+0x20)/65536+x0,s16(w(a+0x26))+w(a+0x24)/65536+y0); v=(s16(w(a+0x1A))+w(a+0x18)/65536,s16(w(a+0x1E))+w(a+0x1C)/65536); now[a]=(h,p,v)
        if a in prev and prev[a][0]==h:
            q=prev[a]; d=(p[0]-q[1][0],p[1]-q[1][1])
            if max(map(abs,d))<40: fr.append((h,d,q[2],v))
    C=collections.Counter((round(d[0]-v[0],1),round(d[1]-v[1],1)) for h,d,q,v in fr); c=C.most_common(1)
    if c and (c[0][1]>1 or c[0][0]==(0,0)):
        for h,d,q,v in fr: out[h].append(((d[0]-c[0][0][0],d[1]-c[0][0][1]),q,v))
    prev=now
for h,L in sorted(out.items()):
    if len(L)<4: continue
    r=lambda k:sorted(k)[len(k)//2]
    d=r([math.hypot(*x[0]) for x in L]); v=r([math.hypot(*x[2]) for x in L]); mis=sum(1 for x in L if min(math.dist(x[0],x[1]),math.dist(x[0],x[2]))>.3)/len(L)
    print('%-14s %04X  n %4d  位置の差 %.2f  枠の速さ %.2f  合わない f %.0f%%'%(st[3:],h,len(L),d,v,mis*100))
print(st,'時計が進んだ f',run)
