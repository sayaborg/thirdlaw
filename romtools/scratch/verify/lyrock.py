# レイノス 4a の落ちる物（$2AB8）が自機に当たった時の傷を測る（検証 322 章）。使い方：python3 romtools/scratch/verify/lyrock.py
import sys; sys.path.insert(0,'romtools')
from leynos_watch import emu,mem,w16,s32,D
e=emu(); e.load(open(D+'st_stage2_play.bin','rb').read()); e.run(1)
put=lambda a,v:e.data.memory.assign(0xFF0000+a,'>i2',v-65536 if v>32767 else v); byte=lambda a,v:e.data.memory.assign(0xFF0000+a,'|u1',v&255)
for f in range(60):
    for a in range(0xB3A0,0xB558,0x2C): put(a,0)
    e.step([])
m=mem(e); byte(0xB044,16); a=0xB3A0
for o in range(0,0x2C,2): put(a+o,0)
put(a,0x2AB8); put(a+8,w16(m,0xB038)-50); put(a+0xC,w16(m,0xB03C)); byte(a+0x10,10); byte(a+0x13,7); put(a+0x18,0x1000); hp=16
for f in range(90):
    e.step([]); m=mem(e)
    for x in range(0xB3CC,0xB558,0x2C): put(x,0)
    h=int(m[0xB044])
    if h!=hp: print(f,hp,'→',h,[hex(w16(m,x)) for x in range(0xA950,0xB030,0x2C) if w16(m,x)]); hp=h
