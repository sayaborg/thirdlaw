import pickle, numpy as np
from blk import *
grid,bx0,by0=pickle.load(open('grid.pkl','rb'))
e,st=load(); ram=np.frombuffer(blocks(st)['RAM'],np.uint8); rom=np.frombuffer(open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read(),np.uint8)
G=np.array([[c[0] for c in row] for row in grid])
seqs={'row11':G[11,:14],'row12':G[12,:16],'col0':G[:,0],'col10':G[:,10],'col13':G[:,13],'diag row0':G[0,:4]}
def find(buf,seq,stride,mask=0xff,shift=0):
    n=len(seq); L=len(buf)-(n-1)*stride-1
    ok=np.ones(L,bool)
    for k,v in enumerate(seq): ok&=(buf[k*stride:k*stride+L]==((int(v)>>shift)&mask))
    return np.where(ok)[0]
for name,buf in (('RAM',ram),('ROM',rom)):
    for sn,seq in seqs.items():
        for stride in (1,2,4,8):
            h=find(buf,seq,stride)
            if len(h) and len(h)<50: print(name,sn,'stride',stride,[hex(x) for x in h[:8]])
