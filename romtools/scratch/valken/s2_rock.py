"""ステージ2 のボスの岩：自機が触れたとき岩はどうなるか。python3 s2_rock.py 300
自機を岩の位置へ 1 フレームだけ運び、岩の処理・耐久力・自機の傷と横の速さを見る。（ヴァルケン解析 84。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_s2_bossarea.bin','rb').read())
R=lambda: e.ram()[0x7e0000]; rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
rocks=lambda r:[b for b in range(0x1286,0x1A00,2) if rd(r,b) in (0xB1B4,0xB17D,0xB1AA) and rd(r,b+2)==0x8283]
target=None; hits=0
for f in range(int(sys.argv[1])):
    r=R()
    if f>=30 and f%60==30 and hits<4:
        rs=[b for b in rocks(r) if rd(r,b)==0xB1B4]
        if rs:
            target=rs[0]; W(0x14EC,rd(r,target+0x22)); W(0x14F0,rd(r,target+0x26)+8); hits+=1
            print(f,'自機を岩へ',hex(target),'岩',s16(rd(r,target+0x22)),s16(rd(r,target+0x26)),'耐',s16(rd(r,target+0xA)),'自機の耐',rd(r,0x14D4))
    W(0x14D4,256); hp0=256
    e.step([]); r=R()
    if target is not None and f%60 in range(30,34):
        print('  ',f,'岩の処理 %04X'%rd(r,target),'耐',s16(rd(r,target+0xA)),'位置',s16(rd(r,target+0x22)),s16(rd(r,target+0x26)),'待ち',rd(r,target+0x12),'自機の傷',hp0-rd(r,0x14D4),'自機の横の速さ',s16(rd(r,0x14E4)))
