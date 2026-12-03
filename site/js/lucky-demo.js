/*
 * 행운 룰렛 · 포인트 받기 시연 화면 (시연 사이트 전용)
 *
 * 흐름: 참여(동의 및 당첨확인) → 룰렛이 돌다가 10,000 에서 멈춤 → "당첨을 축하합니다" 티켓
 *       → 포인트 받기 → "나의 포인트에 저장되었습니다" 안내 → 확인 → 메인
 *
 * - 의뢰처 요청(2026-12): 룰렛 연출, 포인트를 받은 뒤 어디에 저장됐는지 알려 주는 안내.
 * - 시연 사이트에는 서버·DB 가 없어서 포인트는 실제로 저장되지 않는다. 화면 아래에 그렇게 적어 둔다.
 * - js/site-fixes.js 가 시연 주소에서 참여 폼(send_form)을 제출할 때만 이 파일을 불러와 LuckyDemo.start() 를 부른다.
 *   실제 사이트(gwangyangpang.com · .kr)에서는 불러오지 않는다.
 * - 실제 사이트에 넣으려면: 서버가 만드는 당첨 화면에서 LuckyDemo.start({ amount: <당첨 포인트> }) 를 부르고,
 *   포인트 저장이 끝난 뒤 저장 안내를 띄우도록 서버 담당자가 연결해야 한다 (README 참고).
 * - 색은 리뉴얼 테마(css/renewal.css 의 --pri, --acc …)를 그대로 쓴다.
 */
(function () {
  'use strict';
  if (window.LuckyDemo) return;
  var SELF_SRC = (document.currentScript && document.currentScript.src) || '';

  var T = {
    spinning: { ko: '행운 룰렛을 돌리고 있어요', en: 'Spinning the lucky wheel', ja: 'ラッキールーレットを回しています', zh: '幸运转盘转动中' },
    win: { ko: '당첨을 축하합니다!', en: 'Congratulations!', ja: '当選おめでとうございます！', zh: '恭喜您中奖！' },
    miss: { ko: '꽝', en: 'MISS', ja: 'はずれ', zh: '未中奖' },
    lose: { ko: '아쉽게도 꽝이에요', en: 'No luck this time', ja: '残念、はずれです', zh: '很遗憾，未中奖' },
    loseSub: {
      ko: '다음 기회에 다시 도전해 주세요.',
      en: 'Better luck next time.',
      ja: 'また次の機会に挑戦してください。',
      zh: '下次再来挑战吧。'
    },
    points: { ko: '포인트', en: 'points', ja: 'ポイント', zh: '积分' },
    exchange: {
      ko: '{place}에서 선물로 교환할 수 있어요',
      en: 'Exchange them for a gift at {place}',
      ja: '{place}でプレゼントと交換できます',
      zh: '可在{place}兑换礼品'
    },
    get: { ko: '포인트 받기', en: 'Get points', ja: 'ポイントを受け取る', zh: '领取积分' },
    saved: { ko: '나의 포인트에 저장되었습니다', en: 'Saved to My Points', ja: 'マイポイントに保存されました', zh: '已保存到我的积分' },
    savedSub: {
      ko: "화면 위 '내 포인트'에서 언제든 확인할 수 있어요.",
      en: "You can check them anytime under 'My Points' at the top.",
      ja: '画面上の「マイポイント」でいつでも確認できます。',
      zh: '可随时在页面上方的“我的积分”中查看。'
    },
    ok: { ko: '확인', en: 'OK', ja: 'OK', zh: '确定' },
    demo: {
      ko: '시연용 화면이에요. 실제 포인트는 저장되지 않아요.',
      en: 'Demo screen. Points are not actually saved.',
      ja: 'デモ画面のため、ポイントは実際には保存されません。',
      zh: '此为演示画面，积分不会实际保存。'
    }
  };
  var PLACE = {
    ko: '종합안내 7번 부스', en: 'Booth 7 (Information Center)', ja: '総合案内 7番ブース', zh: '综合咨询 7号展位'
  };

  // 룰렛 칸 (위에서부터 시계 방향). 0 = 꽝. 결과 칸 중 하나에서 멈춘다.
  var SLOTS = [0, 3000, 1000, 10000, 2000, 5000, 1000, 20000];
  // 당첨 확률 (시연용 임시: 반반). 실제로는 서버가 결과를 정해 start({ amount }) 로 넘긴다 (0 = 꽝).
  // 발표 때 결과를 고정하려면 주소 끝에 ?roulette=1 (항상 당첨) 또는 ?roulette=0 (항상 꽝)
  var WIN_AMOUNT = 10000;
  var WIN_RATE = 0.5;
  function drawAmount() {
    var m = location.search.match(/[?&]roulette=([01])(&|$)/);
    if (m) return m[1] === '1' ? WIN_AMOUNT : 0;
    return Math.random() < WIN_RATE ? WIN_AMOUNT : 0;
  }

  var CSS =
    '.ld-layer{position:fixed;inset:0;z-index:100001;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
    'padding:24px 20px calc(24px + env(safe-area-inset-bottom));box-sizing:border-box;overflow-y:auto;' +
    'background:var(--bg,#0E0D12);color:var(--text,#fff);font-family:var(--font,sans-serif);text-align:center}' +
    '.ld-layer *{box-sizing:border-box}' +
    '.ld-stage{width:100%;max-width:380px;display:flex;flex-direction:column;align-items:center;gap:20px}' +
    // 사이트 CSS 가 h1·h2 색을 검게 덮어써서 !important 로 되돌린다
    '.ld-layer .ld-title,.ld-layer .ld-box h2{color:var(--text,#fff) !important;letter-spacing:-.01em !important;word-spacing:normal !important;text-align:center !important}' +
    '.ld-title{margin:0;font-family:var(--display,inherit);font-weight:900;font-size:26px;line-height:1.3;letter-spacing:-.02em;word-break:keep-all}' +
    '.ld-layer .ld-dots{font:inherit !important;color:inherit !important}' +
    '.ld-dots::after{content:"";animation:ld-dots 1.2s steps(4) infinite}' +
    '@keyframes ld-dots{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}' +
    '.ld-wheel-box{position:relative;width:min(300px,78vw);aspect-ratio:1}' +
    '.ld-wheel{width:100%;height:100%;display:block;transform:rotate(0deg);will-change:transform}' +
    '.ld-wheel.spin{transition:transform 4.6s cubic-bezier(.12,.72,.08,1)}' +
    '.ld-pointer{position:absolute;left:50%;top:-6px;width:34px;height:40px;transform:translateX(-50%);z-index:2;filter:drop-shadow(0 4px 6px rgba(0,0,0,.45))}' +
    '.ld-hub{position:absolute;left:50%;top:50%;width:22%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;' +
    'background:var(--bg,#0E0D12);border:4px solid var(--acc,#D4FF3A);display:grid;place-items:center;font-family:var(--display,inherit);' +
    'font-weight:900;font-size:13px;color:var(--acc,#D4FF3A);letter-spacing:.04em}' +
    '.ld-ticket{position:relative;width:100%;background:var(--tile-2,#26232E);border:1px solid var(--line,#34303D);border-radius:var(--radius,22px);padding:28px 20px 24px}' +
    '.ld-ticket::before,.ld-ticket::after{content:"";position:absolute;top:50%;width:26px;height:26px;margin-top:-13px;border-radius:50%;background:var(--bg,#0E0D12)}' +
    '.ld-ticket::before{left:-14px}.ld-ticket::after{right:-14px}' +
    '.ld-amount{display:block;font-family:var(--display,inherit);font-weight:900;font-size:64px;line-height:1;color:var(--acc,#D4FF3A);letter-spacing:-.02em}' +
    '.ld-unit{display:block;margin-top:8px;font-size:18px;font-weight:700;color:var(--text,#fff)}' +
    '.ld-place{display:block;margin-top:16px;font-size:15px;color:var(--sub,#A9A4B4);word-break:keep-all}' +
    '.ld-check{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:var(--pri,#FF3D8B);color:var(--on-pri,#0E0D12)}' +
    '.ld-check svg{width:34px;height:34px}' +
    '.ld-check.ld-miss{background:var(--tile-2,#26232E);color:var(--sub,#A9A4B4);border:1px solid var(--line,#34303D)}' +
    '.ld-lose-sub{margin:0;font-size:17px;line-height:1.5;color:var(--sub,#A9A4B4);word-break:keep-all}' +
    '.ld-btn{all:unset;box-sizing:border-box;display:block;width:100%;height:58px;line-height:58px;border-radius:999px;cursor:pointer;text-align:center;' +
    'background:var(--acc,#D4FF3A);color:var(--on-acc,#0E0D12);font-family:var(--font,inherit);font-size:18px;font-weight:800}' +
    '.ld-btn:focus-visible{outline:3px solid var(--pri,#FF3D8B);outline-offset:3px}' +
    '.ld-demo{margin:0;font-size:13px;color:var(--sub,#A9A4B4);word-break:keep-all}' +
    '.ld-show{animation:ld-pop .45s cubic-bezier(.2,.9,.3,1.2) both}' +
    '@keyframes ld-pop{from{opacity:0;transform:scale(.92) translateY(12px)}to{opacity:1;transform:none}}' +
    '.ld-modal{position:fixed;inset:0;z-index:100002;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.7)}' +
    '.ld-box{width:100%;max-width:330px;background:var(--tile-2,#26232E);border:1px solid var(--line,#34303D);border-radius:var(--radius,22px);' +
    'padding:28px 22px 20px;display:flex;flex-direction:column;align-items:center;gap:14px}' +
    '.ld-box h2{margin:0;font-size:21px;font-weight:800;line-height:1.4;word-break:keep-all}' +
    '.ld-box p{margin:0;font-size:15px;line-height:1.5;color:var(--sub,#A9A4B4);word-break:keep-all}' +
    '@media (prefers-reduced-motion: reduce){.ld-wheel.spin{transition-duration:.01s}.ld-show{animation:none}.ld-dots::after{animation:none;content:"..."}}';

  var ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var ICON_MISS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 16c1-1.3 2.2-2 3.5-2s2.5.7 3.5 2"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="3"/></svg>';
  var ICON_WALLET ='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.4" fill="currentColor"/></svg>';

  function lang() {
    var l = (window.I18N && window.I18N.lang) || (window.RENEWAL && window.RENEWAL.lang) || 'ko';
    return T.win[l] ? l : 'ko';
  }
  function t(k) { var l = lang(); return T[k][l] || T[k].ko; }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function place() {
    var f = window.RENEWAL && window.RENEWAL.festival;
    var p = (f && f.exchangePlace) || PLACE;
    return p[lang()] || p.ko;
  }
  function reduced() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function addStyle() {
    if (document.getElementById('ld-style')) return;
    var st = document.createElement('style');
    st.id = 'ld-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  // 룰렛 그림 (SVG). 칸마다 색을 번갈아 칠하고 금액을 적는다.
  function wheelSVG() {
    var n = SLOTS.length, step = 360 / n, parts = [];
    var fills = ['var(--pri,#FF3D8B)', 'var(--tile-2,#26232E)'];
    var inks = ['var(--on-pri,#0E0D12)', 'var(--text,#fff)'];
    for (var i = 0; i < n; i++) {
      var a0 = (i * step - 90) * Math.PI / 180, a1 = ((i + 1) * step - 90) * Math.PI / 180;
      var x0 = (96 * Math.cos(a0)).toFixed(2), y0 = (96 * Math.sin(a0)).toFixed(2);
      var x1 = (96 * Math.cos(a1)).toFixed(2), y1 = (96 * Math.sin(a1)).toFixed(2);
      var c = i % 2;
      parts.push('<path d="M0 0L' + x0 + ' ' + y0 + 'A96 96 0 0 1 ' + x1 + ' ' + y1 + 'Z" fill="' + fills[c] + '" stroke="var(--bg,#0E0D12)" stroke-width="1.5"/>');
      var mid = i * step + step / 2;
      var label = SLOTS[i] ? fmt(SLOTS[i]) : t('miss');
      var size = SLOTS[i] ? (SLOTS[i] >= 10000 ? 15 : 16) : (label.length > 3 ? 14 : 19);
      parts.push('<text transform="rotate(' + mid + ') translate(0 -62)" text-anchor="middle" dominant-baseline="middle" ' +
        'font-family="var(--display,sans-serif)" font-weight="900" font-size="' + size + '" fill="' + inks[c] + '">' +
        label + '</text>');
    }
    return '<svg class="ld-wheel" viewBox="-100 -100 200 200" role="img" aria-hidden="true">' +
      '<circle r="99" fill="var(--acc,#D4FF3A)"/>' + parts.join('') + '</svg>';
  }

  function pointerSVG() {
    return '<svg class="ld-pointer" viewBox="0 0 34 40" aria-hidden="true"><path d="M17 38L3 6a3 3 0 0 1 2.7-4h22.6A3 3 0 0 1 31 6z" fill="var(--acc,#D4FF3A)" stroke="var(--bg,#0E0D12)" stroke-width="2.5"/></svg>';
  }

  function start(opts) {
    if (document.querySelector('.ld-layer')) return;
    opts = opts || {};
    var amount = (typeof opts.amount === 'number') ? opts.amount : drawAmount();
    var home = opts.home || 'index.html';
    addStyle();

    var layer = document.createElement('div');
    layer.className = 'ld-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', t('win'));
    layer.innerHTML =
      '<div class="ld-stage">' +
        '<h1 class="ld-title" aria-live="polite"><span class="ld-dots">' + t('spinning') + '</span></h1>' +
        '<div class="ld-wheel-box">' + pointerSVG() + wheelSVG() + '<div class="ld-hub">LUCKY</div></div>' +
        '<p class="ld-demo">' + t('demo') + '</p>' +
      '</div>';
    document.body.appendChild(layer);
    document.documentElement.style.overflow = 'hidden';

    // 결과 칸의 가운데가 맨 위(바늘)에 오도록 돌린다. 같은 결과 칸이 여럿이면 그중 아무 칸에서나 멈춘다.
    var matches = [];
    SLOTS.forEach(function (v, i) { if (v === amount) matches.push(i); });
    if (!matches.length) {   // 칸에 없는 금액(서버가 다른 금액을 준 경우): 첫 당첨 칸을 그 금액으로 바꿔 그린다
      SLOTS[0] = amount; matches = [0];
      layer.querySelector('.ld-wheel-box').innerHTML = pointerSVG() + wheelSVG() + '<div class="ld-hub">LUCKY</div>';
    }
    var idx = matches[Math.floor(Math.random() * matches.length)];
    var step = 360 / SLOTS.length;
    var target = 360 * 6 + (360 - (idx * step + step / 2));
    var wheel = layer.querySelector('.ld-wheel');
    var done = false;
    function finish() {
      if (done) return; done = true;
      if (amount > 0) showWin(layer, amount, home);
      else showLose(layer, home);
    }

    // 한 박자 쉬고 돌린다 (처음 그려진 뒤에 transition 이 걸리도록)
    setTimeout(function () {
      wheel.classList.add('spin');
      wheel.style.transform = 'rotate(' + target + 'deg)';
      wheel.addEventListener('transitionend', finish, { once: true });
      setTimeout(finish, reduced() ? 300 : 5200);   // transitionend 가 안 오는 경우 대비
    }, reduced() ? 50 : 450);
  }

  function showWin(layer, amount, home) {
    var stage = layer.querySelector('.ld-stage');
    stage.innerHTML =
      '<div class="ld-check ld-show">' + ICON_CHECK + '</div>' +
      '<h1 class="ld-title ld-show" style="animation-delay:.08s">' + t('win') + '</h1>' +
      '<div class="ld-ticket ld-show" style="animation-delay:.16s">' +
        '<span class="ld-amount">' + fmt(amount) + '</span>' +
        '<span class="ld-unit">' + t('points') + '</span>' +
        '<span class="ld-place">' + t('exchange').replace('{place}', place()) + '</span>' +
      '</div>' +
      '<button type="button" class="ld-btn ld-show" style="animation-delay:.24s">' + t('get') + '</button>' +
      '<p class="ld-demo">' + t('demo') + '</p>';
    var btn = stage.querySelector('.ld-btn');
    btn.focus();
    btn.addEventListener('click', function () { showSaved(layer, home); });
  }

  // 꽝: 포인트 받기·저장 안내 없이 바로 만족도 조사로
  function showLose(layer, home) {
    var stage = layer.querySelector('.ld-stage');
    stage.innerHTML =
      '<div class="ld-check ld-miss ld-show">' + ICON_MISS + '</div>' +
      '<h1 class="ld-title ld-show" style="animation-delay:.08s">' + t('lose') + '</h1>' +
      '<p class="ld-lose-sub ld-show" style="animation-delay:.16s">' + t('loseSub') + '</p>' +
      '<button type="button" class="ld-btn ld-show" style="animation-delay:.24s">' + t('ok') + '</button>' +
      '<p class="ld-demo">' + t('demo') + '</p>';
    var btn = stage.querySelector('.ld-btn');
    btn.focus();
    btn.addEventListener('click', function () { nextSurvey(home); });
  }

  function showSaved(layer, home) {
    var modal = document.createElement('div');
    modal.className = 'ld-modal';
    modal.setAttribute('role', 'alertdialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML =
      '<div class="ld-box ld-show">' +
        '<div class="ld-check">' + ICON_WALLET + '</div>' +
        '<h2>' + t('saved') + '</h2>' +
        '<p>' + t('savedSub') + '</p>' +
        '<button type="button" class="ld-btn">' + t('ok') + '</button>' +
        '<p class="ld-demo">' + t('demo') + '</p>' +
      '</div>';
    layer.appendChild(modal);
    var ok = modal.querySelector('.ld-btn');
    ok.focus();
    ok.addEventListener('click', function () { nextSurvey(home); });
  }

  // 의뢰처 요청: 저장 안내 다음 순서로 만족도 조사 → 당첨 여부 (js/survey-demo.js). 못 불러오면 메인으로.
  function nextSurvey(home) {
    if (window.SurveyDemo) { window.SurveyDemo.start({ home: home }); return; }
    var s = document.createElement('script');
    s.src = SELF_SRC ? SELF_SRC.replace(/lucky-demo\.js(\?.*)?$/, 'survey-demo.js') : 'js/survey-demo.js';
    s.onload = function () { if (window.SurveyDemo) window.SurveyDemo.start({ home: home }); else location.href = home; };
    s.onerror = function () { location.href = home; };
    document.head.appendChild(s);
  }

  window.LuckyDemo = { start: start };
})();
