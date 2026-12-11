module.exports = async ({ T, frames, key, shot, sel }) => { sel(107); for (let i=0;i<8;i++){ await frames(150); } await shot('s7_a'); };
