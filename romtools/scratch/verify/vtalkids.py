# ヴァルケンの会話の文（バンク $85。135 個）のうち、試作のどこにも番地の無い物を並べ、ROM の中でその番地が書かれている所を出す（検証 517 章）
import sys,glob,re,struct; sys.path[:0]=['romtools']
import emu
r=open(emu.ROM['v'],'rb').read(); r=r[512:] if len(r)%0x8000 else r
s=(''.join(open(f).read() for f in glob.glob('src/*.js'))+open(glob.glob('assets/original/**/dlg_lists.json',recursive=True)[0]).read()).upper()
ids=[l.split('\t')[0][4:8] for l in open('assets/original/text/valken_dialog_85.tsv')]
has=lambda x: re.search(r'(?<![0-9A-F])(0X)?'+x+r'(?![0-9A-F])',s) or re.search(r'(?<!\d)%d(?!\d)'%int(x,16),s)
print('文',len(ids)); 
for i in ids:
    if has(i): continue
    b=struct.pack('<H',int(i,16)); o=[]; p=0
    while (p:=r.find(b,p,0x28000))>=0:
        if r[p-1:p]==b'\xa9': o.append('命令 $%02X:%04X'%(0x80+p//0x8000,p%0x8000+0x7FFF))
        elif r[p-2:p]==b'\x2a\x00': o.append('台本 $%02X:%04X'%(0x80+p//0x8000,p%0x8000+0x7FFE))
        p+=1
    print('試作に無い $85:'+i,o or '使う所が見つからない')
