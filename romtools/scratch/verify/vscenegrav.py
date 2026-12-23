# ヴァルケン：場面を始めから読みこませ、場面の重さ $1958 を出す（検証 523 章）。使い方：python3 vscenegrav.py 場面（10 進）。/tmp/vplace_XX.sfc は vplace0.py が作る
import sys,struct; sys.path[:0]=['romtools']
import emu
sc=int(sys.argv[1]); emu.ROM['v']='/tmp/vplace_%02x.sfc'%sc; e=emu.Emu('v'); e.run(1500)
for f in range(420): e.step(['START'] if f%104<4 and f<300 else [])
m=bytes(e.ram()[0x7E0000]); W=lambda a:struct.unpack_from('<H',m,a)[0]; print('場面',W(0x19D0),'重さ $1958 = 0x%04X = %.4f px/f²'%(W(0x1958),W(0x1958)/65536))
