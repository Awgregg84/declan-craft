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
  // prizes at the carnival: a striped box of popcorn, and pink cotton candy on a stick
  addTile('popcorn', p => {
    for (let y = 7; y < 15; y++) for (let x = 4 + (y > 12 ? 1 : 0); x < 12 - (y > 12 ? 1 : 0); x++) p.px(x, y, (x & 1) ? C('#e8303a') : C('#f6f6f6'));
    for (const [x, y] of [[4, 6], [6, 5], [8, 6], [10, 5], [11, 6], [5, 4], [7, 3], [9, 4], [6, 6], [9, 6], [7, 5], [5, 6]]) p.px(x, y, (x + y) % 3 ? C('#fff2b8') : C('#ffe07a'));
  });
  addTile('cotton_candy', p => {
    for (let y = 9; y < 15; y++) p.px(7 + (y > 11 ? 1 : 0), y, C('#e8dcc0'));
    for (let y = 1; y < 10; y++) for (let x = 3; x < 13; x++) { const dx = x - 7.5, dy = y - 5; if (dx * dx + dy * dy * 1.2 < 20) p.px(x, y, (x * 5 + y * 3) % 4 === 0 ? C('#ffd0ea') : (x + y) % 5 === 0 ? C('#e86ab8') : C('#ff9ad4')); }
  });
}
function buildSkins8() {
  // your helper: a round little light with a friendly face (painted pale, and tinted its own colour); its halo and
  // sash are gold rings, its wings white, and its crown gold with a red gem
  addSkin('buddy', S => {
    paintBox(S, 0, 0, 6, 6, 6, (f, x, y, fw, fh) => {
      if (f === 'front') {
        if ((x === 1 || x === 4) && (y === 2 || y === 3)) return y === 2 ? C('#3a3a48') : C('#16161e');
        if (y === 4 && x >= 2 && x <= 3) return C('#5a4a4a');
        if (y === 3 && (x === 0 || x === 5)) return C('#ffd0d8');
      }
      return f === 'top' ? C('#ffffff') : f === 'bottom' ? C('#c8c8d0') : y === 0 ? C('#ffffff') : y === fh - 1 ? C('#d4d4dc') : S.jit(C('#f0f0f4'), 4);
    });
    paintBox(S, 0, 14, 8, 1, 8, (f, x, y, fw, fh) => (f === 'top' || f === 'bottom') && x > 0 && x < fw - 1 && y > 0 && y < fh - 1 ? null : (x + y) % 3 === 0 ? C('#fff6b0') : C('#ffd23a'));
    paintBox(S, 0, 24, 1, 4, 3, (f, x, y) => y === 3 ? C('#c8d8f0') : C('#ffffff'));
    paintBox(S, 10, 24, 4, 2, 4, (f, x, y) => f === 'top' || f === 'bottom' ? C('#e8b830') : y === 0 && x % 2 ? null : f === 'front' && y === 1 && (x === 1 || x === 2) ? C('#e83a4a') : C('#ffd23a'));
  });
}
function buildCarnivalSkins() {
  // the carnival (see 12s-carnival.js): the Ferris wheel's girders, bulbs and seats, and the things in the games
  addSkin('carnival', S => {
    const W = () => S.jit(C('#f2f2f2'), 3);
    paintBox(S, 0, 0, 16, 2, 2, W);   // a girder (tinted)
    paintBox(S, 40, 0, 3, 3, 3, () => C('#ffffff'));   // a bulb (tinted)
    paintBox(S, 0, 6, 5, 6, 5, (f, x, y) => f === 'top' || f === 'bottom' ? C('#b8bcc4') : y === 0 || y === 5 ? C('#c8ccd4') : y === 2 || y === 3 ? C('#f6f6f6') : C('#d8303a'));   // a can
    paintBox(S, 24, 6, 3, 3, 3, (f, x, y) => (x + y) & 1 ? C('#ffffff') : C('#e6e6e6'));   // a ball, or a dart (tinted)
    paintBox(S, 40, 6, 6, 3, 4, (f, x, y) => y === 1 ? C('#ffd23a') : C('#d8303a'));   // the strength tester's puck
    paintBox(S, 0, 18, 8, 9, 8, (f, x, y, fw, fh) => (f === 'front' || f === 'right') && x >= 1 && x <= 2 && y >= 1 && y <= 2 ? C('#ffffff') : y === fh - 1 && f !== 'top' && f !== 'bottom' ? C('#c8c8c8') : C('#ececec'));   // a balloon (tinted)
    paintBox(S, 34, 18, 1, 6, 1, () => C('#9a9a9a'));   // its string
    paintBox(S, 40, 18, 1, 15, 1, () => C('#8a8e96'));   // a seat's corner post
    paintBox(S, 46, 18, 1, 3, 1, () => C('#6a6e76'));   // what it hangs by
    paintBox(S, 0, 36, 12, 5, 7, (f, x, y) => f === 'top' ? C('#7a5a3a') : y === 1 ? C('#ffffff') : C('#e0e0e0'));   // a seat's tub (tinted)
    paintBox(S, 0, 48, 14, 1, 9, (f, x, y) => f === 'top' || f === 'bottom' ? ((x >> 1) & 1 ? C('#ffffff') : C('#d8d8d8')) : C('#ffffff'));   // its roof (tinted)
  });
  // a bumper car, and a searchlight's beam
  addSkin('carncar', S => {
    paintBox(S, 0, 0, 9, 3, 12, (f, x, y, fw, fh) => f === 'top' ? (x >= 2 && x <= 6 && y >= 4 && y <= 9 ? C('#3a3a42') : y <= 1 ? C('#ffffff') : C('#e8e8e8')) : y === 1 ? C('#ffffff') : C('#dcdcdc'));   // the body (tinted)
    paintBox(S, 44, 0, 1, 12, 1, () => C('#8a8e96'));   // the pole at the back
    paintBox(S, 48, 0, 3, 1, 3, () => C('#26262c'));   // the steering wheel
    paintBox(S, 48, 6, 7, 4, 1, () => C('#4a4a52'));   // the seat's back
    paintBox(S, 0, 16, 11, 1, 14, () => C('#26262c'));   // the rubber bumper all round
    paintBox(S, 0, 40, 2, 16, 2, () => C('#ffffff'));
    paintBox(S, 8, 40, 4, 16, 4, () => C('#ffffff'));
    paintBox(S, 24, 40, 6, 16, 6, () => C('#ffffff'));
  });
}
function buildCarnivalModels() {
  defModel('carn_beam', 'carnival', 1 / 16, [{ name: 'b', box: [0, -1, -1, 16, 2, 2], uv: [0, 0], tint: true }]);
  defModel('carn_bulb', 'carnival', 1 / 16, [{ name: 'b', box: [-1.5, -1.5, -1.5, 3, 3, 3], uv: [40, 0], tint: true }]);
  defModel('carn_can', 'carnival', 1 / 16, [{ name: 'b', box: [-2.5, 0, -2.5, 5, 6, 5], uv: [0, 6], pivot: [0, 3, 0] }]);
  defModel('carn_ball', 'carnival', 1 / 16, [{ name: 'b', box: [-1.5, -1.5, -1.5, 3, 3, 3], uv: [24, 6], tint: true }]);
  defModel('carn_puck', 'carnival', 1 / 16, [{ name: 'b', box: [-3, 0, -2, 6, 3, 4], uv: [40, 6] }]);
  defModel('carn_balloon', 'carnival', 1 / 16, [{ name: 'b', box: [-4, 0, -4, 8, 9, 8], uv: [0, 18], tint: true }, { name: 's', box: [-0.5, -6, -0.5, 1, 6, 1], uv: [34, 18] }]);
  defModel('carn_seat', 'carnival', 1 / 8, [
    { name: 'tub', box: [-6, -22, -3.5, 12, 5, 7], uv: [0, 36], tint: true },
    { name: 'roof', box: [-7, -2, -4.5, 14, 1, 9], uv: [0, 48], tint: true },
    { name: 'posts', boxes: [[-6, -17, -3.5, 1, 15, 1, 40, 18], [5, -17, -3.5, 1, 15, 1, 40, 18], [-6, -17, 2.5, 1, 15, 1, 40, 18], [5, -17, 2.5, 1, 15, 1, 40, 18], [-0.5, -1, -0.5, 1, 1, 1, 46, 18]] },
  ]);
  defModel('carn_car', 'carncar', 1 / 8, [
    { name: 'body', box: [-4.5, 1, -6, 9, 3, 12], uv: [0, 0], tint: true },
    { name: 'trim', boxes: [[-5.5, 0, -7, 11, 1, 14, 0, 16], [-0.5, 4, 5, 1, 12, 1, 44, 0], [-1.5, 4, -3.5, 3, 1, 3, 48, 0], [-3.5, 4, 3, 7, 4, 1, 48, 6]] },
  ]);
  defModel('carn_ray', 'carncar', 1, [{ name: 'r', boxes: [[-1, 0, -1, 2, 16, 2, 0, 40], [-2, 16, -2, 4, 16, 4, 8, 40], [-3, 32, -3, 6, 16, 6, 24, 40]] }]);
}
function buildModels8() {
  const body = { name: 'body', box: [-3, 0, -3, 6, 6, 6], uv: [0, 0], tint: true };
  const halo = { name: 'halo', box: [-4, 8, -4, 8, 1, 8], uv: [0, 14], pivot: [0, 8, 0] };
  const wings = [{ name: 'lwing', box: [-4, 2, -1, 1, 4, 3], uv: [0, 24], pivot: [-3, 4, 0] }, { name: 'rwing', box: [3, 2, -1, 1, 4, 3], uv: [0, 24], pivot: [3, 4, 0] }];
  const sash = { name: 'sash', box: [-4, 1, -4, 8, 1, 8], uv: [0, 14], pivot: [0, 1, 0] };
  const crown = { name: 'crown', box: [-2, 6, -2, 4, 2, 4], uv: [10, 24] };
  [[body], [body, halo], [body, halo].concat(wings), [body, halo, sash].concat(wings), [body, halo, sash, crown].concat(wings)].forEach((parts, k) => defModel('buddy_' + (k + 1), 'buddy', 0.6 / 16, parts));   // (one for each level)
}
