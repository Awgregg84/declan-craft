/* ===================== Pictures, skins and models for the eighth wish list ===================== */
function buildBlockTiles8() {
}
function buildItemTiles8() {
  // the Portal Kit: a little obsidian frame with the purple swirl inside, and a spark
  addTile('portal_kit', p => {
    p.rect(3, 2, 10, 13, C('#1c1426'));
    for (let y = 2; y < 15; y++) for (let x = 3; x < 13; x++) if ((x * 3 + y * 5) % 7 === 0) p.px(x, y, C('#3a2a52'));
    for (let y = 4; y < 13; y++) for (let x = 5; x < 11; x++) p.px(x, y, (x + y * 2) % 5 < 2 ? C('#c86aff') : (x * y) % 3 ? C('#8a2ae0') : C('#5a12a8'));
    p.px(12, 2, C('#ffe04a')); p.px(13, 1, C('#fff6c0')); p.px(13, 3, C('#ff9a2a'));
  });
}
function buildSkins8() {
}
function buildModels8() {
}
