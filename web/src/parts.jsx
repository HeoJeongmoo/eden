// 디자인 부품 중 데이터에 따라 바뀌는 조각들
import { useId } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useIsMobile } from './hooks.js';

export function CartBadge({ count }) {
  if (!count) return null;
  return (
    <span aria-hidden="true" style={{ position: 'absolute', top: 2, right: 0, minWidth: 20, height: 20, padding: '0 4px', boxSizing: 'border-box', fontFamily: "'Noto Sans KR',sans-serif", fontSize: 12, fontWeight: 700, lineHeight: '20px', textAlign: 'center', color: '#3b2f63', isolation: 'isolate' }}>
      <span style={{ position: 'absolute', inset: 0, zIndex: -1, border: '2px solid #3b2f63', borderRadius: 999, background: '#FFD66B', filter: 'url(#crayonS)' }} />
      {count > 99 ? '99+' : count}
    </span>
  );
}

// 푸터의 사업자 정보 — 관리자 '설정'에 적은 값만 보여줍니다.
export function FooterInfoRows({ shop = {} }) {
  const row = (items) => {
    const f = items.filter(([, v]) => v);
    if (!f.length) return null;
    return (
      <p style={{ margin: 0 }}>
        {f.map(([k, v], i) => (
          <span key={k}>
            {i > 0 && <>&nbsp;·&nbsp; </>}
            <b>{k}</b> {v}
          </span>
        ))}
      </p>
    );
  };
  return (
    <>
      {row([['상호명', shop.name], ['대표자', shop.ceo]])}
      {row([['사업자등록번호', shop.bizNo], ['통신판매업신고', shop.mailOrderNo]])}
      {row([['주소', shop.address]])}
      {row([['개인정보보호책임자', shop.privacyOfficer], ['이메일', shop.email]])}
      <p style={{ margin: '14px 0 0', fontSize: 13, lineHeight: 1.7 }}>
        고객님이 주문하신 상품은 에덴에서 직접 판매하고 배송합니다. 상품 정보와 거래에 관한 문의는 고객센터로 연락해 주세요.
      </p>
    </>
  );
}

// 쇼핑 가이드 옆 그림 (크래파스 느낌의 맨투맨과 바지)
export function GuideArt() {
  return (
    <svg aria-hidden="true" viewBox="0 0 248 300" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', left: '8.667%', top: '6.842%', width: '82.667%', height: '78.947%', background: '#FFF3C4' }}>
      <g stroke="#3b2f63" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" filter="url(#crayonS)">
        <path d="M80 44 Q104 62 128 44 L158 56 L196 112 L170 128 L160 108 L160 164 L72 164 L72 108 L62 128 L36 112 L74 56 Z" fill="#FF9EC4" transform="translate(6 -4)" />
        <path d="M86 40 Q110 58 134 40" fill="none" transform="translate(6 -4)" />
        <path d="M78 176 L170 176 L178 268 L138 268 L124 206 L110 268 L70 268 Z" fill="#6DBBFF" />
        <path d="M124 176 L124 206" fill="none" />
        <path d="M96 208 C86 198 90 190 98 192 C103 193 105 197 106 199 C107 197 110 193 115 192 C123 190 126 198 116 208 L106 218 Z" fill="#FFD66B" transform="translate(-10 4) scale(.9)" />
      </g>
      <g filter="url(#crayonS)" stroke="#3b2f63" strokeWidth="3" strokeLinejoin="round">
        <use href="#sp" transform="translate(30 40) scale(.7)" fill="#FFFFFF" />
        <use href="#sp" transform="translate(214 250) scale(.8)" fill="#FF8FB8" />
        <use href="#sp" transform="translate(34 226) scale(.5)" fill="#FFD23F" />
      </g>
    </svg>
  );
}

// ───────────────────────────────────────────────────────────
// 구름 웨이브 구분선: 섹션이 바뀌기 전에 위 섹션 색 위로 구름이 몽글몽글 솟아올라요.
//   above = 위 섹션 [배경색, 질감]   fill = 아래 섹션 [배경색, 질감]
//   질감: 'paper'(하늘/연하늘 섹션) · 'grainTan'(크림 섹션) · null
export const CREAM = ['#FFFBEF', null];
export const CREAM_T = ['#FFFBEF', 'grainTan'];
export const SKY = ['#C9E9FF', 'paper'];
export const PALE = ['#E4F3FF', 'paper'];

const BUMPS = {
  a: [[46, 92], [62, 124], [38, 76], [54, 108], [42, 84], [60, 120], [36, 72], [50, 100]],
  b: [[54, 108], [36, 72], [60, 120], [44, 88], [56, 112], [38, 76], [50, 100], [42, 84]],
  c: [[40, 80], [58, 116], [48, 96], [34, 68], [62, 124], [44, 88], [52, 104], [38, 76]],
};
const FROM = -400;
const TO = 2000;
const BASE = 66;
function wave(variant) {
  const seq = BUMPS[variant] || BUMPS.a;
  let d = `M${FROM} ${BASE}`;
  let x = FROM;
  for (let i = 0; x < TO; i++) {
    const [r, w] = seq[i % seq.length];
    d += ` a${r} ${r} 0 0 1 ${w} 0`;
    x += w;
  }
  return { top: d, fill: `${d} V112 H${FROM} Z` };
}
const WAVES = { a: wave('a'), b: wave('b'), c: wave('c') };
const GRAIN_OPACITY = { paper: 0.6, grainTan: 0.5 };

export function CloudDivider({ above = CREAM, fill = SKY, variant = 'a', height }) {
  const mobile = useIsMobile();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const h = height || (mobile ? 58 : 84);
  const w = WAVES[variant] || WAVES.a;
  const [aboveBg, aboveGrain] = above;
  const [fillBg, fillGrain] = fill;
  return (
    <div aria-hidden="true" style={{ position: 'relative', height: h, marginBottom: -1, background: aboveBg, pointerEvents: 'none', zIndex: 1 }}>
      {aboveGrain && (
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: GRAIN_OPACITY[aboveGrain] }}>
          <rect width="100%" height="100%" filter={`url(#${aboveGrain})`} />
        </svg>
      )}
      <svg viewBox={`${FROM} 0 ${TO - FROM} 100`} preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: h, display: 'block', overflow: 'hidden' }}>
        <defs><clipPath id={`cd${uid}`}><path d={w.fill} /></clipPath></defs>
        <path d={w.fill} fill={fillBg} filter="url(#wobble)" />
        {fillGrain && <rect x={FROM} y="0" width={TO - FROM} height="112" opacity={GRAIN_OPACITY[fillGrain]} clipPath={`url(#cd${uid})`} filter={`url(#${fillGrain})`} />}
        <path d={w.top} fill="none" stroke="#3b2f63" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" filter="url(#crayon)" />
      </svg>
    </div>
  );
}

// 남아/여아 BEST 카테고리 알약 버튼 (크래파스 질감)
const BEST_ITEMS = [['all', '전체'], ['outer', '아우터'], ['top', '상의'], ['bottom', '하의'], ['shoes', '신발']];
export function BestPills({ label, value, onChange, mobile }) {
  const color = label.includes('여아') ? '#FF9EC4' : '#6DBBFF';
  return (
    <nav aria-label={label} style={{ display: 'flex', flexWrap: 'wrap', gap: mobile ? 4 : 6 }}>
      {BEST_ITEMS.map(([k, t]) => {
        const on = value === k;
        return (
          <button type="button" key={k} onClick={() => onChange(k)} aria-pressed={on}
            style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: mobile ? '0 14px' : '0 20px', border: 0, background: 'transparent', cursor: 'pointer', fontFamily: "'Jua',sans-serif", fontSize: mobile ? 15 : 18, color: '#3b2f63', appearance: 'none' }}>
            <span aria-hidden="true" style={{ position: 'absolute', inset: '2px 0', background: on ? color : '#FFFFFF', border: '3px solid #3b2f63', borderRadius: 999, filter: 'url(#crayonS)', transform: on ? 'rotate(-1.5deg)' : undefined }} />
            <span style={{ position: 'relative' }}>{t}</span>
          </button>
        );
      })}
    </nav>
  );
}

// 랭킹이 비어 있을 때 (아직 팔린 상품이 없을 때)
export function RankEmpty() {
  return (
    <div style={{ position: 'relative', width: 'min(100%, 560px)', margin: '0 auto' }}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: '#FFFFFF', border: '4px dashed #3b2f63', borderRadius: 28, filter: 'url(#crayon)' }} />
      <div style={{ position: 'relative', padding: '30px 28px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
        <svg aria-hidden="true" viewBox="-26 -26 52 52" width="40" height="40" style={{ overflow: 'visible' }}>
          <g stroke="#3b2f63" strokeWidth="3" strokeLinejoin="round" filter="url(#crayonS)"><use href="#sp" transform="scale(1.1)" fill="#FFD23F" /></g>
        </svg>
        <span style={{ fontFamily: "'Jua',sans-serif", fontSize: 24, color: '#3b2f63' }}>랭킹을 채울 준비 중이에요</span>
        <span style={{ fontSize: 15, lineHeight: 1.7, color: '#5a5280' }}>첫 주문이 들어오면, 한 달 동안 가장 많이 팔린 상품 TOP 5가 여기에 자동으로 나타나요.</span>
      </div>
    </div>
  );
}

// 로고: 누르면 홈으로 (이미 홈이면 맨 위로 부드럽게)
export function LogoLink({ children, ...rest }) {
  const { pathname } = useLocation();
  return (
    <Link to="/" {...rest} onClick={() => { if (pathname === '/') window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
      {children}
    </Link>
  );
}
