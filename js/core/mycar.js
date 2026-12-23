// 내 차 꾸미기 값과 그림 (사용자 요청 "정비소에 가서 자동차의 색이나 방향지시등이 깜빡거리는 형태를 변경").
// 고르는 화면은 js/garage.js, 여기는 값·저장·그림만. 도로(scene.js)·주차(parkview.js)·계기판 깜빡이(themes/cockpit)가 같이 쓴다.
//
//   Dash.mycar.cfg                      지금 고른 값 { color, kind, blink, turnIcon, … }
//   Dash.mycar.set(key, value)          바꾸고 이 기기에 저장 (localStorage 'dash.mycar')
//   Dash.mycar.rear({ s, brake, … })    뒤에서 본 내 차 (m 단위, 원점 = 땅에 닿는 가운데, 위쪽이 −y)
//   Dash.mycar.side(spin)               옆에서 본 내 차 (정비소용, 바퀴가 보인다)
//   Dash.mycar.lit(s)                   깜빡이 다섯 칸 중 켜진 칸 [안쪽 … 바깥쪽] (모양마다 다르게)
// 흰 차를 좋아해서 처음은 흰색. 특정 회사의 모양·로고는 넣지 않는다.
(function (Dash) {
  'use strict';

  var KEY = 'dash.mycar';
  var SEGS = 5;
  var PERIOD = 0.8;   // 깜빡이 한 번 (켜짐 + 꺼짐, vehicle.js BLINK_PERIOD 의 두 배)

  // 고를 수 있는 것들. name 은 말로 읽어 주는 이름
  var OPTIONS = {
    color: [
      ['white', '하양', '#f5f7fa'], ['red', '빨강', '#e5322b'], ['orange', '주황', '#ff8a1f'], ['yellow', '노랑', '#ffd02e'],
      ['green', '초록', '#2fb457'], ['mint', '민트', '#6fdcc4'], ['sky', '하늘색', '#4fb5ff'], ['blue', '파랑', '#2457d6'],
      ['purple', '보라', '#8a4fe0'], ['pink', '분홍', '#ff86b8'], ['black', '검정', '#23272e'], ['gold', '금색', '#d9ab3c'],
      ['silver', '은색', '#b9c3ce', 'gift']
    ],
    kind: [
      ['car', '승용차', '🚗'], ['suv', '큰 차', '🚙'], ['sports', '스포츠카', '🏎️'], ['police', '경찰차', '🚓'], ['fire', '소방차', '🚒'],
      ['ambulance', '구급차', '🚑'], ['bus', '버스', '🚌'], ['dump', '덤프트럭', '🚚'], ['mixer', '레미콘', '🚧'], ['taxi', '택시', '🚕']
    ],
    // 깜빡이가 켜지는 모양
    blink: [
      ['basic', '한 번에 반짝'], ['flow', '차례로 흐르기'], ['runner', '한 칸씩 달리기'], ['double', '빠르게 두 번'],
      ['grow', '커졌다 작아졌다'], ['twinkle', '번갈아 반짝']
    ],
    // 계기판 깜빡이 그림
    turnIcon: [['arrow', '화살표', '➡️'], ['star', '별', '⭐'], ['heart', '하트', '❤️'], ['paw', '발자국', '🐾']],
    blinkSound: [['tick', '똑딱', '🕰️'], ['xylo', '실로폰', '🎵'], ['drop', '물방울', '💧'], ['robot', '로봇', '🤖']],
    horn: [['car', '빵빵', '📯'], ['train', '기차', '🚂'], ['duck', '오리', '🦆'], ['cow', '소', '🐮'], ['song', '딴딴따', '🎺'], ['bell', '따르릉', '🔔'],
      ['dog', '멍멍', '🐶', 'gift'], ['cat', '야옹', '🐱', 'gift'], ['ship', '뱃고동', '🚢', 'gift'], ['ufo', '뿅뿅 우주선', '🛸', 'gift'], ['elephant', '코끼리', '🐘', 'gift']],
    wheel: [['silver', '은색 바퀴', '#cfd6de'], ['black', '검은 바퀴', '#343a42'], ['gold', '금색 바퀴', '#e0b040'], ['red', '빨간 바퀴', '#ff4438'], ['blue', '파란 바퀴', '#3d9bff'], ['rainbow', '무지개 바퀴', 'rainbow'],
      ['star', '별 바퀴', '#ffd02e', 'gift'], ['flower', '꽃 바퀴', '#ff9ec4', 'gift'], ['candy', '사탕 바퀴', '#ff4b5c', 'gift'], ['smile', '웃는 바퀴', '#ffd84a', 'gift']],
    sticker: [['none', '없음', '⬜'], ['star', '별', '⭐'], ['heart', '하트', '❤️'], ['bolt', '번개', '⚡'], ['flame', '불꽃', '🔥'], ['flower', '꽃', '🌼'], ['stripe', '줄무늬', '🏁'],
      ['rocket', '로켓', '🚀', 'gift'], ['dino', '공룡', '🦕', 'gift'], ['rainbow', '무지개', '🌈', 'gift'], ['sun', '해님', '☀️', 'gift'], ['moon', '달님', '🌙', 'gift'], ['clover', '네 잎 클로버', '🍀', 'gift'], ['paw', '발바닥', '🐾', 'gift']],
    roof: [['none', '없음', '⬜'], ['wing', '날개', '🪽'], ['ears', '토끼 귀', '🐰'], ['crown', '왕관', '👑'], ['beacon', '경광등', '🚨'], ['santa', '산타 모자', '🎅'], ['tree', '크리스마스 나무', '🎄'], ['box', '짐', '🧳'],
      ['propeller', '프로펠러', '🚁', 'gift'], ['balloon', '풍선', '🎈', 'gift'], ['cake', '케이크', '🎂', 'gift']],
    glow: [['none', '없음', ''], ['blue', '파랑', '#3d9bff'], ['pink', '분홍', '#ff4fb0'], ['green', '초록', '#36e06a'], ['yellow', '노랑', '#ffd02e'], ['rainbow', '무지개', 'rainbow'],
      ['purple', '보라', '#a45cff', 'gift'], ['red', '빨강', '#ff4438', 'gift']],
    smoke: [['white', '하얀 연기', '💨'], ['rainbow', '무지개 연기', '🌈'], ['heart', '하트', '💕'], ['bubble', '비눗방울', '🫧'], ['star', '별', '✨', 'gift'], ['flower', '꽃', '🌸', 'gift']]
  };
  var DEF = { color: 'white', kind: 'car', blink: 'basic', turnIcon: 'arrow', blinkSound: 'tick', horn: 'car', wheel: 'silver',
    sticker: 'none', roof: 'none', glow: 'none', smoke: 'white', plate: 7 };

  var cfg = {};
  function row(key, id) {
    var list = OPTIONS[key];
    for (var i = 0; i < list.length; i++) if (list[i][0] === id) return list[i];
    return null;
  }
  function valid(key, v) { return key === 'plate' ? v >= 0 && v <= 99 && Math.floor(v) === v : !!(OPTIONS[key] && row(key, v)); }
  (function load() {
    for (var k in DEF) cfg[k] = DEF[k];
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      for (var j in DEF) if (valid(j, saved[j])) cfg[j] = saved[j];
    } catch (e) { /* 처음이면 기본값 */ }
  })();
  // 정보창의 차 그림도 같은 색으로 (CSS 변수)
  function paint() { document.documentElement.style.setProperty('--mycar', colorHex()); }
  function set(key, v) {
    if (!valid(key, v)) return;
    cfg[key] = v;
    artCache = {};
    paint();
    try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* 무시 */ }
  }

  // ---------- 깜빡이 ----------
  function pattern(id, p) {
    var i, out = [];
    for (i = 0; i < SEGS; i++) {
      out.push(id === 'flow' ? p < 0.8 && p >= i * 0.1
        : id === 'runner' ? Math.floor(p * SEGS) === i
          : id === 'double' ? p < 0.14 || (p >= 0.26 && p < 0.4)
            : id === 'grow' ? (p < 0.5 ? p * 2 : 2 - p * 2) * SEGS > i + 0.2
              : id === 'twinkle' ? (p < 0.5 ? i % 2 === 0 : i % 2 === 1)
                : p < 0.5);
    }
    return out;
  }
  function lit(s) { return pattern(cfg.blink, s.blinkTimer % PERIOD / PERIOD); }

  // ---------- 그림 도우미 ----------
  function f(n) { return Math.round(n * 1000) / 1000; }
  function shade(hex, k) { // k > 0 밝게, < 0 어둡게
    var n = parseInt(hex.slice(1), 16);
    function c(v) { return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); }
    return '#' + (1 << 24 | c(n >> 16 & 255) << 16 | c(n >> 8 & 255) << 8 | c(n & 255)).toString(16).slice(1);
  }
  function colorHex() { return row('color', cfg.color)[2]; }
  var RAINBOW = ['#ff4b4b', '#ff9a2e', '#ffe03d', '#3ddc6a', '#3d9bff', '#a45cff'];

  // 스티커: 가운데 (0,0), 반지름 1
  var STICKERS = {
    star: '<path d="M0 -1L0.29 -0.4L0.95 -0.31L0.48 0.15L0.59 0.81L0 0.5L-0.59 0.81L-0.48 0.15L-0.95 -0.31L-0.29 -0.4Z" fill="#ffd02e" stroke="#c98a00" stroke-width="0.12"/>',
    heart: '<path d="M0 0.85C-1.5 -0.15 -0.9 -1.05 -0.4 -0.95Q-0.1 -0.9 0 -0.5Q0.1 -0.9 0.4 -0.95C0.9 -1.05 1.5 -0.15 0 0.85Z" fill="#ff3b5c" stroke="#fff" stroke-width="0.1"/>',
    bolt: '<path d="M0.25 -1L-0.65 0.15H-0.05L-0.3 1L0.65 -0.25H0.05Z" fill="#ffd02e" stroke="#7a5200" stroke-width="0.1"/>',
    flame: '<path d="M0 1C-1 0.9 -0.95 0 -0.45 -0.4Q-0.4 0 -0.15 0Q-0.35 -0.6 0.2 -1Q0.15 -0.5 0.55 -0.2C1 0.2 0.8 0.95 0 1Z" fill="#ff6a1f"/><path d="M0 0.95C-0.5 0.85 -0.4 0.35 0 0.05C0.45 0.4 0.45 0.85 0 0.95Z" fill="#ffd02e"/>',
    flower: '<g fill="#fff" stroke="#e79ab5" stroke-width="0.07"><circle cy="-0.58" r="0.4"/><circle cx="0.55" cy="-0.18" r="0.4"/><circle cx="0.34" cy="0.47" r="0.4"/><circle cx="-0.34" cy="0.47" r="0.4"/><circle cx="-0.55" cy="-0.18" r="0.4"/></g><circle r="0.3" fill="#ffc21f"/>',
    rocket: '<path d="M-0.36 0.42L-0.8 0.86L-0.72 0.2ZM0.36 0.42L0.8 0.86L0.72 0.2Z" fill="#e5322b"/><path d="M0 -1.05C0.55 -0.55 0.55 0.15 0.36 0.62H-0.36C-0.55 0.15 -0.55 -0.55 0 -1.05Z" fill="#f5f7fa" stroke="#5f6b77" stroke-width="0.09"/><circle cy="-0.25" r="0.2" fill="#3d9bff" stroke="#5f6b77" stroke-width="0.07"/><path d="M-0.22 0.66Q0 1.35 0.22 0.66Z" fill="#ff9a2e"/>',
    dino: '<path d="M-1 0.55Q-0.55 0.35 -0.45 0Q-0.1 -0.5 0.3 -0.2Q0.42 -0.85 0.7 -0.95Q1.05 -0.9 1.02 -0.62Q0.75 -0.55 0.72 -0.35Q0.7 0.25 0.45 0.4V0.85H0.2V0.5H-0.15V0.85H-0.4V0.45Q-0.7 0.65 -1 0.55Z" fill="#3fbf6a" stroke="#1f6e3a" stroke-width="0.08"/><circle cx="0.76" cy="-0.74" r="0.07" fill="#1d2430"/>',
    rainbow: '<g fill="none" stroke-width="0.24"><path d="M-0.95 0.55A0.95 0.95 0 0 1 0.95 0.55" stroke="#ff4b4b"/><path d="M-0.7 0.55A0.7 0.7 0 0 1 0.7 0.55" stroke="#ffd02e"/><path d="M-0.45 0.55A0.45 0.45 0 0 1 0.45 0.55" stroke="#3d9bff"/></g><path d="M-0.95 0.6h0.5M0.45 0.6h0.5" stroke="#fff" stroke-width="0.4" stroke-linecap="round"/>',
    sun: '<path d="M0 -1.05V1.05M-1.05 0H1.05M-0.74 -0.74L0.74 0.74M-0.74 0.74L0.74 -0.74" stroke="#ff9a2e" stroke-width="0.2" stroke-linecap="round"/><circle r="0.6" fill="#ffd02e" stroke="#e08a00" stroke-width="0.08"/><path d="M-0.2 -0.12h0M0.2 -0.12h0" stroke="#7a4a00" stroke-width="0.15" stroke-linecap="round"/><path d="M-0.24 0.14Q0 0.4 0.24 0.14" fill="none" stroke="#7a4a00" stroke-width="0.09" stroke-linecap="round"/>',
    moon: '<path d="M0.35 -0.95A0.98 0.98 0 1 0 0.85 0.5A0.8 0.8 0 0 1 0.35 -0.95Z" fill="#ffe27a" stroke="#c98a00" stroke-width="0.09"/><path d="M0.55 -0.35L0.62 -0.18L0.8 -0.12L0.62 -0.05L0.55 0.12L0.48 -0.05L0.3 -0.12L0.48 -0.18Z" fill="#fff"/>',
    clover: '<path d="M0.05 0.1Q0.1 0.7 0.45 1" stroke="#1f7a3a" stroke-width="0.14" fill="none"/><g fill="#35c264" stroke="#1f7a3a" stroke-width="0.07"><circle cx="-0.38" cy="-0.42" r="0.42"/><circle cx="0.42" cy="-0.42" r="0.42"/><circle cx="-0.38" cy="0.34" r="0.42"/><circle cx="0.42" cy="0.34" r="0.42"/></g>',
    paw: '<g fill="#8a5a2e" stroke="#fff" stroke-width="0.07"><ellipse cy="0.38" rx="0.55" ry="0.46"/><circle cx="-0.68" cy="-0.16" r="0.25"/><circle cx="-0.25" cy="-0.58" r="0.27"/><circle cx="0.25" cy="-0.58" r="0.27"/><circle cx="0.68" cy="-0.16" r="0.25"/></g>'
  };
  function sticker(id, x, y, r) { return STICKERS[id] ? '<g transform="translate(' + x + ' ' + y + ') scale(' + r + ')">' + STICKERS[id] + '</g>' : ''; }

  // 지붕 위 (원점 = 지붕 가운데). flash: 경광등 어느 쪽
  function roofArt(id, flash) {
    if (id === 'ears') {
      return '<path d="M-0.36 0.04C-0.52 -0.3 -0.42 -0.62 -0.26 -0.62C-0.1 -0.6 -0.08 -0.25 -0.14 0.02Z" fill="#fff" stroke="#c9ced6" stroke-width="0.02"/><path d="M-0.29 -0.05C-0.36 -0.28 -0.32 -0.48 -0.25 -0.48C-0.18 -0.46 -0.17 -0.24 -0.2 -0.05Z" fill="#ff9ec4"/>' +
        '<path d="M0.36 0.04C0.52 -0.3 0.42 -0.62 0.26 -0.62C0.1 -0.6 0.08 -0.25 0.14 0.02Z" fill="#fff" stroke="#c9ced6" stroke-width="0.02"/><path d="M0.29 -0.05C0.36 -0.28 0.32 -0.48 0.25 -0.48C0.18 -0.46 0.17 -0.24 0.2 -0.05Z" fill="#ff9ec4"/>';
    }
    if (id === 'crown') {
      return '<path d="M-0.32 0.02L-0.38 -0.32L-0.18 -0.16L0 -0.42L0.18 -0.16L0.38 -0.32L0.32 0.02Z" fill="#ffc92e" stroke="#b37a00" stroke-width="0.025"/><circle cx="0" cy="-0.1" r="0.05" fill="#ff3b5c"/><circle cx="-0.2" cy="-0.06" r="0.035" fill="#3d9bff"/><circle cx="0.2" cy="-0.06" r="0.035" fill="#3d9bff"/>';
    }
    if (id === 'beacon') {
      return '<rect x="-0.36" y="-0.03" width="0.72" height="0.06" rx="0.02" fill="#2b2f36"/><rect x="-0.34" y="-0.15" width="0.32" height="0.13" rx="0.05" fill="' + (flash ? '#7a1512' : '#ff3b30') + '"/><rect x="0.02" y="-0.15" width="0.32" height="0.13" rx="0.05" fill="' + (flash ? '#3d8bff' : '#16306b') + '"/>' +
        '<ellipse cx="' + (flash ? 0.18 : -0.18) + '" cy="-0.09" rx="0.34" ry="0.22" fill="' + (flash ? 'rgba(61,139,255,0.4)' : 'rgba(255,59,48,0.4)') + '"/>';
    }
    if (id === 'santa') {
      return '<path d="M-0.36 -0.04Q-0.2 -0.5 0.12 -0.54Q0.42 -0.5 0.5 -0.22Q0.32 -0.34 0.26 -0.26L0.36 -0.04Z" fill="#e5322b"/><rect x="-0.42" y="-0.1" width="0.84" height="0.13" rx="0.065" fill="#fff"/><circle cx="0.5" cy="-0.18" r="0.09" fill="#fff"/>';
    }
    if (id === 'tree') {
      return '<rect x="-0.05" y="-0.1" width="0.1" height="0.12" fill="#7a5532"/><path d="M0 -0.72L-0.2 -0.44H-0.1L-0.3 -0.2H-0.16L-0.4 0H0.4L0.16 -0.2H0.3L0.1 -0.44H0.2Z" fill="#2f9e5b"/><path d="M-0.1 -0.3h0M0.12 -0.1h0M-0.2 -0.07h0M0.03 -0.5h0M0.12 -0.26h0" stroke="#ff4b4b" stroke-width="0.08" stroke-linecap="round"/><path d="M0 -0.76h0" stroke="#ffd02e" stroke-width="0.13" stroke-linecap="round"/>';
    }
    if (id === 'propeller') {
      return '<path d="M0 0V-0.3" stroke="#5f6b77" stroke-width="0.07"/><ellipse cx="0" cy="-0.32" rx="0.62" ry="0.05" fill="#9fd4ff" opacity="0.7"/><path d="M' + (flash ? '-0.6 -0.32H0.6' : '-0.25 -0.36L0.25 -0.28') + '" stroke="#e5322b" stroke-width="0.08" stroke-linecap="round"/><circle cy="-0.32" r="0.07" fill="#ffd02e"/>';
    }
    if (id === 'balloon') {
      return '<path d="M0 0L-0.34 -0.5M0 0L0 -0.62M0 0L0.34 -0.5" stroke="#8a939e" stroke-width="0.018"/><ellipse cx="-0.36" cy="-0.66" rx="0.17" ry="0.21" fill="#ff4b4b"/><ellipse cx="0.36" cy="-0.66" rx="0.17" ry="0.21" fill="#3d9bff"/><ellipse cx="0" cy="-0.8" rx="0.18" ry="0.22" fill="#ffd02e"/>';
    }
    if (id === 'cake') {
      return '<rect x="-0.38" y="-0.24" width="0.76" height="0.25" rx="0.05" fill="#fff3dc" stroke="#d9a860" stroke-width="0.02"/><path d="M-0.38 -0.2Q-0.38 -0.3 -0.28 -0.3H0.28Q0.38 -0.3 0.38 -0.2Q0.28 -0.08 0.19 -0.2Q0.09 -0.08 0 -0.2Q-0.09 -0.08 -0.19 -0.2Q-0.28 -0.08 -0.38 -0.2Z" fill="#ff86b8"/><path d="M-0.2 -0.3V-0.46M0 -0.3V-0.46M0.2 -0.3V-0.46" stroke="#3d9bff" stroke-width="0.05"/><path d="M-0.2 -0.52h0M0 -0.52h0M0.2 -0.52h0" stroke="#ffb41f" stroke-width="0.08" stroke-linecap="round"/>';
    }
    if (id === 'box') {
      return '<rect x="-0.44" y="-0.28" width="0.4" height="0.28" rx="0.04" fill="#c9793a" stroke="#6b3c16" stroke-width="0.02"/><rect x="0" y="-0.36" width="0.44" height="0.36" rx="0.04" fill="#3d9bff" stroke="#173d7a" stroke-width="0.02"/><path d="M-0.24 -0.28V0M0.22 -0.36V0" stroke="#ffd98a" stroke-width="0.05"/>';
    }
    return '';
  }

  // ---------- 뒤에서 본 내 차 ----------
  var artCache = {};

  // 바닥 불빛
  function glowArt(w) {
    if (cfg.glow === 'none') return '';
    if (cfg.glow === 'rainbow') {
      return RAINBOW.map(function (c, i) { return '<ellipse cx="' + f((i - 2.5) * w * 0.32) + '" cy="0.05" rx="' + f(w * 0.36) + '" ry="0.24" fill="' + c + '" opacity="0.42"/>'; }).join('');
    }
    var c = row('glow', cfg.glow)[2];
    return '<ellipse cx="0" cy="0.05" rx="' + f(w * 1.35) + '" ry="0.34" fill="' + c + '" opacity="0.3"/><ellipse cx="0" cy="0.03" rx="' + f(w * 1.12) + '" ry="0.2" fill="' + c + '" opacity="0.55"/>';
  }

  // 큰 차(버스·소방차 …)는 앞이 가리지 않게 조금 작게 그린다
  var BIG = { fire: 0.66, bus: 0.66, dump: 0.72, mixer: 0.7, ambulance: 0.8 };

  // 승용차·큰 차·스포츠카의 뼈대 값 { w 반너비, belt 창 아래 높이, top 지붕 높이, tw 지붕 반너비, lamp 등 높이 }
  var SHAPES = {
    car: { w: 0.94, belt: 0.93, top: 1.45, tw: 0.52, lamp: 0.71, low: 0.3 },
    suv: { w: 1.0, belt: 1.08, top: 1.76, tw: 0.74, lamp: 0.86, low: 0.36 },
    sports: { w: 1.02, belt: 0.82, top: 1.2, tw: 0.5, lamp: 0.63, low: 0.24 }
  };

  // o: { uid, brake, segL, segR(켜진 칸 5개 또는 null), reverse, flash }
  function carArt(o) {
    var P = SHAPES[cfg.kind] || SHAPES.car, w = P.w, b = P.belt, t = P.top, tw = P.tw, L = P.lamp, lo = P.low;
    var col = colorHex(), dark = cfg.color === 'black';
    var id = 'mc-' + (o.uid || 'r');
    var i, out = '';
    out += '<defs>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + shade(col, 0.5) + '"/><stop offset="0.16" stop-color="' + col + '"/>' +
      '<stop offset="0.62" stop-color="' + shade(col, -0.1) + '"/><stop offset="1" stop-color="' + shade(col, -0.42) + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d141c"/><stop offset="0.6" stop-color="#2c3f52"/><stop offset="1" stop-color="#6f8da6"/></linearGradient>' +
      '</defs>';
    // 바퀴: 타이어 + 고른 색의 휠 테두리
    var wc = cfg.wheel === 'rainbow' ? RAINBOW[2] : row('wheel', cfg.wheel)[2];
    [-1, 1].forEach(function (d) {
      var x = d < 0 ? -w - 0.01 : w - 0.31;
      out += '<rect x="' + f(x) + '" y="-0.42" width="0.32" height="0.43" rx="0.07" fill="#15181c"/>' +
        '<path d="M' + f(x + 0.08) + ' -0.36V-0.04M' + f(x + 0.16) + ' -0.36V-0.04M' + f(x + 0.24) + ' -0.36V-0.04" stroke="#30353c" stroke-width="0.025"/>' +
        '<rect x="' + f(d < 0 ? x : x + 0.27) + '" y="-0.33" width="0.05" height="0.25" rx="0.02" fill="' + wc + '"/>';
    });
    // 지붕과 창
    var belt = -b + 0.03;
    out += '<path d="M' + -f(w - 0.13) + ' ' + belt + 'C' + -f(w - 0.2) + ' ' + f(-(b + (t - b) * 0.45)) + ' ' + -f(tw + 0.12) + ' ' + f(-t + 0.06) + ' ' + -f(tw) + ' ' + f(-t + 0.03) +
      'Q0 ' + f(-t - 0.03) + ' ' + tw + ' ' + f(-t + 0.03) + 'C' + f(tw + 0.12) + ' ' + f(-t + 0.06) + ' ' + f(w - 0.2) + ' ' + f(-(b + (t - b) * 0.45)) + ' ' + f(w - 0.13) + ' ' + belt + 'Z" fill="' + shade(col, dark ? 0.12 : -0.05) + '" stroke="' + shade(col, -0.35) + '" stroke-width="0.018"/>';
    var gt = -t + 0.11, gb = -b - 0.03, gw0 = w - 0.27, gw1 = tw - 0.06;
    out += '<path d="M' + -f(gw0) + ' ' + f(gb) + 'C' + -f(gw0 - 0.05) + ' ' + f((gb + gt) / 2) + ' ' + -f(gw1 + 0.06) + ' ' + f(gt + 0.03) + ' ' + -f(gw1) + ' ' + f(gt) +
      'Q0 ' + f(gt - 0.04) + ' ' + f(gw1) + ' ' + f(gt) + 'C' + f(gw1 + 0.06) + ' ' + f(gt + 0.03) + ' ' + f(gw0 - 0.05) + ' ' + f((gb + gt) / 2) + ' ' + f(gw0) + ' ' + f(gb) + 'Q0 ' + f(gb + 0.05) + ' ' + -f(gw0) + ' ' + f(gb) + 'Z" fill="url(#' + id + 'g)"/>' +
      // 의자 머리 받침과 유리에 비친 하늘
      '<path d="M-0.34 ' + f(gb) + 'v-0.14q0 -0.06 0.06 -0.06h0.1q0.06 0 0.06 0.06v0.14M0.12 ' + f(gb) + 'v-0.14q0 -0.06 0.06 -0.06h0.1q0.06 0 0.06 0.06v0.14" fill="#0a0e13" opacity="0.7"/>' +
      '<path d="M' + -f(gw1 * 0.75) + ' ' + f(gt + 0.02) + 'L' + -f(gw1 * 0.2) + ' ' + f(gt) + 'L' + -f(gw0 * 0.45) + ' ' + f(gb) + 'L' + -f(gw0 * 0.86) + ' ' + f(gb) + 'Z" fill="#fff" opacity="0.2"/>';
    if (Dash.mycar.riders.length) out += Dash.play.ridersArt(Dash.mycar.riders, f(gb - 0.12), 0.36);
    // 사이드미러
    out += '<ellipse cx="' + -f(w + 0.03) + '" cy="' + f(-b - 0.08) + '" rx="0.1" ry="0.065" fill="' + shade(col, -0.12) + '"/><ellipse cx="' + f(w + 0.03) + '" cy="' + f(-b - 0.08) + '" rx="0.1" ry="0.065" fill="' + shade(col, -0.12) + '"/>';
    // 몸통
    out += '<path d="M' + -f(w - 0.02) + ' -0.42C' + -f(w + 0.03) + ' ' + f(-b * 0.75) + ' ' + -f(w - 0.02) + ' ' + f(-b + 0.03) + ' ' + -f(w - 0.13) + ' ' + f(-b) + 'Q0 ' + f(-b - 0.05) + ' ' + f(w - 0.13) + ' ' + f(-b) +
      'C' + f(w - 0.02) + ' ' + f(-b + 0.03) + ' ' + f(w + 0.03) + ' ' + f(-b * 0.75) + ' ' + f(w - 0.02) + ' -0.42Q' + f(w - 0.04) + ' ' + f(-lo) + ' ' + f(w - 0.16) + ' ' + f(-lo + 0.03) + 'H' + -f(w - 0.16) + 'Q' + -f(w - 0.04) + ' ' + f(-lo) + ' ' + -f(w - 0.02) + ' -0.42Z" fill="url(#' + id + 'b)" stroke="' + shade(col, -0.45) + '" stroke-width="0.018"/>';
    // 아래 검은 범퍼·배기구
    out += '<path d="M' + -f(w - 0.1) + ' ' + f(-lo - 0.06) + 'H' + f(w - 0.1) + 'L' + f(w - 0.22) + ' -0.15H' + -f(w - 0.22) + 'Z" fill="#1a1e24"/>' +
      '<rect x="' + -f(w - 0.28) + '" y="-0.25" width="0.2" height="0.085" rx="0.04" fill="#cfd6de"/><rect x="' + -f(w - 0.3) + '" y="-0.235" width="0.16" height="0.055" rx="0.028" fill="#0b0d10"/>' +
      '<rect x="' + f(w - 0.48) + '" y="-0.25" width="0.2" height="0.085" rx="0.04" fill="#cfd6de"/><rect x="' + f(w - 0.46) + '" y="-0.235" width="0.16" height="0.055" rx="0.028" fill="#0b0d10"/>';
    // 트렁크 선
    out += '<path d="M' + -f(w - 0.3) + ' ' + f(-b + 0.06) + 'V' + f(-lo - 0.2) + 'M' + f(w - 0.3) + ' ' + f(-b + 0.06) + 'V' + f(-lo - 0.2) + 'M' + -f(w - 0.3) + ' ' + f(-lo - 0.18) + 'H' + f(w - 0.3) + '" stroke="' + shade(col, dark ? 0.2 : -0.28) + '" stroke-width="0.014" fill="none"/>';
    if (cfg.sticker === 'stripe') out += '<path d="M-0.16 ' + f(-t + 0.01) + 'L-0.2 ' + f(-lo - 0.18) + 'H-0.06L-0.05 ' + f(-t) + 'ZM0.16 ' + f(-t + 0.01) + 'L0.2 ' + f(-lo - 0.18) + 'H0.06L0.05 ' + f(-t) + 'Z" fill="' + (cfg.color === 'red' ? '#fff' : '#e5322b') + '" opacity="0.92"/>';
    // 브레이크등
    var red = o.brake ? '#ff2a22' : '#9c1512', lx = w - 0.05, lw = 0.42;
    [-1, 1].forEach(function (d) {
      out += '<path d="M' + f(d * lx) + ' ' + f(-L - 0.1) + 'Q' + f(d * (lx - lw / 2)) + ' ' + f(-L - 0.13) + ' ' + f(d * (lx - lw)) + ' ' + f(-L - 0.05) + 'V' + f(-L + 0.03) + 'H' + f(d * (lx + 0.01)) + 'Z" fill="' + red + '" stroke="#3a0706" stroke-width="0.016"/>' +
        '<path d="M' + f(d * (lx - 0.05)) + ' ' + f(-L - 0.05) + 'H' + f(d * (lx - lw + 0.05)) + '" stroke="' + (o.brake ? '#ffd5cf' : '#d8443a') + '" stroke-width="0.022" stroke-linecap="round"/>';
    });
    if (o.brake) out += '<rect x="-0.16" y="' + f(gt - 0.03) + '" width="0.32" height="0.035" rx="0.015" fill="#ff3a30"/>';
    // 깜빡이 다섯 칸 (안쪽 → 바깥쪽)
    out += segsArt(o.segL, -1, lx - lw + 0.01, -L + 0.045, lw / SEGS, 0.085) + segsArt(o.segR, 1, lx - lw + 0.01, -L + 0.045, lw / SEGS, 0.085);
    // 번호판: 고른 숫자
    out += '<rect x="-0.27" y="' + f(-lo - 0.33) + '" width="0.54" height="0.19" rx="0.025" fill="#fbfcfd" stroke="#6b7480" stroke-width="0.014"/>' +
      '<path d="' + plateD(0, -lo - 0.235, 0.125) + '" fill="none" stroke="#1d2430" stroke-width="0.024" stroke-linecap="round" stroke-linejoin="round"/>';
    if (cfg.sticker !== 'stripe') out += sticker(cfg.sticker, 0, f(-L - 0.08), 0.13);
    if (o.reverse) out += '<rect x="-0.4" y="' + f(-lo - 0.27) + '" width="0.09" height="0.08" rx="0.02" fill="#fff"/><rect x="0.31" y="' + f(-lo - 0.27) + '" width="0.09" height="0.08" rx="0.02" fill="#fff"/>';
    // 뒷날개·지붕 위
    if (cfg.roof === 'wing') {
      out += '<path d="M-0.5 ' + f(-b) + 'V' + f(-b - 0.2) + 'M0.5 ' + f(-b) + 'V' + f(-b - 0.2) + '" stroke="#23272e" stroke-width="0.07"/>' +
        '<rect x="' + -f(w - 0.04) + '" y="' + f(-b - 0.27) + '" width="' + f(2 * w - 0.08) + '" height="0.09" rx="0.03" fill="' + shade(col, -0.18) + '" stroke="#23272e" stroke-width="0.014"/>';
    } else if (cfg.roof !== 'none') out += '<g transform="translate(0 ' + f(-t) + ')">' + roofArt(cfg.roof, o.flash) + '</g>';
    return out;
  }

  // 깜빡이 칸들: x0 안쪽 끝, y 위, sw 한 칸 너비
  function segsArt(seg, d, x0, y, sw, h) {
    var out = '', any = false;
    for (var i = 0; i < SEGS; i++) {
      var on = seg && seg[i];
      if (on) any = true;
      var x = x0 + i * sw;
      out += '<rect x="' + f(d < 0 ? -x - sw + 0.008 : x) + '" y="' + f(y) + '" width="' + f(sw - 0.008) + '" height="' + h + '" rx="0.015" fill="' + (on ? '#ffb41f' : '#7a4c12') + '"/>';
    }
    if (any) out = '<ellipse cx="' + f(d * (x0 + sw * 2.5)) + '" cy="' + f(y + h / 2) + '" rx="' + f(sw * 4) + '" ry="0.27" fill="rgba(255,176,30,0.38)"/>' + out;
    return out;
  }
  function plateD(x, y, size) {
    // 숫자 모양은 scenery.js 와 같지만 m 단위라 더 촘촘한 좌표가 필요해서 100배로 만들고 줄인다
    return Dash.scenery.digitsD(cfg.plate, x * 100, y * 100, size * 100).replace(/-?[\d.]+/g, function (n) { return f(n / 100); });
  }

  // o: { s, uid, brake, blinkL, blinkR, reverse, pitch, time }
  function rear(o) {
    var s = o.s, flash = Math.floor((o.time || 0) / 0.26) % 2 === 1;
    var on = o.blinkL || o.blinkR ? lit(s) : null;
    var segL = o.blinkL ? on : null, segR = o.blinkR ? on : null;
    var special = !SHAPES[cfg.kind];
    var bits = function (a) { return a ? a.map(function (v) { return v ? 1 : 0; }).join('') : '-'; };
    var usesFlash = special || cfg.roof === 'beacon' || cfg.roof === 'propeller';
    var pitch = Math.round((o.pitch || 0) * 200) / 200;
    // 도는 통이 있는 레미콘은 자주, 나머지는 켜진 등이 바뀔 때만 새로 만든다
    var tick = cfg.kind === 'mixer' ? Math.floor((o.time || 0) * 10) : usesFlash ? (flash ? 1 : 0) : 0;
    var key = [o.uid, o.brake ? 1 : 0, bits(segL), bits(segR), o.reverse ? 1 : 0, pitch, tick, Dash.mycar.riders.join()].join('|');
    if (artCache.key === key) return artCache.svg;
    var w = special ? 1.05 : SHAPES[cfg.kind].w, k = BIG[cfg.kind] || 1;
    var ground = (o.brake ? '<ellipse cx="0" cy="0.14" rx="1.6" ry="0.34" fill="rgba(255,40,30,0.32)"/>' : '') + glowArt(w) +
      '<ellipse cx="0" cy="0.01" rx="' + f(w + 0.3) + '" ry="0.2" fill="rgba(0,0,0,0.26)"/><ellipse cx="0" cy="0" rx="' + f(w + 0.06) + '" ry="0.11" fill="rgba(0,0,0,0.42)"/>';
    var body;
    if (special) {
      var car = { kind: cfg.kind, color: { taxi: undefined, bus: colorHex(), dump: colorHex(), mixer: colorHex() }[cfg.kind], num: cfg.plate,
        lights: true, blinkL: !!(segL && segL.some(Boolean)), blinkR: !!(segR && segR.some(Boolean)) };
      if (cfg.color === 'white' && cfg.kind !== 'bus') delete car.color; // 처음 색이면 그 차에 어울리는 색으로
      body = '<g transform="scale(' + k + ')">' + Dash.carShapes.svg(car, { cls: 'ego', brake: o.brake, time: o.time || 0, blinkOn: true }) +
        sticker(cfg.sticker, 0, -1.25, 0.2) + (Dash.mycar.riders.length ? Dash.play.ridersArt(Dash.mycar.riders, -1.7, 0.6) : '') + '</g>';
    } else {
      body = '<g transform="translate(0 ' + pitch + ')">' + carArt({ uid: o.uid, brake: o.brake, segL: segL, segR: segR, reverse: o.reverse, flash: flash }) + '</g>';
    }
    var svg = ground + body;
    if (o.uid === 'road') { artCache.key = key; artCache.svg = svg; }
    return svg;
  }

  // ---------- 옆에서 본 내 차 (정비소: 바퀴가 돌아간다) ----------
  function wheelArt(x, y, r, cls) {
    return wheelOf(cfg.wheel, x, y, r, cls);
  }
  // 별 선물 바퀴는 살 대신 큰 그림
  var HUBS = {
    star: function () { return '<g transform="scale(0.66)">' + STICKERS.star + '</g>'; },
    flower: function () { return '<g transform="scale(0.66)">' + STICKERS.flower + '</g>'; },
    candy: function () {
      for (var i = 0, out = '<circle r="0.62" fill="#fff"/>'; i < 6; i++) out += '<path d="M0 0Q0.36 -0.05 0.31 -0.537A0.62 0.62 0 0 1 0.537 -0.31Q0.3 0.1 0 0Z" fill="#ff4b5c" transform="rotate(' + i * 60 + ')"/>';
      return out;
    },
    smile: function () { return '<circle r="0.62" fill="#ffd84a"/><path d="M-0.22 -0.14h0M0.22 -0.14h0" stroke="#3a2a00" stroke-width="0.17" stroke-linecap="round"/><path d="M-0.3 0.12Q0 0.48 0.3 0.12" fill="none" stroke="#3a2a00" stroke-width="0.1" stroke-linecap="round"/>'; }
  };
  function wheelOf(id, x, y, r, cls) {
    var rim = row('wheel', id)[2], out = '';
    if (HUBS[id]) {
      return '<g transform="translate(' + x + ' ' + y + ')"><circle r="' + r + '" fill="#15181c"/><circle r="' + f(r * 0.74) + '" fill="#2b3139" stroke="' + rim + '" stroke-width="' + f(r * 0.08) + '"/>' +
        '<g class="' + (cls || '') + '"><g transform="scale(' + r + ')">' + HUBS[id]() + '</g></g></g>';
    }
    for (var i = 0; i < 6; i++) {
      var a = i * 60 * Math.PI / 180, c = rim === 'rainbow' ? RAINBOW[i] : rim;
      out += '<path d="M0 0L' + f(Math.cos(a) * r * 0.62) + ' ' + f(Math.sin(a) * r * 0.62) + '" stroke="' + c + '" stroke-width="' + f(r * 0.2) + '" stroke-linecap="round"/>';
    }
    return '<g transform="translate(' + x + ' ' + y + ')"><circle r="' + r + '" fill="#15181c"/><circle r="' + f(r * 0.72) + '" fill="#2b3139" stroke="' + (rim === 'rainbow' ? '#fff' : rim) + '" stroke-width="' + f(r * 0.1) + '"/>' +
      '<g class="' + (cls || '') + '">' + out + '</g><circle r="' + f(r * 0.16) + '" fill="#f5f7fa"/></g>';
  }
  // viewBox 로 쓸 범위: x −2.6~2.6, y −2.3~0.2
  function side() {
    var col = colorHex(), sp = cfg.kind === 'sports', suv = cfg.kind === 'suv';
    var top = sp ? -1.18 : suv ? -1.74 : -1.44, belt = sp ? -0.78 : suv ? -1.05 : -0.92, r = suv ? 0.4 : 0.35;
    var out = glowArt(1.9) + '<ellipse cx="0" cy="0" rx="2.4" ry="0.13" fill="rgba(0,0,0,0.35)"/>' +
      '<path d="M-1.62 ' + belt + 'C-1.3 ' + f(top + 0.12) + ' -1.05 ' + top + ' -0.6 ' + top + 'H' + (suv ? 0.75 : 0.35) + 'C' + (suv ? 1.0 : 0.72) + ' ' + top + ' 1.0 ' + f((top + belt) / 2) + ' 1.28 ' + belt + 'Z" fill="' + shade(col, -0.06) + '" stroke="' + shade(col, -0.4) + '" stroke-width="0.02"/>' +
      '<path d="M-1.36 ' + f(belt - 0.02) + 'C-1.14 ' + f(top + 0.2) + ' -0.95 ' + f(top + 0.1) + ' -0.6 ' + f(top + 0.1) + 'H-0.18V' + f(belt - 0.02) + 'ZM-0.08 ' + f(top + 0.1) + 'H' + (suv ? 0.68 : 0.32) + 'C' + (suv ? 0.85 : 0.6) + ' ' + f(top + 0.1) + ' 0.82 ' + f((top + belt) / 2 + 0.05) + ' 1.04 ' + f(belt - 0.02) + 'H-0.08Z" fill="#24323f"/>' +
      '<path d="M-1.2 ' + f(belt - 0.06) + 'L-0.8 ' + f(top + 0.14) + 'H-0.62L-0.98 ' + f(belt - 0.06) + 'ZM0.1 ' + f(belt - 0.06) + 'L0.36 ' + f(top + 0.14) + 'H0.5L0.28 ' + f(belt - 0.06) + 'Z" fill="#fff" opacity="0.18"/>' +
      '<path d="M-2.22 -0.36C-2.3 -0.7 -2.24 ' + f(belt + 0.04) + ' -1.9 ' + f(belt - 0.01) + 'H1.1C1.7 ' + f(belt + 0.04) + ' 2.16 ' + f(belt + 0.18) + ' 2.24 -0.5Q2.27 -0.32 2.1 -0.27H-2.08Q-2.2 -0.27 -2.22 -0.36Z" fill="' + col + '" stroke="' + shade(col, -0.4) + '" stroke-width="0.02"/>' +
      '<path d="M-2.2 -0.42H2.2Q2.24 -0.3 2.1 -0.27H-2.08Q-2.2 -0.27 -2.2 -0.42Z" fill="' + shade(col, -0.35) + '"/>' +
      '<path d="M-1.95 ' + f(belt + 0.05) + 'H1.2" stroke="' + shade(col, 0.6) + '" stroke-width="0.03" opacity="0.8"/>' +
      '<path d="M-0.13 ' + f(belt) + 'V-0.34M0.95 ' + f(belt + 0.03) + 'Q0.86 -0.6 0.8 -0.34M-1.05 ' + f(belt) + 'V-0.6" stroke="' + shade(col, cfg.color === 'black' ? 0.25 : -0.3) + '" stroke-width="0.018" fill="none"/>' +
      '<rect x="-0.42" y="' + f(belt + 0.12) + '" width="0.2" height="0.045" rx="0.02" fill="' + shade(col, -0.35) + '"/><rect x="0.55" y="' + f(belt + 0.12) + '" width="0.2" height="0.045" rx="0.02" fill="' + shade(col, -0.35) + '"/>' +
      '<path d="M2.2 -0.68Q2 -0.8 1.75 -0.78L1.86 -0.62Z" fill="#fff6c8" stroke="#8a939e" stroke-width="0.015"/><path d="M-2.23 -0.76Q-2 -0.8 -1.86 -0.74L-1.94 -0.6H-2.24Z" fill="#e2332b"/>' +
      (cfg.sticker === 'stripe' ? '<path d="M-2.2 -0.55H2.2" stroke="' + (cfg.color === 'red' ? '#fff' : '#e5322b') + '" stroke-width="0.1"/>' : sticker(cfg.sticker, 0.36, -0.56, 0.2)) +
      '<circle cx="-1.42" cy="-0.34" r="' + f(r + 0.07) + '" fill="#101317"/><circle cx="1.4" cy="-0.34" r="' + f(r + 0.07) + '" fill="#101317"/>' +
      wheelArt(-1.42, -r, r, 'mc-spin') + wheelArt(1.4, -r, r, 'mc-spin') +
      (cfg.roof === 'wing' ? '<path d="M-1.75 ' + belt + 'L-1.85 ' + f(belt - 0.28) + '" stroke="#23272e" stroke-width="0.07"/><path d="M-2.2 ' + f(belt - 0.26) + 'H-1.62" stroke="' + shade(col, -0.2) + '" stroke-width="0.09" stroke-linecap="round"/>'
        : cfg.roof !== 'none' ? '<g transform="translate(-0.2 ' + top + ')">' + roofArt(cfg.roof, false) + '</g>' : '');
    return out;
  }

  // ---------- 계기판 깜빡이 그림 (themes/cockpit): 다섯 칸이 모양대로 켜진다. 오른쪽 방향으로 그린다 ----------
  var PAW = '<ellipse cy="0.3" rx="0.55" ry="0.45"/><circle cx="-0.62" cy="-0.25" r="0.24"/><circle cx="-0.22" cy="-0.62" r="0.26"/><circle cx="0.24" cy="-0.62" r="0.26"/><circle cx="0.62" cy="-0.25" r="0.24"/>';
  function turnIconSvg(dir) {
    var out = '', i;
    if (cfg.turnIcon === 'arrow') {
      // 화살표를 세로로 다섯 조각 (꼬리 넷 + 머리)
      ['M8 34H19V66H8Z', 'M22 34H33V66H22Z', 'M36 34H48V66H36Z', 'M51 10L64 22.4V77.6L51 90Z', 'M67 25.2L93 50L67 74.8Z'].forEach(function (d, n) { out += '<path data-tseg="' + n + '" d="' + d + '"/>'; });
    } else {
      var shape = { star: STICKERS.star, heart: STICKERS.heart }[cfg.turnIcon];
      shape = shape ? '<path d="' + shape.match(/ d="([^"]+)"/)[1] + '"/>' : PAW;
      var xs = [9, 25, 44, 66, 88], rs = [6, 8, 10, 12, 14];
      for (i = 0; i < SEGS; i++) out += '<g data-tseg="' + i + '" transform="translate(' + xs[i] + ' 50) scale(' + rs[i] * (dir < 0 ? -1 : 1) + ' ' + rs[i] + ')">' + shape + '</g>';
    }
    return '<svg viewBox="0 0 100 100"><g' + (dir < 0 ? ' transform="translate(100 0) scale(-1 1)"' : '') + '>' + out + '</g></svg>';
  }

  paint();

  Dash.mycar = {
    // 버스·소방차 …: 옆모습이 없다 (뒷모습은 js/core/carshapes.js)
    isSpecial: function () { return !SHAPES[cfg.kind]; },
    riders: [], // 태운 친구들 (js/play.js)
    OPTIONS: OPTIONS, SEGS: SEGS, RAINBOW: RAINBOW, cfg: cfg, set: set, row: row,
    colorHex: colorHex, shade: shade, pattern: pattern, lit: lit,
    rear: rear, side: side, sticker: sticker, turnIconSvg: turnIconSvg,
    // 카드용 바퀴 그림
    wheelIcon: function (id) { return '<svg class="mc-wheel" viewBox="-1.05 -1.05 2.1 2.1">' + wheelOf(id, 0, 0, 1) + '</svg>'; },
    // 그 부품을 달면 어떤 모습인지 (저장하지 않는다, js/gifts.js)
    preview: function (key, id, draw) {
      var keep = cfg[key];
      cfg[key] = id;
      try { return draw(); } finally { cfg[key] = keep; }
    },
    hasSiren: function () { return ['police', 'fire', 'ambulance'].indexOf(cfg.kind) >= 0; }
  };
})(window.Dash = window.Dash || {});
