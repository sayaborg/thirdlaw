import numpy as np
from blk import *
ids=np.load('map_ids.npy'); e,st=load(); ramb=blocks(st)['RAM']; ram=np.frombuffer(ramb,np.uint8).astype(int)
rom=np.frombuffer(open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read(),np.uint8).astype(int)
# 床の上面の行を探す：行37が最初に全部埋まる行
print('row36 sample',[hex(x) for x in ids[36,100:116]]); print('row37 sample',[hex(x) for x in ids[37,100:116]]); print('row38',[hex(x) for x in ids[38,100:116]])
from collections import Counter
floor=[i for i,_ in Counter(ids[37].tolist()).most_common(6)]; print('floor-top ids',[hex(x) for x in floor])
empty=[0x00,0x52,0x53,0x54]; beam=[0x1c4,0x50,0x51]
def search(buf,name,stride,off):
    L=len(buf)-(600)*stride
    def col(i): return buf[(i+off)*stride:(i+off)*stride+L]
    ok=np.ones(L,bool); e0=col(empty[0])
    for i in empty[1:]: ok&=(col(i)==e0)
    b0=col(beam[0])
    for i in beam[1:]: ok&=(col(i)==b0)
    ok&=(b0!=e0)
    for i in floor[:3]: ok&=(col(i)!=e0)
    idx=np.where(ok)[0]; print(name,'stride',stride,'off',off,len(idx),[hex(x) for x in idx[:12]])
    return idx
for buf,name in ((ram,'RAM'),(rom,'ROM')):
    for stride in (1,2):
        for off in (0,34): search(buf,name,stride,off)
