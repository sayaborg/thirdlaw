module.exports = async ({ T, frames, key, shot, sel }) => { sel(116); await frames(200); await shot('s16_a'); await frames(300); await shot('s16_b'); await frames(400); await shot('s16_c'); };
