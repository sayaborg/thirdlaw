# ヴァルケン：$82:BEB8・$82:BEEF・$82:BF52 の物の枠・色の組（＋0E）・画面の位置を、状態ごとに出す（検証 396 章）。使い方：python3 -W ignore romtools/scratch/verify/vdroppal.py
import sys,glob,struct,os; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); seen={}
for f in sorted(glob.glob('assets/original/romdata/states/st_*.bin')):
    try: e.load(open(f,'rb').read())
    except Exception: continue
    for i in range(3):
        e.step([]); m=bytes(e.ram()[0x7E0000]); W=lambda q:struct.unpack_from('<H',m,q)[0]
        for q in range(0x600,0x1A00,2):
            if W(q+2)==0x8283 and W(q) in(0xBEB8,0xBEEF,0xBF52):
                k=('%04X'%W(q),'%04X'%W(q+0xE),'%04X'%W(q+6),'%04X'%W(q+4),'組%04X'%W(q+0x2A),'枠%04X'%q)
                seen.setdefault(k,[]).append(os.path.basename(f)[3:-4]+'(%d,%d)'%(struct.unpack_from('<h',m,q+0x22)[0],struct.unpack_from('<h',m,q+0x26)[0]))
for k,v in sorted(seen.items()): print(k,len(v),v[:4])
