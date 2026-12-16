# Leynos2: independent watcher. Objects 0..112 keyed by move handler (+04). HP (+1C) at birth/max, |dx|,|dy| per frame from positions (+20,+22 in 1/16 px).
# Enemy bullets: objects 113..299 with +04 in (06035374,06035380); record (+0) and speed over 8 frames; nearest parent; gaps per parent.
import sys,collections,math; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
N=int(sys.argv[2]); pat=[[x for x in k.split('+') if x] for k in sys.argv[3].split(',')] if len(sys.argv)>3 else [[]]
def mem():
    b=bytearray(e.ram()[0x100000:0x100000+0x40000]); b[0::2],b[1::2]=b[1::2],b[0::2]; return bytes(b)
import struct
def L(m,a): return struct.unpack_from('>I',m,a-0x06000000)[0]
def S(m,a): return struct.unpack_from('>h',m,a-0x06000000)[0]
H=collections.defaultdict(lambda:{'n':0,'hp':collections.Counter(),'vx':collections.Counter(),'vy':collections.Counter(),'gaps':collections.Counter(),'shots':collections.Counter()})
B=collections.defaultdict(lambda:{'sp':collections.Counter(),'par':collections.Counter()})
live={}; blive={}; last={}
for f in range(N):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step(pat[(f//30)%len(pat)]); m=mem()
    cur={}
    for n in range(0,113):
        a=OT+120*n; mv=L(m,a+4)
        if mv==0 or not (0x060A0000<=mv<0x060B0000): continue
        x,y=S(m,a+0x20)/16,S(m,a+0x22)/16; cur[n]=(mv,x,y)
        o=live.get(n)
        if o is None or o[0]!=mv: H[mv]['n']+=1; H[mv]['hp'][S(m,a+0x1C)]+=1
        else:
            dx,dy=x-o[1],y-o[2]
            if abs(dx)<30 and abs(dy)<30: H[mv]['vx'][round(abs(dx),3)]+=1; H[mv]['vy'][round(dy,3)]+=1
    live=cur
    bc={}
    for k in range(113,300):
        b=OT+120*k; mv=L(m,b+4)
        if mv not in (0x06035374,0x06035380): continue
        rec=L(m,b); x,y=S(m,b+0x20)/16,S(m,b+0x22)/16; bc[k]=(rec,x,y)
        o=blive.get(k)
        if o is None or o['rec']!=rec:
            par=min(cur,key=lambda n:(cur[n][1]-x)**2+(cur[n][2]-y)**2) if cur else None
            d=math.hypot(cur[par][1]-x,cur[par][2]-y) if par is not None else 999
            pmv=cur[par][0] if par is not None and d<80 else None
            blive[k]={'rec':rec,'tr':[(x,y)],'par':pmv}
            if pmv:
                key=(par,pmv,rec)
                if key in last and f-last[key]>1: H[pmv]['gaps'][('%08X'%rec,f-last[key])]+=1
                if key not in last or f-last[key]>1: H[pmv]['shots']['%08X'%rec]+=1
                last[key]=f
        else:
            o['tr'].append((x,y))
            if len(o['tr'])==10: (ax,ay),(bx,by)=o['tr'][1],o['tr'][9]; B['%08X'%rec]['sp'][round(math.hypot(bx-ax,by-ay)/8,2)]+=1; B['%08X'%rec]['par'][('%08X'%o['par']) if o['par'] else None]+=1
    blive={k:v for k,v in blive.items() if k in bc}
for mv,d in sorted(H.items()):
    big=sorted([(v,c) for v,c in d['vx'].items() if c>=4 and v>0.05],reverse=True)[:3]
    mvx=[(v,c) for v,c in d['vx'].most_common(8) if v>0.05][:3]
    up=sorted([(v,c) for v,c in d['vy'].items() if c>=2 and v<-0.3])[:2]
    print('%08X n=%d hp=%s |dx|max=%s mv=%s up=%s shots=%s gaps=%s'%(mv,d['n'],d['hp'].most_common(3),big,mvx,up,d['shots'].most_common(3),d['gaps'].most_common(6)))
print('# bullets')
for r,d in sorted(B.items()): print(r,'sp',d['sp'].most_common(4),'par',d['par'].most_common(3))
