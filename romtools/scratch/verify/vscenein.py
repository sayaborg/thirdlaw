"""検証 582：ミッションの始めに自然に入った時の、面の始めの明るさ（ヴァルケン）。会話・案内の画面は START で送る。 python3 vscenein.py 状態 [f] [絵の f]"""
import sys; sys.path[:0]=['romtools']
from emu import Emu
from PIL import Image
st=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 2500; pic=int(sys.argv[3]) if len(sys.argv)>3 else 140
e=Emu('v'); e.load(open('assets/original/romdata/states/%s.bin'%st,'rb').read()); L=[]; z=None
for f in range(N):
    m=bytes(e.ram()[0x7E0000]); L.append((m[0x19C2]|m[0x19C3]<<8, round(float(e.em.get_screen()[:,:,:3].mean()),1)))
    if f==pic: Image.fromarray(e.em.get_screen()[:,:,:3].copy()).save('/tmp/vin_%s.png'%st)
    if z is None and f and L[f][0]<L[f-1][0]: z=f
    if z and L[f][1]>1 and L[f][0]>0 and f>z+3:
        a=f; o=[]
        for k in range(40): e.step([]); o.append(round(float(e.em.get_screen()[:,:,:3].mean()),1))
        print(st,'時計が 0 に戻る f',z,'絵が出る f',a,'時計',L[f][0],'1 f ごとの明るさ',[L[f][1]]+o[:12],'… 40 f 後',o[-1]); break
    e.step(['START'] if f>200 and f%60<4 else [])
else: print(st,'出ない',L[-1])
