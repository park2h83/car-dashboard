// 🔢 자연스러운 셈 (사용자 요청 "가벼운 덧셈 뺄셈을 자연스럽게 학습"): 문제집처럼 따로 하지 않고 하던 일 속에 하나씩 섞는다.
//  - 🚦 빨간불에 멈춰 기다리는 동안 정보 화면 자리에 그림 셈 한 문제 (풀 때까지 신호가 조금 기다려 주고, 안 풀어도 초록불이면 사라진다)
//  - 🎡 도착 놀이(js/visit.js): 목표 수를 '2 + 3' 으로 보여 준다 — expr(n), 놀이 끝의 셈 — sum(el, 문제, 끝나면)
//  - 🎮 셈 놀이: 주차장에 차가 들어오고 나가는 다섯 문제 (practice)
// 틀리면 혼내지 않고 그림을 하나씩 짚으며 같이 세어 준다. 잘하면 수가 커지고(5 → 10 → 15) 어려워하면 다시 작아진다.
// 저장: localStorage 'dash.learn' { lv 1~3, run, write: { 숫자: 0~3 } } (write 는 js/write.js)
(function (Dash) {
  'use strict';

  var U = Dash.util;
  var KEY = 'dash.learn';
  var CAPS = [5, 10, 15];      // 단계마다 가장 큰 수
  var UP = 4, DOWN = 2;        // 한 번에 맞히기 4번이면 한 단계 위로, 잇달아 2번 틀리면 아래로
  var CARD_GAP = 40;           // 빨간불 문제 사이 (초)
  var HOLD_MAX = 20;           // 푸는 동안 신호가 기다려 주는 가장 긴 시간 (초)
  var COUNT = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열하나', '열둘', '열셋', '열넷', '열다섯'];
  var CARS = ['🚗', '🚕', '🚙', '🚓', '🚌', '🚚'];

  var demo = false; // 부모님이 설정에서 미리 해 보는 중: 단계·별을 저장하지 않는다
  var state, data, cardEl, root, card = null, gap = 8, placed = '', placeT = 0, open = false;

  function rnd(n) { return Math.floor(Math.random() * n); }
  function speak(text) { U.emit(state, 'speak', { text: text }); }
  function load() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* 처음 */ }
    raw = raw && typeof raw === 'object' ? raw : {};
    data = { lv: [1, 2, 3].indexOf(raw.lv) >= 0 ? raw.lv : 1, run: +raw.run || 0, write: {} };
    for (var i = 0; i < 10; i++) data.write[i] = raw.write && raw.write[i] >= 0 && raw.write[i] <= 3 ? Math.floor(raw.write[i]) : 0;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* 무시 */ } }

  // 숫자 뒤의 말: 1·3·6·7·8·0 으로 끝나면 받침이 있다 (3은 / 2는)
  function josa(n, a, b) { return n + ('136780'.indexOf(String(n).slice(-1)) >= 0 ? a : b); }

  // 난이도 (사용자 요청 "덧셈 뺄셈을 알아야하게", "숫자를 읽는것은 지금 쉽게하고 있어"): 1 세기 · 2 더하기 빼기(10까지) · 3 더 큰 더하기 빼기(15까지)
  function stage() { return Dash.prefs.get('mathStage'); }
  // 가장 큰 수. 2단계는 5까지로 시작해 잘하면 10까지
  function cap() { var s = stage(); return s === 3 ? CAPS[2] : s === 1 || data.lv > 1 ? CAPS[1] : CAPS[0]; }
  // 목표 수 n 을 보여 주는 법: 1단계는 '5', 2단계부터는 '2 + 3' 이나 '7 − 2'. tens 면 몇십끼리
  function expr(n, tens) {
    var k = tens ? 10 : 1, m = n / k, st = stage();
    if (st === 1) return { n: n, t: String(n), say: String(n) };
    var plus = m > 1 && (m >= cap() || rnd(10) < (st === 2 ? 6 : 5)), b, a;
    if (plus) { b = 1 + rnd(Math.min(st === 2 ? 4 : 7, m - 1)); a = m - b; if (a < b && rnd(3)) { var t = a; a = b; b = t; } }
    else { b = 1 + rnd(Math.max(1, Math.min(st === 2 ? 3 : 6, (tens ? 10 : cap()) - m))); a = m + b; }
    a *= k;
    b *= k;
    var say = a + (plus ? ' 더하기 ' : ' 빼기 ') + b;
    return { n: n, op: plus ? '+' : '-', a: a, b: b, t: a + (plus ? ' + ' : ' − ') + b, say: say, eq: a + (plus ? ' 더하기 ' : ' 빼기 ') + josa(b, '은', '는') };
  }
  // 한 번에 맞혔는지로 단계를 옮긴다
  function report(ok) {
    if (demo) return;
    data.run = ok ? Math.max(0, data.run) + 1 : Math.min(0, data.run) - 1;
    if (data.run >= UP) { data.run = 0; data.lv = Math.min(3, data.lv + 1); }
    if (data.run <= -DOWN) { data.run = 0; data.lv = Math.max(1, data.lv - 1); }
    save();
  }

  // 문제 만들기. o: { op '+'|'-', a (정해진 수), icon 그림(또는 그림 배열), say } → { op, a, b, ans, … }
  function make(o) {
    var c = stage() === 1 ? 5 : cap(), lo = c === 5 ? 2 : c === 10 ? 5 : 9, q = { op: o.op || (rnd(2) ? '+' : '-'), icon: o.icon || '🚗' };
    if (q.op === '+') {
      var total = o.b ? o.a + o.b : Math.max(o.a ? o.a + 1 : 2, lo + rnd(c - lo + 1));
      q.b = o.b ? o.b : o.a ? 1 + rnd(Math.max(1, Math.min(4, c - o.a))) : 1 + rnd(Math.min(4, total - 1));
      q.a = o.a || total - q.b;
      q.ans = q.a + q.b;
    } else {
      q.a = o.a || Math.max(3, lo + rnd(c - lo + 1));
      q.b = 1 + rnd(Math.min(4, q.a - 1));
      q.ans = q.a - q.b;
    }
    q.say = o.say ? o.say(q) : null;
    return q;
  }
  function choices(ans) {
    var list = [ans], more = [ans + 1, ans - 1, ans + 2, ans - 2].filter(function (n) { return n >= 0; });
    while (list.length < 3) list.push(more.splice(rnd(Math.min(2, more.length)), 1)[0]);
    return list.sort(function (a, b) { return a - b; });
  }

  // 문제를 el 안에 그린다. 맞히면 done(한 번에 맞혔는지)
  function sum(el, q, done) {
    var pic = function (i, cls) { return '<i class="' + (cls || '') + '">' + (Array.isArray(q.icon) ? q.icon[i % q.icon.length] : q.icon) + '</i>'; };
    var A = '', B = '', i, first = true, busy = false, over = false;
    for (i = 0; i < q.a; i++) A += pic(i, q.op === '-' && i >= q.ans ? 'away' : '');
    if (q.op === '+') for (i = 0; i < q.b; i++) B += pic(q.a + i, 'come');
    el.innerHTML = '<div class="mt-eq' + (q.a > 10 ? ' many' : (q.op === '+' ? q.ans : q.a) <= 6 ? ' few' : '') + '"><div class="mt-g"><b>' + q.a + '</b><div>' + A + '</div></div><em>' + (q.op === '+' ? '+' : '−') + '</em>' +
      '<div class="mt-g"><b>' + q.b + '</b><div>' + B + '</div></div><em>=</em><b class="mt-q">?</b></div>' +
      '<div class="mt-ans">' + choices(q.ans).map(function (n) { return '<button type="button" data-n="' + n + '">' + n + '</button>'; }).join('') + '</div>';
    var word = q.op === '+' ? ' 더하기 ' : ' 빼기 ';
    speak(q.say || q.a + word + josa(q.b, '은', '는') + '?');

    function alive() { return el.isConnected !== false && !!el.querySelector('.mt-ans') && !over; }
    // 그림을 하나씩 짚으며 센다
    function countOut() {
      var pics = [].slice.call(el.querySelectorAll('.mt-g i:not(.away)')), n = 0;
      busy = true;
      (function next() {
        if (!alive()) return;
        if (n < pics.length) {
          pics[n].classList.add('on');
          pics[n].setAttribute('data-c', ++n);
          speak(COUNT[n]);
          return setTimeout(next, 520);
        }
        busy = false;
        var good = el.querySelector('[data-n="' + q.ans + '"]');
        if (good) good.classList.add('good');
        speak('세어 보니 ' + josa(q.ans, '이에요', '예요') + '. ' + josa(q.ans, '을', '를') + ' 눌러 봐요');
      })();
    }
    el.querySelector('.mt-ans').addEventListener('pointerdown', function (e) {
      var b = e.target.closest('button');
      if (!b || busy || over || b.classList.contains('no')) return;
      e.preventDefault();
      if (+b.getAttribute('data-n') !== q.ans) {
        first = false;
        b.classList.add('no');
        U.emit(state, 'click');
        return countOut();
      }
      over = true;
      b.classList.add('yes');
      el.querySelector('.mt-q').textContent = q.ans;
      el.classList.add('solved');
      U.emit(state, 'good');
      speak('맞아요! ' + q.a + word + josa(q.b, '은', '는') + ' ' + q.ans);
      report(first);
      setTimeout(function () { el.classList.remove('solved'); done(first); }, 2100);
    });
  }

  // ---------- 🚦 빨간불 문제 ----------
  function redLight(s) {
    var hit = null;
    Dash.roadside.ahead(s, 65).forEach(function (a) { if (!hit && a.obj.type === 'light' && a.obj.phase === 'red' && a.d > -1) hit = a.obj; });
    return hit;
  }
  function busyElse(s) {
    return !s.engineOn || !!s.game || s.follow.on || s.parking.on || s.restDue || (s.police && s.police.on) || Dash.controls.overlayOpen();
  }
  function closeCard() {
    if (!card) return;
    card.light.hold = false;
    card = null;
    state.quizHold = false;
    cardEl.hidden = true;
    cardEl.innerHTML = '';
    gap = CARD_GAP;
  }
  function openCard(s, light) {
    card = { light: light, t: 0, done: false };
    light.quizzed = true;
    cardEl.innerHTML = '<div class="mt-sum"></div>';
    cardEl.hidden = false;
    placed = '';
    placeT = 0;
    sum(cardEl.firstChild, make({ icon: CARS[rnd(CARS.length)] }), function () {
      if (!card || card.light !== light) return;
      if (Dash.progress) Dash.progress.addStars(s, 1, 'math');
      closeCard();
    });
  }
  function updateCard(s, dt) {
    gap -= dt;
    if (!card) {
      if (gap > 0 || s.speed > 0.5 || !Dash.prefs.get('redQuiz') || busyElse(s) || Dash.coach.isOpen()) return;
      var o = redLight(s);
      if (o && !o.quizzed) openCard(s, o);
      if (!card) return;
    }
    card.t += dt;
    var solved = cardEl.firstChild && cardEl.firstChild.classList.contains('solved');
    if (busyElse(s) || s.speed > 4 || s.objects.indexOf(card.light) < 0 || (card.light.phase !== 'red' && !solved)) return closeCard();
    card.light.hold = !solved && card.t < HOLD_MAX; // 푸는 동안 신호가 기다려 준다 (js/core/roadside.js)
    if (solved) card.light.t = Math.min(card.light.t, 2.4); // 맞히면 곧 초록불
    s.quizHold = true;                              // 누르느라 브레이크에서 손을 떼도 굴러가지 않게 (js/core/vehicle.js)
    if ((placeT -= dt) <= 0) {
      placeT = 0.3;
      placed = Dash.coach.placeEl(cardEl, placed);
      cardEl.style.fontSize = (Math.min(cardEl.clientHeight / 12.6, cardEl.clientWidth / 25)).toFixed(2) + 'px';
    }
  }

  var PARK = '<svg class="vs-bg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice"><rect width="1200" height="800" fill="#5a6572"/><path d="' +
      [100, 300, 500, 700, 900, 1100].map(function (x) { return 'M' + x + ' 0V150M' + x + ' 650V800'; }).join('') + '" stroke="#fff" stroke-width="10"/><path d="M0 400H1200" stroke="#ffd23f" stroke-width="8" stroke-dasharray="50 40"/></svg>';
  var demoDone = null;
  // ---------- 🎮 셈 놀이: 주차장에 차가 들어오고 나가고 ----------
  function practice() {
    var n = 0, ALL = 5;
    if (open) return;
    open = true;
    Dash.controls.releaseAll();
    root.hidden = false;
    root.innerHTML = PARK +
      '<div class="mt-panel"><div class="mt-sum"></div></div><div class="mt-dots">' + '<i>⭐</i>'.repeat(ALL) + '</div><button type="button" class="vs-out" aria-label="그만하기">✕</button>';
    (function next() {
      if (!open) return;
      if (n === ALL) {
        U.emit(state, 'arrive');
        root.insertAdjacentHTML('beforeend', '<div class="vs-win"><b>⭐⭐</b></div>');
        speak(U.kidCall() + ', 다섯 문제를 다 풀었어요! 정말 대단해요');
        if (Dash.progress) Dash.progress.addStars(state, 2, 'math');
        return setTimeout(function () { if (open) closePractice(); }, 3400);
      }
      var icon = CARS[rnd(CARS.length)];
      sum(root.querySelector('.mt-sum'), make({ op: n % 2 ? '-' : '+', icon: icon, say: function (q) {
        return q.op === '+' ? '자동차 ' + q.a + '대가 있는데 ' + q.b + '대가 더 왔어요. 모두 몇 대일까요?' : '자동차 ' + q.a + '대 중에 ' + q.b + '대가 나갔어요. 몇 대 남았을까요?';
      } }), function () {
        if (!open) return;
        root.querySelectorAll('.mt-dots i')[n].className = 'on';
        n++;
        next();
      });
    })();
  }
  function closePractice() {
    open = false;
    root.hidden = true;
    root.innerHTML = '';
    if (demo) { demo = false; var d = demoDone; demoDone = null; return d && d(); }
    if (Dash.gifts) Dash.gifts.offer();
  }

  Dash.numbers = {
    init: function (s) {
      state = s;
      cardEl = document.getElementById('quiz-card');
      root = document.getElementById('sums');
      root.addEventListener('click', function (e) { if (e.target.closest('.vs-out')) closePractice(); });
      load();
    },
    // 도착 놀이에 셈·쓰기를 섞을지 (부모님 설정 → 🔢 숫자)
    on: function () { return Dash.prefs.get('numPlay') !== false; },
    data: function () { return data; },
    save: save,
    demoMode: function (on) { demo = on; },
    isDemo: function () { return demo; },
    // 빨간불 셈 문제 미리 보기
    demo: function (done) {
      demo = true;
      demoDone = done;
      open = true;
      Dash.controls.releaseAll();
      root.hidden = false;
      root.innerHTML = PARK + '<div class="mt-lamp"><i></i><i></i><i></i></div><div class="mt-panel"><div class="mt-sum"></div></div><button type="button" class="vs-out" aria-label="그만하기">✕</button>';
      sum(root.querySelector('.mt-sum'), make({ icon: CARS[rnd(CARS.length)] }), function () { if (open) closePractice(); });
    },
    cap: cap, stage: stage, expr: expr, make: make, sum: sum, report: report, josa: josa,
    practice: practice,
    isOpen: function () { return open; },
    cardOn: function () { return !!card; },
    update: function (s, dt) {
      if (open && s.restDue) closePractice();
      updateCard(s, dt);
    }
  };
})(window.Dash);
