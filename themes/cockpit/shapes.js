// 바늘이 아닌 계기판 (사용자 요청 "색만 다양하게 하는게 아니라 속도를 표현하는 형태도 다양했으면 … 바늘 계기판 말고도").
// 배치·도로 화면·동작은 theme.js 와 똑같고, 양쪽 큰 계기가 값을 보여 주는 '방법'이 다르다. 왼쪽 RPM + 기어, 오른쪽 속도.
// 새 모양은 아래 FORMS 에 하나 추가한다:
//   dial(cfg, L)       가운데 (0,0), 가로세로 ±214 안에 그린 SVG 글자열. L = 왼쪽(RPM)이면 true. 큰 숫자는 big(L, x, y)
//   live(g, cfg, L)    움직일 부품을 찾아 두고 paint(f, val, o) 를 돌려준다. f 0~1, val 값, o { limit 제한속도 0~1, now ms, dt 초, s 상태 }
//                      매 프레임 불리므로 바뀐 것만 건드린다(put·pick). 자리·크기는 transform 으로만 옮긴다
// **실제 자동차에 있던(있는) 계기 형식만** 넣는다 (사용자 요청 "계기판은 실제 자동차의 계기판으로 해줘"): 피자·로켓 같은 장난감 모양은 만들지 않는다.
// 재질도 진짜처럼(크롬·검은 판·유리 반사·불 켜진 눈금). 회사 이름·로고는 넣지 않는다.
// 숫자는 크게(30 이상), 글씨는 넣지 않는다. 막대·물·조각이 어디까지 왔는지와 옆 숫자가 늘 맞아야 한다.
(function (Dash) {
  'use strict';

  var K = Dash.cockpit, G = K.G, r2 = K.r2, GROUP = '바늘이 아닌 진짜 계기판';
  var HOT = ['#2fcf6b', '#5fd84a', '#a6df3a', '#e8df2f', '#ffc62a', '#ff9f24', '#ff7424', '#ff4a30'];
  function hot(f) { return HOT[Math.max(0, Math.min(7, Math.floor(f * 8)))]; } // 초록 → 노랑 → 빨강

  // ---------- 도구 ----------
  function rect(x, y, w, h, r, fill, more) { return '<rect x="' + r2(x) + '" y="' + r2(y) + '" width="' + r2(w) + '" height="' + r2(h) + '" rx="' + r + '" fill="' + fill + '" ' + (more || '') + '/>'; }
  function circ(x, y, r, fill, more) { return '<circle cx="' + r2(x) + '" cy="' + r2(y) + '" r="' + r2(r) + '" fill="' + fill + '" ' + (more || '') + '/>'; }
  function path(d, fill, more) { return '<path d="' + d + '" fill="' + (fill || 'none') + '" ' + (more || '') + '/>'; }
  function line(d, col, w, more) { return path(d, 'none', 'stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" ' + (more || '')); }
  function text(x, y, t, size, fill, more) { return '<text x="' + r2(x) + '" y="' + r2(y) + '" font-size="' + size + '" fill="' + fill + '" text-anchor="middle" dominant-baseline="central" class="sf-n" ' + (more || '') + '>' + t + '</text>'; }
  function at(x, y, inner, more) { return '<g transform="translate(' + r2(x) + ' ' + r2(y) + ')" ' + (more || '') + '>' + inner + '</g>'; }
  function polar(r, a) { return G.polar(0, 0, r, a); }
  function range(n) { var o = []; for (var i = 0; i < n; i++) o.push(i); return o; }
  function grad(id, a, b, more) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1" ' + (more || '') + '><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'; }
  // 큰 숫자: 왼쪽 기어, 오른쪽 속도 (theme.js 가 글자를 넣는다)
  function big(L, x, y) { return L ? K.gear({ cx: x, cy: y }, 0) : K.speed({ cx: x, cy: y }, 0); }
  // 진짜 계기처럼: 그림자 + 크롬(또는 검은) 테두리 + 안쪽 턱 + 판 + 유리에 비친 빛. face 는 [위, 아래] 색
  var CHROME = ['#ffffff', '#7e8893'], BLACK = ['#5a636e', '#14171b'];
  function defs(id, rim, face) { return '<defs>' + grad(id + '-rim', rim[0], rim[1]) + grad(id + '-in', rim[1], rim[0]) + grad(id + '-face', face[0], face[1]) + '</defs>'; }
  function plate(id, w, h, r, rim, face) {
    return defs(id, rim, face) + rect(-w - 8, -h - 2, 2 * w + 16, 2 * h + 18, r + 10, 'rgba(0,0,0,0.4)') + rect(-w, -h, 2 * w, 2 * h, r, 'url(#' + id + '-rim)', 'stroke="#0a0b0d" stroke-width="3"') +
      rect(-w + 9, -h + 9, 2 * w - 18, 2 * h - 18, r - 8, 'url(#' + id + '-in)') + rect(-w + 14, -h + 14, 2 * w - 28, 2 * h - 28, r - 12, 'url(#' + id + '-face)', 'stroke="#050607" stroke-width="4"');
  }
  function round(id, rim, face) {
    return defs(id, rim, face) + circ(0, 7, 222, 'rgba(0,0,0,0.4)') + circ(0, 0, 215, 'url(#' + id + '-rim)', 'stroke="#0a0b0d" stroke-width="3"') + circ(0, 0, 206, 'url(#' + id + '-in)') + circ(0, 0, 201, 'url(#' + id + '-face)', 'stroke="#050607" stroke-width="4"');
  }
  function glassR(w, h, r) { return path('M' + (-w + 22) + ' ' + (-h + r) + 'Q' + (-w + 22) + ' ' + (-h + 22) + ' ' + (-w + r) + ' ' + (-h + 22) + 'H' + (w * 0.55) + 'L' + (w * 0.2) + ' ' + (-h * 0.2) + 'H' + (-w + 22) + 'Z', '#fff', 'opacity="0.055"'); }
  function glassC() { return path('M-170 -70A184 184 0 0 1 100 -154Q-40 -130 -170 -70Z', '#fff', 'opacity="0.1"'); }
  // 값이 바뀔 때만 DOM 을 건드린다
  function put(node, name, value) { if (!node) return; var k = '_' + name; if (node[k] === value) return; node[k] = value; node.setAttribute(name, value); }
  function pick(node, cls, on) { on = !!on; if (!node || node['_c' + cls] === on) return; node['_c' + cls] = on; node.classList.toggle(cls, on); }
  function all(g, sel) { return Array.prototype.slice.call(g.querySelectorAll(sel)); }
  function mv(x, y) { return 'translate(' + r2(x) + ' ' + r2(y) + ')'; }
  // 눈금 숫자: 속도 40 씩, RPM 1 씩
  function steps(cfg, L, every) { var o = [], d = every || (L ? 1 : 40); for (var v = 0; v <= cfg.max; v += d) o.push(v); return o; }
  // 제한속도 표시: 빨간 세모 (오른쪽 계기에만). 가리킬 끝이 (0,0)
  function limit(L, rot) { return L ? '' : '<g class="sf-lim"><path d="M0 0L-12 21H12Z" fill="#ff5a3c" stroke="#fff" stroke-width="3" stroke-linejoin="round" transform="rotate(' + (rot || 0) + ')"/></g>'; }

  var FORMS = [];

  // ---------- 1. 옆으로 뻗는 색띠 (1950~60년대 차): 가로로 긴 창 속에서 색띠가 자란다 ----------
  FORMS.push({
    id: 'ribbon', name: '옛날 차 가로 색띠', col: { rim: '#dfe6ee', face: '#16343a', num: '#fdf6e2', acc: '#ffb86b', bg: '#0a2126', big: ['#fdf6e2', '#0a1d21'] }, size: 138,
    dial: function (cfg, L) {
      var id = 'sf-rb-' + (L ? 'l' : 'r'), n = 24;
      return plate(id, 214, 178, 78, CHROME, ['#1d4850', '#0b2126']) + '<defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="-172" y1="0" x2="172" y2="0"><stop offset="0" stop-color="#ff9a3c"/><stop offset="0.6" stop-color="#ff5a2e"/><stop offset="1" stop-color="#e0201b"/></linearGradient></defs>' +
        steps(cfg, L, L ? 2 : 60).map(function (v) { var x = -160 + v / cfg.max * 320; return text(x - (v > 200 ? 8 : 0), -110, v, L ? 50 : 35, '#fdf6e2') + line('M' + r2(x) + ' -80v14', '#fdf6e2', 6); }).join('') +
        range(n + 1).map(function (i) { return i % 6 ? line('M' + r2(-160 + i * 320 / n) + ' -75v8', '#fdf6e2', 3.5, 'opacity="0.7"') : ''; }).join('') +
        rect(-182, -58, 364, 56, 12, '#e6ebf0') + rect(-176, -52, 352, 44, 8, '#0a1012') + '<rect class="sf-rib" x="-172" y="-47" width="12" height="34" rx="3" fill="url(#' + id + ')"/>' + rect(-174, -50, 348, 13, 5, 'rgba(255,255,255,0.16)') +
        at(0, 3, limit(L)) + big(L, 0, 128) + glassR(214, 178, 78);
    },
    live: function (g) {
      var rib = g.querySelector('.sf-rib'), lim = g.querySelector('.sf-lim');
      return function (f, val, o) { put(rib, 'width', r2(12 + f * 320)); put(lim, 'transform', mv(-160 + o.limit * 320, 0)); };
    }
  });

  // ---------- 2. 세로 기둥 (1960년대 고급차): 온도계처럼 색 기둥이 올라가고, 빨라지면 색이 바뀐다 ----------
  FORMS.push({
    id: 'column', name: '세로 기둥 계기', col: { rim: '#dfe6ee', face: '#15181c', num: '#f4f1e6', acc: '#ffd27a', bg: '#1a160e', big: ['#f8f3e2', '#15181c'] }, size: 94,
    dial: function (cfg, L) {
      var id = 'sf-co-' + (L ? 'l' : 'r'), n = L ? 16 : 24, H = 330, y0 = 165;
      return plate(id, 206, 208, 46, CHROME, ['#2a2f36', '#0b0d10']) + rect(-182, -184, 176, 368, 20, '#08090b', 'stroke="#59636f" stroke-width="3"') +
        rect(-172, -174, 58, 348, 10, '#dfe6ee') + rect(-166, -168, 46, 336, 6, '#15181c') + '<rect class="sf-col" x="-163" y="-165" width="40" height="0" rx="3"/>' + rect(-161, -166, 10, 332, 5, 'rgba(255,255,255,0.22)') +
        range(n + 1).map(function (i) { var y = y0 - i * H / n, m = L ? i % 2 === 0 : i % 4 === 0; return line('M-108 ' + r2(y) + 'h' + (m ? 20 : 11), '#f4f1e6', m ? 6 : 3.5); }).join('') +
        steps(cfg, L).map(function (v) { return text(-48, y0 - v / cfg.max * H, v, L ? 38 : 36, L && v >= 7 ? '#ff6a52' : '#f4f1e6'); }).join('') + limit(L, -90) + big(L, 95, 34) + glassR(206, 208, 46);
    },
    live: function (g) {
      var c = g.querySelector('.sf-col'), lim = g.querySelector('.sf-lim');
      return function (f, val, o) { var h = r2(4 + f * 330); put(c, 'height', h); put(c, 'y', r2(169 - h)); put(c, 'fill', f < 0.25 ? '#ffd23f' : f < 0.55 ? '#ff9a2e' : '#f0382b'); put(lim, 'transform', mv(-116, 165 - o.limit * 330)); };
    }
  });

  // ---------- 3. 굴러가는 숫자통 (1970년대 차): 드럼이 돌아 가운데 빨간 줄에 지금 속도가 온다 ----------
  FORMS.push({
    id: 'roll', name: '굴러가는 숫자통', col: { rim: '#5a636e', face: '#1c1f24', num: '#f2ead6', acc: '#ffcf6b', bg: '#1a140a', big: ['#ffe2a0', '#17130a'] }, size: 104,
    dial: function (cfg, L) {
      var id = 'sf-ro-' + (L ? 'l' : 'r'), sp = L ? 104 : 90, o = '', v, y, k;
      for (v = 0; v <= cfg.max; v += L ? 1 : 10) {
        y = -v / (L ? 1 : 10) * sp;
        o += text(-14, y, v, L ? 100 : 82, L && v >= 7 ? '#d9291f' : '#1b1d21');
        for (k = 0; k < 5 && (v < cfg.max || !k); k++) o += line('M' + (k ? 166 : 146) + ' ' + r2(y - k * sp / 5) + 'H190M' + (k ? -166 : -146) + ' ' + r2(y - k * sp / 5) + 'H-190', '#1b1d21', k ? 4 : 8, 'style="stroke-linecap:butt"');
      }
      return plate(id, 214, 208, 44, BLACK, ['#2b3037', '#101215']) + '<defs><clipPath id="' + id + 'c"><rect x="-192" y="-184" width="384" height="250" rx="14"/></clipPath><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0.94"/><stop offset="0.3" stop-color="#000" stop-opacity="0.12"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.12"/><stop offset="0.7" stop-color="#000" stop-opacity="0.12"/><stop offset="1" stop-color="#000" stop-opacity="0.94"/></linearGradient></defs>' +
        rect(-200, -192, 400, 266, 20, '#dfe6ee') + rect(-196, -188, 392, 258, 17, '#050607') + '<g clip-path="url(#' + id + 'c)">' + rect(-192, -184, 384, 250, 0, '#f3ead2') + '<g class="sf-strip">' + o + '</g>' + rect(-192, -184, 384, 250, 0, 'url(#' + id + ')') + '</g>' +
        line('M-192 -59H-124M96 -59H192', '#f0301f', 7) + path('M-206 -80L-172 -59L-206 -38Z', '#f0301f') + path('M206 -80L172 -59L206 -38Z', '#f0301f') + big(L, 0, 170);
    },
    live: function (g, cfg, L) { var st = g.querySelector('.sf-strip'), k = L ? 104 : 9; return function (f) { put(st, 'transform', mv(0, -59 + f * cfg.max * k)); }; }
  });

  // ---------- 4. 돌아가는 숫자판 (1960~70년대): 숫자판이 돌고, 맨 위 돋보기 창의 줄은 가만히 있다 ----------
  FORMS.push({
    id: 'disc', name: '돌아가는 숫자판', col: { rim: '#dfe6ee', face: '#101317', num: '#ffffff', acc: '#9fd0ff', bg: '#0b1420', big: ['#ffffff', '#1d4a7a'] }, size: 108,
    dial: function (cfg, L) {
      var id = 'sf-di-' + (L ? 'l' : 'r'), n = L ? 8 : 12, o = circ(0, 0, 198, '#0d1014') + circ(0, 0, 112, 'none', 'stroke="#3a424c" stroke-width="3"');
      if (L) o += line(G.arc(0, 0, 189, 6.5 / 8 * 320, 320), '#e0281f', 14, 'style="stroke-linecap:butt"');
      range(n * 4 + 1).forEach(function (i) { var a = i * 320 / (n * 4), m = i % 4 === 0, p = polar(196, a), q = polar(m ? 172 : 184, a); o += line('M' + r2(p.x) + ' ' + r2(p.y) + 'L' + r2(q.x) + ' ' + r2(q.y), '#fff', m ? 7 : 3.5, 'style="stroke-linecap:butt"'); });
      range(n + 1).forEach(function (i) { var a = i * 320 / n, p = polar(L ? 142 : 145, a); o += text(p.x, p.y, L ? i : i % 2 ? '' : i * 20, L ? 56 : 46, L && i >= 7 ? '#ff6a52' : '#fff', 'transform="rotate(' + a + ' ' + r2(p.x) + ' ' + r2(p.y) + ')"'); });
      return round(id, CHROME, ['#1a1f26', '#0a0c0f']) + '<g class="sf-spin">' + o + '</g>' + circ(0, 0, 108, '#171c22', 'stroke="#59636f" stroke-width="4"') +
        rect(-60, -206, 120, 96, 18, 'rgba(180,220,255,0.12)', 'stroke="#eef3f8" stroke-width="8"') + rect(-50, -198, 100, 26, 10, 'rgba(255,255,255,0.16)') + line('M0 -206V-172', '#ff3b30', 8) + path('M-15 -214H15L0 -190Z', '#ff3b30') + big(L, 0, 38) + glassC();
    },
    live: function (g) { var d = g.querySelector('.sf-spin'); return function (f) { put(d, 'transform', 'rotate(' + (-f * 320).toFixed(1) + ')'); }; }
  });

  // ---------- 5. 점점 커지는 막대 (1980년대 디지털 계기) ----------
  FORMS.push({
    id: 'bars', name: '80년대 디지털 막대', col: { rim: '#3a424c', face: '#05080c', num: '#8dffd0', acc: '#39f0a8', bg: '#03140f', big: ['#aaffe0', '#04382a'] }, size: 124,
    dial: function (cfg, L) {
      var n = 20, o = plate('sf-ba-' + (L ? 'l' : 'r'), 214, 200, 26, BLACK, ['#0a1210', '#020504']), red = L ? 6.5 / 8 : 0.75;
      range(n).forEach(function (i) {
        var h = 30 + Math.pow(i / (n - 1), 1.6) * 262, x = -188 + i * 18.9, t = i / n;
        o += rect(x, 122 - h, 15, h, 2, t >= red ? '#ff4a30' : t >= 0.5 ? '#ffc21f' : '#2ff0a0', 'data-b="' + i + '" class="sf-bar"');
      });
      return o + line('M-190 131H190', '#2ff0a0', 4, 'opacity="0.7"') + steps(cfg, L, L ? 2 : 60).map(function (v) { return text(-164 + v / cfg.max * 328, 160, v, L ? 40 : 35, '#8dffd0'); }).join('') + at(0, 124, limit(L)) + big(L, -82, -62) + glassR(214, 200, 40);
    },
    live: function (g) {
      var bs = all(g, '[data-b]'), lim = g.querySelector('.sf-lim');
      return function (f, val, o) { bs.forEach(function (b, i) { pick(b, 'on', f * 20 > i + 0.25); }); put(lim, 'transform', mv(-188 + o.limit * 376, 0)); };
    }
  });

  // ---------- 6. 형광 디지털 (1980~90년대): 굵어지는 활 모양 눈금 + 네모난 디지털 숫자 ----------
  FORMS.push({
    id: 'vfd', name: '형광 디지털 활', col: { rim: '#3a424c', face: '#03090c', num: '#7feaff', acc: '#38d8ff', bg: '#02141c', big: ['#8df0ff', '#04384a'] }, size: 112,
    dial: function (cfg, L) {
      var n = 30, a0 = -118, w = 236 / n, o = round('sf-vf-' + (L ? 'l' : 'r'), BLACK, ['#071318', '#010304']), red = L ? 6.5 / 8 : 0.75;
      range(n).forEach(function (i) {
        var a = a0 + i * w + 1, b = a + w - 2.2, r1 = 190, r0 = 176 - i / n * 44, p = [polar(r0, a), polar(r1, a), polar(r1, b), polar(r0, b)];
        o += path('M' + p.map(function (q) { return r2(q.x) + ' ' + r2(q.y); }).join('L') + 'Z', i / n >= red ? '#ff4a30' : '#38d8ff', 'data-b="' + i + '" class="sf-bar"');
      });
      o += steps(cfg, L).map(function (v) { var t = v / cfg.max, p = polar(150 - t * 40 - (v > 99 ? 6 : 0), a0 + t * 236); return text(p.x, p.y, v, L ? 38 : 31, L && v >= 7 ? '#ff7a66' : '#7feaff'); }).join('');
      return o + (L ? big(L, 0, 150) : K.seg7({ cx: -14, cy: 0 }, 72)) + glassC();
    },
    live: function (g) { var bs = all(g, '[data-b]'); return function (f) { bs.forEach(function (b, i) { pick(b, 'on', f * 30 > i + 0.3); }); }; }
  });

  // ---------- 7. 요즘 차 곡선 화면: 바깥쪽 곡선을 따라 빛이 올라간다 (양쪽이 서로 마주 본다) ----------
  FORMS.push({
    id: 'curve', name: '요즘 차 곡선 화면', col: { rim: '#3d4a5c', face: '#0b1220', num: '#e8f1ff', acc: '#6fb0ff', bg: '#070d1a', big: ['#ffffff', '#1c3f7a'] }, size: 138,
    dial: function (cfg, L) {
      var id = 'sf-cu-' + (L ? 'l' : 'r'), k = L ? -1 : 1, A = function (t) { return k * (150 - t * 120); }, len = 180 * 120 * Math.PI / 180, d = G.arc(0, 0, 180, A(0), A(1));
      return round(id, ['#3d4a5c', '#0c121c'], ['#152036', '#05080f']) + '<defs><linearGradient id="' + id + '" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#2f6bff"/><stop offset="0.55" stop-color="#5cd0ff"/><stop offset="1" stop-color="' + (L ? '#ff4a5a' : '#eafaff') + '"/></linearGradient></defs>' +
        [0, 1, 2, 3].map(function (i) { return path('M' + (-150 + i * 26) + ' 128Q0 ' + (100 - i * 12) + ' ' + (150 - i * 26) + ' 128', 'none', 'stroke="#6fb0ff" stroke-width="2" opacity="' + (0.35 - i * 0.07) + '"'); }).join('') +
        path(d, 'none', 'stroke="#1b2740" stroke-width="30"') + '<path class="sf-cur" d="' + d + '" fill="none" stroke="url(#' + id + ')" stroke-width="30" stroke-dasharray="0 999" data-len="' + r2(len) + '"/>' +
        '<g class="sf-head">' + rect(-4, -202, 8, 44, 4, '#fff') + rect(-10, -204, 20, 48, 9, '#8fd0ff', 'opacity="0.45"') + '</g>' +
        steps(cfg, L).map(function (v) { var p = polar(v > 99 ? 128 : 137, A(v / cfg.max)); return text(p.x, p.y, v, L ? 36 : 33, L && v >= 7 ? '#ff7a80' : '#e8f1ff'); }).join('') + (L ? '' : '<g class="sf-lim">' + path('M0 -160l-11 20h22z', '#ff5a3c', 'stroke="#fff" stroke-width="3"') + '</g>') + big(L, L ? 40 : -48, 44) + glassC();
    },
    live: function (g, cfg, L) {
      var c = g.querySelector('.sf-cur'), h = g.querySelector('.sf-head'), lim = g.querySelector('.sf-lim'), len = +c.getAttribute('data-len'), k = L ? -1 : 1;
      return function (f, val, o) { put(c, 'stroke-dasharray', r2(f * len) + ' 999'); put(h, 'transform', 'rotate(' + (k * (150 - f * 120)).toFixed(1) + ')'); put(lim, 'transform', 'rotate(' + (150 - o.limit * 120).toFixed(1) + ')'); };
    }
  });

  // ---------- 8. 숫자가 커지는 화면 (요즘 디지털 계기): 지금 속도 가까이의 숫자가 돋보기처럼 커진다 ----------
  FORMS.push({
    id: 'lens', name: '숫자가 커지는 화면', col: { rim: '#4a4f57', face: '#0c0d10', num: '#ffffff', acc: '#ff8a4a', bg: '#180d06', big: ['#ffffff', '#8a3a10'] }, size: 122,
    dial: function (cfg, L) {
      var id = 'sf-le-' + (L ? 'l' : 'r'), n = 8, m = L ? 5 : 3, o = round(id, ['#6a727c', '#0e1013'], ['#1c1e23', '#050607']) + path(G.arc(0, 0, 192, -120, 120), 'none', 'stroke="#2b2f36" stroke-width="10"');
      range(n * m + 1).forEach(function (i) { var a = -120 + i * 240 / (n * m), p = polar(198, a), q = polar(i % m ? 189 : 182, a); o += line('M' + r2(p.x) + ' ' + r2(p.y) + 'L' + r2(q.x) + ' ' + r2(q.y), L && i / (n * m) >= 6.5 / 8 ? '#ff4a3a' : '#cfd6de', i % m ? 2.5 : 5, 'opacity="0.75"'); });
      o += '<g class="sf-beam">' + path('M0 0L' + r2(polar(198, -9).x) + ' ' + r2(polar(198, -9).y) + 'A198 198 0 0 1 ' + r2(polar(198, 9).x) + ' ' + r2(polar(198, 9).y) + 'Z', '#ff8a4a', 'opacity="0.32"') + path(G.arc(0, 0, 193, -9, 9), 'none', 'stroke="#ff8a4a" stroke-width="13"') + '</g>';
      range(n + 1).forEach(function (i) { var p = polar(152, -120 + i * 240 / n); o += '<g transform="translate(' + r2(p.x) + ' ' + r2(p.y) + ')"><g data-n="' + i + '">' + text(0, 1, L ? i : i * 30, L ? 46 : 37, L && i >= 7 ? '#ff8a80' : '#fff') + '</g></g>'; });
      return o + circ(0, 0, 96, '#101216', 'stroke="#3a3f47" stroke-width="4"') + big(L, 0, 42) + glassC();
    },
    live: function (g) {
      var ns = all(g, '[data-n]'), beam = g.querySelector('.sf-beam'), n = ns.length - 1;
      return function (f) {
        put(beam, 'transform', 'rotate(' + (-120 + f * 240).toFixed(1) + ')');
        ns.forEach(function (t, i) { var k = Math.max(0, 1 - Math.abs(f * n - i) / 1.25); put(t, 'transform', 'scale(' + (0.86 + k * k * 0.72).toFixed(2) + ')'); put(t, 'opacity', (0.5 + k * 0.5).toFixed(2)); });
      };
    }
  });

  // ---------- 9. 경주차 화면: 위에 변속 불빛, 가운데 아주 큰 숫자, 아래 칸 막대 ----------
  FORMS.push({
    id: 'race', name: '경주차 디지털 화면', col: { rim: '#3a424c', face: '#07090c', num: '#ffffff', acc: '#ffe14a', bg: '#141204', big: ['#ffffff', '#07090c'] }, size: 196,
    dial: function (cfg, L) {
      var id = 'sf-rc-' + (L ? 'l' : 'r'), o = plate(id, 214, 196, 34, BLACK, ['#262b31', '#0d0f12']);
      range(9).forEach(function (i) { var c = i < 3 ? '#2fe86a' : i < 6 ? '#ff3b30' : '#4a7dff', x = -160 + i * 40; o += circ(x, -156, 16, '#050607') + circ(x, -156, 13, c, 'data-b="' + i + '" class="sf-bar"') + circ(x - 4, -160, 4, 'rgba(255,255,255,0.4)'); });
      o += rect(-190, -128, 380, 302, 14, '#050709', 'stroke="#59636f" stroke-width="4"');
      range(24).forEach(function (i) { o += rect(-176 + i * 14.8, 74, 11, 42, 2, i / 24 >= (L ? 6.5 / 8 : 0.75) ? '#ff3b30' : i / 24 >= 0.5 ? '#ffe14a' : '#38e07a', 'data-c="' + i + '" class="sf-bar"'); });
      return o + steps(cfg, L, L ? 2 : 60).map(function (v) { return text(-154 + v / cfg.max * 308, 146, v, L ? 42 : 35, '#fff'); }).join('') + big(L, 0, 48) + glassR(200, 190, 50);
    },
    live: function (g, cfg, L) {
      var bs = all(g, '[data-b]'), cs = all(g, '[data-c]');
      return function (f, val, o) {
        // 변속 불빛은 양쪽 다 RPM: 가득 차면 '기어를 올릴 때'
        var r = o.s.engineOn ? (o.s.rpm / 1000 - 1.5) / 4.8 * 9 : 0;
        bs.forEach(function (b, i) { pick(b, 'on', r > i + 0.3); });
        cs.forEach(function (b, i) { pick(b, 'on', f * 24 > i + 0.25); });
      };
    }
  });

  // ---------- 등록 ----------
  var css = '';
  FORMS.forEach(function (F) {
    var c = F.col, key = 'f-' + F.id;
    css += '.ck.v-' + key + '{' + K.vars({ acc: c.acc, bg: c.bg, face: [c.face, c.face], num: c.num, tick: c.num, hot: '#ff3b30', ndl: [c.rim, c.num], big: c.big, rim: [c.rim, c.face], light: c.light }) + '--sf-big:' + F.size + 'px}';
    function side(cc, cfg, L) { return '<g class="sf sf-' + F.id + '" transform="translate(' + cc.cx + ' ' + cc.cy + ')">' + F.dial(cfg, L) + '</g>'; }
    function live(svg, L) { return F.live(svg.querySelector('.ck-dial.' + (L ? 'left' : 'right') + ' .sf'), L ? K.TACH : K.SPEED, L); }
    K.add({
      id: 'cockpit-' + key, key: key, cls: 'skin form', name: F.name, group: GROUP, mini: 'circle',
      left: function (cc) { return side(cc, K.TACH, true); }, right: function (cc) { return side(cc, K.SPEED, false); }, live: live,
      // 고르기 카드: 진짜 계기를 그려서 달리는 중의 값(3천 rpm, 100km/h)을 넣은 모습
      livePreview: function () {
        var box = document.createElement('div'), s = { gear: 'D', engineOn: true, autoGear: 3, speed: 100, rpm: 4200 };
        box.innerHTML = '<svg><g class="ck-dial left">' + side(K.LEFT, K.TACH, true) + '</g><g class="ck-dial right">' + side(K.RIGHT, K.SPEED, false) + '</g></svg>';
        var svg = box.firstChild, o = { limit: 0.4, now: 0, dt: 0.1, s: s }, a = svg.querySelector('#ck-dgear'), b = svg.querySelector('#ck-digital');
        live(svg, true)(3 / 8, 3, o);
        live(svg, false)(100 / 240, 100, o);
        if (a) a.textContent = 'D3';
        if (b) b.textContent = '100';
        Array.prototype.forEach.call(svg.querySelectorAll('[data-s7]'), function (n) { // 네모난 숫자로 100
          var d = n.getAttribute('data-s7');
          if ((d.charAt(0) === '0' ? 'bc' : 'abcdef').indexOf(d.charAt(1)) >= 0) n.setAttribute('class', 'ck-s7 on');
        });
        return svg.childNodes[0].innerHTML + '|' + svg.childNodes[1].innerHTML;
      },
      pv: { kind: 'needle', bg: c.bg, face: c.face, rim: c.rim, needle: c.rim, accent: c.acc }
    });
  });
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
})(window.Dash);
