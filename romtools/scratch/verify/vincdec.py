# ヴァルケン：主記憶を増減・ビットで書く命令（INC・DEC・TSB・TRB・ASL・LSR）を ROM の銀行 80〜86 から全部拾い、
# 命令の近く（±24 バイト）の番地が文書にも src にも出てこない物を、書かれる番地ごとに並べる（検証 529 章）
import sys,re,glob,collections; sys.path[:0]=['romtools']
import emu
r=open(emu.ROM['v'],'rb').read(); r=r[len(r)%0x8000:]
O={0xEE:'INC',0xCE:'DEC',0x0C:'TSB',0x1C:'TRB',0x0E:'ASL',0x4E:'LSR'}
txt=''.join(open(f,errors='ignore').read() for f in glob.glob('docs/handoff/*.md')+glob.glob('src/*.js'))
seen=collections.defaultdict(set)
for m in re.finditer(r'\$(8[0-6]):([89A-F][0-9A-F]{3})',txt): seen[int(m[1],16)].add(int(m[2],16))
ab=set(int(m,16) for m in re.findall(r'(?<![0-9A-Fa-f])[89A-F][0-9A-F]{3}(?![0-9A-Fa-f])',txt))
H=collections.defaultdict(list)
for i in range(7*0x8000-3):
    if r[i] in O:
        v=r[i+1]|r[i+2]<<8
        if 0x40<=v<0x2000 and not 0x1578<=v<0x18C0:
            bk=0x80+(i>>15); a=0x8000+(i&0x7FFF)
            H[v].append((bk,a,O[r[i]],any(abs(x-a)<=24 for x in ab)))
# 偽の行を減らす：同じ番地を STA・LDA・STZ がどこかでじかに触っている物だけ
use=collections.Counter(r[i+1]|r[i+2]<<8 for i in range(7*0x8000-3) if r[i] in(0x8D,0x9C,0xAD,0xAE,0xAC,0x8E,0x8C))
for v in sorted(H):
    n=[x for x in H[v] if not x[3]]
    if n and use[v]>=2: print('$%04X'%v,'触る %d'%use[v],'$%04X は文書に%s'%(v,'ある' if '%04X'%v in txt else '無い'),' / '.join('%02X:%04X %s'%x[:3] for x in n[:8]))
