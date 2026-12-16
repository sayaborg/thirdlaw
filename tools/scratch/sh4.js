module.exports = async ({ T, frames, key, shot, sel }) => { sel(104); await frames(60); await shot('s4_a'); await frames(300); await shot('s4_b'); sel(105); await frames(400); await shot('s5_a'); };
