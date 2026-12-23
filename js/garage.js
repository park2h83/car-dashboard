// 🔧 정비소 (사용자 요청 "정비소에 가서 자동차의 색이나 방향지시등이 깜빡거리는 형태를 변경하거나 등등"):
// 큰 그림을 누르면 내 차가 바로 바뀐다. 글씨는 없고 이름은 말로 읽어 준다. 값·그림은 js/core/mycar.js.
//  - 위: 리프트 위의 내 차 (뒤에서 본 모습 + 옆모습). 깜빡이·바퀴가 계속 움직여서 고른 모양이 바로 보인다
//  - 아래 왼쪽부터: 고르는 것 탭(색·차 종류·깜빡이 …), 그 아래 큰 카드들
//  - 내비 목적지로 직접 운전해서 오면(arrive) 문이 열리고 차가 들어와 리프트가 올라간다. 별 선물(js/gifts.js)로 받은 부품도 여기서 단다
//  - 🧽 세차(문지르면 진흙이 지워진다), 🛞 타이어 바람 넣기(누를 때마다 숫자가 올라간다)
// 열려 있는 동안 차는 제자리에 멈춰 있다 (js/app.js 가 vehicle.step 을 건너뛴다).
(function (Dash) {
  'use strict';

  var U = Dash.util, M = Dash.mycar;
  var root, state, isOpen = false, tab = 'color', t = 0;
  var mud = [], pump = null;

  var TABS = [
    { id: 'color', icon: '🎨', name: '색' }, { id: 'kind', icon: '🚗', name: '자동차 종류' }, { id: 'blink', icon: '🚥', name: '깜빡이 모양' },
    { id: 'turnIcon', icon: '➡️', name: '깜빡이 그림' }, { id: 'blinkSound', icon: '🎵', name: '깜빡이 소리' }, { id: 'horn', icon: '📯', name: '빵빵 소리' },
    { id: 'wheel', icon: '🛞', name: '바퀴' }, { id: 'sticker', icon: '⭐', name: '스티커' }, { id: 'roof', icon: '👑', name: '지붕' },
    { id: 'glow', icon: '💡', name: '바닥 불빛' }, { id: 'smoke', icon: '💨', name: '연기' }, { id: 'plate', icon: '🔢', name: '번호' },
    { id: 'wash', icon: '🧽', name: '세차' }, { id: 'pump', icon: '🎈', name: '타이어 바람 넣기' }
  ];

  function swatch(c) {
    var bg = c === 'rainbow' ? 'conic-gradient(' + M.RAINBOW.concat(M.RAINBOW[0]).join(',') + ')' : c;
    return '<i class="gr-swatch" style="background:' + bg + '"></i>';
  }
  function blinkDemo(id) {
    var out = '';
    for (var i = 0; i < M.SEGS; i++) out += '<i data-seg="' + i + '"></i>';
    return '<span class="gr-lamps" data-demo="' + id + '">' + out + '</span>';
  }
  function cards() {
    if (tab === 'plate') {
      return '<div class="gr-pad"><b class="gr-num">' + M.cfg.plate + '</b>' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (n) { return '<button type="button" class="gr-card gr-key" data-digit="' + n + '">' + n + '</button>'; }).join('') + '</div>';
    }
    if (tab === 'wash') return '<div class="gr-help">🧽 👆 🚗</div>';
    if (tab === 'pump') {
      return '<button type="button" class="gr-card gr-pump" data-pump>🎈<b class="gr-num">' + pump.psi + '</b></button>' +
        '<div class="gr-gauge"><i style="width:' + (pump.psi / 36 * 100) + '%"></i></div>';
    }
    return options().map(function (o) {
      var art = tab === 'blink' ? blinkDemo(o[0]) : tab === 'wheel' ? M.wheelIcon(o[0]) : tab === 'color' || (tab === 'glow' && o[2]) ? swatch(o[2]) : '<span class="gr-emoji">' + (o[2] || '⬜') + '</span>';
      return '<button type="button" class="gr-card' + (M.cfg[tab] === o[0] ? ' on' : '') + (o[3] ? ' gift' : '') + '" data-opt="' + o[0] + '" aria-label="' + o[1] + '">' + art + '</button>';
    }).join('');
  }

  // 선물로 받는 부품은 받은 것만 (js/gifts.js)
  function options() { return M.OPTIONS[tab].filter(function (o) { return !o[3] || Dash.gifts.has(tab, o[0]); }); }

  function speak(text) { U.emit(state, 'speak', { text: text }); }

  function build() {
    root.innerHTML =
      '<div class="gr-room">' +
      '  <div class="gr-lights"><i></i><i></i><i></i></div>' +
      '  <svg class="gr-stage" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid meet">' +
      '    <g data-g="lift1"><rect x="60" y="352" width="450" height="22" rx="8" fill="#f2b01e"/><path d="M80 352l-14 22M140 352l-14 22M200 352l-14 22M260 352l-14 22M320 352l-14 22M380 352l-14 22M440 352l-14 22M500 352l-14 22" stroke="#22262c" stroke-width="12"/></g>' +
      '    <g data-g="lift2"><rect x="600" y="352" width="560" height="22" rx="8" fill="#8a939e"/><rect x="600" y="352" width="560" height="7" rx="3" fill="#c3cad2"/></g>' +
      '    <g class="gr-in-side"><g data-g="side" transform="translate(880 350) scale(122)"></g></g>' +
      '    <g class="gr-in-rear"><g data-g="rear" transform="translate(285 350) scale(172)"></g></g>' +
      '    <g data-g="mud"></g>' +
      '  </svg>' +
      '  <div class="gr-shutter"><b>🔧</b></div>' +
      '  <button type="button" class="gr-done" aria-label="다 했어요">✅</button>' +
      '</div>' +
      '<div class="gr-tabs">' + TABS.map(function (x) { return '<button type="button" data-tab="' + x.id + '" aria-label="' + x.name + '">' + x.icon + '</button>'; }).join('') + '</div>' +
      '<div class="gr-cards"></div>';
    showTab(tab, true);
  }

  function showTab(id, quiet) {
    tab = id;
    if (id === 'pump') pump = { psi: 20 };
    if (id === 'wash') makeMud(); else { mud = []; drawMud(); }
    var list = root.querySelectorAll('[data-tab]');
    for (var i = 0; i < list.length; i++) list[i].classList.toggle('on', list[i].getAttribute('data-tab') === id);
    refresh();
    root.querySelector('.gr-cards').className = 'gr-cards tab-' + id;
    if (quiet) return;
    var name = TABS.filter(function (x) { return x.id === id; })[0].name;
    speak(id === 'wash' ? '차를 손으로 쓱쓱 문질러서 깨끗하게 닦아 줘요' : id === 'pump' ? '풍선을 눌러서 타이어에 바람을 넣어요. 서른여섯까지!' : name + '. 골라 봐요');
  }
  function refresh() {
    var box = root.querySelector('.gr-cards'), n = M.OPTIONS[tab] ? options().length : 0;
    box.innerHTML = cards();
    box.style.gridTemplateColumns = n ? 'repeat(' + (n <= 4 ? n : Math.ceil(n / 2)) + ', 1fr)' : ''; // 늘 두 줄 안에
    drawSide();
  }

  function drawSide() {
    // 버스·소방차 … 는 뒷모습만 크게 가운데에
    var solo = M.isSpecial();
    root.querySelector('[data-g="side"]').innerHTML = solo ? '' : M.side();
    root.querySelector('[data-g="lift2"]').style.display = solo ? 'none' : '';
    root.querySelector('[data-g="lift1"]').setAttribute('transform', solo ? 'translate(275 0)' : '');
    root.querySelector('[data-g="rear"]').setAttribute('transform', 'translate(' + (solo ? 560 : 285) + ' 350) scale(' + (solo ? 185 : 172) + ')');
  }
  function drawRear() {
    var st = { blinkTimer: t };
    root.querySelector('[data-g="rear"]').innerHTML = M.rear({ s: st, uid: 'garage', time: t, blinkL: true, blinkR: true, pitch: 0 });
  }

  // ---------- 🧽 세차 ----------
  function makeMud() {
    mud = [];
    for (var i = 0; i < 16; i++) {
      var side = i % 2 && !M.isSpecial(), dx = M.isSpecial() ? 275 : 0;
      mud.push({ x: side ? 700 + (i * 53) % 360 : dx + 180 + (i * 37) % 210, y: 215 + (i * 41) % 110, r: 20 + (i * 7) % 16, on: true, foam: 0 });
    }
    drawMud();
  }
  function drawMud() {
    var g = root.querySelector('[data-g="mud"]');
    if (!g) return;
    g.innerHTML = mud.map(function (m) {
      return m.on ? '<path d="M' + (m.x - m.r) + ' ' + m.y + 'q0 ' + -m.r + ' ' + m.r + ' ' + -m.r * 0.9 + 'q' + m.r * 1.2 + ' 0 ' + m.r + ' ' + m.r + 'q-3 ' + m.r + ' ' + -m.r + ' ' + m.r * 0.8 + 'q' + -m.r + ' 0 ' + -m.r + ' ' + -m.r * 0.9 + 'z" fill="#7a5532" opacity="0.92"/>'
        : m.foam > 0 ? '<g fill="#fff" stroke="#bfe3f7" stroke-width="2" opacity="' + Math.min(1, m.foam).toFixed(2) + '"><circle cx="' + m.x + '" cy="' + m.y + '" r="' + m.r * 0.7 + '"/><circle cx="' + (m.x + m.r * 0.8) + '" cy="' + (m.y - 8) + '" r="' + m.r * 0.45 + '"/><circle cx="' + (m.x - m.r * 0.7) + '" cy="' + (m.y - 12) + '" r="' + m.r * 0.4 + '"/></g>' : '';
    }).join('');
  }
  function rub(e) {
    if (tab !== 'wash' || !mud.length) return;
    var svg = root.querySelector('.gr-stage'), m = svg.getScreenCTM();
    if (!m) return;
    var x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d, hit = false;
    mud.forEach(function (k) {
      if (k.on && Math.hypot(k.x - x, k.y - y) < k.r + 34) { k.on = false; k.foam = 1.6; hit = true; }
    });
    if (!hit) return;
    U.emit(state, 'bubble');
    drawMud();
    if (mud.every(function (k) { return !k.on; })) {
      reward('✨ ' + U.kidCall() + ', 차가 반짝반짝해요!');
      setTimeout(function () { if (isOpen && tab === 'wash') showTab('color', true); }, 2600);
    }
  }

  function reward(text) {
    U.emit(state, 'arrive');
    speak(U.speechOf(text));
    root.classList.remove('gr-shine'); void root.offsetWidth; root.classList.add('gr-shine');
    if (Dash.progress) Dash.progress.addStars(state, 1, 'garage');
  }

  function tap(e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('gr-done')) return close();
    var id = b.getAttribute('data-tab');
    if (id) { U.emit(state, 'click'); return showTab(id); }
    if (b.hasAttribute('data-digit')) {
      // 두 자리까지: 누른 숫자가 뒤에 붙는다
      M.set('plate', (M.cfg.plate % 10) * 10 + +b.getAttribute('data-digit'));
      refresh();
      U.emit(state, 'click');
      return speak(String(M.cfg.plate) + '번');
    }
    if (b.hasAttribute('data-pump')) {
      if (pump.psi >= 36) return;
      pump.psi++;
      U.emit(state, 'pump');
      refresh();
      if (pump.psi === 36) reward('🛞 서른여섯! 바람이 가득 찼어요'); else if (pump.psi % 4 === 0) speak(String(pump.psi));
      return;
    }
    var opt = b.getAttribute('data-opt');
    if (!opt) return;
    M.set(tab, opt);
    refresh();
    speak(M.row(tab, opt)[1]);
    U.emit(state, tab === 'horn' ? 'myhorn' : tab === 'blinkSound' ? 'blink-demo' : 'coach');
  }

  // driveIn: 정비소까지 운전해서 왔다 → 문이 올라가고 차가 들어온다
  function open(driveIn) {
    if (isOpen) return;
    isOpen = true;
    t = 0;
    tab = 'color';
    build();
    root.classList.remove('gr-shine');
    root.classList.toggle('drive-in', driveIn === true);
    root.hidden = false;
    U.emit(state, 'door-open');
    if (driveIn === true) {
      U.emit(state, 'lift');
      setTimeout(function () { if (isOpen) U.emit(state, 'lift'); }, 2300);
    }
    speak(U.kidCall() + (driveIn === true ? ', 정비소에 도착했어요! 문이 열려요. 자동차를 멋지게 꾸며 봐요' : ', 정비소에 왔어요! 자동차를 멋지게 꾸며 봐요'));
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.hidden = true;
    root.innerHTML = '';
    mud = [];
    U.emit(state, 'door-close');
    speak('다 됐어요. 출발!');
    if (Dash.gifts) Dash.gifts.offer();
  }

  Dash.garage = {
    init: function (s) {
      state = s;
      root = document.getElementById('garage');
      root.addEventListener('click', tap);
      root.addEventListener('pointerdown', rub);
      root.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType === 'touch') rub(e); });
    },
    open: function () { open(false); },
    // 내비 목적지 '정비소'에 도착 (js/core/road.js)
    arrive: function () {
      state.speed = 0;
      state.turnLeft = state.turnRight = false;
      open(true);
    },
    close: close,
    isOpen: function () { return isOpen; },
    update: function (dt) {
      if (!isOpen) return;
      if (state.restDue) return close(); // 쉬는 시간이 먼저
      t += dt;
      drawRear();
      // 깜빡이 카드들도 저마다의 모양으로 깜빡인다
      if (tab === 'blink') {
        var demos = root.querySelectorAll('[data-demo]');
        for (var i = 0; i < demos.length; i++) {
          var on = M.pattern(demos[i].getAttribute('data-demo'), t % 0.8 / 0.8), seg = demos[i].children;
          for (var j = 0; j < seg.length; j++) seg[j].classList.toggle('lit', on[j]);
        }
      }
      if (tab === 'wash' && mud.some(function (m) { return m.foam > 0; })) {
        mud.forEach(function (m) { if (m.foam > 0) m.foam -= dt; });
        drawMud();
      }
    }
  };
})(window.Dash);
