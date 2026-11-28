import sys; from emu import *
import emu
r=bytearray(open(emu.ROM['v'],'rb').read()); sc=int(sys.argv[1],16); r[0x1663]=sc
p=f'/home/claude/rom/valken/patched_{sc:02x}.sfc'; open(p,'wb').write(r); emu.ROM['v']=p
e=Emu('v'); e.run(1500); ims=[]
for i in range(int(sys.argv[2]) if len(sys.argv)>2 else 24):
    e.tap('START',4,100); ims.append(e.img())
    if i in (7,11,15,19,23): open(f'st_sc{sc:02x}_{i}.bin','wb').write(e.save())
sheet(ims,6,f'scene_{sc:02x}.png',0.5)
