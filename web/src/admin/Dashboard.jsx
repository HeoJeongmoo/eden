import { Link } from 'react-router-dom';
import { won } from '../format.js';
import { useGet } from '../hooks.js';
import { optionText } from '../variants.js';

export default function Dashboard({ summary: s }) {
  const settings = useGet('/admin/settings');
  const shop = settings.data?.shop;
  const LABEL = { ceo: '대표자', bizNo: '사업자등록번호', mailOrderNo: '통신판매업 신고번호', address: '주소', privacyOfficer: '개인정보보호책임자', email: '이메일', phone: '고객센터 번호', hours: '운영 시간' };
  const missing = shop ? Object.keys(LABEL).filter((k) => !(shop[k] || '').trim()).map((k) => LABEL[k]) : [];
  const sample = (settings.data?.sampleKeys || []).map((k) => LABEL[k]).filter(Boolean);
  return (
    <>
      <h2>대시보드</h2>
      {sample.length > 0 && (
        <div className="adm-banner">
          <b>쇼핑몰 맨 아래(푸터)에 샘플 정보가 보이고 있어요.</b> 진짜 정보로 바꾸기 전에는 오픈하면 안 돼요: {sample.join(', ')}. <Link to="/admin/settings">설정에서 바꾸기</Link>
        </div>
      )}
      {missing.length > 0 && (
        <div className="adm-banner err">
          사업자 정보가 비어 있어요: {missing.join(', ')}. 쇼핑몰 맨 아래(푸터)에 보여야 하는 정보예요. <Link to="/admin/settings">설정에서 입력하기</Link>
        </div>
      )}
      {!s ? <p>불러오는 중…</p> : (
        <>
          <div className="adm-grid">
            <div className="adm-stat"><span>새 주문 (결제 완료, 처리 전)</span><b>{s.newOrders}건</b><Link to="/admin/orders?status=paid">보러가기 →</Link></div>
            <div className="adm-stat"><span>답변 대기 문의</span><b>{s.openInquiries}건</b><Link to="/admin/inquiries">보러가기 →</Link></div>
            <div className="adm-stat"><span>답글 없는 새 후기 (최근 2주)</span><b>{s.newReviews}건</b><Link to="/admin/reviews?f=unreplied">보러가기 →</Link></div>
            <div className="adm-stat"><span>오늘 결제 (결제 건수)</span><b>{won(s.today.total)}</b><span>{s.today.count}건</span></div>
          </div>
          <div className="adm-card">
            <h3>재고가 2개 이하인 옵션</h3>
            {s.lowStock.length === 0 ? <p className="help">재고가 부족한 옵션이 없어요.</p> : (
              <table>
                <thead><tr><th>상품</th><th>옵션</th><th>남은 재고</th></tr></thead>
                <tbody>
                  {s.lowStock.map((r) => (
                    <tr key={r.variantId}>
                      <td><Link to={`/admin/products/${r.productId}`}>{r.name}</Link></td><td>{optionText(r)}</td>
                      <td><span className={`tag ${r.stock === 0 ? 'bad' : 'warn'}`}>{r.stock === 0 ? '품절' : `${r.stock}개`}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
      <div className="adm-card">
        <h3>처음이라면 이 순서로 해 보세요</h3>
        <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}>
          <li><Link to="/admin/settings">설정</Link>에서 사업자 정보와 배송비를 입력해요.</li>
          <li><Link to="/admin/products/new">상품 추가</Link>에서 사진, 가격, 색상·사이즈별 재고를 넣어요.</li>
          <li>쇼핑몰에서 테스트 주문을 해 보고, 재고가 줄어드는지 <Link to="/admin/stock">재고 관리</Link>에서 확인해요.</li>
        </ol>
      </div>
    </>
  );
}
