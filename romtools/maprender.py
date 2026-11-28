import numpy as np, struct, sys
from blk import *
def decode(st, W=352, rows=58):
    b=blocks(st); ramb=b['RAM']; ram=np.frombuffer(ramb,np.uint8); bits=np.unpackbits(ram,bitorder='big')
    ids=np.zeros((rows,W),int)
    for r in range(rows):
        for c in range(W):
            k=r*W+c; ids[r,c]=int(ram[0x13002+k])|(int(bits[0x113A0*8+k])<<8)
    return ids
def render(st, ids):
    b=blocks(st); ram=b['RAM']; vram=b['VRA']; ppu=b['PPU']; R,_=regs(ppu); r=R[0]; cg=struct.unpack('>256H',ppu[63:63+512])
    T=blocktable(ram,700); rows,W=ids.shape; img=np.zeros((rows*16,W*16,4),np.uint8); cache={}; bc={}
    def tile(e_):
        if e_ in cache: return cache[e_]
        tn=e_&0x3ff; pal=(e_>>10)&7; hf=(e_>>14)&1; vf=(e_>>15)&1
        t=tile4(vram,((r['nb']+tn*16)&0x7fff)*2); t=t[:,::-1] if hf else t; t=t[::-1] if vf else t
        out=np.zeros((8,8,4),np.uint8)
        for y in range(8):
            for x in range(8):
                c=t[y,x]
                if c: out[y,x]=(*rgb555(cg[pal*16+c]),255)
        cache[e_]=out; return out
    for rr in range(rows):
        for cc in range(W):
            i=int(ids[rr,cc])+34
            if i not in bc:
                blk_=np.zeros((16,16,4),np.uint8)
                if i<len(T):
                    for k,e_ in enumerate(T[i]): blk_[(k//2)*8:(k//2)*8+8,(k%2)*8:(k%2)*8+8]=tile(e_)
                bc[i]=blk_
            img[rr*16:rr*16+16,cc*16:cc*16+16]=bc[i]
    return img
if __name__=='__main__':
    e,st=load(); ids=decode(st); print('nonzero rows:',[int((ids[r]!=0).sum()) for r in range(ids.shape[0])])
    img=render(st,ids); im=Image.fromarray(img); bg=Image.new('RGB',im.size,(60,30,80)); bg.paste(im,(0,0),im); bg.save('map_full.png'); print(bg.size)
    bg.crop((0,0,2816,928)).resize((1408,464)).save('map_a.png'); bg.crop((2816,0,5632,928)).resize((1408,464)).save('map_b.png')
    np.save('map_ids.npy',ids)
