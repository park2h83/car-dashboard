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

  // ======================================================================
  // 화려한 계기판 (사용자 요청 "화려한것들도 좀 넣어줘봐"): 무드 조명·보석·톱니·터빈처럼 진짜 차에 있는 화려함으로.
  // 빛나는 부분은 class="sf-glow" (시동을 켜면 켜진다). 번짐은 filter 대신 굵고 흐린 선을 겹쳐 그린다(아이패드에서 가볍게)
  // ======================================================================
  var LUX = '화려한 계기판';
  function ang(f) { return -120 + f * 240; }
  function arc(r, a, b) { return G.arc(0, 0, r, a, b); }
  // 빛나는 선: 굵고 흐린 것부터 겹친다
  function neon(d, col, w, more) { return line(d, col, w * 3.2, 'opacity="0.13" ' + (more || '')) + line(d, col, w * 1.9, 'opacity="0.28" ' + (more || '')) + line(d, col, w, more) + line(d, '#fff', w * 0.32, 'opacity="0.85" ' + (more || '')); }
  // 값만큼 차오르는 빛나는 활 (.sf-tr). paint 는 trailTo
  function glowArc(r, w, stroke) {
    var d = arc(r, -120, 120);
    return '<g class="sf-tr sf-glow" fill="none" stroke="' + stroke + '" stroke-linecap="round">' + [[2.6, 0.16], [1.6, 0.3], [1, 1]].map(function (k) { return '<path d="' + d + '" pathLength="100" stroke-dasharray="0 200" stroke-width="' + w * k[0] + '" opacity="' + k[1] + '"/>'; }).join('') + '<path d="' + d + '" pathLength="100" stroke-dasharray="0 200" stroke="#fff" stroke-width="' + w * 0.28 + '" opacity="0.8"/></g>';
  }
  function trailTo(g) { var ps = all(g, '.sf-tr path'); return function (f) { var v = f < 0.004 ? '0 200' : (f * 100).toFixed(1) + ' 200'; ps.forEach(function (n) { put(n, 'stroke-dasharray', v); }); }; }
  function hand(len, tail, w, a, b, glow) { return '<g class="sf-hand">' + (glow ? '<g class="sf-glow">' + line('M0 ' + -tail * 0.4 + 'V' + -len, glow, w * 2.2, 'opacity="0.28"') + '</g>' : '') + path('M' + -w / 2 + ' ' + tail + 'L' + -w * 0.42 + ' -30L-1.5 ' + -len + 'H1.5L' + w * 0.42 + ' -30L' + w / 2 + ' ' + tail + 'Z', a, 'stroke="' + b + '" stroke-width="2.5" stroke-linejoin="round"') + '</g>'; }
  function turnTo(g) { var h = g.querySelector('.sf-hand'); return function (f) { put(h, 'transform', 'rotate(' + ang(f).toFixed(1) + ')'); }; }
  function marks(cfg, L, r, len, col, w, red) { // 눈금: 큰 것·작은 것
    var n = L ? 16 : 24, m = L ? 2 : 4, o = '';
    range(n + 1).forEach(function (i) { var a = ang(i / n), b = i % m === 0, p = polar(r, a), q = polar(r - (b ? len : len * 0.55), a); o += line('M' + r2(p.x) + ' ' + r2(p.y) + 'L' + r2(q.x) + ' ' + r2(q.y), L && i / n >= 6.5 / 8 ? red || '#ff4a3a' : col, b ? w : w * 0.55, 'style="stroke-linecap:butt"'); });
    return o;
  }
  function nums(cfg, L, r, size, col, more, red) { return steps(cfg, L).map(function (v) { var a = ang(v / cfg.max), p = polar(r - (v > 99 ? 8 : 0) * Math.abs(Math.sin(a * Math.PI / 180)), a); return text(p.x, p.y, v, L ? size + 6 : size, L && v >= 7 ? red || '#ff6a5a' : col, more); }).join(''); }
  function limArc(L, r) { return L ? '' : '<g class="sf-lim">' + path('M0 ' + -r + 'l-11 -20h22z', '#ff5a3c', 'stroke="#fff" stroke-width="3" stroke-linejoin="round"') + '</g>'; }
  function limTo(g) { var n = g.querySelector('.sf-lim'); return function (o) { put(n, 'transform', 'rotate(' + ang(o.limit).toFixed(1) + ')'); }; }
  function hsl(h, l) { return 'hsl(' + Math.round(h) + ',95%,' + (l || 58) + '%)'; }

  // ---------- 10. 무드 조명: 무지개 빛 고리가 천천히 돌고, 속도만큼 하얀 빛이 달린다 ----------
  FORMS.push({
    id: 'aurora', name: '무지개 무드 조명', group: LUX, col: { rim: '#6b7cff', face: '#0b0f24', num: '#ffffff', acc: '#b48cff', bg: '#120a2a', big: ['#ffffff', '#5a35d8'] }, size: 112,
    dial: function (cfg, L) {
      var o = round('sf-au-' + (L ? 'l' : 'r'), ['#aab4d8', '#171b30'], ['#141a3c', '#04050e']);
      o += '<g class="sf-glow"><g class="sf-turn">' + range(36).map(function (i) { var a = i * 10; return path(arc(192, a, a + 10.6), 'none', 'stroke="' + hsl(a) + '" stroke-width="30" opacity="0.25"') + path(arc(196, a, a + 10.6), 'none', 'stroke="' + hsl(a) + '" stroke-width="11"'); }).join('') + '</g></g>' +
        '<g class="sf-glow"><g class="sf-back">' + range(24).map(function (i) { var p = polar(104, i * 15); return circ(p.x, p.y, i % 2 ? 2.6 : 4.4, hsl(i * 15, 70)); }).join('') + '</g></g>' +
        line(arc(170, -120, 120), '#232b52', 14) + glowArc(170, 14, L ? '#ff7ad9' : '#7ae0ff') + nums(cfg, L, 134, 38, '#fff') +
        '<g class="sf-hand"><g class="sf-glow">' + circ(0, -170, 22, '#fff', 'opacity="0.25"') + circ(0, -170, 14, '#fff') + '</g></g>' + circ(0, 0, 92, '#0a0d20', 'stroke="#3a4684" stroke-width="3"');
      return o + limArc(L, 158) + big(L, 0, 40) + glassC();
    },
    live: function (g) { var a = trailTo(g), b = turnTo(g), c = limTo(g); return function (f, v, o) { a(f); b(f); c(o); }; }
  });

  // ---------- 11. 슈퍼카 칼날 화면: 비스듬한 칼날이 하나씩 켜지며 점점 길어진다 ----------
  FORMS.push({
    id: 'blade', name: '슈퍼카 칼날 화면', group: LUX, col: { rim: '#ffb800', face: '#0b0c0f', num: '#ffffff', acc: '#ffc21f', bg: '#1c1402', big: ['#ffffff', '#d97a00'] }, size: 104,
    dial: function (cfg, L) {
      var id = 'sf-bl-' + (L ? 'l' : 'r'), oct = 'M-92 -210H92L210 -92V92L92 210H-92L-210 92V-92Z', n = 28, o = defs(id, ['#ffd84a', '#7a4a00'], ['#23262c', '#060709']);
      o += path(oct, 'rgba(0,0,0,0.45)', 'transform="translate(0 9) scale(1.04)"') + path(oct, 'url(#' + id + '-rim)', 'stroke="#0a0b0d" stroke-width="3" stroke-linejoin="round"') + path(oct, '#0a0b0d', 'transform="scale(0.955)"') + path(oct, 'url(#' + id + '-face)', 'transform="scale(0.93)"');
      for (var y = -3; y <= 3; y++) for (var x = -3; x <= 3; x++) if (Math.abs(x) + Math.abs(y) < 6) o += '<polygon points="' + K.hexPoints(r2(x * 52 + (y % 2 ? 26 : 0)), y * 45, 27) + '" fill="none" stroke="#ffb800" stroke-width="1.6" opacity="0.13"/>';
      range(n).forEach(function (i) { // 뒤로 갈수록 길고 붉은 칼날
        var a = -122 + i * 244 / n, b = a + 6.4, t = i / n, r1 = 190, r0 = 166 - t * 46, p = [polar(r0, a - 5), polar(r1, a), polar(r1, b), polar(r0, b - 5)], c = t < 0.4 ? '#ffd21f' : t < 0.65 ? '#ff9a1f' : t < 0.8 ? '#ff5a1f' : '#ff2438', d = 'M' + p.map(function (q) { return r2(q.x) + ' ' + r2(q.y); }).join('L') + 'Z';
        o += '<g data-b="' + i + '" class="sf-bar">' + path(d, c, 'stroke="' + c + '" stroke-width="9" stroke-opacity="0.28" stroke-linejoin="round"') + line('M' + r2(p[1].x) + ' ' + r2(p[1].y) + 'L' + r2(p[0].x) + ' ' + r2(p[0].y), '#fff', 2.4, 'opacity="0.75"') + '</g>';
      });
      o += steps(cfg, L, L ? 2 : 80).map(function (v) { var t = v / cfg.max, p = polar(134 - t * 34 - (v > 99 ? 5 : 0), -122 + t * 244); return text(p.x, p.y, v, L ? 40 : 34, L && v >= 7 ? '#ff6a5a' : '#fff'); }).join('');
      return o + '<g class="sf-red">' + path(oct, 'none', 'stroke="#ff2438" stroke-width="12" transform="scale(0.955)"') + '</g>' + big(L, 0, 38) + '<g class="sf-glow">' + neon('M-54 74L0 104L54 74', '#ffb800', 5) + neon('M-36 100L0 120L36 100', '#ff5a1f', 4) + '</g>' + glassR(150, 200, 60);
    },
    live: function (g, cfg, L) {
      var bs = all(g, '[data-b]'), red = g.querySelector('.sf-red');
      return function (f, v, o) { bs.forEach(function (b, i) { pick(b, 'on', f * 28 > i + 0.3); }); pick(red, 'on', L ? v >= 6.5 : o.s.overspeed && o.s.engineOn); };
    }
  });

  // ---------- 12. 보석 계기: 금테에 다이아몬드, 무늬 새긴 파란 판 (최고급 차의 손으로 새긴 계기) ----------
  FORMS.push({
    id: 'jewel', name: '금과 다이아몬드', group: LUX, col: { rim: '#f0cf7a', face: '#0d2a6b', num: '#fff3cf', acc: '#ffe08a', bg: '#0a1230', big: ['#fff6da', '#8a6414'] }, size: 82,
    dial: function (cfg, L) {
      var id = 'sf-je-' + (L ? 'l' : 'r'), o = '<defs><radialGradient id="' + id + '-j"><stop offset="0" stop-color="#4a86ff"/><stop offset="0.6" stop-color="#1b47b0"/><stop offset="1" stop-color="#071a4a"/></radialGradient></defs>' + round(id, ['#fff0b8', '#9a6a18'], ['#1b47b0', '#071a4a']) + circ(0, 0, 176, 'url(#' + id + '-j)');
      o += '<g fill="none" stroke="#bcd4ff" stroke-width="1.5" opacity="0.3">' + range(18).map(function (i) { return '<ellipse rx="172" ry="70" transform="rotate(' + i * 10 + ')"/>'; }).join('') + '</g>' + circ(0, 0, 176, 'none', 'stroke="#f0cf7a" stroke-width="5"');
      o += range(36).map(function (i) { var p = polar(193, i * 10); return at(p.x, p.y, '<g transform="rotate(' + i * 10 + ')">' + path('M0 -13L11 0L0 13L-11 0Z', '#dff1ff', 'stroke="#fff" stroke-width="1.5"') + path('M0 -13L4 0L0 13L-4 0Z', '#fff') + path('M-11 0H11L0 13Z', '#9cc8f0', 'opacity="0.7"') + '</g>'); }).join('');
      o += '<g fill="#fff">' + range(9).map(function (i) { var p = polar(193, i * 40 + (L ? 10 : 30)); return at(p.x, p.y, '<path class="sf-spark" style="animation-delay:' + (-i * 0.53).toFixed(2) + 's" d="M0 -30L4 -4L30 0L4 4L0 30L-4 4L-30 0L-4 -4Z"/>'); }).join('') + '</g>';
      o += marks(cfg, L, 170, 20, '#ffe9a8', 7, '#ff5a6a') + nums(cfg, L, 126, 42, '#fff3cf', 'stroke="#0a2358" stroke-width="7" paint-order="stroke"') + rect(-84, 82, 168, 90, 22, '#071a4a', 'stroke="#f0cf7a" stroke-width="5"') + limArc(L, 150);
      return o + hand(158, 34, 20, '#ffe39a', '#7a5210', '#fff0b8') + circ(0, 0, 30, '#f0cf7a', 'stroke="#7a5210" stroke-width="3"') + circ(0, 0, 20, '#d3122e') + path('M-12 -12L0 -17L12 -12L16 0H-16Z', '#ff7a8c') + big(L, 0, 160) + glassC();
    },
    live: function (g) { var b = turnTo(g), c = limTo(g); return function (f, v, o) { b(f); c(o); }; }
  });

  // ---------- 13. 톱니가 보이는 계기: 속이 들여다보이는 기계, 엔진이 빨라지면 톱니도 빨리 돈다 ----------
  function cog(r, n, col, edge, holes) {
    var d = '', i, a = 360 / n;
    for (i = 0; i < n; i++) [[r, -0.28], [r + r * 0.13 + 4, -0.17], [r + r * 0.13 + 4, 0.17], [r, 0.28]].forEach(function (k) { var p = polar(k[0], (i + k[1]) * a); d += (d ? 'L' : 'M') + r2(p.x) + ' ' + r2(p.y); });
    return path(d + 'Z', col, 'stroke="' + edge + '" stroke-width="3" stroke-linejoin="round"') + circ(0, 0, r * 0.8, 'none', 'stroke="' + edge + '" stroke-width="2.5" opacity="0.7"') + range(holes).map(function (h) { var p = polar(r * 0.5, h * 360 / holes); return circ(p.x, p.y, r * 0.2, '#0b0e14', 'stroke="' + edge + '" stroke-width="2.5"'); }).join('') + circ(0, 0, r * 0.17, '#d3122e', 'stroke="#ffe39a" stroke-width="3"');
  }
  FORMS.push({
    id: 'cogs', name: '톱니가 보이는 기계', group: LUX, col: { rim: '#6f8cff', face: '#11151d', num: '#ffffff', acc: '#ffb86b', bg: '#0d1020', big: ['#ffffff', '#2a3a86'] }, size: 84,
    dial: function (cfg, L) {
      var id = 'sf-cg-' + (L ? 'l' : 'r'), k = L ? 1 : -1;
      return '<defs><linearGradient id="' + id + '-t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd98a"/><stop offset="0.3" stop-color="#c06bff"/><stop offset="0.6" stop-color="#3f7dff"/><stop offset="1" stop-color="#35e0d8"/></linearGradient><clipPath id="' + id + 'c"><circle r="146"/></clipPath></defs>' + round(id, ['#c9d3e6', '#3a4256'], ['#1b212d', '#07090d']) + circ(0, 0, 207, 'none', 'stroke="url(#' + id + '-t)" stroke-width="13"') +
        circ(0, 0, 148, '#0b0e14', 'stroke="#59657a" stroke-width="4"') + '<g clip-path="url(#' + id + 'c)">' + [[-74 * k, -52, 62, 16, '#c9973f', '#5a3a10', 5], [38 * k, -88, 40, 11, '#aeb9c8', '#3a4454', 4], [82 * k, -4, 50, 13, '#c9973f', '#5a3a10', 5], [-8 * k, 34, 52, 14, '#8f9db0', '#2f3947', 5], [-104 * k, 62, 42, 11, '#d98a54', '#5a2a10', 4]].map(function (c, i) { return at(c[0], c[1], '<g data-c="' + (i % 2 ? -1 : 1) * 62 / c[2] + '">' + cog(c[2], c[3], c[4], c[5], c[6]) + '</g>'); }).join('') + '</g>' + circ(0, 0, 148, 'none', 'stroke="#000" stroke-width="16" opacity="0.35"') +
        marks(cfg, L, 200, 20, '#fff', 7) + nums(cfg, L, 162, 36, '#fff', 'stroke="#0b0e14" stroke-width="10" paint-order="stroke"') + rect(-88, 78, 176, 96, 24, '#0b0e14', 'stroke="url(#' + id + '-t)" stroke-width="6"') + limArc(L, 176) +
        hand(180, 38, 17, '#ff4a2e', '#fff', '#ff7a4a') + circ(0, 0, 24, '#e8edf5', 'stroke="#2a3244" stroke-width="4"') + circ(0, 0, 9, '#ff4a2e') + big(L, 0, 160) + glassC();
    },
    live: function (g) {
      var b = turnTo(g), c = limTo(g), cs = all(g, '[data-c]').map(function (n) { return [n, +n.getAttribute('data-c')]; }), a = 0;
      return function (f, v, o) { b(f); c(o); if (f > 0.004) a = (a + (14 + f * 210) * o.dt) % 360000; cs.forEach(function (k) { put(k[0], 'transform', 'rotate(' + (a * k[1]).toFixed(1) + ')'); }); };
    }
  });

  // ---------- 14. 입체 화면: 빛 고리가 안쪽에서 앞으로 날아온다 (요즘 차의 3D 계기) ----------
  FORMS.push({
    id: 'depth', name: '입체로 날아오는 빛', group: LUX, col: { rim: '#2ad4ff', face: '#050818', num: '#ffffff', acc: '#ff5ad0', bg: '#0c0620', big: ['#ffffff', '#c41c94'] }, size: 122,
    dial: function (cfg, L) {
      var id = 'sf-de-' + (L ? 'l' : 'r'), a = L ? '#ff4fc8' : '#28d8ff', b = L ? '#8a5cff' : '#5c7dff';
      return '<defs><radialGradient id="' + id + '-g"><stop offset="0" stop-color="' + b + '" stop-opacity="0.75"/><stop offset="0.55" stop-color="' + a + '" stop-opacity="0.16"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>' + round(id, ['#5a6a9a', '#10142a'], ['#0a1030', '#02030a']) + '<g class="sf-glow">' + circ(0, 0, 196, 'url(#' + id + '-g)') +
        range(24).map(function (i) { var p = polar(58, i * 15), q = polar(190, i * 15); return line('M' + r2(p.x) + ' ' + r2(p.y) + 'L' + r2(q.x) + ' ' + r2(q.y), a, 1.6, 'opacity="0.3"'); }).join('') + range(5).map(function (i) { return '<g data-r="' + i + '">' + '<polygon points="' + K.hexPoints(0, 0, 190) + '" fill="none" stroke="' + (i % 2 ? a : b) + '" stroke-width="5"/></g>'; }).join('') + '</g>' +
        line(arc(182, -120, 120), '#141a3a', 24) + glowArc(182, 17, a) + '<g class="sf-hand"><g class="sf-glow">' + rect(-7, -204, 14, 46, 6, '#fff') + rect(-15, -208, 30, 54, 12, a, 'opacity="0.4"') + '</g></g>' + nums(cfg, L, 142, 38, '#fff', 'stroke="#050818" stroke-width="8" paint-order="stroke"') + limArc(L, 166) + big(L, 0, 44) + glassC();
    },
    live: function (g) {
      var a = trailTo(g), b = turnTo(g), c = limTo(g), rs = all(g, '[data-r]'), z = 0;
      return function (f, v, o) { a(f); b(f); c(o); if (f > 0.004) z = (z + (0.08 + f * 0.9) * o.dt) % 1; rs.forEach(function (n, i) { var t = (z + i / 5) % 1; put(n, 'transform', 'scale(' + (0.28 + t * t * 0.72).toFixed(3) + ') rotate(' + (t * 24).toFixed(1) + ')'); put(n, 'opacity', (t < 0.8 ? t * 0.75 : (1 - t) * 3).toFixed(2)); }); };
    }
  });

  // ---------- 15. 달아오르는 터빈: 터보 날개가 돌고, 빨라질수록 붉게 달아오른다 ----------
  FORMS.push({
    id: 'turbo', name: '달아오르는 터보', group: LUX, col: { rim: '#c9d0d8', face: '#15171b', num: '#ffffff', acc: '#ff8a2a', bg: '#1f0d03', big: ['#ffffff', '#c4420a'] }, size: 82,
    dial: function (cfg, L) {
      var id = 'sf-tu-' + (L ? 'l' : 'r');
      return '<defs><radialGradient id="' + id + '-h"><stop offset="0.3" stop-color="#ffe14a"/><stop offset="0.65" stop-color="#ff6a1a"/><stop offset="1" stop-color="#c4120a" stop-opacity="0"/></radialGradient><linearGradient id="' + id + '-b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4f7fb"/><stop offset="1" stop-color="#6b7684"/></linearGradient><linearGradient id="' + id + '-a" gradientUnits="userSpaceOnUse" x1="-180" y1="0" x2="180" y2="0"><stop offset="0" stop-color="#ffd23f"/><stop offset="0.5" stop-color="#ff8a1f"/><stop offset="1" stop-color="#ff2a1a"/></linearGradient></defs>' + round(id, ['#f0f4f8', '#4a525c'], ['#24272d', '#08090b']) +
        circ(0, 0, 116, '#0a0b0d', 'stroke="#8a95a3" stroke-width="6"') + '<g class="sf-heat">' + circ(0, 0, 116, 'url(#' + id + '-h)') + '</g><g class="sf-fan">' + range(12).map(function (i) { return '<g transform="rotate(' + i * 30 + ')">' + path('M-8 -52C-26 -76 -24 -98 -4 -109L18 -105C2 -92 2 -74 14 -52Z', 'url(#' + id + '-b)', 'stroke="#2a3038" stroke-width="2" opacity="0.88"') + '</g>'; }).join('') + '</g>' +
        circ(0, 0, 66, '#14171c', 'stroke="#c9d0d8" stroke-width="5"') + line(arc(188, -120, 120), '#2a2320', 18) + glowArc(188, 16, 'url(#' + id + '-a)') + marks(cfg, L, 176, 12, '#fff', 5) + nums(cfg, L, 143, 36, '#fff', 'stroke="#0a0b0d" stroke-width="8" paint-order="stroke"') + '<g class="sf-hand"><g class="sf-glow">' + rect(-6, -204, 12, 36, 5, '#fff') + '</g></g>' + limArc(L, 166) + big(L, 0, 29) + glassC();
    },
    live: function (g) {
      var a = trailTo(g), b = turnTo(g), c = limTo(g), fan = g.querySelector('.sf-fan'), heat = g.querySelector('.sf-heat'), r = 0;
      return function (f, v, o) { a(f); b(f); c(o); if (f > 0.004) r = (r + (60 + f * 900) * o.dt) % 360; put(fan, 'transform', 'rotate(' + r.toFixed(0) + ')'); put(heat, 'opacity', (f < 0.004 ? 0 : 0.12 + f * 0.95).toFixed(2)); };
    }
  });

  // ---------- 16. 춤추는 무지개 막대: 80년대 고급 디지털 계기처럼 색색 막대가 출렁인다 ----------
  FORMS.push({
    id: 'spectrum', name: '춤추는 무지개 막대', group: LUX, col: { rim: '#4a4f57', face: '#06070a', num: '#ffffff', acc: '#ff6ad5', bg: '#14061c', big: ['#ffffff', '#6a1cc4'] }, size: 128,
    dial: function (cfg, L) {
      var id = 'sf-sp-' + (L ? 'l' : 'r'), n = 18, o = plate(id, 214, 200, 30, BLACK, ['#12101c', '#030306']);
      range(n).forEach(function (i) { var x = -186 + i * 20.8, c = hsl(200 - i / (n - 1) * 230); o += rect(x, -20, 16, 146, 2, c, 'opacity="0.1"') + '<g data-b="' + i + '"><rect x="' + r2(x) + '" y="-146" width="16" height="146" fill="' + c + '"/></g><g data-m="' + i + '" class="sf-glow">' + rect(r2(x), -5, 16, 5, 1, '#fff') + '</g>'; });
      o += range(12).map(function (i) { return rect(-190, -9 + i * 12.2, 380, 3, 0, '#05050a'); }).join('') + '<g class="sf-glow">' + neon('M-188 132H188', '#ff6ad5', 3.4) + neon('M-150 -182H150', '#5ce0ff', 3.4) + '</g>' + steps(cfg, L, L ? 2 : 60).map(function (v) { return text(-164 + v / cfg.max * 328, 160, v, L ? 40 : 35, '#fff'); }).join('');
      return o + big(L, 0, -58) + glassR(214, 200, 46);
    },
    live: function (g) {
      var bs = all(g, '[data-b]'), ms = all(g, '[data-m]'), top = bs.map(function () { return 0; });
      return function (f, v, o) { // 지금 값까지의 막대만 높이 뛰고, 그 뒤는 낮게 깔린다
        bs.forEach(function (b, i) {
          var on = Math.max(0, Math.min(1, f * 18 - i + 0.2)), w = 0.72 + 0.28 * Math.sin(o.now / 130 + i * 1.7) * Math.cos(o.now / 210 + i * 0.6), h = f < 0.004 ? 0 : on * (0.62 + i / 18 * 0.38) * w;
          top[i] = Math.max(h, top[i] - o.dt * 0.55);
          put(b, 'transform', 'translate(0 126) scale(1 ' + h.toFixed(2) + ')');
          put(ms[i], 'transform', mv(0, 126 - top[i] * 146));
        });
      };
    }
  });

  // ---------- 17. 색이 변하는 빛 판: 판 전체가 빛나고, 빨라지면 파랑 → 보라 → 빨강 ----------
  var SHIFT = ['#1f8fff', '#2f74ff', '#4a5cff', '#7a48ff', '#a838f0', '#d42cc0', '#f02a80', '#ff2a3a'];
  FORMS.push({
    id: 'glow', name: '색이 변하는 빛 판', group: LUX, col: { rim: '#cfdcff', face: '#1a2a6a', num: '#ffffff', acc: '#9cc4ff', bg: '#0a1230', big: ['#ffffff', '#14204a'] }, size: 104,
    dial: function (cfg, L) {
      var id = 'sf-gl-' + (L ? 'l' : 'r');
      return '<defs><radialGradient id="' + id + '-w"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.62" stop-color="#fff" stop-opacity="0.06"/><stop offset="0.9" stop-color="#fff" stop-opacity="0.5"/><stop offset="1" stop-color="#fff" stop-opacity="0.85"/></radialGradient><radialGradient id="' + id + '-d"><stop offset="0" stop-color="#050818"/><stop offset="0.72" stop-color="#050818" stop-opacity="0.72"/><stop offset="1" stop-color="#050818" stop-opacity="0"/></radialGradient></defs>' + round(id, ['#ffffff', '#8a97ad'], ['#0c1230', '#04060f']) +
        '<g class="sf-glow">' + circ(0, 0, 199, SHIFT[0], 'class="sf-shift"') + circ(0, 0, 199, 'url(#' + id + '-w)') + '</g>' + circ(0, 0, 150, 'url(#' + id + '-d)') + '<g class="sf-glow"><g class="sf-turn">' + range(3).map(function (i) { return line(arc(96, i * 120, i * 120 + 70), '#fff', 5, 'opacity="0.75"'); }).join('') + '</g><g class="sf-back">' + range(4).map(function (i) { return line(arc(84, i * 90, i * 90 + 40), '#fff', 3, 'opacity="0.5"'); }).join('') + '</g></g>' +
        marks(cfg, L, 197, 26, '#fff', 8, '#fff') + nums(cfg, L, 145, 44, '#fff', 'stroke="#0a1230" stroke-width="8" paint-order="stroke"', '#ffd0d4') + limArc(L, 172) + '<g class="sf-hand">' + path('M-13 -92L-2 -188H2L13 -92Z', '#fff', 'stroke="#0a1230" stroke-width="4" stroke-linejoin="round"') + '</g>' + big(L, 0, 37) + glassC();
    },
    live: function (g) {
      var b = turnTo(g), c = limTo(g), s = g.querySelector('.sf-shift');
      return function (f, v, o) { b(f); c(o); put(s, 'fill', SHIFT[Math.max(0, Math.min(7, Math.floor(f * 9)))]); };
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
      id: 'cockpit-' + key, key: key, cls: 'skin form', name: F.name, group: F.group || GROUP, mini: 'circle',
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
