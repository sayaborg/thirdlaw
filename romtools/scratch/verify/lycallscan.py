# レイノス：物の処理（枠の先頭に書かれる番地）ごとに、呼ばれる処理を順にたどり、出す物・傷・自機への書きこみを拾う（検証 341 章）。
# 文書と src に番地の出てこない処理に「無」を付ける。 python3 lycallscan.py
import struct,sys,re,glob; sys.path.insert(0,'romtools')
import emu
from capstone import *
rom=open(emu.ROM['l'] if isinstance(emu.ROM,dict) else emu.ROM,'rb').read(); md=Cs(CS_ARCH_M68K,CS_MODE_M68K_000)
W=lambda a:struct.unpack('>H',rom[a:a+2])[0]
H=set()
for a in range(0x1000,0x20000,2):
    w=W(a)
    if w in(0x30FC,0x30BC,0x3CBC,0x32BC,0x32FC) and 0x1A00<=W(a+2)<0x9000 and W(a+2)%2==0: H.add(W(a+2))
doc=''.join(open(f,errors='ignore').read() for f in glob.glob('docs/handoff/*.md')+glob.glob('docs/project-archive/*.md')+glob.glob('src/*.js')).upper()
known=lambda a: bool(re.search(r'(?<![0-9A-F])0?%X(?![0-9A-F])'%a,doc))
def walk(h):
    seen=set(); st=[h]; sub=set(); ev=[]
    while st:
        a=st.pop()
        while a not in seen and 0x200<=a<0x20000:
            seen.add(a); i=next(md.disasm(rom[a:a+10],a),None)
            if i is None: break
            m,o=i.mnemonic,i.op_str
            t=re.search(r'\$([0-9a-f]+)(\.[wl])?$',o); t=int(t[1],16) if t else None
            if m.startswith('move.w') and re.match(r'#\$[0-9a-f]+, \(a[0-6]\)\+?$',o):
                v=int(o[2:o.index(',')],16)
                if v in H: ev.append(('段' if '(a6)' in o else '出す',v,a))
            if m.startswith('sub') and re.search(r'\$14\(a[0-5]\)$',o): ev.append(('傷',o,a))
            if re.search(r', \$b0(4e|52|50|54|3c|38)\.w$',o) and m.startswith(('move','add','sub')): ev.append(('自機へ',o,a))
            if re.search(r', \$(1e|22)\(a0\)$',o) and m.startswith('move'): ev.append(('a0 の速さ',o,a))
            if m.startswith(('bsr','jsr')) and t: sub.add(t); st.append(t)
            elif m.startswith(('bra','jmp')) and t: st.append(t); break
            elif m[0]=='b' and m.split('.')[0] in('beq','bne','bpl','bmi','bge','bgt','ble','blt','bcc','bcs','bhi','bls') and t: st.append(t)
            elif m.startswith('db') and t: st.append(t)
            if m in('rts','rte') or m.startswith('jmp'): break
            a+=i.size
    return sub,ev
COMMON=None
R={h:walk(h) for h in sorted(H)}
import collections
C=collections.Counter(s for h in R for s in R[h][0])
for h,(sub,ev) in R.items():
    rare=[s for s in sorted(sub) if C[s]<=3 and not known(s)]
    sp=sorted({(k,v) for k,v,a in ev if k=='出す' and not known(v)})
    if rare or sp or not known(h):
        dm=sorted({('傷',v,'%X'%a) for k,v,a in ev if k=='傷'})
        print('$%04X%s'%(h,'' if known(h) else ' 無'),'呼ぶ先で文書に無い',['%X'%s for s in rare],'出す物で文書に無い',['%X'%v for _,v in sp],'傷',[d[1]+'@'+d[2] for d in dm][:4])
if 'edges' in sys.argv:   # 親 → 出す物。src/ に番地の出てこない「出す物」だけ
    src=''.join(open(f,errors='ignore').read() for f in glob.glob('src/*.js')).upper(); E={}
    for h,(sub,ev) in R.items():
        for k,v,a in ev:
            if k=='出す' and v!=h: E.setdefault(v,set()).add(h)
    print('--- src に番地の無い「出す物」と親')
    for v in sorted(E):
        if not re.search(r'(?<![0-9A-F])0?%X(?![0-9A-F])'%v,src): print('$%04X'%v,'←',' '.join('%X'%h for h in sorted(E[v]))[:200],'' if known(v) else '（文書にも無い）')
