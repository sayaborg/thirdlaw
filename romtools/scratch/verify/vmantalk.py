# ヴァルケン：歩く人（種類 48）の台本が出す会話を実機で見る（検証 517 章）。状態の中から台本 $83:AB7B（副番号 2）の人を探し、会話の窓に出る文の番地を見る
import sys,struct,os; sys.path[:0]=['romtools']
from emu import Emu
D='assets/original/romdata/states/'; e=Emu('v')
r=lambda a: struct.unpack_from('<H',e.ram()[0x7E0000],a)[0]
def men(): return [(o,r(o+0x10),r(o+0x12),r(o+0x22),r(o+0x16)) for o in range(0x700,0x1900,2) if r(o) in(0xC0D0,0xC0DC) and r(o+2)>>8==0x82]
for f in ["st_s3_k0E.bin"] if len(sys.argv)<2 else sorted(os.listdir(D)):
    if not(f.startswith('st_') and f.endswith('.bin')): continue
    try: e.load(open(D+f,'rb').read())
    except Exception: continue
    try: M=men()
    except KeyError: continue
    if M: print(f,'場面',r(0x19D0),[(hex(o),hex(a),b,x,hex(s)) for o,a,b,x,s in M])
# st_s3_k0E の人を副番号 2 の台本に替え、画面の横 200 に置いて数えさせる
e.load(open(D+'st_s3_k0E.bin','rb').read()); W=lambda a,v: [e.data.memory.assign(0x7E0000+a+i,'|u1',(v>>(8*i))&255) for i in(0,1)]
o=men()[0][0]; W(o+0x16,0xAB7B); W(o+0x12,0); W(o+0x22,200); W(o+0x2A,0); p=None
for f in range(400):
    n=r(o+0x12); e.step([]); b=r(0x1B8C); k='%04X'%r(b+0x2A) if r(0x1B7A) and b else None
    if k!=p: print('f',f,'台本の数え',n,'会話',k); p=k
    if k: break
