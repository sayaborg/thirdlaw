# レイノス：主記憶を増減・消す・ビットで書く命令（addq・subq・clr・bset・bclr・neg・not・st・or・and・add・sub）を全部拾い、
# 命令の近く（±24 バイト）の番地が文書にも src にも出てこない物を、書かれる番地ごとに並べる（検証 529 章）
import sys,re,glob,collections,capstone; sys.path[:0]=['romtools']
import emu
r=open(emu.ROM['l'],'rb').read(); C=capstone.Cs(capstone.CS_ARCH_M68K,capstone.CS_MODE_BIG_ENDIAN|capstone.CS_MODE_M68K_000)
txt=''.join(open(f,errors='ignore').read() for f in glob.glob('docs/handoff/*.md')+glob.glob('src/leynos*.js')+['src/sim.js','src/game.js'])
ab=sorted(set(int(m,16) for m in re.findall(r'\$([0-9A-Fa-f]{3,5})(?![0-9A-Fa-f])',txt)))
W=('addq','subq','clr','bset','bclr','bchg','neg','not','st','sf','or','and','add','sub','abcd','sbcd','addi','subi','ori','andi')
H=collections.defaultdict(list); T=collections.Counter()
for a in range(0x400,0x18000,2):
    n=next(C.disasm(r[a:a+10],a),None)
    if not n: continue
    d=n.op_str.replace('$ffff','$').split(',')[-1].strip(); m=re.fullmatch(r'\$([0-9a-f]{4})\.w',d)
    for q in re.findall(r'\$([0-9a-f]{4})\.w',n.op_str.replace('$ffff','$')): T[q]+=1
    if m and int(m[1],16)>=0x8000 and n.mnemonic.split('.')[0] in W:
        H[m[1]].append((a,n.mnemonic,any(abs(x-a)<=24 for x in ab)))
for v in sorted(H):
    n=[x for x in H[v] if not x[2]]
    if n: print('$%s'%v.upper(),'触る %d'%T[v],'文書に%s'%('ある' if v.upper() in txt else '無い'),' / '.join('%X %s'%x[:2] for x in n[:8]))
