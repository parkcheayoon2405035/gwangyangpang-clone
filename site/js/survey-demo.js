/*
 * 만족도 조사 → 확인 → 당첨 여부 시연 화면 (시연 사이트 전용)
 *
 * 의뢰처 요청(2026-12, '플랫폼 화면수정2'):
 *   포인트 받기 → "나의 포인트에 저장되었습니다" → 다음 순서로 만족도 조사 → 확인 → 당첨 여부 화면
 * 이용가이드: "만족도 조사에 참여하시면 추첨에 의해 커피 쿠폰을 보내드립니다" → 당첨 여부 = 커피 쿠폰 추첨 결과
 *
 * - 들어오는 곳: ① lucky-demo.js 의 저장 안내에서 '확인'  ② 위쪽 '설문' 버튼(vote.html)
 * - 시연 사이트에는 서버·DB 가 없어 응답·추첨 결과는 저장되지 않는다. 화면 아래에 그렇게 적어 둔다.
 * - 실제 사이트(gwangyangpang.com · .kr)에서는 site-fixes.js 가 이 파일을 불러오지 않는다.
 * - 문항은 의뢰처에서 받지 못해 임의로 만들었다. 받으면 아래 QUESTIONS 만 바꾸면 된다.
 *   type: 'scale'(5단계 얼굴) | 'choice'(하나 고르기) | 'text'(자유 입력, 선택)
 * - 당첨 여부는 WIN_RATE(기본 반반)로 추첨. 발표 때는 주소에 ?win=1 / ?win=0 으로 고정.
 * - 설문·결과 화면에서 휴대폰 '뒤로가기'를 누르면 메인으로 간다.
 */
(function () {
  'use strict';
  if (window.SurveyDemo) return;

  // 커피 쿠폰 당첨 확률 (0~1). 시연에서 두 화면을 다 볼 수 있게 반반.
  // 발표 때 결과를 고정하려면 주소 끝에 ?win=1 (항상 당첨) 또는 ?win=0 (항상 꽝)
  var WIN_RATE = 0.5;
  function decideWin() {
    var m = location.search.match(/[?&]win=([01])(&|$)/);
    if (m) return m[1] === '1';
    return Math.random() < WIN_RATE;
  }

  var FACES = ['😞', '🙁', '😐', '🙂', '😍'];
  var QUESTIONS = [
    {
      id: 'overall', type: 'scale', required: true,
      q: {
        ko: '행사는 전반적으로 만족스러우셨나요?',
        en: 'Overall, how satisfied were you with the event?',
        ja: 'イベント全体の満足度はいかがでしたか？',
        zh: '您对本次活动的整体满意度如何？'
      },
      labels: {
        ko: ['매우 불만족', '불만족', '보통', '만족', '매우 만족'],
        en: ['Very bad', 'Bad', 'Okay', 'Good', 'Great'],
        ja: ['とても不満', '不満', 'ふつう', '満足', 'とても満足'],
        zh: ['非常不满意', '不满意', '一般', '满意', '非常满意']
      }
    },
    {
      id: 'easy', type: 'scale', required: true,
      q: {
        ko: '행운팡팡 QR 이벤트는 참여하기 쉬웠나요?',
        en: 'Was the Lucky PangPang QR event easy to join?',
        ja: 'ラッキーパンパンのQRイベントは参加しやすかったですか？',
        zh: 'Lucky PangPang 二维码活动参与起来方便吗？'
      },
      labels: {
        ko: ['매우 어려움', '어려움', '보통', '쉬움', '매우 쉬움'],
        en: ['Very hard', 'Hard', 'Okay', 'Easy', 'Very easy'],
        ja: ['とても難しい', '難しい', 'ふつう', '簡単', 'とても簡単'],
        zh: ['非常难', '难', '一般', '容易', '非常容易']
      }
    },
    {
      id: 'channel', type: 'choice', required: true,
      q: {
        ko: '행사를 어떻게 알게 되셨나요?',
        en: 'How did you hear about the event?',
        ja: 'このイベントを何で知りましたか？',
        zh: '您是通过什么途径了解到本次活动的？'
      },
      options: {
        ko: ['SNS (인스타그램·유튜브 등)', '지인 추천', '현수막·포스터', '인터넷 검색', '지나가다 우연히', '기타'],
        en: ['Social media', 'Friends or family', 'Banner or poster', 'Web search', 'Just passing by', 'Other'],
        ja: ['SNS（Instagram・YouTubeなど）', '知人の紹介', '横断幕・ポスター', 'ネット検索', '通りがかり', 'その他'],
        zh: ['社交媒体（Instagram、YouTube等）', '亲友推荐', '横幅·海报', '网络搜索', '路过偶然看到', '其他']
      }
    },
    {
      id: 'again', type: 'choice', required: true,
      q: {
        ko: '다음에도 이 행사에 오고 싶으신가요?',
        en: 'Would you come to this event again?',
        ja: '次回もこのイベントに来たいですか？',
        zh: '您下次还想参加本活动吗？'
      },
      options: {
        ko: ['네, 꼭 올게요', '잘 모르겠어요', '아니요'],
        en: ['Yes, definitely', 'Not sure', 'No'],
        ja: ['はい、ぜひ', 'わからない', 'いいえ'],
        zh: ['会，一定来', '不确定', '不会']
      }
    },
    {
      id: 'comment', type: 'text', required: false,
      q: {
        ko: '하고 싶은 말이 있다면 적어 주세요 (선택)',
        en: 'Any comments? (optional)',
        ja: 'ご意見があればご記入ください（任意）',
        zh: '如有意见或建议，请填写（选填）'
      },
      placeholder: {
        ko: '좋았던 점, 아쉬웠던 점 등',
        en: 'What you liked, or what could be better',
        ja: '良かった点・改善してほしい点など',
        zh: '喜欢的地方或需要改进的地方'
      }
    }
  ];

  var T = {
    title: { ko: '만족도 조사', en: 'Satisfaction Survey', ja: '満足度アンケート', zh: '满意度调查' },
    sub: {
      ko: '참여하시면 추첨을 통해 커피 쿠폰을 드려요',
      en: 'Take part for a chance to win a coffee coupon',
      ja: 'ご回答いただいた方の中から抽選でコーヒークーポンをプレゼント',
      zh: '参与调查即可参加咖啡券抽奖'
    },
    submit: { ko: '제출하고 당첨 확인', en: 'Submit & see result', ja: '送信して当選を確認', zh: '提交并查看结果' },
    missing: {
      ko: '답하지 않은 질문이 있어요',
      en: 'Please answer all required questions',
      ja: '未回答の質問があります',
      zh: '还有未回答的问题'
    },
    drawing: { ko: '커피 쿠폰 추첨 중', en: 'Drawing for a coffee coupon', ja: 'コーヒークーポン抽選中', zh: '咖啡券抽奖中' },
    winTitle: { ko: '커피 쿠폰 당첨!', en: 'You won a coffee coupon!', ja: 'コーヒークーポン当選！', zh: '恭喜获得咖啡券！' },
    winBody: {
      ko: '참여할 때 입력하신 번호로<br>모바일 쿠폰을 문자로 보내 드려요.',
      en: "We'll text a mobile coupon<br>to the number you entered.",
      ja: 'ご登録の電話番号に<br>モバイルクーポンをSMSでお送りします。',
      zh: '我们会将电子券以短信形式<br>发送至您登记的手机号。'
    },
    loseTitle: {
      ko: '아쉽지만 이번엔 당첨되지 않았어요',
      en: 'Sorry, not this time',
      ja: '残念ながら今回は当選しませんでした',
      zh: '很遗憾，这次没有中奖'
    },
    loseBody: {
      ko: '참여해 주셔서 감사합니다.<br>즐거운 시간 보내세요!',
      en: 'Thank you for taking part.<br>Enjoy the event!',
      ja: 'ご参加ありがとうございました。<br>イベントをお楽しみください！',
      zh: '感谢您的参与。<br>祝您玩得愉快！'
    },
    thanks: { ko: '설문에 참여해 주셔서 감사합니다', en: 'Thank you for taking the survey', ja: 'アンケートへのご協力ありがとうございました', zh: '感谢您参与调查' },
    ok: { ko: '확인', en: 'OK', ja: 'OK', zh: '确定' },
    demo: {
      ko: '시연용 화면이에요. 응답과 추첨 결과는 실제로 저장되지 않아요.',
      en: 'Demo screen. Answers and results are not actually saved.',
      ja: 'デモ画面のため、回答と抽選結果は実際には保存されません。',
      zh: '此为演示画面，回答和抽奖结果不会实际保存。'
    }
  };

  function lang() {
    var l = (window.I18N && window.I18N.lang) || (window.RENEWAL && window.RENEWAL.lang) || 'ko';
    return T.title[l] ? l : 'ko';
  }
  function L(o) { var l = lang(); return o[l] != null ? o[l] : o.ko; }
  function t(k) { return L(T[k]); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function reduced() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* ---------------- 모양 (리뉴얼 테마 색 변수 사용) ---------------- */
  var CSS =
    '.sv-layer{position:fixed;inset:0;z-index:100003;overflow-y:auto;-webkit-overflow-scrolling:touch;' +
    'background:var(--bg,#0E0D12);color:var(--text,#fff);font-family:var(--font,sans-serif)}' +
    '.sv-layer *{box-sizing:border-box;letter-spacing:normal;word-spacing:normal}' +
    '.sv-wrap{max-width:420px;margin:0 auto;padding:28px 18px calc(32px + env(safe-area-inset-bottom))}' +
    '.sv-layer .sv-title{margin:0;color:var(--text,#fff) !important;text-align:center !important;' +
    'font:var(--display-weight,900) 28px/1.25 var(--display,sans-serif);word-break:keep-all}' +
    '.sv-sub{margin:8px 0 22px;text-align:center;color:var(--sub,#A9A4B4);font-size:14px;font-weight:600;word-break:keep-all}' +
    '.sv-sub b{color:var(--acc,#D4FF3A)}' +
    '.sv-card{margin:0 0 14px;padding:18px 16px;border-radius:var(--radius,22px);background:var(--tile,#1C1A22);' +
    'border:1.5px solid var(--line,#34303D);transition:border-color .2s}' +
    '.sv-card.sv-miss{border-color:var(--pri,#FF3D8B)}' +
    '.sv-q{display:flex;gap:10px;margin:0 0 14px;font-size:16px;font-weight:800;line-height:1.4;word-break:keep-all;color:var(--text,#fff)}' +
    '.sv-num{flex:none;width:24px;height:24px;border-radius:50%;background:var(--pri,#FF3D8B);color:var(--on-pri,#0E0D12);' +
    'font-size:13px;font-weight:900;display:flex;align-items:center;justify-content:center;margin-top:-1px}' +
    // 5단계 얼굴
    // minmax(0,1fr): 긴 낱말('어려웠어요')이 칸을 넓혀 카드 밖으로 밀어내지 않게 5칸을 똑같이 나눔
    '.sv-scale{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}' +
    '@media (max-width:360px){.sv-scale{gap:4px}.sv-face .l{font-size:10px}.sv-face .e{font-size:23px}}' +
    '.sv-face{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;' +
    'padding:10px 2px 8px;border-radius:14px;background:var(--tile-2,#26232E);border:1.5px solid transparent;text-align:center}' +
    '.sv-face .e{font-size:26px;line-height:1;filter:grayscale(.7);opacity:.75;transition:transform .15s}' +
    '.sv-face .l{font-size:11px;line-height:1.25;color:var(--sub,#A9A4B4);word-break:keep-all;overflow-wrap:anywhere}' +
    '.sv-face[aria-checked="true"]{border-color:var(--acc,#D4FF3A);background:rgba(212,255,58,.08)}' +
    '.sv-face[aria-checked="true"] .e{filter:none;opacity:1;transform:scale(1.18)}' +
    '.sv-face[aria-checked="true"] .l{color:var(--text,#fff);font-weight:700}' +
    // 하나 고르기
    '.sv-opts{display:flex;flex-wrap:wrap;gap:8px}' +
    '.sv-opt{all:unset;box-sizing:border-box;cursor:pointer;padding:10px 14px;border-radius:999px;font-size:14px;font-weight:700;' +
    'background:var(--tile-2,#26232E);border:1.5px solid var(--line,#34303D);color:var(--text,#fff);word-break:keep-all}' +
    '.sv-opt[aria-checked="true"]{background:var(--acc,#D4FF3A);border-color:var(--acc,#D4FF3A);color:var(--on-acc,#0E0D12)}' +
    '.sv-face:focus-visible,.sv-opt:focus-visible{outline:3px solid var(--pri,#FF3D8B);outline-offset:2px}' +
    // 자유 입력
    '.sv-text{display:block;width:100%;min-height:84px;resize:vertical;padding:12px 14px;border-radius:14px;font:15px/1.5 var(--font,sans-serif);' +
    'background:var(--tile-2,#26232E);color:var(--text,#fff);border:1.5px solid var(--line,#34303D);outline:none}' +
    '.sv-text:focus{border-color:var(--acc,#D4FF3A)}' +
    '.sv-text::placeholder{color:var(--sub,#A9A4B4)}' +
    '.sv-btn{all:unset;box-sizing:border-box;display:block;width:100%;height:58px;line-height:58px;margin-top:8px;border-radius:999px;cursor:pointer;' +
    'text-align:center;background:var(--acc,#D4FF3A);color:var(--on-acc,#0E0D12);font:800 18px/58px var(--font,sans-serif)}' +
    '.sv-btn:focus-visible{outline:3px solid var(--pri,#FF3D8B);outline-offset:3px}' +
    '.sv-warn{min-height:20px;margin:10px 0 0;text-align:center;color:var(--pri,#FF3D8B);font-size:14px;font-weight:700}' +
    '.sv-demo{margin:14px 0 0;text-align:center;color:var(--sub,#A9A4B4);font-size:12px;word-break:keep-all}' +
    // 추첨 · 결과
    '.sv-center{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;' +
    'max-width:380px;margin:0 auto;padding:28px 20px;text-align:center}' +
    '.sv-cup{width:120px;height:120px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:58px;' +
    'background:var(--tile,#1C1A22);border:4px solid var(--acc,#D4FF3A)}' +
    '.sv-cup.shake{animation:sv-shake .5s ease-in-out infinite}' +
    '.sv-cup.win{background:var(--acc,#D4FF3A);animation:sv-pop .5s cubic-bezier(.2,1.5,.4,1)}' +
    '.sv-cup.lose{border-color:var(--line,#34303D)}' +
    // 원래 사이트 CSS 가 span 글자 크기를 바꿔서 제목 안 글자가 작아지던 것 방지
    '.sv-layer .sv-dots{font:inherit !important;color:inherit !important}' +
    '.sv-dots::after{content:"";animation:sv-dots 1.2s steps(4) infinite}' +
    '.sv-body{margin:0;color:var(--sub,#A9A4B4);font-size:16px;line-height:1.55;word-break:keep-all}' +
    '.sv-thanks{margin:0;color:var(--text,#fff);font-size:14px;font-weight:700}' +
    '@keyframes sv-shake{0%,100%{transform:rotate(0)}25%{transform:rotate(-10deg)}75%{transform:rotate(10deg)}}' +
    '@keyframes sv-pop{from{transform:scale(.5);opacity:0}to{transform:scale(1);opacity:1}}' +
    '@keyframes sv-dots{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}' +
    '@media (prefers-reduced-motion:reduce){.sv-cup.shake,.sv-cup.win{animation:none}.sv-dots::after{animation:none;content:"..."}}';

  function addStyle() {
    if (document.getElementById('sv-style')) return;
    var st = document.createElement('style');
    st.id = 'sv-style';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------------- ① 설문 화면 ---------------- */
  function questionHTML(q, i) {
    var h = '<section class="sv-card" data-q="' + q.id + '"><h3 class="sv-q"><span class="sv-num">' + (i + 1) + '</span><span>' +
      esc(L(q.q)) + '</span></h3>';
    if (q.type === 'scale') {
      var labels = L(q.labels);
      h += '<div class="sv-scale" role="radiogroup" aria-label="' + esc(L(q.q)) + '">';
      for (var k = 0; k < 5; k++) {
        h += '<button type="button" class="sv-face" role="radio" aria-checked="false" data-v="' + (k + 1) + '">' +
          '<span class="e" aria-hidden="true">' + FACES[k] + '</span><span class="l">' + esc(labels[k]) + '</span></button>';
      }
      h += '</div>';
    } else if (q.type === 'choice') {
      h += '<div class="sv-opts" role="radiogroup" aria-label="' + esc(L(q.q)) + '">';
      L(q.options).forEach(function (o, k) {
        h += '<button type="button" class="sv-opt" role="radio" aria-checked="false" data-v="' + k + '">' + esc(o) + '</button>';
      });
      h += '</div>';
    } else {
      h += '<textarea class="sv-text" maxlength="300" placeholder="' + esc(L(q.placeholder)) + '" aria-label="' + esc(L(q.q)) + '"></textarea>';
    }
    return h + '</section>';
  }

  function start(opts) {
    if (document.querySelector('.sv-layer')) return;
    opts = opts || {};
    var home = opts.home || 'index.html';
    addStyle();

    var layer = document.createElement('div');
    layer.className = 'sv-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', t('title'));
    layer.innerHTML =
      '<div class="sv-wrap">' +
        '<h2 class="sv-title">' + t('title') + '</h2>' +
        '<p class="sv-sub">☕ ' + t('sub') + '</p>' +
        QUESTIONS.map(questionHTML).join('') +
        '<button type="button" class="sv-btn sv-submit">' + t('submit') + '</button>' +
        '<p class="sv-warn" role="alert"></p>' +
        '<p class="sv-demo">' + t('demo') + '</p>' +
      '</div>';
    document.body.appendChild(layer);
    document.documentElement.style.overflow = 'hidden';
    // 휴대폰 '뒤로가기': 원래는 참여 입력 화면 등 앞 페이지로 돌아가 헷갈렸다 → 설문·결과 중에는 메인으로
    try {
      history.pushState({ svDemo: 1 }, '', location.href);
      window.addEventListener('popstate', function () { location.replace(home); });
    } catch (e) { /* 막힌 환경이면 원래대로 */ }
    // 뒤에 깔린 룰렛 화면은 정리
    var old = document.querySelector('.ld-layer');
    if (old) old.remove();

    var answers = {};
    // 고르기: 같은 묶음 안에서 하나만 선택
    layer.addEventListener('click', function (e) {
      var b = e.target.closest('.sv-face, .sv-opt');
      if (!b) return;
      var card = b.closest('.sv-card');
      var group = b.parentNode.querySelectorAll('[role="radio"]');
      for (var i = 0; i < group.length; i++) group[i].setAttribute('aria-checked', group[i] === b ? 'true' : 'false');
      answers[card.getAttribute('data-q')] = b.getAttribute('data-v');
      card.classList.remove('sv-miss');
      if (!layer.querySelector('.sv-miss')) layer.querySelector('.sv-warn').textContent = '';
    });

    var sent = false;   // 빠르게 여러 번 눌러도 한 번만
    layer.querySelector('.sv-submit').addEventListener('click', function () {
      if (sent) return;
      var miss = null;
      QUESTIONS.forEach(function (q) {
        var card = layer.querySelector('[data-q="' + q.id + '"]');
        var ok = !q.required || answers[q.id] != null;
        card.classList.toggle('sv-miss', !ok);
        if (!ok && !miss) miss = card;
      });
      if (miss) {
        layer.querySelector('.sv-warn').textContent = t('missing');
        miss.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
        return;
      }
      sent = true;
      draw(layer, home);
    });
    layer.querySelector('.sv-title').setAttribute('tabindex', '-1');
    layer.querySelector('.sv-title').focus();
  }

  /* ---------------- ② 추첨 → ③ 당첨 여부 ---------------- */
  function draw(layer, home) {
    layer.scrollTop = 0;
    layer.innerHTML =
      '<div class="sv-center">' +
        '<div class="sv-cup shake" aria-hidden="true">☕</div>' +
        '<h2 class="sv-title" aria-live="polite"><span class="sv-dots">' + t('drawing') + '</span></h2>' +
        '<p class="sv-demo">' + t('demo') + '</p>' +
      '</div>';
    setTimeout(function () { result(layer, home); }, reduced() ? 300 : 2200);
  }

  function result(layer, home) {
    var WIN = decideWin();
    layer.innerHTML =
      '<div class="sv-center">' +
        '<div class="sv-cup ' + (WIN ? 'win' : 'lose') + '" aria-hidden="true">' + (WIN ? '🎉' : '☕') + '</div>' +
        '<h2 class="sv-title">' + t(WIN ? 'winTitle' : 'loseTitle') + '</h2>' +
        '<p class="sv-body">' + t(WIN ? 'winBody' : 'loseBody') + '</p>' +
        '<p class="sv-thanks">' + t('thanks') + '</p>' +
        '<button type="button" class="sv-btn">' + t('ok') + '</button>' +
        '<p class="sv-demo">' + t('demo') + '</p>' +
      '</div>';
    var btn = layer.querySelector('.sv-btn');
    btn.focus();
    btn.addEventListener('click', function () { location.href = home; });
  }

  window.SurveyDemo = { start: start };
})();
