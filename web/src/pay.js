// 결제창 열기 — 서버가 만들어 준 값(payment)을 KG이니시스 결제창에 넘깁니다.
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const old = document.querySelector(`script[data-src="${src}"]`);
    if (old && old.dataset.done) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.charset = 'UTF-8';
    s.dataset.src = src;
    s.onload = () => { s.dataset.done = '1'; resolve(); };
    s.onerror = () => reject(new Error('결제 모듈을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'));
    document.head.appendChild(s);
  });
}

function makeForm(id, fields, { action, method = 'post', charset } = {}) {
  document.getElementById(id)?.remove();
  const f = document.createElement('form');
  f.id = id;
  f.method = method;
  if (action) f.action = action;
  if (charset) f.acceptCharset = charset;
  f.style.display = 'none';
  for (const [k, v] of Object.entries(fields)) {
    const i = document.createElement('input');
    i.type = 'hidden';
    i.name = k;
    i.value = v ?? '';
    f.appendChild(i);
  }
  document.body.appendChild(f);
  return f;
}

export async function startPayment(payment, navigate) {
  if (payment.kind === 'mock') {
    navigate(payment.url);
    return;
  }
  if (payment.kind === 'mobile') {
    makeForm('inicis-mobile-form', payment.fields, { action: payment.action, charset: payment.acceptCharset || 'euc-kr' }).submit();
    return;
  }
  await loadScript(payment.scriptUrl);
  makeForm('inicis-form', payment.fields);
  if (!window.INIStdPay?.pay) throw new Error('결제창을 열지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  window.INIStdPay.pay('inicis-form');
}

export function loadPostcode() {
  return loadScript('https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js');
}
