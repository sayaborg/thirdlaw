module.exports = async ({ T, frames, key, shot, sel }) => { for (const n of [122,125,126]) { sel(n); await frames(240); await shot('l2_'+n); } };
