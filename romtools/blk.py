from emu import *; from bg import *
import struct
def load(stf='st_v2.bin'):
    e=Emu('v'); st=open(stf,'rb').read(); e.load(st); e.run(2); st=e.save(); return e,st
# ます（16×16）の絵の表：$7F:0112 から、1 ます 8 バイト（タイル 4 つ）。並びは地図の番号（$7F:2B92 ＋ 上の 1 ビット $7F:1312）と同じ。〔訂正 試作 443〕前は $7F:0002 から読み、使う側で番号に 34 を足していた（足し忘れたのが試作 393 のステージ3 の跡の絵。検証 408.1）
def blocktable(ram,n=512): return [struct.unpack('<4H',ram[0x10112+i*8:0x10112+i*8+8]) for i in range(n)]
def render_blocks(st, ids_w=32):
    b=blocks(st); ram=b['RAM']; vram=b['VRA']; ppu=b['PPU']; R,_=regs(ppu); r=R[0]; cg=struct.unpack('>256H',ppu[63:63+512])
    T=blocktable(ram); n=len(T); rows=(n+ids_w-1)//ids_w; img=np.zeros((rows*16,ids_w*16,4),np.uint8); cache={}
    for i,t in enumerate(T):
        for k,e_ in enumerate(t):
            tn=e_&0x3ff; pal=(e_>>10)&7; hf=(e_>>14)&1; vf=(e_>>15)&1
            if tn not in cache: cache[tn]=tile4(vram,((r['nb']+tn*16)&0x7fff)*2)
            tt=cache[tn]; tt=tt[:,::-1] if hf else tt; tt=tt[::-1] if vf else tt
            ox=(i%ids_w)*16+(k%2)*8; oy=(i//ids_w)*16+(k//2)*8
            for y in range(8):
                for x in range(8):
                    c=tt[y,x]
                    if c: img[oy+y,ox+x]=(*rgb555(cg[pal*16+c]),255)
    return img
if __name__=='__main__':
    e,st=load(); ram=blocks(st)['RAM']; T=blocktable(ram)
    print([ (i,[hex(x) for x in T[i]]) for i in (112,113,114,115,116,484,485,486,487,488)])
    img=render_blocks(st); bg=Image.new('RGB',(img.shape[1],img.shape[0]),(60,30,80)); im=Image.fromarray(img); bg.paste(im,(0,0),im); bg=bg.resize((bg.width*2,bg.height*2),Image.NEAREST); bg.save('blocks.png'); print(bg.size)
