"""ヴァルケン場面 15（大統領の部屋）：飛びこんだ時の爆発（9DA8）と破片（9E2B）の、画面の場所と速さを時計ごとに出す（試作 520）。使い方：python3 -W ignore romtools/scratch/verify/v15room.py"""
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/st_sc15_s15.bin','rb').read())
W=lambda m,a:struct.unpack_from('<H',m,a)[0]; last=None
for f in range(300):
    m=bytes(e.ram()[0x7E0000]); t=W(m,0x1B7A)!=0; c=W(m,0x19C2)
    if m[0x19D0]==15 and c<70 and c!=last:
        last=c; r=[]
        for a in range(0x600,0x1A00,2):
            if W(m,a) in (0x9E2B,0x9DA8) and W(m,a+2)&0xff7f==0x8203 or W(m,a) in(0x9E2B,0x9DA8): r.append((hex(a)[2:],'F' if W(m,a)==0x9E2B else 'B',W(m,a+0x22),W(m,a+0x26),struct.unpack_from('<i',m,a+0x18)[0]/65536,struct.unpack_from('<i',m,a+0x1c)[0]/65536))
        if c%4==3 or c<12: print(c,W(m,0x1958),[(q[0],q[1],q[2],q[3],round(q[4],2),round(q[5],2)) for q in r])
    e.step(['A'] if t and f%16<3 else [])
