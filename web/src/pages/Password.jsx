// 비밀번호 찾기(/forgot) · 새 비밀번호 정하기(/reset)
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api.js';
import { useTitle } from '../hooks.js';
import { useConfig } from '../store.jsx';
import { CButton, CField, Notice, NAVY } from '../ui.jsx';
import { AuthHead, AuthShell, PW_HINT, ShowPw } from './Auth.jsx';

const link = { textDecoration: 'underline', color: NAVY, fontSize: 15 };

export function ForgotPage() {
  useTitle('비밀번호 찾기');
  const mail = useConfig().providers?.mail;
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try { await api('/auth/forgot', { method: 'POST', body: { email } }); setSent(true); }
    catch (e2) { setErr(e2.message); }
    setBusy(false);
  };

  return (
    <AuthShell title="비밀번호 찾기" titleColor="#FFD66B">
      <AuthHead kicker="걱정 마세요" h="비밀번호 찾기" sub="가입할 때 쓴 이메일을 알려 주시면 새 비밀번호를 정하는 링크를 보내 드려요." />
      {mail === 'off' && <Notice tone="warn">메일 발송 설정이 아직 안 됐어요. 고객센터로 문의해 주세요.</Notice>}
      {mail === 'log' && <Notice tone="warn">개발 모드예요. 메일은 실제로 가지 않고, 링크가 서버 로그(<code>docker compose logs api</code>)에 찍혀요.</Notice>}
      {sent ? (
        <>
          <Notice tone="ok">입력하신 이메일로 가입된 계정이 있다면 안내 메일을 보냈어요. 메일이 안 보이면 스팸함도 확인해 주세요. 링크는 60분 동안 쓸 수 있어요.</Notice>
          <CButton full to="/login" color="#FFD66B">로그인으로 가기</CButton>
        </>
      ) : (
        <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {err && <Notice>{err}</Notice>}
          <CField id="email" label="이메일" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" maxLength={100} autoCapitalize="none" spellCheck={false} />
          <CButton full type="submit" color="#FFD66B" disabled={busy || mail === 'off' || !email.trim()}>재설정 메일 보내기</CButton>
          <div style={{ textAlign: 'center' }}><Link to="/login" style={link}>로그인으로 돌아가기</Link></div>
        </form>
      )}
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7, color: '#5a5280', textAlign: 'center' }}>
        구글·카카오로 가입하셨다면 비밀번호가 없어요. 로그인 화면에서 해당 버튼을 눌러 주세요.
      </p>
    </AuthShell>
  );
}

export function ResetPage() {
  useTitle('새 비밀번호 정하기');
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.replace(/^#/, '')).get('token') || '';
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const type = show ? 'text' : 'password';

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (pw !== pw2) return setErr('비밀번호가 서로 달라요. 다시 확인해 주세요.');
    setBusy(true);
    try { await api('/auth/reset', { method: 'POST', body: { token, password: pw } }); setDone(true); }
    catch (e2) { setErr(e2.message); }
    setBusy(false);
  };

  return (
    <AuthShell title="새 비밀번호" titleColor="#FFD66B">
      <AuthHead kicker="거의 다 왔어요" h="새 비밀번호 정하기" />
      {done ? (
        <>
          <Notice tone="ok">비밀번호를 바꿨어요. 새 비밀번호로 로그인해 주세요. (다른 기기의 로그인은 모두 풀렸어요)</Notice>
          <CButton full to="/login" color="#FFD66B">로그인하러 가기</CButton>
        </>
      ) : !token ? (
        <>
          <Notice>링크가 올바르지 않아요. 메일의 링크를 그대로 눌러 주시거나, 비밀번호 찾기를 다시 해 주세요.</Notice>
          <CButton full to="/forgot" color="#FFD66B">비밀번호 찾기</CButton>
        </>
      ) : (
        <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {err && <Notice>{err}</Notice>}
          <CField id="pw" label="새 비밀번호" type={type} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" maxLength={64} hint={PW_HINT} />
          <CField id="pw2" label="새 비밀번호 확인" type={type} value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" maxLength={64} />
          <ShowPw show={show} setShow={setShow} />
          <CButton full type="submit" color="#FFD66B" disabled={busy}>비밀번호 바꾸기</CButton>
          <div style={{ textAlign: 'center' }}><Link to="/forgot" style={link}>링크가 안 되나요? 다시 받기</Link></div>
        </form>
      )}
    </AuthShell>
  );
}
