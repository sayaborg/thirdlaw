"""場面 16 の種類 70：画面の横を固定して置き、自機を上から落とす／横から押しつける。python3 s16_70_stand.py 物の横 自機の横 自機の縦 [キー]
（解析 83。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
from valken_put import put
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_sc16_play.bin','rb').read())
R=lambda: e.ram()[0x7e0000]
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
OX=int(sys.argv[1]); PX0=int(sys.argv[2]); PY0=int(sys.argv[3]); keys=sys.argv[4].split(',') if len(sys.argv)>4 and sys.argv[4] else []
sl=put(e,0x70,OX,160)
for f in range(60):
    W(0x14D4,256); W(sl+0x22,OX)
    if f==0: W(0x14EC,PX0); W(0x14F0,PY0)
    e.step(keys)
    r=R()
    print(f, s16(rd(r,0x14EC)), s16(rd(r,0x14F0)), '%04X'%rd(r,0x14CA), 'vx %d'%s16(rd(r,0x14E4)), 'obj', s16(rd(r,sl+0x22)), '%04X'%rd(r,sl), 'hp', rd(r,0x14D4), end=' ; ')
