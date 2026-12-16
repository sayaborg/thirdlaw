from s3obs3 import *
def hold(n):
    r=R(); X,Y=ppos(r)
    for f in range(n):
        r=R(); cx,cy=rd16(r,0x1bc),rd16(r,0x1be); w16(0x14ec,X-cx); w16(0x14f0,Y-cy); wv(0x14ca+0x18,0); wv(0x14ca+0x1c,0); w16(0x14d4,256); e.step([])
