# ヴァルケン：耐久が尽きても消えずに段が替わる物を実機で総当たり（検証 531 章）。使い方：vstages.py 状態…（1 つずつ別の Emu にするので、状態ごとに 1 プロセス）
#  出ている物 1 つずつ、耐久を −1 にして 90 f 進め、同じ枠の処理・絵の表（＋04）・箱（＋08）・耐久を 0・8・40・90 f で並べる。触らずに進めた時と比べて、違う物だけ出す
import sys,struct; sys.path[:0]=['romtools']
from emu import Emu
n=sys.argv[1]; e=Emu('v'); e.load(open('assets/original/romdata/states/%s.bin'%n,'rb').read())
R=lambda: bytes(e.ram()[0x7E0000]); w=lambda m,a: struct.unpack_from('<H',m,a)[0]
def put(a,v): e.data.memory.assign(0x7E0000+a,'<u2',v&0xFFFF)
step=lambda: (put(0x14D4,500),e.step([]))
for _ in range(int(sys.argv[2]) if len(sys.argv)>2 else 2): step()
b=e.em.get_state(); m=R(); seen=set()
def trace(kill):
    e.load(b); 
    if kill is not None: put(kill+0xA,0xFFFF)
    o={}
    for f in range(1,91):
        step()
        if f in(1,8,40,90): o[f]=R()
    return o
base=trace(None)
for s in range(0x1578,0x1800,0x3A):
    h=w(m,s); hp=w(m,s+0xA)
    if h<0x8000 or h in(0xE8E2,0xE90E,0xC120) or not 0<hp<0x7000 or h in seen: continue
    seen.add(h); t=trace(s); q=[tuple(w(t[f],s+k) for k in(0,4,8,0xA)) for f in t]; p=[tuple(w(base[f],s+k) for k in(0,4,8,0xA)) for f in t]
    if q[2][0]==0 and q[3][0]==0: r='消える'
    else: r=' → '.join('%04X 絵%04X 箱%04X 耐久%d'%x for x in q)+' ｜触らない時 %04X 絵%04X 箱%04X'%p[2][:3]
    print(n,'場面',w(m,0x19D0),'枠%04X 処理%04X 絵%04X 箱%04X 耐久%d：'%(s,h,w(m,s+4),w(m,s+8),hp),r)
