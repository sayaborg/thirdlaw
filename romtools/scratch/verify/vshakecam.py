# ヴァルケン場面 4：ゆれの残り $19A6 を −1 と 0 に書きわけ、カメラの縦を毎 f 出す（検証 528 章）
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
import numpy as np
e=Emu('v')
for st in ('sc04_11','sc04_7'):
  B=open('assets/original/romdata/states/st_%s.bin'%st,'rb').read(); R={}
  for v in (0xFFFF,0):
    e.load(B); o=[]
    for f in range(24):
        e.data.memory.assign(0x7E19A6,'<u2',v); e.step([]); m=bytes(e.ram()[0x7E0000]); S=lambda a: struct.unpack_from('<h',m,a)[0]
        o.append((S(0x1BE),S(0x1C2),S(0x199A),S(0x14F0))); 
    R[v]=o; print(st,hex(v),'19A8',S(0x19A8),'カメラ縦・1C2・199A・自機縦',o[8:])
