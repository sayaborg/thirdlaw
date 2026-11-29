# レイノス（MD）：背景の A 面（艦や番人の本体が描かれる面）を 1 枚の画像にする。出力は assets/original/bg/（原作の絵）。
import sys, numpy as np
from PIL import Image
from mdgfx import parse, tile
from stages import *
import stages
def plane(e, which='A'):
    st=e.save(); P=parse(st); reg=P['reg']; v=P['vram']
    base=((reg[2]&0x38)<<10) if which=='A' else ((reg[4]&7)<<13)
    wz={0:32,1:64,3:128}[reg[16]&3]; hz={0:32,1:64,3:128}[(reg[16]>>4)&3]
    a=np.frombuffer(e.ram()[16711680],np.uint8); m=np.empty_like(a); m[0::2]=a[1::2]; m[1::2]=a[0::2]; pal=[]
    for i in range(64):
        w=int(m[0xfa80+2*i])<<8|int(m[0xfa81+2*i]); pal.append((((w>>1)&7)*36,((w>>5)&7)*36,((w>>9)&7)*36))
    img=np.zeros((hz*8,wz*8,4),np.uint8)
    for r in range(hz):
        for c in range(wz):
            o=base+(r*wz+c)*2; w=(v[o+1]<<8|v[o])
            if not (w&0x7ff): continue
            t=tile(P,w&0x7ff,True)
            if w&0x800: t=t[:,::-1]
            if w&0x1000: t=t[::-1]
            p=(w>>13)&3; msk=t>0; px=img[r*8:r*8+8,c*8:c*8+8]; px[msk,:3]=np.array(pal,np.uint8)[p*16+t[msk]]; px[msk,3]=255
    return img
def crop(img):
    a=img[:,:,3]; ys,xs=np.nonzero(a)
    return img if len(xs)==0 else img[ys.min():ys.max()+1, xs.min():xs.max()+1]
if __name__=='__main__':
    e=stages.Emu('l'); out='/home/claude/thirdlaw/assets/original/bg/'; res=[]
    def adv(n,keys=('RIGHT',)):
        for f in range(n):
            e.data.memory.assign(0xFF0000+0xB044,'|u1',16)
            e.step(list(keys)+(['B'] if f%90<25 else [])+(['C'] if f%45<2 else []))
    for name,state,n,keys in [('s2_landing','st_s2_landed.bin',10,()),('s2_escort','st_auto2_EA4A.bin',1500,('RIGHT',)),('s3_start','st_auto3_EA56.bin',60,()),('s3_boss','st_auto3_EA56.bin',1500,('RIGHT',)),
                              ('s4a_start','st_auto4_EA92.bin',30,()),('s6a_start','st_auto6_EADA.bin',30,()),('s6a_boss','st_auto6_EADA.bin',2600,('RIGHT',)),('s7a_start','st_auto7_EAFE.bin',30,()),('s7b_boss','st_scene7b.bin',400,('RIGHT',)),('s1_ship','st_ship_10400.bin',5,())]:
        try:
            e.load(open(state,'rb').read()); e.run(1); adv(n,keys); im=crop(plane(e)); Image.fromarray(im).save(out+'leynos_planeA_%s.png'%name); res.append((name,im.shape[1],im.shape[0])); e.img().save('/tmp/view/pa_%s_screen.png'%name)
        except Exception as ex: res.append((name,'ERR',repr(ex)[:80]))
    print(res)
    W=Image.new('RGB',(1500,1100),(50,50,75)); x=y=0; rowh=0
    for name,w,h in res:
        if w=='ERR': continue
        im=Image.open(out+'leynos_planeA_%s.png'%name).convert('RGBA'); s=min(1.0,480/im.width,300/im.height); im=im.resize((max(1,int(im.width*s)),max(1,int(im.height*s))))
        if x+im.width>1500: x=0; y+=rowh+8; rowh=0
        W.paste(im,(x,y),im); x+=im.width+8; rowh=max(rowh,im.height)
    W.crop((0,0,1500,min(1100,y+rowh+4))).save('/tmp/view/planea.png')
