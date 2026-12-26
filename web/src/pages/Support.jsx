import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Site, Body } from '../Chrome.jsx';
import { api } from '../api.js';
import { dateKR } from '../format.js';
import { useGet, useIsMobile, useTitle } from '../hooks.js';
import { useAuth, useConfig } from '../store.jsx';
import { CButton, CCard, CField, Loading, Notice, Pill } from '../ui.jsx';

const CATEGORIES = ['상품', '배송', '교환·환불', '결제', '기타'];
const STATUS = { open: ['답변 대기', '#FFF3C4'], answered: ['답변 완료', '#8EE0A0'], closed: ['종료', '#FFFFFF'] };

export function InquiryList({ items }) {
  if (!items.length) return <CCard><p style={{ margin: 0 }}>남긴 문의가 아직 없어요.</p></CCard>;
  return (
    <>
      {items.map((q) => {
        const [t, c] = STATUS[q.status] || STATUS.open;
        return (
          <CCard key={q.id} pad={20} radius={22}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <div className="row" style={{ gap: 8 }}><Pill color="#FFD66B">{q.category}</Pill><b>{q.title}</b></div>
              <Pill color={c}>{t}</Pill>
            </div>
            <p className="muted" style={{ margin: '0 0 8px', fontSize: 13 }}>
              {dateKR(q.createdAt)}{q.productName ? ` · 상품: ${q.productName}` : ''}{q.orderNo ? ` · 주문 ${q.orderNo}` : ''}
            </p>
            <p style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.7, fontSize: 15 }}>{q.body}</p>
            {q.reply && (
              <div style={{ position: 'relative', isolation: 'isolate', marginTop: 12, padding: '12px 14px' }}>
                <span aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1, borderRadius: 16, background: '#E4F3FF', border: '3px solid #3b2f63', filter: 'url(#crayonS)' }} />
                <b style={{ fontSize: 14 }}>에덴의 답변</b> <span className="muted" style={{ fontSize: 12 }}>{dateKR(q.repliedAt)}</span>
                <p style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap', lineHeight: 1.7, fontSize: 15 }}>{q.reply}</p>
              </div>
            )}
          </CCard>
        );
      })}
    </>
  );
}

export default function Support() {
  useTitle('고객센터');
  const mobile = useIsMobile();
  const nav = useNavigate();
  const { user, loaded } = useAuth();
  const config = useConfig();
  const shop = config.shop || {};
  const [sp] = useSearchParams();
  const productId = sp.get('productId') || '';
  const [category, setCategory] = useState(sp.get('orderNo') ? '교환·환불' : productId ? '상품' : '배송');
  const [orderNo, setOrderNo] = useState(sp.get('orderNo') || '');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const product = useGet(`/products/${productId}`, { skip: !productId || !/^\d+$/.test(productId) });
  const orders = useGet('/orders', { skip: !user });
  const mine = useGet('/inquiries', { skip: !user });

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (title.trim().length < 2) return setErr('제목을 2글자 이상 적어 주세요.');
    if (body.trim().length < 5) return setErr('내용을 5글자 이상 적어 주세요.');
    setBusy(true);
    try {
      await api('/inquiries', { method: 'POST', body: { category, title, body, productId: productId || undefined, orderNo: orderNo || undefined } });
      setSent(true); setTitle(''); setBody(''); mine.reload();
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };

  return (
    <Site kind="page" title="고객센터" titleColor="#6DBBFF" titleSize={mobile ? undefined : '84px'}>
      <Body>
        <CCard pad={24} bg="#FFF3C4">
          <div className="row" style={{ justifyContent: 'space-between', gap: 20 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <b>궁금한 점은 1:1 문의로 남겨 주세요</b>
              <span style={{ fontSize: 15, lineHeight: 1.7 }}>
                {shop.phone ? <>전화 {shop.phone}<br /></> : null}
                {shop.hours ? <span style={{ whiteSpace: 'pre-line' }}>{shop.hours}</span> : null}
              </span>
            </div>
            {config.kakaoChannelUrl && <CButton href={config.kakaoChannelUrl} target="_blank" rel="noopener noreferrer" color="#FEE500" textColor="#191919" size="sm">카카오톡 채널로 문의</CButton>}
          </div>
        </CCard>

        {loaded && !user ? (
          <CCard>
            <p style={{ margin: '0 0 16px', fontSize: 17 }}>문의를 남기려면 로그인해 주세요. 답변은 이 화면과 마이페이지에서 볼 수 있어요.</p>
            <CButton to={`/login?next=${encodeURIComponent('/support' + (window.location.search || ''))}`} color="#FF9EC4" size="sm">로그인하기</CButton>
          </CCard>
        ) : (
          <>
            <CCard pad={mobile ? 20 : 28}>
              <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <h2 className="h-jua" style={{ fontSize: 28 }}>1:1 문의</h2>
                {product.data?.product && <Notice tone="warn">문의 상품: <b>{product.data.product.name}</b> (<Link to={`/p/${productId}`} style={{ textDecoration: 'underline' }}>상품 보기</Link>)</Notice>}
                <CField as="select" id="cat" label="문의 종류" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </CField>
                {orders.data?.orders?.length > 0 && (
                  <CField as="select" id="ord" label="관련 주문 (선택)" value={orderNo} onChange={(e) => setOrderNo(e.target.value)}>
                    <option value="">선택 안 함</option>
                    {orders.data.orders.map((o) => <option key={o.orderNo} value={o.orderNo}>{o.orderNo} · {dateKR(o.createdAt)}</option>)}
                  </CField>
                )}
                <CField id="title" label="제목" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
                <CField as="textarea" id="body" label="내용" value={body} onChange={(e) => setBody(e.target.value)} maxLength={3000} placeholder="궁금한 내용을 자세히 적어 주세요." />
                {err && <Notice>{err}</Notice>}
                {sent && <Notice tone="ok">문의가 접수됐어요. 답변이 달리면 아래 ‘내 문의’에서 볼 수 있어요.</Notice>}
                <div><CButton type="submit" color="#FF9EC4" disabled={busy}>{busy ? '보내는 중…' : '문의 보내기'}</CButton></div>
              </form>
            </CCard>
            <h2 className="h-jua" style={{ fontSize: 28 }}>내 문의</h2>
            {mine.loading && !mine.data ? <Loading /> : mine.data ? <InquiryList items={mine.data.inquiries} /> : null}
          </>
        )}
      </Body>
    </Site>
  );
}
