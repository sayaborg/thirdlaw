"""ステージ3 の隔壁（種類 40、処理 $82:BF52）：下りる長さと速さを毎フレーム。python3 s3_wall.py st_s3_k40.bin 300
（ヴァルケン解析 84。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
R=lambda: e.ram()[0x7e0000]; rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
last={}; keys=sys.argv[3] if len(sys.argv)>3 else 'RIGHT'
for f in range(int(sys.argv[2])):
    W(0x14D4,256); e.step([keys] if keys!='none' else []); r=R()
    for b in range(0x1286,0x1A00,0x3A):
        if rd(r,b) not in (0xBF52,): continue
        v=(rd(r,b+0x12),rd(r,b+0x18),rd(r,b+0x1C))
        if last.get(b)!=v:
            print(f,hex(b),'位置',s16(rd(r,b+0x22)),s16(rd(r,b+0x26)),'長さ %.3f'%((rd(r,b+0x11)>>0)/256 if False else (rd(r,b+0x12)+ (r[b+0x11])/256)),'加速 +18',hex(rd(r,b+0x18)),'速さ +1C %.4f px/f'%(rd(r,b+0x1C)/256),'自機',s16(rd(r,0x14EC)),s16(rd(r,0x14F0)))
            last[b]=v
