"""ステージ3 の種類 48（副番号 0・2・4：歩く人）：副番号ごとの台本（$83:AB31 の表）どおりの横の速さか。python3 s3_walkers.py st_s3_landed.bin 0 260
valken_put で 1 人置き、毎フレームの横の位置と速さ（＋19）を見る。（ヴァルケン解析 84。状態ファイルは assets/original/romdata/states/。ROM は /home/claude/rom/valken/）"""
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
from valken_put import put
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
R=lambda: e.ram()[0x7e0000]; rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v: v-65536 if v>=32768 else v
def W(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',(v>>8)&255)
e.step([]); b=put(e,0x48,x=150,y=100,sub=int(sys.argv[2]))
print('置いた枠',hex(b) if b else b)
last=None
for f in range(int(sys.argv[3])):
    W(0x14D4,256); e.step([]); r=R()
    v=s16(rd(r,b+0x19)) if False else (rd(r,b+0x1A)<<8|r[b+0x19])
    vx=(s16(rd(r,b+0x1A))+rd(r,b+0x18)/65536)
    st=('%04X'%rd(r,b),round(vx,4),hex(rd(r,b+0x06)))
    if st!=last: print(f,'処理',st[0],'横',s16(rd(r,b+0x22)),'縦',s16(rd(r,b+0x26)),'横の速さ',st[1],'絵',st[2],'数え',rd(r,b+0x12)); last=st
