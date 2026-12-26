export const won = (n) => `${Number(n || 0).toLocaleString('ko-KR')}원`;

// 카테고리 (순서 = 메뉴 순서)
export const CATS = {
  outer: { key: 'outer', label: '아우터', color: '#FFD66B', split: true },
  top: { key: 'top', label: '상의', color: '#FF9EC4', split: true },
  bottom: { key: 'bottom', label: '하의', color: '#6DBBFF', split: true },
  shoes: { key: 'shoes', label: '신발', color: '#8EE0A0', split: false },
  acc: { key: 'acc', label: '악세사리', color: '#FFB347', split: false },
};
export const CAT_LIST = Object.values(CATS);
export const GENDER_LABEL = { boy: '남아', girl: '여아', all: '공용' };

export const ORDER_STATUS = {
  pending: '결제 대기',
  paid: '결제 완료',
  preparing: '배송 준비중',
  shipping: '배송중',
  delivered: '배송 완료',
  cancelled: '취소',
  failed: '결제 실패',
  expired: '시간 만료',
};

export const dateKR = (s) => {
  if (!s) return '';
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const labelOf = (p) => `${CATS[p.category]?.label || ''} · ${GENDER_LABEL[p.gender] || ''}`;
