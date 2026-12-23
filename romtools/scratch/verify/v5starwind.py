# ヴァルケン場面 5：粒の置き場のずれ $1EC4 が 8 進むごとに［時計, 値］を出す（検証 528 章）
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/st_s5_play.bin','rb').read()); L=None;o=[]
for f in range(6000):
    m=bytes(e.ram()[0x7E0000]); S=lambda a: struct.unpack_from('<h',m,a)[0]
    e.data.memory.assign(0x7E14D4,'<u2',200)
    q=S(0x1EC4)
    if q!=L and (q%8==0 or L is None): o.append((S(0x19C2),q))
    L=q; e.step(['Y'] if f%30<3 else [])
print(o[:30])
