// 🎁 별 선물 (사용자 요청 "별로 선물 받기"): 별 10개를 모을 때마다 선물 상자 하나. 톡톡톡 두드리면 새 스티커·바퀴·빵빵 소리 … 가 나온다.
//  - 선물은 js/core/mycar.js OPTIONS 에서 줄 끝에 'gift' 라고 적힌 것들. 받으면 정비소(js/garage.js)에 카드가 생긴다. 원래 있던 것은 잠그지 않는다
//  - 상자는 놀이·성적표가 끝나 차가 서 있을 때 저절로 나오고(offer), 계기판의 별 칸을 눌러도 열린다
//  - 저장: localStorage 'dash.gifts' { base, got: ['horn:dog', …] }. 이 기능이 생기기 전에 모은 별은 선물 3개까지만 쳐 준다(base)
(function (Dash) {
  'use strict';

  var U = Dash.util, M = Dash.mycar;
  var KEY = 'dash.gifts';
  var PER = 10;          // 별 몇 개마다
  var FIRST_MAX = 3;     // 처음 켰을 때 한꺼번에 쌓여 있을 수 있는 선물
  var TAPS = 3;
  // 받는 순서 (종류를 번갈아, 앞쪽일수록 눈에 띄는 것)
  var ORDER = ['horn:dog', 'sticker:rocket', 'wheel:star', 'roof:balloon', 'smoke:star', 'horn:ufo', 'sticker:dino', 'wheel:smile', 'glow:purple', 'roof:propeller',
    'horn:cat', 'sticker:rainbow', 'wheel:candy', 'smoke:flower', 'color:silver', 'horn:elephant', 'sticker:sun', 'roof:cake', 'wheel:flower', 'horn:ship',
    'sticker:moon', 'glow:red', 'sticker:clover', 'sticker:paw'];
  var NAMES = { horn: '빵빵 소리', sticker: '스티커', wheel: '', roof: '지붕 장식', smoke: '연기', glow: '바닥 불빛', color: '자동차 색' };

  var state, root, isOpen = false, wanted = false, taps = 0, prize = null, data;

  function stars() { return Dash.progress ? Dash.progress.stars() : 0; }
  function load() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* 처음 */ }
    if (raw && typeof raw === 'object' && Array.isArray(raw.got) && raw.base >= 0) {
      data = { base: Math.floor(raw.base), got: raw.got.filter(function (g, i, a) { return ORDER.indexOf(g) >= 0 && a.indexOf(g) === i; }) };
    } else {
      data = { base: Math.max(0, Math.floor(stars() / PER) - FIRST_MAX), got: [] };
      save();
    }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* 무시 */ } }
  // 지금 열 수 있는 상자 수
  function waiting() {
    return Math.max(0, Math.min(ORDER.length - data.got.length, Math.floor(stars() / PER) - data.base - data.got.length));
  }

  function icon(id) {
    var k = id.split(':'), o = M.row(k[0], k[1]);
    return k[0] === 'wheel' ? M.wheelIcon(k[1])
      : k[0] === 'sticker' ? '<svg class="mc-wheel" viewBox="-1.25 -1.25 2.5 2.7">' + M.sticker(k[1], 0, 0, 1) + '</svg>'
        : k[0] === 'glow' || k[0] === 'color' ? '<i class="gr-swatch" style="background:' + o[2] + '"></i>' : '<span>' + o[2] + '</span>';
  }
  function speak(text) { U.emit(state, 'speak', { text: text }); }

  function box() {
    taps = 0;
    prize = null;
    root.innerHTML = '<div class="gf-rays"></div><button type="button" class="gf-box" aria-label="선물 상자"><span>🎁</span></button><div class="gf-dots"><i></i><i></i><i></i></div><div class="gf-hand">👆</div>' +
      '<button type="button" class="gf-out" aria-label="나중에">✕</button>';
    speak(U.kidCall() + ', 별을 많이 모아서 선물이 왔어요! 상자를 톡 톡 톡 두드려 봐요');
  }

  var demoDone = null; // 부모님이 설정에서 미리 보는 중 (받은 것으로 치지 않는다)
  function openPrize() {
    prize = ORDER.filter(function (g) { return data.got.indexOf(g) < 0; })[0];
    if (!prize) prize = demoDone ? ORDER[0] : null;
    if (!prize) return progress();
    if (!demoDone) { data.got.push(prize); save(); }
    var k = prize.split(':'), name = M.row(k[0], k[1])[1];
    // 달면 어떤 모습인지: 바퀴는 옆모습, 나머지는 뒷모습 (소리는 그림만)
    var car = k[0] === 'horn' || M.isSpecial() ? '' : M.preview(k[0], k[1], function () {
      return k[0] === 'wheel' ? '<svg class="gf-car" viewBox="-2.6 -2.3 5.2 2.6">' + M.side() + '</svg>'
        : k[0] === 'smoke' ? '' : '<svg class="gf-car" viewBox="-2 -2.5 4 2.9">' + M.rear({ s: state, uid: 'gift', time: 0 }) + '</svg>';
    });
    root.innerHTML = '<div class="gf-rays"></div><button type="button" class="gf-prize" aria-label="' + name + '">' + icon(prize) + '</button>' + car +
      '<div class="gf-btns"><button type="button" class="gf-use" aria-label="차에 달기">🚗✅</button></div><button type="button" class="gf-out" aria-label="나중에">✕</button>';
    U.emit(state, 'arrive');
    if (k[0] === 'horn') setTimeout(function () { if (isOpen) U.emit(state, 'myhorn', { id: k[1] }); }, 700);
    speak('짜잔! ' + name + (NAMES[k[0]] && name.indexOf(NAMES[k[0]]) < 0 ? ' ' + NAMES[k[0]] : '') + '! 초록 버튼을 누르면 자동차에 달아요');
  }

  // 받을 선물이 없을 때: 별이 몇 개 더 있으면 되는지 + 지금까지 받은 것
  function progress() {
    var n = stars() % PER, all = data.got.length >= ORDER.length, row = '';
    for (var i = 0; i < PER; i++) row += '<i class="' + (i < n || all ? 'on' : '') + '">⭐</i>';
    root.innerHTML = '<div class="gf-path">' + row + '<b>' + (all ? '🏆' : '🎁') + '</b></div>' +
      '<div class="gf-left">' + (all ? '' : n + ' + <b>' + (PER - n) + '</b> = ' + PER) + '</div>' +
      '<div class="gf-got">' + ORDER.map(function (g) { return '<div class="' + (data.got.indexOf(g) >= 0 ? '' : 'no') + '">' + (data.got.indexOf(g) >= 0 ? icon(g) : '🎁') + '</div>'; }).join('') + '</div>' +
      '<button type="button" class="gf-out" aria-label="닫기">✕</button>';
    speak(all ? '선물을 모두 모았어요. 정말 대단해요!' : '별이 ' + n + '개예요. ' + (PER - n) + '개를 더 모으면 선물 상자가 나와요');
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    wanted = false;
    Dash.controls.releaseAll();
    root.hidden = false;
    U.emit(state, 'coach');
    if (waiting()) box(); else progress();
  }
  function close() {
    isOpen = false;
    root.hidden = true;
    root.innerHTML = '';
    var d = demoDone;
    demoDone = null;
    if (d) d();
  }

  function click(e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('gf-out')) return close();
    if (b.classList.contains('gf-box')) {
      if (taps >= TAPS) return;
      root.querySelectorAll('.gf-dots i')[taps].className = 'on';
      taps++;
      U.emit(state, 'count', { n: 1 });
      b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
      b.style.setProperty('--s', 1 + taps * 0.12);
      if (taps === TAPS) setTimeout(function () { if (isOpen && !prize) openPrize(); }, 450);
      return;
    }
    if (!prize) return;
    var k = prize.split(':');
    if (b.classList.contains('gf-prize')) {
      U.emit(state, k[0] === 'horn' ? 'myhorn' : 'coach', { id: k[1] });
      return speak(M.row(k[0], k[1])[1]);
    }
    if (b.classList.contains('gf-use')) {
      if (!demoDone) M.set(k[0], k[1]);
      U.emit(state, 'good');
      speak('자동차에 달았어요! 정비소에서 바꿀 수 있어요');
      close();
    }
  }

  Dash.gifts = {
    init: function (s) {
      state = s;
      root = document.getElementById('gift');
      root.addEventListener('click', click);
      // 계기판의 별 칸을 누르면
      document.getElementById('cluster').addEventListener('click', function (e) { if (e.target.closest('.ck-star-tile')) open(); });
      load();
    },
    ORDER: ORDER,
    has: function (key, id) { return data.got.indexOf(key + ':' + id) >= 0; },
    waiting: waiting,
    isOpen: function () { return isOpen; },
    open: open,
    demo: function (done) { demoDone = done; isOpen = true; Dash.controls.releaseAll(); root.hidden = false; box(); },
    // 더보기 메뉴용 한 줄
    summary: function () { return waiting() ? '선물이 왔어요!' : '🎁 ' + data.got.length + ' / ' + ORDER.length; },
    // 놀이·성적표·정비소가 끝났다: 받을 선물이 있으면 (축하 창이 지나간 뒤) 상자를 보여 준다
    offer: function () { wanted = waiting() > 0 && Dash.prefs.get('giftPop'); },
    update: function (s) {
      if (isOpen && s.restDue) return close();
      if (!wanted) return;
      if (s.speed > 3 || s.restDue || s.follow.on) { wanted = false; return; } // 벌써 출발했으면 다음에 (별 칸에서도 열 수 있다)
      if (Dash.controls.overlayOpen() || s.parking.on || (Dash.progress && Dash.progress.busy())) return;
      open();
    }
  };
})(window.Dash);
