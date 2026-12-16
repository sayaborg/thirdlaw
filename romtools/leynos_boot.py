from emu import *
e=Emu('l'); ims=[]
e.run(400); ims.append(e.img())
for i in range(23):
    e.tap('START',4,90); ims.append(e.img())
    if i in (5,8,11,14,17,20,22): open('st_boot_%d.bin'%i,'wb').write(e.save())
sheet(ims,6,'/tmp/l_boot.png',0.6)
r=e.ram(); print({k:len(v) for k,v in r.items()})
