# 検証 542：ヴァルケンの噴射の音 06 が鳴る f を、跳ぶボタンの押し方ごとに並べる。使い方：python3 -W ignore vburnsnd.py 状態 離す長さ 始めに押す長さ
import sys; sys.path[:0]=['romtools']
from emu import Emu
import struct
e=Emu('v'); e.load(open('assets/original/romdata/states/'+sys.argv[1]+'.bin','rb').read()); g=int(sys.argv[2]); hold=int(sys.argv[3])
R=lambda:bytes(e.ram()[0x7E0000]); a=R()[0x100]; o=[]; ph=None
for f in range(90):
    k=['B'] if f<hold or f>=hold+g else []
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step(k); m=R(); h=struct.unpack_from('<H',m,0x14CA)[0]; vy=struct.unpack_from('<h',m,0x14E7)[0]/256
    if h!=ph: o.append('f%d 処理%04X 縦%.2f 燃料%d'%(f,h,vy,m[0x1962])); ph=h
    while a!=m[0x100]:
        a=4 if a==0x13 else a+1
        if m[0x100+a] in(6,0x78): o.append('f%d ♪%02X'%(f,m[0x100+a]))
print(sys.argv[1:],' / '.join(o),'終わりの燃料',m[0x1962])
