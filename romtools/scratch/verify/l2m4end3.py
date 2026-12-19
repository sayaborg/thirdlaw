# 検証 286：任務 4 で大きい車が「着いた」あと、印 $060FB7FE が 16 → 20（負けの道）になり、負けの画面になるか（実。271.2 の【未】）。l2m4end2.py と同じ進め方
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_run_m4_12000.st','rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
hp={n:e.peek16(OT+120*n+0x1C) for n in range(13,19)}; last=None
for f in range(int(sys.argv[1]) if len(sys.argv)>1 else 3600):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)   # 自機の耐久を保つ（l2m4end2.py と同じ）
    for n,v in hp.items():
        if L(OT+120*n+4): e.poke8(OT+120*n+0x1C,v>>8); e.poke8(OT+120*n+0x1D,v&255)   # 車の耐久を保つ（着く道だけを通す）
    e.step(['RIGHT'] if f%20 else ['RIGHT','B'])
    if f<2400: continue
    row=('%02X'%e.peek8(0x060FB7FE),'%02X'%e.peek8(0x060FB7ED),'%04X'%e.peek16(0x06018A58),'%08X'%L(OT+120*17+4),e.peekL8(0x002FFC35),e.peekL8(0x002FFC02))
    if row!=last: print(f,'FB7FE',row[0],'FB7ED',row[1],'会話',row[2],'車17',row[3],'FC35',row[4],'FC02',row[5]); e.img().save('/tmp/l2m4end3_%d.png'%f)
    last=row
e.img().save('/tmp/l2m4end3_last.png')
