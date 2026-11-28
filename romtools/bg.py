from snesgfx import *
import struct
def regs(ppu):
    out=[]
    for i in range(4):
        o=14+11*i; sc,ho,vo,size,nb,scs=struct.unpack('>HHHBHH',ppu[o:o+11]); out.append(dict(sc=sc,h=ho,v=vo,size=size,nb=nb,scs=scs))
    return out, ppu[58]
def tile2(vram,addr):
    t=vram[addr:addr+16]; out=np.zeros((8,8),np.uint8)
    for y in range(8):
        b0,b1=t[2*y],t[2*y+1]
        for x in range(8): s=7-x; out[y,x]=((b0>>s)&1)|(((b1>>s)&1)<<1)
    return out
def bgmap(state, layer, bpp=4):
    """BG 面のタイルマップ全体を RGBA 画像にする（スクロール前）。戻り値: 画像, 優先度マスク, reg"""
    b=blocks(state); ppu=b['PPU']; vram=b['VRA']; R,mode=regs(ppu); r=R[layer]
    cg=struct.unpack('>256H',ppu[63:63+512])
    wide=64 if r['scs'] in (1,3) else 32; tall=64 if r['scs'] in (2,3) else 32
    img=np.zeros((tall*8,wide*8,4),np.uint8); pri=np.zeros((tall*8,wide*8),np.uint8); cache={}
    for ty in range(tall):
        for tx in range(wide):
            scr=(tx//32)+(ty//32)*(2 if wide==64 else 1) if r['scs']==3 else (tx//32 if r['scs']==1 else (ty//32 if r['scs']==2 else 0))
            wa=(r['sc']+scr*0x400+(ty%32)*32+(tx%32))&0x7fff
            e=vram[wa*2]|(vram[wa*2+1]<<8); tn=e&0x3ff; pal=(e>>10)&7; pr=(e>>13)&1; hf=(e>>14)&1; vf=(e>>15)&1
            key=(tn,bpp)
            if key not in cache:
                a=((r['nb']+tn*(16 if bpp==4 else 8))&0x7fff)*2
                cache[key]=tile4(vram,a) if bpp==4 else tile2(vram,a)
            t=cache[key]
            if hf: t=t[:,::-1]
            if vf: t=t[::-1]
            base=pal*(16 if bpp==4 else 4)
            for y in range(8):
                for x in range(8):
                    c=t[y,x]
                    if c: img[ty*8+y,tx*8+x]=(*rgb555(cg[base+c]),255); pri[ty*8+y,tx*8+x]=pr+1
    return img,pri,r,mode,cg
if __name__=='__main__':
    st=open('st_v2.bin','rb').read(); b=blocks(st); R,mode=regs(b['PPU']); print('mode',mode); [print(i,r) for i,r in enumerate(R)]
    for l,bpp in ((0,4),(1,4),(2,2)):
        img,pri,r,mode,cg=bgmap(st,l,bpp); Image.fromarray(img).save(f'bg{l}.png'); print(l,img.shape)
