# ヴァルケン場面 10：崩れる岩の出来事のあと、地図のブロック 5×4（横 22〜26・縦 16〜19 ＝ 地図の横 352〜432・縦 256〜320）を
# 書きかえ後のブロックの番号で描き、assets/original/sprites/scene10/collapse_after.png に置く（解析 79）。
# 出来事の起こし方は s10_collapse.py と同じ。描き方は romtools/maprender.py（書きかえ前の番号で描いた絵が地図の絵 scene_0a.png と同じことを確かめた）
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
import numpy as np
from PIL import Image
from emu import Emu
from blk import blocks
import maprender as M
S='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); e.load(open(S+'st_sc10_play.bin','rb').read()); e.run(1)
Mm=e.data.memory
def w16(a,v): Mm.assign(0x7e0000+a,'<u2',int(v)&0xffff)
R=lambda: e.ram()[0x7e0000]; r16=lambda w,a: w[a]|w[a+1]<<8
w16(0x15B2,0xC9E5); w16(0x15B4,0x8283)
for f in range(3000):
    w16(0x14D4,256); e.step(['RIGHT'] if f%200<190 else ['RIGHT','B'])
    if r16(R(),0x19D4): break
for k in range(240): e.step([])
st=e.save(); ram=np.frombuffer(blocks(st)['RAM'],np.uint8); bits=np.unpackbits(ram,bitorder='big'); W=int(ram[0x1A50])|int(ram[0x1A51])<<8
ids=np.array([[int(ram[0x12B92+y*W+x])|(int(bits[0x11312*8+y*W+x])<<8) for x in range(22,27)] for y in range(16,20)])
print(ids)
im=Image.fromarray(M.render(st,ids)); bg=Image.new('RGB',im.size,(40,24,56)); bg.paste(im,(0,0),im)   # 地図の絵（scene_0a.png）と同じく、何も無い所は (40,24,56)
bg.save('/home/user/thirdlaw/assets/original/sprites/scene10/collapse_after.png')
