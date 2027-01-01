// 絵の読み口。絵は「束」に分けて dist/art/ に置き（分け方は tools/build.py の art_packs）、要る束だけを読む。全作品の絵を一度に持つと、スマホのブラウザがメモリ不足で画面を閉じる
//  束 common（機体・弾・顔など、どの面でも使う物）は始めに読んで、ずっと持つ。景色の束は、その絵が始めて頼まれた時に、色違いや手前の層ごと読む
//  list ＝ { dir 置き場, packs: { 束の名前: { v 中身の印, pics: [絵の名前] } } }。束のファイル ＝ 頭の長さ（4 バイト）＋ 頭 { 名前: [始め, 長さ] } ＋ PNG の並び。頭を束が持つので、開いたままの古い版の画面が新しい束を読んでもずれない
//  img[名前]：絵（読み終わるまで幅 0。無い名前は undefined）。busy()：頼んだ絵をまだ待っているか（その間、画面は世界を進めず、描かない）。when(名前, f)：読めてから f(絵) を呼ぶ
//  turn()：面が替わった。前の面でも今の面でも頼まれていない景色を手放す
function pictures(list) {
  const KEEP = 'common', TRY = 3, WAIT = 1500;   // TRY：読めない時に試す回数、WAIT：その間（ms）。全部だめなら、絵なしで進む（画面は仮の形で描く）
  const img = {}, waits = new Set(); let now = 0, asked = false;
  const fill = (p, pics, buf) => { const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), names = Object.keys(pics).filter(k => head[k]); let left = names.length;
    const one = k => { if (k && p.pics === pics) for (const f of p.calls.filter(q => q[0] === k)) f[1](pics[k]); if (--left <= 0) waits.delete(p); };
    if (!left) waits.delete(p);
    for (const k of names) { const im = pics[k], [at, len] = head[k]; im.onload = () => one(k); im.onerror = () => one(); im.src = URL.createObjectURL(new Blob([new Uint8Array(buf, 4 + n + at, len)], { type: 'image/png' })); } };
  const read = (p, pics, n) => fetch(`${list.dir}/${p.id}.bin?v=${p.v}`).then(r => { if (!r.ok) throw new Error(p.id + ' ' + r.status); return r.arrayBuffer(); }).then(b => fill(p, pics, b))
    .catch(e => { if (n < TRY) setTimeout(() => read(p, pics, n + 1), WAIT); else { console.error(e); waits.delete(p); } });
  const load = p => { p.calls = []; p.pics = {}; for (const k of p.names) { p.pics[k] = new Image(); p.pics[k].alt = k; } waits.add(p); read(p, p.pics, 1); };
  const ask = (p, k) => { asked = true; p.used = now; if (!p.pics) load(p); return p.pics[k]; };
  const drop = p => { for (const k in p.pics) if (p.pics[k].src) URL.revokeObjectURL(p.pics[k].src); p.pics = null; };
  const packs = Object.entries(list.packs).map(([id, { v, pics }]) => ({ id, v, names: pics, pics: null, calls: [], used: 0 })), home = {};
  for (const p of packs) for (const k of p.names) { home[k] = p; Object.defineProperty(img, k, { enumerable: true, get: () => ask(p, k) }); }
  for (const p of packs) if (p.id === KEEP) load(p);
  return { img, busy: () => waits.size > 0,
    when(k, f) { const im = img[k]; if (!im) return; if (im.width) f(im); else home[k].calls.push([k, f]); },
    turn() { if (!asked) return; asked = false; now++; for (const p of packs) if (p.pics && p.id !== KEEP && p.used < now - 1 && !waits.has(p)) drop(p); } };
}
if (typeof module !== 'undefined') module.exports = pictures;
