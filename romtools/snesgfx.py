import numpy as np, struct
from PIL import Image
def blocks(s):
    i=14; out={}
    while i<len(s)-11:
        name=s[i:i+3].decode(); ln=int(s[i+4:i+10]); out[name]=s[i+11:i+11+ln]; i+=11+ln
    return out
def rgb555(v): return ((v&31)<<3, ((v>>5)&31)<<3, ((v>>10)&31)<<3)
def find_cg(ppu, screen):
    cols=set(map(tuple,(np.asarray(screen).reshape(-1,3)>>3<<3).tolist()))
    best=(0,0)
    for o in range(0,len(ppu)-512):
        v=struct.unpack('>256H',ppu[o:o+512])
        if max(v)>=0x8000: continue
        m=sum(1 for x in set(v) if rgb555(x) in cols)
        if m>best[0]: best=(m,o)
    return best
def tile4(vram, addr):  # addr in bytes -> 8x8 array of 0..15
    t=np.frombuffer(vram[addr:addr+32],np.uint8)
    if len(t)<32: return np.zeros((8,8),np.uint8)
    out=np.zeros((8,8),np.uint8)
    for y in range(8):
        b0,b1,b2,b3=t[2*y],t[2*y+1],t[16+2*y],t[17+2*y]
        for x in range(8):
            s=7-x; out[y,x]=((b0>>s)&1)|(((b1>>s)&1)<<1)|(((b2>>s)&1)<<2)|(((b3>>s)&1)<<3)
    return out
def parse(state, screen=None, cgoff=None):
    b=blocks(state); ppu=b['PPU']; vram=b['VRA']
    if cgoff is None: m,cgoff=find_cg(ppu,screen)
    cg=struct.unpack('>256H',ppu[cgoff:cgoff+512])
    o=cgoff+512; objs=[]
    for i in range(128):
        hp,vp,hf,vf,name,pri,pal,size=struct.unpack('>hHBBHBBB',ppu[o:o+11]); o+=11
        objs.append(dict(x=hp,y=vp,hf=hf,vf=vf,name=name,pri=pri,pal=pal,size=size))
    return dict(ppu=ppu,vram=vram,cg=cg,objs=objs,after=o,cgoff=cgoff)
def render_obj(P, namebase, W=256,H=224, only=None):
    img=np.zeros((H,W,4),np.uint8); vram=P['vram']; cache={}
    for i in range(127,-1,-1):
        ob=P['objs'][i]; sz=ob['size']
        if sz not in (8,16,32,64): continue
        y0=ob['y']&0xff
        if y0>=224 and y0+sz<=256: continue
        if only and not only(ob): continue
        n=sz//8
        for ty in range(n):
            for tx in range(n):
                sx=n-1-tx if ob['hf'] else tx; sy=n-1-ty if ob['vf'] else ty
                tn=(ob['name']&0x100)|(((ob['name']&0xf0)+(sy<<4))&0xf0)|((ob['name']+sx)&0x0f)
                addr=((namebase+ (tn<<4))&0x7fff)*2
                t=cache.get(addr)
                if t is None: t=cache[addr]=tile4(vram,addr)
                tt=t[:, ::-1] if ob['hf'] else t; tt=tt[::-1] if ob['vf'] else tt
                for py in range(8):
                    Y=(y0+ty*8+py)&0xff
                    if Y>=H: continue
                    for px in range(8):
                        X=ob['x']+tx*8+px; c=tt[py,px]
                        if c and 0<=X<W: img[Y,X]=(*rgb555(P['cg'][128+ob['pal']*16+c]),255)
    return img

SIZES=[(8,16),(8,32),(8,64),(16,32),(16,64),(32,64)]
CG_OFF=63; OAM_OFF=2002
def parse2(state):
    b=blocks(state); ppu=b['PPU']
    cg=struct.unpack('>256H',ppu[CG_OFF:CG_OFF+512]); oam=ppu[OAM_OFF:OAM_OFF+544]
    return dict(vram=b['VRA'],cg=cg,oam=oam,ram=b['RAM'])
def obj_list(P,sizemode):
    out=[]; oam=P['oam']
    for i in range(128):
        x,y,t,a=oam[i*4:i*4+4]; hb=(oam[512+i//4]>>((i%4)*2))&3
        x|= (hb&1)<<8
        if x>=256: x-=512
        out.append(dict(i=i,x=x,y=y,name=t|((a&1)<<8),pal=(a>>1)&7,pri=(a>>4)&3,hf=(a>>6)&1,vf=(a>>7)&1,size=SIZES[sizemode][hb>>1]))
    return out
def render2(P,sizemode,base,gap=0,W=256,H=224,sel=None):
    img=np.zeros((H,W,4),np.uint8); vram=P['vram']; cache={}
    for ob in reversed(obj_list(P,sizemode)):
        sz=ob['size']; y0=(ob['y']+1)&0xff
        if y0>=H and y0+sz<=256: continue
        if sel and not sel(ob): continue
        n=sz//8
        for ty in range(n):
            for tx in range(n):
                sx=n-1-tx if ob['hf'] else tx; sy=n-1-ty if ob['vf'] else ty
                nm=ob['name']; tn=(nm&0x100)|((nm+(sy<<4))&0xf0)|((nm+sx)&0x0f)
                wa=base+((tn&0xff)<<4)+((gap+0x1000) if tn&0x100 else 0)
                addr=(wa&0x7fff)*2
                t=cache.get(addr)
                if t is None: t=cache[addr]=tile4(vram,addr)
                tt=t[:, ::-1] if ob['hf'] else t; tt=tt[::-1] if ob['vf'] else tt
                for py in range(8):
                    Y=(y0+ty*8+py)&0xff
                    if Y>=H: continue
                    for px in range(8):
                        X=ob['x']+tx*8+px; c=tt[py,px]
                        if c and 0<=X<W: img[Y,X]=(*rgb555(P['cg'][128+ob['pal']*16+c]),255)
    return img
