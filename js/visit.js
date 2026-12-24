// 🎡 도착 놀이 (사용자 요청 "도착하면 할 일"): 목적지에 도착해 주차를 마치면 그곳에서 짧은 놀이를 하나 한다 (30초쯤).
//   ** 놀이보다 숫자 배우기가 먼저 ** (사용자 요청 "숫자와 관련된 것들을 자연스레 학습할수 있도록"):
//   어린이집 번호 순서 · 여의도 숫자에 맞춰 멈추기 · 구리 숫자만큼 물 주기 · 집 몇 층 더(±) · 마트 숫자만큼 담기 · 할머니 댁 3개 + 2개 ·
//   바다 점과 숫자 짝 · 동물원 숫자만큼 먹이 주기 · 놀이공원 뛰어 세기 · 공항 거꾸로 세기. 난이도는 js/numbers.js stage()·cap()·expr() 을 따른다
// 흐름: road.js arrive → arrive(s, id) 기억 → parking.js 가 주차를 끝내면 begin() → 놀이 → 성적표(done).
// 글씨는 없고 그림·숫자·말로만. 틀려도 혼내지 않고 다시 알려 주고, ✕ 로 언제든 나갈 수 있다. 열려 있는 동안 차는 서 있다 (js/app.js).
// 셈·쓰기(js/numbers.js, js/write.js)를 놀이 끝이나 처음에 하나씩 섞는다: sumStep(문제, 다음), writeStep(숫자, 말, 다음). 부모님 설정에서 끄면 건너뛴다.
// 새 장소: PLACES 에 { bg, start(g) }, GAMES 에 이름·배우는 것을 하나 추가한다 (부모님 설정에서 미리 해 보고 하나씩 켠다). start 는 화면을 만들고, 다 하면 win('칭찬') 을 부른다.
(function (Dash) {
  'use strict';

  var U = Dash.util;
  var COUNT = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  var STARS = 2;          // 다 하면 받는 별
  var HINT_AFTER = 5;     // 이만큼 안 누르면 누를 것이 흔들린다 (초)
  var HELP_AFTER = 9, HINT_CALC = 20; // 계산하는 문제: 점으로 보여 주기, 답 흔들기 (초)
  var SAY_AGAIN = 14;     // 이만큼 안 누르면 할 일을 다시 말해 준다 (초)

  var state, root, pending = null, game = null;

  function speak(text) { U.emit(state, 'speak', { text: text }); }
  function sound(type, extra) { U.emit(state, type, extra); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function q(sel) { return root.querySelector(sel); }
  function all(sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  // 놀이가 바뀌거나 닫히면 아무 일도 하지 않는 타이머
  function later(sec, fn) { var g = game; setTimeout(function () { if (game === g && g) fn(); }, sec * 1000); }

  // ---------- 화면 도구 ----------
  // 누르는 그림: x, y 는 화면의 % (stand 면 발이 y 에 닿는다)
  function item(x, y, art, cls, data) {
    return '<button type="button" class="vs-item ' + (cls || '') + '" style="left:' + x + '%;top:' + y + '%;--n:' + (data || 0) + '" data-v="' + (data == null ? '' : data) + '"><span>' + art + '</span></button>';
  }
  function put(html) { q('.vs-play').innerHTML = html; }
  function add(html) { q('.vs-play').insertAdjacentHTML('beforeend', html); return q('.vs-play').lastElementChild; }
  function num(n) {
    var el = q('.vs-num'), t = n == null ? '' : String(n);
    if (el.textContent === t) return;
    el.textContent = t;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }
  // 몇 개 가운데 몇 개 했는지 (위 가운데 점)
  function prog(got, all) { var o = ''; for (var i = 0; i < all; i++) o += '<i class="' + (i < got ? 'on' : '') + '"></i>'; q('.vs-prog').innerHTML = o; }
  // 다음에 누를 것 (오래 안 누르면 흔들린다)
  function hint(fn) { game.hint = fn; }
  function task(text) { game.task = text; speak(text); }
  function mid(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }
  // 눌린 곳에서 별·조각이 톡 터진다
  function burst(at, colors, n) {
    var o = '';
    for (var i = 0; i < (n || 12); i++) {
      var a = (i + Math.random() * 0.6) / (n || 12) * Math.PI * 2, d = 60 + Math.random() * 90;
      o += '<i style="--dx:' + Math.round(Math.cos(a) * d) + 'px;--dy:' + Math.round(Math.sin(a) * d) + 'px;--c:' + colors[i % colors.length] + '" class="' + (i % 3 ? '' : 'st') + '"></i>';
    }
    root.insertAdjacentHTML('beforeend', '<div class="vs-burst" style="left:' + at.x + 'px;top:' + at.y + 'px">' + o + '</div>');
    var el = root.lastElementChild;
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 900);
  }
  // 그림이 포물선으로 날아간다: from(요소) → to({x, y}), 끝나면 done
  function fly(from, to, o, done) {
    var a = mid(from), box = document.createElement('div'), sec = o.sec || 0.6, lift = o.lift == null ? 160 : o.lift, k = o.scale || 0.5;
    box.className = 'vs-flyer';
    box.style.cssText = 'left:' + a.x + 'px;top:' + a.y + 'px;width:' + a.w + 'px;height:' + a.h + 'px';
    box.innerHTML = o.art || from.innerHTML;
    root.appendChild(box);
    var X = to.x - a.x, Y = to.y - a.y, frames = [];
    for (var i = 0; i <= 12; i++) {
      var t = i / 12;
      frames.push({ transform: 'translate(-50%,-50%) translate(' + (X * t).toFixed(1) + 'px,' + (Y * t - lift * 4 * t * (1 - t)).toFixed(1) + 'px) rotate(' + ((o.spin || 0) * t).toFixed(0) + 'deg) scale(' + (1 + (k - 1) * t).toFixed(3) + ')' });
    }
    if (box.animate) box.animate(frames, { duration: sec * 1000, easing: 'linear', fill: 'forwards' });
    later(sec, function () { if (box.parentNode) box.parentNode.removeChild(box); if (done) done(); });
  }
  var STAR = ['#ffd23f', '#ff7aa8', '#5cc8ff', '#7be07b', '#fff'];

  // 아니에요: 살짝 흔들기만 (혼내지 않는다)
  function no(b) { sound('click'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
  function report(first) { Dash.numbers.report(first); }

  // 난이도 (부모님 설정 🎯, js/numbers.js stage): 1 세기, 2 더하기·빼기 10까지, 3 더 큰 더하기·빼기.
  // 2단계부터는 목표 수를 '2 + 3' 으로 보여 주고 답은 미리 드러내지 않는다 (진행 점·초록불·흔들림으로 새지 않게).
  function calc() { return Dash.numbers.stage() > 1; }
  // 목표 n 을 보여 준다 → { n, t 글자, say 말 }. 막히면 help() 가 점으로 보여 준다
  function goal(n) { game.ex = Dash.numbers.expr(n); hideHelp(); return game.ex; }
  function hideHelp() { var h = q('.vs-help'); if (h) h.parentNode.removeChild(h); }
  // 더하기는 두 색 점, 빼기는 지운 점: 세어 보면 답이 나온다
  function help() {
    var x = game.ex;
    if (!x || !x.op || q('.vs-help')) return false;
    var o = '', m = x.op === '+' ? x.a + x.b : x.a;
    for (var i = 0; i < m; i++) o += '<i class="' + (x.op === '+' ? (i < x.a ? '' : 'b') : (i < x.a - x.b ? '' : 'x')) + '"></i>';
    root.insertAdjacentHTML('beforeend', '<div class="vs-help"><b>' + x.t + '</b><div>' + o + '</div></div>');
    return true;
  }
  // 계산이 틀렸을 때: 처음엔 점을 보여 주며 다시, 두 번째부터는 자세히(more)
  function retry(more) {
    if (help()) return speak(game.ex.say + ', 점을 세어 볼까요?');
    speak(more);
  }
  var OK = '<svg class="art" viewBox="0 0 100 100"><path d="M24 52L43 72L78 30" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // 그림 셈 한 문제. o: { op, a, icon, say(q) } (js/numbers.js make)
  function sumStep(o, then) {
    game.ex = null;
    hideHelp();
    if (!o || !calc()) return then();
    game.tap = game.hint = null;
    game.task = '';
    num(null);
    q('.vs-prog').innerHTML = '';
    var g = game, quiz = Dash.numbers.make(o);
    add('<div class="mt-panel"><div class="mt-sum"></div></div>');
    Dash.numbers.sum(q('.mt-sum'), quiz, function () {
      if (game !== g) return;
      q('.mt-panel').remove();
      then(quiz);
    });
  }
  // 숫자를 손으로 쓴다. then(res): 쓴 모양 { n, d }, 그만뒀으면 null
  function writeStep(n, say, then) {
    if (!Dash.numbers.on()) return then(null);
    var g = game;
    game.held = false;
    Dash.write.open({ n: n, say: say }, function (res) { if (game === g && g) then(res); });
  }
  // 손을 대고 있는 동안 힘이 차는 놀이 (비행기·연). o: { up 1초에 차는 만큼, down, draw(힘 0~1, dt), full() }. 다르게 움직이려면 move(힘, 누름, dt)·ready(힘)
  function holdGame(o) {
    var power = 0, done = false, ring = q('.vs-hold .ring');
    hint(function () { return done ? null : q('.vs-hold'); });
    game.tick = function (dt) {
      if (!done) {
        power = U.clamp(o.move ? o.move(power, !!game.held, dt) : power + (game.held ? o.up : -o.down) * dt, 0, 1);
        if (game.held) game.idle = 0;
        if (ring) ring.style.strokeDashoffset = 283 * (1 - power);
      }
      o.draw(power, dt);
      if (!done && (o.ready ? o.ready(power) : power >= 1)) { done = true; q('.vs-hold').classList.add('gone'); o.full(); }
    };
    o.draw(0, 0);
  }
  function holdBtn(cls, icon) {
    return '<button type="button" class="vs-hold ' + cls + '" data-hold><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" class="track"/><circle cx="50" cy="50" r="45" class="ring" transform="rotate(-90 50 50)"/>' + icon + '</svg></button>';
  }

  // ---------- 배경 ----------
  var A = Dash.art, P = A.path, L = A.line, C = A.circle, E = A.ellipse;
  function bg(inner) { return A.defs() + inner; }
  function rect(x, y, w, h, fill, r, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"' + (r ? ' rx="' + r + '"' : '') + ' ' + (more || '') + '/>'; }
  function hills(y) { return P('M0 ' + (y + 40) + 'Q160 ' + (y - 60) + ' 360 ' + (y + 10) + 'T760 ' + (y - 10) + 'T1200 ' + (y - 30) + 'V834H0Z', 'url(#va-far)'); }
  function field(y) { return P('M0 ' + (y + 20) + 'Q300 ' + (y - 26) + ' 620 ' + (y + 8) + 'T1200 ' + y + 'V834H0Z', 'url(#va-grass)'); }
  function fence(y, x0, x1) {
    var o = '';
    for (var x = x0; x < x1; x += 56) o += P('M' + x + ' ' + (y + 74) + 'V' + (y + 12) + 'L' + (x + 14) + ' ' + y + 'L' + (x + 28) + ' ' + (y + 12) + 'V' + (y + 74) + 'Z', '#fff', 'stroke="#d9e2ea" stroke-width="2"');
    return rect(x0 - 8, y + 24, x1 - x0, 10, '#f2f6fa') + rect(x0 - 8, y + 52, x1 - x0, 10, '#f2f6fa') + o;
  }
  function tent(x, y, k, a) {
    var o = '';
    for (var i = 0; i < 6; i++) o += P('M0 -120L' + (-90 + i * 30) + ' -52H' + (-60 + i * 30) + 'Z', i % 2 ? '#fff' : a) + P('M' + (-90 + i * 30) + ' -52H' + (-60 + i * 30) + 'V0H' + (-90 + i * 30) + 'Z', i % 2 ? '#fdf6e8' : a, 'opacity="0.92"') + C(-75 + i * 30, -52, 15, i % 2 ? '#fff' : a);
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' + A.shadow(0, 2, 100) + o + P('M-24 0Q-22 -44 0 -50Q22 -44 24 0Z', '#5a3a4a') + L('M0 -120V-150', '#a06a44', 5) + '<g class="flag">' + P('M2 -150L42 -138L2 -124Z', '#ffd23f') + '</g></g>';
  }

  var CAN = A.svg(150, 130, '<g class="pour">' + P('M50 46H112L106 104H56Z', '#4fa3e8') + P('M84 46H112L106 104H90Z', '#3486cc') + L('M54 62L22 40L12 48', '#4fa3e8', 10) + P('M4 38L22 32L16 58Z', '#3486cc') + L('M112 56Q142 56 136 80Q130 96 108 92', '#3486cc', 8) + E(81, 46, 31, 8, '#2a6fb0') + '</g>' + '<g class="drops">' + L('M8 66v12M-4 78v12M18 82v12M6 98v12', '#8fd6ff', 6) + '</g>');
  var SPADE = A.svg(100, 170, L('M50 14V96', '#c98f55', 11) + L('M34 14H66', '#a8713f', 12) + P('M26 92H74V126Q72 154 50 164Q28 154 26 126Z', '#5cb8ff') + P('M50 92H74V126Q72 154 50 164Z', '#3a98e0'));
  var HEART = A.svg(100, 100, P('M50 86C6 56 12 16 38 20Q48 22 50 34Q52 22 62 20C88 16 94 56 50 86Z', '#ff4f6d') + E(32, 40, 7, 10, 'rgba(255,255,255,0.6)', 'transform="rotate(24 32 40)"'));
  var CRATE = A.svg(200, 90, rect(4, 6, 192, 78, '#c98f55', 9) + rect(4, 6, 192, 22, '#dba66c', 9) + rect(4, 34, 192, 20, '#b97f48', 4) + rect(4, 60, 192, 20, '#dba66c', 6) + [16, 184, 100].map(function (x) { return C(x, 17, 4, '#8a5a2b') + C(x, 70, 4, '#8a5a2b'); }).join(''));
  var ANIMALS = Object.keys(A.BEASTS);
  var FRUITS = ['apple', 'banana', 'strawberry', 'orange', 'grape', 'watermelon', 'carrot', 'tomato'];
  // 받침이 있으면 앞의 말, 없으면 뒤의 말 ('은/는', '을/를')
  function josa(w, a, b) { return w + ((w.charCodeAt(w.length - 1) - 44032) % 28 ? a : b); }

  var PLACES = {
    // 🏫 어린이집: 문에서 뛰어나온 친구들과 하이파이브
    daycare: {
      bg: bg(A.sky() + hills(430) + field(560) + A.tree(90, 640, 1.15) + A.tree(1130, 640, 1.2) +
        '<g>' + A.shadow(600, 648, 370) + rect(260, 330, 680, 318, 'url(#va-wall)', 8) + rect(260, 612, 680, 36, '#e8a86a') +
        P('M220 346L600 142L980 346L950 382L600 194L250 382Z', '#f0644a') + P('M220 346L600 142V194L250 382Z', '#ff7d5e') + P('M600 194L880 344H320Z', '#fff4dc') + C(600, 286, 40, '#ffd23f') + '<g class="rays" style="transform-origin:600px 286px">' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (r) { return '<path d="M592 238L600 222L608 238Z" fill="#ffb02e" transform="rotate(' + r + ' 600 286)"/>'; }).join('') + '</g>' + L('M588 282h0M612 282h0', '#7a4a10', 8) + L('M586 296Q600 308 614 296', '#7a4a10', 4) +
        [[320, 420], [770, 420]].map(function (w) { return rect(w[0], w[1], 120, 100, '#fff', 12) + rect(w[0] + 10, w[1] + 10, 100, 80, '#9fdcff', 6) + P('M' + (w[0] + 10) + ' ' + (w[1] + 70) + 'L' + (w[0] + 70) + ' ' + (w[1] + 10) + 'H' + (w[0] + 100) + 'L' + (w[0] + 30) + ' ' + (w[1] + 90) + 'H' + (w[0] + 10) + 'Z', 'rgba(255,255,255,0.45)') + rect(w[0] + 56, w[1] + 8, 8, 84, '#fff') + rect(w[0] - 8, w[1] + 98, 136, 14, '#ff9f5e', 7) + [0, 1, 2, 3].map(function (i) { return C(w[0] + 14 + i * 30, w[1] + 94, 10, ['#ff7aa8', '#ffd23f', '#a78bfa', '#ff7aa8'][i]); }).join(''); }).join('') +
        rect(520, 440, 160, 208, '#4a9be0', '16') + rect(530, 452, 66, 196, '#6bb5f2', 8) + rect(604, 452, 66, 196, '#6bb5f2', 8) + rect(540, 470, 46, 60, '#d6f0ff', 8) + rect(614, 470, 46, 60, '#d6f0ff', 8) + C(590, 556, 6, '#ffd23f') + C(610, 556, 6, '#ffd23f') + '</g>' +
        P('M500 648H700L860 834H340Z', '#ecd9b4') + fence(600, 30, 240) + fence(600, 976, 1190) + A.tufts([[180, 720], [980, 740], [80, 790], [1100, 800]]) + A.myCar(170, 790, 58)),
      start: function () {
        // 1단계: 등번호 순서대로. 2단계부터: 선생님이 부르는 '2 + 3' 의 답을 입은 친구 찾기
        var c = Dash.numbers.cap(), cal = calc(), from = cal ? 0 : 2 + rnd(5), list = cal ? shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].filter(function (n) { return c <= 5 ? n <= 6 : c <= 10 ? n > 2 && n <= 10 : n > 6; })).slice(0, 5) : [0, 1, 2, 3, 4].map(function (i) { return from + i; }), next = 0, first = true;
        var looks = shuffle([['short', '#3d8bff'], ['pigtail', '#ff8a3c'], ['bob', '#2fbf71'], ['curly', '#f0a000'], ['cap', '#a45cff']]), nums = shuffle(list);
        function draw(k, i) { return A.kid({ hair: k[0], shirt: k[1], num: i < 0 ? null : nums[i], hairColor: i % 2 ? '#3a2a20' : '#5a3a24' }); }
        var faces = looks.map(draw), plain = looks.map(function (k) { return draw(k, -1); }); // 셈 문제에서는 번호가 헷갈리니 번호 없는 옷
        put([[25, 90], [38, 95], [51, 91], [64, 95], [77, 90]].map(function (p, i) { return item(p[0], p[1], faces[i], 'stand friend', nums[i]); }).join(''));
        function show() {
          prog(next, 5);
          if (cal) { num(next < 5 ? goal(list[next]).t : null); return; }
          num(list.slice(0, next).join(' ') + (next < 5 ? (next ? ' ' : '') + '?' : ''));
        }
        show();
        hint(function () { return next < 5 ? q('.vs-item[data-v="' + list[next] + '"]') : null; });
        game.tap = function (b) {
          var n = +b.getAttribute('data-v');
          if (b.classList.contains('got') || next > 4) return;
          if (n !== list[next]) { no(b); first = false; if (cal) return retry(n + '번 친구네요. ' + game.ex.say + ', ' + list[next] + '번 친구를 찾아봐요'); return speak(n + '번 친구네요. ' + (next ? list[next - 1] + ' 다음은 몇 번일까요?' : '가장 작은 숫자부터 불러 봐요')); }
          b.classList.add('got');
          if (cal) { game.solved = game.ex.eq; report(first); first = true; }
          next++;
          show();
          sound('clap');
          speak(cal ? '맞아요! ' + game.solved + ' ' + n + (next < 5 ? '. 다음은, ' + game.ex.say : '') : n + '번!');
          var m = mid(b);
          burst({ x: m.x + m.w * 0.3, y: m.y - m.h * 0.22 }, STAR, 14);
          if (next < 5) return;
          game.ex = null;
          later(1, function () {
            all('.friend').forEach(function (x) { x.classList.add('party'); });
            sound('cheer');
            speak((cal ? '' : list.join(', ') + '! ') + '모두 모였어요');
            later(2.2, function () { sumStep({ op: '-', a: 5, icon: plain, say: function (x) { return '친구 5명 중에 ' + x.b + '명이 집에 갔어요. 몇 명 남았을까요?'; } }, function () { win(cal ? '더하기 빼기로 친구를 모두 찾았어요' : '번호 순서대로 친구를 불렀어요'); }); });
          });
        };
        task(cal ? '몇 번 친구를 부를까요? ' + game.ex.say + '! 답이 적힌 친구를 눌러 봐요' : '친구들 옷에 번호가 있어요! ' + from + '번부터 순서대로 눌러 봐요');
      }
    },
    // 🌳 여의도: 꾹 누르면 연이 100미터까지 (땅은 멀어지고 새·구름·풍선을 지난다)
    yeouido: {
      bg: bg(A.sky(440)),
      start: function () {
        var towers = [[60, 150, 70], [150, 210, 60], [230, 120, 84], [860, 170, 66], [946, 130, 80], [1060, 190, 74]].map(function (b, i) {
          var o = rect(b[0], 470 - b[1], b[2], b[1], ['#9fb6cc', '#b7c9da', '#8aa5be'][i % 3], 5);
          for (var y = 470 - b[1] + 14; y < 452; y += 22) for (var x = b[0] + 10; x < b[0] + b[2] - 12; x += 18) o += rect(x, y, 9, 11, (x + y) % 5 ? '#dff1ff' : '#fff2b0', 1.5);
          return o;
        }).join('') + rect(700, 180, 66, 290, '#e8b04a', 4) + P('M700 180L733 150L766 180Z', '#f2c566') + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { return rect(708, 192 + i * 27, 50, 14, i % 2 ? '#fff0c4' : '#ffe39a', 2); }).join('');
        put('<svg class="vs-lay sky2" viewBox="0 0 1200 834" preserveAspectRatio="xMidYMax slice">' + A.cloud(280, -160, 1.1) + A.cloud(880, -60, 0.9, true) + A.cloud(520, -420, 1.3, true) + A.cloud(1000, -480, 1) + '</svg>' +
          '<svg class="vs-lay land" viewBox="0 0 1200 834" preserveAspectRatio="xMidYMax slice">' + hills(420) + towers + rect(0, 468, 1200, 120, 'url(#va-river)') + '<g class="waves">' + L('M80 500q20 -10 40 0t40 0M420 530q20 -10 40 0t40 0M760 505q20 -10 40 0t40 0M1010 545q20 -10 40 0t40 0', '#dff4ff', 5) + '</g>' + P('M560 540L592 470L596 540Z', '#fff') + P('M600 540L604 484L632 540Z', '#ffe9ef') + P('M540 546H648L630 566H558Z', '#e8483f') +
          field(580) + A.tree(980, 690, 1) + A.tree(1140, 730, 1.2) + A.tufts([[360, 760], [560, 720], [820, 780], [700, 810]]) + A.myCar(560, 700, 50) + '</svg>' +
          '<svg class="vs-lay" viewBox="0 0 100 100" preserveAspectRatio="none"><path class="vs-string" fill="none" stroke="#fff" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>' +
          '<div class="vs-bird b1">' + bird('#4a6fa5') + '</div><div class="vs-bird b2">' + bird('#d9603c') + '</div><div class="vs-balloon">' + A.svg(120, 180, P('M60 6C96 6 114 34 114 62C114 92 84 112 74 126H46C36 112 6 92 6 62C6 34 24 6 60 6Z', '#ff6b81') + P('M60 6C76 6 86 34 86 62C86 92 72 112 68 126H52C48 112 34 92 34 62C34 34 44 6 60 6Z', '#ffd23f') + L('M48 128L52 148M72 128L68 148', '#8a5a34', 3) + rect(46, 146, 28, 24, '#b5773c', 5)) + '</div>' +
          '<div class="vs-kite">' + A.svg(140, 260, '<g class="tail">' + L('M70 132Q96 156 70 178T70 224T70 250', '#3d8bff', 5) + [160, 190, 222].map(function (y, i) { return P('M70 ' + y + 'l-15 -9v18zM70 ' + y + 'l15 -9v18z', ['#ffd23f', '#ff7aa8', '#7be07b'][i]); }).join('') + '</g>' + P('M70 4L132 66L70 134L8 66Z', '#ff5a5f') + P('M70 4L132 66H8Z', '#ffb02e') + P('M70 4V66H8Z', '#ffd23f') + P('M70 66H132L70 134Z', '#e5404a') + L('M70 4V134M8 66H132', '#fff', 5) + '<g class="vs-mark" transform="translate(70 66)"></g>') + '</div>' +
          '<div class="vs-kid">' + A.kid({ hair: 'cap', shirt: '#ff8a3c', cap: '#3d8bff' }) + '</div>' +
          '<div class="vs-ruler">' + [100, 80, 60, 40, 20, 0].map(function (n) { return '<i>' + n + '</i>'; }).join('') + '<b></b><u></u></div>' +
          holdBtn('side wind', L('M22 40H60Q74 40 74 28Q74 18 63 18Q54 18 54 27M22 56H74Q86 56 86 67Q86 77 76 77Q67 77 67 69M22 72H46Q56 72 56 81Q56 88 48 88', '#fff', 7)));
        var t = 0, passed = 0, goals = [(2 + rnd(3)) * 10, (5 + rnd(4)) * 10, 100], step = 0, still = 0, told = false, cal = calc(), exs = goals.map(function (g) { return cal ? Dash.numbers.expr(g, true) : { t: g, say: String(g) }; }), show = !cal, was = false, first = true;
        // 숫자에 맞춰 멈추기: 손을 떼면 연이 살살 내려오니, 지나쳐도 저절로 다시 맞춰진다
        function aim() {
          var u = q('.vs-ruler u');
          show = !cal || step === 2;
          u.classList.toggle('calc', !show);
          u.style.bottom = show ? goals[step] + '%' : '';
          u.textContent = exs[step].t;
          prog(step, 3);
          told = false;
          still = 0;
          first = true;
        }
        // 답이 있는 높이를 가리킨다
        function reveal() { show = true; first = false; q('.vs-ruler u').classList.remove('calc'); q('.vs-ruler u').style.bottom = goals[step] + '%'; }
        function say() { return step < 2 ? exs[step].say + (cal ? '은 얼마일까요? 거기까지' : '까지') + ' 올리고 손을 떼요!' : '이제 꼭대기 백까지 올려요!'; }
        holdGame({
          move: function (h, held, dt) {
            var g = goals[step] / 100;
            if (held) h += 0.17 * dt; else h -= (show && h > g + 0.03 ? 0.1 : 0.006) * dt;
            if (step < 2) {
              if (show) h = Math.min(h, g + 0.22);
              if (was && !held && !show && Math.abs(h - g) > 0.055) { speak('지금 ' + Math.round(h * 100) + '. ' + exs[step].say + ', ' + Dash.numbers.josa(goals[step], '이에요', '예요') + '. 화살표까지 맞춰 봐요'); reveal(); told = true; }
              was = held;
              if (!show && game.idle > HINT_CALC - 6) reveal();
              if (show && held && h > g + 0.1 && !told) { told = true; speak('조금 높아요. 손을 떼면 내려와요'); }
              still = !held && Math.abs(h - g) <= 0.055 ? still + dt : 0;
              if (still > 0.45) { if (cal) report(first); sound('good'); burst(mid(q('.vs-kite')), STAR, 12); step++; aim(); task('딱 ' + goals[step - 1] + '! ' + say()); }
            }
            return h;
          },
          ready: function (h) { return step === 2 && h >= 1; },
          draw: function (h, dt) {
            t += dt;
            var y = 58 - h * 40, x = 52 + Math.sin(t * 1.3) * (3 + h * 5), drop = h * 46;
            var k = q('.vs-kite');
            k.style.left = x + '%'; k.style.top = y + '%';
            k.style.transform = 'translate(-50%,-25%) rotate(' + (Math.cos(t * 1.3) * 9).toFixed(1) + 'deg)';
            q('.land').style.transform = 'translateY(' + drop + '%)';
            q('.sky2').style.transform = 'translateY(' + h * 60 + '%)';
            q('.vs-kid').style.transform = 'translate(-50%,-100%) translateY(' + (drop * 0.72).toFixed(1) + 'vh)';
            q('.vs-string').setAttribute('d', 'M' + 30.5 + ' ' + (74 + drop * 0.72) + 'Q' + (36 + h * 6) + ' ' + (80 - h * 10) + ' ' + x + ' ' + (y + 4));
            q('.vs-ruler b').style.bottom = h * 100 + '%';
            num(Math.round(h * 100));
            ['b1', 'b2'].forEach(function (c, i) { if (h > 0.3 + i * 0.32 && !(passed & 1 << i)) { passed |= 1 << i; q('.' + c).classList.add('go'); sound('sign'); } });
            if (h > 0.5 && !(passed & 4)) { passed |= 4; q('.vs-balloon').classList.add('go'); }
          },
          full: function () { burst(mid(q('.vs-kite')), STAR, 18); sound('cheer'); speak('백 미터!'); later(1.6, function () { win('숫자에 맞춰 연을 멈췄어요'); }); } });
        aim();
        writeStep(Dash.write.pick(), '연에 숫자를 써 줄까요?', function (res) {
          if (res) q('.vs-mark').innerHTML = Dash.write.art(res, 74, '#fff', 34) + Dash.write.art(res, 74, '#1d2430', 18);
          task('바람 버튼을 꾹 눌러서 연을 올려요. ' + say());
        });
      }
    },
    // 🌉 구리: 물을 주면 꽃이 자란다
    guri: {
      bg: bg(A.sky() + hills(400) + rect(0, 452, 1200, 96, 'url(#va-river)') + '<g class="waves">' + L('M120 486q20 -10 40 0t40 0M520 510q20 -10 40 0t40 0M860 484q20 -10 40 0t40 0', '#dff4ff', 5) + '</g>' +
        L('M60 446H1140', '#e6ebf0', 16) + L('M60 456H1140', '#b9c4cf', 5) + [[330, 1], [780, 1]].map(function (t) { var o = L('M' + (t[0] - 16) + ' 446L' + t[0] + ' 236L' + (t[0] + 16) + ' 446', '#e8483f', 13); for (var i = 1; i < 8; i++) o += L('M' + t[0] + ' ' + (236 + i * 10) + 'L' + (t[0] - i * 30) + ' 442M' + t[0] + ' ' + (236 + i * 10) + 'L' + (t[0] + i * 30) + ' 442', '#f08a80', 2.6); return o; }).join('') +
        rect(320, 452, 20, 60, '#c9d2db') + rect(770, 452, 20, 60, '#c9d2db') + field(560) + P('M0 640Q300 610 620 636T1200 626V834H0Z', 'url(#va-grass2)') + A.tree(70, 610, 0.9) + A.tree(1140, 612, 1) + fence(566, 170, 420) + A.tufts([[90, 720], [1120, 700], [620, 600]]) + A.myCar(1010, 640, 46)),
      start: function () {
        // 푯말의 숫자만큼 물을 준다. 꽃잎도 그 수만큼 핀다
        var c = Dash.numbers.cap(), need = shuffle(c <= 5 ? [3, 4, 5, 6] : c <= 10 ? [4, 5, 6, 7, 8] : [6, 7, 8, 9]).slice(0, 3), have = [0, 0, 0], done = 0, busy = false, cal = calc(), exs = need.map(function (n) { return Dash.numbers.expr(n); }), first = true, turn = 0, cols = shuffle(['#ff8fc0', '#ffd23f', '#9b7bf0', '#ff8a5c', '#ffffff']);
        put(need.map(function (n, i) { return item(cal ? 14 + i * 30 : 24 + i * 27, (i === 1 ? 95 : 89) - (cal ? 19 : 0), A.petalFlower(n, cols[i]) + '<em class="sign">' + exs[i].t + '</em>', 'stand plot', i); }).join(''));
        if (!cal) num(0);
        var cans = shuffle(need.concat(shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (n) { return need.indexOf(n) < 0 && Math.abs(n - need[0]) < 4; })).slice(0, 1)));
        function plant(i) { return all('.plot')[i]; }
        function next() { // 지금 물 줄 꽃: 반짝이고, 그 푯말을 읽어 준다
          all('.plot').forEach(function (x, k) { x.classList.toggle('turn', k === turn); });
          game.ex = exs[turn];
          hideHelp();
          prog(done, 3);
          first = true;
          task(exs[turn].say + '! 답이 적힌 물뿌리개를 골라요');
        }
        if (cal) add('<div class="vs-cans">' + cans.map(function (n) { return '<button type="button" class="vs-jug" data-n="' + n + '">' + CAN + '<b>' + n + '</b></button>'; }).join('') + '</div>');
        hint(function () { return busy ? null : cal ? q('.vs-jug[data-n="' + need[turn] + '"]') : q('.vs-item:not(.got)'); });
        game.tap = function (b) {
          if (!cal) return b.classList.contains('plot') && drop(b);
          var n = +b.getAttribute('data-n');
          if (busy || !n || done > 2) return;
          if (n !== need[turn]) { no(b); first = false; return retry(exs[turn].say + ', ' + Dash.numbers.josa(need[turn], '이에요', '예요') + '. ' + need[turn] + ' 물뿌리개를 눌러 봐요'); }
          report(first);
          speak('맞아요! ' + exs[turn].eq + ' ' + n);
          hideHelp();
          game.ex = null;
          busy = true;
          later(1.3, function pour() { busy = false; drop(plant(turn)); if (have[turn] < need[turn]) { busy = true; later(0.62, pour); } });
        };
        function drop(b) {
          var i = +b.getAttribute('data-v');
          if (busy || b.classList.contains('got')) return;
          busy = true;
          var n = ++have[i], can = document.createElement('div');
          can.className = 'vs-can';
          can.innerHTML = CAN;
          b.appendChild(can);
          sound('water');
          num(n);
          prog(n, need[i]);
          speak(COUNT[n]);
          b.classList.add('wet');
          b.style.setProperty('--g', n / need[i]);
          later(0.55, function () {
            if (can.parentNode) can.parentNode.removeChild(can);
            busy = false;
            if (n < need[i]) return;
            b.classList.add('got');
            b.classList.add('grown');
            sound('grow');
            var m = mid(b);
            burst({ x: m.x, y: m.y - m.h * 0.2 }, [cols[i], '#ffd23f', '#fff'], 12);
            busy = true;
            later(0.5, function () { speak('물 ' + n + '번! 꽃잎도 ' + n + '장이에요'); });
            later(2.2, function () {
              busy = false;
              num(cal ? null : 0);
              prog(0, 0);
              if (++done < 3) { if (cal) { turn++; next(); } return; }
              game.ex = null;
              ['', ' b', ' c'].forEach(function (k, x) { add('<div class="vs-fly' + k + '">' + butterfly(['#ff8a3c', '#5c9dff', '#c06cf0'][x], ['#ffd23f', '#c9e4ff', '#ffd6f5'][x]) + '</div>'); });
              sound('magic');
              later(1.4, function () { sumStep({ op: '+', a: 3, icon: need.map(function (z, y) { return A.petalFlower(z, cols[y]); }), say: function (x) { return '꽃이 3송이 있어요. ' + x.b + '송이가 더 피면 모두 몇 송이일까요?'; } }, function () { win('꽃밭이 활짝 피었어요'); }); });
            });
          });
        }
        if (cal) next();
        else task('푯말의 숫자만큼 물을 줘요! 새싹을 톡톡 눌러 봐요');
      }
    },
    // 🏠 집: 층 숫자를 누르면 엘리베이터가 건물을 오르내린다
    home: {
      bg: bg(A.sky(735) + hills(560) + field(690) + A.tree(1150, 780, 1.1) + A.tree(690, 770, 0.8) + A.tufts([[760, 800], [940, 790]])),
      start: function () {
        // 첫 번은 숫자 찾기, 다음은 '몇 층 더 올라가면' (더하기), 마지막은 '내려가면' (빼기)
        var cal = calc(), far = Dash.numbers.stage() > 2 ? 5 : 3, who = [[A.face('rabbit'), '토끼가'], [A.face('panda'), '판다가'], [A.kid({ hair: 'pigtail', shirt: '#ff8a3c' }) + A.granny(), '가족이']], step = 0, at = 1, at0 = 1, goal = 0, by = 0, miss = false, moving = false;
        put('<div class="vs-tower"><div class="roof"></div>' + [9, 8, 7, 6, 5, 4, 3, 2, 1].map(function (n) { return '<div class="fl" data-f="' + n + '"><b>' + n + '</b><div class="room"></div><div class="well"></div></div>'; }).join('') + '<div class="lift"><div class="door l"></div><div class="door r"></div><div class="me">' + A.kid({ hair: 'short', shirt: '#3d8bff', arm: 'down' }) + '</div></div></div>' +
          '<div class="vs-pad">' + [7, 8, 9, 4, 5, 6, 1, 2, 3].map(function (n) { return '<button type="button" class="vs-key" data-v="' + n + '">' + n + '</button>'; }).join('') + '</div>');
        function floor(n) { return q('.fl[data-f="' + n + '"]'); }
        function place(n) { q('.lift').style.bottom = 'calc(' + (n - 1) + ' * var(--fh) + 3px)'; }
        place(1);
        prog(0, 3);
        hint(function () { return moving ? null : q('.vs-key[data-v="' + goal + '"]'); });
        function eq(end) { return at0 + (by > 0 ? ' + ' : ' − ') + Math.abs(by) + ' = ' + end; }
        function ask() {
          at0 = at;
          miss = false;
          all('.fl.path,.fl.on').forEach(function (n) { n.classList.remove('path', 'on'); });
          if (cal && step) {
            by = step === 1 ? 1 + rnd(Math.min(far, 9 - at)) : -(1 + rnd(Math.min(far, at - 1)));
            goal = at + by;
            num(eq('?'));
            game.ex = { op: by > 0 ? '+' : '-', a: at, b: Math.abs(by), t: at + (by > 0 ? ' + ' : ' − ') + Math.abs(by) };
            hideHelp();
            return task('지금 ' + at + '층이에요. ' + Math.abs(by) + '층 ' + (by > 0 ? '더 올라가면' : '내려가면') + ' 몇 층일까요?');
          }
          by = 0;
          do goal = 2 + rnd(cal ? 3 : 8); while (goal === at);
          num(goal);
          task((step ? '' : '엘리베이터를 타요. ') + goal + '층을 눌러 봐요');
        }
        game.tap = function (b) {
          if (moving || !b.classList.contains('vs-key')) return;
          var n = +b.getAttribute('data-v'), walk = [at];
          if (n !== goal) {
            sound('click');
            b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
            miss = true;
            game.ex = null;
            if (!by) return speak(n + '. ' + goal + '층은 어디 있을까요?');
            for (var f = at; f !== goal;) walk.push(f += by > 0 ? 1 : -1);
            walk.forEach(function (w, i) { later(0.4 + i * 0.35, function () { floor(w).classList.add('path'); }); }); // 건물에서 한 층씩 짚어 준다
            game.idle = 99; // 답이 흔들린다
            return speak('같이 세어 봐요. ' + walk.join(', ') + '. ' + goal + '층이에요');
          }
          moving = true;
          game.ex = null;
          hideHelp();
          b.classList.add('lit');
          sound('good');
          if (by) Dash.numbers.report(!miss);
          q('.lift').classList.remove('open');
          (function go() {
            if (at !== n) {
              at += n > at ? 1 : -1;
              place(at);
              return later(0.52, function () { floor(at).classList.add('path'); sound('count', { n: 1 }); go(); });
            }
            b.classList.remove('lit');
            if (by) num(eq(n));
            floor(n).classList.add('on');
            floor(n).querySelector('.room').innerHTML = who[step][0];
            q('.lift').classList.add('open');
            sound('ding');
            burst(mid(floor(n).querySelector('.room')), STAR, 10);
            speak((by ? at0 + (by > 0 ? ' 더하기 ' : ' 빼기 ') + Dash.numbers.josa(Math.abs(by), '은', '는') + ' ' + n + '! ' : n + '층! ') + who[step][1] + ' 있어요');
            prog(++step, 3);
            later(2.8, function () {
              if (step === who.length) return win('집에 잘 도착했어요');
              q('.lift').classList.remove('open');
              later(0.5, function () { moving = false; ask(); });
            });
          })();
        };
        ask();
      }
    },
    // 🛒 마트: 장보기 쪽지의 숫자만큼 담기
    mart: {
      bg: bg(rect(0, 0, 1200, 834, '#fdf3e2') + rect(0, 0, 1200, 74, '#f2e2c6') + [150, 450, 750, 1050].map(function (x) { return P('M' + (x - 34) + ' 60H' + (x + 34) + 'L' + (x + 20) + ' 34H' + (x - 20) + 'Z', '#5f6b77') + E(x, 64, 40, 9, '#fff6c2') + P('M' + (x - 40) + ' 66L' + (x - 130) + ' 300H' + (x + 130) + 'L' + (x + 40) + ' 66Z', 'rgba(255,248,205,0.35)'); }).join('') +
        [116, 232].map(function (y, r) { var o = rect(40, y + 92, 1120, 16, '#c98f55', 5) + rect(40, y + 104, 1120, 8, '#a8713f', 4); for (var i = 0; i < 19; i++) { var x = 58 + i * 58, k = (i * 7 + r * 3) % 5, c = ['#ff6b6b', '#ffd23f', '#5cb8ff', '#6cc870', '#b58cff', '#ff9f5e'][(i + r * 2) % 6]; o += k === 0 ? rect(x, y + 34, 38, 58, c, 6) + rect(x + 6, y + 50, 26, 18, '#fff', 4) : k === 1 ? rect(x + 6, y + 44, 28, 48, c, 9) + rect(x + 13, y + 30, 14, 16, '#fff', 4) : k === 2 ? rect(x + 2, y + 56, 36, 36, c, 5) + E(x + 20, y + 56, 18, 6, '#fff') : k === 3 ? P('M' + (x + 4) + ' ' + (y + 92) + 'V' + (y + 50) + 'L' + (x + 20) + ' ' + (y + 36) + 'L' + (x + 36) + ' ' + (y + 50) + 'V' + (y + 92) + 'Z', c) + C(x + 20, y + 68, 9, '#fff') : rect(x + 2, y + 40, 36, 52, c, 18) + rect(x + 2, y + 58, 36, 12, 'rgba(255,255,255,0.8)'); } return o; }).join('') +
        P('M0 470H1200V834H0Z', '#e9d2ab') + [0, 1, 2, 3, 4, 5, 6].map(function (i) { return L('M' + (600 + (i - 3) * 120) + ' 470L' + (600 + (i - 3) * 330) + ' 834', '#d9bd90', 4); }).join('') + L('M0 530H1200M0 620H1200M0 750H1200', '#d9bd90', 4) + rect(0, 462, 1200, 12, '#c9a26a')),
      start: function () {
        var kinds = shuffle(FRUITS).slice(0, 3), order = shuffle(kinds), cal = calc(), cp = Dash.numbers.cap(), counts = shuffle(cp <= 5 ? [2, 3, 4, 5] : cp <= 10 ? [3, 4, 5, 6] : [4, 5, 6, 7]).slice(0, 3), exs = counts.map(function (n) { return Dash.numbers.expr(n); }), first = true, step = 0, got = 0, total = 0, wait = false, name = A.FOOD_NAME;
        put('<div class="vs-order">' + order.map(function (k, i) { return '<div><b>' + exs[i].t + '</b>' + A.food(k) + '<u></u></div>'; }).join('') + '</div>' +
          '<button type="button" class="vs-cart">' + A.svg(300, 260, A.shadow(160, 246, 110) + L('M8 26H44L84 170H250', '#6b7a8c', 11) + P('M52 58H282L254 156H80Z', 'rgba(205,220,235,0.55)', 'stroke="#8fa2b5" stroke-width="5"')) + '<div class="pile"></div>' + A.svg(300, 260, L('M60 84H274M67 110H267M74 134H260M96 58L108 156M140 58L146 156M186 58V156M230 58L220 156', '#8fa2b5', 5) + L('M52 58H282', '#e8483f', 12) + L('M8 26H40', '#e8483f', 15) + L('M84 170Q70 200 96 206H252', '#6b7a8c', 9) + C(108, 228, 17, '#39424d') + C(108, 228, 7, '#cfd8e2') + C(236, 228, 17, '#39424d') + C(236, 228, 7, '#cfd8e2'), 'art front') + '</button>' +
          kinds.map(function (k, i) { return item(20 + i * 30, 86, '<div class="crate"><em>' + A.food(k) + A.food(k) + A.food(k) + '</em>' + CRATE + '</div>', 'box', i); }).join(''));
        if (cal) add(item(91, 47, OK, 'ok', 'ok'));
        q('.vs-order').classList.toggle('calc', cal);
        hint(function () { return wait ? null : cal && got === counts[step] ? q('[data-v="ok"]') : cal && got > counts[step] ? q('.vs-cart') : q('.vs-item[data-v="' + kinds.indexOf(order[step]) + '"]'); });
        function ask() {
          got = 0;
          first = true;
          game.ex = exs[step];
          hideHelp();
          all('.vs-order > div').forEach(function (d, i) { d.className = i < step ? 'ok' : i === step ? 'now' : ''; });
          num(0);
          if (cal) prog(step, 3); else prog(0, counts[step]);
          task(name[order[step]] + ' ' + (cal ? exs[step].say + '. 답만큼 담고 초록 버튼을 눌러요' : counts[step] + '개를 담아 봐요'));
        }
        game.tap = function (b) {
          if (wait) return;
          if (b.classList.contains('vs-cart')) { // 하나 빼기
            if (!cal || !got) return;
            var ps = all('.pile i');
            if (ps.length < total) return;
            ps[ps.length - 1].parentNode.removeChild(ps[ps.length - 1]);
            total--;
            num(--got);
            sound('click');
            return speak(got ? '하나 빼서 ' + got + '개' : '하나도 없어요');
          }
          if (b.getAttribute('data-v') === 'ok') {
            if (all('.pile i').length < total) return;
            if (got !== counts[step]) {
              no(b);
              first = false;
              return retry('지금 ' + got + '개예요. ' + (got < counts[step] ? (counts[step] - got) + '개 더 담아 봐요' : (got - counts[step]) + '개 많아요. 수레를 눌러서 빼 봐요'));
            }
            wait = true;
            report(first);
            speak('맞아요! ' + exs[step].eq + ' ' + got);
            sound('good');
            hideHelp();
            return next(1.9);
          }
          var k = kinds[+b.getAttribute('data-v')];
          if (k !== order[step]) {
            sound('click');
            b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
            return speak('그건 ' + name[k] + '. ' + josa(name[order[step]], '을', '를') + ' 담아 봐요');
          }
          var n = ++got, last = !cal && n === counts[step], at = total++, pile = q('.pile'), r = pile.getBoundingClientRect(), row = Math.floor(at / 6), col = at % 6;
          if (cal && got > 12) { got--; total--; return speak('수레가 꽉 찼어요'); }
          var x = 10 + col * 16 + (row % 2 ? 6 : 0), y = 12 + row * 24;
          if (last) wait = true;
          b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop');
          sound('boing');
          fly(b.querySelector('.crate em svg'), { x: r.left + r.width * x / 100, y: r.bottom - r.height * y / 100 }, { sec: 0.62, lift: 210, scale: 0.72, spin: 300 }, function () {
            pile.insertAdjacentHTML('beforeend', '<i style="left:' + x + '%;bottom:' + (y - 12) + '%">' + A.food(k) + '</i>');
            var cart = q('.vs-cart'); cart.classList.remove('bump'); void cart.offsetWidth; cart.classList.add('bump');
            num(n);
            if (!cal) prog(n, counts[step]);
            sound('beep');
            speak(COUNT[n]);
            if (last) next(1.2);
          });
        };
        function next(sec) {
            later(sec, function () {
              step++;
              if (step < 3) { sound('good'); wait = false; return ask(); }
              game.ex = null;
              all('.vs-order > div').forEach(function (d) { d.className = 'ok'; });
              sound('magic');
              // 앞의 두 가지를 더하면 모두 몇 개? → 영수증에 쓴다
              var mix = [];
              for (var y = 0; y < counts[0] + counts[1]; y++) mix.push(A.food(order[y < counts[0] ? 0 : 1]));
              later(0.8, function () {
                sumStep({ op: '+', a: counts[0], b: counts[1], icon: mix, say: function (z) { return name[order[0]] + ' ' + z.a + '개랑 ' + name[order[1]] + ' ' + z.b + '개. 모두 몇 개일까요?'; } }, function (z) {
                  if (!z || z.ans > 9) return win('장보기를 다 했어요');
                  writeStep(z.ans, '영수증에 ' + Dash.numbers.josa(z.ans, '을', '를') + ' 써 줄까요?', function () { win('장보기를 다 했어요'); });
                });
              });
            });
        }
        ask();
      }
    },
    // 👵 할머니 댁: 사과를 따면 바구니로 통통 떨어진다
    grandma: {
      bg: bg(A.sky(900) + hills(440) + field(580) +
        '<g>' + A.shadow(1010, 640, 160) + rect(890, 470, 240, 168, 'url(#va-wall)', 5) + P('M858 486L1010 372L1162 486L1140 506H880Z', '#4a86cf') + P('M858 486L1010 372V400L890 494Z', '#6aa3e6') + rect(1064, 384, 28, 50, '#b5603c', 4) + '<g class="smoke">' + C(1078, 366, 13, 'rgba(255,255,255,0.85)') + C(1092, 344, 17, 'rgba(255,255,255,0.65)') + C(1080, 318, 21, 'rgba(255,255,255,0.4)') + '</g>' + rect(976, 548, 62, 90, '#a3673a', 8) + C(1028, 596, 5, '#ffd23f') + rect(912, 520, 46, 46, '#9fdcff', 6, 'stroke="#fff" stroke-width="7"') + rect(1058, 520, 46, 46, '#9fdcff', 6, 'stroke="#fff" stroke-width="7"') + '</g>' + fence(604, 760, 900) +
        A.shadow(500, 706, 210) + P('M456 710Q478 560 466 420H540Q528 560 556 710Q506 690 456 710Z', '#8a5a34') + P('M510 698Q518 560 512 420H540Q528 560 556 710Q532 700 510 698Z', '#6e4526') + '<g class="sway">' + [[330, 330, 118], [670, 320, 122], [410, 200, 126], [600, 190, 130], [500, 130, 110], [500, 320, 150]].map(function (t, i) { return C(t[0], t[1], t[2], ['#4aa24a', '#3f9443', '#58b554', '#4aa24a', '#66bf5c', '#52ad50'][i]); }).join('') + [[380, 150, 30], [560, 90, 34], [280, 290, 26], [690, 250, 30], [450, 250, 34]].map(function (t) { return C(t[0], t[1], t[2], '#7ccb68', 'opacity="0.75"'); }).join('') + '</g>' + A.tufts([[150, 720], [720, 760], [60, 640], [840, 790]]) + A.myCar(120, 690, 46)),
      start: function () {
        // 2단계부터: "2 + 3 개 따 줄래?" → 할머니께 몇 개 드리고 남은 수 (빼기)
        // 1단계: "3개 따 줄래?" → "2개 더!" → 모두 몇 개? (3 + 2)
        var c = Dash.numbers.cap(), cal = calc(), first = true, a = cal ? (c <= 5 ? 4 + rnd(2) : c <= 10 ? 5 + rnd(4) : 7 + rnd(4)) : 3 + rnd(2), more = c <= 5 ? 1 + rnd(2) : 2 + rnd(3), want = a, got = 0, total = 0, part = 0, wait = false;
        put('<button type="button" class="vs-basket">' + A.svg(240, 190, A.shadow(120, 178, 96) + L('M40 70Q120 -44 200 70', '#a8713f', 13) + E(120, 76, 96, 26, '#7a4a26')) + '<div class="pile"></div>' + A.svg(240, 190, P('M22 80Q120 116 218 80L196 168Q120 190 44 168Z', '#d99a55') + L('M30 104Q120 138 210 104M37 130Q120 162 203 130M44 154Q120 182 196 154', '#b5773c', 6) + L('M64 96L76 172M120 104V180M176 96L164 172', '#b5773c', 5) + L('M22 80Q120 116 218 80', '#e8b272', 13), 'art front') + '</button>' +
          '<div class="vs-gran">' + A.granny() + '<div class="vs-ask"><b></b>' + A.food('apple') + '</div></div>' +
          [[25, 38], [35, 21], [33, 49], [44, 34], [53, 13], [55, 46], [60, 28], [43, 12], [64, 43], [27, 26]].map(function (p, i) { return item(p[0], p[1], A.food('apple'), 'apple', i); }).join('') + (cal ? item(91, 34, OK, 'ok', 'ok') : ''));
        function ask() {
          q('.vs-ask b').textContent = cal ? goal(want).t : (part ? '+' : '') + want;
          var bb = q('.vs-ask'); bb.classList.remove('pop'); void bb.offsetWidth; bb.classList.add('pop');
          got = 0;
          num(0);
          prog(0, cal ? 0 : want);
          if (cal) return task('할머니가 사과를 ' + game.ex.say + '개 달래요. 답만큼 따고 초록 버튼을 눌러요');
          task(part ? '고마워요! ' + want + '개만 더 따 줄래요?' : '할머니가 사과 ' + want + '개를 달래요. 세면서 따 봐요');
        }
        hint(function () { return wait ? null : cal && got === want ? q('[data-v="ok"]') : cal && got > want ? q('.vs-basket') : q('.apple:not(.got)'); });
        game.tap = function (b) {
          if (wait || b.classList.contains('got')) return;
          if (b.classList.contains('vs-basket')) { // 하나를 나무에 돌려준다
            var ps = all('.vs-basket .pile i'), off = all('.apple.got');
            if (!cal || !got || ps.length < total) return;
            ps[ps.length - 1].parentNode.removeChild(ps[ps.length - 1]);
            off[off.length - 1].classList.remove('got', 'off');
            total--;
            num(--got);
            sound('click');
            return speak(got ? '하나 빼서 ' + got + '개' : '하나도 없어요');
          }
          if (b.getAttribute('data-v') === 'ok') {
            if (all('.vs-basket .pile i').length < total) return;
            if (got !== want) {
              no(b);
              first = false;
              return retry('지금 ' + got + '개예요. ' + (got < want ? (want - got) + '개 더 따 봐요' : (got - want) + '개 많아요. 바구니를 눌러서 빼 봐요'));
            }
            wait = true;
            report(first);
            sound('good');
            speak('맞아요! ' + game.ex.eq + ' ' + got);
            game.ex = null;
            hideHelp();
            q('.vs-gran').classList.add('happy');
            return later(2.2, function () {
              sumStep({ op: '-', a: want, icon: A.food('apple'), say: function (z) { return '사과 ' + z.a + '개 중에 ' + z.b + '개를 할머니께 드리면 몇 개 남을까요?'; } }, function () { win('할머니가 고맙대요'); });
            });
          }
          var n = ++got, k = total++, last = !cal && n === want, pile = q('.vs-basket .pile'), r = pile.getBoundingClientRect(), row = Math.floor(k / 4), x = 12 + k % 4 * 24 + (row % 2 ? 9 : 0), y = 16 + row * 30;
          wait = last;
          b.classList.add('got');
          sound('pop-balloon', { n: n });
          speak(COUNT[n]);
          num(n);
          if (!cal) prog(n, want);
          b.classList.add('off');
          fly(b, { x: r.left + r.width * x / 100, y: r.bottom - r.height * y / 100 }, { sec: 0.65, lift: 30, scale: 0.9, spin: 200 }, function () {
            pile.insertAdjacentHTML('beforeend', '<i style="left:' + x + '%;bottom:' + (y - 16) + '%">' + A.food('apple') + '</i>');
            sound('thud');
            var bk = q('.vs-basket'); bk.classList.remove('bump'); void bk.offsetWidth; bk.classList.add('bump');
            if (!last) return;
            later(0.9, function () {
              sound('good');
              if (!part) { part = 1; want = more; wait = false; return ask(); }
              q('.vs-gran').classList.add('happy');
              later(0.8, function () {
                sumStep({ op: '+', a: a, b: more, icon: A.food('apple'), say: function (z) { return '처음에 ' + z.a + '개, 더 딴 게 ' + z.b + '개. 모두 몇 개일까요?'; } }, function () { win('할머니가 고맙대요'); });
              });
            });
          });
        };
        ask();
      }
    },
    // 🏖️ 바다: 삽으로 모래를 파면 바다 친구가 나온다
    sea: {
      bg: bg(A.sky() + P('M0 330Q90 270 190 300T360 330Z', '#7fb98f') + rect(0, 326, 1200, 220, 'url(#va-sea)') + '<g class="waves">' + L('M100 380q22 -12 44 0t44 0M430 410q22 -12 44 0t44 0M820 372q22 -12 44 0t44 0M1040 424q22 -12 44 0t44 0M640 366q22 -12 44 0t44 0', '#c9efff', 5) + '</g><g class="boat">' + P('M700 330L752 216L758 330Z', '#fff') + P('M766 330L770 240L812 330Z', '#ffe3e8') + L('M762 206V340', '#8a5a34', 6) + P('M676 340H836L808 374H704Z', '#f0553f') + P('M682 348H830L826 356H686Z', '#fff') + '</g>' +
        '<g class="surf">' + P('M-60 486Q40 452 140 486T340 486T540 486T740 486T940 486T1140 486T1340 486V834H-60Z', '#bfeaff') + '</g><g class="surf s2">' + P('M-60 500Q40 470 140 500T340 500T540 500T740 500T940 500T1140 500T1340 500V834H-60Z', '#fff') + '</g>' + P('M-60 520Q40 492 140 520T340 520T540 520T740 520T940 520T1140 520T1340 520V834H-60Z', 'url(#va-sand)') +
        L('M180 620h0M420 690h0M760 640h0M980 720h0M560 780h0M90 760h0M1120 640h0M300 800h0M860 800h0', '#d9a962', 9) +
        '<g>' + A.shadow(1080, 640, 120) + L('M1070 640L1040 440', '#fff', 11) + P('M900 470Q930 350 1040 350Q1160 352 1176 474Q1130 440 1090 470Q1050 432 1000 470Q950 440 900 470Z', '#ff5a5f') + P('M1000 470Q990 390 1040 350Q1094 390 1090 470Q1050 432 1000 470Z', '#fff') + '</g><g>' + A.shadow(120, 640, 90) + rect(50, 560, 140, 80, '#eabb6e', 4) + rect(34, 520, 44, 120, '#f2c97f', 4) + rect(162, 520, 44, 120, '#f2c97f', 4) + P('M28 522L56 474L84 522ZM156 522L184 474L212 522Z', '#e0a552') + P('M100 640V602Q120 574 140 602V640Z', '#b5813f') + L('M184 474V444', '#8a5a34', 5) + '<g class="flag" style="transform-origin:184px 450px">' + P('M186 444L222 456L186 468Z', '#ff5a7a') + '</g></g>'),
      start: function () {
        // 푯말의 점을 세어서 부르는 숫자와 짝 맞추기
        var c = Dash.numbers.cap(), pool = c <= 5 ? [1, 2, 3, 4, 5] : c <= 10 ? [4, 5, 6, 7, 8, 9] : [7, 8, 9, 10, 11, 12], nums = shuffle(pool).slice(0, 5), order = shuffle(nums).slice(0, 4), step = 0, wait = false, first = true, cal = calc();
        var ids = shuffle(['shell', 'crab', 'star', 'octopus', 'turtle']);
        var mound = A.svg(200, 130, '<g class="heap">' + A.shadow(100, 118, 92) + P('M8 116Q26 40 78 30Q100 14 128 30Q176 44 192 116Q100 134 8 116Z', '#f0c98a') + P('M8 116Q26 40 78 30Q60 70 72 122Q36 124 8 116Z', '#f8dba6') + L('M36 96h0M160 92h0M70 106h0M136 108h0', '#cf9a52', 8) + '</g><g class="hole">' + E(100, 104, 80, 22, '#cf9a52') + E(100, 106, 62, 14, '#a8763c') + '</g>');
        function board(n) { // 다섯 개씩 한 줄: 5 와 몇 개인지 한눈에
          var o = '', rows = Math.ceil(n / 5), h = 34 + rows * 26;
          for (var i = 0; i < n; i++) o += C(31 + i % 5 * 26, 30 + Math.floor(i / 5) * 26, 10, i < 5 ? '#ff5a6e' : i < 10 ? '#3d8bff' : '#2fbf71');
          return A.svg(166, 128, L('M83 ' + (h - 4) + 'V126', '#a8713f', 11) + rect(5, 5, 156, h, '#fff8e6', 14, 'stroke="#c98f55" stroke-width="7"') + o, 'art dots');
        }
        put([[14, 78], [32, 88], [50, 76], [68, 88], [86, 78]].map(function (p, i) { return item(p[0], p[1], mound + '<div class="found">' + A.sea(ids[i]) + '</div><div class="board">' + board(nums[i]) + '</div>', 'mound', nums[i]); }).join(''));
        function ask() { var x = goal(order[step]); num(x.t); prog(step, 4); task((step ? '이번엔 ' : '모래 속에 바다 친구가 숨어 있어요! ') + (cal ? x.say + '. 답만큼 점이 있는 곳을 파 봐요' : '점이 ' + order[step] + '개인 곳을 파 봐요')); }
        hint(function () { return wait ? null : q('.vs-item[data-v="' + order[step] + '"]'); });
        game.tap = function (b) {
          var n = +b.getAttribute('data-v');
          if (wait || b.classList.contains('got')) return;
          if (n !== order[step]) { no(b); first = false; return retry('여기는 점이 ' + n + '개. ' + order[step] + '개를 찾아봐요'); }
          wait = true;
          b.classList.add('got');
          b.insertAdjacentHTML('beforeend', '<div class="vs-dig">' + SPADE + '</div>');
          sound('dig');
          speak(cal ? '맞아요! ' + game.ex.eq + ' ' + n : '맞아요, ' + n + '개!');
          hideHelp();
          report(first);
          first = true;
          later(0.55, function () { b.classList.add('open'); burst(mid(b), ['#f0c98a', '#e0b06a', '#fff2cf'], 14); sound('boing'); prog(step + 1, 4); });
          later(2, function () {
            if (++step < 4) { wait = false; return ask(); }
            all('.open .found').forEach(function (x) { x.classList.add('dance'); });
            sound('magic');
            later(1.3, function () { win('점과 숫자의 짝을 모두 찾았어요'); });
          });
        };
        ask();
      }
    },
    // 🦁 동물원: 좋아하는 먹이 주기
    zoo: {
      bg: bg(A.sky() + hills(380) + field(520) + A.tree(120, 590, 1.3) + A.tree(1090, 590, 1.35) + A.tree(320, 540, 0.75) + A.tree(890, 540, 0.7) + E(1010, 640, 130, 26, '#7fd0f2') + E(1010, 636, 116, 20, '#a9e3fa') + A.tufts([[260, 640], [840, 660], [700, 600]])),
      start: function () {
        // 숫자만큼 그릇에 담아 주기. 셋째 동물은 그릇에 몇 개가 이미 있다: 몇 개 더? (더하기의 시작)
        var list = shuffle(ANIMALS).slice(0, 3), c = Dash.numbers.cap(), cal = calc(), x = null, step = 0, want = 0, have = 0, pre = 0, wait = false, first = true, rail = '';
        for (var i = 0; i < 15; i++) rail += P('M' + (i * 84 + 4) + ' 150V24L' + (i * 84 + 20) + ' 6L' + (i * 84 + 36) + ' 24V150Z', '#c98f55') + P('M' + (i * 84 + 24) + ' 150V11L' + (i * 84 + 36) + ' 24V150Z', '#a8713f');
        function art() { return A.food(A.BEASTS[list[step]][1]); }
        function plate() { // 다섯 개씩 한 줄
          var o = '';
          for (var i = 0; i < have; i++) o += '<button type="button" class="bit' + (i < pre ? ' pre' : '') + '" data-v="bit">' + art() + '</button>';
          q('.vs-plate .bits').innerHTML = o;
          q('.vs-plate b').textContent = have;
          q('.vs-plate').classList.toggle('full', !cal && have === want);
        }
        function ask() {
          var info = A.BEASTS[list[step]], word = A.FOOD_NAME[info[1]];
          want = c <= 5 ? 3 + rnd(3) : c <= 10 ? 4 + rnd(5) : 6 + rnd(5);
          pre = step === 2 && want > 2 ? 1 + rnd(Math.min(4, want - 2)) : 0;
          have = pre;
          first = true;
          x = goal(want);
          if (pre) x = game.ex = { t: want, say: want + '개' };
          put('<div class="vs-animal"><div class="who">' + A.beast(list[step]) + '</div><i' + (x.op ? ' class="calc"' : '') + '><b>' + x.t + '</b>' + art() + '</i></div><div class="vs-rail"><svg viewBox="0 0 1220 156" preserveAspectRatio="none">' + rect(0, 44, 1220, 20, '#b97f48') + rect(0, 98, 1220, 20, '#b97f48') + rail + '</svg></div>' +
            '<div class="vs-plate"><div class="bits"></div><b></b></div>' + item(13, 85, '<div class="crate"><em>' + art() + art() + art() + '</em>' + CRATE + '</div>', 'box', 'add') + item(88, 85, OK, 'ok', 'ok'));
          plate();
          prog(step, 3);
          sound('boing');
          task(pre ? info[0] + ' 그릇에 벌써 ' + pre + '개 있어요. 모두 ' + want + '개가 되게 더 담아 줘요' : cal ? info[0] + '에게 ' + word + ' ' + x.say + '개를 줘요! 답만큼 담고 초록 버튼을 눌러요' : info[0] + '에게 ' + word + ' ' + want + '개를 줘요! 세면서 담고 초록 버튼을 눌러요');
        }
        hint(function () { return wait ? null : have < want ? q('[data-v="add"]') : have > want ? q('.bit:last-child') : q('[data-v="ok"]'); });
        game.tap = function (b) {
          if (wait) return;
          var v = b.getAttribute('data-v'), who = q('.vs-animal');
          if (v === 'add') {
            if (have >= 15) return;
            var r = q('.vs-plate .bits').getBoundingClientRect();
            wait = true;
            b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop');
            return fly(b.querySelector('.crate em svg'), { x: r.left + r.width / 2, y: r.top + r.height / 2 }, { sec: 0.3, lift: 90, scale: 0.8, spin: 90 }, function () {
              have++;
              wait = false;
              plate();
              sound('pop-balloon', { n: have });
              speak(COUNT[have] || String(have));
            });
          }
          if (v === 'bit') { have--; pre = Math.min(pre, have); plate(); sound('click'); return speak(have ? '하나 빼서 ' + have + '개' : '빈 그릇'); }
          if (v !== 'ok') return;
          if (have !== want) {
            no(b);
            first = false;
            who.classList.remove('nope'); void who.offsetWidth; who.classList.add('nope');
            return retry(have < want ? '지금 ' + have + '개예요. ' + (want - have) + '개 더 담아 줘요' : '지금 ' + have + '개예요. ' + (have - want) + '개 많아요. 그릇을 눌러서 빼 봐요');
          }
          wait = true;
          report(first);
          b.classList.add('hop');
          hideHelp();
          var head = mid(q('.vs-animal .hd')), n = have, k = 0;
          speak(pre ? pre + ' 더하기 ' + Dash.numbers.josa(want - pre, '은', '는') + ' ' + want + '!' : x.op ? '맞아요! ' + x.eq + ' ' + want : '딱 ' + want + '개!');
          game.ex = null;
          who.classList.add('ready');
          (function eat() { // 하나씩 냠냠 (줄어드는 수가 보인다)
            var bit = q('.bit:last-child');
            if (!bit) {
              who.classList.remove('ready');
              who.classList.add('yum');
              sound('munch');
              q('.vs-animal i').className = 'love';
              q('.vs-animal i').innerHTML = HEART;
              burst({ x: head.x, y: head.y }, ['#ff5a7a', '#ff9ec4', '#ffd23f'], 12);
              speak('냠냠! 배불러요');
              return later(2.1, function () {
                prog(step + 1, 3);
                if (++step === 3) return win('숫자만큼 딱 맞게 먹이를 줬어요');
                wait = false;
                ask();
              });
            }
            fly(bit, { x: head.x, y: head.y + head.h * 0.22 }, { sec: 0.32, lift: 60, scale: 0.45, spin: 120 }, function () { if (k++ % 2 === 0) sound('munch'); });
            bit.parentNode.removeChild(bit);
            q('.vs-plate b').textContent = --n;
            later(0.26, eat);
          })();
        };
        ask();
      }
    },
    // 🎡 놀이공원: 1번부터 6번 칸까지 태우고 대관람차 출발
    amuse: {
      bg: bg(A.sky(330) + hills(470) + field(640) + tent(150, 700, 1.35, '#ff5a6e') + tent(1050, 706, 1.3, '#4a9be0') + A.tree(330, 660, 0.7) + A.tree(880, 660, 0.7) + L('M0 96Q150 170 300 104T600 104T900 104T1200 96', '#8a5a34', 4) + [30, 90, 150, 210, 270, 330, 390, 450, 510, 570, 630, 690, 750, 810, 870, 930, 990, 1050, 1110, 1170].map(function (x, i) { var y = 104 + Math.abs(Math.sin((x - 0) / 300 * Math.PI)) * 34; return P('M' + (x - 17) + ' ' + y + 'H' + (x + 17) + 'L' + x + ' ' + (y + 34) + 'Z', ['#ff5a6e', '#ffd23f', '#5cb8ff', '#7be07b'][i % 4]); }).join('') + P('M420 834Q600 700 780 834Z', '#ecd9b4') + A.tufts([[240, 760], [960, 770]]) + A.myCar(200, 806, 46)),
      start: function () {
        var by = [1, 2, 5][Dash.numbers.stage() - 1], seq = [1, 2, 3, 4, 5, 6].map(function (n) { return n * by; }), spot = shuffle([0, 1, 2, 3, 4, 5]), first = true, ids = shuffle(ANIMALS).slice(0, 6), riders = ids.map(A.face), next = 1, cab = '', rim = '', colors = ['#ff5a6e', '#ff9f2e', '#3fbf6e', '#3d8bff', '#a45cff', '#ff7aa8'];
        for (var i = 0; i < 6; i++) {
          var a = (i * 60 - 90) * Math.PI / 180, x = 50 + Math.cos(a) * 38, y = 50 + Math.sin(a) * 38;
          rim += L('M50 50L' + x.toFixed(1) + ' ' + y.toFixed(1), '#e9eef4', 1.9);
          cab += '<button type="button" class="vs-cabin" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%" data-v="' + seq[by === 1 ? i : spot[i]] + '">' + A.svg(120, 130, L('M60 0V16', '#7d8896', 7) + P('M8 42Q12 14 60 12Q108 14 112 42Z', colors[i], 'style="filter:brightness(0.86)"') + rect(12, 40, 96, 82, colors[i], 20) + rect(23, 48, 74, 50, '#fff8e6', 13) + rect(12, 104, 96, 8, 'rgba(0,0,0,0.12)') + C(60, 8, 7, '#ffd23f')) + '<span>' + seq[by === 1 ? i : spot[i]] + '</span></button>';
        }
        for (var k = 0; k < 36; k++) { var t = k * Math.PI / 18; rim += C((50 + Math.cos(t) * 38).toFixed(2), (50 + Math.sin(t) * 38).toFixed(2), 1.05, k % 2 ? '#fff6b0' : '#ffd23f', 'class="bulb' + (k % 2 ? ' o' : '') + '"'); }
        put('<svg class="vs-legs" viewBox="0 0 100 108">' + L('M50 48L24 104M50 48L76 104', '#5f7aa8', 4.4) + L('M50 48L24 104M50 48L76 104', '#7c98c8', 2) + L('M35 82H65', '#5f7aa8', 3) + rect(14, 102, 72, 6, '#c98f55', 2) + '</svg><div class="vs-wheel"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="none" stroke="#8fa9d4" stroke-width="2.6"/><circle cx="50" cy="50" r="24" fill="none" stroke="#e9eef4" stroke-width="1.6"/>' + rim + C(50, 50, 6.4, '#ff5a6e') + C(50, 50, 3.4, '#ffd23f') + '</svg>' + cab + '</div>');
        function show() { num(seq.slice(Math.max(0, next - 4), next - 1).join(' ') + (next <= 6 ? (next > 1 ? ' ' : '') + '?' : '')); prog(next - 1, 6); }
        show();
        hint(function () { return next <= 6 ? q('.vs-cabin[data-v="' + seq[next - 1] + '"]') : null; });
        game.tap = function (b) {
          var n = +b.getAttribute('data-v');
          if (next > 6 || b.classList.contains('got')) return;
          if (n !== seq[next - 1]) { no(b); first = false; return speak(n + '. ' + (next > 1 ? seq[next - 2] + ' 다음에 ' + (by > 1 ? by + '를 더하면 몇일까요?' : '오는 숫자는 몇일까요?') : seq[0] + '부터 찾아봐요')); }
          b.classList.add('got');
          b.lastChild.innerHTML = riders[next - 1];
          sound('pop-balloon', { n: next });
          burst(mid(b), STAR, 10);
          next++;
          show();
          if (next <= 6) return speak(n + '번 칸에 ' + josa(A.BEASTS[ids[next - 2]][0], '이', '가') + ' 탔어요. 다음은?');
          report(first);
          speak('모두 탔어요. 대관람차 출발!');
          later(0.7, function () { q('.vs-wheel').classList.add('spin'); sound('ferris'); });
          [1.4, 2.3, 3.2, 4.1].forEach(function (s) { later(s, function () { burst({ x: innerWidth * (0.15 + Math.random() * 0.7), y: innerHeight * (0.12 + Math.random() * 0.25) }, STAR, 18); sound('pop'); }); });
          later(5.6, function () {
            sumStep({ op: '-', a: 6, icon: riders, say: function (x) { return '친구 6명이 탔어요. ' + x.b + '명이 내리면 몇 명 남을까요?'; } }, function () { win('대관람차가 빙글빙글 돌았어요'); });
          });
        };
        task(by === 1 ? '친구들을 대관람차에 태워요! 1번 칸부터 순서대로 눌러 봐요' : seq.slice(0, 3).join(', ') + '! ' + COUNT[by] + '씩 뛰어 세면서 태워 봐요');
      }
    },
    // ✈️ 공항: 꾹 눌러 속도 바늘이 300 이 되면 비행기가 날아오른다
    airport: {
      bg: bg(A.sky(900)),
      start: function () {
        var ticks = '';
        for (var i = 0; i <= 12; i++) { var a = (-120 + i * 20) * Math.PI / 180, r = i % 4 ? 80 : 74; ticks += L('M' + (100 + Math.sin(a) * 88).toFixed(1) + ' ' + (100 - Math.cos(a) * 88).toFixed(1) + 'L' + (100 + Math.sin(a) * r).toFixed(1) + ' ' + (100 - Math.cos(a) * r).toFixed(1), i > 10 ? '#39d353' : '#fff', i % 4 ? 3 : 5.4); if (i % 4 === 0) ticks += '<text x="' + (100 + Math.sin(a) * 56).toFixed(1) + '" y="' + (107 - Math.cos(a) * 56).toFixed(1) + '" text-anchor="middle" font-size="21" font-weight="900" fill="#fff">' + i * 25 + '</text>'; }
        var far = hills(420) + [0, 1].map(function (k) { var o = k * 1500; return rect(o + 120, 360, 470, 130, '#eaf1f7', 14) + rect(o + 120, 360, 470, 20, '#c9d8e6', 10) + [0, 1, 2, 3, 4, 5, 6, 7].map(function (n) { return rect(o + 140 + n * 55, 396, 44, 46, '#8fd0f5', 5) + P('M' + (o + 140 + n * 55) + ' 442L' + (o + 170 + n * 55) + ' 396H' + (o + 184 + n * 55) + 'V400L' + (o + 156 + n * 55) + ' 442Z', 'rgba(255,255,255,0.5)'); }).join('') + rect(o + 700, 250, 44, 240, '#d5dfe9', 4) + P('M' + (o + 672) + ' 256L' + (o + 688) + ' 196H' + (o + 756) + 'L' + (o + 772) + ' 256Z', '#7cc4ee') + rect(o + 684, 184, 76, 14, '#5f7aa8', 6) + L('M' + (o + 722) + ' 184V152', '#5f7aa8', 5) + C(o + 722, 148, 7, '#ff4b4b') + A.tree(o + 900, 500, 0.6) + A.tree(o + 1050, 500, 0.75) + A.tree(o + 1240, 500, 0.55); }).join('');
        put('<svg class="vs-lay sky2" viewBox="0 0 1200 834" preserveAspectRatio="xMidYMax slice">' + A.cloud(200, -190, 1.3) + A.cloud(900, -90, 1.1, true) + A.cloud(560, -330, 1.5) + '</svg><div class="ground"><svg class="far" viewBox="0 0 2400 834" preserveAspectRatio="xMinYMax slice">' + far + '</svg><div class="grass"></div><div class="runway"><i></i></div><div class="grass near"></div></div>' +
          '<div class="vs-plane">' + A.svg(420, 200, '<g class="jetfire">' + P('M128 138Q88 146 60 138Q88 130 128 130Z', '#ffd23f') + P('M128 136Q104 141 88 137Q104 132 128 132Z', '#fff') + '</g>' + P('M40 84L16 14Q14 8 22 8H56Q62 8 66 14L112 78Z', '#3d8bff') + P('M40 84L16 14Q14 8 22 8H34L70 82Z', '#6aa8ff') + P('M20 92Q26 66 86 64H312Q392 70 408 108Q396 136 322 138H96Q40 136 20 92Z', '#fff', 'stroke="#c9d3de" stroke-width="3"') + P('M20 92Q26 104 60 112Q230 128 406 114Q392 136 322 138H96Q40 136 20 92Z', '#dfe7ef') + P('M330 74Q376 82 392 100H344Q334 92 330 74Z', '#2c4a66') + P('M338 78Q360 84 372 92H352Q342 88 338 78Z', '#7cc4ee') + [140, 170, 200, 230, 260, 290].map(function (x) { return rect(x, 82, 17, 22, '#4fb5ff', 7) + rect(x + 3, 85, 5, 9, '#c9ecff', 2.5); }).join('') + '<g class="gear">' + L('M176 138V160M322 136V160', '#7d8896', 7) + C(166, 168, 12, '#2b3139') + C(188, 168, 12, '#2b3139') + C(322, 168, 11, '#2b3139') + C(166, 168, 4.5, '#cfd8e2') + C(188, 168, 4.5, '#cfd8e2') + C(322, 168, 4, '#cfd8e2') + '</g>' + rect(126, 124, 62, 26, '#e8edf3', 13, 'stroke="#c9d3de" stroke-width="3"') + E(184, 137, 7, 12, '#5f6b77') + P('M168 112H262L160 184Q152 190 142 188L128 184Z', '#3d8bff') + P('M168 112H200L142 188L128 184Z', '#6aa8ff') + '<g class="vs-mark" transform="translate(98 92)"></g>') + '</div>' +
          '<div class="vs-dial">' + A.svg(200, 200, C(100, 100, 98, '#d5dce5') + C(100, 100, 92, '#12171e') + '<path d="M' + (100 + Math.sin(80 * Math.PI / 180) * 84).toFixed(1) + ' ' + (100 - Math.cos(80 * Math.PI / 180) * 84).toFixed(1) + 'A84 84 0 0 1 ' + (100 + Math.sin(120 * Math.PI / 180) * 84).toFixed(1) + ' ' + (100 - Math.cos(120 * Math.PI / 180) * 84).toFixed(1) + '" stroke="#39d353" stroke-width="7" fill="none"/>' + ticks + '<g class="needle">' + P('M94 104L100 22L106 104Z', '#ff4a1c') + C(100, 100, 13, '#39424d') + C(100, 100, 5, '#cfd8e2') + '</g>') + '</div>' +
          holdBtn('go', P('M26 58L44 54L36 30L46 28L64 50L80 47Q90 47 88 54Q86 60 76 62L36 70Q24 70 26 58Z', '#fff') + L('M24 82H78', '#fff', 7)));
        var plane = q('.vs-plane'), jet = 0, dist = 0, up = 0, off = false, shown = 0, t = 0, ready = false;
        holdGame({ up: 0.2, down: 0.1,
          draw: function (h, dt) {
            t += dt;
            var v = off ? 1 : h;
            dist += v * v * 1500 * dt;
            shown += (v * 300 - shown) * Math.min(1, dt * 6);
            if (off) up = Math.min(1, up + dt / 2.6);
            var e = up * up * (3 - 2 * up), shake = !off && v > 0.1 ? Math.sin(t * 46) * v * 2.2 : 0;
            q('.runway i').style.backgroundPositionX = -dist + 'px';
            all('.grass').forEach(function (g) { g.style.backgroundPositionX = -dist * (g.classList.contains('near') ? 1.2 : 0.8) + 'px'; });
            q('.far').style.transform = 'translateX(' + (-Math.min(50, dist * 0.006)) + '%)';
            q('.ground').style.transform = 'translateY(' + e * 62 + '%)';
            q('.sky2').style.transform = 'translate(' + (-e * 14) + '%,' + e * 78 + '%)';
            plane.style.left = 14 + v * 12 + e * 16 + '%';
            plane.style.transform = 'translateY(-100%) translateY(' + (shake - e * 190) + 'px) rotate(' + (-13 * Math.sin(Math.min(1, up * 1.6) * Math.PI / 2)) + 'deg)';
            q('.jetfire').style.transform = 'scaleX(' + (v < 0.05 ? 0 : 0.4 + v * 1.1 + Math.sin(t * 60) * 0.1) + ')';
            q('.needle').style.transform = 'rotate(' + (-120 + shown / 300 * 240) + 'deg)';
            if (ready) num(Math.round(shown / 10) * 10);
            if ((game.held || off) && v > 0.05 && (jet -= dt) <= 0) { sound('jet'); jet = 2.1; }
          },
          full: function () { off = true; plane.classList.add('fly'); speak('삼백! 비행기가 날아올라요!'); sound('magic'); later(3.4, function () { win('비행기가 하늘로 날아갔어요'); }); } });
        // 이륙 준비: 큰 수부터 거꾸로 세기 → 초록 버튼으로 출발
        var c = Dash.numbers.cap(), lv = Dash.numbers.stage(), by = lv > 2 ? 2 : 1, top = lv > 2 ? 14 : c <= 5 ? 6 : 10, next = top, size = top / by, first = true, hold = q('.vs-hold'), nums = [];
        for (var n = by; n <= top; n += by) nums.push(n);
        hold.style.display = q('.vs-dial').style.display = 'none';
        add('<div class="vs-count" style="--cols:' + (size <= 7 ? size : 5) + '">' + shuffle(nums).map(function (n) { return '<button type="button" class="vs-key" data-v="' + n + '">' + n + '</button>'; }).join('') + '</div>');
        var fuel = game.hint;
        function show() { num(next === top ? '?' : !next ? '🛫' : lv > 1 ? (next + by) + ' − ' + by + ' = ?' : (next + by) + ' → ?'); prog((top - next) / by, size); }
        function count() {
          show();
          hint(function () { return next ? q('.vs-count [data-v="' + next + '"]') : ready ? fuel() : null; });
          task('이륙 준비! ' + top + '부터 ' + (by > 1 ? '둘씩 ' : lv > 1 ? '하나씩 ' : '') + (lv > 1 ? '빼면서' : '거꾸로') + ' 눌러 봐요');
          game.tap = function (b) {
            var n = +b.getAttribute('data-v');
            if (!n || b.classList.contains('got')) return;
            if (n !== next) { no(b); first = false; return speak(n + '. ' + (next === top ? '가장 큰 숫자부터 눌러요' : (next + by) + (lv > 1 ? ' 빼기 ' + Dash.numbers.josa(by, '은', '는') + ' 몇일까요?' : ' 앞의 숫자는 몇일까요?'))); }
            b.classList.add('got');
            sound('count', { n: 1 });
            speak(lv > 1 && n > by ? n + '! ' + n + ' 빼기 ' + Dash.numbers.josa(by, '은', '는') + '?' : String(n));
            burst(mid(b), STAR, 8);
            next -= by;
            show();
            if (next) return;
            report(first);
            game.tap = null;
            later(0.8, function () {
              var box = q('.vs-count'); box.parentNode.removeChild(box);
              hold.style.display = q('.vs-dial').style.display = '';
              prog(0, 0);
              ready = true;
              task('출발 준비 끝! 초록 버튼을 꾹 눌러요. 바늘이 삼백이 되면 날아올라요');
            });
          };
        }
        writeStep(Dash.write.pick(), '비행기에 번호를 써 줄까요?', function (res) {
          if (res) q('.vs-mark').innerHTML = Dash.write.art(res, 40, '#e2332b', 24);
          count();
        });
      }
    }
  };
  function bird(col) { return A.svg(100, 60, '<g class="wing">' + P('M46 34Q30 -4 8 6Q26 18 34 38Z', col) + '</g>' + E(52, 36, 24, 13, col) + C(76, 30, 10, col) + P('M84 28L98 32L84 36Z', '#ffb02e') + C(78, 28, 2.6, '#222') + P('M30 38L10 48L32 46Z', col) + E(54, 41, 15, 6, 'rgba(255,255,255,0.5)')); }
  function butterfly(a, b) { return A.svg(100, 90, '<g class="flap">' + P('M50 44C30 2 2 8 8 32C10 48 34 50 50 46Z', a) + P('M50 48C30 50 14 60 22 76C32 90 48 68 50 52Z', b) + '</g><g class="flap r">' + P('M50 44C70 2 98 8 92 32C90 48 66 50 50 46Z', a) + P('M50 48C70 50 86 60 78 76C68 90 52 68 50 52Z', b) + '</g>' + L('M50 34V70', '#4a3428', 7) + L('M50 34Q42 20 36 20M50 34Q58 20 64 20', '#4a3428', 2.6)); }

  // 부모님 설정 → 🎡 놀이 목록에 보이는 이름과 배우는 것
  var GAMES = [
    { id: 'daycare', icon: '🏫', name: '어린이집 · 번호로 친구 부르기', learn: '수의 순서(1단계), 더하기·빼기 답 찾기' },
    { id: 'yeouido', icon: '🌳', name: '여의도 · 연을 숫자에 맞춰 멈추기', learn: '수의 크기(0~100), 몇십 더하기, 숫자 쓰기' },
    { id: 'guri', icon: '🌉', name: '구리 · 숫자만큼 물 주기', learn: '수만큼 세기, 더하기' },
    { id: 'home', icon: '🏠', name: '집 · 엘리베이터 층 누르기', learn: '몇 층 더 올라가고 내려가기(더하기·빼기)' },
    { id: 'mart', icon: '🛒', name: '마트 · 숫자만큼 장보기', learn: '수만큼 세기, 더하기, 숫자 쓰기' },
    { id: 'grandma', icon: '👵', name: '할머니 댁 · 사과 따기', learn: '수만큼 세기, 더하기, 남은 수(빼기)' },
    { id: 'sea', icon: '🏖️', name: '바다 · 점과 숫자 짝 맞추기', learn: '개수와 숫자 잇기, 더하기·빼기' },
    { id: 'zoo', icon: '🦁', name: '동물원 · 숫자만큼 먹이 주기', learn: '수만큼 세기, 더하기·빼기, 몇 개 더 필요할까' },
    { id: 'amuse', icon: '🎡', name: '놀이공원 · 번호대로 태우기', learn: '순서·뛰어 세기(2·4·6), 빼기' },
    { id: 'airport', icon: '✈️', name: '공항 · 거꾸로 세고 이륙하기', learn: '거꾸로 세기, 1씩·2씩 빼기, 숫자 쓰기' }
  ];

  // ---------- 열고 닫기 ----------
  function open(id, done) {
    var place = PLACES[id];
    if (!place || game) return false;
    game = { id: id, done: done, idle: 0, said: 0, held: false, tap: null, tick: null, hint: null, over: false, task: '' };
    root.className = 'at-' + id + (calc() ? ' calc' : '');
    root.innerHTML = '<svg class="vs-bg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice">' + place.bg + '</svg><div class="vs-play"></div>' +
      '<div class="vs-num"></div><div class="vs-prog"></div><button type="button" class="vs-out" aria-label="그만하기">✕</button>';
    root.hidden = false;
    Dash.controls.releaseAll();
    sound('magic');
    place.start();
    return true;
  }
  function win(praise) {
    if (!game || game.over) return;
    game.over = true;
    game.tap = game.tick = game.hint = null;
    sound('cheer');
    q('.vs-prog').innerHTML = '';
    var conf = '', cols = ['#ff5a6e', '#ffd23f', '#5cb8ff', '#7be07b', '#b58cff', '#ff9f5e'];
    for (var i = 0; i < 46; i++) conf += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;--c:' + cols[i % 6] + ';--d:' + (Math.random() * 1.1).toFixed(2) + 's;--s:' + (2.2 + Math.random() * 1.6).toFixed(2) + 's;--r:' + Math.round(300 + Math.random() * 700) + 'deg;--w:' + Math.round(-60 + Math.random() * 120) + 'px"></i>';
    root.insertAdjacentHTML('beforeend', '<div class="vs-win">' + conf + '<b>' + '⭐'.repeat(STARS) + '</b></div>');
    speak(U.kidCall() + ', 정말 잘했어요! ' + praise);
    var had = Dash.progress ? Dash.progress.stars() : 0;
    if (Dash.progress && !game.demo) Dash.progress.addStars(state, STARS, 'visit');
    // 별이 늘어나는 셈도 눈으로 본다: ⭐ 7 + 2 = 9
    later(1.6, function () {
      q('.vs-win b').innerHTML = '<u class="vs-stars">⭐ ' + had + ' + ' + STARS + ' = <em>' + (had + STARS) + '</em></u>';
      if (Dash.numbers.on()) speak('별 ' + had + ' 더하기 ' + Dash.numbers.josa(STARS, '은', '는') + ' ' + (had + STARS));
    });
    later(5, close);
  }
  function close() {
    if (!game) return;
    var done = game.done, demo = game.demo;
    game = null;
    root.hidden = true;
    root.innerHTML = '';
    if (done) done();
    if (Dash.gifts && !demo && !(state.score.card)) Dash.gifts.offer(); // 성적표가 뜨면 그걸 닫은 다음에
  }

  function down(e) {
    if (!game || game.over) return;
    if (e.target.closest('[data-hold]')) { game.held = true; e.preventDefault(); return; }
    var b = e.target.closest('.vs-play button');
    if (!b || !game.tap) return;
    game.idle = game.said = 0;
    e.preventDefault();
    game.tap(b);
  }
  function up() { if (game) game.held = false; }

  Dash.visit = {
    PLACES: PLACES,
    GAMES: GAMES,
    // 부모님이 설정에서 미리 해 본다: 별·단계는 바뀌지 않는다
    demo: function (id, done) { Dash.numbers.demoMode(true); if (!open(id, function () { Dash.numbers.demoMode(false); done(); })) { Dash.numbers.demoMode(false); done(); } else game.demo = true; },
    _hint: function () { return game && game.hint ? game.hint() : null; }, // 확인용: 지금 눌러야 할 것
    init: function (s) {
      state = s;
      root = document.getElementById('visit');
      root.addEventListener('pointerdown', down);
      ['pointerup', 'pointercancel', 'blur'].forEach(function (t) { window.addEventListener(t, up); });
      root.addEventListener('click', function (e) { if (e.target.closest('.vs-out')) { speak('다음에 또 놀아요'); close(); } });
      root.addEventListener('contextmenu', function (e) { e.preventDefault(); }); // 꾹 누를 때 메뉴가 뜨지 않게
    },
    isOpen: function () { return !!game; },
    open: open,

    // 목적지에 도착 (js/core/road.js): 주차가 끝날 때까지 기억만 해 둔다
    arrive: function (s, id) { pending = PLACES[id] && Dash.prefs.get('visit_' + id) ? { id: id, road: s.roadName } : null; },

    // 주차를 마쳤을 때 (js/core/parking.js). 놀이를 열었으면 true, 끝나면 done()
    begin: function (s, done) {
      var p = pending;
      pending = null;
      return !!p && Dash.prefs.get('visit_' + p.id) && !s.restDue && !s.follow.on && open(p.id, done);
    },

    // 매 프레임 (js/app.js)
    update: function (s, dt) {
      if (pending && (s.roadName !== pending.road || s.follow.on)) pending = null; // 그냥 지나갔다
      // 주차 미션을 껐으면(부모님 설정) 도착한 곳에서 멈췄을 때 바로
      if (pending && !s.parkingMission && s.speed < 1 && !s.parking.on && !Dash.controls.overlayOpen()) Dash.visit.begin(s, null);
      if (!game) return;
      if (s.restDue) return close(); // 쉬는 시간이 먼저
      if (Dash.write.isOpen()) return; // 숫자를 쓰는 동안은 기다린다
      if (game.tick) game.tick(dt);
      if (!game || game.over) return;
      game.idle += dt;
      game.said += dt;
      // 계산하는 문제는 생각할 시간을 준다: 먼저 점, 한참 뒤에야 답이 흔들린다
      var calcing = game.ex && game.ex.op;
      if (calcing && game.idle > HELP_AFTER) help();
      var el = game.idle > (calcing ? HINT_CALC : HINT_AFTER) && game.hint ? game.hint() : null;
      all('.hint').forEach(function (n) { if (n !== el) n.classList.remove('hint'); });
      if (el) el.classList.add('hint');
      if (game.task && game.said > SAY_AGAIN && game.idle > HINT_AFTER) { game.said = 0; speak(game.task); }
    }
  };
})(window.Dash);
