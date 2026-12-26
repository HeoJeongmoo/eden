import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Site, Body } from '../Chrome.jsx';
import { api } from '../api.js';
import { won } from '../format.js';
import { isMobileDevice, useIsMobile, useTitle } from '../hooks.js';
import { loadPostcode, startPayment } from '../pay.js';
import { useAuth, useCart, useConfig } from '../store.jsx';
import { CButton, CCard, CField, Loading, Notice } from '../ui.jsx';
import { useCartLines, useTotals } from './Cart.jsx';
import { optionText } from '../variants.js';

export default function Checkout() {
  useTitle('주문/결제');
  const nav = useNavigate();
  const mobile = useIsMobile();
  const auth = useAuth();
  const cart = useCart();
  const config = useConfig();
  const { loading, lines, error } = useCartLines();
  const t = useTotals(lines);
  const [f, setF] = useState({ recipient: '', phone: '', zip: '', addr1: '', addr2: '', memo: '' });
  const [payMethod, setPayMethod] = useState('card');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [orderNo, setOrderNo] = useState('');
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (auth.user) setF((c) => ({ ...c, recipient: c.recipient || auth.user.name || '', phone: c.phone || auth.user.phone || '' }));
  }, [auth.user]);

  if (auth.loaded && !auth.user) return <Navigate to="/login?next=/checkout" replace />;
  if (!cart.items.length && !orderNo) return <Navigate to="/cart" replace />;

  const on = (k) => (e) => setF((c) => ({ ...c, [k]: e.target.value }));
  const problem = lines.some((l) => l.gone || l.stock <= 0 || l.qty > l.stock);
  const mock = config.pgMode === 'mock';

  const searchAddr = async () => {
    try {
      await loadPostcode();
      new window.daum.Postcode({
        oncomplete: (d) => setF((c) => ({ ...c, zip: d.zonecode, addr1: d.roadAddress || d.jibunAddress })),
      }).open();
    } catch {
      setErr('주소 검색을 불러오지 못했어요. 우편번호와 주소를 직접 입력해 주세요.');
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    const digits = f.phone.replace(/[^0-9]/g, '');
    if (!f.recipient.trim()) return setErr('받는 분 이름을 적어 주세요.');
    if (digits.length < 9) return setErr('연락처를 확인해 주세요.');
    if (!f.addr1.trim()) return setErr('주소를 입력해 주세요.');
    if (!agree) return setErr('주문 내용과 이용약관에 동의해 주세요.');
    if (problem) return setErr('품절이거나 재고가 부족한 상품이 있어요. 장바구니를 확인해 주세요.');
    setBusy(true);
    try {
      let r;
      const device = isMobileDevice() ? 'mobile' : 'pc';
      if (orderNo) {
        r = await api(`/orders/${orderNo}/pay`, { method: 'POST', body: { device } });
      } else {
        r = await api('/orders', {
          method: 'POST',
          body: { items: cart.items.map((i) => ({ variantId: i.variantId, qty: i.qty })), shipping: f, payMethod, device },
        });
        setOrderNo(r.orderNo);
      }
      await startPayment(r.payment, nav);
      setOpened(true);
      setBusy(false);
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  };

  const radio = (v, title, desc) => (
    <label key={v} style={{ position: 'relative', isolation: 'isolate', flex: '1 1 200px', display: 'flex', gap: 12, alignItems: 'flex-start', padding: '14px 16px', cursor: 'pointer' }}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1, background: payMethod === v ? '#FFF3C4' : '#fff', border: `3px solid ${payMethod === v ? '#3b2f63' : 'rgba(59,47,99,.3)'}`, borderRadius: 18, filter: 'url(#crayonS)' }} />
      <input type="radio" name="pay" value={v} checked={payMethod === v} onChange={() => setPayMethod(v)} disabled={!!orderNo} style={{ marginTop: 2 }} />
      <span style={{ position: 'relative' }}><b style={{ fontSize: 16 }}>{title}</b><br /><span className="muted" style={{ fontSize: 13 }}>{desc}</span></span>
    </label>
  );

  return (
    <Site kind="page" title="주문/결제" titleColor="#FF9EC4" titleSize={mobile ? undefined : '80px'}>
      <Body>
        {mock && <Notice tone="warn"><b>테스트 결제 모드예요.</b> 실제 돈이 나가지 않는 가짜 결제창이 열려요.</Notice>}
        <form onSubmit={submit} style={{ display: 'grid', gridTemplateColumns: mobile ? 'minmax(0,1fr)' : 'minmax(0,1fr) 340px', gap: 28, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <CCard pad={mobile ? 20 : 28}>
              <h2 className="h-jua" style={{ fontSize: 26, marginBottom: 16 }}>받는 분</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <CField id="recipient" label="이름" value={f.recipient} onChange={on('recipient')} autoComplete="name" maxLength={30} disabled={!!orderNo} />
                <CField id="phone" label="연락처" value={f.phone} onChange={on('phone')} inputMode="tel" autoComplete="tel" placeholder="010-0000-0000" maxLength={20} disabled={!!orderNo} />
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                  <CField id="zip" label="우편번호" value={f.zip} onChange={on('zip')} autoComplete="postal-code" maxLength={10} wrapStyle={{ flex: 1 }} disabled={!!orderNo} />
                  <CButton size="sm" color="#6DBBFF" onClick={searchAddr} disabled={!!orderNo} style={{ marginBottom: 4 }}>주소 검색</CButton>
                </div>
                <CField id="addr1" label="주소" value={f.addr1} onChange={on('addr1')} autoComplete="address-line1" maxLength={200} disabled={!!orderNo} />
                <CField id="addr2" label="상세주소" value={f.addr2} onChange={on('addr2')} autoComplete="address-line2" maxLength={200} disabled={!!orderNo} />
                <CField id="memo" label="배송 메모 (선택)" value={f.memo} onChange={on('memo')} placeholder="예: 문 앞에 놓아 주세요" maxLength={200} disabled={!!orderNo} />
              </div>
            </CCard>
            <CCard pad={mobile ? 20 : 28}>
              <h2 className="h-jua" style={{ fontSize: 26, marginBottom: 16 }}>결제 수단</h2>
              <div className="row" style={{ gap: 12, alignItems: 'stretch' }}>
                {radio('card', '신용·체크카드', 'KG이니시스 결제창에서 결제해요')}
                {radio('bank', '계좌이체', '실시간 계좌이체 (간편)')}
              </div>
            </CCard>
          </div>

          <div style={{ position: mobile ? 'static' : 'sticky', top: 20 }}>
            <CCard pad={22} bg="#FFF3C4">
              <h2 className="h-jua" style={{ fontSize: 26, marginBottom: 12 }}>주문 상품</h2>
              {loading ? <Loading /> : error ? <Notice>{error.message}</Notice> : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 15 }}>
                  {lines.map((l) => (
                    <div key={l.variantId} className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                      <span style={{ minWidth: 0, wordBreak: 'keep-all' }}>{l.gone ? '판매 종료 상품' : `${l.name} · ${optionText(l)}`} × {l.qty}</span>
                      <b style={{ flex: 'none' }}>{l.gone ? '-' : won(l.price * l.qty)}</b>
                    </div>
                  ))}
                  <hr className="dash-line" />
                  <div className="row" style={{ justifyContent: 'space-between' }}><span>상품 금액</span><b>{won(t.items)}</b></div>
                  <div className="row" style={{ justifyContent: 'space-between' }}><span>배송비</span><b>{t.fee ? won(t.fee) : '무료'}</b></div>
                  <div className="row" style={{ justifyContent: 'space-between', fontSize: 20 }}><span>결제 금액</span><b>{won(t.total)}</b></div>
                </div>
              )}
              <label className="row" style={{ gap: 10, alignItems: 'flex-start', flexWrap: 'nowrap', margin: '16px 0 4px', fontSize: 14, lineHeight: 1.6 }}>
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ marginTop: 2 }} />
                <span>주문 내용을 확인했고, <a href="/terms" target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>이용약관</a>과 <a href="/privacy" target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>개인정보 처리방침</a>에 동의해요.</span>
              </label>
              {err && <Notice style={{ margin: '10px 0' }}>{err}</Notice>}
              {opened && <Notice tone="warn" style={{ margin: '10px 0' }}>결제창이 열렸어요. 창이 보이지 않으면 아래 버튼으로 다시 열어 주세요. 결제 대기 중에는 재고를 30분간 잡아 둬요.</Notice>}
              <div style={{ marginTop: 12 }}>
                <CButton full type="submit" color="#FF9EC4" disabled={busy || loading || !!error || problem || t.total <= 0}>
                  {busy ? '잠시만요…' : opened ? '결제창 다시 열기' : `${won(t.total)} 결제하기`}
                </CButton>
              </div>
            </CCard>
          </div>
        </form>
      </Body>
    </Site>
  );
}
