# レイノスの実機：番人を倒してから 700 f の間に、得点の合計 $808E がいつ・いくつ増えるか（検証 645 章）。使い方：python3 lybosspoints.py 状態:処理の番地[ …]
import sys,os; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,D
e=emu(); tot=lambda:(lambda m:int('%04X%04X'%(w16(m,0x808E)&0xFFFF,w16(m,0x8090)&0xFFFF)))(mem(e))
for st,h in [a.split(':') for a in sys.argv[1:]]:
    p='assets/original/romdata/states/leynos/'+st+'.bin'; p=p if os.path.exists(p) else D+st+'.bin'; e.load(open(p,'rb').read()); e.step([]); h=int(h,16); s=None
    for f in range(900):
        m=mem(e); s=next((s for s in range(0xB05C,0xB6E0,0x2C) if w16(m,s)&0xFFFF==h),None)
        if s: break
        e.data.memory.assign(0xFFB044,'|u1',16); e.step([])
    if not s: print(st,'%X'%h,'見つからない'); continue
    S=e.save()
    for hp in (None,255):
        e.load(S); e.step([]); a=tot(); L=[]
        if hp: e.data.memory.assign(0xFF0000+s+0x14,'|u1',255)
        for f in range(700):
            e.data.memory.assign(0xFFB044,'|u1',16); e.step([]); b=tot()
            if b!=a: L.append((f,b-a)); a=b
        print(st,'%X'%h,'枠 %X'%s,'倒す' if hp else 'そのまま',L[:14],'今の処理 %X'%(w16(mem(e),s)&0xFFFF),flush=True)
