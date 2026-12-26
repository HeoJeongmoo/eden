// PG(KG이니시스) 수수료 — 관리자 '계산 참고용'입니다. 손님이 보는 가격에는 더해지지 않아요.
export const VAT = 0.1;

export function calc(price, ratePct, withVat = true) {
  const p = Number(price) || 0;
  const fee = Math.round(p * (Number(ratePct) || 0) / 100);
  const vat = withVat ? Math.round(fee * VAT) : 0;
  return { fee, vat, settle: p - fee - vat };
}

// 정산받고 싶은 금액 → 이 금액을 받으려면 얼마에 팔아야 하는지 (100원 단위 올림)
export function priceFor(settle, ratePct, withVat = true) {
  const s = Number(settle) || 0;
  const eff = ((Number(ratePct) || 0) / 100) * (withVat ? 1 + VAT : 1);
  if (s <= 0 || eff >= 1) return 0;
  return Math.ceil(s / (1 - eff) / 100) * 100;
}
