// 🪧 표지판 도감: 길에서 만난 표지판이 하나씩 모인다. 누르면 이름과 뜻을 말해 준다 (아이가 표지판을 좋아한다).
// 본 횟수만 이 기기에 저장한다 (localStorage 'dash.signs').
(function (Dash) {
  'use strict';

  var U = Dash.util, KEY = 'dash.signs';
  var MEANING = {
    light: '신호등이 있어요. 빨간불이면 멈추고 초록불이면 가요', crosswalk: '사람이 건너는 길이에요. 사람이 있으면 멈춰요',
    stop: '꼭 멈췄다가, 살펴보고 출발해요', cross: '길이 네 갈래로 만나요', tee: '앞이 막혀 있어요. 왼쪽이나 오른쪽으로 가요',
    sideR: '오른쪽에 옆길이 있어요', sideL: '왼쪽에 옆길이 있어요', rail: '기차가 지나가는 길이에요. 땡땡땡 울리면 멈춰요',
    bike: '자전거가 다녀요. 조심해요', bump: '길이 볼록해요. 천천히 넘어가요', school: '어린이를 지켜 줘요. 30보다 천천히 가요',
    animal: '고라니가 나올 수 있어요. 천천히 가요', ducks: '오리 가족이 건너요. 기다려 줘요', work: '길을 고치고 있어요. 옆 차선으로 가요',
    rock: '돌이 떨어질 수 있어요. 조심해요', curve: '길이 구불구불해요. 천천히 가요', slippery: '길이 미끄러워요. 천천히 가요',
    wind: '바람이 세게 불어요. 핸들을 꼭 잡아요', tunnel: '터널이 나와요. 불을 켜요', toll: '돈을 내고 지나가는 곳이에요. 천천히 가요',
    station: '기름을 넣는 곳이에요'
  };
  var state, seen = {}, fresh = {}; // fresh: 이번에 처음 본 것 (잠깐 반짝)
  try { seen = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { seen = {}; }

  function open() {
    var types = Object.keys(MEANING), got = types.filter(function (t) { return seen[t]; }).length;
    Dash.easy.openSheet('🪧 표지판 도감 · ' + got + ' / ' + types.length, types.map(function (t) {
      var n = seen[t] || 0;
      return {
        emoji: '<span class="dex-icon sign' + (n ? '' : ' unseen') + '">' + Dash.signs.svg(t) + '</span>',
        name: Dash.signs.NAMES[t], sub: n ? '⭐ ' + n : '❓',
        act: function () {
          U.announce(state, '🪧 ' + Dash.signs.NAMES[t] + ': ' + MEANING[t], Dash.signs.NAMES[t] + '. ' + MEANING[t] + (n ? '' : '. 아직 못 만났어요. 달리면서 찾아봐요'));
          setTimeout(open, 50);
        }
      };
    }));
  }

  Dash.signbook = {
    init: function (s) { state = s; },
    open: open,
    // 길에서 표지판을 만났다 (js/core/roadside.js)
    see: function (s, type) {
      if (!MEANING[type]) return;
      var first = !seen[type];
      seen[type] = (seen[type] || 0) + 1;
      try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) { /* 저장이 안 돼도 놀 수 있다 */ }
      if (!first) return;
      fresh[type] = Date.now();
      U.emit(s, 'ding');
      if (Dash.progress) Dash.progress.addStars(s, 1, 'sign');
    },
    isNew: function (type) { return fresh[type] && Date.now() - fresh[type] < 9000; }
  };
})(window.Dash = window.Dash || {});
