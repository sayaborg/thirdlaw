from s3obs3 import *
e.load(open('st_s3_room.bin','rb').read())
X,Y=1664,128; hits=[]; 
for f in range(900):
    r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be)
    w16(0x14ec,X-cx); w16(0x14f0,Y-cy); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); w16(0x14d4,2000)
    e.step([]); r=R(); d=rd16(r,0x14d4)-2000
    if d: hits.append((f,d,'%04X'%rd16(r,0x1578+0x30),rd16(r,0x1578+0x36)))
from collections import Counter
print('被害の種類',Counter(h[1] for h in hits)); 
b=[h for h in hits if h[1]==-28]; print('レーザー: 回数',len(b),'最初',b[:2],'最後',b[-2:])
