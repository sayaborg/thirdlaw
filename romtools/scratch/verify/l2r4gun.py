# レイノス2 飛ぶ艇 $060A05D0・05D4・013C（表 $06039C02）：難しさごとの狙い直しの間 r10+26 と腕の回る量 r10+28 を、銃の角 r11+12／+14 の動きで測る（検証 332 章）
# 使い方：python3 romtools/scratch/verify/l2r4gun.py 状態 [f の数]   （GL は物が出た時の値が r10 に残る。書きかえて比べる値は WR=GL の行）
import sys,os,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824; e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1); N=int(sys.argv[2]) if len(sys.argv)>2 else 700
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v&32768 else v
def W16(a,v): e.poke8(a,(v>>8)&255); e.poke8(a+1,v&255)
RE=[300,240,150,120,90,30]; TN=[4,8,12,16,20,28]; wr=int(os.environ.get('WR','0'))
g=next((n for n in range(4,200) if L(OT+120*n+4)==0x060A0708),None); print('物',g)
if g is None: sys.exit()
b=OT+120*g-36
if wr: W16(b+26,RE[wr-1]); W16(b+28,TN[wr-1])
print('r10+26',e.peek16(b+26),'+28',e.peek16(b+28),'+30',e.peek16(b+30),'r9+14',e.peek16(b+94))
pa=None; pw=None; step=collections.Counter(); re=[]
for f in range(N):
    W16(OT+360+0x1C,700); W16(b+36+8+20,1202); e.step(['LEFT'] if (f//90)%2 else ['RIGHT'])
    if L(OT+120*g+4)!=0x060A0708: print('消えた',f); break
    a,w,c=s16(e.peek16(b+36+8+14)),s16(e.peek16(b+88)),e.peek16(b+90)
    if pa is not None and a!=pa: step[abs(a-pa)]+=1
    if pw is not None and c>pw: re.append(f)
    pa,pw=a,c
print('角の 1 f の変わり',step.most_common(5),'狙い直した f',re[:12])
