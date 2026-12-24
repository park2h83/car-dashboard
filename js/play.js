// 🎮 달리면서 하는 놀이 (사용자 요청 "5세 아이 입장에서 추가하면 좋을 요소들도 더 많이"):
//  - 🎈 숫자 풍선: 길 위의 풍선 1~10 을 달려가서 모은다 (숫자를 말로 세어 준다). 놓쳐도 뒤에 다시 나온다
//  - 🐰 친구 태우기: 길가에서 손 흔드는 동물 앞에 멈추면 차에 탄다 (뒷유리에 얼굴이 보인다)
//  - 🏁 빨리 달리기: 멈춘 데서 3·2·1 출발, 100 이 될 때까지 몇 초?
//  - 🎵 노래: 저작권이 끝난 옛 동요를 소리로 만들어 들려준다
//  - 🌈 비가 그치면 무지개, 📯 빵빵 하면 옆 차도 대답
// 놀이 중에는 state.game = { kind, … } 라서 코치·경찰차·과속 경고가 쉰다 (바늘 맞추기 js/games.js 와 같은 자리).
// 틀려도 혼내지 않고, 안 해도 막히지 않는다. 카드는 코치 카드 자리(정보 화면)에 뜬다.
(function (Dash) {
  'use strict';

  var U = Dash.util;
  var LANE_W = 3.5;
  var COUNT = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  var BEST_KEY = 'dash.best100';

  var state, card, placed = '', placeT = 0, drawn = '';
  var nextId = 1;

  // ---------- 그림 (m 단위, 원점 = 땅) ----------
  var BALLOON_COLORS = ['#ff4b4b', '#ff9a2e', '#ffc81f', '#36c463', '#3d9bff', '#a45cff', '#ff6fae'];
  function balloonArt(n) {
    var c = BALLOON_COLORS[n % BALLOON_COLORS.length];
    return '<ellipse cy="0" rx="0.6" ry="0.12" fill="rgba(0,0,0,0.25)"/><path d="M0 -0.1Q0.12 -0.4 0 -0.75" stroke="#fff" stroke-width="0.04" fill="none"/>' +
      '<path d="M0 -0.72L-0.14 -0.55H0.14Z" fill="' + c + '"/><ellipse cy="-1.62" rx="0.86" ry="0.96" fill="' + c + '"/><ellipse cx="-0.34" cy="-2.08" rx="0.2" ry="0.3" fill="#fff" opacity="0.5" transform="rotate(25 -0.34 -2.08)"/>' +
      '<g transform="scale(0.1)"><path d="' + Dash.scenery.digitsD(n, 0, -16, 9) + '" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></g>';
  }
  // 동물 얼굴: 가운데 (0,0), 반지름 1
  var EARS = {
    rabbit: function (c) { return '<path d="M-0.62 -0.6C-0.95 -1.9 -0.55 -2.3 -0.36 -2.2C-0.1 -2 -0.1 -1.2 -0.2 -0.7ZM0.62 -0.6C0.95 -1.9 0.55 -2.3 0.36 -2.2C0.1 -2 0.1 -1.2 0.2 -0.7Z" fill="' + c + '"/>'; },
    bear: function (c) { return '<circle cx="-0.72" cy="-0.74" r="0.4" fill="' + c + '"/><circle cx="0.72" cy="-0.74" r="0.4" fill="' + c + '"/>'; },
    cat: function (c) { return '<path d="M-0.92 -0.35L-0.85 -1.35L-0.2 -0.9ZM0.92 -0.35L0.85 -1.35L0.2 -0.9Z" fill="' + c + '"/>'; },
    chick: function (c) { return '<path d="M-0.15 -0.95Q-0.3 -1.4 0 -1.5Q0.3 -1.4 0.15 -0.95Z" fill="' + c + '"/>'; }
  };
  var FRIENDS = [
    { id: 'rabbit', name: '토끼', ears: 'rabbit', c: '#fff4f0', shirt: '#ff86b8' }, { id: 'bear', name: '곰', ears: 'bear', c: '#b9793f', shirt: '#3d9bff' },
    { id: 'cat', name: '고양이', ears: 'cat', c: '#ffb648', shirt: '#36c463' }, { id: 'panda', name: '판다', ears: 'bear', c: '#ffffff', ec: '#22262c', shirt: '#ff4b4b' },
    { id: 'chick', name: '병아리', ears: 'chick', c: '#ffdd3d', shirt: '#a45cff' }
  ];
  function face(f) {
    return EARS[f.ears](f.ec || f.c) + '<circle r="1" fill="' + f.c + '" stroke="rgba(0,0,0,0.25)" stroke-width="0.06"/>' +
      (f.id === 'panda' ? '<ellipse cx="-0.4" cy="-0.1" rx="0.27" ry="0.32" fill="#22262c"/><ellipse cx="0.4" cy="-0.1" rx="0.27" ry="0.32" fill="#22262c"/><path d="M-0.4 -0.1h0M0.4 -0.1h0" stroke="#fff" stroke-width="0.2" stroke-linecap="round"/>'
        : '<path d="M-0.4 -0.1h0M0.4 -0.1h0" stroke="#22262c" stroke-width="0.26" stroke-linecap="round"/>') +
      (f.id === 'chick' ? '<path d="M-0.2 0.15L0.2 0.15L0 0.45Z" fill="#ff8a1f"/>' : '<ellipse cy="0.2" rx="0.14" ry="0.1" fill="#d9576b"/><path d="M-0.25 0.42Q0 0.62 0.25 0.42" fill="none" stroke="#7a3a2a" stroke-width="0.09" stroke-linecap="round"/>') +
      '<circle cx="-0.68" cy="0.28" r="0.16" fill="#ff8fa8" opacity="0.6"/><circle cx="0.68" cy="0.28" r="0.16" fill="#ff8fa8" opacity="0.6"/>';
  }
  function friendArt(f, wave) {
    return '<ellipse rx="0.6" ry="0.12" fill="rgba(0,0,0,0.25)"/><path d="M-0.22 -0.1V-0.5M0.22 -0.1V-0.5" stroke="' + f.c + '" stroke-width="0.24" stroke-linecap="round"/>' +
      '<path d="M-0.45 -1.1L' + (wave ? '-1.05 -1.75' : '-1.2 -1.4') + 'M0.45 -1.1L0.8 -0.75" stroke="' + f.c + '" stroke-width="0.22" stroke-linecap="round"/>' +
      '<rect x="-0.5" y="-1.35" width="1" height="0.95" rx="0.35" fill="' + f.shirt + '"/><g transform="translate(0 -2) scale(0.82)">' + face(f) + '</g>';
  }
  // 뒷유리에 보이는 얼굴 (mycar.js 가 부른다)
  function ridersArt(ids, y, half) {
    return ids.map(function (id, i) {
      var f = FRIENDS.filter(function (x) { return x.id === id; })[0];
      var x = ids.length === 1 ? 0 : -half + i * 2 * half / (ids.length - 1);
      return '<g transform="translate(' + (Math.round(x * 100) / 100) + ' ' + y + ') scale(0.15)">' + face(f) + '</g>';
    }).join('');
  }

  // ---------- 카드 ----------
  function show(html) {
    if (html !== drawn) {
      drawn = html;
      card.innerHTML = html + '<button type="button" class="pl-stop" aria-label="그만하기">✕</button>';
    }
    if (card.hidden) { card.hidden = false; placed = ''; placeT = 0; }
  }
  function hide() { if (!card.hidden) { card.hidden = true; card.innerHTML = ''; drawn = ''; } }
  function dots(n, of) {
    var out = '';
    for (var i = 0; i < of; i++) out += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    return '<div class="pl-dots">' + out + '</div>';
  }
  function svg(inner, box) { return '<svg viewBox="' + box + '">' + inner + '</svg>'; }

  function begin(kind, extra) {
    var s = state;
    Dash.games.stopGame();
    if (s.follow.on) Dash.follow.stop();
    s.game = extra || {};
    s.game.kind = kind;
    s.game.items = [];
    s.game.t = 0;
    if (!s.engineOn && !s.parking.on) Dash.vehicle.pressStart(s, { brake: true });
  }
  function stop() { if (state.game && state.game.kind) state.game = null; hide(); }

  // 다 했을 때: 별·폭죽·칭찬, 잠깐 뒤 끝
  function finish(s, stars, screen, speech) {
    var g = s.game;
    g.doneT = 5;
    U.emit(s, 'arrive');
    U.announce(s, screen, speech);
    if (Dash.progress) Dash.progress.addStars(s, stars, 'play');
    var boom = document.getElementById('play-boom');
    boom.className = '';
    void boom.offsetWidth;
    boom.className = 'go';
  }

  // 앞쪽에서 물건이 놓일 차선: 대개 지금 차선, 가끔 바로 옆
  function pickLane(s, n) {
    var lane = Math.round(s.laneX);
    if (n % 3 === 0 && s.lanes > 1) lane += lane > 0 ? -1 : 1;
    return Math.max(0, Math.min(s.lanes - 1, lane));
  }

  // ---------- 🎈 숫자 풍선 ----------
  function startBalloons() {
    begin('balloon', { got: 0, todo: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] });
    U.announce(state, '🎈 1 2 3', '숫자 풍선 놀이! 달려가서 풍선을 하나부터 열까지 모아 봐요');
  }
  function stepBalloons(s) {
    var g = s.game;
    while (g.items.length < 2 && g.todo.length) {
      var n = g.todo.shift();
      var last = g.items[g.items.length - 1];
      g.items.push({ id: nextId++, n: n, at: Math.max(s.roadDist + 70, last ? last.at + 58 : 0), lane: pickLane(s, n) });
    }
    for (var i = g.items.length - 1; i >= 0; i--) {
      var b = g.items[i], gap = b.at - s.roadDist;
      if (b.lane > s.lanes - 1) b.lane = s.lanes - 1;
      if (gap < 1.5 && gap > -6 && Math.abs(b.lane - s.laneX) < 0.62) {
        g.items.splice(i, 1);
        g.got++;
        U.emit(s, 'pop-balloon', { n: g.got });
        U.emit(s, 'speak', { text: String(b.n) });
        if (g.got >= 10) return finish(s, 3, '🎉 10!', U.kidCall() + ', 풍선 열 개를 다 모았어요! 최고!');
      } else if (gap < -6) {
        g.items.splice(i, 1);
        g.todo.unshift(b.n); // 놓친 풍선은 바로 다시 나온다
        g.todo.sort(function (a, c) { return a - c; });
      }
    }
    var next = g.items[0], dir = next ? next.lane - Math.round(s.laneX) : 0;
    show('<div class="pl-art">' + svg(next ? balloonArt(next.n) : '', '-1.1 -2.75 2.2 2.95') + '</div>' +
      '<div class="pl-side">' + (dir ? '<div class="pl-arrow">' + (dir < 0 ? '◀' : '▶') + '</div>' : '<div class="pl-arrow go">▲</div>') + '</div>' + dots(g.got, 10));
  }

  // ---------- 🐰 친구 태우기 ----------
  var GOAL = 4;
  function startFriends() {
    begin('friends', { got: 0 });
    Dash.mycar.riders = [];
    U.announce(state, '🐰 👋', '친구들을 태워 줘요! 손 흔드는 친구가 보이면 브레이크를 밟아 멈춰요');
  }
  function stepFriends(s, dt) {
    var g = s.game;
    if (!g.items.length) g.items.push({ id: nextId++, f: FRIENDS[g.got], at: s.roadDist + 150, boarding: 0 });
    var a = g.items[0], gap = a.at - s.roadDist;
    if (a.boarding) {
      a.boarding += dt;
      if (a.boarding > 1.3) {
        g.items = [];
        g.got++;
        Dash.mycar.riders = Dash.mycar.riders.concat(a.f.id);
        U.emit(s, 'door-close');
        U.emit(s, 'coach');
        if (g.got >= GOAL) return finish(s, 3, '🎉 🐰 🐻 🐱 🐼', '친구 네 명이 모두 탔어요! ' + U.kidCall() + ', 정말 친절해요');
        U.emit(s, 'speak', { text: a.f.name + (a.f.id === 'bear' ? '이' : '가') + ' 탔어요. ' + COUNT[g.got] + '! 출발!' });
      }
    } else if (gap < 55 && gap > -14 && s.speed < 8) {
      a.boarding = 0.01; // 가까이 멈추면 친구가 달려와서 탄다
      U.emit(s, 'door-open');
    } else if (gap < -14) {
      g.items = [];
      U.emit(s, 'speak', { text: '괜찮아요. 저기 앞에 또 있어요' });
    }
    var near = !a.boarding && gap < 90;
    if (near && !a.said) { a.said = true; U.emit(s, 'speak', { text: a.f.name + (a.f.id === 'bear' ? '이다' : '다') + '! 브레이크!' }); }
    show('<div class="pl-art">' + svg(friendArt(a.f, Math.floor(g.t * 3) % 2 === 0), '-1.5 -3.9 3 4.1') + '</div>' +
      '<div class="pl-side">' + (a.boarding ? '<div class="pl-big">🚪</div>' : near ? '<div class="pl-pedal"></div>' : '<div class="pl-arrow go">▲</div>') + '</div>' + dots(g.got, GOAL));
  }

  // ---------- 🏁 100 까지 ----------
  function best() { try { return parseFloat(localStorage.getItem(BEST_KEY)) || 0; } catch (e) { return 0; } }
  function startSprint() {
    begin('sprint', { phase: 'stop', time: 0, goal: Math.min(100, state.speedCap || 100) });
    U.announce(state, '🏁 ' + state.game.goal, '빨리 달리기! 먼저 브레이크를 밟고 멈춰요');
  }
  function stepSprint(s, dt) {
    var g = s.game, big;
    if (g.phase === 'stop') {
      big = '<div class="pl-pedal"></div>';
      if (s.speed < 1 && s.gear === 'D') { g.phase = 'ready'; g.time = 3.2; g.n = 4; }
    } else if (g.phase === 'ready') {
      g.time -= dt;
      var n = Math.max(1, Math.min(3, Math.ceil(g.time)));
      if (n !== g.n) { g.n = n; U.emit(s, 'count', { n: n }); U.emit(s, 'speak', { text: ['', '일', '이', '삼'][n] }); }
      big = '<b class="pl-num">' + n + '</b>';
      if (g.time <= 0) { g.phase = 'go'; g.time = 0; U.emit(s, 'count', { n: 0 }); U.emit(s, 'speak', { text: '출발!' }); }
    } else {
      if (!g.doneT) g.time += dt;
      big = '<b class="pl-num">' + g.time.toFixed(1) + '</b>';
      if (s.speed >= g.goal - 0.5 && !g.doneT) {
        var old = best(), rec = !old || g.time < old;
        if (rec) try { localStorage.setItem(BEST_KEY, g.time.toFixed(1)); } catch (e) { /* 무시 */ }
        finish(s, 1, '🏁 ' + g.time.toFixed(1), U.kidCall() + ', ' + g.time.toFixed(1) + '초! ' + (rec && old ? '새 기록이에요!' : '정말 빨라요!'));
      }
    }
    show('<div class="pl-side wide">' + big + '</div><div class="pl-side"><div class="pl-goal">🏁<b>' + g.goal + '</b></div>' + (best() ? '<div class="pl-best">🏆 ' + best().toFixed(1) + '</div>' : '') +
      '</div><div class="pl-bar"><i style="width:' + Math.round(Math.min(1, s.speed / g.goal) * 100) + '%"></i></div>');
  }

  // ---------- 🎵 노래 (모두 저작권이 끝난 옛 노래) ----------
  // 음 이름 + 길이(박): C4:1. '-' 는 쉼
  var TUNES = [
    { id: 'twinkle', emoji: '⭐', name: '반짝반짝 작은 별', beat: 0.42,
      n: 'C5 C5 G5 G5 A5 A5 G5:2 F5 F5 E5 E5 D5 D5 C5:2 G5 G5 F5 F5 E5 E5 D5:2 G5 G5 F5 F5 E5 E5 D5:2 C5 C5 G5 G5 A5 A5 G5:2 F5 F5 E5 E5 D5 D5 C5:2' },
    { id: 'farm', emoji: '🐮', name: '동물 농장', beat: 0.36,
      n: 'G5 G5 G5 D5 E5 E5 D5:2 B5 B5 A5 A5 G5:3 D5 G5 G5 G5 D5 E5 E5 D5:2 B5 B5 A5 A5 G5:3 -' },
    { id: 'bridge', emoji: '🌉', name: '런던 다리', beat: 0.36,
      n: 'G5:1.5 A5:.5 G5 F5 E5 F5 G5:2 D5 E5 F5:2 E5 F5 G5:2 G5:1.5 A5:.5 G5 F5 E5 F5 G5:2 D5:2 G5:2 E5 C5:3' },
    { id: 'jingle', emoji: '🎄', name: '징글벨', beat: 0.32,
      n: 'E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 E5 D5 D5 E5 D5:2 G5:2 E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 G5 G5 F5 D5 C5:4' },
    { id: 'lamb', emoji: '✈️', name: '떴다 떴다 비행기', beat: 0.36,
      n: 'E5:1.5 D5:.5 C5 D5 E5 E5 E5:2 D5 D5 D5:2 E5 E5 E5:2 E5:1.5 D5:.5 C5 D5 E5 E5 E5:2 D5 D5 E5:1.5 D5:.5 C5:4' },
    { id: 'row', emoji: '🚣', name: '노를 저어라', beat: 0.3,
      n: 'C5:3 C5:3 C5:2 D5 E5:3 E5:2 D5 E5:2 F5 G5:6 C6 C6 C6 G5 G5 G5 E5 E5 E5 C5 C5 C5 G5:2 F5 E5:2 D5 C5:6' }
  ];
  var STEP = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  function parse(t) {
    if (!t.list) {
      t.list = t.n.split(' ').map(function (w) {
        var p = w.split(':');
        return { f: p[0] === '-' ? 0 : 440 * Math.pow(2, (STEP[p[0][0]] + (+p[0][1] - 4) * 12) / 12), d: (p[1] ? +p[1] : 1) * t.beat };
      });
    }
    return t.list;
  }
  var music = null; // { t: 노래, i: 몇 번째 음, at: 다음 음까지 남은 초 }
  function playTune(id) {
    var t = TUNES.filter(function (x) { return x.id === id; })[0];
    music = music && music.t === t ? null : t ? { t: t, i: 0, at: 0.8, loops: 0 } : null;
    var btn = document.querySelector('#cluster [data-console="🎮"]');
    if (btn) btn.classList.toggle('dancing', !!music);
    if (music) U.emit(state, 'speak', { text: t.name });
  }
  function stepMusic(s, dt) {
    if (!music) return;
    var overlay = Dash.rest && Dash.rest.isOpen();
    if (overlay) { music = null; return; }
    music.at -= dt;
    while (music && music.at < 0.12) {
      var list = parse(music.t), n = list[music.i];
      if (n.f) U.emit(s, 'note', { f: n.f, d: n.d, delay: Math.max(0, music.at), low: music.i % 4 === 0 });
      music.at += n.d;
      if (++music.i >= list.length) {
        music.i = 0;
        music.at += 1.2;
        if (++music.loops >= 3) playTune(music.t.id); // 세 번 들려주고 멈춘다
      }
    }
  }

  function openMusic() {
    Dash.easy.openSheet('🎵 노래 고르기', TUNES.map(function (t) {
      return { emoji: t.emoji, name: t.name, on: !!music && music.t === t, act: function () { playTune(t.id); } };
    }).concat(music ? [{ emoji: '⏹', name: '노래 그만', act: function () { playTune(music.t.id); } }] : []));
  }

  // ---------- 🌈 무지개, 📯 대답 ----------
  var wasRain = false, lastHorn = false, replyT = 0;
  function stepSky(s, dt) {
    if (s.rainLevel > 0.3) wasRain = true;
    if (wasRain && s.rainLevel < 0.05) {
      wasRain = false;
      s.rainbow = 40;
      if (!s.night && !s.inTunnel && !s.parking.on) U.announce(s, '🌈', '우와! 무지개가 떴어요!');
    }
    if (s.rainbow > 0) s.rainbow -= dt;
    if (s.horn && !lastHorn && replyT <= -3 && s.cars.some(function (c) { return c.gap > -12 && c.gap < 60; })) replyT = 0.7;
    lastHorn = s.horn;
    if (replyT > 0 && replyT - dt <= 0) { U.emit(s, 'horn-reply'); replyT = 0; }
    replyT -= dt;
  }

  Dash.play = {
    init: function (s) {
      state = s;
      Dash.mycar.riders = [];
      card = document.getElementById('play-card');
      card.addEventListener('pointerdown', function (e) {
        if (e.target.closest('.pl-stop')) { e.preventDefault(); stop(); }
      });
    },
    startBalloons: startBalloons,
    startFriends: startFriends,
    startSprint: startSprint,
    openMusic: openMusic,
    playTune: playTune,
    musicOn: function () { return !!music; },
    stop: stop,
    ridersArt: ridersArt,

    // 도로 화면에 놓을 것들 (js/core/scene.js 가 부른다). add(이름표, 가로 m, 앞으로 m, 그림, 땅에서 높이)
    sprites: function (s, add) {
      var g = s.game;
      if (!g || !g.kind || g.doneT) return;
      g.items.forEach(function (o) {
        var gap = o.at - s.roadDist;
        if (g.kind === 'balloon') add('p' + o.id, (o.lane + 0.5) * LANE_W, gap, balloonArt(o.n), 0.25 + Math.sin(g.t * 3 + o.id) * 0.12);
        else if (g.kind === 'friends') {
          var k = Math.min(1, (o.boarding || 0) / 1.2), x0 = s.lanes * LANE_W + 1.6, x1 = (s.laneX + 0.5) * LANE_W + 1.4;
          add('p' + o.id, x0 + (x1 - x0) * k, Math.max(1.5, gap) * (1 - k) + 0.6 * k, friendArt(o.f, Math.floor(g.t * 4) % 2 === 0), k ? Math.abs(Math.sin(k * 12)) * 0.3 : 0);
        }
      });
    },

    // 매 프레임 (app.js, vehicle.step 뒤)
    update: function (s, dt) {
      stepMusic(s, dt);
      stepSky(s, dt);
      if (!s.engineOn && Dash.mycar.riders.length && !(s.game && s.game.kind)) Dash.mycar.riders = [];
      var g = s.game;
      if (!g || !g.kind) { hide(); return; }
      if (s.parking.on || s.parking.pending || s.follow.on || s.restDue) return stop();
      if (g.doneT) {
        if ((g.doneT -= dt) <= 0) return stop();
        if (g.kind !== 'sprint') show('<div class="pl-side wide"><b class="pl-num">🎉 ⭐⭐⭐</b></div>');
      } else {
        g.t += dt;
        if (g.kind === 'balloon') stepBalloons(s);
        else if (g.kind === 'friends') stepFriends(s, dt);
        else stepSprint(s, dt);
      }
      if ((placeT -= dt) <= 0) { placeT = 0.3; placed = Dash.coach.placeEl(card, placed); }
    }
  };
})(window.Dash);
