"""絵のファイルの書き方（道具で共通）"""
import base64, io, math
import numpy as np
from PIL import Image


def bits(im, fn):
    """型紙（透明でない所だけが意味を持つ絵、または真偽の配列）を 1 ビットの PNG で書く。fn：ファイルの名前か、書き先"""
    M = np.array(im); M = M[..., 3] > 0 if M.ndim == 3 else M > 0
    q = Image.fromarray(M.astype(np.uint8), 'P'); q.putpalette([0, 0, 0, 255, 255, 255]); q.save(fn, 'PNG', optimize=True, bits=1, transparency=0)


def uri(im):
    b = io.BytesIO(); im.save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()


def segd(p, a, b):   # 点 p から線分 a–b までの長さ
    vx, vy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / ((vx * vx + vy * vy) or 1)))
    return math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy)


def cut_leg(im, L):
    """立ち姿の脚の絵を、関節の点から 大腿・すね・足 の 3 枚（同じ大きさ）に分ける。L：hip・knee・ank（絵の px）、footTop 足の上の端の行、top 脚の上の端の行（無ければ 0）。
    足の上の端より下は足、その上は近いほうの骨（股関節–膝 か 膝–足首）"""
    out = [Image.new('RGBA', im.size, (0, 0, 0, 0)) for _ in range(3)]
    for y in range(L.get('top', 0), im.height):
        for x in range(im.width):
            p = im.getpixel((x, y)); q = (x + .5, y + .5)
            if p[3]: out[2 if y >= L['footTop'] else 0 if segd(q, L['hip'], L['knee']) <= segd(q, L['knee'], L['ank']) else 1].putpixel((x, y), p)
    return out
