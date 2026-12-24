"""検証 582：ヴァルケンで自機をやられさせ、やり直しの面の始めの明るさ（画面が黒から何 f で明るくなるか）と場面の番号を測る。 python3 vretryfade.py 状態 [f]"""
import sys; sys.path[:0]=['romtools']
from emu import Emu
import os, warnings; warnings.filterwarnings('ignore')
st=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 900
e=Emu('v'); e.load(open('assets/original/romdata/states/%s.bin'%st,'rb').read()); e.run(1)
R=lambda:bytes(e.ram()[0x7E0000]); w=lambda m,a:m[a]|m[a+1]<<8
def lum(): return round(float(e.em.get_screen()[:, :, :3].mean()),1)
m=R(); L=[]
for f in range(N):
    if f<3: e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',0)
    e.step(['START','A'] if f>400 and f%40<4 and L[-1][2]==0 else []); m=R(); L.append((lum(),w(m,0x19C2),w(m,0x14D4)))
import itertools
print(st)
o=[(k,len(list(g))) for k,g in itertools.groupby((int(min(q[0],40)//8),q[2]>0) for q in L)]
f=0
for k,n in o:
    if n>5 or 1: print('  f%d〜 明るさの段 %d 耐久 %s（%d f）時計 %d'%(f,k[0],'有' if k[1] else '0',n,L[f][1]))
    f+=n
z=[i for i in range(1,N) if L[i][1]<L[i-1][1] and L[i][1]<4]
for i in z:
    j=next((k for k in range(i,N) if L[k][0]>1),None)
    if j: print('  時計が 0 に戻る f',i,'絵が出る f',j,'時計',L[j][1],'そこから 4 f ごとの明るさ',[L[k][0] for k in range(j,min(N,j+60),4)])
