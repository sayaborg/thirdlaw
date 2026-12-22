# ヴァルケン：ひな形を写して物を出す所（$84:82A4・$84:827B）を全部拾い、ひな形 → 処理と、文書・試作に番地があるかを並べる（検証 334.7）
# 使い方：python3 romtools/scratch/verify/vchild2.py
import sys,glob; sys.path[:0]=['romtools/scratch/verify']
import vchild as V; R,o,w=V.R,V.o,V.w
import collections
src=''.join(open(f,errors='ignore').read() for f in glob.glob('docs/handoff/*.md')+glob.glob('docs/project-archive/**/*.md',recursive=True)).upper(); code=''.join(open(f,errors='ignore').read() for f in glob.glob('src/*.js')).upper()
H=collections.defaultdict(list)
for bank in range(0x80,0x88):
    for a in range(0x8000,0xFFF0):
        p=o(bank,a)
        hit=None
        if bank==0x84 and R[p]==0x20 and w(p+1) in(0x82A4,0x827B): hit='J'
        elif R[p]==0x22 and R[p+3]&0x7F==4 and w(p+1) in(0x82A4,0x827B,0x82A0,0x8277): hit='L'
        if not hit: continue
        y=None
        for q in range(p-3,p-24,-1):
            if R[q]==0xA0 and w(q+1)>=0x8000: y=w(q+1);break
        H[y].append((bank,a))
for y in sorted(H,key=lambda v:v or 0):
    if y is None: print('ひな形不明',['%02X:%04X'%u for u in H[y]]); continue
    h=w(o(0x83,y)); hp=w(o(0x83,y+10)); t='%04X'%y; k='%04X'%h
    print(t,'処理',k,'耐久',hp,'文書:'+('ひな' if t in src else '-')+('処理' if k in src else '-'),'試作:'+('ひな' if t in code else '-')+('処理' if k in code else '-'),['%02X:%04X'%u for u in H[y]][:5])
