# ヴァルケン場面 17 の芯（$82:DDC9）：口の段（＋2E）ごとに、撃たれた数え ＋14 に 10 を書いて、光るかを画面の差で見る（検証 568 章）
import sys,struct; sys.path[:0]=['romtools']
import numpy as np
from emu import Emu
e=Emu('v'); A=e.data.memory; B=open('assets/original/romdata/states/st_sc17_play.bin','rb').read()
def rd(a): return struct.unpack_from('<H',bytes(e.ram()[0x7E0000]),a)[0]
for ph in range(0,7):
    out=[];tr=[]
    for wr in (0,1):
        e.load(B); s=[q for q in range(0x1578,0x17BC,0x3A) if rd(q)==0xDDC9][0]; A.assign(0x7E0000+s+0x2E,'<u2',ph); A.assign(0x7E0000+s+0x34,'<u2',200)
        for f in range(4): e.step([]); A.assign(0x7E14D4,'<u2',200)
        if wr: A.assign(0x7E0000+s+0x14,'<u2',10)
        I=[]
        for f in range(12):
            e.step([]); I.append(np.array(e.em.get_screen()).copy()); 
            if wr: tr.append(rd(s+0x14))
        out.append(I)
    print('段',ph,'今の段',rd(s+0x2E),'＋14',tr,'違った点',[int((a!=b).any(axis=2).sum()) for a,b in zip(*out)])
