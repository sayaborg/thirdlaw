# レイノス2：主記憶の写しから、装甲 9（傷 0）か耐久 30000 を書く始めの処理を全部拾い、その処理を指す所（親）と、撃たれる箱を並べる（検証 534 章）。使い方：python3 l2armorkids.py
import struct
U=lambda r,a:struct.unpack('>H',r[a:a+2])[0]; I=lambda r,a:struct.unpack('>I',r[a:a+4])[0]
def const(r,a,reg=0):   # a の直前 6 命令のうち、r0 に入れた定数
    for b in range(a-2,a-14,-2):
        x=U(r,b)
        if x>>8==0x90: return U(r,b+4+2*(x&255))
        if x>>8==0xE0: return x&255
for M in range(1,8):
    r=open('/tmp/l2wram%d.bin'%M,'rb').read()
    for a in range(0x20000,0xB0000,2):
        if U(r,a) not in (0x81BA,0x81BB): continue   # mov.w r0,@(20|22,r11)
        v=const(r,a); hp=U(r,a)==0x81BA
        if not (v==30000 if hp else v==9): continue
        top=a
        while top>a-0x80 and not any(I(r,q)==0x6000000+top for q in range(0x20000,0xB0000,4) if r[q]==6): top-=2
        ref=['%X'%(0x6000000+q) for q in range(0x20000,0xB0000,4) if I(r,q)==0x6000000+top][:4]; box=None
        for b in range(a,a+0x40,2):
            if U(r,b)==0x1908 and U(r,b-2)>>8==0xD0:
                p=I(r,((b-2+4)&~3)+4*(U(r,b-2)&255))
                if 0x6020000<=p<0x60B0000: box=[x//16 if x is not None else x for x in struct.unpack('>4h',r[p-0x6000000:p-0x6000000+8])]
                break
        print('任務',M,'%X'%(0x6000000+a),'耐久 30000' if hp else '装甲 9','始め %X'%(0x6000000+top),'指す所',ref,'箱（中心横・半幅・中心縦・半高）',box)
