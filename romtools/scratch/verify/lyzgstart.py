"""レイノスの面の始まり：画面の左上（$F096・$F098）と自機の画面の位置。無重力の面も縦 104（試作 522）"""
import sys; sys.path[:0]=['romtools']
from leynos_stages import mem,w16
from emu import Emu
D='assets/original/romdata/states/leynos/'
e=Emu('l'); s=lambda v:v-65536 if v>32767 else v
import glob,os
for n in ('st_stage3_play','st_stage5_play','st_stage6_play','st_stage7_play','st_stage8_play','st_auto7_EAFE','st_auto8_EB1A','st_auto8_EB2A','st_auto8_EB3A','st_auto6_EADA','st_scene7b','st_scene8c'):
    e.load(open(D+n+'.bin','rb').read()); r=[]
    for f in range(121):
        if f in(1,60,120):
            m=mem(e); r.append((s(w16(m,0xF096)),s(w16(m,0xF098)),s(w16(m,0xB030+12)),s(w16(m,0xB030+8)),hex(w16(m,0xB030)),w16(m,0x804C)))
        e.step([])
