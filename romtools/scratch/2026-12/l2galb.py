import sys,struct,json,numpy as np
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
m=int(sys.argv[1])
P=json.load(open('/home/claude/thirdlaw/assets/original/romdata/leynos2/place.json'))[str(m)]
hs=sorted((int(h,16),i) for i,h in enumerate(P['handlers']) if i>=8 and h!='6034FB8')
def typ(a):
    t=None
    for h,i in hs:
        if h<=a: t=i
    return t if 0x060A0000<=a<0x060B0000 else None
e=Sat(); e.run(2); st=open('/home/claude/rom/saturn_save/l2_begin_m%d.st'%m,'rb').read()
H=0x100000
def ram(): return np.frombuffer(e.ram(),dtype='<u2').astype('>u2').tobytes()
def w(r,a): return struct.unpack('>H',r[H+a:H+a+2])[0]
seen={}; ims=[]; info={}
recs=[r for g in P['groups'] for r in g['recs'] if r[0]>0]
for t,c,p,s0,s1,x,y in recs:
    if seen.get(t,0)>=2: continue
    seen[t]=seen.get(t,0)+1
    e.load(st); e.run(1)
    for k in range(120): e.step(['B'] if k%20<4 else [])
    px=x//16-1024-110; py=y//16-1024-45
    # 近づく：遠くから一気に置くとカメラが追いつかないので、少し手前から寄せる
    for k in range(170):
        if k>=70 and k%2==0:
            r=ram()
            for i in range(s0,min(s1,256)+1):
                a=0x18824+i*120; pp,sb=struct.unpack('>II',r[H+a:H+a+8])
                if (typ(pp) or typ(sb))==t:
                    cx=w(r,0x189FE)//16; cy=w(r,0x18A02)//16; rx=(w(r,a+0x20)-0x4000)//16; ry=(w(r,a+0x22)-0x4000)//16
                    if abs(rx)<600 and abs(ry)<400: px=cx+rx-70; py=cy+ry-10
                    break
        qx=px-max(0,(60-k))*8; xi=(qx*16)&0xFFFF; yi=(py*16)&0xFFFF
        e.poke8(0x060189FE,xi>>8); e.poke8(0x060189FF,xi&255); e.poke8(0x06018A02,yi>>8); e.poke8(0x06018A03,yi&255)
        e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.poke8(0x060189C8,0); e.poke8(0x060189C9,0); e.poke8(0x060189CA,0); e.poke8(0x060189CB,0)
        e.step(['B'] if k%20<3 else [])
        if k in (120,169):
            r=ram(); hp=[]
            for i in range(257):
                a=0x18824+i*120; pp,sb=struct.unpack('>II',r[H+a:H+a+8]); ty=typ(pp) or typ(sb)
                if ty==t: hp.append(w(r,a+0x1C))
            im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,226),'M%d type%d p%X @%d,%d hp%s'%(m,t,p,x//16-1024,y//16-1024,sorted(set(hp))[:5]),fill=(255,255,0)); ims.append(im)
            info.setdefault(t,set()).update(hp)
c=4; o=Image.new('RGB',(330*c,240*((len(ims)+c-1)//c))); [o.paste(s,(330*(i%c),240*(i//c))) for i,s in enumerate(ims)]; o.save('/tmp/l2s/galb%d.png'%m)
print('M%d'%m,{k:sorted(v) for k,v in info.items()})
