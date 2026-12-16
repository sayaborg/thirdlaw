"""場面 7 の樽（種類 00、処理 $82:F5F5）：地図の区画（$7F:2B92）と区画の印（$7F:1312 のビット）を、壊す前と後で比べる。
python3 s07_barrel.py st_sc07_7.bin（ヴァルケン解析 85。状態は assets/original/romdata/states/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
import dis65816 as D
ROM=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
MASK=[ROM[D.lorom(0x81,0xA8CE+i)] for i in range(8)]
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
R=lambda: e.ram()[0x7e0000]; R7F=lambda: e.ram()[0x7f0000] if 0x7f0000 in e.ram() else None
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
def cells(r,x,y):
    out=[]
    for dy in range(-16,96,16):
        row=[]
        for dx in range(-32,48,16):
            cy=(y+dy+rd(r,0x1BE))>>4; cx=(x+dx+rd(r,0x1BC))>>4; i=cy*r[0x1A40]+cx
            blk=r[0x12B92+i]; fl=1 if r[0x11312+(i>>3)]&MASK[i&7] else 0
            row.append('%02X%s'%(blk,'*' if fl else '.'))
        out.append(' '.join(row))
    return out
e.run(2); r=R()
print('RAM の大きさ',len(r))
bs=[b for b in range(0x1286,0x1A00,0x3A) if rd(r,b)==0xF5F5]
print('樽',[(hex(b),s16(rd(r,b+0x22)),s16(rd(r,b+0x26)),s16(rd(r,b+0xA))) for b in bs])
if bs:
    b=bs[0]; x,y=s16(rd(r,b+0x22)),s16(rd(r,b+0x26))
    print('壊す前（横 −32〜+32、縦 −16〜+80。* は印あり）'); print('\n'.join(cells(r,x,y)))
    W(b+0xA,0xFFFF); e.run(30); r=R()
    print('壊したあと'); print('\n'.join(cells(r,x-(s16(rd(r,0x1998))*0),y)))
