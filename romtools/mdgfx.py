import numpy as np
from PIL import Image
V0=74789
def parse(st):
    vram=bytearray(st[V0:V0+0x10000]); cram=st[V0+0x10000:V0+0x10080]; reg=st[V0+0x10100:V0+0x10120]
    pal=[]
    for i in range(64):
        w=cram[2*i]|(cram[2*i+1]<<8); r=w&7; g=(w>>3)&7; b=(w>>6)&7; pal.append((r*36,g*36,b*36))
    return dict(vram=vram,pal=pal,reg=reg)
def tile(P,n,swap):
    v=P['vram']; o=(n*32)&0xffff; out=np.zeros((8,8),np.uint8)
    for y in range(8):
        for xb in range(4):
            b=v[o+y*4+(xb^1 if swap else xb)]; out[y,xb*2]=b>>4; out[y,xb*2+1]=b&15
    return out
def w16(P,a,swap): v=P['vram']; return (v[a+1]<<8|v[a]) if swap else (v[a]<<8|v[a+1])
def sprites(P,swap):
    base=(P['reg'][5]&0x7f)<<9; out=[]; i=0
    for _ in range(80):
        a=base+i*8; y=(w16(P,a,swap)&0x3ff)-128; sl=w16(P,a+2,swap); at=w16(P,a+4,swap); x=(w16(P,a+6,swap)&0x1ff)-128
        out.append(dict(x=x,y=y,w=((sl>>10)&3)+1,h=((sl>>8)&3)+1,tile=at&0x7ff,hf=(at>>11)&1,vf=(at>>12)&1,pal=(at>>13)&3,pri=at>>15,i=i))
        i=sl&0x7f
        if i==0: break
    return out
def render(P,swap,W=320,H=224,sel=None):
    img=np.zeros((H,W,4),np.uint8)
    for s in reversed(sprites(P,swap)):
        if sel and not sel(s): continue
        for tx in range(s['w']):
            for ty in range(s['h']):
                sx=s['w']-1-tx if s['hf'] else tx; sy=s['h']-1-ty if s['vf'] else ty
                t=tile(P,s['tile']+sx*s['h']+sy,swap)
                if s['hf']: t=t[:,::-1]
                if s['vf']: t=t[::-1]
                for py in range(8):
                    Y=s['y']+ty*8+py
                    if not 0<=Y<H: continue
                    for px in range(8):
                        X=s['x']+tx*8+px; c=t[py,px]
                        if c and 0<=X<W: img[Y,X]=(*P['pal'][s['pal']*16+c],255)
    return img
