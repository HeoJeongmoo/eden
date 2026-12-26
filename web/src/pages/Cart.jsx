import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Site, Body } from '../Chrome.jsx';
import { api } from '../api.js';
import { won } from '../format.js';
import { useIsMobile, useTitle } from '../hooks.js';
import { useAuth, useCart, useConfig } from '../store.jsx';
import { CButton, CCard, CChip, CFrame, CStepper, Loading, Notice, Price } from '../ui.jsx';

// 장바구니: 가격·재고는 항상 서버 값으로 다시 확인합니다.
export function useCartLines() {
  const cart = useCart();
  const [state, setState] = useState({ loading: true, lines: [], error: null });
  const key = cart.items.map((i) => `${i.variantId}x${i.qty}`).join(',');
  useEffect(() => {
    if (!cart.items.length) { setState({ loading: false, lines: [], error: null }); return undefined; }
    let dead = false;
    api('/cart/resolve', { method: 'POST', body: { items: cart.items } })
      .then((r) => !dead && setState({ loading: false, lines: r.lines, error: null }))
      .catch((error) => !dead && setState({ loading: false, lines: [], error }));
    return () => { dead = true; };
  }, [key]);
  return state;
}

export function useTotals(lines) {
  const config = useConfig();
  return useMemo(() => {
    const ok = lines.filter((l) => !l.gone);
    const items = ok.reduce((a, l) => a + l.price * l.qty, 0);
    const fee = ok.length === 0 ? 0 : items >= (config.shipping?.freeOver ?? 50000) ? 0 : (config.shipping?.fee ?? 2500);
    return { items, fee, total: items + fee };
  }, [lines, config.shipping]);
}

export default function Cart() {
  useTitle('장바구니');
  const nav = useNavigate();
  const mobile = useIsMobile();
  const { user } = useAuth();
  const cart = useCart();
  const config = useConfig();
  const [sp] = useSearchParams();
  const { loading, lines, error } = useCartLines();
  const t = useTotals(lines);
  const problem = lines.some((l) => l.gone || l.stock <= 0 || l.qty > l.stock);
  const go = () => (user ? nav('/checkout') : nav('/login?next=/checkout'));

  return (
    <Site kind="page" title="장바구니" titleColor="#FFD66B" titleSize="84px">
      <Body>
        {sp.get('pay') === 'closed' && <Notice tone="warn">결제창을 닫았어요. 담아 둔 상품은 그대로예요. (결제 대기 중이던 재고는 30분 안에 자동으로 풀려요)</Notice>}
        {cart.items.length === 0 ? (
          <CCard>
            <p style={{ margin: '0 0 18px', fontSize: 18 }}>장바구니가 비어 있어요.</p>
            <CButton to="/c/all" color="#FFD66B" size="sm">상품 보러가기</CButton>
          </CCard>
        ) : loading ? <Loading /> : error ? <Notice>{error.message}</Notice> : (
          <div style={{ display: 'grid', gridTemplateColumns: mobile ? 'minmax(0,1fr)' : 'minmax(0,1fr) 320px', gap: 28, alignItems: 'start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {lines.map((l) => (
                <CCard key={l.variantId} pad={16} radius={22}>
                  {l.gone ? (
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <span>판매가 끝난 상품이에요.</span>
                      <CChip onClick={() => cart.remove(l.variantId)} minHeight={40} padding="0 16px" bw={2.5} style={{ fontSize: 14 }}>삭제</CChip>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                      <Link to={`/p/${l.productId}`} style={{ flex: 'none' }}>
                        <CFrame radius={16} pad={3} bw={3} style={{ width: mobile ? 78 : 96 }}>
                          {l.image ? <img src={l.image} alt={l.name} style={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', borderRadius: 12, display: 'block', background: '#EEE' }} />
                            : <div style={{ width: '100%', aspectRatio: '3 / 4', borderRadius: 12, background: 'rgba(59,47,99,.07)' }} />}
                        </CFrame>
                      </Link>
                      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <Link to={`/p/${l.productId}`} style={{ fontWeight: 700, fontSize: 17, lineHeight: 1.4, wordBreak: 'keep-all' }}>{l.name}</Link>
                        <span className="muted" style={{ fontSize: 14 }}>{l.color ? `${l.color} · ` : ''}사이즈 {l.size}</span>
                        <Price price={l.price} listPrice={l.listPrice} discount={l.listPrice > l.price ? Math.round((1 - l.price / l.listPrice) * 100) : 0} size={16} />
                        {l.stock <= 0 ? <span style={{ color: '#D6336C', fontWeight: 700, fontSize: 14 }}>품절이에요. 삭제해 주세요.</span>
                          : l.qty > l.stock ? <span style={{ color: '#D6336C', fontWeight: 700, fontSize: 14 }}>재고가 {l.stock}개뿐이에요. 수량을 줄여 주세요.</span> : null}
                        <div className="row" style={{ justifyContent: 'space-between' }}>
                          <CStepper size={40} fontSize={16} value={l.qty} onDec={() => cart.setQty(l.variantId, l.qty - 1)} decDisabled={l.qty <= 1} onInc={() => cart.setQty(l.variantId, l.qty + 1)} incDisabled={l.qty >= Math.min(20, l.stock)} />
                          <CChip onClick={() => cart.remove(l.variantId)} minHeight={40} padding="0 16px" bw={2.5} style={{ fontSize: 14 }}>삭제</CChip>
                        </div>
                      </div>
                    </div>
                  )}
                </CCard>
              ))}
            </div>
            <div style={{ position: mobile ? 'static' : 'sticky', top: 20 }}>
              <CCard pad={22} bg="#FFF3C4">
                <h2 className="h-jua" style={{ fontSize: 26, marginBottom: 14 }}>결제 금액</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 16 }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}><span>상품 금액</span><b>{won(t.items)}</b></div>
                  <div className="row" style={{ justifyContent: 'space-between' }}><span>배송비</span><b>{t.fee ? won(t.fee) : '무료'}</b></div>
                  {t.fee > 0 && <span className="muted" style={{ fontSize: 13 }}>{won((config.shipping?.freeOver ?? 50000) - t.items)} 더 담으면 무료배송이에요</span>}
                  <hr className="dash-line" />
                  <div className="row" style={{ justifyContent: 'space-between', fontSize: 20 }}><span>합계</span><b>{won(t.total)}</b></div>
                </div>
                {problem && <Notice style={{ marginTop: 14 }}>품절이거나 재고가 부족한 상품이 있어요. 확인해 주세요.</Notice>}
                <div style={{ marginTop: 16 }}>
                  <CButton full color="#FF9EC4" disabled={problem || t.total <= 0} onClick={go}>주문하기</CButton>
                </div>
              </CCard>
            </div>
          </div>
        )}
      </Body>
    </Site>
  );
}

