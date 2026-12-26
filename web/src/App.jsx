import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Category from './pages/Category.jsx';
import Product from './pages/Product.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import { PayMock, OrderComplete, OrderFail } from './pages/PayResult.jsx';
import AuthPage from './pages/Auth.jsx';
import { ForgotPage, ResetPage } from './pages/Password.jsx';
import MyPage from './pages/MyPage.jsx';
import Support from './pages/Support.jsx';
import { Terms, Privacy, Guide } from './pages/Legal.jsx';
import NotFound from './pages/NotFound.jsx';

// 관리자 화면은 손님 화면과 따로 불러옵니다.
const Admin = lazy(() => import('./admin/Admin.jsx'));

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/c/:cat" element={<Category />} />
      <Route path="/p/:id" element={<Product />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/pay/mock/:orderNo" element={<PayMock />} />
      <Route path="/order/complete/:orderNo" element={<OrderComplete />} />
      <Route path="/order/fail" element={<OrderFail />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/signup" element={<AuthPage mode="signup" />} />
      <Route path="/forgot" element={<ForgotPage />} />
      <Route path="/reset" element={<ResetPage />} />
      <Route path="/mypage" element={<MyPage />} />
      <Route path="/support" element={<Support />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/guide" element={<Guide />} />
      <Route path="/admin/*" element={<Suspense fallback={<p style={{ padding: 24 }}>불러오는 중…</p>}><Admin /></Suspense>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
