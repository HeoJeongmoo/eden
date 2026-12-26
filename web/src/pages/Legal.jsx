import { Site, Body } from '../Chrome.jsx';
import { useIsMobile, useTitle } from '../hooks.js';
import { useAuth, useConfig } from '../store.jsx';
import { CCard, Notice } from '../ui.jsx';
import { won } from '../format.js';

// 이용약관 · 개인정보처리방침 · 이용안내 — 일반적인 쇼핑몰 표준 문구를 바탕으로 한 '견본'입니다.
// 실제 운영 전에 사업장 상황에 맞게 반드시 검토·수정하세요. (README 참고)
function Doc({ title, color, children }) {
  useTitle(title);
  const mobile = useIsMobile();
  const { user } = useAuth();
  return (
    <Site kind="page" title={title} titleColor={color} titleSize={mobile ? '34px' : '64px'}>
      <Body>
        {user?.isAdmin && <Notice tone="warn"><b>관리자에게만 보이는 안내:</b> 이 문서는 일반적인 견본 문구예요. 실제 운영 전에 사업장 상황에 맞게 고쳐 주세요. (src/pages/Legal.jsx)</Notice>}
        <CCard pad={mobile ? 20 : 36}>
          <div style={{ fontSize: 15, lineHeight: 1.9 }} className="legal">{children}</div>
        </CCard>
      </Body>
    </Site>
  );
}
const H = ({ children }) => <h3 style={{ margin: '28px 0 8px', fontSize: 18 }}>{children}</h3>;
const P = ({ children }) => <p style={{ margin: '0 0 8px' }}>{children}</p>;
const UL = ({ children }) => <ul style={{ margin: '0 0 8px', paddingLeft: 22 }}>{children}</ul>;

export function Terms() {
  const { shop = {} } = useConfig();
  const name = shop.name || '에덴(EDEN)';
  return (
    <Doc title="이용약관" color="#FFD66B">
      <H>제1조 (목적)</H>
      <P>이 약관은 {name}(이하 “회사”)가 운영하는 온라인 쇼핑몰에서 제공하는 서비스를 이용함에 있어 회사와 이용자의 권리·의무 및 책임사항을 규정함을 목적으로 합니다.</P>
      <H>제2조 (회원가입과 이용)</H>
      <P>이용자는 아이디·이메일·비밀번호를 입력해 가입하거나, 카카오 또는 구글 계정으로 로그인하여 회원으로 가입할 수 있습니다. 회사는 이용자가 타인의 정보를 도용하거나 허위로 가입한 경우 이용을 제한할 수 있습니다.</P>
      <H>제3조 (주문과 결제)</H>
      <UL>
        <li>이용자는 상품 상세 화면에서 사이즈와 수량을 선택해 주문할 수 있으며, 결제는 KG이니시스 결제창을 통해 이루어집니다.</li>
        <li>재고가 부족하거나 판매가 종료된 상품은 주문이 제한될 수 있습니다.</li>
        <li>결제를 시작하면 주문 상품의 재고를 일정 시간(30분) 동안 확보하며, 시간 안에 결제가 완료되지 않으면 주문은 자동으로 취소됩니다.</li>
      </UL>
      <H>제4조 (배송)</H>
      <P>배송비는 주문 화면에 표시된 금액을 따르며, 일정 금액 이상 구매 시 무료입니다. 배송 기간은 결제 완료 후 영업일 기준으로 안내합니다.</P>
      <H>제5조 (청약철회 및 교환·반품)</H>
      <UL>
        <li>이용자는 상품을 받은 날부터 7일 이내에 청약철회(반품)를 요청할 수 있습니다. 다만 상품이 이용자의 책임 있는 사유로 멸실·훼손되었거나 사용으로 가치가 현저히 감소한 경우에는 제한될 수 있습니다.</li>
        <li>상품에 하자가 있거나 표시·광고 내용과 다른 경우 배송비는 회사가 부담합니다. 단순 변심의 경우 왕복 배송비는 이용자가 부담합니다.</li>
        <li>교환·반품·환불은 고객센터 1:1 문의로 접수해 주세요.</li>
      </UL>
      <H>제6조 (책임의 제한)</H>
      <P>회사는 천재지변, 결제대행사 장애 등 회사가 통제할 수 없는 사유로 서비스를 제공하지 못한 경우 책임이 면제될 수 있습니다.</P>
      <H>제7조 (분쟁 해결)</H>
      <P>서비스 이용과 관련한 분쟁은 관련 법령과 상관례에 따라 해결하며, 소송이 필요한 경우 민사소송법상의 관할 법원에 제기합니다.</P>
      <P>시행일: 서비스 시작일</P>
    </Doc>
  );
}

export function Privacy() {
  const { shop = {} } = useConfig();
  const name = shop.name || '에덴(EDEN)';
  return (
    <Doc title="개인정보처리방침" color="#FF9EC4">
      <P>{name}(이하 “회사”)는 이용자의 개인정보를 소중히 다루며 「개인정보 보호법」 등 관련 법령을 지킵니다.</P>
      <H>1. 수집하는 개인정보</H>
      <UL>
        <li>회원가입: 아이디, 이메일, 이름, 비밀번호 (비밀번호는 복원할 수 없게 암호화해 저장합니다)</li>
        <li>소셜 로그인: 이름(닉네임), 이메일(제공 시), 로그인 계정 식별값</li>
        <li>주문·배송: 받는 분 이름, 연락처, 배송 주소, 배송 메모</li>
        <li>결제: 결제 수단, 결제 승인 정보 (카드번호 등 결제정보는 결제대행사가 처리하며 회사는 저장하지 않습니다)</li>
        <li>서비스 이용 과정에서 자동으로 생성되는 접속 정보(쿠키 등)</li>
      </UL>
      <H>2. 이용 목적</H>
      <P>회원 식별, 주문 접수와 배송, 결제·환불 처리, 고객 문의 응대, 부정 이용 방지에 사용합니다.</P>
      <H>3. 보유 및 이용 기간</H>
      <UL>
        <li>계약 또는 청약철회 기록, 대금 결제 및 재화 공급 기록: 5년</li>
        <li>소비자 불만 또는 분쟁 처리 기록: 3년</li>
        <li>그 밖에 회원 탈퇴 요청 시 지체 없이 파기하되, 법령상 보관 의무가 있는 정보는 그 기간 동안 보관합니다.</li>
      </UL>
      <H>4. 처리 위탁 및 제3자 제공</H>
      <UL>
        <li>결제 처리: KG이니시스</li>
        <li>상품 배송: 택배사 (이름, 연락처, 주소를 배송 목적으로만 전달)</li>
        <li>소셜 로그인: 카카오, 구글</li>
        <li>비밀번호 재설정 안내 메일 발송: 메일 서비스 제공사 (SMTP)</li>
      </UL>
      <H>5. 이용자의 권리</H>
      <P>이용자는 언제든지 자신의 개인정보를 열람·정정·삭제하거나 처리 정지를 요청할 수 있으며, 고객센터로 요청하시면 지체 없이 조치합니다.</P>
      <H>6. 개인정보 보호책임자</H>
      <P>{shop.privacyOfficer ? `${shop.privacyOfficer}` : '(관리자 설정에서 입력)'}{shop.email ? ` · ${shop.email}` : ''}</P>
    </Doc>
  );
}

export function Guide() {
  const config = useConfig();
  const fee = config.shipping?.fee ?? 2500;
  const free = config.shipping?.freeOver ?? 50000;
  return (
    <Doc title="이용안내" color="#6DBBFF">
      <H>배송</H>
      <UL>
        <li>배송비 {won(fee)}, {won(free)} 이상 구매하면 무료배송이에요.</li>
        <li>결제가 끝난 주문은 순서대로 준비해서 보내드려요. 송장번호가 나오면 마이페이지에서 확인할 수 있어요.</li>
      </UL>
      <H>교환 · 반품</H>
      <UL>
        <li>받은 날부터 7일 안에 1:1 문의로 알려 주세요.</li>
        <li>입어보거나 세탁한 옷, 택을 제거한 옷은 교환·반품이 어려울 수 있어요.</li>
        <li>상품에 문제가 있거나 다른 상품이 온 경우 배송비는 에덴이 부담해요.</li>
      </UL>
      <H>사이즈</H>
      <UL>
        <li>상품 상세에서 사이즈를 고를 수 있어요. 재고가 없는 사이즈는 선택할 수 없어요.</li>
        <li>사이즈가 고민되면 ‘이 상품 문의하기’로 편하게 물어봐 주세요.</li>
      </UL>
      <H>결제</H>
      <UL>
        <li>신용·체크카드와 계좌이체를 지원해요. 결제는 KG이니시스 결제창에서 안전하게 진행돼요.</li>
        <li>결제를 시작하면 재고를 30분 동안 잡아 둬요. 그 안에 결제하지 않으면 주문이 자동으로 취소돼요.</li>
      </UL>
    </Doc>
  );
}
