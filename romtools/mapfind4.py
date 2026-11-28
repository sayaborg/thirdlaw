import pickle, numpy as np, struct
from blk import *
grid,bx0,by0=pickle.load(open('grid.pkl','rb'))
e,st=load(); ramb=blocks(st)['RAM']; ram=np.frombuffer(ramb,np.uint8)
W=352; A=0x13001
pairs={}
for r in range(14):
    for c in range(16):
        if len(grid[r][c])==1: pairs.setdefault(int(ram[A+r*W+c]),set()).add(grid[r][c][0])
print('byte->block',{hex(k):v for k,v in pairs.items()})
bl=sorted(set(int(ram[A+r*W+c]) for r in range(14) for c in range(16) if grid[r][c][0]==3)); print('blank cell bytes',[hex(x) for x in bl])
# 16bit の対応表を探す：T[byte]=block
w=np.frombuffer(ramb,np.uint8); 
for stride,fmt in ((2,'<H'),):
    cand=None
    for k,v in pairs.items():
        v=list(v)[0]
        pos=set(i-k*2 for i in range(0,len(ramb)-1) if ramb[i]==(v&255) and ramb[i+1]==(v>>8))
        cand=pos if cand is None else cand&pos
    print('16bit table base candidates:',[hex(x) for x in sorted(cand)][:10])
rom=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
cand=None
for k,v in pairs.items():
    v=list(v)[0]
    pos=set(i-k*2 for i in range(0,len(rom)-1) if rom[i]==(v&255) and rom[i+1]==(v>>8))
    cand=pos if cand is None else cand&pos
print('ROM table candidates:',[hex(x) for x in sorted(cand)][:10])
