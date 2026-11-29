from u4 import *
e.load(open('st_sc11_play.bin','rb').read()); last=None; lastfe=None
rom=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
def find(v):
    out=[]
    for pat in (bytes([0xA9,v&255,v>>8]),bytes([0xA0,v&255,v>>8]),bytes([0xA2,v&255,v>>8])):
        i=0
        while True:
            i=rom.find(pat,i)
            if i<0: break
            out.append('%02X:%04X'%((i>>15)|0x80,(i&0x7fff)|0x8000)); i+=1
    return out
for f in range(3400):
    w16(0x14d4,256); e.step([]); r=R(); v=rd16(r,0x1bb8); fe=rd16(r,0x1fe)
    if v!=last: print('f',f,'時計',rd16(r,0x19c2),'台本 $1BB8 = %04X'%v,'読み込む所',find(v)[:6]); last=v
    if fe!=lastfe and abs(fe-(lastfe or 0))>1: print('f',f,'時計',rd16(r,0x19c2),'$01FE = %04X'%fe); lastfe=fe
    if rd16(r,0x14ca)==0: print('場面',r[0x19d0]); break
