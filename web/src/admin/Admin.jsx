import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { api } from '../api.js';
import { useGet, useTitle } from '../hooks.js';
import { useAuth, useConfig } from '../store.jsx';
import { Defs } from '../gen/defs.jsx';
import { CloudDivider, SKY, CREAM } from '../parts.jsx';
import Dashboard from './Dashboard.jsx';
import { ProductList, ProductForm } from './Products.jsx';
import StockPage from './Stock.jsx';
import OrdersPage from './Orders.jsx';
import InquiriesPage from './Inquiries.jsx';
import ReviewsPage from './Reviews.jsx';
import SettingsPage from './SettingsPage.jsx';

export default function Admin() {
  useTitle('관리자');
  const { user, loaded } = useAuth();
  const config = useConfig();
  const summary = useGet('/admin/summary', { skip: !user?.isAdmin });
  const [tick, setTick] = useState(0);
  useEffect(() => { if (tick) summary.reload(); }, [tick]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!loaded) return <div className="adm"><Defs /><p style={{ padding: 24 }}>불러오는 중…</p></div>;
  if (!user) {
    return (
      <div className="adm" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Defs />
        <div className="adm-card" style={{ maxWidth: 420 }}>
          <h3>관리자 로그인이 필요해요</h3>
          <p>관리자로 지정된 계정으로 로그인해 주세요.</p>
          <Link className="btn primary" to="/login?next=/admin" style={{ textDecoration: 'none' }}>로그인하러 가기</Link>
        </div>
      </div>
    );
  }
  if (!user.isAdmin) {
    return (
      <div className="adm" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Defs />
        <div className="adm-card" style={{ maxWidth: 480 }}>
          <h3>관리자만 들어올 수 있어요</h3>
          <p>지금 로그인한 계정({user.name})은 관리자가 아니에요. 서버 설정의 <code>ADMIN_USERS</code>에 이 계정을 넣으면 관리자가 돼요.</p>
          <p className="help">내 계정 ID: <code style={{ userSelect: 'all' }}>{user.accountId}</code></p>
          <Link className="btn" to="/" style={{ textDecoration: 'none' }}>홈으로</Link>
        </div>
      </div>
    );
  }

  const s = summary.data;
  const item = (to, text, color, badge, end) => (
    <NavLink to={to} end={end} style={{ '--c': color }}>
      <span className="adm-pill-bg" aria-hidden="true" />
      <span className="adm-pill-tx">{text}</span>
      {badge > 0 && <span className="adm-badge" aria-label={`${badge}건`}>{badge}</span>}
    </NavLink>
  );
  return (
    <div className="adm">
      <Defs />
      <header className="adm-head">
        <svg aria-hidden="true" className="adm-paper"><rect width="100%" height="100%" filter="url(#paper)" /></svg>
        <svg className="adm-deco" aria-hidden="true" viewBox="0 0 1280 200" preserveAspectRatio="xMaxYMid slice">
          <g stroke="#3b2f63" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" filter="url(#crayon)">
            <circle cx="1160" cy="124" r="28" fill="#FFD23F" />
            <use href="#cl" transform="translate(470 6) scale(.55)" fill="#FFFFFF" />
            <use href="#cl" transform="translate(1000 100) scale(.4)" fill="#FFFFFF" />
            <use href="#sp" transform="translate(680 50) scale(.6)" fill="#FF8FB8" />
            <use href="#sp" transform="translate(1000 40) scale(.5)" fill="#FFFFFF" />
          </g>
        </svg>
        <div className="adm-head-in">
          <div className="adm-top">
            <Link to="/admin" className="adm-brand" aria-label="에덴 관리자 홈">
              <svg aria-hidden="true" width="132" height="59" style={{ display: 'block' }}><use href="#eLogo" width="132" height="59" /></svg>
              <span className="adm-brand-tag">관리자</span>
            </Link>
            <Link to="/" className="adm-shoplink">쇼핑몰 보기 →</Link>
          </div>
          <nav className="catnav adm-nav" aria-label="관리자 메뉴">
            {item('/admin', '대시보드', '#FFD66B', 0, true)}
            {item('/admin/products', '상품 관리', '#FF9EC4', 0)}
            {item('/admin/stock', '재고 관리', '#6DBBFF', s?.lowStock?.length || 0)}
            {item('/admin/orders', '주문 관리', '#8EE0A0', s?.newOrders || 0)}
            {item('/admin/inquiries', '문의함', '#FFB347', s?.openInquiries || 0)}
            {item('/admin/reviews', '후기', '#D9B8FF', s?.newReviews || 0)}
            {item('/admin/settings', '설정', '#FFFFFF', 0)}
          </nav>
        </div>
      </header>
      <CloudDivider above={SKY} fill={CREAM} variant="b" />
      <main className="adm-main">
        {config.pgMode === 'mock' && <div className="adm-banner"><b>테스트 결제 모드예요.</b> 가짜 결제창이 열려서 실제 돈은 나가지 않아요. 진짜 결제를 받으려면 서버의 <code>INICIS_MODE</code>를 stage(테스트) → prod(실결제)로 바꿔 주세요. (README 참고)</div>}
        {config.pgMode === 'stage' && <div className="adm-banner"><b>이니시스 테스트 서버에 연결돼 있어요.</b> 실제 결제는 일어나지 않아요.</div>}
        <Routes>
          <Route index element={<Dashboard summary={s} />} />
          <Route path="products" element={<ProductList />} />
          <Route path="products/new" element={<ProductForm />} />
          <Route path="products/:id" element={<ProductForm />} />
          <Route path="stock" element={<StockPage onChange={() => setTick((t) => t + 1)} />} />
          <Route path="orders" element={<OrdersPage onChange={() => setTick((t) => t + 1)} />} />
          <Route path="inquiries" element={<InquiriesPage onChange={() => setTick((t) => t + 1)} />} />
          <Route path="reviews" element={<ReviewsPage onChange={() => setTick((t) => t + 1)} />} />
          <Route path="settings" element={<SettingsPage />} />
        </Routes>
      </main>
    </div>
  );
}
