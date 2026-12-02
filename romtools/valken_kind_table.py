# ヴァルケン：場面で使う種類ごとに、出す処理 → ひな形 → 当たりの箱・耐久力を引く（解析 68 の 5 章）。ROM の場所は各自の環境に合わせる
import struct, json, re
d=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
B84=lambda a: 4*0x8000+(a-0x8000)
R=lambda a,n: d[3*0x8000+(a&0x7fff):3*0x8000+(a&0x7fff)+n]
t=open('/home/claude/thirdlaw/assets/original/vscenes.js',encoding='utf-8').read()
V,_=json.JSONDecoder().raw_decode(t[t.index('=')+1:].lstrip())
kinds={}
for n,s in V.items():
    if isinstance(s,dict):
        for o in s.get('objs',[]): kinds.setdefault(o[0],set()).add(int(n))
for k in sorted(kinds):
    a=0xD76E+(k-0x5C)
    sp=struct.unpack('<H',d[B84(a):B84(a)+2])[0]
    code=d[B84(sp):B84(sp)+24]
    m=re.search(rb'\xa0(..)\x20[\xa4\x7b]\x82',code,re.S)
    if not m: print(hex(k),sorted(kinds[k]),'spawner',hex(sp),'(no tpl)'); continue
    tp=struct.unpack('<H',m.group(1))[0]; b=R(tp,18); bx=struct.unpack('<H',b[8:10])[0]; hp=struct.unpack('<H',b[10:12])[0]
    box=struct.unpack('<4h',R(bx,8)) if bx>=0x8000 else None
    print(hex(k),sorted(kinds[k]),'spawn',hex(sp),'tpl',hex(tp),'handler',hex(struct.unpack('<H',b[0:2])[0]),'hp',hp,'box',box)
