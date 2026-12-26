import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, qs } from '../api.js';
import { dateKR } from '../format.js';
import { useGet } from '../hooks.js';
import { FIT_LABEL, Stars } from '../pages/Reviews.jsx';
import { ASelect, ATextarea } from './fields.jsx';

function Item({ r, onDone }) {
  const [open, setOpen] = useState(!r.reply && r.status === 'visible');
  const [reply, setReply] = useState(r.reply || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const run = async (fn, ok = '처리했어요.') => {
    setBusy(true); setMsg(null);
    try { await fn(); onDone(); setMsg({ t: ok }); } catch (e) { setMsg({ err: true, t: e.message }); }
    setBusy(false);
  };
  const hidden = r.status === 'hidden';
  return (
    <div className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
      <div className="row" onClick={() => setOpen((v) => !v)} style={{ cursor: 'pointer', padding: '14px 18px', justifyContent: 'space-between' }}>
        <div className="row" style={{ gap: 8 }}>
          <Stars value={r.rating} size={18} />
          {hidden && <span className="tag bad">숨김</span>}
          {r.reply ? <span className="tag ok">답글 완료</span> : <span className="tag warn">답글 없음</span>}
          {r.photos.length > 0 && <span className="tag info">사진 {r.photos.length}</span>}
          <b>{r.productName}</b>
        </div>
        <span className="help" style={{ margin: 0 }}>{r.fullName} · {dateKR(r.createdAt)} {open ? '▲' : '▼'}</span>
      </div>
      {open && (
        <div style={{ padding: '0 18px 18px', borderTop: '2px dotted rgba(59,47,99,.3)' }}>
          <p className="help" style={{ marginBottom: 8 }}>
            상품: <Link to={`/admin/products/${r.productId}`}>{r.productName}</Link> · {r.size && <>산 사이즈 {r.size} · </>}
            {r.fit && <>사이즈 느낌 {FIT_LABEL[r.fit]} · </>}
            {r.orderNo && <>주문: <Link to={`/admin/orders?q=${r.orderNo}`}>{r.orderNo}</Link> · </>}
            손님 화면에는 ‘{r.name}’으로 보여요
          </p>
          <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, margin: '0 0 12px', fontSize: 15 }}>{r.body}</p>
          {r.photos.length > 0 && (
            <div className="row" style={{ gap: 8, marginBottom: 14 }}>
              {r.photos.map((u) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="후기 사진" style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 12, border: '2px solid #3b2f63', display: 'block' }} /></a>)}
            </div>
          )}
          <div className="field">
            <label htmlFor={`rr-${r.id}`}>{r.reply ? '가게 답글 (수정하면 다시 저장돼요)' : '가게 답글 쓰기'}</label>
            <ATextarea id={`rr-${r.id}`} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={500} placeholder="후기 아래에 ‘에덴 답글’로 보여요. 비우고 저장하면 답글이 지워져요." />
          </div>
          <div className="row">
            <button type="button" className="primary" disabled={busy || reply.trim() === (r.reply || '')} onClick={() => run(() => api(`/admin/reviews/${r.id}/reply`, { method: 'POST', body: { reply } }), '답글을 저장했어요.')}>답글 저장</button>
            <button type="button" disabled={busy} onClick={() => run(() => api(`/admin/reviews/${r.id}/status`, { method: 'PUT', body: { status: hidden ? 'visible' : 'hidden' } }), hidden ? '다시 보이게 했어요.' : '손님 화면에서 숨겼어요.')}>{hidden ? '다시 보이기' : '숨기기'}</button>
            <button type="button" disabled={busy} onClick={() => { if (window.confirm('이 후기를 완전히 지울까요? 되돌릴 수 없어요. (숨기기는 되돌릴 수 있어요)')) run(() => api(`/admin/reviews/${r.id}`, { method: 'DELETE' }), '지웠어요.'); }}>지우기</button>
          </div>
          {r.repliedAt && <div className="help">답글 시각 {dateKR(r.repliedAt)}</div>}
          {msg && <div className={`adm-banner ${msg.err ? 'err' : 'ok'}`} style={{ marginTop: 10 }}>{msg.t}</div>}
        </div>
      )}
    </div>
  );
}

export default function ReviewsPage({ onChange }) {
  const [sp] = useSearchParams();
  const [f, setF] = useState(['unreplied', 'visible', 'hidden'].includes(sp.get('f')) ? sp.get('f') : '');
  const [rating, setRating] = useState('');
  const params = { status: f === 'hidden' ? 'hidden' : f === 'visible' ? 'visible' : undefined, unreplied: f === 'unreplied' ? '1' : undefined, rating: rating || undefined };
  const { data, loading, error, reload } = useGet(`/admin/reviews${qs(params)}`);
  return (
    <>
      <h2>후기</h2>
      <p className="help" style={{ marginTop: -8 }}>손님이 남긴 상품 후기예요. 문제가 있는 글은 ‘숨기기’로 손님 화면에서 내릴 수 있고, 답글을 달면 후기 아래에 ‘에덴 답글’로 보여요. 후기는 배송완료 처리된 주문의 손님만 쓸 수 있어요.</p>
      <div className="row" style={{ marginBottom: 14 }}>
        <ASelect value={f} onChange={(e) => setF(e.target.value)} style={{ maxWidth: 200 }} aria-label="보기">
          <option value="">전체</option><option value="unreplied">답글 없는 것만</option><option value="visible">보이는 것만</option><option value="hidden">숨긴 것만</option>
        </ASelect>
        <ASelect value={rating} onChange={(e) => setRating(e.target.value)} style={{ maxWidth: 160 }} aria-label="별점">
          <option value="">모든 별점</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}점</option>)}
        </ASelect>
      </div>
      {error && <div className="adm-banner err">{error.message}</div>}
      {loading && !data && <p>불러오는 중…</p>}
      {data?.reviews.length === 0 && <div className="adm-card"><p className="help">후기가 없어요.</p></div>}
      {data?.reviews.map((r) => <Item key={r.id + r.status + (r.reply || '')} r={r} onDone={() => { reload(); onChange?.(); }} />)}
    </>
  );
}
