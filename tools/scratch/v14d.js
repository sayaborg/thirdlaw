module.exports = ({ T, frames, shot, sel }) => { sel(114); for (let i = 0; i < 6; i++) { frames(100); console.log(i, (T.w().vs.msg || '').length, T.w().vs.f); } };
