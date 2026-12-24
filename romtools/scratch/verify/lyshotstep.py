# レイノス：動く物を処理の番地ごとに、位置の差の速さ・枠の速さ（+1E 横・+22 縦、1/65536 px）・出ている f を測る（検証 629 章）
# 使い方：python3 romtools/scratch/verify/lyshotstep.py 状態 [f の数]   自機の耐久は毎 f 満たす。動かずに撃つ。画面の送りは引く
import sys,collections,math; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,s16,s32,D
st=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 1200
e=emu(); e.load(open(D+st+'.bin','rb').read()); e.step([])
def W(a,v): e.data.memory.assign(0xFF0000+a,'>u2',v)
out=collections.defaultdict(list); prev={}; c0=None; run=0
for f in range(N):
    W(0xB044,16); e.step(['A'] if f%8<4 else []); m=mem(e); now={}; fr=[]; run+=w16(m,0x8076)!=c0; c0=w16(m,0x8076)
    for a in range(0xA950,0xB710,0x2C):
        h=w16(m,a)
        if not h: continue
        p=(((w16(m,a+0xC)<<16)|w16(m,a+0xE))/65536,((w16(m,a+8)<<16)|w16(m,a+10))/65536); v=tuple(s16(w16(m,a+o))+w16(m,a+o+2)/65536 for o in(0x1E,0x22))
        now[a]=(h,p,v)
        if a in prev and prev[a][0]==h:
            q=prev[a]; d=(p[0]-q[1][0],p[1]-q[1][1])
            if max(map(abs,d))<40: fr.append((h,d,q[2],v))
    # 画面の座標なので、その f の画面の送りを「位置の差 − 枠の速さ」のいちばん多い値とみて引く（2 つ以上の物が一致した f だけ使う）
    C=collections.Counter((round(d[0]-v[0],1),round(d[1]-v[1],1)) for h,d,q,v in fr); c=C.most_common(1)
    if c and (c[0][1]>1 or c[0][0]==(0,0)):
        for h,d,q,v in fr: out[h].append(((d[0]-c[0][0][0],d[1]-c[0][0][1]),q,v))
    prev=now
for h,L in sorted(out.items()):
    if len(L)<4: continue
    r=lambda k:sorted(k)[len(k)//2]
    d=r([math.hypot(*x[0]) for x in L]); v=r([math.hypot(*x[2]) for x in L]); mis=sum(1 for x in L if min(math.dist(x[0],x[1]),math.dist(x[0],x[2]))>.3)/len(L)
    print('%-12s %04X  n %4d  位置の差 %.2f  枠の速さ %.2f  合わない f %.0f%%'%(st[3:],h,len(L),d,v,mis*100))
print(st,'時計が進んだ f',run)
