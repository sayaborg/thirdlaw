import sys, os, pickle
sys.path.insert(0,'/home/claude/thirdlaw/romtools'); sys.path.insert(0,'.')
import capture
from inject import e, R, rd16, inject, w16
e.load(open('st_sc07_play.bin','rb').read()); e.run(2); r=R()
slot=[s for s in range(0x1578,0x1800,0x3a) if rd16(r,s)==0][0]
inject(slot,0xA004,40,60,{0x12:1,0x2a:0,0x30:0}); capture.EVERY=1
for f in range(60):
    w16(slot+0x22,40); w16(slot+0x26,60); w16(slot+0x0A,300); e.step([]); capture.tick()
    rr=R(); hs={hex(s):'%04X'%rd16(rr,s) for s in range(0x1286,0x1800,0x3a) if rd16(rr,s) in (0xB8E3,)}
    if hs and f%5==0: print(f, hs, capture.SLOTLAB)
print({('%d/%s'%k):len(v) for k,v in capture.STORE.items()})
pickle.dump(dict(capture.STORE), open('cap/all_bomb.pkl','wb'))
