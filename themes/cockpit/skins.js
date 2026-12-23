// 계기 모양 더 넣기 (사용자 요청 "계기판을 종류도 더 다양하게"). 배치·도로 화면·동작은 theme.js 와 똑같고 큰 계기 두 개만 다르다.
// 아래 SKINS 에 한 줄(값)을 넣으면 테마가 하나 생긴다. 색은 이 표에서 CSS 변수(--sk-*)로 넘기고, 공통 규칙은 skins.css 에 있다.
//   face [가운데, 가장자리] 판 색   rim [바깥, 안쪽] 테두리   num·tick·hot 숫자·눈금·빨간 구역   ndl [바늘, 테두리]   acc 강조색
//   big [큰 숫자 색, 테두리 색]      sw 'wide' 면 270° 로 돌고 숫자가 한가운데   needle 'slim' | 'fat' | 'stub' | 'none'
//   back(c, side) 계기 뒤에 나오는 것(귀·꽃잎·등지느러미), deco(c, side) 판 위 그림, hub(c, side) 바늘 축, tip(c) 바늘 끝 장식
// 특정 회사의 디자인·로고는 베끼지 않고 '느낌'만.
(function (Dash) {
  'use strict';

  var C = Dash.cockpit, R = C.R, G = C.G, r2 = C.r2, circ = C.circ;
  var LEFT = { cx: 224, cy: 356 }, RIGHT = { cx: 1376, cy: 356 };
  var RAINBOW = ['#ff4b4b', '#ff9a2e', '#ffe03d', '#3ddc6a', '#3d9bff', '#a45cff'];

  // 원을 따라 n 개 (fn(점, 각도, 번호))
  function around(c, r, n, fn, a0, a1) {
    var out = '', from = a0 == null ? 0 : a0, step = a1 == null ? 360 / n : (a1 - from) / (n - 1);
    for (var i = 0; i < n; i++) { var a = from + i * step, p = G.polar(c.cx, c.cy, r, a); out += fn(r2(p.x), r2(p.y), a, i); }
    return out;
  }
  function at(x, y, k, inner, rot) { return '<g transform="translate(' + x + ' ' + y + ')' + (rot ? ' rotate(' + rot + ')' : '') + ' scale(' + k + ')">' + inner + '</g>'; }
  function star(fill) { return '<path d="M0 -1L0.29 -0.4L0.95 -0.31L0.48 0.15L0.59 0.81L0 0.5L-0.59 0.81L-0.48 0.15L-0.95 -0.31L-0.29 -0.4Z" fill="' + fill + '"/>'; }
  function flower(col, mid) {
    return '<g fill="' + col + '"><circle cy="-0.58" r="0.42"/><circle cx="0.55" cy="-0.18" r="0.42"/><circle cx="0.34" cy="0.47" r="0.42"/><circle cx="-0.34" cy="0.47" r="0.42"/><circle cx="-0.55" cy="-0.18" r="0.42"/></g><circle r="0.32" fill="' + mid + '"/>';
  }
  function bolts(c, fill) { return around(c, R + 7, 12, function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="4.5" fill="' + fill + '" stroke="rgba(0,0,0,0.5)" stroke-width="1.5"/>'; }, 15); }
  function hazard(c, a, b) {
    return circ(c, R + 9, 'fill="none" stroke="' + a + '" stroke-width="18"') + circ(c, R + 9, 'fill="none" stroke="' + b + '" stroke-width="18" stroke-dasharray="33.5 33.5"');
  }
  function fish(col) { return '<path d="M-1 0Q0 -0.8 1 0Q0 0.8 -1 0ZM-0.8 0L-1.6 -0.5V0.5Z" fill="' + col + '"/><circle cx="0.5" cy="-0.12" r="0.12" fill="#13202c"/>'; }

  // 동물 얼굴 계기: 귀 + 볼·눈
  function ears(c, out, inn, kind) {
    return [-42, 42].map(function (a) {
      var p = G.polar(c.cx, c.cy, R + 8, a);
      if (kind === 'cat') return at(r2(p.x), r2(p.y), 1, '<path d="M-46 26L0 -58L46 26Z" fill="' + out + '"/><path d="M-24 18L0 -32L24 18Z" fill="' + inn + '"/>', a);
      return circ({ cx: r2(p.x), cy: r2(p.y) }, 44, 'fill="' + out + '"') + circ({ cx: r2(p.x), cy: r2(p.y) }, 25, 'fill="' + inn + '"');
    }).join('');
  }
  function faceArt(c, col) {
    return '<g class="sk-eyes"><circle cx="' + (c.cx - 50) + '" cy="' + (c.cy - 34) + '" r="13" fill="' + col + '"/><circle cx="' + (c.cx + 50) + '" cy="' + (c.cy - 34) + '" r="13" fill="' + col + '"/>' +
      '<circle cx="' + (c.cx - 46) + '" cy="' + (c.cy - 39) + '" r="4.5" fill="#fff"/><circle cx="' + (c.cx + 54) + '" cy="' + (c.cy - 39) + '" r="4.5" fill="#fff"/></g>' +
      '<ellipse cx="' + (c.cx - 84) + '" cy="' + (c.cy + 6) + '" rx="19" ry="12" fill="#ff7f9c" opacity="0.6"/><ellipse cx="' + (c.cx + 84) + '" cy="' + (c.cy + 6) + '" rx="19" ry="12" fill="#ff7f9c" opacity="0.6"/>' +
      '<path d="M' + (c.cx - 30) + ' ' + (c.cy + 40) + 'q15 18 30 0q15 18 30 0" fill="none" stroke="' + col + '" stroke-width="6" stroke-linecap="round"/>';
  }

  var REAL = '슈퍼카·브랜드 느낌', WORK = '일하는 차·탈것', CUTE = '귀여운 계기판';
  var SKINS = [
    { id: 'supercar', name: '슈퍼카', group: REAL, face: ['#1c2410', '#060804'], rim: ['#b6f21a', '#0a0c06'], num: '#f2ffd6', tick: '#b6f21a', hot: '#ff3b30', ndl: ['#ff7a1a', '#3a1500'], acc: '#b6f21a', big: ['#f4ffe0', '#5c8a00'], shape: 'hex', needle: 'stub', core: ['#0a0d05', '#b6f21a'], italic: 1, bg: '#141c06' },
    { id: 'rosso', name: '빨간 스포츠카', group: REAL, face: ['#ffdf3a', '#f2b705'], faceR: ['#2b0a0a', '#0c0303'], rim: ['#c4120f', '#2a0303'], num: '#1a1204', numR: '#fff', tick: '#1a1204', tickR: '#ffe0dc', hot: '#c4120f', ndl: ['#e5241d', '#3a0503'], acc: '#ff4a3d', big: ['#1a1204', '#fff6c8'], bigR: ['#fff', '#c4120f'], italic: 1, bg: '#2a0606', light: 'L' },
    { id: 'muscle', name: '머슬카', group: REAL, face: ['#262b33', '#0b0d11'], rim: ['#e8ecf1', '#3b424c'], num: '#ffb01f', tick: '#ff9a1f', hot: '#ff3b30', ndl: ['#ff5a1f', '#2a0d00'], acc: '#ff9a1f', big: ['#ffc04a', '#7a3c00'], needle: 'fat', bg: '#1d1206', font: 'Impact, "Arial Black", sans-serif',
      deco: function (c) { return circ(c, 118, 'fill="none" stroke="#fff" stroke-width="9" opacity="0.16"') + circ(c, 100, 'fill="none" stroke="#fff" stroke-width="4" opacity="0.16"'); } },
    { id: 'retro60', name: '옛날 차', group: REAL, face: ['#fdf6e2', '#efe0ba'], rim: ['#49b8b0', '#f4f7f9'], num: '#22605b', tick: '#22605b', hot: '#d9483b', ndl: ['#d9483b', '#5a1710'], acc: '#7be0d8', big: ['#22605b', '#ffffff'], needle: 'slim', light: 1, bg: '#0d2423', font: 'Futura, "Avenir Next", sans-serif',
      deco: function (c) { return circ(c, 104, 'fill="#dff3ee"') + circ(c, 104, 'fill="none" stroke="#49b8b0" stroke-width="4"'); } },
    { id: 'german', name: '정밀 계기', group: REAL, face: ['#1a1d22', '#08090b'], rim: ['#c3cad2', '#15181c'], num: '#ffffff', tick: '#ffffff', hot: '#ff3b30', ndl: ['#ff3322', '#320500'], acc: '#e6ecf5', big: ['#ffffff', '#5a6b84'], needle: 'slim', fine: 1, bg: '#12161c',
      deco: function (c) { return circ(c, 96, 'fill="none" stroke="#5a6472" stroke-width="2"') + circ(c, 92, 'fill="#101318"'); } },
    { id: 'british', name: '남색 신사', group: REAL, face: ['#24406f', '#0c1a35'], rim: ['#e2c36b', '#5a4312'], num: '#fbf3dd', tick: '#e2c36b', hot: '#ff6b5a', ndl: ['#ffffff', '#1a2a4a'], acc: '#e2c36b', big: ['#fbf3dd', '#7a5c14'], needle: 'slim', bg: '#0b1426', font: 'Didot, Georgia, serif',
      deco: function (c) { return circ(c, 112, 'fill="none" stroke="#e2c36b" stroke-width="2.5"') + around(c, 112, 24, function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="3" fill="#e2c36b"/>'; }); } },
    { id: 'jdm', name: '하얀 스포츠', group: REAL, face: ['#ffffff', '#dbe6f2'], rim: ['#2f7fff', '#0b1a33'], num: '#1552c9', tick: '#1552c9', hot: '#e5241d', ndl: ['#e5241d', '#4a0603'], acc: '#4f9dff', big: ['#1552c9', '#ffffff'], light: 1, italic: 1, bg: '#081a36', shift: 1 },
    { id: 'hyper', name: '하이퍼카', group: REAL, face: ['#1b1512', '#070504'], rim: ['#d98a54', '#2a1509'], num: '#ffd9bd', tick: '#d98a54', hot: '#ff3b30', ndl: ['#ffb27a', '#3a1b08'], acc: '#ffa466', big: ['#fff1e6', '#b35a1e'], sw: 'wide', needle: 'stub', core: ['#0c0806', '#d98a54'], bg: '#1c0f07' },
    { id: 'ev', name: '미래 자동차', group: REAL, face: ['#0d2230', '#050d13'], rim: ['#1b3a4a', '#050d13'], num: '#a9f5ea', tick: '#2fd9c4', hot: '#ff5a7a', ndl: ['#6ffbe8', '#0a3b3a'], acc: '#2fe6d0', big: ['#ffffff', '#12897c'], sw: 'wide', needle: 'none', bg: '#06222a' },

    { id: 'police', name: '경찰차', group: WORK, face: ['#1b3f8f', '#0a1a40'], rim: ['#ffffff', '#1a2f66'], num: '#ffffff', tick: '#ffffff', hot: '#ff4a40', ndl: ['#ffd21f', '#4a3500'], acc: '#6fa8ff', big: ['#ffffff', '#2f6fe0'], bg: '#0a1638',
      back: function (c) { return around(c, R + 9, 16, function (x, y, a, i) { return '<circle class="sk-lamp ' + (i % 2 ? 'b' : 'a') + '" cx="' + x + '" cy="' + y + '" r="13"/>'; }); },
      deco: function (c) { return at(c.cx, c.cy + 6, 100, star('rgba(255,210,31,0.28)')); } },
    { id: 'fire', name: '소방차', group: WORK, face: ['#c81f1a', '#6b0a08'], rim: ['#ffcf3a', '#5a1200'], num: '#fff7d6', tick: '#ffe07a', hot: '#ffffff', ndl: ['#ffffff', '#4a0a05'], acc: '#ffb02e', big: ['#ffffff', '#ff8a1f'], bg: '#2c0705',
      deco: function (c) { return '<path class="sk-flame" d="M' + c.cx + ' ' + (c.cy + 70) + 'c-90 -8 -80 -90 -36 -118c2 34 14 40 26 40c-14 -56 14 -86 42 -104c-8 44 22 52 40 84c20 44 -8 94 -72 98z" fill="#ff9a1f" opacity="0.42"/>'; } },
    { id: 'bus', name: '노란 버스', group: WORK, face: ['#ffd84a', '#f7b500'], rim: ['#23272e', '#f7b500'], num: '#23272e', tick: '#23272e', hot: '#d9291f', ndl: ['#23272e', '#fff'], acc: '#ffd02e', big: ['#23272e', '#fff3c0'], light: 1, needle: 'fat', bg: '#2a2005',
      deco: function (c) { return circ(c, 104, 'fill="#fff7d8"'); } },
    { id: 'digger', name: '공사장', group: WORK, face: ['#3a3f46', '#191c20'], rim: ['#ffc21f', '#191c20'], num: '#ffd24a', tick: '#ffc21f', hot: '#ff4a30', ndl: ['#ff7a1a', '#2a1000'], acc: '#ffc21f', big: ['#ffe07a', '#8a5c00'], needle: 'fat', bg: '#1f1a08', font: 'Impact, "Arial Black", sans-serif',
      rimArt: function (c) { return hazard(c, '#ffc21f', '#191c20'); } },
    { id: 'train', name: '증기 기관차', group: WORK, face: ['#fff5dc', '#e6cf9e'], rim: ['#c98a3a', '#5a3410'], num: '#3a2410', tick: '#5a3410', hot: '#b3261e', ndl: ['#1a1a1a', '#c98a3a'], acc: '#ffc46b', big: ['#3a2410', '#fff5dc'], needle: 'slim', light: 1, bg: '#24150a', font: 'Rockwell, Georgia, serif',
      rimArt: function (c) { return bolts(c, '#ffe0a3'); },
      deco: function (c) { return at(c.cx, c.cy, 1, '<g class="sk-gear" fill="#d9a35a" opacity="0.6">' + [0, 45, 90, 135].map(function (a) { return '<rect x="-14" y="-96" width="28" height="192" rx="5" transform="rotate(' + a + ')"/>'; }).join('') + '<circle r="74"/></g><circle r="46" fill="#fbeccb"/>'); } },
    { id: 'plane', name: '비행기', group: WORK, face: ['#15181d', '#050607'], rim: ['#59636f', '#15181d'], num: '#ffffff', tick: '#ffffff', hot: '#ff3b30', ndl: ['#ffffff', '#111'], acc: '#7fd0ff', big: ['#ffffff', '#1f5fa8'], needle: 'stub', bg: '#0a1520',
      rimArt: function (c) { return bolts(c, '#aeb7c1'); },
      deco: function (c, side) {
        // 가운데 하늘·땅 창 (인공 수평의처럼 천천히 기울어진다)
        return '<clipPath id="sk-ah-' + side + '"><circle cx="' + c.cx + '" cy="' + c.cy + '" r="104"/></clipPath><g clip-path="url(#sk-ah-' + side + ')"><g class="sk-horizon" style="transform-origin:' + c.cx + 'px ' + c.cy + 'px"><rect x="' + (c.cx - 160) + '" y="' + (c.cy - 160) + '" width="320" height="160" fill="#2f8fe0"/><rect x="' + (c.cx - 160) + '" y="' + c.cy + '" width="320" height="160" fill="#8a5a2b"/><path d="M' + (c.cx - 160) + ' ' + c.cy + 'h320M' + (c.cx - 30) + ' ' + (c.cy - 34) + 'h60M' + (c.cx - 44) + ' ' + (c.cy - 66) + 'h88" stroke="#fff" stroke-width="4"/></g></g>' +
          circ(c, 104, 'fill="none" stroke="#59636f" stroke-width="6"') + '<path d="M' + (c.cx - 74) + ' ' + c.cy + 'h38l14 16M' + (c.cx + 74) + ' ' + c.cy + 'h-38l-14 16" fill="none" stroke="#ffd21f" stroke-width="8" stroke-linejoin="round"/>';
      }, hub: function () { return ''; } },
    { id: 'boat', name: '배', group: WORK, face: ['#ffffff', '#dfe9ef'], rim: ['#d9a441', '#7a5312'], num: '#143a5e', tick: '#143a5e', hot: '#d9291f', ndl: ['#d9291f', '#3a0705'], acc: '#ffd27a', big: ['#143a5e', '#ffffff'], light: 1, bg: '#08243a',
      back: function (c) { return around(c, R + 26, 8, function (x, y, a) { return at(x, y, 1, '<rect x="-9" y="-24" width="18" height="44" rx="8" fill="#8a5a2b" stroke="#4a2c10" stroke-width="2"/>', a); }, 0); },
      deco: function (c) { return '<path d="M' + c.cx + ' ' + (c.cy - 104) + 'L' + (c.cx + 17) + ' ' + (c.cy - 17) + 'L' + (c.cx + 104) + ' ' + c.cy + 'L' + (c.cx + 17) + ' ' + (c.cy + 17) + 'L' + c.cx + ' ' + (c.cy + 104) + 'L' + (c.cx - 17) + ' ' + (c.cy + 17) + 'L' + (c.cx - 104) + ' ' + c.cy + 'L' + (c.cx - 17) + ' ' + (c.cy - 17) + 'Z" fill="#9fc4dd" opacity="0.65"/>'; } },

    { id: 'bear', name: '곰돌이', group: CUTE, face: ['#e2a767', '#c98744'], rim: ['#8a5426', '#c98744'], num: '#4a2a10', tick: '#6b3f1a', hot: '#c4201a', ndl: ['#ffffff', '#4a2a10'], acc: '#ffc98a', big: ['#4a2a10', '#ffe6c8'], light: 1, bg: '#26170a',
      back: function (c) { return ears(c, '#8a5426', '#f0b9a0'); }, smile: 1, deco: function (c) { return faceArt(c, '#2a1608'); } },
    { id: 'cat', name: '고양이', group: CUTE, face: ['#ffffff', '#ffe3ee'], rim: ['#ff8fb8', '#ffe3ee'], num: '#c22f6e', tick: '#ff8fb8', hot: '#e5241d', ndl: ['#ff4f94', '#7a1040'], acc: '#ff9cc4', big: ['#c22f6e', '#ffffff'], light: 1, bg: '#33101f',
      back: function (c) { return ears(c, '#ff8fb8', '#ffe3ee', 'cat'); }, smile: 1, deco: function (c) { return faceArt(c, '#5a1a36'); } },
    { id: 'dino', name: '공룡', group: CUTE, face: ['#a8e86a', '#5fb53a'], rim: ['#2f7d32', '#8ad24f'], num: '#17451a', tick: '#2f7d32', hot: '#e5241d', ndl: ['#fff6dc', '#4a3a14'], acc: '#9cf06a', big: ['#17451a', '#eaffd0'], light: 1, needle: 'fat', bg: '#0f2a10',
      back: function (c) { return around(c, R + 12, 11, function (x, y, a, i) { return at(x, y, 1, '<path d="M-24 14L0 -34L24 14Z" fill="' + (i % 2 ? '#ffb02e' : '#ff7a3d') + '"/>', a); }, -100, 100); },
      smile: 1, deco: function (c) { return faceArt(c, '#123a14'); } },
    { id: 'donut', name: '도넛', group: CUTE, face: ['#fff6e8', '#ffe2c0'], rim: ['#ff8fc0', '#c77b3a'], num: '#8a3f1a', tick: '#c77b3a', hot: '#e5241d', ndl: ['#7a3cff', '#2a0a6a'], acc: '#ffb0d4', big: ['#8a3f1a', '#ffffff'], light: 1, needle: 'fat', bg: '#331522',
      rimArt: function (c) { return circ(c, R + 8, 'fill="none" stroke="#c77b3a" stroke-width="30"') + circ(c, R + 6, 'fill="none" stroke="#ff8fc0" stroke-width="24"') + around(c, R + 6, 30, function (x, y, a, i) { return '<rect x="' + (x - 7) + '" y="' + (y - 2.5) + '" width="14" height="5" rx="2.5" fill="' + ['#fff', '#ffe03d', '#6fd8ff', '#7be07a'][i % 4] + '" transform="rotate(' + (i * 67) + ' ' + x + ' ' + y + ')"/>'; }); },
      deco: function (c) { return [[-92, -30, '#ffb0d4'], [86, -52, '#a8e6ff'], [-60, 34, '#c8f0a0'], [66, 36, '#ffe08a']].map(function (d) { return at(c.cx + d[0], c.cy + d[1], 20, star(d[2])); }).join(''); } },
    { id: 'ocean', name: '바닷속', group: CUTE, face: ['#3fc0ee', '#0a5fa8'], rim: ['#ffe2a0', '#0a5fa8'], num: '#ffffff', tick: '#d6f6ff', hot: '#ff5a4f', ndl: ['#ffb02e', '#7a3a00'], acc: '#7fe3ff', big: ['#ffffff', '#0a4a86'], bg: '#052a44',
      deco: function (c, side) { return '<g class="sk-swim">' + at(c.cx - 40, c.cy - 70, 26, fish('#ff8a3d')) + at(c.cx + 62, c.cy + 44, 20, fish('#ffe03d')) + at(c.cx - 74, c.cy + 40, 16, fish('#ff86b8')) + '</g>' +
        '<g class="sk-bubbles" fill="none" stroke="#fff" stroke-width="3" opacity="0.7">' + [[-20, 60, 8], [30, 20, 11], [84, -20, 7], [-96, -8, 9]].map(function (b) { return '<circle cx="' + (c.cx + b[0]) + '" cy="' + (c.cy + b[1]) + '" r="' + b[2] + '"/>'; }).join('') + '</g>'; } },
    { id: 'rainbow', name: '무지개', group: CUTE, face: ['#ffffff', '#e4f2ff'], rim: ['#ffffff', '#cfe4ff'], num: '#3a4a7a', tick: '#7a8ac0', hot: '#e5241d', ndl: ['#ff4f94', '#5a0a34'], acc: '#ffd0f0', big: ['#3a4a7a', '#ffffff'], light: 1, bg: '#1c1a3a',
      deco: function (c) { return RAINBOW.map(function (k, i) { return '<path d="' + G.arc(c.cx, c.cy + 20, 104 - i * 12, -90, 90) + '" fill="none" stroke="' + k + '" stroke-width="12" opacity="0.75"/>'; }).join('') + [-92, 92].map(function (dx) { return at(c.cx + dx * 0.8, c.cy + 24, 1, '<path d="M-34 14a20 16 0 0 1 8 -28a26 22 0 0 1 46 -2a20 17 0 0 1 12 30Z" fill="#fff" stroke="#cfe0f2" stroke-width="2"/>'); }).join(''); } },
    { id: 'flower', name: '꽃밭', group: CUTE, face: ['#fff9d8', '#ffe27a'], rim: ['#ffc21f', '#fff3b0'], num: '#7a4a00', tick: '#c98a10', hot: '#e5241d', ndl: ['#2f9e5b', '#0c3a1e'], acc: '#ffb0d4', big: ['#7a4a00', '#ffffff'], light: 1, bg: '#10260f',
      back: function (c) { return around(c, R + 8, 16, function (x, y, a, i) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="26" ry="38" fill="' + (i % 2 ? '#ff9cc4' : '#ff7fb0') + '" transform="rotate(' + a + ' ' + x + ' ' + y + ')"/>'; }); },
      deco: function (c) { return at(c.cx - 72, c.cy + 30, 24, flower('#ffffff', '#ffb02e')) + at(c.cx + 78, c.cy + 24, 20, flower('#ff9cc4', '#fff')) + at(c.cx + 44, c.cy - 70, 17, flower('#9cc8ff', '#ffe03d')); } },
    { id: 'xmas', name: '크리스마스', group: CUTE, face: ['#1f7a3f', '#0b3d1e'], rim: ['#e5322b', '#7a0f0c'], num: '#ffffff', tick: '#ffe07a', hot: '#ff6a5f', ndl: ['#ffd21f', '#5a3a00'], acc: '#ffd24a', big: ['#ffffff', '#c4120f'], bg: '#0a2412',
      rimArt: function (c) { return around(c, R + 8, 24, function (x, y, a, i) { return '<circle class="sk-bulb b' + i % 4 + '" cx="' + x + '" cy="' + y + '" r="8" fill="' + ['#ffe03d', '#6fd8ff', '#ffffff', '#7be07a'][i % 4] + '"/>'; }); },
      deco: function (c) { return '<path d="M' + c.cx + ' ' + (c.cy - 104) + 'L' + (c.cx - 40) + ' ' + (c.cy - 46) + 'H' + (c.cx - 18) + 'L' + (c.cx - 62) + ' ' + (c.cy + 6) + 'H' + (c.cx - 34) + 'L' + (c.cx - 84) + ' ' + (c.cy + 60) + 'H' + (c.cx + 84) + 'L' + (c.cx + 34) + ' ' + (c.cy + 6) + 'H' + (c.cx + 62) + 'L' + (c.cx + 18) + ' ' + (c.cy - 46) + 'H' + (c.cx + 40) + 'Z" fill="#2f9e5b"/>' +
        around(c, 122, 8, function (x, y) { return '<path d="M' + x + ' ' + y + 'm-9 0h18m-9 -9v18m-6 -15l12 12m0 -12l-12 12" stroke="#fff" stroke-width="2.6" opacity="0.7"/>'; }, 22); },
      hub: function (c) { return at(c.cx, c.cy, 34, star('#ffd21f')); } },
    { id: 'ladybug', name: '무당벌레', group: CUTE, face: ['#ff5a4a', '#d4231b'], rim: ['#15181c', '#d4231b'], num: '#ffffff', tick: '#ffffff', hot: '#ffe03d', ndl: ['#ffffff', '#15181c'], acc: '#ff8a7a', big: ['#ffffff', '#15181c'], bg: '#2a0806', needle: 'fat',
      back: function (c) { return '<path d="M' + (c.cx - 60) + ' ' + (c.cy - R - 6) + 'q-22 -30 -44 -26M' + (c.cx + 60) + ' ' + (c.cy - R - 6) + 'q22 -30 44 -26" stroke="#8a939e" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="' + (c.cx - 106) + '" cy="' + (c.cy - R - 32) + '" r="11" fill="#8a939e"/><circle cx="' + (c.cx + 106) + '" cy="' + (c.cy - R - 32) + '" r="11" fill="#8a939e"/>'; },
      deco: function (c) { return [[-72, -52, 24], [72, -52, 24], [-88, 24, 20], [88, 24, 20], [0, -92, 20]].map(function (d) { return '<circle cx="' + (c.cx + d[0]) + '" cy="' + (c.cy + d[1]) + '" r="' + d[2] + '" fill="#15181c" opacity="0.8"/>'; }).join(''); } }
  ];

  function dial(K, c, side) {
    var isL = side === 'left', cfg = isL ? C.TACH : C.SPEED;
    var sw = K.sw === 'wide' ? C.SW_WIDE : C.SW, wide = K.sw === 'wide', stub = K.needle === 'stub' || wide;
    var face = !isL && K.faceR || K.face, gid = 'sk-f-' + K.id + '-' + side;
    var bright = K.light === 1 || (K.light === 'L' && isL);
    var out = '<defs><radialGradient id="' + gid + '" cx="50%" cy="42%" r="64%"><stop offset="0" stop-color="' + face[0] + '"/><stop offset="1" stop-color="' + face[1] + '"/></radialGradient></defs>';
    out += '<g class="sk-' + (isL ? 'l' : 'r') + '">' + C.shade(c) + (K.back ? K.back(c, side) : '');
    if (K.shape === 'hex') {
      out += '<polygon points="' + C.hexPoints(c.cx, c.cy, 238) + '" fill="' + K.rim[1] + '" stroke="' + K.rim[0] + '" stroke-width="7" stroke-linejoin="round"/>' + circ(c, R - 2, 'fill="url(#' + gid + ')"');
    } else {
      out += circ(c, R + 16, 'fill="' + K.rim[0] + '" stroke="rgba(0,0,0,0.55)" stroke-width="3"') + (K.rimArt ? K.rimArt(c) : circ(c, R + 12, 'fill="none" stroke="#fff" stroke-width="2.5" opacity="0.35"')) +
        circ(c, R + 3, 'fill="' + K.rim[1] + '"') + circ(c, R - 1, 'fill="url(#' + gid + ')"');
    }
    if (!bright) out += C.halo(c, wide ? 0 : 34);
    out += K.deco ? K.deco(c, side) : '';
    // 유리에 비친 빛
    out += '<path d="M' + (c.cx - 170) + ' ' + (c.cy - 70) + 'A184 184 0 0 1 ' + (c.cx + 100) + ' ' + (c.cy - 154) + 'Q' + (c.cx - 40) + ' ' + (c.cy - 130) + ' ' + (c.cx - 170) + ' ' + (c.cy - 70) + 'Z" fill="#fff" opacity="' + (bright ? 0.35 : 0.07) + '"/>';
    if (wide) out += C.track(c, R - 12, sw);
    if (isL) out += C.zone(c, C.TACH, sw, R - 19, 15);
    out += C.trail(c, side, R - (wide ? 12 : 7), sw);
    out += C.scale(c, cfg, sw, { r: R - (wide ? 26 : 13), labelR: R - (K.core ? 60 : wide ? 72 : 62), tuck: K.core ? 0 : 8, majorLen: wide ? 14 : K.fine ? 22 : 28, minorLen: wide ? 8 : 13, minor: K.fine ? (isL ? 0.125 : 5) : wide ? (isL ? 1 : 20) : 0 });
    if (K.core) out += circ(c, 90, 'fill="' + K.core[0] + '" stroke="' + K.core[1] + '" stroke-width="5"');
    if (K.shift && isL) out += C.shiftLights(c);
    // 큰 숫자: 넓은 것·가운데 화면이 있는 것은 한가운데, 나머지는 아래 빈 곳
    var mid = wide || !!K.core;
    if (isL) out += (K.shift || K.smile ? '' : C.mode(c.cx, mid ? c.cy + (wide ? 150 : 158) : c.cy - 84, bright)) + C.gear(c, mid ? 38 : 172);
    else out += C.speed(c, mid ? 38 : 172);
    if (bright) out += circ(c, R - 1, 'class="ck-face-dim"');
    if (!isL) out += C.marks(c, R - 2, 1, R - 31, 1);
    if (K.needle === 'none') out += C.head(c, side, R - 12);
    else if (stub) out += C.stub(c, side, K.core ? 94 : 110, R - 14, 22);
    else {
      out += K.needle === 'slim' ? C.needle(c, side, R - 16, 52, 10, '<circle class="sk-cw" cx="' + c.cx + '" cy="' + (c.cy + 40) + '" r="10"/>') : C.needle(c, side, R - 20, 38, K.needle === 'fat' ? 26 : 17);
      out += K.hub ? K.hub(c, side) : circ(c, K.needle === 'fat' ? 30 : 24, 'fill="' + K.ndl[0] + '" stroke="' + K.ndl[1] + '" stroke-width="5"') + circ(c, 9, 'fill="' + K.ndl[1] + '"');
    }
    return out + '</g>';
  }

  // 색 표 → CSS 변수 (skins.css 가 쓴다)
  function vars(K) {
    var v = { accent: K.acc, 'bg-tint': K.bg, face0: K.face[0], 'sk-num': K.num, 'sk-tick': K.tick, 'sk-hot': K.hot, 'sk-ndl': K.ndl[0], 'sk-ndl2': K.ndl[1], 'sk-big': K.big[0], 'sk-big2': K.big[1],
      'sk-num-r': K.numR || K.num, 'sk-tick-r': K.tickR || K.tick, 'sk-bigr': (K.bigR || K.big)[0], 'sk-bigr2': (K.bigR || K.big)[1],
      'sk-mini': K.face[K.light ? 0 : 1], 'sk-rim': K.rim[0], 'sk-font': K.font || 'inherit', 'sk-style': K.italic ? 'italic' : 'normal' };
    var out = '';
    for (var k in v) out += '--' + k + ':' + v[k] + ';';
    return out;
  }
  var css = '';
  SKINS.forEach(function (K) {
    css += '.ck.v-' + K.id + '{' + vars(K) + '}';
    var sw = K.sw === 'wide' ? C.SW_WIDE : C.SW, tr = R - (K.sw === 'wide' ? 12 : 7);
    C.add({
      id: 'cockpit-' + K.id, key: K.id, cls: 'skin', name: K.name, group: K.group, L: sw, R: sw, trailL: tr, trailR: tr, mini: K.shape === 'hex' ? 'hex' : 'circle',
      left: function (c) { return dial(K, c, 'left'); }, right: function (c) { return dial(K, c, 'right'); },
      // 고르기 카드에는 진짜 계기를 작게 그대로 보여 준다
      livePreview: function () { return dial(K, LEFT, 'left').replace('id="ck-needle-left"', 'transform="rotate(-48 224 356)"') + '|' + dial(K, RIGHT, 'right').replace('id="ck-needle-right"', 'transform="rotate(34 1376 356)"'); },
      pv: { kind: 'needle', bg: K.bg, face: K.face[0], rim: K.rim[0], needle: K.ndl[0], accent: K.acc }
    });
  });
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
})(window.Dash);
