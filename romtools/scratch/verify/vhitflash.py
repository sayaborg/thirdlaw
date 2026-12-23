# ヴァルケン：撃たれた点滅の残り ＋14 に 10 を書き、f ごとの ＋14 と画面を見る（検証 397 章）。画面は /tmp/hf.png にだけ書く。使い方：python3 -W ignore romtools/scratch/verify/vhitflash.py
import sys,struct,collections; sys.path[:0]=['romtools']
from emu import Emu
from PIL import Image
import numpy as np
e=Emu('v'); im=[]
for st in('st_s5_play','st_sc11_play','st_sc12_play'):
    e.load(open('assets/original/romdata/states/%s.bin'%st,'rb').read()); done=0
    for f in range(400):
        e.data.memory.assign(0x7E14D4,'|u1',250); m=bytes(e.ram()[0x7E0000]); W=lambda q:struct.unpack_from('<H',m,q)[0]
        q=next((q for q in range(0x1200,0x1A00,2) if W(q+2)==0x8283 and q!=0x14CA and W(q+0xA)>50 and 20<W(q+0x22)<236 and 20<W(q+0x26)<200 and W(q)>0xA000),None)
        if q and not done and f>40:
            if W(q+0x14)==0: e.data.memory.assign(0x7E0000+q+0x14,'|u1',10)
            r=[]
            for k in range(14):
                e.step([]); m=bytes(e.ram()[0x7E0000]); s=e.em.get_screen(); r.append((W(0x19C2)&1,W(q+0x14))); x,y=W(q+0x22),W(q+0x26); im.append((k,Image.fromarray(s).crop((x-28,y-32,x+28,y+32)))) if k<8 else None
            print(st,'%04X'%q,'処理%04X'%W(q),r); done=1
        e.step(['A'] if f%40<3 else [])
o=Image.new('RGB',(8*114,3*132))
for i,(k,c) in enumerate(im): o.paste(c.resize((112,128),0),(k*114,i//8*132))
o.save('/tmp/hf.png')
