# ヴァルケン場面 8：護衛 2 機（$82:B981〜BA4F）の縦の動きを実機で見る（検証 381 章）。自機の耐久は保つ。
# 使い方：python3 romtools/scratch/verify/v8escort.py [f 数]
import sys; sys.path.insert(0,'romtools')
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/st_sc08_play.bin','rb').read()); N=int(sys.argv[1]) if len(sys.argv)>1 else 1200
R=lambda:e.ram()[0x7E0000]
W=lambda m,a:int(m[a])|int(m[a+1])<<8
S=lambda v:v-65536 if v>32767 else v
T={}; e.step([]); hp=W(R(),0x14D4)
for f in range(N):
    e.data.memory.assign(0x7E14D4,'|u1',hp&255); e.data.memory.assign(0x7E14D5,'|u1',hp>>8); e.step([]); m=R()
    for a in range(0x610,0x1A00,0x3A):
        h=W(m,a)
        if 0xB981<=h<=0xBA4F and W(m,a+2)&0xFF==0x83: T.setdefault(a,[]).append((f,'%04X'%h,S(W(m,a+0x22)),S(W(m,a+0x26))))
for a,L in T.items(): print('%X'%a,'f',L[0][0],'〜',L[-1][0],'縦',min(q[3] for q in L),'〜',max(q[3] for q in L),'横',min(q[2] for q in L),'〜',max(q[2] for q in L)); print('  40 f ごと（f, 処理, 横, 縦）',L[::40][:14])
