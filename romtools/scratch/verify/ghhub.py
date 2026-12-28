"""ガンハザード：面 1-5 の終わりから、本来の続き（地図・母艦・世界地図・ニューヨーク）へ進み、70 f おきの画面を /tmp/ghhub.png に並べる：ghhub.py（2 分ほど。先に ghwall.py）
デバッグ画面から始めた面は、終わると同じ面に戻る。面の終わる前に、デバッグの印 $1BD2 を消し、戻り先の積み荷 $1582 を地図の処理 $C0:75B0 に、見た会話の旗 $7E:7598〜759B を 0 にすると、新しく始めた時と同じ続きになる。
今の地域は $D2、面は $D4、場面は $1BA9（どれも 0 から）。"""
import sys; import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
import numpy as np
from PIL import Image
from gunhazard import Game
g = Game(); e = g.e; e.load(open('/tmp/ghwall_ship.st', 'rb').read()); e.step([]); shots = []; n = 0
for a, v in ((0x1BD2, 0), (0x1582, 0x75AF), (0x7598, 0), (0x759A, 0)): e.data.memory.assign(0x7E0000 + a, '<u2', v)


def go(*keys):
    """keys：(ボタン か None, 押す f, 離す f, くり返し)"""
    global n
    for key, on, off, times in keys:
        for f in range((on + off) * times):
            e.step([key] if key and f % (on + off) < on else []); n += 1
            if n % 70 == 0: shots.append(Image.fromarray(np.asarray(e.img()).copy()).convert('RGB').resize((256, 224)))


go(('A', 5, 25, 9), (None, 0, 250, 1), ('A', 5, 25, 2), (None, 0, 90, 1), ('RIGHT', 6, 40, 1), ('A', 6, 300, 1), ('RIGHT', 10, 100, 1), ('A', 6, 300, 1))   # 会話、母艦の画面から艦橋、地図で「国外」
go(('A', 5, 25, 40))   # 世界地図の会話
for _ in range(58): go(('A', 4, 22, 1), ('LEFT', 4, 22, 1))   # ニューヨークへ。登録の会話のあと、店に入る
go(('B', 4, 45, 8), ('A', 4, 40, 19), (None, 0, 60, 1))   # 店を出て、3 つの行き先の説明を聞く。世界地図のニューヨークで終わる
sheet = Image.new('RGB', (256 * 10, 224 * -(-len(shots) // 10)))
for i, m in enumerate(shots): sheet.paste(m, (i % 10 * 256, i // 10 * 224))
sheet.save('/tmp/ghhub.png'); open('/tmp/ghhub.st', 'wb').write(e.save())
