import sys,struct,json,numpy as np,collections
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
st=sys.argv[1]; m=sys.argv[2]; N=int(sys.argv[3])
P=json.load(open('/home/claude/thirdlaw/assets/original/romdata/leynos2/place.json'))[m]
hl=sorted((int(h,16),i) for i,h in enumerate(P['handlers']) if i>=8 and h!='6034FB8')
def typ(a):
    t=None
    for h,i in hl:
        if h<=a: t=i
    return t if 0x060A0000<=a<0x060B0000 else None
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1)
H=0x100000; prev={}; shots=collections.Counter(); alive=collections.Counter(); gaps=collections.defaultdict(list); last={}
for t in range(N):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    keys=['B'] if t%16<2 else []
    if (t//240)%3==0: keys.append('RIGHT')
    e.step(keys)
    r=np.frombuffer(e.ram(),dtype='<u2').astype('>u2').tobytes()
    en=[]
    for i in range(81,113):
        a=H+0x18824+i*120; p=struct.unpack('>I',r[a:a+4])[0]; ty=typ(p)
        if ty is not None and struct.unpack('>H',r[a+0x1C:a+0x1E])[0]>0:
            en.append((struct.unpack('>hh',r[a+0x20:a+0x24]),ty,i)); alive[ty]+=1
    for i in range(113,257):
        a=H+0x18824+i*120; p=struct.unpack('>I',r[a:a+4])[0]
        if p and prev.get(i,0)==0 and 0x06039000<=p<0x06039400:
            x,y=struct.unpack('>hh',r[a+0x20:a+0x24]); vx,vy=struct.unpack('>hh',r[a+0x10:a+0x14])
            if en:
                d,ty,si=min(((abs(q[0][0]-x)+abs(q[0][1]-y)),q[1],q[2]) for q in en)
                if d<16*60:
                    shots[(ty,'%X'%p,round((vx*vx+vy*vy)**.5/16))]+=1
                    if si in last: gaps[ty].append(t-last[si])
                    last[si]=t
        prev[i]=p
print('生きていた敵（機・フレーム）:',dict(alive))
for (ty,rec,v),n in sorted(shots.items()): print('種類 %d（%s） 弾 %s 速さ %d px/f：%d 発、敵 1 機あたり %.1f 秒に 1 発'%(ty,P['handlers'][ty][3:],rec,v,n,alive[ty]/60/n))
for ty,g in gaps.items(): g=sorted(g); print('種類 %d の続けて撃つ間（フレーム）：最小 %d、中ほど %d、よくある値 %s'%(ty,g[0],g[len(g)//2],collections.Counter(g).most_common(5)))
