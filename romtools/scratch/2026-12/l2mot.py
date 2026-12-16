import sys,struct,json,numpy as np,collections
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
m=int(sys.argv[1]); x0=int(sys.argv[2]); x1=int(sys.argv[3]); YE=sys.argv[4]; spd=float(sys.argv[5])
P=json.load(open('/home/claude/thirdlaw/assets/original/romdata/leynos2/place.json'))[str(m)]
hl=sorted((int(h,16),i) for i,h in enumerate(P['handlers']) if i>=8 and h!='6034FB8')
def typ(a):
    t=None
    for h,i in hl:
        if h<=a: t=i
    return t if 0x060A0000<=a<0x060B0000 else None
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m%d.st'%m,'rb').read()); e.run(1)
H=0x100000; cur={}; done=[]
def ram(): return np.frombuffer(e.ram(),dtype='<u2').astype('>u2').tobytes()
def w(r,a): return struct.unpack('>H',r[H+a:H+a+2])[0]
def s16(v): return v-65536 if v>32767 else v
x=float(x0); t=0
for k in range(200): e.step(['B'] if k%20<4 else [])
while x<x1 and t<60000:
    y=int(eval(YE)); X=int(x*16); Y=y*16
    for a,v in ((0x060189FC,X),(0x06018A00,Y)):
        e.poke8(a,(v>>24)&255); e.poke8(a+1,(v>>16)&255); e.poke8(a+2,(v>>8)&255); e.poke8(a+3,v&255)
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    e.step(['B'] if t%40<3 else []); x+=spd; t+=1
    r=ram()
    for i in range(81,113):
        a=0x18824+i*120; p,sb=struct.unpack('>II',r[H+a:H+a+8])
        if i not in cur:
            if typ(p) is not None: cur[i]=dict(ty=typ(p),t0=t,wx=[],wy=[],vx=[],vy=[],hp=0,st=collections.Counter(),sub=sb)
            continue
        c=cur[i]
        if not (0x060A0000<=p<0x060B0000):
            c['life']=t-c['t0']; done.append(c); del cur[i]; continue
        c['wx'].append(int(x)+(w(r,a+0x20)-0x4000)//16); c['wy'].append(y+(w(r,a+0x22)-0x4000)//16); c['vx'].append(s16(w(r,a+0x10))); c['vy'].append(s16(w(r,a+0x12))); c['hp']=max(c['hp'],w(r,a+0x1C)); c['st'][p]+=1
for c in cur.values(): c['life']=t-c['t0']; done.append(c)
by=collections.defaultdict(list)
for c in done:
    if len(c['wx'])>30: by[c['ty']].append(c)
for ty,v in sorted(by.items()):
    print('M%d type %d (%s) n=%d'%(m,ty,P['handlers'][ty],len(v)))
    for c in v[:4]:
        vx=np.array(c['vx']); vy=np.array(c['vy']); wy=np.array(c['wy']); wx=np.array(c['wx'])
        print('   hp %d life %d |vx| max %d med %d  vy min %d max %d  y range %d..%d  x range %d..%d  states %d  top states %s'%(c['hp'],c['life'],abs(vx).max(),int(np.median(abs(vx))),vy.min(),vy.max(),wy.min(),wy.max(),wx.min(),wx.max(),len(c['st']),[('%X'%k,n) for k,n in c['st'].most_common(4)]))
