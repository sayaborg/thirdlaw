import sys,struct,json,numpy as np
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
from PIL import Image, ImageDraw
m=int(sys.argv[1]); x0=int(sys.argv[2]); x1=int(sys.argv[3]); YE=sys.argv[4]; tag=sys.argv[7] if len(sys.argv)>7 else ''; spd=float(sys.argv[5]); every=int(sys.argv[6]) if len(sys.argv)>6 else 40
P=json.load(open('/home/claude/thirdlaw/assets/original/romdata/leynos2/place.json'))[str(m)]
hs=sorted((int(h,16),i) for i,h in enumerate(P['handlers']) if i>=8 and h!='6034FB8')
def typ(a):
    t=None
    for h,i in hs:
        if h<=a: t=i
    return t if 0x060A0000<=a<0x060B0000 else None
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_begin_m%d.st'%m,'rb').read()); e.run(1)
H=0x100000; ims=[]; cur={}; f=open('/tmp/l2s/fly%d%s.log'%(m,tag),'w')
def ram(): return np.frombuffer(e.ram(),dtype='<u2').astype('>u2').tobytes()
def w(r,a): return struct.unpack('>H',r[H+a:H+a+2])[0]
x=float(x0); t=0; y=0
for k in range(200): e.step(['B'] if k%20<4 else [])
while x<x1 and t<40000:
    y=int(eval(YE))
    xi=int(x*16)&0xFFFF; yi=(y*16)&0xFFFF
    X=int(x*16); Y=y*16
    for a,v in ((0x060189FC,X),(0x06018A00,Y)):
        e.poke8(a,(v>>24)&255); e.poke8(a+1,(v>>16)&255); e.poke8(a+2,(v>>8)&255); e.poke8(a+3,v&255)
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    e.step(['B'] if t%40<3 else []); x+=spd; t+=1
    if t%2==0:
        r=ram()
        for i in range(257):
            a=0x18824+i*120; p,sb=struct.unpack('>II',r[H+a:H+a+8]); ty=typ(p) or typ(sb)
            if ty is not None:
                if i not in cur:
                    cur[i]=dict(t=t,i=i,ty=ty,p='%X'%p,sb='%X'%sb,sx=int(x),wx=int(x)+(w(r,a+0x20)-0x4000)//16,wy=y+(w(r,a+0x22)-0x4000)//16,hp=[w(r,a+0x1C)],par=w(r,a+0x10))
                c=cur[i]; hp=w(r,a+0x1C)
                if hp!=c['hp'][-1] and len(c['hp'])<12: c['hp'].append(hp)
            elif i in cur:
                c=cur.pop(i); c['life']=t-c['t']; f.write(json.dumps(c)+'\n')
    if t%every==0:
        im=e.img().resize((330,240)); ImageDraw.Draw(im).text((4,226),'x%d t%d'%(x,t),fill=(255,255,0)); ims.append(im)
for c in cur.values(): c['life']=-1; f.write(json.dumps(c)+'\n')
f.close()
c=8; ims=ims[:160]; o=Image.new('RGB',(330*c,240*((len(ims)+c-1)//c))); [o.paste(s,(330*(i%c),240*(i//c))) for i,s in enumerate(ims)]; o.save('/tmp/l2s/fly%d%s.png'%(m,tag))
print('done',t)
