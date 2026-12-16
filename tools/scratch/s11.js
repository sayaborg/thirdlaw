module.exports = ({ T, frames, shot, sel }) => { sel(111); frames(60); shot('s11a'); const w=T.w(); w.ghost=1; w.m.x += 70; frames(60); shot('s11b'); };
