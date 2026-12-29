"""ガンハザード：面 3-2 のヘリの動きを 8 f ごとに並べる：位置・速さ・高さの命令・脚本の番地。先に ghheli.py。縦の速さは（命令の高さ − 今の高さ）/64"""
import sys; sys.path.insert(0, __file__.rsplit('/scratch', 1)[0])
from ghplay import Play,two,u
p=Play('/tmp/ghheli_heli3.st','h1'); p.save=lambda *a:None
for f in range(420):
    p.guard(); p.step(p.talk() or []); w=p.w(); a=0xF80
    if f%8==0 : print(f,two(w,a+0x16)+two(w,0x89),two(w,a+0x1A)+two(w,0x8b),'cam',two(w,0x8b),'vx',round(two(w,a+0xE)+u(w,a+0xC)/65536,2),'vy',round(two(w,a+0x12)+u(w,a+0x10)/65536,2),'lv',(u(w,a+4)&255)*4-768, hex(u(w,a+0x3a)),'me',two(w,0xE16)+two(w,0x89))
