// 예전 버전(v1/, 아이가 재미있게 즐긴 2026.11.12 · ba73670) 안에서만 쓰는 파일. tools/publish.js 가 v1/back.js 로 넣는다.
// 예전 버전의 부모님 설정 창에 '새 버전으로' 버튼을 붙인다 (예전 버전의 코드는 그대로 둔다).
(function () {
  'use strict';
  var root = document.getElementById('rest');
  if (!root || !window.MutationObserver) return;
  function add() {
    var box = root.querySelector('.rest-box.wide');
    if (!box || box.querySelector('#to-new')) return;
    var row = document.createElement('div');
    row.className = 'rest-row';
    row.id = 'to-new';
    row.innerHTML = '<b>지금은 예전 버전이에요</b><div><button type="button" class="rest-chip on">🆕 새 버전으로 바꾸기</button></div>';
    row.addEventListener('click', function (e) {
      if (!e.target.closest('button')) return;
      e.stopPropagation();
      try { localStorage.removeItem('dash.useV1'); } catch (err) { /* 무시 */ }
      location.replace('../index.html');
    });
    var tabs = box.querySelector('.rest-tabs');
    box.insertBefore(row, tabs ? tabs.nextSibling : box.firstChild);
  }
  new MutationObserver(add).observe(root, { childList: true, subtree: true });
})();
