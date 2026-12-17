# 配置の全種類（vscenes.js・stage1〜3data.js の objs。値は原作の生の値）を $84:D712＋種類 → 出す処理 → ひな形 → 処理・耐久・箱で一覧にする（検証 114）
import sys, json, re, struct, collections
R=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
o=lambda b,a:(b-0x80)*0x8000+(a-0x8000)
w=lambda b,a: struct.unpack_from('<H',R,o(b,a))[0]
sw=lambda b,a: struct.unpack_from('<h',R,o(b,a))[0]
use=collections.defaultdict(set)
def objs(d,tag):
    if isinstance(d,dict):
        for k,v in d.items():
            if k=='objs' and isinstance(v,list):
                for q in v: use[q[0]].add(tag)
            else: objs(v,tag+('' if k in('out','inn') and False else '')+(':'+k if k in('out','inn') or k.isdigit() else ''))
# データは node で読んで /tmp/vdata.json に書いたもの（node -e で VSCENES・STAGE1〜3 を JSON に）
J=json.load(open(sys.argv[1]))
for f,tag in [('vscenes','sc'),('stage1data','s1'),('stage2data','s2'),('stage3data','s3')]: objs(J[f],tag)
def tmpl(sp):
    # 最初の JSR $82A4／$827B（ひな形を写す）の前で、いちばん近い LDY #即値をひな形とする
    b=R[o(0x84,sp):o(0x84,sp)+96]
    js=[i for i in range(len(b)-2) if b[i]==0x20 and b[i+2]==0x82 and b[i+1] in (0xA4,0x7B)]
    if not js: return None
    ly=[i for i in range(js[0]-2) if b[i]==0xA0]
    return (b[ly[-1]+1]|b[ly[-1]+2]<<8) if ly else None
print('種類(16進) 10進 | 出す処理 | ひな形 | 処理 | 耐久 | 箱(横,幅,縦,高) | 使う所')
for k in sorted(use):
    sp=w(0x84,0xD712+k); t=tmpl(sp)
    if t: h,box,hp=w(0x83,t),w(0x83,t+8),w(0x83,t+10); bx=[sw(0x83,box+2*i) for i in range(4)] if box>=0x8000 else '-'
    print('0x%02X %3d | $84:%04X | %s | %s | %s | %s | %s'%(k,k,sp,'$83:%04X'%t if t else '?','$82:%04X'%h if t else '?',hp if t else '?',bx if t else '?',' '.join(sorted(use[k]))))
