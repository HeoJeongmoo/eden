// 옵션(색상 × 사이즈) 도우미. 손님 화면과 관리자 화면이 같이 써요.
// 옵션 한 줄 = { id, color, size, stock }. 색상이 없는 상품은 color 가 빈 문자열이에요.

export const hasColors = (variants = []) => variants.some((v) => v.color);

// 처음 나온 순서대로 겹치지 않게 모읍니다.
export const uniq = (list) => [...new Set(list)];

export const colorsOf = (variants = []) => (hasColors(variants) ? uniq(variants.map((v) => v.color)) : []);
export const sizesOf = (variants = []) => uniq(variants.map((v) => v.size));

// "블루 / 110" 처럼 사람이 읽는 이름. 색상이 없으면 사이즈만.
export const optionText = (o) => [o?.color, o?.size].filter(Boolean).join(' / ');

// 한 색상 안에서 하나라도 재고가 있으면 true
export const colorInStock = (variants, color) => variants.some((v) => v.color === color && v.stock > 0);
