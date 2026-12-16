# ヴァルケン場面 10：空いた物の枠の処理を $82:C9E5 にして右へ歩き、崩れる岩の書きかえを確かめる（解析 74）。st_sc10_play.bin を使う
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); e.load(open(S+'st_sc10_play.bin','rb').read()); e.run(1)
M=e.data.memory
def w16(a,v): M.assign(0x7e0000+a,'<u2',int(v)&0xffff)
def R(): return e.ram()[0x7e0000]
r16=lambda w,a: w[a]|w[a+1]<<8
def region(w):
    W=r16(w,0x1A50); out=[]
    for y in range(16,20):
        out.append(' '.join('%03x'%(w[0x12B92+y*W+x]|(((w[0x11312+((y*W+x)>>3)]>>(7-((y*W+x)&7)))&1)<<8)) for x in range(22,27)))
    return out
w=R(); pal0=bytes(w[0x640A+12*32:0x640A+13*32])
slot=0x15B2
w16(slot,0xC9E5); w16(slot+2,0x8283)
for f in range(3000):
    w16(0x14D4,256)
    e.step(['RIGHT'] if f%200<190 else ['RIGHT','B'])
    w=R()
    if r16(w,0x19D4):
        print('fired at f',f,'cam',r16(w,0x19CC),r16(w,0x19CE),'shake',r16(w,0x19A6)); break
else: print('not fired; cam',r16(w,0x19CC), 'slot', hex(r16(w,slot)))
e.img().save('/tmp/ev0.png')
for k in range(40): e.step([])
w=R(); print('\n'.join(region(w))); print('pal12 changed', pal0!=bytes(w[0x640A+12*32:0x640A+13*32]))
for i in range(82):
    b=0x6BE+i*0x3A
    if r16(w,b): print(i, hex(b), 'h=%04x b=%04x'%(r16(w,b),r16(w,b+2)), 'x',r16(w,b+0x22),'y',r16(w,b+0x26))
e.img().save('/tmp/ev1.png')
W=r16(w,0x1A50)
for y in range(14,22):
    print(y, ' '.join('%02x'%w[0x11112+(w[0x12B92+y*W+x]|(((w[0x11312+((y*W+x)>>3)]>>(7-((y*W+x)&7)))&1)<<8))] for x in range(19,30)))
