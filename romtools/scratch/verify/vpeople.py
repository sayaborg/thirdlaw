# ステージ3 の歩く人（種類 48 副番号 0・2・4、処理 $82:C0D0→C0DC、台本 $83:AB45・AB7B・AB97。＋16 が台本の今の行）：
# 1 人ずつ、横の速さ ＋18〜＋1B が変わった f（C0DC に入ってからの f）と、台本の行（検証 155）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+sys.argv[1],'rb').read())
log=collections.defaultdict(list); st={}; n=int(sys.argv[2]) if len(sys.argv)>2 else 3000
for f in range(n):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step(['RIGHT'] if (f//30)%4 else ['RIGHT','B']); r=e.ram()[0x7e0000]
    for b in range(0x600,0x1A00,2):
        c=rd(r,b)
        if c==0xC0D0: st.pop(b,None); continue
        if c!=0xC0DC: continue
        if b not in st: st[b]=(f,len(log)); 
        k=st[b]; v=round(v32(r,b,0x18),4)
        if not log[k] or log[k][-1][1]!=v: log[k].append((f-k[0],v,'%04X'%rd(r,b+0x16)))
for k,L in log.items(): print('始め f',k[0], L[:16])
