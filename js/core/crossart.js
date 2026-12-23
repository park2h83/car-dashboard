// 갈림길(사거리·삼거리)·철길 건널목·요금소·옆바람 그림 (js/core/scene.js 가 부른다. 물건은 js/core/roadside.js).
// k = 도로 화면의 도구 모음 { proj, strip, ground, path, item, shape, F, NEAR, LANE_W, w(도로 너비), z(o) 물건까지 거리 }
(function (Dash) {
  'use strict';

  var GAP = 5.5, SIDE_W = 12;       // 정지선 → 가로지르는 길, 그 길의 너비 (m)
  var FARX = 85;
  function f1(n) { return n.toFixed(1); }

  // ---- 옆에서 본 차 (단위 m, 오른쪽을 본다) ----
  function wheel(x, r) { return '<circle cx="' + x + '" cy="' + -r + '" r="' + r + '" fill="#1b1e23"/><circle cx="' + x + '" cy="' + -r + '" r="' + r * 0.45 + '" fill="#c3cad2"/>'; }
  function sideCar(kind, color) {
    if (kind === 'bus') {
      return '<rect x="-5" y="-3.1" width="10" height="2.7" rx="0.35" fill="' + color + '"/><path d="M-4.6 -2.7H4.7V-1.6H-4.6Z" fill="#26313d"/>' +
        '<path d="M-2.4 -2.7v1.1M0 -2.7v1.1M2.4 -2.7v1.1" stroke="' + color + '" stroke-width="0.18"/>' + wheel(-3, 0.5) + wheel(3.1, 0.5);
    }
    if (kind === 'truck') {
      return '<rect x="-3.8" y="-3" width="5.2" height="2.4" fill="#eef1f4"/><path d="M1.6 -0.5V-2.4H2.9L3.8 -1.5V-0.5Z" fill="' + color + '"/><path d="M2 -2.1H2.8L3.4 -1.5H2Z" fill="#26313d"/>' +
        '<rect x="-3.8" y="-0.75" width="7.6" height="0.25" fill="#4a505a"/>' + wheel(-2.5, 0.45) + wheel(2.6, 0.45);
    }
    if (kind === 'bike') return bikeSvg(color, 0);
    return '<path d="M-2.2 -0.35V-0.85Q-2.1 -1.05 -1.5 -1.05L-0.9 -1.5H0.6L1.3 -1Q2.1 -0.95 2.2 -0.7V-0.35Z" fill="' + color + '"/>' +
      '<path d="M-1.1 -1.05L-0.75 -1.38H-0.05V-1.05ZM0.1 -1.05V-1.38H0.5L0.98 -1.05Z" fill="#26313d"/><rect x="1.95" y="-0.8" width="0.25" height="0.16" fill="#fff6c8"/>' +
      wheel(-1.35, 0.33) + wheel(1.35, 0.33);
  }

  // 자전거 탄 사람 (오른쪽을 본다)
  function bikeSvg(shirt, step) {
    var a = Math.sin(step) * 0.13;
    return '<g fill="none" stroke="#22262c" stroke-width="0.06"><circle cx="-0.52" cy="-0.34" r="0.33"/><circle cx="0.52" cy="-0.34" r="0.33"/></g>' +
      '<path d="M-0.52 -0.34L-0.2 -0.85H0.38L0.52 -0.34M0.38 -0.85L0.34 -1.05H0.5M-0.2 -0.85L0.02 -0.34L0.38 -0.85" fill="none" stroke="#e8483f" stroke-width="0.07"/>' +
      '<path d="M-0.16 -0.95L' + f1(0.1) + ' ' + (-0.6 + a).toFixed(2) + 'L0.02 ' + (-0.3 + a).toFixed(2) + '" fill="none" stroke="#2b2f36" stroke-width="0.12" stroke-linecap="round"/>' +
      '<path d="M-0.18 -0.98L0.06 -1.45L0.42 -1.08" fill="none" stroke="' + shirt + '" stroke-width="0.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="0.14" cy="-1.68" r="0.15" fill="#f1c7a3"/><path d="M-0.04 -1.7a0.18 0.18 0 0 1 0.36 0z" fill="#3d8bff"/>';
  }

  // 기차 한 칸 (길이 15m, 오른쪽이 앞)
  function trainCar(first, i) {
    var c = ['#3a7bd5', '#f2c230', '#2fbf71', '#ff7ab6'][i % 4];
    var body = first ? 'M-7.4 -0.7V-3.7H4.2Q7 -3.5 7.6 -1.6V-0.7Z' : 'M-7.4 -0.7V-3.7H7.4V-0.7Z';
    return '<path d="' + body + '" fill="#f4f6f8"/><path d="M-7.4 -1.7H' + (first ? 7.55 : 7.4) + 'V-1.2H-7.4Z" fill="' + c + '"/>' +
      '<path d="M-6.6 -3.2h2.2v1h-2.2zM-3.6 -3.2h2.2v1h-2.2zM-0.6 -3.2h2.2v1h-2.2z' + (first ? 'M4 -3.2h0.5Q6 -3 6.4 -2.2H4z' : 'M2.4 -3.2h2.2v1h-2.2zM5 -3.2h1.7v1h-1.7z') + '" fill="#26313d"/>' +
      wheel(-5.4, 0.42) + wheel(-3.9, 0.42) + wheel(3.6, 0.42) + wheel(5.1, 0.42) +
      (first ? '<circle cx="7.1" cy="-1.95" r="0.22" fill="#fff6c8"/>' : '');
  }

  // 막다른 삼거리의 큰 방향 안내판: ◀ ▶ (가기로 한 쪽은 초록)
  function teeBoard(dir) {
    function tri(d) { return '<path d="M' + d * 2.5 + ' -2.1L' + d * 1.25 + ' -2.95V-2.45H' + d * 0.35 + 'V-1.75H' + d * 1.25 + 'V-1.25Z" fill="' + (dir === d ? '#39ff6a' : '#fff') + '"/>'; }
    return '<path d="M-2 0V-1.4M2 0V-1.4" stroke="#6b7480" stroke-width="0.16"/><rect x="-3" y="-3.3" width="6" height="2.4" rx="0.25" fill="#1f5fd1" stroke="#fff" stroke-width="0.12"/>' + tri(-1) + tri(1);
  }

  function streetZ(k, o) { var z = k.z(o) + GAP; return [z, z + SIDE_W]; }
  function arrow(k, cx, za, dir, alpha) {
    var pts = dir ? [[-0.3, 0], [0.3, 0], [0.3, 7], [0.8, 7], [0.8, 5.6], [1.6, 8], [0.8, 10.4], [0.8, 9], [-0.3, 9]]
      : [[-0.25, 0], [0.25, 0], [0.25, 6.4], [0.8, 6.4], [0, 10], [-0.8, 6.4], [-0.25, 6.4]];
    return '<path d="' + k.ground(pts.map(function (p) { return [cx + (dir || 1) * p[0], za + p[1]]; })) + '" fill="rgba(255,255,255,' + alpha + ')"/>';
  }

  Dash.crossart = {
    SIDE_W: SIDE_W,
    bike: bikeSvg,
    sideCar: sideCar,

    // 이번 프레임에 길가 풍경을 비워 둘 곳 [{ z0, z1, L, R, end }]
    streets: function (k, s) {
      var out = [];
      s.objects.forEach(function (o) {
        var z;
        if (o.cross) { z = streetZ(k, o); if (z[0] < 260 && z[1] > k.NEAR) out.push({ z0: z[0], z1: z[1], L: o.cross.L, R: o.cross.R, end: o.cross.end }); }
        else if (o.type === 'rail') { z = k.z(o); if (z < 260 && z + 6 > k.NEAR) out.push({ z0: z + 0.5, z1: z + 6, L: 1, R: 1 }); }
      });
      return out;
    },

    // 바닥
    groundSvg: function (k, s) {
      var out = '', w = k.w, cur = s.road.cur;
      s.objects.forEach(function (o) {
        if (o.cross) {
          var z = streetZ(k, o), c = o.cross;
          if (z[0] > 240 || z[1] < k.NEAR + 0.2) return;
          var x0 = c.L ? -FARX : -0.6, x1 = c.R ? w + FARX : w + 0.6, zm = (z[0] + z[1]) / 2;
          out += '<path class="rd-surface" d="' + k.ground([[x0, z[0]], [x1, z[0]], [x1, z[1]], [x0, z[1]]]) + '"/>';
          var lines = '', edge = '';
          [[c.L, -2.5, -1], [c.R, w + 2.5, 1]].forEach(function (a) {
            if (!a[0] || zm < k.NEAR + 0.3) return;
            var xa = a[1], xb = xa + a[2] * (FARX - 6);
            lines += k.ground([[xa, zm - 0.1], [xb, zm - 0.1], [xb, zm + 0.1], [xa, zm + 0.1]]);
            if (z[0] > k.NEAR) edge += k.ground([[xa, z[0] + 0.2], [xb, z[0] + 0.2], [xb, z[0] + 0.35], [xa, z[0] + 0.35]]);
          });
          out += '<path class="rd-center" d="' + lines + '"/><path class="rd-edge" d="' + edge + '"/>';
          if (c.end && z[1] < 200) out += '<path class="gr-walk" d="' + k.ground([[-FARX, z[1]], [w + FARX, z[1]], [w + FARX, z[1] + 2.2], [-FARX, z[1] + 2.2]]) + '"/>';
          // 내 차선 바닥의 화살표: 갈 길은 진하게, 고를 수 있는 다른 길은 흐리게
          var za = Math.max(k.FRONT + 2, k.z(o) - 16), here = o.jend;
          if (za < 120 && za + 10 < z[0] + 6) {
            var cx = (s.lane + 0.5) * k.LANE_W, dir = !here ? 0 : cur.turn === 'left' ? -1 : cur.turn === 'right' ? 1 : 0;
            if (here && !s.nav.on && !cur.choice) {
              if (c.L && dir !== -1) out += arrow(k, cx - 0.25, za, -1, 0.35);
              if (c.R && dir !== 1) out += arrow(k, cx + 0.25, za, 1, 0.35);
            }
            if (dir || !c.end) out += arrow(k, cx, za, dir, 0.88);
          }
        } else if (o.type === 'rail') {
          var r = k.z(o);
          if (r > 230 || r + 6 < k.NEAR + 0.3) return;
          var q = function (a, b, xa, xb) { return k.ground([[xa, r + a], [xb, r + a], [xb, r + b], [xa, r + b]]); };
          out += '<path fill="#8d8478" d="' + q(1, 5.6, -FARX, w + FARX) + '"/><path fill="#4a4f57" d="' + q(1, 5.6, -0.6, w + 0.6) + '"/>' +
            '<path fill="#c9ced6" d="' + q(2.3, 2.5, -FARX, w + FARX) + q(4, 4.2, -FARX, w + FARX) + '"/>';
        }
      });
      return out;
    },

    // 서 있는 것들 (list 에 넣는다)
    sprites: function (k, s, list, time) {
      var w = k.w;
      s.objects.forEach(function (o) {
        var z = k.z(o), key = 'x' + o.id;
        if (z > 240) return;
        if (o.cross) {
          var sz = streetZ(k, o);
          o.flow.forEach(function (c) {
            var cz = sz[0] + (c.dir > 0 ? 3 : 9);
            if (cz > k.NEAR + 0.5) k.item(list, key + 'f' + c.id, c.x, cz, sideCar(c.kind, c.color), c.dir < 0);
          });
          if (o.cross.end && sz[1] > k.NEAR) {
            var t = s.road.cur.turn, dir = t === 'left' ? -1 : t === 'right' ? 1 : 0;
            k.item(list, key + 'b', w / 2, sz[1] + 1, teeBoard(s.blinkOn || s.road.cur.choice || s.nav.on ? dir : 0));
            // 길 건너편에 늘어선 집·건물 (지금 동네의 것들)
            var rows = Dash.scenery.sideOf(s.road.cur, 1).rows || Dash.scenery.sideOf(s.road.cur, 0).rows, row = rows && rows[0];
            if (row) {
              var step = Math.max(9, row.e * (row.e > 30 ? 0.55 : 0.8));
              for (var i = -4; i <= 4; i++) {
                var art = row.it[(o.id + i + 8) % row.it.length];
                k.item(list, key + 'h' + i, w / 2 + i * step, sz[1] + (row.e > 30 ? 18 : 9), s.night ? Dash.scenery.nightOf(art) : art, false, s.night ? 'scd' : 'scn');
              }
            }
          }
        }
        if (o.type === 'rail') {
          if (o.train) for (var n = 0; n < 4; n++) if (z + 3 > k.NEAR + 0.5) k.item(list, key + 't' + n, o.train.x - o.train.dir * (n * 15 + 7.5), z + 3, trainCar(n === 0, n), o.train.dir < 0);
          if (z > k.NEAR + 0.4) {
            var on = o.phase === 'closed', fl = Math.floor(time * 3) % 2;
            var post = '<rect x="-0.14" y="-3.6" width="0.28" height="3.6" fill="#f2c230"/><path d="M-0.14 -0.9h0.28v0.5h-0.28zM-0.14 -2h0.28v0.5h-0.28z" fill="#22262c"/>' +
              '<path d="M-0.8 -4.3L0.8 -3.3M0.8 -4.3L-0.8 -3.3" stroke="#fff" stroke-width="0.26"/><path d="M-0.8 -4.3L0.8 -3.3M0.8 -4.3L-0.8 -3.3" stroke="#e0201b" stroke-width="0.12"/>' +
              '<circle cx="-0.45" cy="-2.75" r="0.27" fill="' + (on && fl ? '#ff3b30' : '#4a1512') + '"/><circle cx="0.45" cy="-2.75" r="0.27" fill="' + (on && !fl ? '#ff3b30' : '#4a1512') + '"/>';
            k.item(list, key + 'p1', w + 1, z, post);
            k.item(list, key + 'p0', -1, z, post);
            // 차단기: 오른쪽 기둥에서 내려오는 노랑·검정 막대
            var a = (1 - o.arm) * 1.35, L = w + 1.6, bar = '';
            for (var b = 0; b < 8; b++) bar += '<rect x="' + f1(-L + b * L / 8) + '" y="-0.13" width="' + (L / 8 + 0.02).toFixed(2) + '" height="0.26" fill="' + (b % 2 ? '#22262c' : '#ffd23f') + '"/>';
            k.item(list, key + 'bar', w + 1, z, '<g transform="translate(0 -1.15) rotate(' + f1(a * 57.3) + ')">' + bar + '</g>', false, '', 0, null, -0.02);
          }
        }
        if (o.type === 'toll' && z > k.NEAR + 0.5) {
          var roof = k.path([k.proj(-2, z, 5), k.proj(w + 2, z, 5), k.proj(w + 2, z, 6.7), k.proj(-2, z, 6.7)]);
          k.shape(list, key + 'u', z + 0.02, '', k.strip(-2, w + 2, [z, z + 7], 5), '#33557f');
          k.shape(list, key + 'r', z, '', roof, '#2f74d0');
          for (var i2 = 0; i2 <= o.lanes; i2++) {
            k.item(list, key + 'c' + i2, i2 * k.LANE_W, z, '<rect x="-0.35" y="-5" width="0.7" height="5" fill="#dfe5ec"/><rect x="-0.35" y="-2.1" width="0.7" height="0.8" fill="#26313d"/><path d="M-0.35 -0.6h0.7v0.6h-0.7z" fill="#f2c230"/>', false, '', 0, null, -0.01);
            if (i2 === o.lanes) break;
            var mine = i2 === Math.round(s.laneX), up = mine ? 1 - o.arm : 1;
            k.item(list, key + 'n' + i2, (i2 + 0.5) * k.LANE_W, z, '<path class="sc-num" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="0.2" d="' + Dash.scenery.digitsD(i2 + 1, 0, -5.85, 1.1) + '"/>', false, '', 0, null, -0.03);
            k.item(list, key + 'a' + i2, (i2 + 1) * k.LANE_W - 0.4, z, '<rect x="-2.7" y="-0.1" width="2.7" height="0.2" fill="' + (up > 0.6 ? '#39d353' : '#ff5a4f') + '" transform="translate(0 -1.05) rotate(' + f1(up * 80) + ')"/>', false, '', 0, null, -0.02);
          }
        }
        if (o.type === 'wind') {
          for (var p = 0; p < 4; p++) {
            var wz = z + p * 70;
            if (wz < k.NEAR + 1 || wz > 200) continue;
            var sw = Math.sin(time * 6 + p) * 7;
            k.item(list, key + 's' + p, w + 2.6, wz, '<path d="M0 0V-4.4" stroke="#e9edf2" stroke-width="0.12"/><g transform="translate(0 -4.2) rotate(' + f1(sw) + ')"><path d="M0 -0.42L0.7 -0.36V0.36L0 0.42ZM1.4 -0.3L2.1 -0.24V0.24L1.4 0.3Z" fill="#ff6a00"/><path d="M0.7 -0.36L1.4 -0.3V0.3L0.7 0.36ZM2.1 -0.24L2.7 -0.18V0.18L2.1 0.24Z" fill="#fff"/></g>', o.dir < 0);
          }
          if (z < k.FRONT && z + o.length > 0) {
            for (var g = 0; g < 5; g++) {
              var gx = ((time * 16 + g * 7.3) % 34) - 12;
              k.item(list, key + 'g' + g, w / 2 + o.dir * (gx - 5), 11 + g * 3, '<path d="M-1.6 ' + f1(-1.2 - g % 3) + 'q0.8 -0.25 1.6 0t1.6 0" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="0.09" stroke-linecap="round"/>', false);
            }
          }
        }
      });
      // 막다른 삼거리에서 먼저 꺾어 나간 앞차들 (js/core/traffic.js c.off)
      var end = k.end;
      if (end) s.cars.forEach(function (c) {
        if (!c.off) return;
        var d = c.id % 2 ? 1 : -1, cz = end.z0 + (d > 0 ? 3 : 9);
        if (cz > k.NEAR + 0.5 && cz < 240) k.item(list, 'o' + c.id, (c.lane + 0.5) * k.LANE_W + d * c.off, cz, sideCar(c.kind === 'bus' ? 'bus' : (c.len || 4) > 6 ? 'truck' : 'car', c.color || '#d9534f'), d < 0);
      });
    }
  };
})(window.Dash = window.Dash || {});
