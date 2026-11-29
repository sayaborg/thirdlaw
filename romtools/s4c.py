from s3obs3 import *
e.load(open('st_s3_next.bin','rb').read())
snaps=[]
for f in range(1800):
    r=R()
    if r[0x3ce]!=64: e.step(['START'] if f%30<4 else [])
    else: w16(0x14d4,256); e.step([])
    if f%60==0: snaps.append(bytes(R()[:0x2000]))
import numpy as np
A=np.array([[s[a]|(s[a+1]<<8) for a in range(0,0x2000,2)] for s in snaps]).astype(int)
for i in range(A.shape[1]):
    d=np.diff(A[:,i])
    if (d<=0).all() and (d<0).sum()>=10 and A[0,i]-A[-1,i]<4000: print('dec %04X'%(i*2),A[::5,i])
    if (d>=0).all() and (d>0).sum()>=20 and A[-1,i]-A[0,i]<4000 and i*2 not in (): print('inc %04X'%(i*2),A[::5,i])
