import { Site, Body } from '../Chrome.jsx';
import { useTitle } from '../hooks.js';
import { CButton } from '../ui.jsx';

export default function NotFound() {
  useTitle('페이지를 찾을 수 없어요');
  return (
    <Site kind="page" title="404" titleColor="#FFB347" titleSize="84px">
      <Body narrow>
        <p style={{ margin: 0, fontSize: 18 }}>찾는 페이지가 없어요. 주소를 다시 확인해 주세요.</p>
        <div><CButton to="/" color="#FFD66B" size="sm">홈으로</CButton></div>
      </Body>
    </Site>
  );
}
