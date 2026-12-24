// ✏️ 숫자 쓰기 (사용자 요청 "쓰기가 조금 부족해"): 숫자 모양 도로를 내 차로 따라가면 쓰는 순서가 손에 익는다.
//   1단계 도로: 차를 손가락으로 끌고 길을 따라간다 (벗어나면 차가 그 자리에서 기다릴 뿐)
//   2단계 흐린 숫자 위에 쓰기 → 3단계 빈칸에 혼자 쓰기 (왼쪽 위 작은 숫자를 보고)
// 숫자마다 단계를 기억하고('dash.learn' write), 비뚤어도 알아볼 만하면 맞다고 한다. 잘 안 되면 앞 단계로 다시 보여 준다.
// 도착 놀이(js/visit.js)에서는 연·비행기·영수증에 숫자를 쓰고, 쓴 모양이 그대로 그려진다: open({ n, say }, function (res) { res.d })
(function (Dash) {
  'use strict';

  var U = Dash.util;
  // 획: 가로 0~100, 세로 0~140 (우리나라에서 쓰는 순서와 방향)
  var STROKES = [
    ['M50 12C22 12 14 45 14 70C14 102 24 128 50 128C76 128 86 102 86 70C86 45 78 12 50 12'],
    ['M50 12V128'],
    ['M18 42C18 20 34 12 50 12C70 12 82 24 82 42C82 68 42 94 18 128H86'],
    ['M20 28C28 15 40 12 50 12C68 12 78 23 78 38C78 55 62 64 44 64C66 64 82 76 82 96C82 116 68 128 48 128C34 128 22 122 16 110'],
    ['M56 12L14 88H88', 'M64 54V130'],
    ['M28 14L23 64C34 54 44 52 52 52C72 52 84 68 84 90C84 114 68 128 48 128C34 128 22 122 16 112', 'M28 14H80'],
    ['M70 14C40 28 16 60 16 94C16 114 30 128 50 128C70 128 84 114 84 95C84 76 70 64 52 64C34 64 20 78 16 94'],
    ['M16 14H84C70 42 54 82 48 128'],
    ['M75 30C68 16 60 12 50 12C32 12 22 24 22 38C22 70 82 66 82 100C82 118 68 128 50 128C32 128 18 118 18 100C18 66 78 72 78 40C78 36 77 33 75 30'],
    ['M80 42C80 24 67 12 50 12C32 12 18 24 18 42C18 60 32 72 49 72C66 72 80 60 80 42C80 78 76 104 62 128']
  ];
  var STEP = 2;        // 획을 이 간격으로 잘라 둔다
  var TOL = 25;        // 손가락이 길에서 이만큼 벗어나도 괜찮다
  var LOOK = 16;       // 한 번에 앞으로 갈 수 있는 칸 (겹치는 획을 건너뛰지 않게)

  var state, root, job = null, shapes = null;

  function speak(text) { U.emit(state, 'speak', { text: text }); }
  function lv(n) { return Dash.numbers.data().write[n]; }
  function josa(n, a, b) { return Dash.numbers.josa(n, a, b); }

  function sample(d) {
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), out = [];
    p.setAttribute('d', d);
    var len = p.getTotalLength(), n = Math.max(2, Math.round(len / STEP));
    for (var i = 0; i <= n; i++) { var q = p.getPointAtLength(len * i / n); out.push([q.x, q.y]); }
    return out;
  }
  function shape(n) {
    if (!shapes) shapes = STROKES.map(function (l) { return l.map(sample); });
    return shapes[n];
  }
  function flat(l) { return [].concat.apply([], l); }

  // ---------- 알아보기 ----------
  // 크기·자리를 맞추고 고르게 다시 자른 점들: [x, y, 획의 기울기 두 값]. 기울기까지 봐야 3 과 8, 0 과 9 를 가른다
  var TILT = 0.16;
  function feats(strokes) {
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, out = [];
    flat(strokes).forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    var k = 1 / Math.max(x1 - x0, y1 - y0, 1);
    strokes.forEach(function (st) {
      var r = [], left = 0, prev = null;
      st.forEach(function (p) {
        var c = [(p[0] - (x0 + x1) / 2) * k, (p[1] - (y0 + y1) / 2) * k];
        if (!prev) r.push(c);
        else {
          var d = Math.hypot(c[0] - prev[0], c[1] - prev[1]), t = 0.03 - left;
          for (; t <= d; t += 0.03) r.push([prev[0] + (c[0] - prev[0]) * t / d, prev[1] + (c[1] - prev[1]) * t / d]);
          left = d - (t - 0.03);
        }
        prev = c;
      });
      r.forEach(function (p, i) {
        var a = r[Math.max(0, i - 3)], b = r[Math.min(r.length - 1, i + 3)], th = Math.atan2(b[1] - a[1], b[0] - a[0]) * 2;
        out.push([p[0], p[1], Math.cos(th) * TILT, Math.sin(th) * TILT]);
      });
    });
    return out;
  }
  function near(p, list) {
    var m = 1e9;
    for (var i = 0; i < list.length; i++) {
      var q = list[i], a = p[0] - q[0], b = p[1] - q[1], d = a * a + b * b;
      if (p.length > 2) { a = p[2] - q[2]; b = p[3] - q[3]; d += a * a + b * b; }
      if (d < m) m = d;
    }
    return Math.sqrt(m);
  }
  function mean(a, b) { return a.reduce(function (s, p) { return s + near(p, b); }, 0) / a.length; }
  // 숫자마다 얼마나 다른지 (작을수록 닮았다). 길이가 많이 다르면(낙서) 더 멀게
  function scores(ink) {
    var me = feats(ink);
    return STROKES.map(function (_, n) {
      var t = feats(shape(n)), len = me.length / t.length;
      return (mean(me, t) + mean(t, me)) / 2 + Math.max(0, Math.max(len, 1 / len) - 1.45) * 0.12;
    });
  }
  // 빈칸에 쓴 것: 가장 닮은 숫자이거나, 거의 그만큼 닮았으면 맞다고 한다 (5살이라 후하게)
  function looksLike(ink, n) {
    var s = scores(ink), best = Math.min.apply(null, s);
    return s[n] < 0.2 && s[n] - best < 0.014;
  }
  // 흐린 숫자 위에 쓴 것: 숫자를 얼마나 덮었는지, 얼마나 삐져나갔는지
  function onGuide(ink, n) {
    var t = flat(shape(n)), me = flat(ink);
    return {
      cover: t.filter(function (p) { return near(p, me) < 16; }).length / t.length,
      clean: me.filter(function (p) { return near(p, t) < 19; }).length / me.length
    };
  }

  // ---------- 화면 ----------
  function carArt() {
    var c = Dash.mycar.colorHex();
    return '<g class="wr-car"><ellipse rx="17" ry="11" fill="rgba(0,0,0,0.25)" cy="2"/><rect x="-15" y="-8.5" width="30" height="17" rx="6" fill="' + c + '" stroke="#5f6b77" stroke-width="1"/>' +
      '<rect x="1" y="-6.6" width="6" height="13.2" rx="2" fill="#2c3f52"/><rect x="-11" y="-6.2" width="5" height="12.4" rx="2" fill="#2c3f52"/><path d="M14 -5.4h0M14 5.4h0" stroke="#ffe27a" stroke-width="3.4" stroke-linecap="round"/></g>';
  }
  function show() {
    var n = job.n, st = job.stage, ds = STROKES[n];
    var all = ds.map(function (d) { return '<path d="' + d + '"/>'; }).join('');
    job.ink = [];
    job.cur = null;
    job.k = 0;
    job.i = 0;
    job.idle = 0;
    job.nag = false;
    root.className = 'st' + st;
    root.innerHTML = '<div class="wr-num">' + n + '</div>' +
      '<svg class="wr-board" viewBox="-30 -16 160 172"><g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      (st === 1 ? '<g stroke="#fff" stroke-width="32">' + all + '</g><g stroke="#4b545f" stroke-width="28">' + all + '</g><g stroke="#ffd23f" stroke-width="1.6" stroke-dasharray="6 6">' + all + '</g>'
        : st === 2 ? '<g stroke="#e0d8c6" stroke-width="22">' + all + '</g>' : '') +
      '<g class="wr-ink" stroke="' + (st === 1 ? '#ffd23f' : '#2f6fe0') + '" stroke-width="' + (st === 1 ? 9 : 12) + '"></g></g>' +
      (st < 3 ? '<g class="wr-goal"></g>' : '') + (st === 1 ? '<g class="wr-place">' + carArt() + '</g>' : '') + '</svg>' +
      (st > 1 ? '<button type="button" class="wr-clear" aria-label="지우기">🧽</button>' : '') +
      '<button type="button" class="vs-out" aria-label="그만하기">✕</button>';
    marks();
    speak((job.say ? job.say + ' ' : '') + (st === 1 ? '자동차를 손가락으로 끌고 숫자 ' + n + ' 길을 따라가요' : st === 2 ? '흐린 숫자 ' + n + ' 위에 써 봐요' : '혼자서 ' + josa(n, '을', '를') + ' 써 봐요'));
    job.say = '';
  }
  // 차 자리, 깃발(획 끝), 출발점
  function marks() {
    var pts = shape(job.n)[job.k], goal = root.querySelector('.wr-goal');
    if (goal) {
      var e = pts[pts.length - 1], a = pts[0];
      goal.innerHTML = job.stage === 1 ? '<text x="' + e[0] + '" y="' + (e[1] + 5) + '" font-size="17" text-anchor="middle">🏁</text>'
        : shape(job.n).map(function (p, i) { return '<circle class="' + (i === job.k ? 'now' : '') + '" cx="' + p[0][0] + '" cy="' + p[0][1] + '" r="8.5" fill="#22c55e"/><text x="' + p[0][0] + '" y="' + (p[0][1] + 4) + '" font-size="11" font-weight="900" fill="#fff" text-anchor="middle">' + (i + 1) + '</text>'; }).join('');
    }
    place();
  }
  function place() {
    var g = root.querySelector('.wr-place');
    if (!g) return;
    var pts = shape(job.n)[job.k], i = job.i, p = pts[i], q = pts[Math.min(pts.length - 1, i + 3)], r = pts[Math.max(0, i - 3)];
    g.setAttribute('transform', 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') rotate(' + (Math.atan2(q[1] - r[1], q[0] - r[0]) * 180 / Math.PI).toFixed(1) + ')');
  }
  function lineD(pts) { return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + (pts.length === 1 ? 'h0.1' : ''); }
  function drawInk() {
    var list = job.stage === 1 ? shape(job.n).slice(0, job.k).concat(job.i ? [shape(job.n)[job.k].slice(0, job.i + 1)] : []) : job.ink;
    root.querySelector('.wr-ink').innerHTML = list.map(function (l) { return '<path d="' + lineD(l) + '"/>'; }).join('');
  }
  function at(e) {
    var m = root.querySelector('.wr-board').getScreenCTM();
    return m ? [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d] : [0, 0];
  }

  // ---------- 손가락 ----------
  function follow(p) {
    var pts = shape(job.n)[job.k], best = -1, bd = TOL;
    for (var j = job.i; j <= Math.min(pts.length - 1, job.i + LOOK); j++) {
      var d = Math.hypot(pts[j][0] - p[0], pts[j][1] - p[1]);
      if (d < bd) { bd = d; best = j; }
    }
    if (best > job.i) job.i = best;
    if (job.i >= pts.length - 4) {
      job.k++;
      job.i = 0;
      job.last = null;
      if (job.k === shape(job.n).length) { job.k--; job.i = pts.length - 1; place(); job.k++; drawDone(); return good(); }
      U.emit(state, 'good');
      drawInk();
      marks();
      speak('잘했어요. 한 번 더!');
      job.down = false; // 다음 획은 차를 다시 잡고
    }
  }
  function drawDone() { root.querySelector('.wr-ink').innerHTML = STROKES[job.n].map(function (d) { return '<path d="' + d + '"/>'; }).join(''); }
  function down(e) {
    if (!job || job.over || e.target.closest('button') || !job.n && job.n !== 0) return;
    e.preventDefault();
    var p = at(e);
    job.idle = 0;
    if (job.stage === 1) {
      var c = shape(job.n)[job.k][job.i];
      if (Math.hypot(c[0] - p[0], c[1] - p[1]) > 34) { // 차가 아닌 곳을 눌렀다: 차가 폴짝
        var car = root.querySelector('.wr-car');
        car.classList.remove('hop'); void root.offsetWidth; car.classList.add('hop');
        return;
      }
      job.down = true;
      job.last = p;
    } else {
      job.down = true;
      job.cur = [p];
      job.ink.push(job.cur);
      drawInk();
    }
  }
  function move(e) {
    if (!job || !job.down || job.over) return;
    var p = at(e);
    job.idle = 0;
    if (job.stage > 1) {
      var l = job.cur[job.cur.length - 1];
      if (Math.hypot(l[0] - p[0], l[1] - p[1]) < 1.5) return;
      // 빨리 그어도 점이 고르게
      for (var a = 1, m = Math.ceil(Math.hypot(l[0] - p[0], l[1] - p[1]) / 3); a <= m; a++) job.cur.push([l[0] + (p[0] - l[0]) * a / m, l[1] + (p[1] - l[1]) * a / m]);
      return drawInk();
    }
    var from = job.last || p, k = Math.max(1, Math.ceil(Math.hypot(p[0] - from[0], p[1] - from[1]) / 5));
    job.last = p;
    for (var i = 1; i <= k && job && job.down && !job.over; i++) follow([from[0] + (p[0] - from[0]) * i / k, from[1] + (p[1] - from[1]) * i / k]);
    if (job && !job.over) { place(); drawInk(); }
  }
  function up() { if (job) { job.down = false; job.idle = 0; } }

  // 다 쓴 것 같으면 본다: 잘 썼으면 바로, 아니면 조금 더 기다렸다가
  function check() {
    if (!job.ink.length) return;
    var ink = job.ink, ok, bad = job.idle > 2.6;
    if (job.stage === 2) {
      var g = onGuide(ink, job.n);
      ok = g.cover > 0.8 && g.clean > 0.72;
      if (!ok && bad && g.clean > 0.72 && !job.nag) { job.nag = true; job.idle = 0; return speak('좋아요! 조금 더 써 봐요'); }
    } else ok = looksLike(ink, job.n);
    if (ok) return good();
    if (!bad) return;
    // 혼내지 않고 앞 단계로 다시 보여 준다
    job.stage--;
    job.fell = true;
    job.say = '멋져요! 이번엔 같이 써 볼까요?';
    show();
  }
  function good() {
    var n = job.n, st = job.stage, before = lv(n);
    job.over = true;
    if (!Dash.numbers.isDemo()) Dash.numbers.data().write[n] = job.fell ? st : Math.max(before, st); // 어려워했으면 그 단계부터 다시
    if (!Dash.numbers.isDemo()) Dash.numbers.save();
    U.emit(state, 'arrive');
    speak(n + '! 정말 잘 썼어요');
    root.classList.add('ok');
    root.insertAdjacentHTML('beforeend', '<div class="vs-win"><b>' + '⭐'.repeat(st) + '</b></div>');
    var d = st === 1 ? STROKES[n].join('') : job.ink.map(lineD).join('');
    var g = job;
    setTimeout(function () {
      if (job !== g) return;
      if (g.done) return close({ n: n, d: d });
      // 연습: 새 단계를 해냈으면 별 하나, 세 단계를 다 하면 숫자 고르기로
      if (st > before && Dash.progress) Dash.progress.addStars(state, 1, 'write');
      if (st < 3) { job.stage = st + 1; job.over = false; show(); } else grid();
    }, 1700);
  }

  // ---------- 🎮 연습: 숫자 고르기 ----------
  function grid() {
    job = { grid: true };
    root.className = 'pick';
    var out = '';
    for (var i = 1; i <= 10; i++) { var n = i % 10; out += '<button type="button" class="wr-pick" data-n="' + n + '"><b>' + n + '</b><span>' + '⭐'.repeat(lv(n)) + '<u>' + '⭐'.repeat(3 - lv(n)) + '</u></span></button>'; }
    root.innerHTML = '<div class="wr-grid">' + out + '</div><button type="button" class="vs-out" aria-label="그만하기">✕</button>';
    speak('어떤 숫자를 써 볼까요?');
  }

  function open(o, done) {
    if (job) return;
    Dash.controls.releaseAll();
    root.hidden = false;
    job = { n: o.n, stage: Math.min(3, lv(o.n) + 1), say: o.say || '', done: done };
    show();
  }
  function close(res) {
    var done = job && job.done;
    job = null;
    root.hidden = true;
    root.innerHTML = '';
    if (done) done(res || null);
    else if (Dash.gifts) Dash.gifts.offer();
  }

  Dash.write = {
    init: function (s) {
      state = s;
      root = document.getElementById('write');
      root.addEventListener('pointerdown', down);
      window.addEventListener('pointermove', move);
      ['pointerup', 'pointercancel', 'blur'].forEach(function (t) { window.addEventListener(t, up); });
      root.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b || !job) return;
        if (b.classList.contains('vs-out')) return job.done || job.grid || job.over ? close(null) : grid();
        if (b.classList.contains('wr-clear') && !job.over) { job.ink = []; job.idle = 0; return drawInk(); }
        if (b.classList.contains('wr-pick')) {
          var n = +b.getAttribute('data-n');
          job = { n: n, stage: lv(n) >= 3 ? 1 : lv(n) + 1, say: '' };
          show();
        }
      });
    },
    STROKES: STROKES, scores: scores, looksLike: looksLike, onGuide: onGuide, shape: shape,
    // 아직 덜 익힌 숫자 가운데 하나 (1~9)
    pick: function () {
      var best = 9, list = [];
      for (var i = 1; i < 10; i++) { if (lv(i) < best) { best = lv(i); list = []; } if (lv(i) === best) list.push(i); }
      return list[Math.floor(Math.random() * list.length)];
    },
    // 쓴 모양을 다른 그림에 넣을 때 (연·비행기): 가운데 (0,0), 높이 size
    art: function (res, size, color, width) {
      return '<g transform="scale(' + size / 140 + ') translate(-50 -70)" fill="none" stroke="' + color + '" stroke-width="' + (width || 18) + '" stroke-linecap="round" stroke-linejoin="round"><path d="' + res.d + '"/></g>';
    },
    open: open,
    practice: function () {
      if (job) return;
      Dash.controls.releaseAll();
      root.hidden = false;
      grid();
    },
    isOpen: function () { return !!job; },
    update: function (s, dt) {
      if (!job) return;
      if (s.restDue) return close(null);
      if (job.grid || job.over || job.down) return;
      job.idle += dt;
      if (job.stage > 1 && job.idle > 0.9) check();
    }
  };
})(window.Dash);
