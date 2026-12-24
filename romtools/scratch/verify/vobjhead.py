# ヴァルケン：配置表の写し（objects.json）の頭が、主記憶の表の頭 $7E:DEA0 と合うか（取り出し objtable.py は終わりから逆にたどるので、頭が欠けうる）を見る（検証 609 章）。使い方：python3 vobjhead.py
import json,struct,glob,sys,warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'romtools')
from emu import Emu
o=json.load(open('assets/original/romdata/scenes/objects.json')); e=Emu('v')
S={'0':'st_v2','1':'st_sc01_23','2':'st_sc02_23','3':'st_s3_in','4':'st_s4_idle','7':'st_sc07_play','9':'st_sc09_idle','10':'st_sc10_play','11':'st_sc11_play','12':'st_sc12_play','13':'st_sc13_play','16':'st_sc16_play'}
for n,s in S.items():
    for f in glob.glob('assets/original/romdata/states/%s.bin'%s)or glob.glob('assets/original/romdata/states/st_s2_inside.bin'):
        e.load(open(f,'rb').read()); e.step([]); r=bytes(e.ram()[0x7E0000]); rows=o[n]['recs'] if isinstance(o[n],dict) else o[n]; b=b''.join(struct.pack('<4H',*q) for q in rows)
        i=r.find(b[-40:]); 
        if i<0: print(n,s,'無し'); continue
        i=i+40-len(b); print(n,s,len(rows),'$%04X'%i,'前',[hex(v) for v in struct.unpack_from('<8H',r,i-16)],'同じ',r[i:i+len(b)]==b,'後',hex(struct.unpack_from('<H',r,i+len(b))[0]))
