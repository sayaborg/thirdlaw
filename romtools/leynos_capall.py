# レイノス（MD）：2〜8 面目を自動で進めながら、出てきた物体（処理の番地ごと）の絵を取りこむ。出力は assets/original/sprites/leynos/byhandler/（原作の絵）。
import sys, os, json
from lspr import *          # grab(), draw()（lu の e を使う）
import lu, stages
from stages import *
stages.E_=lu.e; e=lu.e
OUT='/home/claude/thirdlaw/assets/original/sprites/leynos/byhandler'; os.makedirs(OUT,exist_ok=True)
def crop(x,y,W=112,H=96):
    m2,P,sp,pal=grab(); img=np.zeros((H,W,4),np.uint8); ox,oy=x-W//2,y-H//2; n=0
    for s in reversed(sp):
        if s['x']+s['w']*8<ox or s['x']>ox+W or s['y']+s['h']*8<oy or s['y']>oy+H: continue
        draw(P,pal,s,img,ox,oy); n+=1
    return img if n else None
def run(n, start=None, maxf=9000, keys=('RIGHT',), tag=None, per=2, kill=()):
    tag=tag or str(n+1)
    if start: e.load(open(start,'rb').read()); e.run(1)
    else:
        jump(n)
        for k in range(900): e.step(['C'] if k%30<3 else [])
    got={}; last={}; index=[]; shots=[]; f=0
    while f<maxf:
        m=mem(e); task=w16(m,0x8000)<<16|w16(m,0x8002)
        if task==0x12872: e.step(['START'] if f%60<3 else []); f+=1; continue
        e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
        k=list(keys)
        if f%90<25: k.append('B')
        if f%8<4: k.append('A')
        if f%45<2: k.append('C')
        e.step(k); f+=1
        if f%3 or task not in MAIN: continue
        for a in list(range(0xB05C,0xB1E8,0x2C))+list(range(0xB3A0,0xB558,0x2C)):
            h=w16(m,a)
            if not h: continue
            if h in kill and int(m[a+0x14])<128 and got.get(h,0)>=per: e.data.memory.assign(0xFF0000+a+0x14,'|u1',0xFF)
            x=w16(m,a+0xC); y=w16(m,a+8); x=x-65536 if x>32767 else x; y=y-65536 if y>32767 else y
            if not (40<x<280 and 30<y<150) or got.get(h,0)>=per or f-last.get(h,-99)<40: continue
            img=crop(x,y)
            if img is None: continue
            i=got.get(h,0); Image.fromarray(img).save('%s/s%s_%04X_%d.png'%(OUT,tag,h,i)); got[h]=i+1; last[h]=f
            index.append(dict(scene=tag,handler='%04X'%h,i=i,frame=f,side='ally' if a<0xB1E8 else 'enemy',x=x,y=y,cx=56,cy=48,face=w16(m,a+6),hp=int(np.int8(m[a+0x14])),pilot=int(m[a+0x15]),cam=[w16(m,0xF096),w16(m,0xF098)]))
            if i==0: shots.append((h,e.img()))
    return index,shots
if __name__=='__main__':
    allidx=[]; 
    plan=[(1,None,9000,('RIGHT',),'2',()),(2,None,6000,(),'3',()),(3,None,2000,('RIGHT',),'4a',()),(3,'st_auto4_EAB2.bin',4000,('RIGHT',),'4b',()),(3,'st_scene4c.bin',3000,('DOWN',),'4c',()),
          (4,None,10500,('RIGHT',),'5',()),(5,None,3500,('RIGHT',),'6a',()),(5,'st_scene6b.bin',6000,('RIGHT',),'6b',()),(5,'st_scene6c.bin',5000,('RIGHT',),'6c',()),
          (6,None,1500,('RIGHT',),'7a',()),(6,'st_s7_last.bin',3300,('RIGHT',),'7in',()),(6,'st_scene7b.bin',1500,(),'7b',()),(7,None,4200,('RIGHT',),'8a',()),(7,'st_auto8_EB2A.bin',5200,('RIGHT',),'8b',()),(7,'st_scene8c.bin',5000,('RIGHT',),'8c',())]
    sel=sys.argv[1:] 
    for n,st,mf,keys,tag,kill in plan:
        if sel and tag not in sel: continue
        idx,shots=run(n,st,mf,keys,tag,2,kill); allidx+=idx
        print(tag,'取れた物体:',' '.join(sorted({q['handler'] for q in idx})),flush=True)
        if shots: sheet([s for h,s in shots][:18],6,'/tmp/view/cap_%s.png'%tag,0.5)
    ip=OUT+'/index.json'; old=json.load(open(ip)) if os.path.exists(ip) else []
    tags={q['scene'] for q in allidx}; json.dump([q for q in old if q['scene'] not in tags]+allidx,open(ip,'w'))
