"""場面 11 の種類 00 ほか：撃って壊す（shoot）・自機を重ねる（touch）。python3 s11_gen.py touch st_sc11_play.bin F5F5 8 16
（解析 83。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[2],'rb').read())
R=lambda: e.ram()[0x7e0000]
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
OFX=int(sys.argv[4]); OFY=int(sys.argv[5])
mode=sys.argv[1]; HH=int(sys.argv[3],16)
for f in range(400):
    r=R()
    if mode=='touch' and f>=280:   # 自機を砲台に重ねる
        g=[b for b in range(0x600,0x1A00,2) if rd(r,b)==HH]
        if g and f==280: W(0x14EC, s16(rd(r,g[0]+0x22))+OFX); W(0x14F0, s16(rd(r,g[0]+0x26))+OFY)
    if mode=='shoot' and f==0:
        for b in range(0x600,0x1A00,2):
            if rd(r,b)==HH: W(b+0xA,5)
    hp0=rd(r,0x14D4)
    e.step(['RIGHT','Y'] if mode=='shoot' else [])
    r=R()
    if rd(r,0x14D4)<hp0: print(f,'自機の傷',hp0-rd(r,0x14D4),'me',s16(rd(r,0x14EC)),s16(rd(r,0x14F0)),'vx',s16(rd(r,0x14E6)), rd(r,0x14E4))
    if f>=278 and f<300 or mode=='shoot' and f<130 and f%3==0:
        print(f,[( hex(b),'%04X'%rd(r,b),s16(rd(r,b+0x22)),s16(rd(r,b+0x26)),s16(rd(r,b+0xA))) for b in range(0x600,0x1A00,2) if rd(r,b+2) in (0x8283,0x8483) and rd(r,b)==HH],'me',s16(rd(r,0x14EC)),s16(rd(r,0x14F0)))
