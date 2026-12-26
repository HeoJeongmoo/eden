// 크래파스 느낌의 공용 화면 조각 (버튼·입력칸·상자·알림)
import { Link } from 'react-router-dom';

export const NAVY = '#3b2f63';

export function CButton({ to, href, onClick, color = '#FF9EC4', textColor = NAVY, children, full, disabled, type = 'button', size = 'md', target, rel, style, ...rest }) {
  const small = size === 'sm';
  const base = {
    position: 'relative', display: full ? 'flex' : 'inline-flex', width: full ? '100%' : undefined, boxSizing: 'border-box',
    alignItems: 'center', justifyContent: 'center', minHeight: small ? 44 : 56, padding: small ? '0 20px' : '0 28px', border: 0,
    background: 'transparent', cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: "'Jua',sans-serif", fontSize: small ? 17 : 22,
    color: textColor, opacity: disabled ? 0.55 : 1, textAlign: 'center', ...style,
  };
  const inner = (
    <>
      <span aria-hidden="true" style={{ position: 'absolute', inset: small ? '2px 0' : 0, background: color, border: `${small ? 3 : 4}px solid ${NAVY}`, borderRadius: 999, filter: 'url(#crayon)' }} />
      <span style={{ position: 'relative' }}>{children}</span>
    </>
  );
  if (to && !disabled) return <Link to={to} style={base} {...rest}>{inner}</Link>;
  if (href && !disabled) return <a href={href} target={target} rel={rel} style={base} {...rest}>{inner}</a>;
  return <button type={type} onClick={onClick} disabled={disabled} style={base} {...rest}>{inner}</button>;
}

export function CField({ label, id, as = 'input', hint, children, style, wrapStyle, ...props }) {
  const Tag = as;
  const extra = as === 'textarea' ? { minHeight: 140, resize: 'vertical', lineHeight: 1.6 } : {};
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, ...wrapStyle }}>
      {label && <label htmlFor={id} style={{ fontSize: 15, fontWeight: 700, color: NAVY }}>{label}</label>}
      <div style={{ position: 'relative' }}>
        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: '#FFFBEF', border: `3px solid ${NAVY}`, borderRadius: 16, filter: 'url(#crayonS)' }} />
        <Tag id={id} {...props} style={{ position: 'relative', display: 'block', width: '100%', boxSizing: 'border-box', minHeight: 52, padding: '12px 16px', border: 0, background: 'transparent', fontSize: 16, color: NAVY, ...extra, ...style }}>{children}</Tag>
      </div>
      {hint && <span className="muted" style={{ fontSize: 13, lineHeight: 1.5 }}>{hint}</span>}
    </div>
  );
}

export function CCard({ children, pad = 28, radius = 28, bg = '#FFFFFF', bw = 4, border = NAVY, soft = false, style, innerStyle }) {
  return (
    <div style={{ position: 'relative', ...style }}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: bg, border: `${bw}px solid ${border}`, borderRadius: radius, filter: soft ? 'url(#crayonS)' : 'url(#crayon)' }} />
      <div style={{ position: 'relative', padding: pad, boxSizing: 'border-box', ...innerStyle }}>{children}</div>
    </div>
  );
}

export function Pill({ color = '#FFD66B', children, style }) {
  return (
    <span style={{ position: 'relative', display: 'inline-block', padding: '2px 12px', fontSize: 13, fontWeight: 700, lineHeight: 1.6, ...style }}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: color, border: `2.5px solid ${NAVY}`, borderRadius: 999, filter: 'url(#crayonS)' }} />
      <span style={{ position: 'relative' }}>{children}</span>
    </span>
  );
}

export function Notice({ children, tone = 'error', style }) {
  const t = tone === 'error' ? { b: '#D6336C', bg: '#FFE9F0', c: '#8a1c3f' } : tone === 'ok' ? { b: '#2f9e5b', bg: '#E4F7EC', c: '#14532d' } : { b: '#e0a100', bg: '#FFF4D6', c: '#6b4e00' };
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} style={{ position: 'relative', color: t.c, padding: '10px 14px', fontSize: 15, fontWeight: 500, lineHeight: 1.6, ...style }}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: t.bg, border: `3px solid ${t.b}`, borderRadius: 14, filter: 'url(#crayonS)' }} />
      <div style={{ position: 'relative' }}>{children}</div>
    </div>
  );
}

// 고르는 버튼(성별·사이즈·탭): 켜지면 색이 차올라요
export function CChip({ on, color = '#FFD66B', radius = 999, bw = 3, minHeight = 44, padding = '0 20px', disabled, children, style, ...rest }) {
  return (
    <button type="button" aria-pressed={on === undefined ? undefined : on} disabled={disabled} {...rest}
      style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', minHeight, padding, border: 0, background: 'transparent', cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: NAVY, opacity: disabled ? 0.5 : 1, ...style }}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: '2px 0', background: on ? color : '#FFFFFF', border: `${bw}px solid ${NAVY}`, borderRadius: radius, filter: 'url(#crayonS)' }} />
      <span style={{ position: 'relative' }}>{children}</span>
    </button>
  );
}

// 수량 − 숫자 +
export function CStepper({ value, onDec, onInc, decDisabled, incDisabled, size = 44, fontSize = 17, live }) {
  const btn = (dis) => ({ position: 'relative', width: size, height: size, border: 0, background: 'transparent', fontSize: 22, fontWeight: 700, color: NAVY, cursor: dis ? 'not-allowed' : 'pointer', opacity: dis ? 0.35 : 1, padding: 0, fontFamily: 'inherit' });
  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', padding: '2px 0' }}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: '#FFFFFF', border: `3px solid ${NAVY}`, borderRadius: 16, filter: 'url(#crayonS)' }} />
      <button type="button" aria-label="수량 줄이기" onClick={onDec} disabled={decDisabled} style={btn(decDisabled)}>−</button>
      <span aria-live={live ? 'polite' : undefined} style={{ position: 'relative', minWidth: size - 6, textAlign: 'center', fontWeight: 700, fontSize }}>{value}</span>
      <button type="button" aria-label="수량 늘리기" onClick={onInc} disabled={incDisabled} style={btn(incDisabled)}>+</button>
    </div>
  );
}

// 드롭다운 (손으로 그린 테두리 + 화살표)
export function CSelect({ children, style, wrapStyle, ...props }) {
  return (
    <span style={{ position: 'relative', display: 'inline-block', ...wrapStyle }}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: '#FFFFFF', border: `3px solid ${NAVY}`, borderRadius: 14, filter: 'url(#crayonS)' }} />
      <select {...props} style={{ position: 'relative', appearance: 'none', WebkitAppearance: 'none', minHeight: 44, boxSizing: 'border-box', padding: '0 38px 0 14px', border: 0, background: 'transparent', fontSize: 15, fontWeight: 500, color: NAVY, cursor: 'pointer', ...style }}>{children}</select>
      <svg aria-hidden="true" width="14" height="9" viewBox="0 0 14 9" style={{ position: 'absolute', right: 14, top: '50%', marginTop: -4, pointerEvents: 'none' }}><path d="M1.5 1.5 7 7l5.5-5.5" fill="none" stroke={NAVY} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </span>
  );
}

// 사진 액자: 사진은 그대로, 테두리만 크래파스로
export function CFrame({ children, radius = 24, pad = 6, bw = 4, border = NAVY, bg = '#FFFFFF', style }) {
  return (
    <div style={{ position: 'relative', ...style }}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: bg, border: `${bw}px solid ${border}`, borderRadius: radius, filter: 'url(#crayon)' }} />
      <div style={{ position: 'relative', padding: pad, borderRadius: radius, overflow: 'hidden' }}>{children}</div>
    </div>
  );
}

export const Loading = ({ children = '불러오는 중이에요…' }) => <p className="muted" style={{ margin: '24px 0', fontSize: 16 }}>{children}</p>;

export function PageTitle({ children, sub }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {sub && <span style={{ fontFamily: "'Gaegu',sans-serif", fontWeight: 700, fontSize: 24, color: NAVY }}>{sub}</span>}
      <h2 className="h-jua" style={{ fontSize: 36, lineHeight: 1.25 }}>{children}</h2>
    </div>
  );
}

export function Price({ price, listPrice, discount, size = 17 }) {
  const w = (n) => `${Number(n).toLocaleString('ko-KR')}원`;
  return (
    <span style={{ fontSize: size, fontWeight: 500, lineHeight: 1.5, color: NAVY }}>
      {discount > 0 && <span style={{ color: '#D6336C', fontWeight: 700 }}>{discount}% </span>}
      {w(price)}{' '}
      {discount > 0 && listPrice > 0 && <s style={{ fontSize: Math.max(13, size - 3), color: '#5a5280' }}>{w(listPrice)}</s>}
    </span>
  );
}
