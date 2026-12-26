import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Site, Body } from '../Chrome.jsx';
import { api } from '../api.js';
import { ORDER_STATUS, dateKR, won } from '../format.js';
import { useGet, useTitle } from '../hooks.js';
import { useCart, useConfig } from '../store.jsx';
import { CButton, CCard, Loading, Notice } from '../ui.jsx';
import { optionText } from '../variants.js';

// 가짜(테스트) 결제창 — INICIS_MODE=mock 일 때만 서버가 이 주소로 보냅니다.
export function PayMock() {
  useTitle('테스트 결제');
  const { orderNo } = useParams();
  const { data, loading, error } = useGet(`/orders/${orderNo}`);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const o = data?.order;
  const done = async (result) => {
    setBusy(true);
    setErr('');
    try {
      const r = await api('/pay/mock/complete', { method: 'POST', body: { orderNo, result } });
      window.location.assign(r.redirect);
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };
  return (
    <Site kind="page" title="테스트 결제" titleColor="#8EE0A0" titleSize="72px">
      <Body narrow>
        <Notice tone="warn"><b>진짜 결제가 아니에요.</b> 개발·확인용 가짜 결제창이라 카드나 계좌에서 돈이 나가지 않아요.</Notice>
        {loading ? <Loading /> : error ? <Notice>{error.message}</Notice> : o && (
          <CCard>
            <p style={{ margin: '0 0 6px', fontSize: 14 }} className="muted">주문번호 {o.orderNo}</p>
            <p style={{ margin: '0 0 16px', fontSize: 26, fontWeight: 700 }}>{won(o.total)}</p>
            {o.status !== 'pending' ? <Notice tone="warn">이미 처리된 주문이에요. ({ORDER_STATUS[o.status]})</Notice> : (
              <div className="row" style={{ gap: 12 }}>
                <CButton color="#8EE0A0" disabled={busy} onClick={() => done('success')} style={{ flex: '1 1 160px' }}>결제 성공 처리</CButton>
                <CButton color="#FFFFFF" disabled={busy} onClick={() => done('fail')} style={{ flex: '1 1 160px' }}>결제 실패 처리</CButton>
              </div>
            )}
            {err && <Notice style={{ marginTop: 12 }}>{err}</Notice>}
          </CCard>
        )}
      </Body>
    </Site>
  );
}

export function OrderComplete() {
  useTitle('주문 완료');
  const { orderNo } = useParams();
  const cart = useCart();
  const { data, loading, error } = useGet(`/orders/${orderNo}`);
  const o = data?.order;
  const paid = o && ['paid', 'preparing', 'shipping', 'delivered'].includes(o.status);
  useEffect(() => { if (paid) cart.clear(); }, [paid]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Site kind="page" title={paid ? '주문 완료' : '주문 확인'} titleColor="#8EE0A0" titleSize="84px">
      <Body narrow>
        {loading ? <Loading /> : error ? <Notice>{error.message}</Notice> : o && (
          <>
            {paid ? <Notice tone="ok"><b>결제가 끝났어요!</b> 주문해 주셔서 고마워요. 준비되는 대로 보내드릴게요.</Notice>
              : <Notice tone="warn">아직 결제가 확인되지 않았어요. (현재 상태: {ORDER_STATUS[o.status]}) 잠시 뒤 마이페이지에서 다시 확인해 주세요.</Notice>}
            <OrderBox o={o} />
            <div className="row" style={{ gap: 12 }}>
              <CButton to="/mypage" color="#FFD66B" size="sm">주문 내역 보기</CButton>
              <CButton to="/" color="#FFFFFF" size="sm">쇼핑 계속하기</CButton>
            </div>
          </>
        )}
      </Body>
    </Site>
  );
}

export function OrderBox({ o }) {
  return (
    <CCard pad={22}>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <b>주문번호 {o.orderNo}</b><span className="muted" style={{ fontSize: 14 }}>{dateKR(o.createdAt)}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 15 }}>
        {o.items.map((i, idx) => (
          <div key={idx} className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <span style={{ wordBreak: 'keep-all' }}>{i.name} · {optionText(i)} × {i.qty}</span><b style={{ flex: 'none' }}>{won(i.price * i.qty)}</b>
          </div>
        ))}
        <hr className="dash-line" />
        <div className="row" style={{ justifyContent: 'space-between' }}><span>배송비</span><span>{o.shippingFee ? won(o.shippingFee) : '무료'}</span></div>
        <div className="row" style={{ justifyContent: 'space-between', fontSize: 18 }}><b>결제 금액</b><b>{won(o.total)}</b></div>
        <hr className="dash-line" />
        <div className="muted" style={{ lineHeight: 1.7 }}>
          받는 분 {o.recipient} · {o.phone}<br />{o.zip ? `(${o.zip}) ` : ''}{o.addr1} {o.addr2}
          {o.memo ? <><br />메모: {o.memo}</> : null}
        </div>
      </div>
    </CCard>
  );
}

export function OrderFail() {
  useTitle('결제 실패');
  const [sp] = useSearchParams();
  const why = sp.get('why') || '결제가 완료되지 않았어요.';
  const code = sp.get('code');
  return (
    <Site kind="page" title="결제 실패" titleColor="#FF9EC4" titleSize="84px">
      <Body narrow>
        <Notice>{why}{code ? <span className="muted"> (코드 {code})</span> : null}</Notice>
        <p style={{ margin: 0, lineHeight: 1.8 }}>혹시 카드 결제 알림이 왔다면 1:1 문의로 주문번호와 함께 알려 주세요. 확인해서 바로 처리해 드릴게요.</p>
        <div className="row" style={{ gap: 12 }}>
          <CButton to="/cart" color="#FFD66B" size="sm">장바구니로</CButton>
          <CButton to="/support" color="#6DBBFF" size="sm">1:1 문의</CButton>
        </div>
      </Body>
    </Site>
  );
}
