import sys; from emu import *
import emu
emu.ROM['v']='/home/claude/rom/valken/patched_11.sfc'
e=Emu('v'); e.load(open('st_sc11_19.bin','rb').read())
ims=[]; mem=e.data.memory
def hp():
    try: mem.assign(0x7e14ca,'|u1',0x20)
    except Exception as ex: print('assign fail',ex); raise
n=int(sys.argv[1]); every=int(sys.argv[2])
for f in range(n):
    hp()
    keys=['Y']
    ph=(f//90)%4
    if ph==0: keys+=['RIGHT']
    elif ph==1: keys+=['UP']
    elif ph==2: keys+=['LEFT','B']
    else: keys+=['RIGHT','UP']
    if f%7==0: keys=[k for k in keys if k!='Y']+['START'] if False else keys
    e.step(keys)
    if f%every==every-1: ims.append(e.img())
    if f%1500==1499: open(f'st_boss_{f+1}.bin','wb').write(e.save())
sheet(ims,6,'boss.png',0.5)
