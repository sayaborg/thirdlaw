import sys,pickle; from emu import *
w=sys.argv[1]; e=Emu(w); ims=[]
e.run(1500 if w=='v' else 1200)
for i in range(24):
    e.tap('START',4,100 if w=='v' else 80); ims.append(e.img())
sheet(ims,6,f'nav_{w}.png',0.5)
open(f'st_{w}_nav.bin','wb').write(e.save())
