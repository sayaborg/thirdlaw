import sys; from emu import *
w=sys.argv[1]; e=Emu(w); ims=[]
if w=='v':
    e.run(1500)
    for i in range(19): e.tap('START',4,100)
    e.run(200)
else:
    e.run(1200)
    for i in range(2): e.tap('START',4,80)
    e.run(60)
st=e.save(); open(f'st_{w}.bin','wb').write(st); print(len(st), st[:64])
for i in range(12): e.run(30); ims.append(e.img())
sheet(ims,4,f'play_{w}.png',0.75)
