# ヴァルケン：自機が受ける傷を自機の動き別に。耐久（$14D4）を毎 f 256 に戻し、減った f に消えた物の ＋0A（傷）と並べる
import sys,struct,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
for st in sys.argv[1:]:
  for name,k in [('止まる',lambda f:[]),('歩く',lambda f:['RIGHT'] if (f//60)%2 else ['LEFT']),('空中',lambda f:['B'] if f%40<30 else []),('しゃがむ',lambda f:['DOWN'])]:
    e.load(open(S+st,'rb').read()); prev={}; C=collections.Counter()
    for f in range(2500):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step(k(f)); r=e.ram()[0x7e0000]
        cur={s:(rd(r,s),s16(rd(r,s+0x0A))) for s in range(0x600,0x1A00,2) if rd(r,s+2) in (0x8283,0x8483) and s!=0x14CA and rd(r,s)}
        d=256-rd(r,0x14D4)
        if d>0:
            gone=[prev[s][1] for s in prev if s not in cur]
            C[(d,tuple(sorted(gone))[:3])]+=1
        prev=cur
    print(st,name,C.most_common(6))
