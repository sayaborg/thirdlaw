# ヴァルケン場面 7：始めから右へ進んで、配置表のどの行がいつ出るか（検証 387 章）。使い方：python3 … 状態 フレーム数 ボタン+…
import sys; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/'+sys.argv[1]+'.bin','rb').read()); e.run(1)
def R():
    r=bytes(e.ram()[0x7E0000]); return lambda a:r[a]|r[a+1]<<8
def put(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',v>>8)
w=R(); T=[]; a=0xDEA0
while w(a)!=0xFFFF: T.append((w(a),w(a+2),w(a+4),w(a+6))); a+=8
old=[w(0x4208+2*i) for i in range(len(T))]; print('場面',w(0x19D0),'行',len(T),'カメラ',w(0x1BC),w(0x1BE),'自機の画面',w(0x14CA+0x22),w(0x14CA+0x26),'もう出た行',[T[i] for i in range(len(T)) if old[i]])
print('始めの近くの行',[(hex(t[0]),*t[1:]) for t in T if t[1]<1200])
for f in range(int(sys.argv[2])):
    put(0x14D4,256); e.step(sys.argv[3].split('+') if f%40<30 or len(sys.argv)<5 else sys.argv[4].split('+')); w=R()
    for i,t in enumerate(T):
        m=w(0x4208+2*i)
        if m!=old[i]:
            old[i]=m; print(f,'行',i,hex(t[0]),t[1:],'出た' if m else '印が消えた','カメラ',w(0x1BC),w(0x1BE))
    if f%200==0: print('  f',f,'カメラ',w(0x1BC),w(0x1BE))
