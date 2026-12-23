"""会話の話し手の顔（assets/original/sprites/faces/<作品>_<番号>.png）を art.json へ face_<作品>_<番号> の名前で入れる。画面は talk.js の faceOf の名前で引く。
  絵は romtools/valken_faces.py・leynos_faces.py・leynos2_faces.py が取り出す。   python3 tools/add_faces_art.py"""
import base64, glob, json, os
P = 'assets/original/art.json'; art = json.load(open(P)); F = sorted(glob.glob('assets/original/sprites/faces/*.png'))
for k in [k for k in art if k.startswith('face_')]: del art[k]
for f in F: art['face_' + os.path.basename(f)[:-4]] = 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
json.dump(art, open(P, 'w')); print('顔', len(F), '枚')
