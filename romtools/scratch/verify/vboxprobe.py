# ヴァルケン：物の当たる範囲を実機で測る。自機の弾を物のまわりの点へ置き、耐久が減った点を並べる（検証 339 章）
# 使い方：python3 romtools/scratch/verify/vboxprobe.py 状態 処理（16 進、コンマ区切り） [刻み px] [広さ px]
import sys; sys.path.insert(0,'romtools')
from emu import Emu
n=sys.argv[1]; hs={int(x,16) for x in sys.argv[2].split(',')}; st=int(sys.argv[3]) if len(sys.argv)>3 else 8; R=int(sys.argv[4]) if len(sys.argv)>4 else 48
e=Emu('v'); e.load(open('assets/original/romdata/states/%s.bin'%n,'rb').read())
def P(a,v): e.data.memory.assign(0x7E0000+a,'|u1',v&255); e.data.memory.assign(0x7E0000+a+1,'|u1',v>>8&255)
mem=lambda:e.ram()[0x7E0000]
W=lambda m,a:m[a]|m[a+1]<<8
S=lambda m,a:(W(m,a)^0x8000)-0x8000
todo=[(dx,0) for dx in range(-R,R+1,st)]+[(0,dy) for dy in range(-R,R+1,st)]
base=None; res={}; t=0; cur=None; box=set(); bb=set()
axis=0; cx=cy=0
# 1 回目：中心を、箱の表の真ん中に取る（表の値は測る点を選ぶのにだけ使う）
while t<6000 and todo:
    m=mem(); tg=[s for s in range(0x1578,0x17BC,0x3A) if W(m,s) in hs and 0x8000<=W(m,s+8)!=0x8026]
    if not tg: e.step(['Y'] if t%3==0 else []); t+=1; continue
    s=tg[0]; b=W(m,s+8); q=0x18000+b-0x8000
    if base is None:
        rom=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read(); r=[int.from_bytes(rom[q+i:q+i+2],'little',signed=True) for i in(0,2,4,6)]
        base=(r[0]+r[1]//2,r[2]+r[3]//2); print(n,'箱の表 %04X'%b,r)
    P(s+0xA,4000); P(0x14D4,256)
    bl=[a for a in range(0x10F0,0x1286,0x3A) if W(m,a) and W(m,a+0xA)>0]
    if bl and cur is None:
        d=todo[0]; a=bl[0]; bb.add(W(m,a+8)); P(a+0x18,0);P(a+0x1A,0);P(a+0x1C,0);P(a+0x1E,0)
        P(a+0x22,S(m,s+0x22)+base[0]+d[0]); P(a+0x26,S(m,s+0x26)+base[1]+d[1])
        for c in bl[1:]: P(c,0)
        x=S(m,s+0x22)+base[0]+d[0]; y=S(m,s+0x26)+base[1]+d[1]
        if not(0<x<255 and 0<y<223): res[d]='外'; todo.pop(0); P(a,0); e.step([]); t+=1; continue
        e.step([]); t+=1; m=mem(); res[d]='当' if W(m,s+0xA)<4000 else '・'; todo.pop(0); P(a,0); e.step([]); t+=1; continue
    e.step(['Y'] if t%3==0 else []); t+=1
if base:
    print(' 弾の箱',['%04X'%v for v in bb],'横',' '.join('%d%s'%(base[0]+d[0],v) for d,v in res.items() if d[1]==0)); print(' 縦',' '.join('%d%s'%(base[1]+d[1],v) for d,v in list(res.items())[len([1 for d in res if d[1]==0]):]))
else: print(n,'的がいない')
