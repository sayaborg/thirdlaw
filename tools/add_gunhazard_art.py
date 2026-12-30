#!/usr/bin/env python3
"""ガンハザードの自機 5 機と弾の絵（romtools/gunhazard_art.py が作った部品）を、画面で動かす部品に分けて assets/original/art.json に足す。
脚は大腿・すね・足に、腕は肩から肘（armA）と肘から先・武器（armB）に分ける。関節は src/sim.js の表 GHBODY（物理の寸法・画面の置き方と同じ元）。
面の絵（romtools/gunhazard_map.py・gunhazard_stage.py が作った物）は、地図 ghfg_<面>・奥の景色 far_gh<面>・弾で欠けた升 ghchip_<面>・機体や弾より手前に出る所の型紙 pri_ghfg_<面>・空の映る窓の型紙 pane_ghfg_<面>・時間で色の替わる灯の型紙 lamp<何番めの色か>_ghfg_<面>（page.html の mapDraw）。色の組の替わる面は、替わった後の絵を skin_gh<組>_<名前> で入れる（page.html の skinOf）。
  名前：gh<番号> ＋ torso・thighn・shinn・footn・thighf・shinf・footf・armA・armB、弾 vx_shot_gh…
使い方: python3 tools/add_gunhazard_art.py"""
import base64, glob, io, json, os, subprocess
from PIL import Image
from pics import cut_leg, uri
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = os.path.join(ROOT, 'assets/original/sprites/gunhazard/')
NAMES = {'ghdown': '', 'ghcamil': '', 'ghpane': '', 'ghmideye': '', 'ghmidbay': '', 'ghazure': '', 'ghdusk': '', 'ghbeam': '', 'ghkage': '', 'ghrvn': '', 'ghaxm': '', 'ghant': '', 'ghsand': '', 'ghdrift': '', 'ghaeg': '', 'ghreactor': '', 'ghheart': '', 'ghvane': '', 'ghmote': '', 'ghzap': '', 'ghsps': '', 'ghdcy': '', 'ghrep': '', 'ghprl': '', 'ghprz': '', 'ghplas': '', 'ghmidge': '', 'ghcradle': '', 'ghcowl': '', 'ghhoist': '', 'ghbulb': '', 'ghorb': '', 'ghuni': '', 'ghhulk': '', 'ghcarr': '', 'ghprong': '_dir', 'ghlaz': '_rot', 'ghtalon': '', 'ghroy': '', 'ghspd': '', 'ghedl': '', 'ghcrew': '', 'ghseat': '', 'ghlord': '', 'ghdmgun': '_dir', 'ghhaze': '', 'ghruin31': '', 'ghruin32': '', 'ghruin33': '', 'ghruin34': '', 'ghruin35': '', 'ghruin36': '', 'ghruin37': '', 'ghruin38': '', 'ghruin39': '', 'ghruin40': '', 'ghruin41': '', 'ghruin42': '', 'ghruin43': '', 'ghruin44': '', 'ghruin45': '', 'ghjav': '', 'ghspot': '', 'ghschv': '', 'ghpad': '', 'ghruin25': '', 'ghruin26': '', 'ghruin27': '', 'ghruin28': '', 'ghruin29': '', 'ghruin30': '', 'ghrio': '', 'ghrgun': '_dir', 'ghkel': '', 'ghcsr': '', 'ghruin24': '', 'ghraider': '', 'ghcanis': '', 'ghgdn': '', 'ghfly': '', 'ghgaunt': '', 'ghescap': '', 'ghfive': '', 'ghbow': '', 'ghfin': '', 'ghaft': '', 'ghcloud': '', 'ghbsn': '', 'ghlukd': '', 'ghdock': '', 'ghruin23': '', 'ghlift': '', 'ghdrop': '_rot', 'ghgrt': '', 'ghanita': '', 'ghkid': '', 'ghjose': '', 'ghsuit': '', 'ghmar': '', 'ghcv': '', 'ghmid': '', 'ghmidh': '', 'ghbro': '', 'ghsprt': '', 'ghwagon': '', 'ghcharge': '', 'ghcraft': '', 'ghsky': '', 'ghdd': '', 'ghport': '_dir', 'ghnear': '', 'ghpill': '', 'ghsap': '', 'ghspit': '_rot', 'ghgap': '', 'ghrub': '', 'ghtruck': '', 'ghlamp': '', 'ghjet': '', 'ghmist': '', 'ghsch': '', 'ghdiv': '', 'ghhand': '', 'ghcrane': '', 'ghnoz': '_dir', 'ghbal': '', 'ghfist': '', 'ghpm': '', 'ghkeel': '', 'ghsedan': '', 'ghsplash': '', 'ghsea': '', 'ghaxl': '', 'ghelg': '', 'ghsig': '', 'ghflr': '', 'ghbis': '', 'ghjan': '', 'ghheat': '', 'ghrok': '', 'ghapc': '', 'ghbom': '', 'ghjun': '', 'ghchf': '', 'ghslug': '', 'ghslp': '', 'ghslh': '', 'ghcol': '', 'ghluk': '', 'ghbolt': '', 'ghbru': '', 'ghgrd': '', 'ghfake': '', 'ghfel': '', 'ghsol': '', 'ghlav': '', 'ghsak': '', 'ghcrm': '', 'ghhvt': '', 'ghlrk': '', 'ghpbc': '', 'ghruin': '', 'ghwgun': '', 'ghbsg': '', 'ghhow': '', 'ghvlt': '', 'ghrot': '', 'ghrkt': '', 'ghcask': '', 'ghstal': '_dir', 'ghspr': '', 'ghbmr': '', 'ghbug': '', 'ghruv': '', 'ghbar': '_dir', 'ghweed': '', 'ghtuft': '', 'ghrock': '', 'ghbrd': '', 'ghtub': '', 'ghcam': '', 'ghcgun': '', 'ghzer': '', 'ghzert': '', 'ghzerl': '', 'ghtail': '', 'ghleap': '', 'ghtube': '', 'ghroof': '', 'ghwall': '', 'ghpel': '', 'ghvul': '_rot', 'ghstick': '_rot', 'ghsg': '', 'ghla': '_in', 'ghnap': '', 'ghmis': '_rot', 'ghbaz': '_rot', 'ghring': '', 'ghlob': '', 'ghup': '', 'ghpuff': '', 'ghstep': '', 'ghbnc': '', 'ghbnt': '', 'ghmina': '', 'ghminb': '', 'ghflam': '', 'ghseek': '_car', 'ghdrone': '', 'ghdroneb': '', 'ghfire': '', 'ghglow': '', 'ghgrit': '', 'ghflash': '', 'ghspark': '', 'ghmuz': '', 'ghcase': '', 'ghvan': '', 'ghleros': '', 'gharc': '', 'ghfoe': '', 'ghcar': '', 'ghshd': '', 'ghman': '', 'ghfell': '', 'ghpop': '', 'ghspk': '', 'ghal': '', 'ghbren': '', 'ghdoor': '', 'ghlie': '', 'ghpres': '', 'ghgi': '', 'ghcap': '', 'ghgun': '_dir', 'ghbig': '', 'ghhop': '', 'ghlow': '', 'ghkeg': '', 'ghcrate': '', 'ghtrc': '', 'ghbox': '', 'ghcan': '', 'ghitem': '', 'ghray': '', 'ghsun': '', 'ghcru': '', 'ghlimo': '', 'ghsec': '', 'ghember': '', 'ghshell': '', 'ghnade': '', 'ghship': '', 'ghraid': '', 'ghrand': '', 'ghvil': '', 'ghpod': '', 'ghgas': '', 'ghgru': '', 'ghpor': '', 'ghrain': '', 'ghbike': '', 'ghmort': '', 'ghmine': '', 'ghcard': '', 'ghcsh': '', 'ghbit': '_rot', 'ghtad': '', 'ghquad': '', 'ghgren': '', 'ghtank': '', 'ghdisc': '', 'ghtmin': '', 'ghcore': '', 'ghroot': '', 'ghhov': '', 'ghheli': '', 'ghlight': '', 'ghcall': '', 'ghgen': '', 'ghmend': '', 'ghemil': '', 'ghmihail': '', 'ghpapa': '', 'ghsnow': '', 'ghbomb': '_rot'}   # 絵の名前の終わり（page.html の shotPic・beamPut）：_rot は進む向きへ回す、_in は光の線
KIND = {'far': 'far_gh', 'chip': 'ghchip_', 'flow': 'ghflow_', 'front': 'pri_ghfg_', 'pane': 'pane_ghfg_', **{f'lamp{i}': f'lamp{i}_ghfg_' for i in range(16)}}   # 面の絵の名前の終わり → art.json の名前の頭
if __name__ == '__main__':
    body = json.loads(subprocess.check_output(['node', '-p', 'JSON.stringify(require("./src/sim.js").GHBODY)'], cwd=ROOT))
    path = os.path.join(ROOT, 'assets/original/art.json'); art = {k: v for k, v in json.load(open(path)).items() if not k.startswith(('gh', 'vx_shot_gh', 'far_gh', 'skin_gh', 'pri_gh', 'pane_gh', *(f'lamp{i}_gh' for i in range(16))))}; n0 = len(art)
    op = lambda name: Image.open(D + name + '.png').convert('RGBA')
    for n, Q in body.items():
        hip, knee, ank, top = Q['leg'][:4]; elb, cut = Q['arm'][1], Q['arm'][3]; art['gh%storso' % n] = uri(op('g%s_torso' % n))
        for s in 'nf':
            for k, im in zip(('thigh', 'shin', 'foot'), cut_leg(op('g%s_leg%s' % (n, s)), {'hip': hip, 'knee': knee, 'ank': ank, 'footTop': top})): art['gh%s%s%s' % (n, k, s)] = uri(im)
        for size in 'sl': art['gh%sguard%s' % (n, size)] = uri(op('g%s_guard%s' % (n, size)))
        art['gh%spunch' % n] = uri(op('g%s_punch' % n))
        arm = op('g%s_arm' % n); A, B = (Image.new('RGBA', arm.size) for _ in range(2))
        for y in range(arm.height):
            for x in range(arm.width): (B if y >= elb[1] - 2 or x >= cut and y >= elb[1] - 5 else A).putpixel((x, y), arm.getpixel((x, y)))
        art['gh%sarmA' % n], art['gh%sarmB' % n] = uri(A), uri(B)
    # 機体の色違い（形が同じで、色の組だけが違う）：dye_<機体の番号>_<名前>.png の上の行の色を、下の行の色に置きかえた部品を skin_gh<名前>_… で入れる
    for f in sorted(glob.glob(D + 'dye_*.png')):
        n, who = os.path.basename(f)[4:-4].split('_'); q = Image.open(f).convert('RGBA'); dye = {q.getpixel((x, 0)): q.getpixel((x, 1)) for x in range(q.width)}
        for k in [k for k in art if k.startswith('gh' + n)]:
            im = Image.open(io.BytesIO(base64.b64decode(art[k].split(',')[1]))).convert('RGBA'); [im.putpixel((x, y), dye[im.getpixel((x, y))]) for x in range(im.width) for y in range(im.height) if im.getpixel((x, y))[3]]; art['skin_gh%s_%s' % (who, k)] = uri(im)
    for f in sorted(glob.glob(D + 'gh*.png')):
        name, *skin = os.path.basename(f)[:-4].split('_'); end = NAMES[name.rstrip('0123456789')]   # 色の組の替わった後の絵は、地図と同じく <名前>_<組>.png
        for e in ('_in', '_loop') if end == '_in' else (end,): art[('skin_gh%s_' % skin[0] if skin else '') + 'vx_shot_' + name + e] = uri(Image.open(f).convert('RGBA'))
    for f in sorted(glob.glob(D + 'aim_*.png')):   # 砲の角ごとの姿（romtools/gunhazard_arms.py）：横は姿の表と同じコマ、縦は角の番号
        who = os.path.basename(f)[4:-4]; im, n = Image.open(f).convert('RGBA'), op(who).height
        for k in range(im.height // n): art[f'vx_shot_{who}_aim{k}'] = uri(im.crop((0, k * n, im.width, k * n + n)))
    for f in sorted(glob.glob(os.path.join(ROOT, 'assets/original/bg/gh_*.png'))):
        stage, *way = os.path.basename(f)[3:-4].split('_'); kind = next((q for q in way if q in KIND), ''); skin = [q for q in way if q not in KIND]
        art[('skin_gh%s_' % skin[0] if skin else '') + KIND.get(kind, 'ghfg_') + stage] = uri(Image.open(f).convert('RGBA'))
    json.dump(art, open(path, 'w')); print('入れた絵', len(art) - n0)
