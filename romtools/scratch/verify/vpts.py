# ヴァルケン：敵の枠にいる物の処理・耐久・得点（＋0C）を並べる（検証 338 章）。使い方：python3 romtools/scratch/verify/vpts.py f 数 状態…
import sys,struct,glob; sys.path.insert(0,'romtools')
from emu import Emu
e=Emu('v'); seen={}
for n in sys.argv[2:]:
    f=glob.glob('assets/original/romdata/states/**/'+n+'.bin',recursive=True)
    if not f: print('無い',n); continue
    e.load(open(f[0],'rb').read())
    for t in range(int(sys.argv[1])):
        e.step([])
        if t%8: continue
        m=e.ram()[0x7E0000]; W=lambda a: m[a]|m[a+1]<<8
        for s in range(0x0600,0x1A00,2):
            if (W(s+2)&0xFF)==0x83 and W(s+2)>>8 in(0x82,0x84):
                h=W(s)
                if h>=0x8000: seen.setdefault((n,'%02X:%04X'%(W(s+2)>>8,h),'%X'%W(s+12)),W(s+10))
for k,v in sorted(seen.items()): print(*k,'耐久',v)
