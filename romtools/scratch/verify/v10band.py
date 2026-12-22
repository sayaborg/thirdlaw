# ヴァルケン場面 10：印 $7E19D4 を立てた時、画面の中にもう入っている種類 12 は出ず、まわりの帯に入った物だけ出るか（検証 329 章）
# 使い方：python3 romtools/scratch/verify/v10band.py 状態
import sys; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/'+sys.argv[1]+'.bin','rb').read()); e.run(2)
def R():
    r=bytes(e.ram()[0x7E0000]); return lambda a:r[a]|r[a+1]<<8
def put(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',v>>8)
def zone(x,y): return '中' if -16<=x<272 and -16<=y<240 else '帯' if -48<=x<304 and -48<=y<272 else '外'
w=R(); T=[]; a=0xDEA0
while w(a)!=0xFFFF: T.append((w(a),w(a+2),w(a+4),w(a+6))); a+=8
print('場面',w(0x19D0),'印',w(0x19D4),'カメラ',w(0x1BC),w(0x1BE)); old={i:w(0x4208+2*i) for i in range(len(T))}
near=[(i,t[1],t[2],zone(t[1]-w(0x1BC),t[2]-w(0x1BE)),old[i]) for i,t in enumerate(T) if t[0]==0x12 and abs(t[1]-w(0x1BC)-128)<=190]; print('種類 12 で横が ±190 の物',near)
for f in range(int(sys.argv[2]) if len(sys.argv)>2 else 120):
    put(0x19D4,1); put(0x14D4,256); e.step(sys.argv[3].split('+') if len(sys.argv)>3 else []); w=R()
    for i,t in enumerate(T):
        m=w(0x4208+2*i)
        if m!=old[i]:
            old[i]=m
            if t[0]==0x12: print(f,'件',i,t[1:3],'出た' if m else '印が消えた',zone(t[1]-w(0x1BC),t[2]-w(0x1BE)),'カメラ',w(0x1BC),w(0x1BE))
