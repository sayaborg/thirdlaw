import sys; sys.path.insert(0, "/home/claude/thirdlaw/romtools")
import sys
sys.argv=['x','none']
src=open('leynos2_sprites_more.py',encoding='utf-8').read()
exec(src[:src.index("if sys.argv[1] == 'duel':")])
e.load(open(D+'l2_go_m3.st','rb').read()); e.run(1)
for t in range(2400):
    hp(); e.step(['B'] if t%8<4 else [])
    if t%400==0:
        al=[]
        for n in range(160):
            a=0x06018824+n*120
            if e.peek16(a+4): al.append('%d:%04X%04X/%d'%(n,e.peek16(a+4),e.peek16(a+6),e.peek16(a+0x1C)))
        print(t,'時間',e.peek16(0x002FFC4C),'印',e.peek8(0x002FFC35),' '.join(al),flush=True)
e.img().save('/tmp/m3now.png')
