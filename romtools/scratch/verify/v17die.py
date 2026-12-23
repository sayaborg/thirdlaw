"""場面 17 の最後の敵を倒したあとの画面と物の動き（部品・芯を順に壊し、芯が 0 になってからを撮る）。設計の見直し 111。
リポジトリの根で動かす：python3 romtools/scratch/verify/v17die.py 出力の置き場 [撮るフレーム数]"""
import sys,struct,os; sys.path[:0]=['romtools']
from emu import Emu,sheet
O=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 700; os.makedirs(O,exist_ok=True)
e=Emu('v'); u=lambda a: struct.unpack_from('<H',e.ram()[0x7E0000],a)[0]
def W(a,v): e.data.memory.assign(0x7E0000+a,'<u2',v&0xFFFF)
e.load(open('assets/original/romdata/states/st_sc17_fight.bin','rb').read())
S=range(0x610,0x1A00,0x3A); CORE=0x169A
def live(): return {a:'%02X:%04X'%(u(a+2)&0xFF,u(a)) for a in S if u(a)>=0x8000 and u(a+2) in(0x8283,0x8483)}
def run(n):
    for f in range(n): W(0x14D4,400); e.step([])
run(60)
for p in (0x15EC,0x1660,0x16D4): W(p+10,-1); run(150); print('%X を壊した'%p,'$84',u(0x84),live())
f=0
while not(u(CORE)==0xDDC9 and u(0x84)>=2) and f<1500: run(1); f+=1
W(CORE+0x2C,-1); W(CORE+10,-1); old=live(); pics=[]; print('芯を 0 に',old)
for f in range(N):
    W(0x14D4,400); e.step([]); n=live()
    if f%10==0: pics.append(e.img())
    ch={('%X'%a):(old.get(a,'-'),n.get(a,'-')) for a in set(old)|set(n) if a>=0x1286 and old.get(a)!=n.get(a)}
    if ch: print(f,'場面',u(0x1A),'画面',u(0x19CC),u(0x19CE),ch)
    old=n
sheet(pics,10,O+'/die.png',1)
