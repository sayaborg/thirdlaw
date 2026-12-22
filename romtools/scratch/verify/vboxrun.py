# ヴァルケン：全部の状態で見た物の処理・箱（＋08）・耐久を並べる（検証 339 章）。python3 romtools/scratch/verify/vboxrun.py 0〜3（4 つに分けた余り）
import sys,glob,struct; sys.path.insert(0,'romtools')
from emu import Emu
e=Emu('v'); seen={}
fs=sorted(glob.glob('assets/original/romdata/states/st_*.bin'))
import os
for f in fs[int(sys.argv[1])::4]:
    b=open(f,'rb').read()
    try: e.load(b)
    except Exception: continue
    n=os.path.basename(f)[3:-4]
    for t in range(150):
        try: e.step([])
        except Exception: break
        if t%30: continue
        m=e.ram().get(0x7E0000)
        if m is None: break
        W=lambda a:m[a]|m[a+1]<<8
        for s in range(0x1578,0x1900,0x3A):
            h=W(s); bk=W(s+2)
            if h<0x8000 or bk&0xFF!=0x83 or bk>>8 not in(0x82,0x84): continue
            bx=W(s+8)
            if bx<0x8000 or bx==0x8026: continue
            p=(bx-0x8000)+3*0x8000
            seen.setdefault((h,bx),(n,W(s+10)))
R=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
for (h,bx),(n,hp) in sorted(seen.items()):
    print('%04X 箱 %04X'%(h,bx),struct.unpack_from('<8h',R,3*0x8000+bx-0x8000),'耐久',hp,n)
