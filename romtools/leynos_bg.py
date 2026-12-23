# レイノス（MD）：面の地図の絵を 1 枚に描く（VRAM のタイルとパレットは状態ファイルから）。出力は assets/original/ の中だけ。
import sys, json, struct, numpy as np
from PIL import Image
from mdgfx import parse, tile
from leynos_map import ROM, stage_map, W
def ram_pal(state):
    # 画面の下の計器が走査の途中でパレットを差し替えるので、状態ファイルの色は使えない。プレイ中の色は RAM の $FFF980〜（4 行）にある
    from leynos_lu import e, mem
    e.load(open(state,'rb').read()); e.run(1); m=mem(); out=[]
    for i in range(64):
        w=int(m[0xf980+2*i])<<8|int(m[0xf981+2*i]); out.append((((w>>1)&7)*36,((w>>5)&7)*36,((w>>9)&7)*36))
    return out
def draw(hdr, state, out, swap=True):
    M=stage_map(hdr); P=parse(open(state,'rb').read()); B=M['addr']['blocks']
    img=np.zeros((M['rows']*16, M['cols']*16, 4), np.uint8)
    pal=np.array(ram_pal(state),np.uint8)
    for r in range(M['rows']):
        for c in range(M['cols']):
            b=M['block'][r][c]
            if not b: continue
            for k in range(4):
                w=W(B+b*8+k*2); t=tile(P,w&0x7ff,swap)
                if w&0x800: t=t[:,::-1]
                if w&0x1000: t=t[::-1]
                p=(w>>13)&3; y=r*16+(k//2)*8; x=c*16+(k%2)*8
                m=t>0; px=img[y:y+8,x:x+8]; px[m,:3]=pal[p*16+t[m]]; px[m,3]=255
    Image.fromarray(img).save(out); return M
if __name__=='__main__':
    draw(int(sys.argv[1],16), sys.argv[2], sys.argv[3])
