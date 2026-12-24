// 🎨 도착 놀이의 그림 (js/visit.js): 사람·동물·과일·꽃·바다 친구·하늘·나무를 한 화풍으로 직접 그린다
// (사용자 요청 "놀이라든가 다른 부분의 품질도 신경써서"). 이모지는 기기마다 모양이 다르고 몸이 없어서 놀이 장면에는 쓰지 않는다.
//   Dash.art.food('apple')  100x100      Dash.art.kid({ … }) 120x190      Dash.art.beast('lion') 300x330, face(…) 머리만
//   Dash.art.flower(kind) 100x160        Dash.art.sea(kind) 100x100       sky()·cloud()·tree()·myCar() 는 배경 조각(<g>)
// 움직임은 css/visit.css: .blink 눈 깜빡임, .arm 손 흔들기, .sway 살랑살랑, .hd 고개, .eat 냠냠(입 벌리기)
(function (Dash) {
  'use strict';

  function svg(w, h, inner, cls) { return '<svg class="' + (cls || 'art') + '" viewBox="0 0 ' + w + ' ' + h + '">' + inner + '</svg>'; }
  function p(d, fill, more) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (more ? ' ' + more : '') + '/>'; }
  function l(d, stroke, w, more) { return '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (more ? ' ' + more : '') + '/>'; }
  function c(x, y, r, fill, more) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function e(x, y, rx, ry, fill, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  var DARK = '#3a2a20';
  function eye(x, y, r) { return '<g class="blink" style="transform-origin:' + x + 'px ' + y + 'px">' + e(x, y, r * 0.88, r, '#2a2020') + c(x + r * 0.3, y - r * 0.36, r * 0.34, '#fff') + '</g>'; }
  function shadow(x, y, rx) { return e(x, y, rx, rx * 0.16, 'rgba(30,40,20,0.2)'); }

  // ---------- 과일·먹이 ----------
  var FOOD = {
    apple: p('M50 30C38 18 10 22 12 52C14 80 34 96 50 88C66 96 86 80 88 52C90 22 62 18 50 30Z', '#ef4136') + p('M50 88C66 96 86 80 88 52C89 38 83 30 74 26C82 50 74 78 50 88Z', '#c92a24') +
      l('M50 30Q48 18 54 9', '#7a4a26', 5) + p('M54 18Q66 4 82 11Q74 26 54 18Z', '#4caf50') + e(29, 44, 6, 11, 'rgba(255,255,255,0.55)', 'transform="rotate(18 29 44)"'),
    banana: p('M20 14C16 54 34 84 78 88C88 88 90 80 82 77C54 70 38 50 34 14Z', '#ffd93b') + p('M34 14C38 50 54 70 82 77C60 76 34 60 26 14Z', '#f2b705') + p('M19 15L35 14L33 5L23 5Z', '#8a5a2b') + c(84, 83, 4.5, '#6b4423'),
    strawberry: p('M50 94C26 82 10 56 16 36C24 22 40 28 50 32C60 28 76 22 84 36C90 56 74 82 50 94Z', '#f0344a') + p('M50 94C74 82 90 56 84 36C80 28 74 27 68 28C78 52 70 78 50 94Z', '#cc2038') +
      p('M50 34L28 36L38 24L24 16L42 17L50 5L58 17L76 16L62 24L72 36Z', '#43a047') + l('M34 50v3M50 46v3M66 50v3M42 64v3M58 64v3M50 78v3', '#ffe08a', 4.4),
    orange: c(50, 54, 39, '#ff9a1f') + p('M50 93A39 39 0 0 0 72 22A46 46 0 0 1 50 93Z', '#ef7d00') + p('M50 18Q62 2 80 9Q70 24 50 18Z', '#4caf50') + c(50, 18, 4.5, '#5f8a2e') + e(33, 42, 6, 10, 'rgba(255,255,255,0.45)', 'transform="rotate(24 33 42)"'),
    grape: [[32, 36], [50, 34], [68, 36], [40, 52], [59, 52], [32, 53], [68, 53], [50, 68], [36, 68], [63, 68], [50, 84]].map(function (q, i) { return c(q[0], q[1], 12, i % 3 ? '#8e4ec6' : '#7a3bb3') + c(q[0] - 4, q[1] - 4, 3, 'rgba(255,255,255,0.5)'); }).join('') + l('M50 24V8', '#7a4a26', 5) + p('M50 18Q66 4 84 14Q72 30 50 18Z', '#4caf50'),
    watermelon: p('M8 34A44 44 0 0 0 92 34Z', '#2e8b3d') + p('M14 34A38 38 0 0 0 86 34Z', '#d9f2c4') + p('M19 34A33 33 0 0 0 81 34Z', '#f2495c') + l('M36 44v4M50 48v4M64 44v4M43 57v3M57 57v3', '#3a2020', 4.6),
    carrot: p('M50 96C38 78 28 52 32 34C40 26 60 26 68 34C72 52 62 78 50 96Z', '#ff8a2a') + p('M50 96C62 78 72 52 68 34C65 31 61 29 57 28C64 50 60 76 50 96Z', '#e56f10') + l('M36 46h12M52 58h11M40 68h10', '#d9620a', 3.4) + p('M50 32C40 20 36 12 38 4C46 8 50 14 50 20C50 12 54 4 62 2C64 12 58 22 50 32Z', '#43a047'),
    tomato: p('M50 28C28 18 8 32 10 56C12 80 32 92 50 92C68 92 88 80 90 56C92 32 72 18 50 28Z', '#f04b3a') + p('M50 92C68 92 88 80 90 56C91 42 85 32 76 27C84 52 74 80 50 92Z', '#cf3122') + p('M50 30L32 34L42 24L36 12L50 20L64 12L58 24L68 34Z', '#3f9d46') + e(28, 48, 6, 10, 'rgba(255,255,255,0.45)', 'transform="rotate(20 28 48)"'),
    meat: p('M18 40C24 14 62 8 78 30C92 50 78 80 52 80C32 80 12 66 18 40Z', '#b5562c') + p('M28 44C32 26 60 22 70 38C78 52 68 70 50 70C36 70 24 60 28 44Z', '#e98c63') + e(48, 46, 11, 8, '#fff3e6') + l('M74 74L88 88', '#fff3e6', 10) + c(92, 84, 6.5, '#fff3e6') + c(85, 92, 6.5, '#fff3e6'),
    bamboo: l('M36 94V10M60 94V22', '#6aa84f', 13) + l('M30 36h12M30 64h12M54 48h12M54 74h12', '#48803a', 4) + p('M42 30Q66 8 88 14Q74 34 42 30Z', '#7cc35c') + p('M30 56Q10 40 4 48Q12 64 30 56Z', '#7cc35c') + p('M66 60Q84 50 96 58Q84 72 66 60Z', '#5fae48'),
    leaf: l('M50 96Q48 60 52 20', '#4f8a35', 6) + [[52, 24, -28], [49, 44, -50], [54, 44, 46], [48, 64, -58], [54, 64, 54]].map(function (q) { return '<g transform="translate(' + q[0] + ' ' + q[1] + ') rotate(' + q[2] + ')">' + p('M0 4C-15 -8 -13 -28 0 -36C13 -28 15 -8 0 4Z', '#62b34a') + l('M0 0V-26', '#3f8a35', 2.6) + '</g>'; }).join(''),
    fish: p('M10 50C24 22 60 22 74 50C60 78 24 78 10 50Z', '#5fb7e8') + p('M10 50C24 78 60 78 74 50C58 62 28 62 10 50Z', '#bfe6fa') + p('M70 50L94 30Q88 50 94 70Z', '#3d93c9') + c(28, 45, 5.5, '#fff') + c(27, 45, 3, '#222') + l('M44 38q6 12 0 24', '#3d93c9', 3.4),
    acorn: p('M24 44C24 72 40 90 50 96C60 90 76 72 76 44Z', '#c98a4b') + p('M50 96C60 90 76 72 76 44H62C62 66 58 84 50 96Z', '#a86c33') + p('M16 44C14 24 34 14 50 14C66 14 86 24 84 44Q50 54 16 44Z', '#7a4a26') + l('M50 14V5', '#5c3719', 6) + l('M30 28l8 12M46 22l8 20M64 26l6 14', '#5c3719', 2.6)
  };
  var FOOD_NAME = { apple: '사과', banana: '바나나', strawberry: '딸기', orange: '귤', grape: '포도', watermelon: '수박', carrot: '당근', tomato: '토마토', meat: '고기', bamboo: '대나무', leaf: '나뭇잎', fish: '물고기', acorn: '도토리' };

  // ---------- 사람 ----------
  var SKIN = '#ffd9b5';
  var HAIR = {
    short: function (h) { return p('M20 66C16 24 44 14 62 16C92 16 104 40 100 66C94 46 82 40 66 42C50 46 32 44 20 66Z', h); },
    pigtail: function (h) { return c(16, 78, 14, h) + c(104, 78, 14, h) + c(21, 62, 5, '#ff5a7a') + c(99, 62, 5, '#ff5a7a') + p('M22 64C18 26 42 16 60 16C80 16 102 26 98 64C92 42 74 38 60 38C46 38 28 42 22 64Z', h); },
    bob: function (h) { return p('M16 92C10 30 40 14 60 14C82 14 110 30 104 92C98 100 90 98 90 86C94 60 88 46 60 44C32 46 26 60 30 86C30 98 22 100 16 92Z', h); },
    curly: function (h) { return [[26, 46], [38, 28], [56, 20], [76, 24], [92, 40], [98, 58], [22, 62]].map(function (q) { return c(q[0], q[1], 15, h); }).join('') + p('M26 60C34 40 80 34 94 60C90 30 34 26 26 60Z', h); },
    cap: function (h, col) { return p('M22 62C24 44 36 40 44 40H94C98 46 100 54 98 62Q94 50 84 48H34Q26 50 22 62Z', h) + p('M20 50C20 22 40 12 60 12C82 12 100 24 100 48Z', col) + p('M58 48H116Q112 38 96 38Z', col, 'style="filter:brightness(0.82)"') + c(60, 13, 4.5, '#fff'); }
  };
  // o: { hair, hairColor, shirt, pants, arm: 'wave'|'up'|'down' }
  function kid(o) {
    var sh = o.shirt || '#3d8bff', arm = o.arm === 'down' ? l('M82 116Q96 130 93 150', sh, 15) + c(92, 156, 8.5, SKIN) :
      '<g class="arm" style="transform-origin:80px 118px">' + l('M80 120Q106 114 112 88', sh, 15) + c(114, 78, 10.5, SKIN) + l('M108 70l-3 -8M114 68v-9M120 71l4 -7', SKIN, 5.4) + '</g>';
    return svg(132, 192, shadow(60, 184, 38) + '<g class="bd">' + l('M48 148V174M73 148V174', o.pants || '#4a5a78', 16) + l('M42 180h10M70 180h10', '#fff', 12) + l('M42 180h10M70 180h10', '#e8483f', 7) +
      p('M34 156Q30 104 60 104Q90 104 86 156Q60 164 34 156Z', sh) + (o.num == null ? '' : c(60, 134, 21, '#fff') + '<text x="60" y="' + (o.num > 9 ? 143.5 : 145.5) + '" text-anchor="middle" font-size="' + (o.num > 9 ? 27 : 33) + '" font-weight="900" fill="#1d2430">' + o.num + '</text>') + l('M40 118Q24 130 28 150', sh, 15) + c(29, 156, 8.5, SKIN) + (o.arm === 'down' ? arm : '') +
      '<g class="hd" style="transform-origin:60px 104px">' + c(21, 72, 8, SKIN) + c(99, 72, 8, SKIN) + c(60, 68, 40, SKIN) + HAIR[o.hair || 'short'](o.hairColor || DARK, o.cap || '#ff5a5f') +
      eye(45, 72, 6) + eye(75, 72, 6) + e(35, 85, 7, 4.6, '#ffb3a0') + e(85, 85, 7, 4.6, '#ffb3a0') + '<g class="m1">' + l('M51 86Q60 95 69 86', '#b5503c', 3.6) + '</g><g class="m2">' + p('M48 84H72Q70 101 60 101Q50 101 48 84Z', '#a83a2c') + p('M53 95Q60 90 67 95Q64 101 60 101Q56 101 53 95Z', '#ff8f86') + '</g></g>' + (o.arm === 'down' ? '' : arm) + '</g>', 'art kid');
  }
  function granny() {
    return svg(132, 192, shadow(62, 184, 42) + '<g class="bd">' + l('M48 160V176M76 160V176', '#d9c3b0', 13) + l('M44 180h8M74 180h8', '#8a4a5a', 11) + p('M26 170Q28 104 62 104Q96 104 98 170Q62 180 26 170Z', '#9b6bb8') + p('M40 118Q62 128 84 118L88 170Q62 177 36 170Z', '#fff4e0') +
      c(62, 146, 5, '#ff9ec4') + l('M36 118Q20 132 24 152', '#9b6bb8', 15) + c(25, 158, 8.5, SKIN) + 
      '<g class="hd" style="transform-origin:62px 104px">' + c(62, 18, 15, '#d5dae0') + c(62, 66, 39, SKIN) + p('M23 66C20 28 44 22 62 22C80 22 104 28 101 66C96 44 82 42 62 40C42 42 28 44 23 66Z', '#e3e7ec') + eye(47, 70, 5) + eye(77, 70, 5) +
      '<g fill="rgba(255,255,255,0.25)" stroke="#7a6a90" stroke-width="3"><circle cx="47" cy="70" r="11.5"/><circle cx="77" cy="70" r="11.5"/><path d="M58.5 70h7" fill="none"/></g>' + e(36, 86, 7, 4.6, '#ffb3a0') + e(88, 86, 7, 4.6, '#ffb3a0') + '<g class="m1">' + l('M53 87Q62 95 71 87', '#b5503c', 3.6) + '</g><g class="m2">' + p('M50 85H74Q72 101 62 101Q52 101 50 85Z', '#a83a2c') + '</g></g><g class="arm" style="transform-origin:86px 120px">' + l('M86 120Q112 112 114 90', '#9b6bb8', 15) + c(115, 80, 10, SKIN) + '</g></g>', 'art kid');
  }

  // ---------- 동물: 머리(200x200 가운데 100,100) + 몸 ----------
  function mouth(y, col) { return '<g class="m1">' + l('M100 ' + (y - 12) + 'V' + y + 'M84 ' + y + 'Q92 ' + (y + 11) + ' 100 ' + y + 'Q108 ' + (y + 11) + ' 116 ' + y, col || DARK, 4) + '</g><g class="m2">' + e(100, y + 7, 17, 15, '#8a2f2a') + e(100, y + 15, 10, 6, '#ff8f86') + '</g>'; }
  var HEAD = {
    lion: function () { var m = ''; for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8; m += c((100 + Math.cos(a) * 70).toFixed(1), (102 + Math.sin(a) * 68).toFixed(1), 27, i % 2 ? '#a9591f' : '#bf6a28'); } return m + c(52, 48, 17, '#f4b94f') + c(148, 48, 17, '#f4b94f') + c(52, 48, 8, '#e08f50') + c(148, 48, 8, '#e08f50') + c(100, 102, 66, '#f8c765') + eye(74, 92, 9.5) + eye(126, 92, 9.5) + e(100, 126, 30, 23, '#fff1d6') + p('M88 110H112Q110 124 100 125Q90 124 88 110Z', '#7a4030') + mouth(136); },
    rabbit: function () { return '<g class="sway">' + e(70, 22, 17, 52, '#fbfbfd', 'transform="rotate(-8 70 60)"') + e(70, 24, 8, 38, '#ffb9cc', 'transform="rotate(-8 70 60)"') + e(130, 22, 17, 52, '#fbfbfd', 'transform="rotate(8 130 60)"') + e(130, 24, 8, 38, '#ffb9cc', 'transform="rotate(8 130 60)"') + '</g>' + c(100, 110, 64, '#fbfbfd', 'stroke="#d9dde6" stroke-width="3"') + eye(74, 102, 9.5) + eye(126, 102, 9.5) + e(56, 124, 12, 8, '#ffcfdc') + e(144, 124, 12, 8, '#ffcfdc') + p('M92 116H108L100 125Z', '#ff8fab') + mouth(137) + '<g class="m1"><rect x="93" y="141" width="14" height="13" rx="3" fill="#fff" stroke="#c9ccd6" stroke-width="2"/></g>'; },
    monkey: function () { return c(30, 102, 24, '#8a5a34') + c(30, 102, 14, '#f0c79a') + c(170, 102, 24, '#8a5a34') + c(170, 102, 14, '#f0c79a') + c(100, 100, 68, '#8a5a34') + p('M100 62C78 46 48 66 54 100C46 118 62 162 100 162C138 162 154 118 146 100C152 66 122 46 100 62Z', '#f6d3a8') + p('M86 34Q100 18 100 36Q106 20 116 34Q104 46 86 34Z', '#8a5a34') + eye(78, 96, 9.5) + eye(122, 96, 9.5) + l('M94 116h0M106 116h0', '#a06a44', 6) + mouth(133, '#7a4030'); },
    elephant: function () { return '<g class="sway">' + e(24, 96, 42, 54, '#8ea3ba') + e(26, 98, 28, 38, '#f0b9c4') + e(176, 96, 42, 54, '#8ea3ba') + e(174, 98, 28, 38, '#f0b9c4') + '</g>' + c(100, 98, 66, '#a9bccf') + eye(70, 90, 9.5) + eye(130, 90, 9.5) + e(52, 116, 11, 7, '#e8b3c0') + e(148, 116, 11, 7, '#e8b3c0') + '<g class="m2">' + e(126, 148, 15, 13, '#8a2f2a') + '</g>' + l('M100 108C100 140 98 160 78 172C62 180 54 168 60 160', '#8ea3ba', 30) + l('M100 104C100 140 98 158 78 170', '#a9bccf', 24) + l('M88 122h24M88 136h23M84 150h22', '#8ea3ba', 3.6); },
    panda: function () { return c(44, 44, 25, '#2d2d35') + c(156, 44, 25, '#2d2d35') + c(100, 102, 68, '#fdfdfd', 'stroke="#d5d8e0" stroke-width="3"') + e(70, 98, 20, 25, '#2d2d35', 'transform="rotate(24 70 98)"') + e(130, 98, 20, 25, '#2d2d35', 'transform="rotate(-24 130 98)"') + c(74, 96, 9, '#fff') + c(126, 96, 9, '#fff') + eye(75, 97, 6.6) + eye(125, 97, 6.6) + e(100, 122, 11, 7.6, '#2d2d35') + mouth(138); },
    giraffe: function () { return l('M80 40V14M120 40V14', '#d99a35', 10) + c(80, 11, 9.5, '#8a5327') + c(120, 11, 9.5, '#8a5327') + e(38, 66, 26, 13, '#f3bf55', 'transform="rotate(18 38 66)"') + e(162, 66, 26, 13, '#f3bf55', 'transform="rotate(-18 162 66)"') + p('M52 70C52 40 76 34 100 34C124 34 148 40 148 70C148 100 140 112 140 132C140 158 122 168 100 168C78 168 60 158 60 132C60 112 52 100 52 70Z', '#f8cd6a') + p('M70 42Q86 36 88 52Q78 64 66 56ZM118 40Q134 40 134 56Q120 62 114 52Z', '#c9812f') + p('M60 132C60 112 82 106 100 106C118 106 140 112 140 132C140 158 122 168 100 168C78 168 60 158 60 132Z', '#fbe6bd') + eye(72, 82, 9.5) + eye(128, 82, 9.5) + l('M86 122v5M114 122v5', '#a86c33', 6) + mouth(142); },
    penguin: function () { return c(100, 100, 68, '#2f3b52') + p('M100 72C88 46 46 58 50 98C52 138 80 156 100 156C120 156 148 138 150 98C154 58 112 46 100 72Z', '#fff') + eye(76, 96, 9.5) + eye(124, 96, 9.5) + e(58, 118, 11, 7, '#ffcfb8') + e(142, 118, 11, 7, '#ffcfb8') + '<g class="m1">' + p('M80 116Q100 104 120 116Q100 138 80 116Z', '#ff9f2e') + l('M84 118Q100 124 116 118', '#d9780f', 3) + '</g><g class="m2">' + p('M78 112Q100 98 122 112Q100 124 78 112Z', '#ff9f2e') + p('M82 122Q100 154 118 122Q100 130 82 122Z', '#ef8a14') + '</g>'; },
    squirrel: function () { return p('M46 60L40 18Q66 24 74 46ZM154 60L160 18Q134 24 126 46Z', '#b8662c') + p('M50 52L48 28Q62 32 68 46ZM150 52L152 28Q138 32 132 46Z', '#f0b98c') + c(100, 102, 66, '#cf7a38') + p('M100 78C84 78 48 96 58 128C66 160 134 160 142 128C152 96 116 78 100 78Z', '#fdebd2') + eye(74, 96, 9.5) + eye(126, 96, 9.5) + e(56, 122, 12, 8, '#ffb99a') + e(144, 122, 12, 8, '#ffb99a') + e(100, 114, 8.5, 6.4, '#5c3719') + mouth(131) + '<g class="m1"><rect x="94" y="135" width="12" height="11" rx="3" fill="#fff" stroke="#d9c3b0" stroke-width="2"/></g>'; }
  };
  var COAT = { lion: ['#f4b94f', '#fff1d6'], rabbit: ['#fbfbfd', '#ffe3ea'], monkey: ['#8a5a34', '#f6d3a8'], elephant: ['#a9bccf', '#c8d6e4'], panda: ['#2d2d35', '#fdfdfd'], giraffe: ['#f8cd6a', '#fbe6bd'], penguin: ['#2f3b52', '#ffffff'], squirrel: ['#cf7a38', '#fdebd2'] };
  // [이름, 좋아하는 먹이]
  var BEASTS = { lion: ['사자', 'meat'], rabbit: ['토끼', 'carrot'], monkey: ['원숭이', 'banana'], elephant: ['코끼리', 'apple'], panda: ['판다', 'bamboo'], giraffe: ['기린', 'leaf'], penguin: ['펭귄', 'fish'], squirrel: ['다람쥐', 'acorn'] };
  function face(id) { return svg(220, 220, '<g transform="translate(10 22)">' + HEAD[id]() + '</g>', 'art face'); }
  function beast(id) {
    var k = COAT[id], edge = id === 'rabbit' ? ' stroke="#d9dde6" stroke-width="3"' : '';
    var extra = id === 'squirrel' ? '<g class="sway">' + p('M236 330C300 320 316 236 268 206C246 194 236 218 250 230C268 250 246 284 214 292Z', '#b8662c') + '</g>' : id === 'lion' ? '<g class="sway">' + l('M224 306Q276 300 272 250', '#f4b94f', 13) + c(272, 240, 17, '#a9591f') + '</g>' : id === 'monkey' ? '<g class="sway">' + l('M226 306Q286 306 278 256Q272 232 254 244', '#8a5a34', 13) + '</g>' : '';
    var spots = id === 'giraffe' ? p('M92 262q18 -10 26 6q-6 18 -24 12zM186 254q20 -4 22 14q-12 14 -26 2zM108 306q16 -8 22 8q-10 14 -24 6zM180 304q18 -6 24 10q-14 12 -26 2z', '#c9812f') : '';
    return svg(320, 350, shadow(155, 342, 104) + extra + '<g class="bd">' + p('M72 344C66 262 96 214 155 214C214 214 244 262 238 344Z', k[0], edge) + p('M106 344C102 284 122 246 155 246C188 246 208 284 204 344Z', k[1]) + spots + e(84, 300, 21, 34, k[0], 'transform="rotate(14 84 300)"' + edge) + e(226, 300, 21, 34, k[0], 'transform="rotate(-14 226 300)"' + edge) +
      '<g class="hd" style="transform-origin:155px 230px"><g transform="translate(35 32) scale(1.2)">' + HEAD[id]() + '</g></g></g>', 'art beast');
  }

  // ---------- 바다에서 찾는 것 ----------
  var SEA = {
    shell: p('M50 92C20 84 6 58 14 36C22 14 78 14 86 36C94 58 80 84 50 92Z', '#ffb3c7') + l('M50 88V20M50 88C36 70 30 46 32 24M50 88C64 70 70 46 68 24M50 88C28 76 16 58 16 38M50 88C72 76 84 58 84 38', '#ee7f9d', 4) + p('M36 86Q50 96 64 86L60 97H40Z', '#ee7f9d'),
    crab: l('M22 66L8 78M26 76L14 90M78 66L92 78M74 76L86 90', '#d9402f', 6) + l('M24 52Q8 44 12 26M76 52Q92 44 88 26', '#d9402f', 8) + p('M2 26Q4 8 20 12Q14 18 20 24Q12 32 2 26ZM98 26Q96 8 80 12Q86 18 80 24Q88 32 98 26Z', '#f0553f') + e(50, 62, 32, 24, '#f0553f') + e(50, 70, 24, 12, '#ff8a70') + l('M40 42V30M60 42V30', '#d9402f', 5) + c(40, 27, 8, '#fff') + c(60, 27, 8, '#fff') + c(41, 28, 4, '#222') + c(59, 28, 4, '#222') + l('M42 62Q50 69 58 62', '#8a2f2a', 3.4),
    star: p('M50 6C56 22 60 32 66 36C74 38 86 36 96 40C90 52 78 58 76 64C74 72 80 84 78 94C66 92 58 82 50 82C42 82 34 92 22 94C20 84 26 72 24 64C22 58 10 52 4 40C14 36 26 38 34 36C40 32 44 22 50 6Z', '#ffb02e') + l('M50 22v4M50 34v3M30 46h3M70 46h-3M36 74l2 -3M64 74l-2 -3', '#ffe2a0', 5) + c(41, 52, 4.6, '#3a2a20') + c(59, 52, 4.6, '#3a2a20') + l('M43 62Q50 69 57 62', '#8a4a10', 3.4),
    octopus: l('M28 60Q10 70 16 88M38 66Q28 82 36 94M62 66Q72 82 64 94M72 60Q90 70 84 88', '#a45cd6', 11) + e(50, 42, 34, 32, '#b974e6') + e(38, 26, 9, 6, 'rgba(255,255,255,0.4)', 'transform="rotate(-24 38 26)"') + c(39, 44, 8, '#fff') + c(61, 44, 8, '#fff') + c(40, 45, 4.4, '#222') + c(60, 45, 4.4, '#222') + e(50, 60, 5.4, 4.6, '#7a3aa0') + e(28, 54, 5, 3.4, '#ff9ec4') + e(72, 54, 5, 3.4, '#ff9ec4'),
    turtle: e(26, 76, 11, 8, '#7cc35c') + e(68, 78, 11, 8, '#7cc35c') + p('M10 68L2 74L14 76Z', '#7cc35c') + c(86, 50, 14, '#8fd36d') + p('M10 70C10 34 30 22 46 22C64 22 80 36 80 70Z', '#3f9d46') + l('M45 24V68M24 40L45 48L68 40M18 60L45 48L74 60', '#2c7a34', 4.4) + l('M8 70H82', '#d9c27a', 7) + c(90, 46, 3.4, '#222') + l('M84 56Q90 60 95 55', '#3f7a2f', 3)
  };
  var SEA_NAME = { shell: '조개', crab: '꽃게', star: '불가사리', octopus: '문어', turtle: '거북이' };

  // ---------- 꽃 (아래에서 자라난다: .stem, .bloom) ----------
  function petals(n, r, rx, ry, fill, cy) { var o = ''; for (var i = 0; i < n; i++) o += '<ellipse cx="50" cy="' + (cy - r) + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" transform="rotate(' + i * 360 / n + ' 50 ' + cy + ')"/>'; return o; }
  var BLOOM = {
    cosmos: function () { return petals(8, 24, 11, 21, '#ff8fc0', 46) + petals(8, 18, 4, 12, '#ffc2dd', 46) + c(50, 46, 11, '#ffd23f') + c(50, 46, 6, '#f2a516'); },
    daisy: function () { return petals(12, 25, 7.4, 20, '#ffffff', 46) + c(50, 46, 14, '#ffc928') + c(46, 42, 5, '#ffe07a'); },
    tulip: function () { return p('M22 30C22 62 34 76 50 76C66 76 78 62 78 30L64 44L50 22L36 44Z', '#ff5a6e') + p('M50 22L64 44L78 30C78 62 66 76 50 76C60 60 60 40 50 22Z', '#e03a54'); },
    sun: function () { return petals(16, 30, 7, 17, '#ffc21f', 46) + petals(16, 26, 4.6, 14, '#ff9f1a', 46) + c(50, 46, 20, '#7a4a26') + c(50, 46, 13, '#5c3719'); },
    violet: function () { return petals(5, 20, 15, 19, '#9b7bf0', 46) + petals(5, 14, 6, 12, '#c9b8ff', 46) + c(50, 46, 9, '#ffd23f'); }
  };
  function flower(kind, bloom) {
    return svg(100, 170, e(50, 160, 40, 9, '#8a5a34') + e(50, 157, 30, 6, '#a8713f') + '<g class="stem">' + l('M50 158Q46 110 50 60', '#3f9d46', 7) + p('M49 126Q18 122 14 98Q44 98 49 126ZM50 112Q80 110 86 84Q56 86 50 112Z', '#5fb84a') + '</g><g class="bloom">' + (bloom || BLOOM[kind]()) + '</g>' +
      '<g class="sprout">' + l('M50 158V134', '#4caf50', 7) + p('M50 138Q28 138 24 116Q46 116 50 138ZM50 138Q72 138 76 116Q54 116 50 138Z', '#6cc858') + '</g>', 'art flower');
  }

  // 꽃잎이 딱 n 장인 꽃: 세어 볼 수 있게 꽃잎마다 테두리
  function petalFlower(n, col) {
    var o = '', rx = Math.min(15, 62 / n + 3), r = n > 6 ? 27 : 24;
    for (var i = 0; i < n; i++) o += '<ellipse cx="50" cy="' + (46 - r) + '" rx="' + rx.toFixed(1) + '" ry="20" fill="' + col + '" stroke="rgba(70,40,70,0.28)" stroke-width="2" transform="rotate(' + (i * 360 / n).toFixed(1) + ' 50 46)"/>';
    return flower(null, o + c(50, 46, 12, col === '#ffd23f' ? '#ff9f2e' : '#ffd23f') + c(47, 43, 4, 'rgba(255,255,255,0.6)'));
  }

  // ---------- 배경 조각 (1200x834) ----------
  function defs() {
    function g(id, a, b, mid) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/>' + (mid ? '<stop offset="0.5" stop-color="' + mid + '"/>' : '') + '<stop offset="1" stop-color="' + b + '"/></linearGradient>'; }
    return '<defs>' + g('va-sky', '#4fb0f5', '#dff3ff', '#a4daff') + g('va-grass', '#9ade6f', '#5cb14a') + g('va-grass2', '#86cf62', '#4a9d40') + g('va-far', '#b5e3c4', '#8fd098') + g('va-sea', '#5cc6ee', '#1f7fc4') + g('va-sand', '#ffe9b8', '#f0c37c') + g('va-river', '#7fd0f2', '#3f9fdc') + g('va-road', '#6b7480', '#4b535e') + g('va-wall', '#fff0cf', '#ffdca0') +
      '<radialGradient id="va-sun"><stop offset="0" stop-color="#fff6c2"/><stop offset="0.55" stop-color="#ffdf5e"/><stop offset="1" stop-color="#ffc93a"/></radialGradient><radialGradient id="va-glow"><stop offset="0" stop-color="rgba(255,244,180,0.85)"/><stop offset="1" stop-color="rgba(255,244,180,0)"/></radialGradient></defs>';
  }
  function cloud(x, y, k, slow) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><g class="drift' + (slow ? ' slow' : '') + '">' + e(0, 20, 92, 26, '#e4f2fc') + c(-40, 6, 30, '#fff') + c(0, -10, 42, '#fff') + c(44, 4, 32, '#fff') + e(2, 14, 88, 22, '#fff') + '</g></g>'; }
  function sky(x) {
    x = x || 930; var rays = ''; for (var i = 0; i < 12; i++) rays += '<path d="M0 -76L7 -104L-7 -104Z" fill="#ffe27a" transform="rotate(' + i * 30 + ')"/>';
    return '<rect width="1200" height="834" fill="url(#va-sky)"/><g transform="translate(' + x + ' 128)">' + c(0, 0, 170, 'url(#va-glow)') + '<g class="rays">' + rays + '</g>' + c(0, 0, 60, 'url(#va-sun)') + '</g>' + cloud(330, 116, 1, true) + cloud(690, 190, 0.7) + cloud(1120, 250, 0.6, true);
  }
  function tree(x, y, k, fruit) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' + shadow(0, 2, 84) + p('M-15 2Q-8 -60 -13 -110H13Q8 -60 17 2Z', '#8a5a34') + p('M3 2Q4 -60 6 -110H13Q8 -60 17 2Z', '#6e4526') + '<g class="sway">' + c(-54, -128, 50, '#4fa84c') + c(54, -126, 52, '#3f9443') + c(0, -176, 66, '#58b554') + c(0, -120, 56, '#4aa24a') + c(-22, -196, 26, '#7ccb68') + c(-66, -146, 16, '#74c462') + (fruit || '') + '</g></g>';
  }
  function tufts(list) { return list.map(function (q) { return l('M' + q[0] + ' ' + q[1] + 'q-4 -14 -10 -18M' + q[0] + ' ' + q[1] + 'q0 -16 0 -24M' + q[0] + ' ' + q[1] + 'q4 -14 11 -17', '#3f8f3a', 4, 'opacity="0.55"'); }).join(''); }
  // 타고 온 내 차 (정비소에서 고른 색·모양 그대로): 왼쪽에서 달려와 선다
  function myCar(x, y, k) {
    var M = Dash.mycar;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><g class="drive-in">' + (M.isSpecial() ? M.rear({ s: { blinkTimer: 0 }, uid: 'visit', time: 0 }) : M.side()) + '</g></g>';
  }

  Dash.art = {
    svg: svg, path: p, line: l, circle: c, ellipse: e, shadow: shadow,
    food: function (id) { return svg(100, 100, FOOD[id], 'art food'); }, FOOD_NAME: FOOD_NAME,
    kid: kid, granny: granny, beast: beast, face: face, BEASTS: BEASTS,
    sea: function (id) { return svg(100, 100, SEA[id], 'art'); }, SEA_NAME: SEA_NAME,
    flower: flower, petalFlower: petalFlower, FLOWERS: Object.keys(BLOOM),
    defs: defs, sky: sky, cloud: cloud, tree: tree, tufts: tufts, myCar: myCar
  };
})(window.Dash);
