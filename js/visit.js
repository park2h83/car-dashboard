// 🎡 도착 놀이 (사용자 요청 "도착하면 할 일"): 목적지에 도착해 주차를 마치면 그곳에서 짧은 놀이를 하나 한다 (30초쯤).
//   어린이집 친구와 하이파이브 · 여의도 연날리기 · 구리 꽃 피우기 · 집 엘리베이터 숫자 · 마트 과일 담기 · 할머니 댁 사과 따기 ·
//   바다 조개 찾기 · 동물원 먹이 주기 · 놀이공원 대관람차 · 공항 비행기 이륙
// 흐름: road.js arrive → arrive(s, id) 기억 → parking.js 가 주차를 끝내면 begin() → 놀이 → 성적표(done).
// 글씨는 없고 그림·숫자·말로만. 틀려도 혼내지 않고 다시 알려 주고, ✕ 로 언제든 나갈 수 있다. 열려 있는 동안 차는 서 있다 (js/app.js).
// 셈·쓰기(js/numbers.js, js/write.js)를 놀이 끝이나 처음에 하나씩 섞는다: sumStep(문제, 다음), writeStep(숫자, 말, 다음). 부모님 설정에서 끄면 건너뛴다.
// 새 장소: PLACES 에 { bg, start(g) } 를 하나 추가한다. start 는 화면을 만들고, 다 하면 win('칭찬') 을 부른다.
(function (Dash) {
  'use strict';

  var U = Dash.util;
  var COUNT = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  var STARS = 2;          // 다 하면 받는 별
  var HINT_AFTER = 5;     // 이만큼 안 누르면 누를 것이 흔들린다 (초)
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

  // 누르는 그림: x, y 는 화면의 %, art 는 그림
  function item(x, y, art, cls, data) {
    return '<button type="button" class="vs-item ' + (cls || '') + '" style="left:' + x + '%;top:' + y + '%" data-v="' + (data == null ? '' : data) + '"><span>' + art + '</span></button>';
  }
  function put(html) { q('.vs-play').innerHTML = html; }
  function num(n) { q('.vs-num').textContent = n == null ? '' : n; }
  // 다음에 누를 것 (오래 안 누르면 흔들린다)
  function hint(fn) { game.hint = fn; }
  function task(text) { game.task = text; speak(text); }

  // 하나씩 누르며 세는 놀이. o: { spots [[x, y]], art(i), after(i, 버튼), cls, praise, end() }
  function countGame(o) {
    var got = 0;
    put((o.extra || '') + o.spots.map(function (p, i) { return item(p[0], p[1], o.art(i), o.cls, i); }).join(''));
    num(0);
    hint(function () { return q('.vs-item:not(.got)'); });
    game.tap = function (b) {
      if (b.classList.contains('got')) return;
      b.classList.add('got');
      o.after(+b.getAttribute('data-v'), b);
      num(++got);
      sound('pop-balloon', { n: got });
      speak(COUNT[got]);
      if (got === o.spots.length) { if (o.end) o.end(); later(1.1, function () { sumStep(o.sum && o.sum(got), function () { win(o.praise); }); }); }
    };
  }

  // 그림 셈 한 문제. o: { op, a, icon, say(q) } (js/numbers.js make)
  function sumStep(o, then) {
    if (!o || !Dash.numbers.on()) return then();
    game.tap = game.hint = null;
    game.task = '';
    num(null);
    var g = game, quiz = Dash.numbers.make(o);
    q('.vs-play').insertAdjacentHTML('beforeend', '<div class="mt-panel"><div class="mt-sum"></div></div>');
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
  function easyMath() { return Dash.numbers.cap() <= 5; }

  // 손을 대고 있는 동안 힘이 차는 놀이 (비행기·연). o: { up 1초에 차는 만큼, down, draw(힘 0~1), full() }
  function holdGame(o) {
    var power = 0, done = false;
    hint(function () { return q('.vs-hold'); });
    game.tick = function (dt) {
      if (done) return;
      power = U.clamp(power + (game.held ? o.up : -o.down) * dt, 0, 1);
      if (game.held) game.idle = 0;
      o.draw(power);
      if (power >= 1) { done = true; o.full(); }
    };
    o.draw(0);
  }

  // ---------- 장소 ----------
  var SKY = '<rect width="1200" height="800" fill="#9fdcff"/><circle cx="1010" cy="120" r="62" fill="#ffd84a"/>' +
    '<g fill="#fff" opacity="0.95"><ellipse cx="260" cy="130" rx="95" ry="34"/><ellipse cx="310" cy="105" rx="62" ry="36"/><ellipse cx="700" cy="185" rx="82" ry="28"/><ellipse cx="655" cy="164" rx="48" ry="28"/></g>';
  function tree(x, y, k) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><rect x="-14" y="-90" width="28" height="92" fill="#7a5532"/><circle cx="0" cy="-150" r="78" fill="#3fa65a"/><circle cx="-52" cy="-112" r="48" fill="#359650"/><circle cx="52" cy="-112" r="48" fill="#48b566"/></g>';
  }

  var ANIMALS = [
    ['🦁', '사자', '🍖', '고기'], ['🐰', '토끼', '🥕', '당근'], ['🐵', '원숭이', '🍌', '바나나'], ['🐘', '코끼리', '🍎', '사과'],
    ['🐼', '판다', '🎋', '대나무'], ['🦒', '기린', '🌿', '나뭇잎'], ['🐧', '펭귄', '🐟', '물고기'], ['🐿️', '다람쥐', '🌰', '밤']
  ];
  var FRUITS = [['🍎', '사과'], ['🍌', '바나나'], ['🍓', '딸기'], ['🍊', '귤'], ['🍇', '포도'], ['🍉', '수박'], ['🥕', '당근'], ['🍅', '토마토']];
  // 받침이 있으면 앞의 말, 없으면 뒤의 말 ('은/는', '을/를')
  function josa(w, a, b) { return w + ((w.charCodeAt(w.length - 1) - 44032) % 28 ? a : b); }

  var PLACES = {
    // 🏫 친구들과 하이파이브
    daycare: {
      bg: SKY + '<rect y="600" width="1200" height="200" fill="#7ccf6a"/><path d="M250 610V330L600 170L950 330V610Z" fill="#ffe9b8"/><path d="M210 345L600 150L990 345" fill="none" stroke="#e8603c" stroke-width="44" stroke-linejoin="round"/>' +
        '<rect x="530" y="430" width="140" height="180" rx="12" fill="#5fa8e8"/><rect x="330" y="410" width="130" height="100" rx="10" fill="#bfe8ff" stroke="#fff" stroke-width="10"/><rect x="740" y="410" width="130" height="100" rx="10" fill="#bfe8ff" stroke="#fff" stroke-width="10"/>' + tree(110, 620, 1.1) + tree(1090, 620, 1.1),
      start: function () {
        var faces = shuffle(['👧', '👦', '🧒', '👶', '👩']);
        countGame({
          spots: [[14, 66], [32, 72], [50, 66], [68, 72], [86, 66]], cls: 'friend',
          art: function (i) { return faces[i] + '<i>✋</i>'; },
          after: function (i, b) { b.querySelector('i').textContent = '🙌'; }, praise: '친구들이랑 하이파이브를 했어요',
          sum: function (n) { return { op: '-', a: n, icon: faces, say: function (x) { return '친구 ' + x.a + '명 중에 ' + x.b + '명이 집에 갔어요. 몇 명 남았을까요?'; } }; }
        });
        task('친구들이 손을 흔들어요! 친구를 눌러서 하이파이브 해 봐요');
      }
    },
    // 🌳 여의도: 꾹 누르면 연이 높이 올라간다
    yeouido: {
      bg: SKY + '<rect y="560" width="1200" height="90" fill="#5cb4e8"/><g fill="#8aa3b8">' +
        '<rect x="80" y="430" width="70" height="130"/><rect x="170" y="380" width="60" height="180"/><rect x="250" y="450" width="90" height="110"/><rect x="900" y="400" width="70" height="160"/><rect x="990" y="340" width="60" height="220" fill="#d9a860"/><rect x="1070" y="440" width="80" height="120"/></g><rect y="640" width="1200" height="160" fill="#7ccf6a"/>' + tree(90, 700, 1) + tree(1130, 700, 1),
      start: function () {
        put('<svg class="vs-over" viewBox="0 0 100 100" preserveAspectRatio="none"><path class="vs-string" fill="none" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>' +
          '<div class="vs-kite"><svg viewBox="-60 -70 120 210"><path d="M0 -64L46 0L0 64L-46 0Z" fill="#ff5a5f"/><path d="M0 -64L46 0H-46Z" fill="#ffd02e"/><path d="M0 -64V64M-46 0H46" stroke="#fff" stroke-width="5"/><g class="vs-mark"></g><path d="M0 64Q26 86 0 104T0 138" fill="none" stroke="#3d8bff" stroke-width="9"/></svg></div>' +
          '<div class="vs-kid">🧒</div><button type="button" class="vs-hold side" data-hold><span>💨</span></button>');
        holdGame({ up: 0.2, down: 0.05,
          draw: function (p) {
            var y = 62 - p * 48, x = 48 + Math.sin(p * 9) * 7;
            var k = q('.vs-kite');
            k.style.left = x + '%'; k.style.top = y + '%';
            q('.vs-string').setAttribute('d', 'M19 78Q' + (30 + p * 6) + ' ' + (80 - p * 14) + ' ' + x + ' ' + (y + 4));
            num(Math.round(p * 100));
          },
          full: function () { win('연이 백 미터까지 올라갔어요'); } });
        writeStep(Dash.write.pick(), '연에 숫자를 써 줄까요?', function (res) {
          if (res) q('.vs-mark').innerHTML = Dash.write.art(res, 62, '#1d2430', 17);
          task('바람 버튼을 꾹 누르고 있어요! 연이 하늘 높이 올라가요');
        });
      }
    },
    // 🌉 구리: 꽃 피우기
    guri: {
      bg: SKY + '<path d="M0 470Q300 380 620 460T1200 430V800H0Z" fill="#8bd977"/><rect y="440" width="1200" height="60" fill="#5cb4e8"/><path d="M150 440Q400 250 650 440Q850 280 1050 440" fill="none" stroke="#e8483f" stroke-width="16"/><path d="M60 446H1140" stroke="#dfe6ec" stroke-width="18"/><rect y="496" width="1200" height="304" fill="#79cc62"/>',
      start: function () {
        var fl = shuffle(['🌸', '🌼', '🌺', '🌷', '🌻', '🌸', '🌼', '🌷']), few = easyMath();
        countGame({
          spots: [[12, 68], [28, 80], [40, 65], [52, 82], [64, 67], [76, 81], [88, 67], [20, 88]].slice(few ? 1 : 0, few ? 4 : 6), cls: 'bud',
          art: function () { return '🌱'; },
          after: function (i, b) { b.firstChild.textContent = fl[i]; },
          end: function () { q('.vs-play').insertAdjacentHTML('beforeend', '<div class="vs-fly" style="top:38%">🦋</div><div class="vs-fly b" style="top:52%">🦋</div><div class="vs-fly c" style="top:45%">🐝</div>'); },
          praise: '꽃밭이 활짝 피었어요',
          sum: function (n) { return { op: '+', a: n, icon: fl, say: function (x) { return '꽃이 ' + x.a + '송이 있어요. ' + x.b + '송이가 더 피면 모두 몇 송이일까요?'; } }; }
        });
        task('새싹을 톡톡 눌러 봐요! 예쁜 꽃이 피어요');
      }
    },
    // 🏠 집: 엘리베이터 숫자 누르기
    home: {
      bg: '<rect width="1200" height="800" fill="#f3e4c8"/><rect y="660" width="1200" height="140" fill="#c9a27a"/><path d="M0 660H1200" stroke="#a37d55" stroke-width="10"/>',
      start: function () {
        // 첫 번은 숫자 찾기, 다음은 '몇 층 더 올라가면' (더하기), 마지막은 '내려가면' (빼기)
        var calc = Dash.numbers.on(), who = [['🐶', '강아지가'], ['🐱', '고양이가'], ['👨‍👩‍👦', '가족이']], step = 0, at = 1, goal = 0, by = 0, miss = false, moving = false;
        put('<div class="vs-lift"><div class="vs-floor">1</div><div class="vs-shaft"><span class="vs-who"></span><i></i><i></i></div></div>' +
          '<div class="vs-pad">' + [7, 8, 9, 4, 5, 6, 1, 2, 3].map(function (n) { return '<button type="button" class="vs-key" data-v="' + n + '">' + n + '</button>'; }).join('') + '</div>');
        hint(function () { return moving ? null : q('.vs-key[data-v="' + goal + '"]'); });
        function eq(end) { return at0 + (by > 0 ? ' + ' : ' − ') + Math.abs(by) + ' = ' + end; }
        var at0 = 1;
        function ask() {
          at0 = at;
          miss = false;
          if (calc && step) {
            by = step === 1 ? 1 + rnd(Math.min(3, 9 - at)) : -(1 + rnd(Math.min(3, at - 1)));
            goal = at + by;
            num(eq('?'));
            return task('지금 ' + at + '층이에요. ' + Math.abs(by) + '층 ' + (by > 0 ? '더 올라가면' : '내려가면') + ' 몇 층일까요?');
          }
          by = 0;
          do goal = 2 + rnd(calc ? 4 : 8); while (goal === at);
          num(goal);
          task((step ? '' : '엘리베이터를 타요. ') + goal + '층을 눌러 봐요');
        }
        game.tap = function (b) {
          if (moving || !b.classList.contains('vs-key')) return;
          var n = +b.getAttribute('data-v'), walk = [at];
          if (n !== goal) {
            sound('click');
            miss = true;
            if (!by) return speak(n + '. ' + goal + '층은 어디 있을까요?');
            for (var f = at; f !== goal;) walk.push(f += by > 0 ? 1 : -1);
            game.idle = 99; // 답이 흔들린다
            return speak('같이 세어 봐요. ' + walk.join(', ') + '. ' + goal + '층이에요');
          }
          moving = true;
          b.classList.add('lit');
          sound('good');
          if (by) Dash.numbers.report(!miss);
          (function go() {
            if (at !== n) {
              at += n > at ? 1 : -1;
              q('.vs-floor').textContent = at;
              sound('count', { n: 1 });
              return later(0.5, go);
            }
            b.classList.remove('lit');
            if (by) num(eq(n));
            q('.vs-who').textContent = who[step][0];
            q('.vs-shaft').classList.add('open');
            sound('ding');
            speak((by ? at0 + (by > 0 ? ' 더하기 ' : ' 빼기 ') + Dash.numbers.josa(Math.abs(by), '은', '는') + ' ' + n + '! ' : n + '층! ') + who[step][1] + ' 있어요');
            step++;
            later(2.8, function () {
              if (step === who.length) return win('집에 잘 도착했어요');
              q('.vs-shaft').classList.remove('open');
              later(0.7, function () { moving = false; ask(); });
            });
          })();
        };
        ask();
      }
    },
    // 🛒 마트: 숫자만큼 과일 담기
    mart: {
      bg: '<rect width="1200" height="800" fill="#e6f1fa"/><g fill="#fff" stroke="#b9c9d8" stroke-width="8"><rect x="60" y="90" width="1080" height="150" rx="10"/></g><g>' +
        ['#ff5a5f', '#ffd02e', '#3d8bff', '#2fbf71', '#ff8c42', '#a45cff', '#ff86b8', '#2fbf71', '#ffd02e', '#3d8bff', '#ff5a5f', '#ff8c42'].map(function (c, i) { return '<rect x="' + (90 + i * 87) + '" y="' + (120 + i % 3 * 12) + '" width="62" height="' + (112 - i % 3 * 12) + '" rx="8" fill="' + c + '"/>'; }).join('') + '</g><rect y="640" width="1200" height="160" fill="#c9d6e2"/>',
      start: function () {
        var kinds = shuffle(FRUITS).slice(0, 3), order = shuffle(kinds), counts = shuffle(easyMath() ? [1, 2, 3] : [2, 3, 4, 5]).slice(0, 3), step = 0, got = 0, wait = false;
        put('<div class="vs-order"></div><div class="vs-cart"><div></div><span>🛒</span></div>' + kinds.map(function (k, i) { return item(18 + i * 32, 83, k[0], 'big', i); }).join(''));
        hint(function () { return wait ? null : q('.vs-item[data-v="' + kinds.indexOf(order[step]) + '"]'); });
        function ask() {
          got = 0;
          q('.vs-order').innerHTML = '<b>' + counts[step] + '</b><span>' + order[step][0] + '</span>';
          num(0);
          task(order[step][1] + ' ' + counts[step] + '개를 담아 봐요');
        }
        game.tap = function (b) {
          if (wait) return;
          var k = kinds[+b.getAttribute('data-v')];
          if (k !== order[step]) { sound('click'); return speak('그건 ' + k[1] + '. ' + josa(order[step][1], '을', '를') + ' 담아 봐요'); }
          got++;
          q('.vs-cart div').insertAdjacentHTML('beforeend', '<i>' + k[0] + '</i>');
          num(got);
          sound('pop-balloon', { n: got });
          speak(COUNT[got]);
          if (got < counts[step]) return;
          wait = true;
          later(1.2, function () {
            step++;
            if (step === 3) {
              // 마지막에 담은 것에 조금 더 담으면? → 모두 몇 개인지 영수증에 쓴다
              return sumStep({ op: '+', a: counts[2], icon: order[2][0], say: function (x) { return order[2][1] + ' ' + x.a + '개를 담았어요. ' + x.b + '개를 더 담으면 모두 몇 개일까요?'; } }, function (x) {
                if (!x || x.ans > 9) return win('장보기를 다 했어요');
                writeStep(x.ans, '영수증에 ' + Dash.numbers.josa(x.ans, '을', '를') + ' 써 줄까요?', function () { win('장보기를 다 했어요'); });
              });
            }
            sound('good');
            wait = false;
            ask();
          });
        };
        ask();
      }
    },
    // 👵 할머니 댁: 사과 따기
    grandma: {
      bg: SKY + '<path d="M0 560Q300 470 640 550T1200 510V800H0Z" fill="#8bd977"/><rect x="560" y="330" width="70" height="330" fill="#7a5532"/><g fill="#3fa65a"><circle cx="595" cy="250" r="190"/><circle cx="410" cy="310" r="140"/><circle cx="780" cy="310" r="140"/><circle cx="595" cy="140" r="120"/></g>' +
        '<path d="M960 640V500L1060 430L1160 500V640Z" fill="#ffe9b8"/><path d="M940 510L1060 425L1180 510" fill="none" stroke="#3a7bd5" stroke-width="26"/><rect x="1035" y="560" width="50" height="80" fill="#a3703f"/>',
      start: function () {
        var few = easyMath();
        countGame({
          extra: '<div class="vs-basket">🧺</div><div class="vs-gran">👵</div>',
          spots: [[27, 34], [36, 48], [41, 22], [50, 38], [58, 18], [63, 47], [72, 33]].slice(few ? 2 : 0), cls: 'apple',
          art: function () { return '🍎'; }, after: function () {},
          end: function () { q('.vs-gran').classList.add('happy'); }, praise: '할머니가 고맙대요',
          sum: function (n) { return { op: '-', a: n, icon: '🍎', say: function (x) { return '사과가 ' + x.a + '개 있어요. 할머니께 ' + x.b + '개를 드리면 몇 개 남을까요?'; } }; }
        });
        task('나무에 사과가 열렸어요! 사과를 눌러서 따 봐요');
      }
    },
    // 🏖️ 바다: 모래 속 조개 찾기
    sea: {
      bg: SKY + '<rect y="330" width="1200" height="170" fill="#3fa9e0"/><path d="M0 480Q100 450 200 480T400 480T600 480T800 480T1000 480T1200 480V800H0Z" fill="#fff"/><path d="M0 500Q100 470 200 500T400 500T600 500T800 500T1000 500T1200 500V800H0Z" fill="#ffe2a8"/>' +
        '<path d="M820 330L820 220L900 318Z" fill="#fff"/><path d="M770 330H920L895 365H795Z" fill="#e8483f"/>',
      start: function () {
        var MOUND = '<svg viewBox="0 0 120 80"><path d="M4 74Q16 18 60 14T116 74Z" fill="#e8bf74" stroke="#c99a4c" stroke-width="4"/><path d="M34 52h0M58 38h0M80 56h0M54 64h0" stroke="#c99a4c" stroke-width="7" stroke-linecap="round"/></svg>';
        var find = shuffle(['🐚', '🦀', '⭐', '🐚', '🐙', '🐢']), few = easyMath();
        countGame({
          spots: [[15, 74], [32, 86], [44, 71], [59, 85], [73, 72], [88, 84]].slice(few ? 1 : 0, few ? 4 : 6), cls: 'mound',
          art: function () { return MOUND; }, after: function (i, b) { b.firstChild.textContent = find[i]; },
          praise: '보물을 모두 찾았어요',
          sum: function (n) { return { op: '+', a: n, icon: find, say: function (x) { return '보물을 ' + x.a + '개 찾았어요. ' + x.b + '개를 더 찾으면 모두 몇 개일까요?'; } }; }
        });
        task('모래 속에 뭐가 있을까요? 모래를 눌러서 찾아봐요');
      }
    },
    // 🦁 동물원: 좋아하는 먹이 주기
    zoo: {
      bg: SKY + '<rect y="500" width="1200" height="300" fill="#8bd977"/><path d="M0 520H1200M0 585H1200" stroke="#a3703f" stroke-width="16"/><path d="' + [40, 160, 280, 920, 1040, 1160].map(function (x) { return 'M' + x + ' 480V640'; }).join('') + '" stroke="#8a5a2e" stroke-width="24"/>' + tree(110, 500, 1.3) + tree(1090, 500, 1.3),
      start: function () {
        var list = shuffle(ANIMALS).slice(0, 3), step = 0, wait = false, foods;
        function ask() {
          var a = list[step];
          foods = shuffle([a].concat(shuffle(ANIMALS.filter(function (x) { return x !== a; })).slice(0, 2)));
          put('<div class="vs-animal"><span>' + a[0] + '</span><i>' + a[2] + '</i></div>' + foods.map(function (x, i) { return item(22 + i * 28, 84, x[2], 'big', i); }).join(''));
          num(step + 1);
          task(josa(a[1], '이', '가') + ' 배고파요. ' + josa(a[3], '을', '를') + ' 줄까요?');
        }
        hint(function () { return wait ? null : q('.vs-item[data-v="' + foods.indexOf(list[step]) + '"]'); });
        game.tap = function (b) {
          if (wait) return;
          var a = list[step], f = foods[+b.getAttribute('data-v')];
          if (f !== a) {
            sound('click');
            b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
            return speak(josa(a[1], '은', '는') + ' ' + josa(a[3], '을', '를') + ' 좋아해요');
          }
          wait = true;
          b.classList.add('eat');
          sound('bubble');
          later(0.6, function () { q('.vs-animal').classList.add('yum'); q('.vs-animal i').textContent = '❤️'; sound('good'); speak('냠냠! 맛있대요'); });
          later(2.6, function () {
            if (++step === list.length) return win('동물 친구들이 배불러요');
            wait = false;
            ask();
          });
        };
        ask();
      }
    },
    // 🎡 놀이공원: 1번부터 6번 칸까지 태우고 대관람차 출발
    amuse: {
      bg: '<rect width="1200" height="800" fill="#8fd0ff"/><circle cx="1050" cy="110" r="55" fill="#ffd84a"/><rect y="690" width="1200" height="110" fill="#7ccf6a"/><path d="M90 690V560H270V690Z" fill="#fff3dc"/><path d="M70 565L180 470L290 565Z" fill="#ff5a5f"/><path d="M930 690V580H1110V690Z" fill="#fff3dc"/><path d="M910 585L1020 490L1130 585Z" fill="#3d8bff"/>',
      start: function () {
        var riders = shuffle(['🐰', '🐻', '🐱', '🐼', '🐥', '🦊']), next = 1, cab = '', spokes = '';
        var colors = ['#ff5a5f', '#ffb020', '#2fbf71', '#3d8bff', '#a45cff', '#ff86b8'];
        for (var i = 0; i < 6; i++) {
          var a = (i * 60 - 90) * Math.PI / 180, x = 50 + Math.cos(a) * 38, y = 50 + Math.sin(a) * 38;
          spokes += '<path d="M50 50L' + x.toFixed(1) + ' ' + y.toFixed(1) + '"/>';
          cab += '<button type="button" class="vs-cabin" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%;--c:' + colors[i] + '" data-v="' + (i + 1) + '"><span>' + (i + 1) + '</span></button>';
        }
        put('<svg class="vs-legs" viewBox="0 0 100 100"><path d="M50 46L26 100M50 46L74 100" stroke="#7d8896" stroke-width="4" fill="none"/></svg><div class="vs-wheel"><svg viewBox="0 0 100 100"><g stroke="#fff" stroke-width="1.6" fill="none"><circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="24"/>' + spokes + '</g><circle cx="50" cy="50" r="5" fill="#ffd02e"/></svg>' + cab + '</div>');
        num(1);
        hint(function () { return q('.vs-cabin[data-v="' + next + '"]'); });
        game.tap = function (b) {
          var n = +b.getAttribute('data-v');
          if (next > 6 || n < next) return;
          if (n !== next) { sound('click'); return speak(n + '. ' + next + '번은 어디 있을까요?'); }
          b.classList.add('got');
          b.firstChild.textContent = riders[n - 1];
          sound('pop-balloon', { n: n });
          next++;
          if (next <= 6) { num(next); return speak(n + '번 탔어요. 다음은 ' + next + '번!'); }
          num('🎡');
          speak('모두 탔어요. 대관람차 출발!');
          q('.vs-wheel').classList.add('spin');
          sound('ferris');
          later(4.6, function () {
            sumStep({ op: '-', a: 6, icon: riders, say: function (x) { return '친구 6명이 탔어요. ' + x.b + '명이 내리면 몇 명 남을까요?'; } }, function () { win('대관람차가 빙글빙글 돌았어요'); });
          });
        };
        task('친구들을 대관람차에 태워요! 1번 칸을 눌러 봐요');
      }
    },
    // ✈️ 공항: 꾹 눌러 속도를 올리면 비행기가 날아오른다
    airport: {
      bg: SKY + '<path d="M0 420H1200V800H0Z" fill="#8bc977"/><rect y="470" width="1200" height="130" fill="#59636f"/><path d="M0 535H1200" stroke="#fff" stroke-width="10" stroke-dasharray="70 50"/><rect x="70" y="270" width="330" height="150" rx="14" fill="#dfe9f2"/><path d="M90 320H380M90 370H380" stroke="#6fb6e8" stroke-width="26"/><rect x="450" y="230" width="50" height="190" fill="#c3cdd8"/><path d="M425 235L440 170H510L525 235Z" fill="#6fb6e8"/>',
      start: function () {
        put('<div class="vs-plane"><svg viewBox="0 0 320 150"><path d="M22 66L8 12H44L82 60Z" fill="#3d8bff"/><path d="M20 66Q30 52 70 52H240Q300 56 312 84Q300 102 250 102H80Q34 100 20 66Z" fill="#fff" stroke="#b9c3ce" stroke-width="4"/><path d="M262 62Q288 66 298 80H268Z" fill="#2c4a66"/><path d="M96 74h0M124 74h0M152 74h0M180 74h0M208 74h0M236 74h0" stroke="#4fb5ff" stroke-width="15" stroke-linecap="round"/><path d="M150 92H206L128 142H100Z" fill="#3d8bff"/><path d="M88 86H270" stroke="#3d8bff" stroke-width="6"/><circle cx="110" cy="112" r="9" fill="#22262c"/><circle cx="256" cy="112" r="9" fill="#22262c"/><g class="vs-mark" transform="translate(64 78)"></g></svg></div>' +
          '<button type="button" class="vs-hold go" data-hold><span>🛫</span></button>');
        var plane = q('.vs-plane'), jet = 0;
        holdGame({ up: 0.24, down: 0.12,
          draw: function (p) {
            plane.style.left = 4 + p * p * 44 + '%';
            num(Math.round(p * 300 / 10) * 10);
            if (game.held && (jet -= 1) <= 0) { sound('jet'); jet = 130; }
          },
          full: function () { plane.classList.add('fly'); sound('jet'); speak('삼백! 비행기가 날아올라요!'); later(2.6, function () { win('비행기가 하늘로 날아갔어요'); }); } });
        writeStep(Dash.write.pick(), '비행기에 번호를 써 줄까요?', function (res) {
          if (res) q('.vs-mark').innerHTML = Dash.write.art(res, 38, '#e2332b', 22);
          task('초록 버튼을 꾹 누르고 있어요! 비행기가 달려가요');
        });
      }
    }
  };

  // ---------- 열고 닫기 ----------
  function open(id, done) {
    var place = PLACES[id];
    if (!place || game) return false;
    game = { id: id, done: done, idle: 0, said: 0, held: false, tap: null, tick: null, hint: null, over: false, task: '' };
    root.className = 'at-' + id;
    root.innerHTML = '<svg class="vs-bg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice">' + place.bg + '</svg><div class="vs-play"></div>' +
      '<div class="vs-num"></div><button type="button" class="vs-out" aria-label="그만하기">✕</button>';
    root.hidden = false;
    Dash.controls.releaseAll();
    place.start();
    return true;
  }
  function win(praise) {
    if (!game || game.over) return;
    game.over = true;
    game.tap = game.tick = game.hint = null;
    sound('arrive');
    var conf = '';
    for (var i = 0; i < 18; i++) conf += '<i style="left:' + (4 + i * 5.4) + '%;animation-delay:' + (i * 7 % 10 / 14).toFixed(2) + 's">' + ['🎉', '⭐', '🎊', '💛'][i % 4] + '</i>';
    root.insertAdjacentHTML('beforeend', '<div class="vs-win">' + conf + '<b>' + '⭐'.repeat(STARS) + '</b></div>');
    speak(U.kidCall() + ', 정말 잘했어요! ' + praise);
    var had = Dash.progress ? Dash.progress.stars() : 0;
    if (Dash.progress) Dash.progress.addStars(state, STARS, 'visit');
    // 별이 늘어나는 셈도 눈으로 본다: ⭐ 7 + 2 = 9
    later(1.6, function () {
      q('.vs-win b').innerHTML = '<u class="vs-stars">⭐ ' + had + ' + ' + STARS + ' = <em>' + (had + STARS) + '</em></u>';
      if (Dash.numbers.on()) speak('별 ' + had + ' 더하기 ' + Dash.numbers.josa(STARS, '은', '는') + ' ' + (had + STARS));
    });
    later(5, close);
  }
  function close() {
    if (!game) return;
    var done = game.done;
    game = null;
    root.hidden = true;
    root.innerHTML = '';
    if (done) done();
    if (Dash.gifts && !(state.score.card)) Dash.gifts.offer(); // 성적표가 뜨면 그걸 닫은 다음에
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
    arrive: function (s, id) { pending = PLACES[id] && Dash.prefs.get('visitOn') !== false ? { id: id, road: s.roadName } : null; },

    // 주차를 마쳤을 때 (js/core/parking.js). 놀이를 열었으면 true, 끝나면 done()
    begin: function (s, done) {
      var p = pending;
      pending = null;
      return !!p && Dash.prefs.get('visitOn') !== false && !s.restDue && !s.follow.on && open(p.id, done);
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
      var el = game.idle > HINT_AFTER && game.hint ? game.hint() : null;
      all('.hint').forEach(function (n) { if (n !== el) n.classList.remove('hint'); });
      if (el) el.classList.add('hint');
      if (game.task && game.said > SAY_AGAIN && game.idle > HINT_AFTER) { game.said = 0; speak(game.task); }
    }
  };
})(window.Dash);
