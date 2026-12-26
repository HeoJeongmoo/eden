// 상품 후기: 상품 페이지의 후기 모음 · 후기 쓰기 폼 · 마이페이지 '내 후기'
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { dateKR } from '../format.js';
import { useGet, useIsMobile } from '../hooks.js';
import { useAuth } from '../store.jsx';
import { prepareReviewPhoto } from '../admin/shrink.js';
import { CButton, CCard, CChip, CField, Loading, NAVY, Notice, Pill } from '../ui.jsx';

export const FIT_LABEL = { small: '작아요', normal: '보통이에요', large: '커요' };
export const MAX_PHOTOS = 3;
const SUN = '#FFD23F';
const STAR = 'M12 2.8l2.8 5.9 6.4.9-4.7 4.4 1.2 6.4L12 17.3 6.3 20.4l1.2-6.4L2.8 9.6l6.4-.9z';

function StarRow({ fill, size, gap }) {
  return (
    <span style={{ display: 'inline-flex', gap, whiteSpace: 'nowrap' }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flex: 'none' }}>
          <path d={STAR} fill={fill} stroke={NAVY} strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      ))}
    </span>
  );
}

// 별점 보여주기 (소수점도 칠해 줘요: 4.5 → 별 네 개 반)
export function Stars({ value = 0, size = 18 }) {
  const gap = Math.max(1, Math.round(size / 9));
  const pct = Math.max(0, Math.min(5, value)) / 5;
  const w = size * 5 + gap * 4;
  return (
    <span role="img" aria-label={`별점 5점 만점에 ${value}점`} style={{ position: 'relative', display: 'inline-block', width: w, height: size, lineHeight: 0, flex: 'none' }}>
      <span style={{ position: 'absolute', left: 0, top: 0 }}><StarRow fill="#FFFFFF" size={size} gap={gap} /></span>
      <span style={{ position: 'absolute', left: 0, top: 0, width: w * pct, overflow: 'hidden' }}><StarRow fill={SUN} size={size} gap={gap} /></span>
    </span>
  );
}

// 별점 고르기
function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  const words = ['', '별로예요', '아쉬워요', '보통이에요', '좋아요', '최고예요'];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
      <div role="radiogroup" aria-label="별점" style={{ display: 'inline-flex', gap: 4 }} onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n}점`} onClick={() => onChange(n)} onMouseEnter={() => setHover(n)} onFocus={() => setHover(n)} onBlur={() => setHover(0)}
            style={{ padding: 2, border: 0, background: 'transparent', cursor: 'pointer', lineHeight: 0 }}>
            <svg aria-hidden="true" width="42" height="42" viewBox="0 0 24 24" style={{ display: 'block', filter: 'url(#crayonS)' }}>
              <path d={STAR} fill={n <= shown ? SUN : '#FFFFFF'} stroke={NAVY} strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
          </button>
        ))}
      </div>
      <span style={{ fontWeight: 700, fontSize: 16, minHeight: 24 }} aria-live="polite">{value ? `${value}점 · ${words[value]}` : '별을 눌러 주세요'}</span>
    </div>
  );
}

// 사진 크게 보기
function Lightbox({ src, onClose }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="후기 사진 크게 보기" onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(59,47,99,.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, cursor: 'zoom-out' }}>
      <img src={src} alt="후기 사진" style={{ maxWidth: '94vw', maxHeight: '84vh', borderRadius: 18, border: '4px solid #FFFBEF', background: '#fff', objectFit: 'contain' }} />
      <button type="button" autoFocus onClick={onClose} style={{ position: 'fixed', top: 14, right: 14, minHeight: 44, padding: '0 18px', borderRadius: 999, border: '3px solid #3b2f63', background: '#FFFBEF', fontFamily: "'Jua',sans-serif", fontSize: 17, color: NAVY, cursor: 'pointer' }}>닫기</button>
    </div>
  );
}

function Photos({ urls, size = 88 }) {
  const [open, setOpen] = useState('');
  const close = useCallback(() => setOpen(''), []);
  if (!urls?.length) return null;
  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {urls.map((u, i) => (
          <button key={u} type="button" onClick={() => setOpen(u)} aria-label={`후기 사진 ${i + 1} 크게 보기`} style={{ padding: 0, border: `3px solid ${NAVY}`, borderRadius: 14, overflow: 'hidden', background: '#EEE', cursor: 'zoom-in', width: size, height: size, lineHeight: 0 }}>
            <img src={u} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          </button>
        ))}
      </div>
      {open && <Lightbox src={open} onClose={close} />}
    </>
  );
}

function ReplyBox({ reply, at }) {
  if (!reply) return null;
  return (
    <div style={{ position: 'relative', isolation: 'isolate', padding: '12px 16px', fontSize: 15, lineHeight: 1.7 }}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1, background: '#E4F3FF', border: `3px solid ${NAVY}`, borderRadius: 16, filter: 'url(#crayonS)' }} />
      <b style={{ display: 'block', fontSize: 14, marginBottom: 2 }}>에덴 답글{at ? <span className="muted" style={{ fontWeight: 400 }}> · {dateKR(at)}</span> : null}</b>
      <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'keep-all' }}>{reply}</span>
    </div>
  );
}

function ReviewCard({ r }) {
  return (
    <CCard pad={18} radius={22} bw={3} soft>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Stars value={r.rating} size={19} />
          <span className="muted" style={{ fontSize: 13 }}>{r.name} · {dateKR(r.createdAt).slice(0, 10)}</span>
        </div>
        {(r.size || r.fit || r.mine) && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {r.mine && <Pill color="#FFD66B">내 후기</Pill>}
            {r.size && <Pill color="#FFFFFF">{r.size} 사이즈 구매</Pill>}
            {r.fit && <Pill color="#C9E9FF">사이즈는 {FIT_LABEL[r.fit]}</Pill>}
          </div>
        )}
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.75, whiteSpace: 'pre-wrap', wordBreak: 'keep-all' }}>{r.body}</p>
        <Photos urls={r.photos} />
        <ReplyBox reply={r.reply} at={r.repliedAt} />
      </div>
    </CCard>
  );
}

function Summary({ s, mobile }) {
  const best = Object.entries(s.fit).sort((a, b) => b[1] - a[1])[0];
  const fitTotal = s.fit.small + s.fit.normal + s.fit.large;
  return (
    <CCard pad={mobile ? 18 : 24} radius={24} bw={3} soft>
      <div style={{ display: 'flex', gap: mobile ? 18 : 36, flexDirection: mobile ? 'column' : 'row', alignItems: mobile ? 'stretch' : 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 150 }}>
          <span className="h-jua" style={{ fontSize: 56, lineHeight: 1 }}>{s.avg.toFixed(1)}</span>
          <Stars value={s.avg} size={24} />
          <span className="muted" style={{ fontSize: 14 }}>후기 {s.count}개</span>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }} aria-label="별점별 후기 수">
          {[5, 4, 3, 2, 1].map((n) => {
            const c = s.dist[n - 1];
            return (
              <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
                <span style={{ width: 28, flex: 'none' }}>{n}점</span>
                <span style={{ position: 'relative', flex: 1, height: 12, background: '#F1ECDD', border: `2px solid ${NAVY}`, borderRadius: 999, overflow: 'hidden' }}>
                  <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(c / s.count) * 100}%`, background: SUN }} />
                </span>
                <span className="muted" style={{ width: 28, textAlign: 'right', flex: 'none' }}>{c}</span>
              </div>
            );
          })}
          {fitTotal > 0 && (
            <p style={{ margin: '8px 0 0', fontSize: 14 }}>
              <b>사이즈는 {FIT_LABEL[best[0]]}</b> <span className="muted">· 후기 {fitTotal}개 중 {best[1]}개 ({Math.round((best[1] / fitTotal) * 100)}%)</span>
            </p>
          )}
        </div>
      </div>
    </CCard>
  );
}

const SORTS = [['new', '최신순'], ['high', '별점 높은순'], ['low', '별점 낮은순'], ['photo', '사진 후기만']];

// 상품 페이지 맨 아래에 붙는 후기 모음
export function ReviewSection({ productId }) {
  const mobile = useIsMobile();
  const { user } = useAuth();
  const [sort, setSort] = useState('new');
  const [state, setState] = useState({ items: [], summary: null, page: 0, hasMore: false, loading: true, error: null });
  const mineQ = useGet('/reviews/mine', { skip: !user });
  const writable = mineQ.data?.writable?.find((w) => w.productId === productId);

  const load = useCallback(async (nextSort, page) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const d = await api(`/reviews/product/${productId}?sort=${nextSort}&page=${page}`);
      setState((s) => ({ items: page === 1 ? d.reviews : [...s.items, ...d.reviews], summary: d.summary, page, hasMore: d.hasMore, loading: false, error: null }));
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e }));
    }
  }, [productId]);
  useEffect(() => { load(sort, 1); }, [load, sort]);

  const { items, summary, loading, error, hasMore, page } = state;
  return (
    <section id="reviews" aria-labelledby="reviews-title" style={{ display: 'flex', flexDirection: 'column', gap: 16, scrollMarginTop: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h2 id="reviews-title" className="h-jua" style={{ fontSize: 28 }}>후기{summary ? ` ${summary.count}` : ''}</h2>
        {writable && <CButton to={`/mypage?tab=reviews&item=${writable.orderItemId}`} color="#FF9EC4" size="sm">후기 쓰기</CButton>}
      </div>
      <p className="muted" style={{ margin: '-6px 0 0', fontSize: 14 }}>후기는 이 상품을 주문하고 배송이 끝난 분만 쓸 수 있어요.</p>
      {error && <Notice>{error.message}</Notice>}
      {summary && summary.count > 0 && <Summary s={summary} mobile={mobile} />}
      {summary && summary.count > 0 && (
        <div className="row" style={{ gap: 8 }} role="group" aria-label="후기 정렬">
          {SORTS.map(([k, t]) => (
            <CChip key={k} on={sort === k} onClick={() => setSort(k)} padding="0 16px" minHeight={40} style={{ fontSize: 14 }}>
              {t}{k === 'photo' ? ` ${summary.photos}` : ''}
            </CChip>
          ))}
        </div>
      )}
      {!summary && loading && <Loading />}
      {summary && summary.count === 0 && (
        <CCard pad={24} radius={22} bw={3} soft><p style={{ margin: 0, fontSize: 16 }} className="muted">아직 후기가 없어요. 첫 후기를 남겨 주세요!</p></CCard>
      )}
      {summary && summary.count > 0 && !loading && items.length === 0 && <p className="muted" style={{ margin: 0 }}>이 조건에 맞는 후기가 없어요.</p>}
      {items.map((r) => <ReviewCard key={r.id} r={r} />)}
      {hasMore && (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <CButton color="#FFFFFF" size="sm" disabled={loading} onClick={() => load(sort, page + 1)}>{loading ? '불러오는 중…' : '후기 더 보기'}</CButton>
        </div>
      )}
    </section>
  );
}

// 후기 쓰기·고치기 폼
function ReviewForm({ title, initial, onSave, onCancel }) {
  const [rating, setRating] = useState(initial?.rating || 0);
  const [fit, setFit] = useState(initial?.fit || '');
  const [body, setBody] = useState(initial?.body || '');
  const [photos, setPhotos] = useState(initial?.photos || []);
  const [up, setUp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const input = useRef(null);

  const addPhotos = async (files) => {
    setErr('');
    const room = MAX_PHOTOS - photos.length;
    if (files.length > room) setErr(`사진은 ${MAX_PHOTOS}장까지 올릴 수 있어요. ${room}장만 올려요.`);
    setUp(true);
    const got = [];
    for (const raw of files.slice(0, Math.max(0, room))) {
      try {
        const f = await prepareReviewPhoto(raw);
        const r = await api('/reviews/upload', { method: 'POST', body: f, headers: { 'Content-Type': f.type } });
        got.push(r.url);
      } catch (e) { setErr(e.message); }
    }
    setPhotos((p) => [...p, ...got].slice(0, MAX_PHOTOS));
    setUp(false);
    if (input.current) input.current.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setErr('별점을 골라 주세요.');
    if (body.trim().length < 10) return setErr('후기는 10자 이상 적어 주세요.');
    setBusy(true); setErr('');
    try { await onSave({ rating, fit, body, photos }); } catch (e2) { setErr(e2.message); setBusy(false); }
  };

  return (
    <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 4 }}>
      {title && <b style={{ fontSize: 17 }}>{title}</b>}
      <StarInput value={rating} onChange={setRating} />
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontSize: 15, fontWeight: 700, marginBottom: 8, padding: 0 }}>사이즈는 어땠나요? <span className="muted" style={{ fontWeight: 400 }}>(선택)</span></legend>
        <div className="row" style={{ gap: 8 }}>
          {Object.entries(FIT_LABEL).map(([k, t]) => (
            <CChip key={k} on={fit === k} color="#C9E9FF" onClick={() => setFit(fit === k ? '' : k)} padding="0 18px" minHeight={42} style={{ fontSize: 15 }}>{t}</CChip>
          ))}
        </div>
      </fieldset>
      <CField id="rv-body" as="textarea" label="후기" value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} placeholder="입어 본 느낌, 소재, 사이즈, 색상이 사진과 같았는지 알려 주세요. (10자 이상)" hint={`${body.trim().length} / 1000자`} />
      <div>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>사진 <span className="muted" style={{ fontWeight: 400 }}>(선택 · 최대 {MAX_PHOTOS}장)</span></div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {photos.map((u, i) => (
            <div key={u} style={{ position: 'relative', width: 88, height: 88 }}>
              <img src={u} alt={`올린 사진 ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', borderRadius: 14, border: `3px solid ${NAVY}`, background: '#EEE', boxSizing: 'border-box' }} />
              <button type="button" aria-label={`사진 ${i + 1} 빼기`} onClick={() => setPhotos((p) => p.filter((x) => x !== u))} style={{ position: 'absolute', top: -10, right: -10, width: 32, height: 32, padding: 0, border: 0, background: 'transparent', cursor: 'pointer' }}>
                <span aria-hidden="true" style={{ position: 'absolute', inset: 2, background: '#FFE9F0', border: `3px solid ${NAVY}`, borderRadius: 999, filter: 'url(#crayonS)' }} />
                <span aria-hidden="true" style={{ position: 'relative', fontWeight: 700, fontSize: 15, color: NAVY }}>✕</span>
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <>
              <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => e.target.files?.length && addPhotos([...e.target.files])} />
              <CButton color="#FFFFFF" size="sm" disabled={up} onClick={() => input.current?.click()}>{up ? '올리는 중…' : `사진 추가 ${photos.length}/${MAX_PHOTOS}`}</CButton>
            </>
          )}
        </div>
      </div>
      {err && <Notice>{err}</Notice>}
      <div className="row" style={{ gap: 10 }}>
        <CButton type="submit" color="#FF9EC4" size="sm" disabled={busy || up}>{initial ? '고친 내용 저장' : '후기 올리기'}</CButton>
        <CButton color="#FFFFFF" size="sm" disabled={busy} onClick={onCancel}>취소</CButton>
      </div>
    </form>
  );
}

const thumb = (src, name) => (
  src
    ? <img src={src} alt={name} style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 14, border: `3px solid ${NAVY}`, boxSizing: 'border-box', background: '#EEE', flex: 'none' }} />
    : <span aria-hidden="true" style={{ width: 64, height: 64, borderRadius: 14, border: `3px dashed rgba(59,47,99,.4)`, boxSizing: 'border-box', flex: 'none' }} />
);

// 마이페이지 '내 후기' 탭
export function MyReviews() {
  const [sp, setSp] = useSearchParams();
  const wanted = Number(sp.get('item')) || 0;
  const { data, loading, error, reload } = useGet('/reviews/mine');
  const [writing, setWriting] = useState(wanted); // 후기 쓰는 중인 주문상품 번호
  const [editing, setEditing] = useState(0);      // 고치는 중인 후기 번호
  const [flash, setFlash] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { if (wanted) setWriting(wanted); }, [wanted]);

  const done = (msg) => { setWriting(0); setEditing(0); setFlash(msg); if (sp.get('item')) setSp({ tab: 'reviews' }, { replace: true }); reload(); };
  const remove = async (r) => {
    if (!window.confirm('이 후기를 지울까요? 지운 뒤에도 다시 쓸 수 있어요.')) return;
    setErr('');
    try { await api(`/reviews/${r.id}`, { method: 'DELETE' }); done('후기를 지웠어요.'); } catch (e) { setErr(e.message); }
  };

  if (loading && !data) return <Loading />;
  if (error) return <Notice>{error.message}</Notice>;
  const { writable, written } = data;
  return (
    <>
      {flash && <Notice tone="ok">{flash}</Notice>}
      {err && <Notice>{err}</Notice>}
      <h2 className="h-jua" style={{ fontSize: 26 }}>후기를 기다리는 상품 {writable.length}</h2>
      {writable.length === 0 ? (
        <CCard pad={22} radius={22} bw={3} soft><p style={{ margin: 0 }} className="muted">배송이 끝난 상품이 있으면 여기서 후기를 쓸 수 있어요.</p></CCard>
      ) : writable.map((w) => (
        <CCard key={w.orderItemId} pad={18} radius={22} bw={3} soft>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            {thumb(w.image, w.name)}
            <div style={{ flex: '1 1 200px', minWidth: 0 }}>
              <Link to={`/p/${w.productId}`} style={{ fontWeight: 700, wordBreak: 'keep-all' }}>{w.name}</Link>
              <div className="muted" style={{ fontSize: 13 }}>{w.color ? `${w.color} · ` : ''}{w.size} 사이즈 · 주문번호 {w.orderNo}</div>
            </div>
            {writing !== w.orderItemId && <CButton size="sm" color="#FF9EC4" onClick={() => { setWriting(w.orderItemId); setEditing(0); setFlash(''); }}>후기 쓰기</CButton>}
          </div>
          {writing === w.orderItemId && (
            <div style={{ marginTop: 14 }}>
              <hr className="dash-line" />
              <ReviewForm onCancel={() => setWriting(0)} onSave={async (v) => { await api('/reviews', { method: 'POST', body: { orderItemId: w.orderItemId, ...v } }); done('후기를 올렸어요. 고마워요!'); }} />
            </div>
          )}
        </CCard>
      ))}

      <h2 className="h-jua" style={{ fontSize: 26, marginTop: 8 }}>내가 쓴 후기 {written.length}</h2>
      {written.length === 0 ? (
        <CCard pad={22} radius={22} bw={3} soft><p style={{ margin: 0 }} className="muted">아직 쓴 후기가 없어요.</p></CCard>
      ) : written.map((r) => (
        <CCard key={r.id} pad={18} radius={22} bw={3} soft>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              {thumb(r.productImage, r.productName)}
              <div style={{ minWidth: 0 }}>
                <Link to={`/p/${r.productId}`} style={{ fontWeight: 700, wordBreak: 'keep-all' }}>{r.productName}</Link>
                <div className="muted" style={{ fontSize: 13 }}>{r.size && `${r.size} 사이즈 · `}{dateKR(r.createdAt).slice(0, 10)}</div>
              </div>
            </div>
            {r.status === 'hidden' && <Notice tone="warn">가게에서 이 후기를 숨겼어요. 다른 손님에게는 보이지 않아요. 궁금한 점은 문의로 남겨 주세요.</Notice>}
            {editing === r.id ? (
              <ReviewForm initial={r} onCancel={() => setEditing(0)} onSave={async (v) => { await api(`/reviews/${r.id}`, { method: 'PUT', body: v }); done('후기를 고쳤어요.'); }} />
            ) : (
              <>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Stars value={r.rating} size={19} />
                  {r.fit && <Pill color="#C9E9FF">사이즈는 {FIT_LABEL[r.fit]}</Pill>}
                </div>
                <p style={{ margin: 0, fontSize: 16, lineHeight: 1.75, whiteSpace: 'pre-wrap', wordBreak: 'keep-all' }}>{r.body}</p>
                <Photos urls={r.photos} />
                <ReplyBox reply={r.reply} at={r.repliedAt} />
                <div className="row" style={{ gap: 10 }}>
                  <CButton size="sm" color="#FFFFFF" onClick={() => { setEditing(r.id); setWriting(0); setFlash(''); }}>고치기</CButton>
                  <CButton size="sm" color="#FFE9F0" onClick={() => remove(r)}>지우기</CButton>
                </div>
              </>
            )}
          </div>
        </CCard>
      ))}
    </>
  );
}
