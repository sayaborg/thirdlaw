# 検証 250：会話 4 のあとの R9 を自機の左（基地の左の限界の近く）へ置き、左の壁で止まるか・消えるか（実）
import sys,os; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_m2_base.st','rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>=32768 else v
s32=lambda v:v-(1<<32) if v>=1<<31 else v
DX=int(sys.argv[1]); b=OT+120*106; last=None; moved=0
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step((['A'] if f%20<3 else [])+(['LEFT'] if f<3000 else []))
    if f==3205:
        v=(1024+DX)*16; e.poke8(b+32,(v>>8)&255); e.poke8(b+33,v&255); moved=1
        print('境',[s32(L(0x060202E0+4*k)) for k in range(4)],'自機の基準',s32(L(0x060189FC)),s32(L(0x06018A00)))
    if f<3100: continue
    x=s16(e.peek16(b+32))//16; row=('%04X'%(L(b)&0xFFFF),'%08X'%L(b+4),e.peek8(0x0602F9D0))
    wx=(s32(L(0x060189FC))+s16(e.peek16(b+32)))
    if row!=last or f%60==0: print(f,row,'R9 相対',x-1024,s16(e.peek16(b+34))//16-1024,'世界の横(基準+相対)',wx, wx/16)
    last=row
    if row[2]: break
