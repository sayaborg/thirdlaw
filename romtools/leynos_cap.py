# レイノス（MD）：1 面目を流して、敵の絵を物体ごとに取り出す。出力は assets/original/sprites/leynos/（原作の絵。外へ出さない）
# 自機の耐久力を毎フレーム書き戻して、撃破されないようにする。物体の処理の番地で種類を見分ける。
import sys, os, json
from leynos_spr import *
import leynos_lu as lu
OUT='/home/claude/thirdlaw/assets/original/sprites/leynos'; os.makedirs(OUT,exist_ok=True)
mem_=e.data.memory
def poke8(a,v): mem_.assign(0xFF0000+(a&0xffff),'|u1',int(v)&0xff)   # 書き込みは番地そのまま（読むときだけ 2 バイトずつ入れ替わっている）
ONLY=sys.argv[3].split(',') if len(sys.argv)>3 else None
KIND={0x4E46:('esuit',16,20),0x4E52:('esuit',16,20),0x4E6A:('esuitB',16,20),0x4E76:('esuitB',16,20),0x576A:('flyer',30,16),0x544E:('walker',30,26),0x5520:('walker',30,26),0x5368:('carrier',70,28),0x5B0E:('ship',90,44),0x4058:('ally',16,20),0x407E:('ally',16,20),0x40EC:('allyDrop',16,24),0x4102:('allyDrop',16,24),0x4EA6:('esuitDrop',16,24),0x4EC8:('esuitDrop',16,24)}
NEED=int(sys.argv[1]) if len(sys.argv)>1 else 8; FR=int(sys.argv[2]) if len(sys.argv)>2 else 11000
e.load(open('st_boot_22.bin','rb').read()); got={}; last={}; index=[]
for f in range(FR):
    e.step(['C'] if f%40<3 else []); poke8(0xB044,16)   # C を時々押して会話を進める
    if f%3: continue
    m=mem()
    for k in range(80):
        a=0xa950+k*0x2c; h=lu.w16(m,a)
        if h not in KIND or (ONLY and KIND[h][0] not in ONLY): continue
        name,hw,hh=KIND[h]; x=lu.s16(lu.w16(m,a+0xc)); y=lu.s16(lu.w16(m,a+8))
        if name=='ship':
            if not(-30<x<350 and -60<y<176): continue
        elif not(hw+4<x<320-hw-4 and hh+4<y<176-hh): continue
        if got.get(name,0)>=NEED or f-last.get(name,-99)<9: continue
        m2,P,sp,pal=grab(); W,H=hw*2+16,hh*2+16; img=np.zeros((H,W,4),np.uint8); ox,oy=x-W//2,y-H//2; n=0
        for s in reversed(sp):
            if s['x']+s['w']*8<ox or s['x']>ox+W or s['y']+s['h']*8<oy or s['y']>oy+H: continue
            draw(P,pal,s,img,ox,oy); n+=1
        if n==0: continue
        k2=got.get(name,0); Image.fromarray(img).save('%s/%s_%02d.png'%(OUT,name,k2)); got[name]=k2+1; last[name]=f
        index.append(dict(name=name,i=k2,frame=f,handler='%04X'%h,cx=W//2,cy=H//2,face=lu.w16(m,a+6),hp=int(np.int8(m[a+0x14]))))
    if f%2000==0: print('f',f,got,flush=True)
ip=OUT+'/enemies_index.json'; old=[q for q in (json.load(open(ip)) if os.path.exists(ip) and ONLY else []) if q['name'] not in ONLY] if ONLY else []; json.dump(old+index,open(ip,'w'))
print('done',got)
