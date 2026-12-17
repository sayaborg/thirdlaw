# ステージ2 のボスの岩（$82:B17D〜B238。8 個、枠 $1578＋$3A×k）：壊したあとの ＋16（撃つ係 $B256 か 0）が岩ごとに入れかわるか（検証 152）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
D='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); e.load(open(D+sys.argv[1],'rb').read())
S=[0x1578+0x3A*k for k in range(8)]
seq=[0,0,3,3,0,5,3,0]   # この順に岩を壊す（同じ岩を続けて・別の岩をはさんで）
kill=0; log={b:[] for b in S}
for f in range(12000):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    r=e.ram()[0x7e0000]
    if f%300==150 and kill<len(seq):
        b=S[seq[kill]]
        if rd(r,b)==0xB1B4: e.data.memory.assign(0x7E0000+b+0x0B,'|u1',0xFF); kill+=1
    e.step([]); r=e.ram()[0x7e0000]
    for b in S:
        g=rd(r,b+0x16)
        if not log[b] or log[b][-1][1]!=g: log[b].append((f,g,'%04X'%rd(r,b)))
print('壊した数',kill)
for b in S: print('%X'%b,[(f,'%04X'%g,s) for f,g,s in log[b]])
