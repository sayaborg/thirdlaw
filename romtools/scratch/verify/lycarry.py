# レイノス：前の場面から条件を満たして移した時の、出やすさ・くじ・拍子・弾の威力・左の限り（検証 457 章）。使い方：python3 -W ignore lycarry.py
import sys; sys.path[:0]=['romtools']
from leynos_watch import emu,mem,w16,D
e=emu(); big=lambda a,v:e.data.memory.assign(0xFF0000+a,'>u2',v); byte=lambda a,v:e.data.memory.assign(0xFF0000+a,'|u1',v&255)
def run(st,go,N,label):
    e.load(open(D+st+'.bin','rb').read()); old=None; print('==',label)
    for f in range(N):
        m=mem(e); byte(0xB044,100); go(f,m)
        q=('%X%04X'%(w16(m,0x8000),w16(m,0x8002)),w16(m,0xF0BC),'くじ %X%04X'%(w16(m,0xF0B8),w16(m,0xF0BA)),'拍子 %04X'%w16(m,0xF0CE),'威力',w16(m,0xB76A),'左の限り',w16(m,0xF0F8),'B778',w16(m,0xB778),'乗せ',w16(m,0x809E))
        if q!=old and q[0] in('0EA92','0EAB2','0EAC2','0EAFE','0EB0E','0EB1A','0EB2A','0EB3A'): print('f',f,q,'時計',w16(m,0x8076),'画面',w16(m,0xF096),w16(m,0xF098)); old=q
        e.step((['RIGHT'] if label!='4b→4c' else [])+(['A'] if f%30<3 and w16(m,0xDA1A) else []))
def c4(f,m):
    if 60<=f<70: big(0xF096,2300); big(0xF098,500); big(0xB03C,180); big(0xB038,160)
run('st_auto4_EAB2',c4,700,'4b→4c')
def c7(f,m):
    if 60<=f<62 and w16(m,0xF096)<5700: big(0xF096,5700)
run('st_s7_exit',c7,1500,'7a→7b')
def c8(f,m):
    for a in range(0xB3A0,0xB559,0x2C):
        if w16(m,a) in(0x51AC,) and f%60==0: byte(a+0x14,-1)
run('st_auto8_EB2A',c8,8000,'8b→8c')
