// 운전 점수 화면: 점수가 바뀔 때 잠깐 뜨는 알림(+3 👍 …)과, 운전이 끝나면 나오는 성적표.
// 점수 규칙은 js/core/score.js, 여기서는 state.score.pop / state.score.card 를 그리기만 한다.
(function (Dash) {
  'use strict';

  var state, pop, card;
  var lastPop = null, lastCard = null, countTimer = 0;

  function renderPop(s) {
    var p = s.score.pop;
    if (p === lastPop) return;
    lastPop = p;
    if (!p) { pop.classList.remove('show'); return; }
    pop.className = 'show ' + (p.delta > 0 ? 'good' : 'oops');
    pop.innerHTML = '<b>' + (p.delta > 0 ? '+' : '') + p.delta + '</b> ' + (p.delta > 0 ? '👍 ' : '') + (s.easy ? '' : p.text) +
      ' <span>· ' + p.points + (s.easy ? '' : '점') + '</span>';
  }

  function list(items, good) {
    if (!items.length) return '';
    return '<ul class="sc-list ' + (good ? 'good' : 'oops') + '">' + items.map(function (e) {
      return '<li><span>' + (good ? '✅ ' : '💡 ') + e.label + (e.n > 1 ? ' ×' + e.n : '') + '</span>' +
        (e.pts ? '<b>' + (e.pts > 0 ? '+' : '') + e.pts + '</b>' : '') + '</li>';
    }).join('') + '</ul>';
  }

  // 쉬운 모드: 잘한 일·조심할 일을 그림으로 (위에서부터 먼저 맞는 것)
  var ICONS = [[/깜빡이/, '↔️'], [/빨간불|초록불|신호/, '🚦'], [/사람|횡단/, '🚶'], [/오리/, '🦆'], [/동물/, '🦌'], [/철길/, '🚂'], [/멈춤 표지판/, '🛑'], [/자전거/, '🚲'],
    [/경찰/, '🚓'], [/공사/, '🚧'], [/보호구역/, '🏫'], [/카메라/, '📸'], [/방지턱/, '〰️'], [/굽은/, '↪️'], [/와이퍼|비 올/, '🌧️'], [/안전벨트/, '💺'], [/주유/, '⛽'], [/주차/, '🅿️'],
    [/정비소/, '🔧'], [/도착/, '🏁'], [/길을 골/, '🔀'], [/앞 ?차/, '🚙'], [/출발/, '🚗'], [/속도|빨라/, '🐢'], [/기다/, '✋']];
  function iconOf(label) {
    for (var i = 0; i < ICONS.length; i++) if (ICONS[i][0].test(label)) return ICONS[i][1];
    return '👍';
  }
  function chips(items, cls) {
    var by = {}, order = [];
    items.forEach(function (e) { var k = iconOf(e.label); if (!by[k]) { by[k] = 0; order.push(k); } by[k] += e.n; });
    return order.slice(0, 6).map(function (k) { return '<span class="' + cls + '">' + k + (by[k] > 1 ? '<b>' + by[k] + '</b>' : '') + '</span>'; }).join('');
  }
  function easyCard(c, trophy) {
    var stars = c.points >= 100 ? 5 : c.points >= 90 ? 4 : 3;
    return '<div class="sc-box easy">' +
      '  <div class="sc-top"><div class="sc-trophy">' + trophy + '</div><div class="sc-points"><b>0</b></div></div>' +
      '  <div class="sc-stars">' + '⭐'.repeat(stars) + '<i>' + '⭐'.repeat(5 - stars) + '</i></div>' +
      (c.good.length ? '  <div class="sc-chips">✅ ' + chips(c.good, 'good') + '</div>' : '') +
      (c.oops.length ? '  <div class="sc-chips">💡 ' + chips(c.oops, 'oops') + '</div>' : '') +
      '  <button type="button" class="sc-ok" aria-label="좋아요">👍</button>' +
      '</div>';
  }

  function renderCard(s) {
    var c = s.score.card;
    if (c === lastCard) return;
    lastCard = c;
    clearInterval(countTimer);
    if (!c) { card.hidden = true; card.innerHTML = ''; return; }
    var trophy = c.points >= 100 ? '🏆' : c.points >= 90 ? '🥇' : c.points >= 80 ? '🥈' : '🚗';
    card.innerHTML = s.easy ? easyCard(c, trophy) :
      '<div class="sc-box">' +
      '  <div class="sc-head">' + Dash.util.kid() + '의 운전 점수</div>' +
      '  <div class="sc-trophy">' + trophy + '</div>' +
      '  <div class="sc-points"><b>0</b>점</div>' +
      '  <div class="sc-title">' + c.title + '</div>' +
      '  <div class="sc-sub">오늘 달린 거리 ' + c.km.toFixed(1) + ' km' +
      (c.why === 'park' && c.stars ? ' · 주차 ' + '⭐'.repeat(c.stars) : '') + '</div>' +
      list(c.good, true) +
      (c.oops.length ? '<div class="sc-tip">다음엔 이것만 조심해요</div>' + list(c.oops, false) : '') +
      '  <button type="button" class="sc-ok">👍 좋아요!</button>' +
      '</div>';
    card.hidden = false;
    // 0점부터 올라가는 숫자
    var b = card.querySelector('.sc-points b');
    var n = 0;
    countTimer = setInterval(function () {
      n = Math.min(c.points, n + 3);
      b.textContent = n;
      if (n >= c.points) clearInterval(countTimer);
    }, 20);
  }

  Dash.scorecard = {
    init: function (s) {
      state = s;
      pop = document.getElementById('score-pop');
      card = document.getElementById('scorecard');
      card.addEventListener('click', function (e) {
        if (!e.target.closest('.sc-ok')) return;
        state.score.card = null;
        if (Dash.gifts) Dash.gifts.offer(); // 별이 모였으면 선물 상자
      });
    },

    isOpen: function () { return card && !card.hidden; },

    // 매 프레임 (app.js)
    update: function (s) {
      renderPop(s);
      renderCard(s);
    }
  };
})(window.Dash);
