import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Site, Body } from '../Chrome.jsx';
import { CATS, GENDER_LABEL, won } from '../format.js';
import { useGet, useIsMobile, useTitle } from '../hooks.js';
import { useCart, useConfig } from '../store.jsx';
import { CButton, CChip, CFrame, CStepper, Loading, Notice, Pill, Price } from '../ui.jsx';
import { CloudDivider, CREAM, SKY } from '../parts.jsx';
import { ReviewSection, Stars } from './Reviews.jsx';

const WHITE = ['#FFFFFF', null];

export default function Product() {
  const { id } = useParams();
  const { data, loading, error } = useGet(`/products/${id}`);
  const p = data?.product;
  const cat = CATS[p?.category];
  useTitle(p?.name);
  return (
    <Site kind="page" title={cat?.label || '상품'} titleColor={cat?.color || '#FFD66B'} titleSize="84px">
      {loading && !p ? <Body><Loading /></Body> : error ? (
        <Body>
          <Notice>{error.status === 404 ? '판매가 끝났거나 없는 상품이에요.' : error.message}</Notice>
          <div className="row"><CButton to="/" color="#FFD66B" size="sm">홈으로</CButton></div>
        </Body>
      ) : p ? <ProductView p={p} /> : null}
    </Site>
  );
}

// 위: 상품 정보(크림색) → 가운데: 상세 설명·이미지(흰색, 가로 꽉 차게) → 아래: 후기·문의(크림색)
// 상세 설명도 상세 이미지도 없으면 흰 구간 자체를 만들지 않아요.
function ProductView({ p }) {
  const text = (p.detail || '').trim();
  const imgs = p.detailImages || [];
  if (!text && !imgs.length) {
    return <Body><Info p={p} /><Tail p={p} /></Body>;
  }
  return (
    <>
      <Body><Info p={p} /></Body>
      <CloudDivider above={CREAM} fill={WHITE} variant="a" />
      <DetailBand text={text} imgs={imgs} />
      <Body above={WHITE}><Tail p={p} /></Body>
    </>
  );
}

function DetailBand({ text, imgs }) {
  const mobile = useIsMobile();
  const pad = mobile ? 16 : 40;
  return (
    <section aria-label="상세 설명" style={{ background: '#FFFFFF', padding: `${mobile ? 4 : 8}px 0 ${mobile ? 32 : 64}px` }}>
      <div style={{ maxWidth: 1040, margin: '0 auto' }}>
        {text && (
          <div style={{ padding: `0 ${pad}px ${imgs.length ? (mobile ? 24 : 36) : 0}px` }}>
            <h2 className="h-jua" style={{ fontSize: 28, marginBottom: 14 }}>상세 설명</h2>
            <div style={{ whiteSpace: 'pre-wrap', fontSize: 16, lineHeight: 1.85, wordBreak: 'keep-all' }}>{text}</div>
          </div>
        )}
        {imgs.map((src) => <img key={src} src={src} alt="" loading="lazy" style={{ display: 'block', width: '100%', height: 'auto' }} />)}
      </div>
    </section>
  );
}

function Tail({ p }) {
  return (
    <>
      <ReviewSection productId={p.id} />
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="muted" style={{ fontSize: 15 }}>사이즈나 소재가 궁금하세요?</span>
        <CButton to={`/support?productId=${p.id}`} color="#6DBBFF" size="sm">이 상품 문의하기</CButton>
      </div>
    </>
  );
}

function Info({ p }) {
  const mobile = useIsMobile();
  const nav = useNavigate();
  const cart = useCart();
  const config = useConfig();
  const [img, setImg] = useState(0);
  const firstOk = p.variants.find((v) => v.stock > 0);
  const [variantId, setVariantId] = useState(firstOk?.id ?? null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const v = p.variants.find((x) => x.id === variantId);
  const max = v ? Math.max(1, Math.min(20, v.stock)) : 1;
  useEffect(() => { setQty((q) => Math.min(q, max)); }, [max]);
  useEffect(() => { setAdded(false); }, [variantId, qty]);

  const fee = config.shipping?.fee ?? 2500;
  const free = config.shipping?.freeOver ?? 50000;
  const addToCart = () => { if (v && v.stock > 0) { cart.add(v.id, qty); setAdded(true); return true; } return false; };
  const images = p.images?.length ? p.images : [];
  const row = (a, b) => (<div className="row" style={{ justifyContent: 'space-between' }}><span className="muted">{a}</span><span>{b}</span></div>);

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: mobile ? 'minmax(0,1fr)' : 'minmax(0,1fr) minmax(0,1fr)', gap: mobile ? 24 : 44, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {images[img] ? (
            <CFrame radius={28} pad={6}>
              <img src={images[img]} alt={p.name} style={{ display: 'block', width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', borderRadius: 22, background: '#EEE' }} />
            </CFrame>
          ) : (
            <CFrame radius={28} pad={0} bg="rgba(59,47,99,.07)">
              <div style={{ boxSizing: 'border-box', width: '100%', aspectRatio: '3 / 4', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#5a5280' }}>사진 준비중</div>
            </CFrame>
          )}
          {images.length > 1 && (
            <div className="row" style={{ gap: 8 }}>
              {images.map((src, i) => (
                <button key={src} type="button" onClick={() => setImg(i)} aria-label={`사진 ${i + 1}`} aria-pressed={i === img} style={{ padding: 0, border: 0, background: 'transparent', width: 68, cursor: 'pointer', opacity: i === img ? 1 : 0.75 }}>
                  <CFrame radius={14} pad={3} bw={3} border={i === img ? '#3b2f63' : 'rgba(59,47,99,.4)'}>
                    <img src={src} alt="" style={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', display: 'block', borderRadius: 10, background: '#EEE' }} />
                  </CFrame>
                </button>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="row" style={{ gap: 8 }}>
            <Pill color={CATS[p.category]?.color}>{CATS[p.category]?.label}</Pill>
            <Pill color={p.gender === 'boy' ? '#6DBBFF' : p.gender === 'girl' ? '#FF9EC4' : '#FFFFFF'}>{GENDER_LABEL[p.gender]}</Pill>
            {p.soldOut && <Pill color="#FFFFFF">품절</Pill>}
          </div>
          <h1 className="h-jua" style={{ fontSize: mobile ? 30 : 38, lineHeight: 1.25, wordBreak: 'keep-all' }}>{p.name}</h1>
          {p.reviewCount > 0 && (
            <a href="#reviews" onClick={(e) => { e.preventDefault(); document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, alignSelf: 'flex-start', fontSize: 15 }} aria-label={`별점 ${p.ratingAvg}점, 후기 ${p.reviewCount}개 보기`}>
              <Stars value={p.ratingAvg} size={20} /><b>{p.ratingAvg.toFixed(1)}</b><span className="muted" style={{ textDecoration: 'underline' }}>후기 {p.reviewCount}개</span>
            </a>
          )}
          {p.summary && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7 }} className="muted">{p.summary}</p>}
          <Price price={p.price} listPrice={p.listPrice} discount={p.discount} size={mobile ? 24 : 28} />
          <hr className="dash-line" />

          {p.variants.length === 0 ? (
            <Notice tone="warn">이 상품은 지금 주문할 수 없어요.</Notice>
          ) : (
            <>
              <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                <legend style={{ fontSize: 15, fontWeight: 700, marginBottom: 10, padding: 0 }}>사이즈</legend>
                <div className="row" style={{ gap: 8 }}>
                  {p.variants.map((x) => {
                    const out = x.stock <= 0;
                    const on = x.id === variantId;
                    return (
                      <CChip key={x.id} disabled={out} on={on} onClick={() => setVariantId(x.id)} radius={16} minHeight={48} padding="0 16px" style={{ minWidth: 68, fontSize: 16, textDecoration: out ? 'line-through' : 'none' }}>
                        {x.size}{out ? ' (품절)' : ''}
                      </CChip>
                    );
                  })}
                </div>
                {v && v.stock > 0 && v.stock <= 3 && <p style={{ margin: '10px 0 0', color: '#D6336C', fontWeight: 700, fontSize: 14 }}>{v.size} 사이즈가 {v.stock}개 남았어요!</p>}
              </fieldset>

              <div className="row" style={{ gap: 14 }}>
                <span style={{ fontSize: 15, fontWeight: 700 }}>수량</span>
                <CStepper live value={qty} onDec={() => setQty((q) => Math.max(1, q - 1))} decDisabled={qty <= 1} onInc={() => setQty((q) => Math.min(max, q + 1))} incDisabled={qty >= max} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between', fontSize: 18, fontWeight: 700 }}>
                <span>합계</span><span>{won(p.price * qty)}</span>
              </div>
              {added && (
                <Notice tone="ok">
                  장바구니에 담았어요. <Link to="/cart" style={{ textDecoration: 'underline', fontWeight: 700 }}>장바구니 보기</Link>
                </Notice>
              )}
              <div className="row" style={{ gap: 12 }}>
                <CButton color="#FFFFFF" disabled={!v || v.stock <= 0} onClick={addToCart} style={{ flex: '1 1 160px', whiteSpace: 'nowrap', padding: '0 14px', fontSize: mobile ? 19 : 22 }}>장바구니 담기</CButton>
                <CButton color="#FF9EC4" disabled={!v || v.stock <= 0} onClick={() => { if (addToCart()) nav('/cart'); }} style={{ flex: '1 1 160px', whiteSpace: 'nowrap', padding: '0 14px', fontSize: mobile ? 19 : 22 }}>바로 구매</CButton>
              </div>
            </>
          )}
          <div style={{ fontSize: 14, lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {row('배송비', `${won(fee)} (${won(free)} 이상 무료)`)}
          </div>
        </div>
      </div>
    </>
  );
}

