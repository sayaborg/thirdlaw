module.exports = ({ T, frames, shot, sel }) => { sel(121); frames(400); const w=T.w(); console.log([...new Set(w.enemies.map(e=>e.vart||e.type))].slice(0,10).join(',')); shot('l2m1'); };
