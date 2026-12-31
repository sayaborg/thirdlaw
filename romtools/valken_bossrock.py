"""ステージ2 のボスの岩の絵を、原作の画面の物の並び（OAM）から切り出す。
岩の枠の ＋06 が 2B00 の岩と 2B04 の岩で、升の番号（形）が違う。撃つ係 $82:B256 の岩には、20 px 左に砲身の絵（$6928・組 $8005）が重なる。
使い方：python3 romtools/valken_bossrock.py（assets/original/art.json の s2bossrock・s2bossrock2・s2rockgun と、tools/make_stage2.py の表の寸法に合わせた絵を書く）"""
import sys, os, io, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from emu import Emu
from snesgfx import parse2, render2, obj_list
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
STATE = os.path.join(ROOT, 'assets/original/romdata/states/st_s2_bossarea.bin')
# 絵の名前: 物の升の番号。基準の点は、描く処理の置き方から：岩は枠の点の (−16, −16)、砲身は (−28, −8)。画面には 1 行下に出るので、縦は 1 小さい
PICS = {'s2bossrock': (0x100, (16, 15)), 's2bossrock2': (0x104, (16, 15)), 's2rockgun': (0x128, (28, 7))}
if __name__ == '__main__':
    e = Emu('v'); e.load(open(STATE, 'rb').read()); got = {}
    for f in range(1400):
        if f % 5 == 0: e.data.memory.assign(0x7E14D4, '<u2', 2000)   # 自機の耐久
        e.step()
        if f % 8: continue
        P = parse2(e.save())
        for k, (name, at) in PICS.items():
            o = next((o for o in obj_list(P, 3) if o['name'] == name and 0 <= o['x'] <= 256 - o['size'] and 0 < o['y'] < 180), None)
            if k in got or not o: continue
            im = render2(P, 3, 0x4000, sel=lambda q: q['i'] == o['i']); y = o['y'] + 1
            got[k] = Image.fromarray(im[y:y + o['size'], o['x']:o['x'] + o['size']])
        if len(got) == len(PICS): break
    A = os.path.join(ROOT, 'assets/original/art.json'); art = json.load(open(A))
    for k, im in got.items():
        b = io.BytesIO(); im.save(b, 'PNG'); art[k] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(); print(k, [*im.size, *PICS[k][1]])
    json.dump(art, open(A, 'w'))
