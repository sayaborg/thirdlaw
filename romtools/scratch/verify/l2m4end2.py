# 検証 255：任務 4 で大きい車が着いたあと、$0602F9CC〜$0602F9D3・$06018A58・罰点・物の数が変わる拍（実）。l2m4end.py と同じ進め方
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_run_m4_12000.st','rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
hp={n:e.peek16(OT+120*n+0x1C) for n in range(13,19)}; last=None
for f in range(3500):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    for n,v in hp.items():
        if L(OT+120*n+4): e.poke8(OT+120*n+0x1C,v>>8); e.poke8(OT+120*n+0x1D,v&255)
    e.step(['RIGHT'] if f%20 else ['RIGHT','B'])
    if f<2400: continue
    row=(bytes(e.peek8(0x0602F9CC+i) for i in range(8)).hex(),'%04X'%e.peek16(0x06018A58),e.peekL16(0x002FFC48),sum(1 for n in range(4,120) if L(OT+120*n+4)),'%08X'%L(OT+120*17+4),e.peekL8(0x002FFC35))
    if row!=last: print(f,'F9CC〜D3',row[0],'A58',row[1],'罰点',row[2],'物',row[3],'車17',row[4],'FC35',row[5])
    last=row
