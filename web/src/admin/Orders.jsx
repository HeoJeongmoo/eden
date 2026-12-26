import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, qs } from '../api.js';
import { ORDER_STATUS, dateKR, won } from '../format.js';
import { useGet } from '../hooks.js';
import { useConfig } from '../store.jsx';
import { AInput, ASelect } from './fields.jsx';
import { optionText } from '../variants.js';

const COMPANIES = ['CJ대한통운', '우체국택배', '한진택배', '롯데택배', '로젠택배', '편의점택배', '기타'];
const FILTERS = [['', '처리 필요·진행 중'], ['paid', '결제 완료'], ['preparing', '배송 준비중'], ['shipping', '배송중'], ['delivered', '배송 완료'], ['cancelled', '취소'], ['pending', '결제 대기'], ['failed', '결제 실패'], ['expired', '시간 만료']];
const TONE = { paid: 'info', preparing: 'warn', shipping: 'info', delivered: 'ok', cancelled: 'bad', failed: 'bad', expired: '', pending: '' };

function OrderRow({ o, onDone }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(['paid', 'preparing', 'shipping', 'delivered'].includes(o.status) ? o.status : 'paid');
  const [company, setCompany] = useState(o.trackingCompany || 'CJ대한통운');
  const [no, setNo] = useState(o.trackingNo || '');
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const editable = ['paid', 'preparing', 'shipping', 'delivered'].includes(o.status);

  const run = async (fn) => {
    setBusy(true); setMsg(null);
    try { await fn(); onDone(); setMsg({ t: '처리했어요.' }); } catch (e) { setMsg({ err: true, t: e.message }); }
    setBusy(false);
  };
  const save = () => run(() => api(`/admin/orders/${o.orderNo}`, { method: 'PUT', body: { status, trackingCompany: no ? company : '', trackingNo: no.trim() } }));
  const cancel = () => {
    if (reason.trim().length < 1) return setMsg({ err: true, t: '취소 사유를 적어 주세요.' });
    if (!window.confirm(`주문 ${o.orderNo} 을(를) 취소 처리할까요?\n\n· 재고가 다시 늘어나요.\n· 손님에게 돈이 돌아가는 환불은 자동으로 되지 않아요. 이니시스 상점관리자에서 직접 취소(환불)해야 해요.`)) return;
    run(() => api(`/admin/orders/${o.orderNo}/cancel`, { method: 'POST', body: { reason } }));
  };

  return (
    <>
      <tr onClick={() => setOpen((v) => !v)} style={{ cursor: 'pointer' }}>
        <td><b>{o.orderNo}</b><div className="help" style={{ margin: 0 }}>{dateKR(o.createdAt)}</div></td>
        <td>{o.recipient}<div className="help" style={{ margin: 0 }}>{o.user?.name} · {o.user?.provider}</div></td>
        <td>{o.items.map((i) => `${i.name} (${optionText(i)}) ×${i.qty}`).join(', ').slice(0, 60)}{o.items.length > 1 || o.items[0]?.name.length > 20 ? '…' : ''}</td>
        <td>{won(o.total)}</td>
        <td><span className={`tag ${TONE[o.status] || ''}`}>{ORDER_STATUS[o.status] || o.status}</span></td>
        <td style={{ color: '#5a5280' }}>{open ? '▲' : '▼'}</td>
      </tr>
      {open && (
        <tr>
          <td colSpan={6} style={{ background: '#FFF6DC' }}>
            <div className="cols" style={{ padding: '6px 4px' }}>
              <div>
                <b>받는 분</b>
                <div style={{ lineHeight: 1.8, fontSize: 14 }}>
                  {o.recipient} · {o.phone}<br />({o.zip}) {o.addr1} {o.addr2}<br />
                  {o.memo ? <>배송 메모: {o.memo}</> : <span className="help">배송 메모 없음</span>}
                </div>
                <b style={{ display: 'block', marginTop: 12 }}>주문 상품</b>
                <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 14, lineHeight: 1.8 }}>
                  {o.items.map((i, k) => <li key={k}>{i.name} / {optionText(i)} / {won(i.price)} × {i.qty}</li>)}
                </ul>
                <div style={{ fontSize: 14, marginTop: 6 }}>상품 {won(o.itemsTotal)} + 배송비 {won(o.shippingFee)} = <b>{won(o.total)}</b></div>
                {o.cancelReason && <div className="help">취소 사유: {o.cancelReason}</div>}
              </div>
              <div>
                {editable ? (
                  <>
                    <b>배송 처리</b>
                    <div className="field" style={{ marginTop: 8 }}>
                      <label htmlFor={`st-${o.orderNo}`}>진행 상태</label>
                      <ASelect id={`st-${o.orderNo}`} value={status} onChange={(e) => setStatus(e.target.value)}>
                        {['paid', 'preparing', 'shipping', 'delivered'].map((s) => <option key={s} value={s}>{ORDER_STATUS[s]}</option>)}
                      </ASelect>
                    </div>
                    <div className="cols">
                      <div className="field"><label htmlFor={`co-${o.orderNo}`}>택배사</label><ASelect id={`co-${o.orderNo}`} value={company} onChange={(e) => setCompany(e.target.value)}>{COMPANIES.map((c) => <option key={c}>{c}</option>)}</ASelect></div>
                      <div className="field"><label htmlFor={`no-${o.orderNo}`}>송장번호</label><AInput id={`no-${o.orderNo}`} type="text" value={no} onChange={(e) => setNo(e.target.value)} maxLength={40} /></div>
                    </div>
                    <button type="button" className="primary" disabled={busy} onClick={save}>저장</button>
                    <div style={{ borderTop: '2px dotted rgba(59,47,99,.3)', margin: '16px 0 12px' }} />
                    <b>취소 처리</b>
                    <div className="field" style={{ marginTop: 8 }}><label htmlFor={`rs-${o.orderNo}`}>취소 사유</label><AInput id={`rs-${o.orderNo}`} type="text" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="예) 고객 요청, 품절" /></div>
                    <button type="button" className="danger" disabled={busy} onClick={cancel}>이 주문 취소 처리</button>
                    <div className="help">취소 처리하면 재고가 되돌아가요. <b>돈을 돌려주는 환불은 이니시스 상점관리자에서 따로</b> 해 주세요.</div>
                  </>
                ) : (
                  <p className="help">이 상태에서는 배송 처리를 바꿀 수 없어요.</p>
                )}
                {msg && <div className={`adm-banner ${msg.err ? 'err' : 'ok'}`} style={{ marginTop: 10 }}>{msg.t}</div>}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export default function OrdersPage({ onChange }) {
  const [sp, setSp] = useSearchParams();
  const status = sp.get('status') || '';
  const [q, setQ] = useState('');
  const config = useConfig();
  const { data, loading, error, reload } = useGet(`/admin/orders${qs({ status: status || undefined, q: q || undefined })}`);
  return (
    <>
      <h2>주문 관리</h2>
      <div className="row" style={{ marginBottom: 14 }}>
        <ASelect value={status} onChange={(e) => setSp(e.target.value ? { status: e.target.value } : {})} style={{ maxWidth: 220 }}>
          {FILTERS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </ASelect>
        <AInput type="search" placeholder="주문번호·받는 분·연락처" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 260 }} />
      </div>
      {config.pgMode === 'mock' && <div className="adm-banner">테스트 결제로 만들어진 주문은 실제 결제 내역이 아니에요.</div>}
      {error && <div className="adm-banner err">{error.message}</div>}
      <div className="adm-tablewrap">
        <table>
          <thead><tr><th>주문</th><th>받는 분</th><th>상품</th><th>결제금액</th><th>상태</th><th /></tr></thead>
          <tbody>
            {loading && !data && <tr><td colSpan={6}>불러오는 중…</td></tr>}
            {data?.orders.length === 0 && <tr><td colSpan={6} className="help" style={{ padding: 28, textAlign: 'center' }}>주문이 없어요.</td></tr>}
            {data?.orders.map((o) => <OrderRow key={o.orderNo + o.status + (o.trackingNo || '')} o={o} onDone={() => { reload(); onChange?.(); }} />)}
          </tbody>
        </table>
      </div>
    </>
  );
}
