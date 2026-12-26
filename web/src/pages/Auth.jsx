import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Site, THEME } from '../Chrome.jsx';
import { SKY } from '../parts.jsx';
import * as D from '../gen/desktop.jsx';
import * as M from '../gen/mobile.jsx';
import { api } from '../api.js';
import { useIsMobile, useTitle } from '../hooks.js';
import { useAuth, useConfig } from '../store.jsx';
import { CButton, CField, Notice, NAVY } from '../ui.jsx';

export const safeNext = (n) => (typeof n === 'string' && /^\/(?!\/)[^\\\r\n]*$/.test(n) ? n : '/');

// 로그인·가입·비밀번호 찾기 화면이 같이 쓰는 틀
export function AuthShell({ title, titleColor, children }) {
  const mobile = useIsMobile();
  const Frame = mobile ? M.MPageSectionFrame : D.DPageSectionFrame;
  return (
    <Site kind="page" title={title} titleColor={titleColor} footerAbove={SKY}>
      <Frame theme={THEME}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>{children}</div>
      </Frame>
    </Site>
  );
}

export function AuthHead({ kicker, h, sub }) {
  const mobile = useIsMobile();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
      <span style={{ fontFamily: "'Gaegu',sans-serif", fontWeight: 700, fontSize: 26, lineHeight: 1.2, color: NAVY }}>{kicker}</span>
      <h2 style={{ margin: 0, fontFamily: "'Jua',sans-serif", fontWeight: 400, fontSize: mobile ? 30 : 36, lineHeight: 1.25, color: NAVY }}>{h}</h2>
      {sub && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.6, color: '#5a5280' }}>{sub}</p>}
    </div>
  );
}

// 비밀번호 보기 켜고 끄기 체크박스
export function ShowPw({ show, setShow }) {
  return (
    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 32, fontSize: 14, color: '#5a5280', cursor: 'pointer', alignSelf: 'flex-start' }}>
      <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
      비밀번호 보기
    </label>
  );
}

export const ID_HINT = '영문 소문자로 시작, 영문·숫자 4~20자';
export const PW_HINT = '8자 이상, 영문과 숫자를 함께 써 주세요';
const idProps = { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false };

// 아이디/비밀번호 로그인 · 회원가입 폼
function LocalForm({ login, onDone }) {
  const [f, setF] = useState({ loginId: '', email: '', name: '', password: '', password2: '', agree: false });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setErr(''); setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })); };
  const type = show ? 'text' : 'password';

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!login) {
      if (f.password !== f.password2) return setErr('비밀번호가 서로 달라요. 다시 확인해 주세요.');
      if (!f.agree) return setErr('이용약관과 개인정보 처리방침에 동의해 주세요.');
    }
    setBusy(true);
    try {
      await api(login ? '/auth/login' : '/auth/signup', {
        method: 'POST',
        body: login
          ? { loginId: f.loginId, password: f.password }
          : { loginId: f.loginId, email: f.email, name: f.name, password: f.password, agree: f.agree },
      });
      await onDone();
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {err && <Notice>{err}</Notice>}
      <CField id="loginId" label="아이디" value={f.loginId} onChange={set('loginId')} autoComplete="username" maxLength={20} hint={login ? undefined : ID_HINT} {...idProps} />
      {!login && (
        <>
          <CField id="email" label="이메일" type="email" value={f.email} onChange={set('email')} autoComplete="email" maxLength={100} inputMode="email" hint="비밀번호를 잊었을 때 재설정 메일을 보내는 주소예요. 정확히 써 주세요." {...idProps} />
          <CField id="name" label="이름" value={f.name} onChange={set('name')} autoComplete="name" maxLength={30} />
        </>
      )}
      <CField id="password" label="비밀번호" type={type} value={f.password} onChange={set('password')} autoComplete={login ? 'current-password' : 'new-password'} maxLength={64} hint={login ? undefined : PW_HINT} {...idProps} />
      {!login && <CField id="password2" label="비밀번호 확인" type={type} value={f.password2} onChange={set('password2')} autoComplete="new-password" maxLength={64} {...idProps} />}
      <ShowPw show={show} setShow={setShow} />
      {!login && (
        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 14, lineHeight: 1.6, color: NAVY, cursor: 'pointer' }}>
          <input type="checkbox" checked={f.agree} onChange={set('agree')} style={{ marginTop: 0 }} />
          <span>
            <Link to="/terms" target="_blank" style={{ textDecoration: 'underline' }}>이용약관</Link>과 <Link to="/privacy" target="_blank" style={{ textDecoration: 'underline' }}>개인정보 처리방침</Link>에 동의해요. (필수)
          </span>
        </label>
      )}
      <CButton full type="submit" color="#FFD66B" disabled={busy}>{login ? '로그인' : '가입하기'}</CButton>
      {login && (
        <div style={{ textAlign: 'center' }}>
          <Link to="/forgot" style={{ fontSize: 15, textDecoration: 'underline', color: NAVY }}>비밀번호를 잊으셨나요?</Link>
        </div>
      )}
    </form>
  );
}

export default function AuthPage({ mode }) {
  const login = mode === 'login';
  const title = login ? '로그인' : '회원가입';
  useTitle(title);
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const next = safeNext(sp.get('next') || '/');
  const { user, refreshMe, logout } = useAuth();
  const config = useConfig();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const pv = config.providers || {};
  const titleColor = login ? '#FF9EC4' : '#6DBBFF';

  const go = (provider) => window.location.assign(`/api/auth/${provider}?next=${encodeURIComponent(next)}`);
  const dev = async (as) => {
    setBusy(true); setErr('');
    try { await api('/auth/dev', { method: 'POST', body: { as } }); await refreshMe(); nav(next); } catch (e) { setErr(e.message); setBusy(false); }
  };
  const social = (provider, bg, fg, text) => (
    <CButton key={provider} full color={bg} textColor={fg} disabled={!pv[provider] || busy} onClick={() => go(provider)}>
      {text}{!pv[provider] ? ' (준비 중)' : ''}
    </CButton>
  );
  const done = async () => { await refreshMe(); nav(next, { replace: true }); };

  if (user) {
    return (
      <AuthShell title={title} titleColor={titleColor}>
        <AuthHead kicker="영원한 쉼" h={`${user.name}님, 반가워요`} sub="이제 마이페이지에서 주문 내역을 볼 수 있어요." />
        <CButton full to={next} color="#FFD66B">쇼핑하러 가기</CButton>
        <CButton full to="/mypage" color="#FFFFFF">마이페이지</CButton>
        {user.isAdmin && <CButton full to="/admin" color="#8EE0A0">관리자 모드</CButton>}
        <CButton size="sm" color="#FFFFFF" onClick={logout} style={{ alignSelf: 'center' }}>로그아웃</CButton>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={title} titleColor={titleColor}>
      <AuthHead
        kicker={login ? '다시 만나서 반가워요!' : '처음 오셨나요?'}
        h={title}
        sub={login ? '아이디로 로그인하거나 소셜 계정으로 시작하세요' : '아이디를 만들어 가입하거나, 소셜 계정으로 로그인하면 자동으로 가입돼요'}
      />
      {(sp.get('error') || err) && <Notice>{sp.get('error') || err}</Notice>}
      <LocalForm key={mode} login={login} onDone={done} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 14, color: '#5a5280' }}>
        <span aria-hidden="true" style={{ flex: 1, borderTop: '3px dotted rgba(59,47,99,.35)' }} />
        또는 소셜 계정으로
        <span aria-hidden="true" style={{ flex: 1, borderTop: '3px dotted rgba(59,47,99,.35)' }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {social('kakao', '#FEE500', '#191919', '카카오로 시작하기')}
        {social('google', '#FFFFFF', NAVY, '구글로 계속하기')}
      </div>
      {pv.dev && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 14, borderTop: '3px dotted rgba(59,47,99,.35)' }}>
          <span style={{ fontSize: 13, color: '#5a5280', lineHeight: 1.6 }}>개발용 테스트 로그인이에요. (이 컴퓨터에서만 보여요)</span>
          <div className="row" style={{ gap: 10 }}>
            <CButton size="sm" color="#FFF3C4" disabled={busy} onClick={() => dev('user')}>테스트 손님</CButton>
            <CButton size="sm" color="#8EE0A0" disabled={busy} onClick={() => dev('admin')}>테스트 관리자</CButton>
          </div>
        </div>
      )}
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7, color: '#5a5280', textAlign: 'center' }}>
        소셜 계정으로 시작하면 <Link to="/terms" style={{ textDecoration: 'underline' }}>이용약관</Link>과 <Link to="/privacy" style={{ textDecoration: 'underline' }}>개인정보 처리방침</Link>에 동의한 것으로 봐요.
      </p>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap', fontFamily: "'Gaegu',sans-serif", fontWeight: 700, fontSize: 22, color: NAVY }}>
        {login ? '아직 회원이 아니신가요?' : '이미 회원이신가요?'}
        <Link to={login ? '/signup' : '/login'} style={{ textDecoration: 'underline' }}>{login ? '회원가입' : '로그인'}</Link>
      </div>
    </AuthShell>
  );
}
