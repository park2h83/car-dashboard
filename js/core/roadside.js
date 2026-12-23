// 길 위의 물건과 표지판 이벤트: 신호등, 횡단보도(건너는 사람), 과속방지턱, 야생동물(고라니),
// 오리 가족, 공사 구간(라바콘), 낙석, 굽은 길, 미끄럼 주의.
// 갈림길(사거리·삼거리)의 신호등·일시정지, 철길 건널목(기차), 요금소, 자전거, 옆바람도 여기.
// 표지판마다 꼭 그 일이 일어난다 (사용자 요청): 새 표지판은 signs.js 그림 → 여기 type → scene/crossart 그림 → autopilot 반응.
// 달리는 동안 앞쪽에 하나씩 생겨나고, 표지판이 먼저 보인 뒤 실제 일이 일어난다.
//
// 위치 단위는 m. obj.at 은 state.roadDist(내 차 앞 범퍼가 달려온 거리) 기준의 위치,
// mover.x 는 도로 왼쪽 끝(중앙선)부터의 가로 위치.
(function (Dash) {
  'use strict';

  var U = Dash.util;

  var LANE_W = 3.5;
  var SIGN_SHOW = 250;              // 표지판이 보이기 시작하는 거리
  // 물건 사이 간격 (설정의 이벤트 빈도에 따라)
  var GAPS = { few: [600, 1000], normal: [380, 700], many: [240, 480] };
  var FIRST = [200, 400];           // 시작하거나 길을 꺾은 뒤 첫 물건까지
  var LOOKAHEAD = 700;              // 이만큼 앞까지 미리 만들어 둔다
  var KEEP_BEHIND = 40;
  var LIGHT_TIMES = { green: 10, yellow: 3, red: 9 };
  var NEXT_PHASE = { green: 'yellow', yellow: 'red', red: 'green' };
  var SPEEDS = { person: 1.4, deer: 4.5, duck: 0.8, bike: 3.2 };
  var BUMP_SAFE_SPEED = 35;
  var BLOCK_HALF_WIDTH = 2.3;       // 내 차 가운데에서 이만큼 안에 있으면 막힌 것

  // 도로 종류별로 나올 수 있는 것 (종류는 road.js 구간의 scene — 길가 풍경과 같은 이름)
  var CITY = ['light', 'light', 'light', 'crosswalk', 'bump', 'work', 'bike'];
  var CROSS_SCENES = { city: 1, apt: 1, village: 1, school: 1, airport: 1, amuse: 1 }; // 신호등이 사거리에 서는 곳
  var JUNCTION_GAP = 5.5;           // 정지선에서 가로지르는 길까지 (횡단보도 자리)
  var CAR_COLORS = ['#d9534f', '#3a7bd5', '#f2c230', '#e9edf2', '#4a505a', '#2fbf71', '#ff8c42'];
  var POOLS = {
    village: ['bump', 'bump', 'crosswalk', 'crosswalk', 'bike', 'stop'],
    school: ['crosswalk', 'bump', 'light'],
    city: CITY,
    apt: CITY,
    river: ['work', 'curve', 'curve', 'wind', 'bike'],          // 강변도로: 강을 따라 굽은 길
    bridge: ['wind'],                                    // 다리 위에는 옆바람만
    highway: ['animal', 'work', 'rock', 'curve', 'curve', 'wind'],
    country: ['animal', 'rail', 'rail', 'curve', 'work', 'ducks', 'stop'],
    forest: ['animal', 'animal', 'curve', 'rail', 'rock'],
    sea: ['curve', 'curve', 'crosswalk', 'wind', 'bike'],
    airport: ['light', 'work'],
    amuse: ['crosswalk', 'crosswalk', 'bump', 'light'],
    zoo: ['crosswalk', 'bump', 'ducks'],
    park: ['ducks', 'bike', 'bike', 'bump', 'crosswalk'],
    lot: ['ducks', 'ducks', 'bump'],
    station: [],
    tunnel: []
  };

  var nextId = 1;
  var nextSpawn = null;
  var gustT = 0;
  var lastHighway = false;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function dist(s, o) { return o.at - s.roadDist; }
  function has(o, arm) { return o.cross && o.cross[arm]; }
  function width(o) { return o.lanes * LANE_W; }
  function kid() { return U.kidCall(); }

  function kindOf(seg) {
    if (seg.station) return 'station';
    if (seg.limit <= 20 && !seg.school) return 'lot'; // 주차장: 풍경이 무엇이든 천천히, 오리 가족
    return seg.scene || 'city';
  }

  // d m 앞이 어느 구간인지
  function segAt(s, d) {
    var remain = Dash.road.remaining(s) * 1000;
    if (d < remain) return s.road.cur;
    var up = Dash.road.upcoming(s);
    for (var i = 0; i < up.length; i++) {
      remain += up[i].km * 1000;
      if (d < remain) return up[i];
    }
    return up[up.length - 1] || s.road.cur;
  }

  function make(s, d, forcedType) {
    var seg = segAt(s, d);
    var type = forcedType || pick(POOLS[kindOf(seg)] || []);
    if (!type) return null;
    if (!forcedType && s.rainLevel > 0.2 && Math.random() < 0.25) type = 'slippery';
    if ((type === 'work' || type === 'rock') && seg.lanes < 2) type = 'bump';
    var o = { id: nextId++, type: type, at: s.roadDist + d, name: Dash.signs.NAMES[type], lanes: seg.lanes, movers: [], said: {}, length: 0 };
    if (type === 'light') {
      o.phase = pick(['green', 'red', 'red', 'yellow']);
      o.t = rand(1, LIGHT_TIMES[o.phase]);
      // 시내 신호등은 사거리에 (앞에서 곧 터널·다리로 바뀌는 곳은 빼고)
      if (CROSS_SCENES[seg.scene] && segAt(s, d + 60) === seg && !seg.tunnel) setCross(o, { L: 1, R: 1 });
    } else if (type === 'crosswalk') {
      o.willCross = true; // 표지판이 있으면 꼭 사람이 건넌다
    } else if (type === 'animal') {
      o.willJump = Math.random() < 0.95;
      o.length = 400;
    } else if (type === 'work') {
      o.lane = seg.lanes - 1;
      o.length = 120;
    } else if (type === 'rock') {
      o.lane = Math.floor(Math.random() * seg.lanes);
      o.length = 3;
    } else if (type === 'curve') {
      o.dir = Math.random() < 0.5 ? -1 : 1;
      o.length = 350;
    } else if (type === 'slippery') {
      o.length = 300;
    } else if (type === 'wind') {
      o.length = 260;
      o.dir = Math.random() < 0.5 ? -1 : 1;
    } else if (type === 'rail') {
      o.phase = 'open';
      o.arm = 0; // 차단기: 0 올라감 ~ 1 내려옴
      o.dir = Math.random() < 0.5 ? -1 : 1;
    } else if (type === 'toll') {
      o.arm = 1;
    } else if (type === 'stop') {
      setCross(o, { L: 1, R: 1 });
    }
    return o;
  }

  // ---- 갈림길 ----
  // o.cross = { L, R, end }: 왼쪽·오른쪽 길이 있는지, 앞이 막혔는지(삼거리). o.flow = 가로지르는 차들
  function setCross(o, arms) {
    o.cross = arms;
    o.flow = o.flow || [];
    if (o.type !== 'stop') o.sign = arms.end ? 'tee' : arms.L && arms.R ? 'cross' : arms.L ? 'sideL' : 'sideR';
  }

  // 지금 구간 끝의 갈림길(road.js jct)을 길 위의 물건으로: 시내는 신호등, 동네·시골은 일시정지, 큰길은 옆길만
  function syncJunction(s) {
    var cur = s.road.cur, rem = Dash.road.remaining(s) * 1000;
    var j = s.objects.filter(function (o) { return o.jend; })[0];
    var arms = cur.tunnel || cur.turn === 'arrive' ? null : Dash.road.armsOf(cur.jct);
    if (!arms || rem > LOOKAHEAD) { if (j) s.objects.splice(s.objects.indexOf(j), 1); return; }
    var at = s.roadDist + rem - JUNCTION_GAP;
    if (j && Math.abs(j.at - at) > 2 && dist(s, j) > 0) { // 경로가 바뀌어 구간이 짧아졌다
      s.objects.splice(s.objects.indexOf(j), 1);
      j = null;
    }
    if (!j) {
      if (rem < 25) return;
      var both = arms.L && arms.R, sc = cur.scene;
      var type = !both ? 'junction' : (sc === 'city' || sc === 'apt' || sc === 'airport' || sc === 'amuse') ? 'light' : 'stop';
      // 갈림길 가까이의 다른 것은 치운다 (한 번에 하나씩)
      s.objects = s.objects.filter(function (o) { return dist(s, o) < 0 || o.at + o.length < at - 90; });
      j = make(s, at - s.roadDist, type);
      j.jend = true;
      s.objects.push(j);
      nextSpawn = Math.max(nextSpawn, at + 150);
    }
    setCross(j, arms);
  }

  // 가로지르는 차: 내 신호가 빨간불일 때, 일시정지 표지판 앞에 왔을 때
  function updateFlow(s, o, dt) {
    var d = dist(s, o), w = width(o);
    o.flowT = (o.flowT || 0) - dt;
    var go = o.type === 'light' ? o.phase === 'red' && o.t > 4.2 && d < 170
      : o.type === 'stop' && d > 0 && d < 80 && (o.flowN || 0) < 2;
    if (go && o.flowT <= 0 && has(o, 'L') && has(o, 'R')) {
      var right = Math.random() < 0.5;
      o.flowN = (o.flowN || 0) + 1;
      o.flowT = rand(1.2, 2.6);
      var kind = pick(['car', 'car', 'car', 'bus', 'truck', 'bike']);
      o.flow.push({ id: nextId++, x: right ? -30 : w + 30, dir: right ? 1 : -1, v: kind === 'bike' ? 7 : 11, kind: kind, color: pick(CAR_COLORS) });
    }
    // 내가 지나가는 중이면 아직 안 들어온 차는 길 밖에서 기다려 준다 (부딪히지 않게)
    var mine = d < 6 && d > -18 && s.speed > 3;
    o.flow.forEach(function (c) {
      var gapIn = c.dir > 0 ? -1.5 - c.x : c.x - w - 1.5;
      if (mine && gapIn > -1 && gapIn < 14) return;
      c.x += c.dir * c.v * dt;
    });
    o.flow = o.flow.filter(function (c) { return c.x > -45 && c.x < w + 45; });
  }

  // 철길 건널목: 가까이 가면 땡땡땡 차단기가 내려오고 기차가 지나간 다음 열린다
  var TRAIN_LEN = 60, TRAIN_V = 17;
  function updateRail(s, o, dt) {
    var d = dist(s, o), w = width(o), ap = s.autopilot.on;
    if (o.phase === 'open') {
      o.arm = U.moveToward(o.arm, 0, dt * 0.9);
      if (!o.started && d < 170 && d > 60 && s.speed > 3) {
        o.started = true;
        o.phase = 'closed';
        o.t = 0;
        o.bellT = 0;
        U.announce(s, ap ? '🤖 기차가 와요. 멈출게요' : '🚂 기차가 와요! 멈춰요', ap ? '기차가 와요. 멈출게요' : '땡땡땡! 기차가 와요. 멈춰서 기다려요');
      }
      return;
    }
    o.t += dt;
    o.arm = U.moveToward(o.arm, 1, dt * 0.7);
    if ((o.bellT -= dt) <= 0) { o.bellT = 0.55; U.emit(s, 'rail-bell'); }
    // 내 차가 가까이 왔거나 한참 기다리게 했으면 기차 출발 (빈 건널목만 보고 지나치지 않게)
    if (!o.train && o.t > 2.5 && (d < 60 || o.t > 9)) {
      o.train = { x: o.dir > 0 ? -45 : w + 45, dir: o.dir };
      U.emit(s, 'train');
    }
    if (d > 0 && d < 45 && s.speed < 2) o.waited = true;
    if (o.train) {
      o.train.x += o.dir * TRAIN_V * dt;
      if (o.dir > 0 ? o.train.x - TRAIN_LEN > w + 30 : o.train.x + TRAIN_LEN < -30) {
        o.train = null;
        o.phase = 'open';
        if (o.waited && !ap) {
          U.announce(s, '🚂 기차가 지나갔어요! 출발~', '기차가 지나갔어요. ' + kid() + ', 잘 기다렸어. 출발!');
          U.emit(s, 'good');
        } else if (d > 0) U.say(s, '🚂 기차가 지나갔어요! 출발~');
      }
    }
  }

  // ---- 움직이는 것들 (사람, 고라니, 오리) ----

  function startMovers(o, kind, count) {
    var fromLeft = Math.random() < 0.5;
    var w = width(o);
    for (var i = 0; i < count; i++) {
      var behind = i * (kind === 'duck' ? 0.7 : kind === 'bike' ? 3.4 : 1.2);
      o.movers.push({
        kind: kind, baby: kind === 'duck' && i > 0,
        x: fromLeft ? -1.5 - behind : w + 1.5 + behind,
        vx: (fromLeft ? 1 : -1) * SPEEDS[kind] * (kind === 'person' ? rand(0.85, 1.15) : 1)
      });
    }
    o.started = true;
  }

  function moversOnRoad(o) {
    var w = width(o);
    return o.movers.some(function (m) { return m.x > -0.6 && m.x < w + 0.6; });
  }

  function updateMovers(s, o, dt) {
    var w = width(o);
    o.movers.forEach(function (m) { m.x += m.vx * dt; });
    o.movers = o.movers.filter(function (m) { return m.vx > 0 ? m.x < w + 2.5 : m.x > -2.5; });
  }

  // ---- 말하기 ----

  function signMessage(s, o) {
    var ap = s.autopilot.on;
    switch (o.type) {
      case 'animal':
        U.emit(s, 'sign');
        return U.announce(s, '🦌 야생동물 주의구간이에요. 조심!', '야생동물 주의구간입니다. 고라니가 나올 수 있어요');
      case 'ducks':
        U.emit(s, 'sign');
        return U.announce(s, '🦆 오리 가족이 사는 곳이에요', '오리 가족이 건너는 곳이에요. 천천히 가요');
      case 'work':
        U.emit(s, 'sign');
        return U.announce(s, '🚧 앞에 공사 중이에요!', '전방 공사 구간입니다. 차선을 바꿔 주세요');
      case 'rock':
        U.emit(s, 'sign');
        return U.announce(s, '🪨 낙석 주의! 길에 돌이 있을 수 있어요', '낙석 주의 구간입니다');
      case 'curve':
        U.emit(s, 'sign');
        return U.say(s, '↪ 굽은 길이에요. 천천히 가요');
      case 'slippery':
        U.emit(s, 'sign');
        return U.announce(s, '💧 미끄럼 주의! 천천히 가요', '길이 미끄러워요. 천천히 가요');
      case 'bike':
        U.emit(s, 'sign');
        return U.announce(s, '🚲 자전거가 건너요. 조심!', '자전거가 다니는 길이에요. 조심해요');
      case 'rail':
        U.emit(s, 'sign');
        return U.announce(s, '🚂 앞에 철길이 있어요', '앞에 철길 건널목이 있어요. 기차가 올 수 있어요');
      case 'toll':
        U.emit(s, 'sign');
        return U.announce(s, '🎫 요금소예요. 천천히~', '요금소가 있어요. 천천히 지나가요');
      case 'wind':
        U.emit(s, 'sign');
        return U.announce(s, '🌬️ 바람이 세게 불어요!', '옆바람이 부는 곳이에요. 천천히 가요');
      case 'stop':
        U.emit(s, 'sign');
        return ap ? null : U.announce(s, '🛑 멈춤 표지판이에요. 멈췄다 가요', '멈춤 표지판이에요. 멈췄다가 출발해요');
      case 'bump':
        if (s.speed > BUMP_SAFE_SPEED && !ap) U.say(s, '과속방지턱이 있어요. 천천히!');
        return;
      case 'light':
        if (o.phase !== 'green' && !ap) U.say(s, '🔴 빨간불이에요. 멈출 준비!');
        return;
    }
  }

  function onPhaseChange(s, o) {
    var d = dist(s, o);
    if (o.phase === 'green') {
      o.crossed = false;
      if (o.waited && d > -2 && d < 45) {
        if (s.autopilot.on) U.announce(s, '🤖 초록불이에요. 출발할게요');
        else {
          U.say(s, '🟢 초록불! ' + kid() + ', 잘 기다렸어! 출발~');
          U.emit(s, 'good');
        }
      }
      o.waited = false;
    } else if (o.phase === 'red' && d > 0 && d < 120 && s.speed > 5 && !s.autopilot.on) {
      U.say(s, '🔴 빨간불로 바뀌었어요. 멈춰요!');
    }
  }

  function onPass(s, o) {
    if (o.type === 'light' && o.phase === 'red' && !s.autopilot.on) {
      U.emit(s, 'chime');
      U.emit(s, 'redlight'); // 운전 점수 (score.js)
      U.say(s, '🚦 빨간불에 지나갔어요! 다음엔 꼭 멈춰요');
    }
    if (o.type === 'stop' && !o.stopped && !s.autopilot.on) U.say(s, '🛑 다음엔 멈췄다 가 봐요');
    if (o.type === 'toll') {
      U.emit(s, 'ding');
      U.say(s, '🎫 띵동! 통과했어요');
    }
    if (o.type === 'bump') {
      var hard = s.speed > BUMP_SAFE_SPEED;
      U.emit(s, 'bump', { hard: hard });
      if (hard) {
        s.shake = 0.6;
        U.say(s, '쿵! 😵 방지턱은 천천히 넘어요');
      }
    }
  }

  function updateObject(s, o, dt) {
    var d = dist(s, o);
    var ap = s.autopilot.on;

    if (o.type === 'light') {
      // 빨간불 문제를 푸는 동안은 2초 남은 데서 기다려 준다 (js/numbers.js)
      if (!(o.hold && o.phase === 'red' && o.t < 2)) o.t -= dt;
      if (o.t <= 0) {
        o.phase = NEXT_PHASE[o.phase];
        o.t = LIGHT_TIMES[o.phase];
        onPhaseChange(s, o);
      }
      // 차 신호가 빨간불이면 사람이 건넌다
      if (o.phase === 'red' && !o.crossed && d < 200 && d > -5) {
        startMovers(o, 'person', 1 + Math.floor(Math.random() * 3));
        o.crossed = true;
      }
      if (o.phase === 'red' && s.speed < 1 && d > 0 && d < 30) o.waited = true;
    } else if (o.type === 'stop') {
      if (!o.stopped && d > -1 && d < 26 && s.speed < 1.5) {
        o.stopped = true;
        if (!ap) {
          U.announce(s, '👍 잘 멈췄어요! 살펴보고 출발~', '잘 멈췄어요. 차가 지나가면 출발해요');
          U.emit(s, 'good');
        }
      }
    } else if (o.type === 'rail') {
      updateRail(s, o, dt);
    } else if (o.type === 'toll') {
      if (d < 22 || (d < 48 && s.speed < 36)) o.arm = U.moveToward(o.arm, 0, dt * 2.2);
    } else if (o.type === 'wind') {
      if (d < 0 && d > -o.length && (o.puffT = (o.puffT || 0) - dt) <= 0) { o.puffT = rand(2.2, 3.6); U.emit(s, 'wind'); }
    } else if (o.type === 'bike' && !o.started && d < 110) {
      startMovers(o, 'bike', 2);
      U.say(s, ap ? '🤖 🚲 자전거가 건너요. 기다릴게요' : '🚲 자전거가 건너요! 멈춰요');
    } else if (o.type === 'crosswalk' && o.willCross && !o.started && d < 130) {
      startMovers(o, 'person', 1 + Math.floor(Math.random() * 2));
      if (d > 0) {
        if (ap) U.announce(s, '🤖 사람이 건너요. 기다릴게요');
        else U.say(s, '🚶 사람이 건너고 있어요. 멈춰요!');
      }
    } else if (o.type === 'animal' && o.willJump && !o.started && d < 85 && d > 25) {
      startMovers(o, 'deer', 1);
      U.emit(s, 'animal');
      if (ap) U.announce(s, '🤖 고라니다! 멈출게요');
      else U.announce(s, '🦌 고라니가 나타났어요! 브레이크!', '고라니가 나타났어요. 브레이크를 밟아요');
    } else if (o.type === 'ducks' && !o.started && d < 140) {
      startMovers(o, 'duck', 4);
      U.emit(s, 'quack');
      U.say(s, '🦆 오리 가족이 건너가요! 기다려 줘요');
    }

    if (o.flow) updateFlow(s, o, dt);

    if (o.movers.length) {
      var blocking = moversOnRoad(o);
      if (blocking && s.speed < 3 && d > 0 && d < 40) o.waitedMovers = true;
      updateMovers(s, o, dt);
      if (o.waitedMovers && !moversOnRoad(o)) {
        o.waitedMovers = false;
        if (o.type === 'ducks') {
          U.emit(s, 'quack');
          U.say(s, '🦆 꽥꽥! 오리 가족이 고맙대요');
        } else if (!ap) {
          U.say(s, '👍 ' + U.kid() + ' 최고! 잘 기다렸어요');
          U.emit(s, 'good');
        }
      }
    }

    if (!o.said.sign && d < SIGN_SHOW) {
      o.said.sign = true;
      if (Dash.signbook) Dash.signbook.see(s, o.sign || o.type); // 표지판 도감 (js/signbook.js)
      signMessage(s, o);
    }
    if (o.lastD > 0 && d <= 0) onPass(s, o);
    o.lastD = d;
  }

  // 내 차선을 막고 있는 가장 가까운 것
  function findObstacle(s) {
    var xe = (s.laneX + 0.5) * LANE_W;
    var lanes = [Math.floor(s.laneX), Math.ceil(s.laneX)];
    var best = null;
    s.objects.forEach(function (o) {
      var d = dist(s, o);
      if (d > 250 || d < -(o.length || 2)) return;
      var gap = null;
      if ((o.type === 'work' || o.type === 'rock') && lanes.indexOf(o.lane) >= 0) gap = Math.max(0.5, d);
      if (o.type === 'rail' && o.phase === 'closed' && d > -1) gap = Math.max(0.5, d);
      o.movers.forEach(function (m) {
        if (d > -2 && Math.abs(m.x - xe) < BLOCK_HALF_WIDTH) gap = Math.max(0.5, d);
      });
      if (gap != null && (!best || gap < best.gap)) best = { gap: gap, kind: o.type, name: o.name, id: 'o' + o.id };
    });
    return best;
  }

  function stopsTraffic(o) {
    return (o.type === 'light' && o.phase !== 'green') || (o.type === 'rail' && o.phase === 'closed') || moversOnRoad(o);
  }

  Dash.roadside = {
    _make: make, // 확인용
    LANE_W: LANE_W,
    moversOnRoad: moversOnRoad,
    stopsTraffic: stopsTraffic,

    update: function (s, dt) {
      if (nextSpawn == null) nextSpawn = s.roadDist + rand(FIRST[0], FIRST[1]);
      syncJunction(s);
      while (nextSpawn < s.roadDist + LOOKAHEAD) {
        // 갈림길 바로 앞에는 다른 것을 두지 않는다
        var cur = s.road.cur, end = Dash.road.remaining(s) * 1000 - (nextSpawn - s.roadDist);
        var o = cur.jct && end > -40 && end < 130 ? null : make(s, nextSpawn - s.roadDist);
        if (o) s.objects.push(o);
        var gap = GAPS[s.eventRate] || GAPS.few;
        nextSpawn += rand(gap[0], gap[1]);
      }

      s.objects.forEach(function (o) { updateObject(s, o, dt); });
      s.objects = s.objects.filter(function (o) { return dist(s, o) + o.length > -KEEP_BEHIND; });

      // 계기판에 보여줄 다음 표지판·신호등
      s.nextSign = null;
      s.nextLight = null;
      var curveTarget = 0, windy = 0;
      s.objects.forEach(function (o) {
        var d = dist(s, o);
        if (d > -o.length && d < SIGN_SHOW && (!s.nextSign || d < s.nextSign.dist)) {
          s.nextSign = { type: o.sign || o.type, name: Dash.signs.NAMES[o.sign || o.type], dist: Math.max(0, d) };
        }
        if (o.type === 'light' && d > -3 && d < 200 && (!s.nextLight || d < s.nextLight.dist)) {
          s.nextLight = { phase: o.phase, dist: Math.max(0, d), t: o.t };
        }
        if (o.type === 'curve' && d < 120 && d > -o.length) curveTarget = o.dir;
        if (o.type === 'wind' && d < 0 && d > -o.length) windy = o.dir;
      });
      s.curve += (curveTarget - s.curve) * Math.min(1, dt * 0.7);
      gustT += dt;
      s.gust += (windy * (0.55 + 0.45 * Math.sin(gustT * 2.1)) * Math.min(1, s.speed / 30) - s.gust) * Math.min(1, dt * 2.5);
      s.obstacle = findObstacle(s);
      s.shake = Math.max(0, s.shake - dt);
    },

    // 길을 꺾으면 앞에 있던 물건은 옛길 것이라 지운다
    onSegmentChange: function (s, turn, next) {
      if (turn === 'left' || turn === 'right') {
        s.objects = s.objects.filter(function (o) { return dist(s, o) < 0 && !o.cross && o.type !== 'rail'; });
        nextSpawn = s.roadDist + rand(FIRST[0], FIRST[1]);
      }
      s.objects.forEach(function (o) { o.jend = false; }); // 곧게 지나온 갈림길은 뒤로 멀어질 때까지 그려 둔다
      // 고속도로에 들어서면 요금소
      if (next.scene === 'highway' && next.km >= 2 && !lastHighway) {
        s.objects = s.objects.filter(function (o) { return dist(s, o) < 100 || dist(s, o) > 420; });
        s.objects.push(make(s, 280, 'toll'));
        nextSpawn = Math.max(nextSpawn, s.roadDist + 480);
      }
      lastHighway = next.scene === 'highway' || (next.tunnel && lastHighway);
      if (Dash.signbook && (next.school || next.tunnel || next.station)) Dash.signbook.see(s, next.school ? 'school' : next.tunnel ? 'tunnel' : 'station');
      // 주유소 구간 끝에는 주유소 건물이 있다
      if (next.station) {
        var st = make(s, next.km * 1000 - 5, 'station');
        st.length = 20;
        s.objects.push(st);
      }
      // 어린이 보호구역에는 꼭 횡단보도가 있다
      if (next.school) {
        var cw = make(s, rand(120, 180), 'crosswalk');
        cw.willCross = true;
        s.objects.push(cw);
        nextSpawn = Math.max(nextSpawn, cw.at + 150);
      }
    },

    // 다른 차가 서야 하는 정지선까지 거리 (서지 않아도 되면 null)
    stopLineFor: function (s, car) {
      var best = null;
      s.objects.forEach(function (o) {
        if (!stopsTraffic(o)) return;
        var line = dist(s, o) - car.gap - 3;
        if (line > -1 && line < 60 && (best == null || line < best)) best = line;
      });
      return best;
    },

    // 그 차선이 차 앞 range m 안에서 막혀 있는지 (공사·낙석)
    laneBlocked: function (s, lane, fromGap, range) {
      return s.objects.some(function (o) {
        if ((o.type !== 'work' && o.type !== 'rock') || o.lane !== lane) return false;
        var d = dist(s, o) - fromGap;
        return d < range && d > -o.length;
      });
    },

    // 다가오는 것들 (자율주행이 보고 판단한다)
    ahead: function (s, range) {
      return s.objects.filter(function (o) {
        var d = dist(s, o);
        return d > -o.length && d < range;
      }).map(function (o) { return { obj: o, d: dist(s, o) }; });
    }
  };
})(window.Dash = window.Dash || {});
