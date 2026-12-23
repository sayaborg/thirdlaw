"""絵のファイルの書き方（道具で共通）"""
import numpy as np
from PIL import Image


def bits(im, fn):
    """型紙（透明でない所だけが意味を持つ絵、または真偽の配列）を 1 ビットの PNG で書く。fn：ファイルの名前か、書き先"""
    M = np.array(im); M = M[..., 3] > 0 if M.ndim == 3 else M > 0
    q = Image.fromarray(M.astype(np.uint8), 'P'); q.putpalette([0, 0, 0, 255, 255, 255]); q.save(fn, 'PNG', optimize=True, bits=1, transparency=0)
