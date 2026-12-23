# ヴァルケン ステージ3：隔壁（種類 40）の右に居る歩兵の弾が、左の自機に当たるか。歩兵のほかの敵は消す（検証 474 章）。使い方：python3 vwallshot.py
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/st_s3_at_4A.bin','rb').read())
for a in range(0x1578,0x17F7,0x3A):  # 歩兵と隔壁と付属だけ残す
    if struct.unpack_from('<H',e.ram()[0x7E0000],a)[0]==0xC217: e.data.memory.assign(0x7E0000+a,'<u2',0)
last=300
for f in range(520):
    e.step([]); m=bytes(e.ram()[0x7E0000]); W=lambda a: struct.unpack_from('<h',m,a)[0]
    inf=[W(a+0x22)+W(0x19CC) for a in range(0x1578,0x17F7,0x3A) if (W(a)&0xffff) in(0xC170,0xC183,0xC1A0)]
    if W(0x14D4)!=last: print(f,'耐久',last,'→',W(0x14D4),'歩兵の横',inf,'自機',W(0x14EC)+W(0x19CC))
    last=W(0x14D4)
