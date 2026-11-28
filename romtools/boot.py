import sys; from emu import *
w=sys.argv[1]; e=Emu(w); ims=[]
for i in range(16):
    e.run(120); ims.append(e.img())
print(ims[0].size, {hex(k):len(v) for k,v in e.ram().items()})
sheet(ims,4,f'boot_{w}.png',0.6)
