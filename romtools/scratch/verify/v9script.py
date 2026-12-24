# ヴァルケン場面 9：1〜3 機目の敵（$82:CB84）が、台本 $83:B3B2 の行をどの f に読むか（目標の横 ＋36 と跳ねる速さ ＋1E の替わり、台本の時計 ＋34・行 ＋2A）（検証 606 章）
# 使い方：python3 romtools/scratch/verify/v9script.py 状態 f の数 [台本の始め 16 進。渡すと、台本の切れ目で必ずそれを読ませる]
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/%s.bin'%sys.argv[1],'rb').read()); F=int(sys.argv[3],16) if len(sys.argv)>3 else 0; pv={}
put=lambda a,v:[e.data.memory.assign(a+i,'|u1',v>>8*i&255) for i in(0,1)]
for f in range(int(sys.argv[2])):
    put(0x7E14D4,400); put(0x7E14FE,400); e.step([]); m=bytes(e.ram()[0x7E0000][:0x2100]); W=lambda a:struct.unpack_from('<H',m,a)[0]; S=lambda a:struct.unpack_from('<h',m,a)[0]
    for t in range(0x1578,0x17F6,0x3A):
        if W(t)!=0xCB84: continue
        if F and W(t+0x34) and W(t+0x2A) in (0xB3B2,0xB3F6,0xB434,0xB45A)and W(t+0x2A)!=F: put(0x7E0000+t+0x2A,F)
        k=(W(t+0x2A),S(t+0x36))
        if k!=pv.get(t): print(f,'%X'%t,'行 %04X'%k[0],'時計 ＋12',S(t+0x12),'＋34',S(t+0x34),'目標',k[1],'縦の速さ',round(S(t+0x1E)+W(t+0x1C)/65536,2),'横',S(t+0x22))
        pv[t]=k
