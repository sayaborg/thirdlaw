"""絵の置き場の決まり（3 作品で共通）：画面は、敵の絵のまん中を物の位置に置く（足もとが位置の物は、下の端の横のまん中）。
物の位置が絵のまん中に無い絵は、まわりに透明を足して、まん中に来るようにする。"""
from PIL import Image
def centered(im, ox, oy, feet=False):
    """ox, oy：絵の中での物の位置［左から, 上から］px。feet：横だけそろえる（縦は下の端が足もと）"""
    w = 2 * max(ox, im.width - ox); h = im.height if feet else 2 * max(oy, im.height - oy)
    out = Image.new('RGBA', (w, h)); out.paste(im, (w // 2 - ox, 0 if feet else h // 2 - oy)); return out
