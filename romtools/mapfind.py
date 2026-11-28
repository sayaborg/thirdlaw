from blk import *
e,st=load(); b=blocks(st); ram=b['RAM']; vram=b['VRA']; R,_=regs(b['PPU']); r=R[0]
rom=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
T=blocktable(ram); inv={}
for i,t in enumerate(T): inv.setdefault(t,[]).append(i)
def entry(tx,ty):
    scr=(tx//32)%2; wa=(r['sc']+scr*0x400+(ty%32)*32+(tx%32))&0x7fff; return vram[wa*2]|(vram[wa*2+1]<<8)
h,v=r['h'],r['v']; bx0=h//16; by0=v//16
grid=[]
for by in range(by0,by0+14):
    row=[]
    for bx in range(bx0,bx0+16):
        tx=(bx*2)%64; ty=(by*2)%32; key=(entry(tx,ty),entry(tx+1,ty),entry(tx,ty+1),entry(tx+1,ty+1)); row.append(inv.get(key,[-1]))
    grid.append(row)
for row in grid: print(' '.join('%3d'%c[0] for c in row))
print('ambiguous cells:',sum(len(c)>1 for row in grid for c in row),'unmatched:',sum(c[0]<0 for row in grid for c in row))
import pickle; pickle.dump((grid,bx0,by0),open('grid.pkl','wb'))
