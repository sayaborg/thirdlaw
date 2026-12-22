# ヴァルケン：場面を始めから読みこませ、配置表（$7EDEA0）を「物が動きだす前」に写して、写し（objects.json）と比べる（検証 329 章）
# 使い方：python3 romtools/scratch/verify/vplace0.py 場面（10 進） [出力の json]
#  始めの場面の番号（ファイルの 0x1663）だけを書きかえた ROM を、リポジトリの外（/tmp）に作って動かす（romtools/scene.py と同じ道）
import sys,os,json; sys.path[:0]=['romtools']
import emu
r=bytearray(open(emu.ROM['v'],'rb').read()); sc=int(sys.argv[1]); r[0x1663]=sc
p='/tmp/vplace_%02x.sfc'%sc; open(p,'wb').write(r); emu.ROM['v']=p
e=emu.Emu('v'); O=json.load(open('assets/original/romdata/scenes/objects.json'))
def tab():
    r=bytes(e.ram()[0x7E0000]); w=lambda a:r[a]|r[a+1]<<8; a=0xDEA0; t=[]
    while w(a)!=0xFFFF and len(t)<300: t.append([w(a),w(a+2),w(a+4),w(a+6)]); a+=8
    return w(0x19D0),t
e.run(1500); first=None; prev=None
for f in range(4200):
    e.step(['START'] if f%104<4 else []); s,t=tab()
    if s==sc and 0<len(t)<300 and any(q[0] or q[1] for q in t):
        if prev!=t and first is None: cand=t; n=0
        elif first is None:
            n+=1
            if n==2: first=t; f0=f; break
    prev=t
if first is None: print('場面',sc,'表が読めない',tab()[0],len(tab()[1])); sys.exit()
o=O.get(str(sc),[]); d=[(i,a,b) for i,(a,b) in enumerate(zip(first,o)) if a!=b]
print('場面',sc,'f',f0,'実機',len(first),'写し',len(o),'ちがう行',len(d)); [print('  ',i,'実機',a,'写し',b) for i,a,b in d]
if len(sys.argv)>2: json.dump(first,open(sys.argv[2],'w'))
