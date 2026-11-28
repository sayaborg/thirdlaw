import probe2, numpy as np
from probe2 import *
from snesgfx import *
from PIL import Image
rom=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
def RW(a): o=3*0x8000+(a&0x7fff); return int.from_bytes(rom[o:o+2],'little')
def w8(a,v): mem.assign(0x7e0000+a,'|u1',int(v)&0xff)
def inject(slot,tpl,x,y,extra):
    o=3*0x8000+(tpl&0x7fff)
    for i in range(0x3a): w8(slot+i,0)
    for i in range(18): w8(slot+i,rom[o+i])
    w16(slot+0x22,x); w16(slot+0x26,y)
    for k,v in extra.items(): w16(slot+k,v)
def sprites_only():
    P=parse2(e.save()); return Image.fromarray(render2(P,3,0x4000))
if __name__=='__main__':
    for name,tpl,extra,pos in (('1A',0x94cb,{0x2a:0x94f2,0x0e:0x4000,0x12:1},(170,140)),('10',0x93b6,{0x12:1},(170,140))):
        e.load(open('st_v2.bin','rb').read()); e.run(20); r=R(); assert rd16(r,0x1578)==0
        inject(0x1578,tpl,*pos,extra)
        if name=='10': 
            pass
        frames=[]; log=[]
        for f in range(240):
            e.step([]); r=R()
            if f%20==0:
                frames.append((sprites_only(),e.img().convert('RGB'))); log.append((f,hex(rd16(r,0x1578)),rd16(r,0x1578+0x22),rd16(r,0x1578+0x26),rd16(r,0x1578+0xa),rd16(r,0x14d4)))
        print(name,log)
        S=Image.new('RGB',(256*6,224*2),(50,30,70))
        for i,(sp,sc) in enumerate(frames[:6]): S.paste(sc,(i*256,0)); S.paste(sp,(i*256,224),sp)
        S.save(f'inj_{name}.png')
