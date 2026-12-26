// 모든 손님 화면의 틀: 하늘색 히어로(머리) + 본문 + 푸터
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Defs } from './gen/defs.jsx';
import * as D from './gen/desktop.jsx';
import * as M from './gen/mobile.jsx';
import { useAuth, useCart, useConfig } from './store.jsx';
import { useIsMobile } from './hooks.js';
import { CATS, won } from './format.js';
import { CButton, CField, NAVY } from './ui.jsx';
import { CloudDivider, CREAM, CREAM_T, SKY, PALE } from './parts.jsx';

export const THEME = { heroBg: '#C9E9FF', sunFill: '#FFD23F', paleBg: '#E4F3FF' };

function useScrollEffects() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
}

function SearchSheet({ onClose }) {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  useEffect(() => {
    const on = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [onClose]);
  const go = (e) => {
    e.preventDefault();
    const v = q.trim();
    if (!v) return;
    onClose();
    nav(`/c/all?q=${encodeURIComponent(v)}`);
  };
  return (
    <div className="sheet-back" role="dialog" aria-modal="true" aria-label="상품 검색" onClick={onClose}>
      <form onSubmit={go} onClick={(e) => e.stopPropagation()} style={{ position: 'relative', isolation: 'isolate', width: 'min(100%, 560px)', padding: 20, display: 'flex', flexDirection: 'column', gap: 14, marginTop: 24, boxSizing: 'border-box' }}>
        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1, background: '#FFFBEF', border: `4px solid ${NAVY}`, borderRadius: 28, filter: 'url(#crayon)' }} />
        <CField id="q" label="어떤 옷을 찾으세요?" placeholder="예: 후리스, 팬츠" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <CButton size="sm" color="#FFFFFF" onClick={onClose}>닫기</CButton>
          <CButton size="sm" type="submit" color="#FFD66B">검색</CButton>
        </div>
      </form>
    </div>
  );
}

function MenuSheet({ onClose, member, isAdmin, logout }) {
  const item = (to, text) => (
    <Link to={to} onClick={onClose} style={{ display: 'flex', alignItems: 'center', minHeight: 48, fontSize: 18, fontWeight: 700 }}>{text}</Link>
  );
  return (
    <div className="sheet-back" role="dialog" aria-modal="true" aria-label="메뉴" onClick={onClose}>
      <nav onClick={(e) => e.stopPropagation()} style={{ position: 'relative', isolation: 'isolate', width: 'min(100%, 420px)', padding: '18px 22px', marginTop: 24, display: 'flex', flexDirection: 'column', boxSizing: 'border-box' }}>
        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: -1, background: '#FFFBEF', border: `4px solid ${NAVY}`, borderRadius: 28, filter: 'url(#crayon)' }} />
        {member ? item('/mypage', '마이페이지') : item('/login', '로그인')}
        {!member && item('/signup', '회원가입')}
        {item('/support', '고객센터 · 1:1 문의')}
        {item('/guide', '이용안내')}
        {item('/terms', '이용약관')}
        {item('/privacy', '개인정보처리방침')}
        {isAdmin && item('/admin', '관리자 모드')}
        {member && (
          <button type="button" onClick={() => { onClose(); logout(); }} style={{ textAlign: 'left', minHeight: 48, border: 0, background: 'transparent', fontSize: 18, fontWeight: 700, color: NAVY, cursor: 'pointer', padding: 0 }}>로그아웃</button>
        )}
        <CButton size="sm" color="#FFFFFF" onClick={onClose} style={{ marginTop: 10 }}>닫기</CButton>
      </nav>
    </div>
  );
}

// kind: 'home' | 'cat' | 'page'
export function Site({ kind = 'page', title = '', titleColor = '#FF9EC4', titleSize, cat, footerAbove, children }) {
  useScrollEffects();
  const mobile = useIsMobile();
  const nav = useNavigate();
  const { user, logout } = useAuth();
  const cart = useCart();
  const config = useConfig();
  const [search, setSearch] = useState(false);
  const [menu, setMenu] = useState(false);

  const shop = config.shop || {};
  const guide = useMemo(() => ({
    ship: `${won(config.shipping?.freeOver ?? 50000)} 이상 구매하면 무료배송이에요`,
    refund: '받은 날부터 7일 안에 1:1 문의로 알려 주세요',
    size: '상세 페이지에서 사이즈를 확인해 주세요',
  }), [config.shipping]);

  const p = {
    theme: THEME, guest: !user, member: !!user, isAdmin: !!user?.isAdmin, logout, cart: cart.count,
    onSearch: () => setSearch(true), onCart: () => nav('/cart'), onMenu: () => setMenu(true),
    shop, kakaoUrl: config.kakaoChannelUrl || '', mailto: shop.email ? `mailto:${shop.email}` : '',
    cat, title, titleColor, titleSize, guide,
  };

  const S = mobile ? M : D;
  const pre = mobile ? 'M' : 'D';
  const Scenery = S[kind === 'home' ? `${pre}HomeScenery` : kind === 'cat' ? `${pre}CatScenery` : `${pre}PageScenery`];
  const Hero = S[kind === 'home' ? `${pre}HomeHero` : kind === 'cat' ? `${pre}CatHero` : `${pre}PageHero`];
  const Footer = S[`${pre}Footer`];
  // 히어로는 아래 구름 웨이브에 눌리지 않게 여유 있게 잡아요
  const minHeight = kind === 'home' ? (mobile ? 740 : 800) : kind === 'cat' ? (mobile ? (cat?.split ? 440 : 380) : (cat?.split ? 620 : 530)) : (mobile ? 290 : 350);

  return (
    <div style={{ background: '#FFFBEF', fontFamily: "'Gaegu',sans-serif", color: NAVY }}>
      <Defs />
      <header
        id={kind === 'home' ? (mobile ? 'top' : 'hero') : undefined}
        className={kind === 'home' ? (mobile ? 'home-hero-m' : 'home-hero') : undefined}
        style={{ position: kind === 'home' ? undefined : 'relative', overflow: 'hidden', background: THEME.heroBg, minHeight, display: 'flex', flexDirection: 'column' }}
      >
        <Scenery {...p} />
        {mobile ? (
          <>
            <M.MAuth {...p} />
            <M.MBar {...p} />
            <M.MNav {...p} />
          </>
        ) : (
          <>
            <D.DAuth {...p} />
            <D.DNav {...p} />
          </>
        )}
        <Hero {...p} />
      </header>
      {children}
      <CloudDivider above={footerAbove || (kind === 'home' ? CREAM_T : kind === 'cat' ? (cat?.split ? PALE : CREAM_T) : CREAM)} fill={SKY} variant="c" />
      <Footer {...p} />
      {search && <SearchSheet onClose={() => setSearch(false)} />}
      {menu && <MenuSheet onClose={() => setMenu(false)} member={!!user} isAdmin={!!user?.isAdmin} logout={logout} />}
    </div>
  );
}

// 안쪽 페이지 본문 (크림색 바탕)
export function Body({ children, narrow, above = SKY }) {
  return (
    <>
      <CloudDivider above={above} fill={CREAM} variant="a" />
      <main className="page-body">
        <div className="page-inner" style={narrow ? { maxWidth: 640 } : undefined}>{children}</div>
      </main>
    </>
  );
}

export { CATS };
