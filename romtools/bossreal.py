from inject import *
import sys
shoot = len(sys.argv)>1
e.load(open('st_boss_real.bin','rb').read()); out=[]; log=[]; ev=[]
prev=None
for f in range(3600):
    r=R(); dl=(rd16(r,0x3ce)&0xff)==1
    keys=(['B'] if f%8<4 else []) if dl else (['Y','UP'] if shoot else [])
    e.step(keys); w16(0x14d4,232); r=R()
    cam=(rd16(r,0x1bc),rd16(r,0x1be))
    objs=[(hex(rd16(r,s)),(rd16(r,s+0x22)+cam[0])&0xffff,(rd16(r,s+0x26)+cam[1])&0xffff,rd16(r,s+0xa)) for s in range(0x1504,0x17bc,0x3a) if rd16(r,s)]
    hs=tuple(o[0] for o in objs)
    if hs!=prev: ev.append((f,hs)); prev=hs
    if f%120==0: log.append((f,'cam',cam,'pl',cam[0]+rd16(r,0x14ec),cam[1]+rd16(r,0x14f0),'dlg',rd16(r,0x3ce)&0xff,objs,'shots',sum(1 for s in range(0x1286,0x14ca,0x3a) if rd16(r,s)),'scene',rd16(r,0x19d0)&0xff))
    if f%300==100 and len(out)<12: out.append(e.img().convert('RGB'))
for l in log: print(l)
print('handler set changes:',ev[:30])
S=Image.new('RGB',(256*6,224*2))
for i,sc in enumerate(out): S.paste(sc,((i%6)*256,(i//6)*224))
S.save('/tmp/bossreal%s.png'%('_s' if shoot else ''))
