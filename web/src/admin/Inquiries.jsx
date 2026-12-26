import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../api.js';
import { dateKR } from '../format.js';
import { useGet } from '../hooks.js';
import { ASelect, ATextarea } from './fields.jsx';

const ST = { open: ['답변 대기', 'warn'], answered: ['답변 완료', 'ok'], closed: ['종료', ''] };

function Item({ q, onDone }) {
  const [open, setOpen] = useState(q.status === 'open');
  const [reply, setReply] = useState(q.reply || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const run = async (fn) => {
    setBusy(true); setMsg(null);
    try { await fn(); onDone(); setMsg({ t: '처리했어요.' }); } catch (e) { setMsg({ err: true, t: e.message }); }
    setBusy(false);
  };
  const [t, tone] = ST[q.status] || ST.open;
  return (
    <div className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div className="row" onClick={() => setOpen((v) => !v)} style={{ cursor: 'pointer', padding: '14px 18px', justifyContent: 'space-between' }}>
        <div className="row" style={{ gap: 8 }}>
          <span className={`tag ${tone}`}>{t}</span><span className="tag">{q.category}</span><b>{q.title}</b>
        </div>
        <span className="help" style={{ margin: 0 }}>{q.userName} · {dateKR(q.createdAt)} {open ? '▲' : '▼'}</span>
      </div>
      {open && (
        <div style={{ padding: '0 18px 18px', borderTop: '2px dotted rgba(59,47,99,.3)' }}>
          <p className="help" style={{ marginBottom: 8 }}>
            {q.productId && <>상품: <Link to={`/admin/products/${q.productId}`}>{q.productName || `#${q.productId}`}</Link> · </>}
            {q.orderNo && <>주문: <Link to={`/admin/orders?q=${q.orderNo}`}>{q.orderNo}</Link> · </>}
            문의자 {q.userName}
          </p>
          <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, margin: '0 0 14px', fontSize: 15 }}>{q.body}</p>
          <div className="field">
            <label htmlFor={`reply-${q.id}`}>{q.reply ? '답변 (수정하면 다시 저장돼요)' : '답변 쓰기'}</label>
            <ATextarea id={`reply-${q.id}`} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={3000} placeholder="손님에게 보여줄 답변을 적어 주세요. 마이페이지에서 확인할 수 있어요." />
          </div>
          <div className="row">
            <button type="button" className="primary" disabled={busy || !reply.trim()} onClick={() => run(() => api(`/admin/inquiries/${q.id}/reply`, { method: 'POST', body: { reply } }))}>{q.reply ? '답변 수정' : '답변 보내기'}</button>
            {q.status !== 'closed' && <button type="button" disabled={busy} onClick={() => run(() => api(`/admin/inquiries/${q.id}/status`, { method: 'PUT', body: { status: 'closed' } }))}>답변 없이 종료</button>}
            {q.status === 'closed' && <button type="button" disabled={busy} onClick={() => run(() => api(`/admin/inquiries/${q.id}/status`, { method: 'PUT', body: { status: q.reply ? 'answered' : 'open' } }))}>다시 열기</button>}
          </div>
          {q.repliedAt && <div className="help">답변 시각 {dateKR(q.repliedAt)}</div>}
          {msg && <div className={`adm-banner ${msg.err ? 'err' : 'ok'}`} style={{ marginTop: 10 }}>{msg.t}</div>}
        </div>
      )}
    </div>
  );
}

export default function InquiriesPage({ onChange }) {
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useGet(`/admin/inquiries${qs({ status: status || undefined })}`);
  return (
    <>
      <h2>문의함</h2>
      <p className="help" style={{ marginTop: -8 }}>손님이 쇼핑몰 ‘고객센터’에서 남긴 1:1 문의가 여기로 와요. 답변을 쓰면 손님의 마이페이지에 보여요.</p>
      <div className="row" style={{ marginBottom: 14 }}>
        <ASelect value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="">전체</option><option value="open">답변 대기</option><option value="answered">답변 완료</option><option value="closed">종료</option>
        </ASelect>
      </div>
      {error && <div className="adm-banner err">{error.message}</div>}
      {loading && !data && <p>불러오는 중…</p>}
      {data?.inquiries.length === 0 && <div className="adm-card"><p className="help">문의가 없어요.</p></div>}
      {data?.inquiries.map((q) => <Item key={q.id + q.status + (q.reply || '')} q={q} onDone={() => { reload(); onChange?.(); }} />)}
    </>
  );
}
