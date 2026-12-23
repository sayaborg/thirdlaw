# ヴァルケン：実機の配置表（$7EDEA0。8 バイト：種類・横・縦・副番号）を全部の場面で読み、写し（objects.json）と比べる（検証 329 章）
# 使い方：python3 romtools/scratch/verify/vplace.py
import sys,glob,os,json; sys.path[:0]=['romtools']
from emu import Emu
e=Emu('v'); O=json.load(open('assets/original/romdata/scenes/objects.json')); seen={}
for f in sorted(glob.glob('assets/original/romdata/states/st_*.bin')):
    try: e.load(open(f,'rb').read()); e.run(1)
    except Exception: continue
    r=bytes(e.ram()[0x7E0000]); w=lambda a:r[a]|r[a+1]<<8
    s=w(0x19D0); a=0xDEA0; t=[]
    while w(a)!=0xFFFF and len(t)<300: t.append((w(a),w(a+2),w(a+4),w(a+6))); a+=8
    d=seen.setdefault(s,{}); d.setdefault(tuple(t),[]).append(os.path.basename(f))
for s in sorted(seen):
    o=[tuple(q) for q in O.get(str(s),[])]
    for t,fs in seen[s].items():
        x=set(o)-set(t); y=set(t)-set(o)
        print('場面',s,'状態',len(fs),fs[0],'実機',len(t),'写し',len(o),'同じ' if list(t)==o else 'ちがう 写しだけ%s 実機だけ%s'%(sorted(x)[:4],sorted(y)[:4]))
