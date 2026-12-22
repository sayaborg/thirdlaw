# 試作に書かれた得点を、ROM のひな形の ＋0C と照らす（検証 338 章）。src の「pts: 数 /* $83:番地」を全部拾う。読むだけ
import re,sys,glob; sys.path.insert(0,'romtools')
import emu
p=emu.ROM; p=p['v'] if isinstance(p,dict) else p
r=open(p,'rb').read(); r=r[len(r)&0x7FFF:]
off=lambda b,a:((b&0x7F)<<15)|(a&0x7FFF)
n=bad=0
for f in sorted(glob.glob('src/*.js')):
    for i,l in enumerate(open(f),1):
        for m in re.finditer(r'pts: (\d+) /\*[^*]*?\$83:([0-9A-F]{4})',l):
            a=off(0x83,int(m[2],16)); row=r[a:a+0x20]; v=row[0x0C]|row[0x0D]<<8
            ok=int('%04X'%v) if all(c in '0123456789' for c in '%04X'%v) else -1
            n+=1
            if ok!=int(m[1]): bad+=1; print('違う',f,i,m[1],'$83:'+m[2],'%04X'%v,row.hex(' '))
print('照らした数',n,'違い',bad)
