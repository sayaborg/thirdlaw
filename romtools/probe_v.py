from emu import *
e=Emu('v'); e.load(open('st_v.bin','rb').read())
def row():
    r=e.ram()[0x7e0000]; return ' '.join(f'{r[a]:02x}' for a in range(0x1b0,0x1d8))
print('      '+' '.join(f'{a&0xff:02x}' for a in range(0x1b0,0x1d8)))
for k,n in [((),3),(('RIGHT',),14),((),6),(('B',),10),((),6)]:
    for i in range(n): e.step(k); print(f'{"".join(x[0] for x in k) or "-":5s} '+row())
