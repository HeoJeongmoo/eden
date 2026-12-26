import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Site, Body } from '../Chrome.jsx';
import { api } from '../api.js';
import { ORDER_STATUS, dateKR, won } from '../format.js';
import { isMobileDevice, useGet, useIsMobile, useTitle } from '../hooks.js';
import { startPayment } from '../pay.js';
import { useAuth } from '../store.jsx';
import { CButton, CCard, CChip, CField, Loading, Notice, Pill } from '../ui.jsx';
import { PW_HINT, ShowPw } from './Auth.jsx';
import { InquiryList } from './Support.jsx';
import { MyReviews } from './Reviews.jsx';
import { optionText } from '../variants.js';

const TONE = { pending: '#FFF3C4', paid: '#8EE0A0', preparing: '#8EE0A0', shipping: '#6DBBFF', delivered: '#FFFFFF', cancelled: '#FFD3D3', failed: '#FFD3D3', expired: '#FFD3D3' };

export default function MyPage() {
  useTitle('마이페이지');
  const auth = useAuth();
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') || 'orders';
  const mobile = useIsMobile();
  if (auth.loaded && !auth.user) return <Navigate to="/login?next=/mypage" replace />;
  const tabBtn = (k, t) => (
    <CChip key={k} on={tab === k} onClick={() => setSp({ tab: k })} padding="0 22px" style={{ fontFamily: "'Jua',sans-serif", fontSize: 18, fontWeight: 400 }}>{t}</CChip>
  );
  return (
    <Site kind="page" title="마이페이지" titleColor="#FFD66B" titleSize={mobile ? undefined : '84px'}>
      <Body>
        <div className="row" style={{ gap: 10 }} role="group" aria-label="마이페이지 메뉴">
          {tabBtn('orders', '주문 내역')}{tabBtn('reviews', '내 후기')}{tabBtn('inquiries', '내 문의')}{tabBtn('account', '내 정보')}
        </div>
        {tab === 'orders' && <Orders />}
        {tab === 'reviews' && <MyReviews />}
        {tab === 'inquiries' && <MyInquiries />}
        {tab === 'account' && (auth.user ? <Account /> : <Loading />)}
      </Body>
    </Site>
  );
}

function Orders() {
  const nav = useNavigate();
  const { data, loading, error, reload } = useGet('/orders');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const resume = async (no) => {
    setBusy(no); setErr('');
    try {
      const r = await api(`/orders/${no}/pay`, { method: 'POST', body: { device: isMobileDevice() ? 'mobile' : 'pc' } });
      await startPayment(r.payment, nav);
    } catch (e) { setErr(e.message); reload(); }
    setBusy('');
  };
  const cancel = async (no) => {
    if (!window.confirm('결제 전 주문을 취소할까요? 잡아 둔 재고가 풀려요.')) return;
    setBusy(no); setErr('');
    try { await api(`/orders/${no}/cancel`, { method: 'POST' }); reload(); } catch (e) { setErr(e.message); }
    setBusy('');
  };
  if (loading && !data) return <Loading />;
  if (error) return <Notice>{error.message}</Notice>;
  const orders = data.orders.filter((o) => o.status !== 'expired' || true);
  if (!orders.length) return <CCard><p style={{ margin: '0 0 16px', fontSize: 17 }}>아직 주문 내역이 없어요.</p><CButton to="/c/all" color="#FFD66B" size="sm">상품 보러가기</CButton></CCard>;
  return (
    <>
      {err && <Notice>{err}</Notice>}
      {orders.map((o) => (
        <CCard key={o.orderNo} pad={22} radius={24}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <b>{o.orderNo}</b><span className="muted" style={{ fontSize: 13 }}>{dateKR(o.createdAt)}</span>
            </div>
            <Pill color={TONE[o.status] || '#fff'}>{ORDER_STATUS[o.status] || o.status}</Pill>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15 }}>
            {o.items.map((i, k) => (
              <div key={k} className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <span style={{ wordBreak: 'keep-all' }}>{i.name} · {optionText(i)} × {i.qty}</span><b style={{ flex: 'none' }}>{won(i.price * i.qty)}</b>
              </div>
            ))}
            <hr className="dash-line" />
            <div className="row" style={{ justifyContent: 'space-between' }}><span>결제 금액 (배송비 {o.shippingFee ? won(o.shippingFee) : '무료'} 포함)</span><b>{won(o.total)}</b></div>
            {o.trackingNo && <div style={{ fontSize: 14 }}>🚚 {o.trackingCompany} · 송장번호 <b>{o.trackingNo}</b></div>}
            {o.cancelReason && <div className="muted" style={{ fontSize: 14 }}>{o.cancelReason}</div>}
          </div>
          <div className="row" style={{ gap: 10, marginTop: 14 }}>
            {o.status === 'pending' && (
              <>
                <CButton size="sm" color="#FF9EC4" disabled={busy === o.orderNo} onClick={() => resume(o.orderNo)}>결제 이어하기</CButton>
                <CButton size="sm" color="#fff" disabled={busy === o.orderNo} onClick={() => cancel(o.orderNo)}>주문 취소</CButton>
              </>
            )}
            {o.status === 'delivered' && <CButton size="sm" color="#FF9EC4" to="/mypage?tab=reviews">후기 쓰기</CButton>}
            {['paid', 'preparing', 'shipping', 'delivered'].includes(o.status) && (
              <CButton size="sm" color="#6DBBFF" to={`/support?orderNo=${o.orderNo}`}>취소·교환·환불 문의</CButton>
            )}
          </div>
        </CCard>
      ))}
    </>
  );
}

function MyInquiries() {
  const { data, loading, error } = useGet('/inquiries');
  if (loading && !data) return <Loading />;
  if (error) return <Notice>{error.message}</Notice>;
  return (
    <>
      <div className="row"><CButton to="/support" color="#6DBBFF" size="sm">새 문의 남기기</CButton></div>
      <InquiryList items={data.inquiries} />
    </>
  );
}

function Account() {
  const { user, refreshMe } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setName(user?.name || ''); setPhone(user?.phone || ''); }, [user]);
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    try { await api('/me', { method: 'PUT', body: { name, phone } }); await refreshMe(); setMsg({ ok: true, t: '저장했어요.' }); }
    catch (e2) { setMsg({ ok: false, t: e2.message }); }
    setBusy(false);
  };
  const how = user.provider === 'kakao' ? '카카오' : user.provider === 'google' ? '구글' : user.provider === 'local' ? `에덴 계정 (아이디 ${user.loginId})` : '테스트';
  return (
    <>
    <CCard pad={28}>
      <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 460 }}>
        <p style={{ margin: 0 }} className="muted">가입 방식: {how}{user.email ? ` · ${user.email}` : ''}</p>
        <CField id="name" label="이름" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
        <CField id="phone" label="연락처" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="010-0000-0000" maxLength={20} hint="주문할 때 자동으로 채워져요." />
        {msg && <Notice tone={msg.ok ? 'ok' : 'error'}>{msg.t}</Notice>}
        <div><CButton type="submit" color="#FFD66B" size="sm" disabled={busy}>저장</CButton></div>
        {user.isAdmin && <div><CButton to="/admin" color="#8EE0A0" size="sm">관리자 모드로 가기</CButton></div>}
        <details style={{ fontSize: 13, color: '#5a5280', lineHeight: 1.7 }}>
          <summary style={{ cursor: 'pointer' }}>관리자 지정용 계정 ID</summary>
          서버 설정(ADMIN_USERS)에 아래 값을 적으면 이 계정이 관리자가 돼요.<br /><code style={{ userSelect: 'all', wordBreak: 'break-all' }}>{user.accountId}</code>
        </details>
      </form>
    </CCard>
    {user.provider === 'local' && <PasswordChange />}
    </>
  );
}

function PasswordChange() {
  const [f, setF] = useState({ current: '', next: '', next2: '' });
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const type = show ? 'text' : 'password';
  const submit = async (e) => {
    e.preventDefault(); setMsg(null);
    if (f.next !== f.next2) return setMsg({ ok: false, t: '새 비밀번호가 서로 달라요.' });
    setBusy(true);
    try {
      await api('/me/password', { method: 'PUT', body: { current: f.current, next: f.next } });
      setF({ current: '', next: '', next2: '' });
      setMsg({ ok: true, t: '비밀번호를 바꿨어요. 다른 기기의 로그인은 풀렸어요.' });
    } catch (e2) { setMsg({ ok: false, t: e2.message }); }
    setBusy(false);
  };
  return (
    <CCard pad={28}>
      <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 460 }}>
        <h3 className="h-jua" style={{ margin: 0, fontSize: 24 }}>비밀번호 바꾸기</h3>
        <CField id="cur" label="현재 비밀번호" type={type} value={f.current} onChange={set('current')} autoComplete="current-password" maxLength={64} />
        <CField id="nw" label="새 비밀번호" type={type} value={f.next} onChange={set('next')} autoComplete="new-password" maxLength={64} hint={PW_HINT} />
        <CField id="nw2" label="새 비밀번호 확인" type={type} value={f.next2} onChange={set('next2')} autoComplete="new-password" maxLength={64} />
        <ShowPw show={show} setShow={setShow} />
        {msg && <Notice tone={msg.ok ? 'ok' : 'error'}>{msg.t}</Notice>}
        <div><CButton type="submit" color="#FFD66B" size="sm" disabled={busy}>비밀번호 바꾸기</CButton></div>
      </form>
    </CCard>
  );
}
