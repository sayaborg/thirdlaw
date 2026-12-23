"""場面 17 の噴射の炎の傷の間と、自機が動ける横の限り（高さごと）。設計の見直し 110。リポジトリの根で動かす"""
import sys,struct; sys.path[:0]=['romtools']
import numpy as np
from emu import Emu
from snesgfx import parse2,obj_list,tile4,rgb555
from PIL import Image
e=Emu('v'); r=lambda a: struct.unpack_from('<h',e.ram()[0x7E0000],a)[0]
def W(a,v): e.data.memory.assign(0x7E0000+a,'<u2',v&0xFFFF)
e.load(open('assets/original/romdata/states/st_sc17_fight.bin','rb').read())
for f in range(200): W(0x14D4,400); e.step(['DOWN','LEFT'])
W(0x14D4,400); h=[]
for f in range(100):
    a=r(0x14D4); e.step([]); b=r(0x14D4)
    if b!=a: h.append((f,a-b))
    W(0x14F0,150)
print(h[:20], r(0x1578+0x1E))
# 横の限り：高さごと
S=open('assets/original/romdata/states/st_sc17_play.bin','rb').read()
for y in range(40,560,40):
    e.load(S)
    for f in range(260):
        W(0x14D4,400); yy=r(0x14F0)+r(0x19CE); W(0x15B2+0x2E,100); W(0x15B2+0x2C,0); W(0x15B2+0x22,0x200)
        e.step((['DOWN'] if yy<y-3 else ['UP'] if yy>y+3 else [])+(['RIGHT'] if f>130 else ['LEFT']))
    print(y,'右',r(0x14EC)+r(0x19CC),'縦',r(0x14F0)+r(0x19CE))
