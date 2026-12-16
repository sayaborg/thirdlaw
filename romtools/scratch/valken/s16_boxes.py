# ヴァルケン場面 16：処理 F7FF・F868・F8BA・F905 の物の当たりの箱と耐久力を、動かしながら記録する（解析 81）。python3 s16_boxes.py <状態ファイル> <フレーム数>
import sys, struct, os; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rom=open('/home/claude/rom/valken/'+os.listdir('/home/claude/rom/valken')[0],'rb').read()
lo=lambda b,a: ((b&0x7f)<<15)|(a&0x7fff)
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
R=lambda: e.ram()[0x7e0000]; rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
seen={}
for f in range(int(sys.argv[2])):
    W(0x14d4,256); e.step(['RIGHT']); r=R()
    for b in range(0x0600,0x1A00,2):
        h=rd(r,b)
        if h in (0xF7FF,0xF868,0xF8BA,0xF905) and h not in seen and rd(r,b+2)==0x8283:
            bx=rd(r,b+8); o=lo(0x83,bx); seen[h]=(hex(b),'box',hex(bx),struct.unpack('<4h',rom[o:o+8]),'hp',s16(rd(r,b+0xA)))
print(seen)
