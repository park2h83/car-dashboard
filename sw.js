// 오프라인 저장: 한 번 열어 둔 파일들을 기기에 보관해서, 인터넷이 없는 차 안에서도 열리게 한다.
// ** 한 버전은 통째로만 바꾼다 ** — 예전에는 파일마다 '인터넷 먼저, 느리면 보관본' 이라서, 업데이트 직후 인터넷이 느리면
// 새 파일과 옛 파일이 섞여 열려 화면이나 버튼이 멈출 수 있었다. 지금은:
//   1. 열 때는 늘 보관해 둔 한 벌로 바로 연다 (섞이지 않고, 인터넷이 느려도 빠르다)
//   2. 새 버전이 올라오면 뒤에서 전부 받는다. 하나라도 못 받으면 버리고 다음에 다시 (쓰던 한 벌은 그대로)
//   3. 다 받으면 js/app.js 가 아직 시동을 안 걸었을 때 새로 연다 (아니면 다음에 열 때)
// VERSION 은 공개 사이트에 올릴 때 tools/publish.js 가 바꿔 넣는다. 'dev' 면 아무것도 보관하지 않는다.
// v1/ (예전 버전)은 자기 서비스 워커가 따로 있다: 여기서는 건드리지 않는다. (보관 이름도 'dash-v1' 로 따로)
var VERSION = "2026.12.23 · 36657c7";
var PREFIX = 'dash-app-';
var CACHE = PREFIX + VERSION;
var ROOT = new URL('./', self.location).pathname;

// 파일 목록은 index.html 에서 읽으니 새 파일을 추가해도 여기를 고칠 필요가 없다.
self.addEventListener('install', function (e) {
  if (VERSION === 'dev') return;
  // 주소 뒤에 버전을 붙여 중간 저장소(CDN)의 옛 파일을 받지 않게 한다
  function get(url) {
    return fetch(url + '?v=' + encodeURIComponent(VERSION), { cache: 'reload' }).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r;
    });
  }
  e.waitUntil(Promise.all([caches.open(CACHE), get('./js/version.js').then(function (r) { return r.text(); }), get('./index.html')]).then(function (all) {
    if (all[1].indexOf(VERSION) < 0) throw new Error('아직 새 파일이 다 올라오지 않았다');
    var cache = all[0];
    return all[2].clone().text().then(function (html) {
      var urls = ['./manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
      html.replace(/(?:src|href)="([^"#:]+\.(?:js|css|png|webmanifest))"/g, function (_, url) { if (urls.indexOf('./' + url) < 0) urls.push('./' + url); });
      return Promise.all([cache.put('./index.html', all[2])].concat(urls.map(function (url) {
        return get(url).then(function (r) { return cache.put(url, r); });
      })));
    });
  }).catch(function (err) { return caches.delete(CACHE).then(function () { throw err; }); }));
});

// 화면이 다 열린 뒤에 app.js 가 부탁하면 새 버전으로 바꾼다 (여는 도중에 바뀌어 섞이지 않게)
self.addEventListener('message', function (e) { if (e.data === 'activate') self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { if (k.indexOf(PREFIX) === 0 && k !== CACHE) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (VERSION === 'dev' || req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(ROOT) !== 0 || url.pathname.indexOf(ROOT + 'v1/') === 0) return;
  var key = req.mode === 'navigate' ? './index.html' : url.pathname;
  e.respondWith(caches.open(CACHE).then(function (c) { return c.match(key, { ignoreSearch: true }); }).then(function (hit) { return hit || fetch(req); }));
});
