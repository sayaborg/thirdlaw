# ステージ3 の通路のミサイル 0x50（処理 $82:C84B→C879→C898）：自機の耐久の減りと横の速さを毎 f 見る（無敵にしない）（検証 127）
#  python3 vlane.py 状態 [f数]。耐久 $14D4 は 16 ビットで、始めに 0x400 を入れる
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
e=Emu('v'); e.load(open(D+sys.argv[1],'rb').read())
for f in range(int(sys.argv[2]) if len(sys.argv)>2 else 1200):
    if f==0: e.data.memory.assign(0x7E14D4,'<u2',0x400)
    hp0=rd(e.ram()[0x7e0000],0x14D4)
    e.step(['A'] if f%20==0 else [])
    r=e.ram()[0x7e0000]
    ms=[o for o in range(0x1578,0x17BC,0x3A) if rd(r,o) in (0xC84B,0xC879,0xC898)]
    hp=rd(r,0x14D4)
    if hp!=hp0 or (ms and rd(r,ms[0])==0xC898 and f%16==0):
        o=ms[0] if ms else None
        print(f,'HP',hp0,'→',hp,'自機 x,y',sg(rd(r,0x14EC)),sg(rd(r,0x14F0)),'vx',sg(rd(r,0x14E4)),'vy',sg(rd(r,0x14E8)),'物',('%04X'%rd(r,o),sg(rd(r,o+0x22)),sg(rd(r,o+0x26))) if o is not None else None,'無敵?',r[0x14D5])
