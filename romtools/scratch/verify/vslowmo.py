# ヴァルケン：時計 $19C2 が 2 f に 1 しか進まない間（ゆっくりになる演出）を実機で測る（検証 566 章）。使い方：python3 vslowmo.py 状態 me|処理（16 進。その物の耐久を 0 にする） [f 数]
#  プ：$82:8A8C（やられた自機）と $82:B3BD（場面 7 の中ボスが倒れたあと）は「LDA $019A・BEQ 自分」で、次の画面の割りこみ（$80:882F が $019A を 1 増やす）まで待つ。だから 1 回りが 2 f になる
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); st,wh=sys.argv[1:3]; N=int(sys.argv[3]) if len(sys.argv)>3 else 200
e.load(open('assets/original/romdata/states/%s.bin'%st,'rb').read()); f0=None; prev=None; o=[]; H=[]
for f in range(1500):
    m=bytes(e.ram()[0x7E0000]); W=lambda a:struct.unpack_from('<H',m,a)[0]; c=W(0x19C2)
    if f0 is None or wh!='me': e.data.memory.assign(0x7E14D4,'<u2',256)
    if f0 is None and f>=60 and prev is not None and c!=prev:
        if wh=='me': e.data.memory.assign(0x7E14D4,'<u2',0); f0=f; slot=0x14CA
        else:
            q=[s for s in range(0x600,0x1A00,2) if W(s)==int(wh,16) and m[s+2]==0x83]
            if q: slot=q[0]; e.data.memory.assign(0x7E0000+slot+0xA,'<u2',0); f0=f
    elif f0 is not None:
        o.append(c-prev); h='%04X'%W(slot)
        if not H or H[-1][1]!=h: H.append((f-f0,h))
    prev=c; e.step([])
    if f0 is not None and f-f0>=N: break
print(st,wh,'倒した f',f0,'10 f ごとの時計の進み',[sum(o[i:i+10]) for i in range(0,len(o),10)],'処理',H)
