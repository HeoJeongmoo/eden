import { Link } from 'react-router-dom';
import { CATS, GENDER_LABEL } from './format.js';
import { Pill, Price } from './ui.jsx';
import { Stars } from './pages/Reviews.jsx';

const RANK_COLORS = ['#FFD66B', '#6DBBFF', '#FF9EC4', '#8EE0A0', '#FFB347'];
const label = (p) => `${CATS[p.category]?.label || ''} · ${GENDER_LABEL[p.gender] || ''}`;

function Photo({ p, radius, ratio = '3 / 4' }) {
  const src = p.images?.[0];
  return (
    <div style={{ position: 'relative' }}>
      {src ? (
        <img src={src} alt={p.name} loading="lazy" style={{ display: 'block', width: '100%', aspectRatio: ratio, objectFit: 'cover', borderRadius: radius, background: '#EEE' }} />
      ) : (
        <div style={{ position: 'relative', isolation: 'isolate', boxSizing: 'border-box', width: '100%', aspectRatio: ratio, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#5a5280' }}>
          <span aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1, borderRadius: radius, background: 'rgba(59,47,99,.07)', border: '3px dashed rgba(59,47,99,.4)', filter: 'url(#crayonS)' }} />
          사진 준비중
        </div>
      )}
      {p.soldOut && (
        <Pill color="#FFFFFF" style={{ position: 'absolute', left: 10, bottom: 10 }}>품절</Pill>
      )}
    </div>
  );
}

// kind: 'new' | 'best' (둥근 사진 카드) · 'rank' (액자 카드, rank 번호 필요)
export function ProductCard({ p, mobile, kind = 'new', rank = 1 }) {
  const to = `/p/${p.id}`;
  const info = (extra = {}) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: mobile ? 2 : 4, ...extra }}>
      <span style={{ fontSize: mobile ? 13 : 14, fontWeight: 500, lineHeight: 1.6, color: '#5a5280' }}>{label(p)}</span>
      <h3 style={{ margin: 0, fontSize: mobile ? 15 : 18, fontWeight: 700, lineHeight: 1.45, color: '#3b2f63', wordBreak: 'keep-all' }}>{p.name}</h3>
      <p style={{ margin: 0 }}><Price price={p.price} listPrice={p.listPrice} discount={p.discount} size={mobile ? 15 : 17} /></p>
      {p.reviewCount > 0 && (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: mobile ? 12.5 : 13.5, color: '#5a5280' }}>
          <Stars value={p.ratingAvg} size={mobile ? 13 : 15} /><b style={{ color: '#3b2f63' }}>{p.ratingAvg.toFixed(1)}</b>({p.reviewCount})
        </span>
      )}
    </div>
  );

  if (kind === 'rank') {
    const first = mobile && rank === 1;
    const wide = mobile ? (first ? { flex: '1 1 100%' } : { flex: '1 1 calc(50% - 7px)', maxWidth: 'calc(50% - 7px)' }) : { flex: '1 1 180px', maxWidth: 'calc(20% - 16px)' };
    const bs = mobile ? (first ? 46 : 40) : 50;
    return (
      <article aria-label={`${rank}위 ${p.name}`} style={{ position: 'relative', minWidth: 0, boxSizing: 'border-box', padding: mobile ? '12px 12px 14px' : '14px 14px 18px', display: 'flex', flexDirection: 'column', gap: mobile ? 10 : 12, ...wide }}>
        <svg aria-hidden="true" viewBox="0 0 240 296" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}>
          <rect x="3" y="3" width="234" height="290" rx="5" fill="#FFFFFF" stroke="#3b2f63" strokeWidth="4" vectorEffect="non-scaling-stroke" filter="url(#crayon)" />
        </svg>
        <Link to={to} style={{ position: 'relative', display: 'block' }}>
          <Photo p={p} radius={8} ratio={first ? '1 / 1' : '3 / 4'} />
          <span aria-hidden="true" style={{ position: 'absolute', left: -14, top: -14, width: bs, height: bs, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg viewBox="-26 -26 52 52" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}>
              <circle r="23" fill={RANK_COLORS[(rank - 1) % 5]} stroke="#3b2f63" strokeWidth="3.5" filter="url(#crayonS)" />
            </svg>
            <span style={{ position: 'relative', fontFamily: "'Jua',sans-serif", fontSize: mobile ? (first ? 24 : 21) : 27, lineHeight: 1, color: '#3b2f63' }}>{rank}</span>
          </span>
        </Link>
        <Link to={to} style={{ position: 'relative', display: 'block' }}>{info({ position: 'relative', textAlign: 'left' })}</Link>
      </article>
    );
  }

  const w = mobile || kind === 'grid' ? { minWidth: 0 } : kind === 'best' ? { flex: '1 1 200px', maxWidth: 'calc(50% - 12px)', minWidth: 0 } : { flex: '1 1 220px', maxWidth: 'calc(25% - 18px)', minWidth: 0 };
  return (
    <article style={{ display: 'flex', flexDirection: 'column', gap: mobile ? 10 : 12, ...w }}>
      <Link to={to} style={{ display: 'flex', flexDirection: 'column', gap: mobile ? 10 : 12 }}>
        <Photo p={p} radius={mobile ? 16 : 20} />
        {info()}
      </Link>
    </article>
  );
}

export function EmptyNote({ children = '아직 등록된 상품이 없어요. 곧 만나요!' }) {
  return (
    <p style={{ position: 'relative', isolation: 'isolate', margin: 0, padding: '28px 20px', fontSize: 16, color: '#5a5280', textAlign: 'center', width: '100%', boxSizing: 'border-box' }}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1, border: '3px dashed rgba(59,47,99,.4)', borderRadius: 20, filter: 'url(#crayonS)' }} />
      {children}
    </p>
  );
}

// 상품 목록 → 카드 묶음 (데이터가 없으면 안내 문구)
export function cardsOf(products, opts) {
  if (!products) return null;
  if (!products.length) return <EmptyNote />;
  return products.map((p, i) => <ProductCard key={p.id} p={p} rank={i + 1} {...opts} />);
}
