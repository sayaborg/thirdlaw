# ヴァルケン：状態の主記憶にある地図の、範囲の中のますの属性（ビット 7 が立つ＝当たる。下の 3 ビットが種類：0 床、4 天井、2 右へ・6 左へ押し出す壁。$82:8602 の表。設計の見直し 95）。使い方：python3 … 状態 地図の横のます数 x0 x1 y0 y1（px）
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/%s.bin'%sys.argv[1],'rb').read()); m=bytes(e.ram()[0x7E0000]); w=int(sys.argv[2]); x0,x1,y0,y1=map(int,sys.argv[3:7])
for Y in range(y0,y1,16): print(Y,' '.join('%02x'%a if (a:=m[0x11112+t])&0x80 else ' .' for X in range(x0,x1,16) for i in [(Y>>4)*w+(X>>4)] for t in [m[0x12B92+i]|(m[0x11312+(i>>3)]>>(7-(i&7))&1)<<8] if t<512))
