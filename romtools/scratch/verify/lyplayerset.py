# レイノス：自機の枠 $B030 の処理に番地を入れる所と、操縦を止める印を ROM から拾う（検証 335 章）
import sys; sys.path[:0]=['romtools']
import leynos_spawners as S
R=S.R; w=lambda a:(R[a]<<8)|R[a+1]
import glob
src=''.join(open(f,errors='ignore').read() for f in glob.glob('docs/handoff/leynos*.md')).upper()
for a in range(0x200,0x40000,2):
    o=w(a)
    if o==0x31FC and w(a+4)==0xB030: print('%05X'%a,'処理 %04X'%w(a+2),'文書' if '%04X'%w(a+2) in src else '文書に無い')
    if o==0x33FC and w(a+4)==0xFFFF and w(a+6)==0xB030: print('%05X'%a,'処理 %04X (l)'%w(a+2),'文書' if '%04X'%w(a+2) in src else '文書に無い')
    if o in(0x307C,0x41F8,0x43F8,0x327C,0x45F8,0x347C,0x3C7C,0x4DF8) and w(a+2)==0xB030: print('%05X'%a,'枠の番地を取る')
