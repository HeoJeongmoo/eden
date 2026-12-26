import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useGet } from '../hooks.js';
import { calc } from './fee.js';
import { won } from '../format.js';
import { AInput } from './fields.jsx';

const SHOP_FIELDS = [
  ['name', '상호명', '에덴 (EDEN)'], ['ceo', '대표자', ''], ['bizNo', '사업자등록번호', '000-00-00000'],
  ['mailOrderNo', '통신판매업 신고번호', '제0000-지역-0000호'], ['address', '사업장 주소', ''],
  ['privacyOfficer', '개인정보보호책임자', ''], ['email', '대표 이메일', ''], ['phone', '고객센터 전화', ''], ['hours', '운영 시간', '평일 10:00 ~ 17:00 (점심 12:00 ~ 13:00)'],
];

export default function SettingsPage() {
  const { data, error, reload } = useGet('/admin/settings');
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    if (!data) return;
    setF({ feeRate: String(data.feeRate), shippingFee: String(data.shippingFee), freeShippingOver: String(data.freeShippingOver), shop: { ...data.shop } });
  }, [data]);
  if (error) return <div className="adm-banner err">{error.message}</div>;
  if (!f) return <p>불러오는 중…</p>;

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const setShop = (k) => (e) => setF((x) => ({ ...x, shop: { ...x.shop, [k]: e.target.value } }));
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      await api('/admin/settings', { method: 'PUT', body: { feeRate: Number(f.feeRate), shippingFee: Number(f.shippingFee), freeShippingOver: Number(f.freeShippingOver), shop: f.shop } });
      setMsg({ t: '저장했어요.' }); reload();
    } catch (e2) { setMsg({ err: true, t: e2.message }); }
    setBusy(false);
  };
  const ex = calc(10000, f.feeRate, true);

  return (
    <form onSubmit={save}>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 26 }}>
        <h2 style={{ margin: 0 }}>설정</h2>
        <button type="submit" className="primary" disabled={busy}>{busy ? '저장 중…' : '저장'}</button>
      </div>
      {msg && <div className={`adm-banner ${msg.err ? 'err' : 'ok'}`}>{msg.t}</div>}

      <div className="adm-card">
        <h3>결제 수수료 (참고용 계산)</h3>
        <div className="field" style={{ maxWidth: 260 }}>
          <label htmlFor="fee">KG이니시스 수수료율 (%)</label>
          <AInput id="fee" type="number" min={0} max={30} step={0.01} value={f.feeRate} onChange={set('feeRate')} />
        </div>
        <div className="help">이니시스와 맺은 계약서의 수수료율을 넣어 주세요. 상품 추가 화면의 ‘정산 예정 금액’ 계산에만 쓰이고, 손님 결제금액에는 영향이 없어요. 예: 10,000원 판매 → 수수료 {won(ex.fee)} + 부가세 {won(ex.vat)} → 정산 {won(ex.settle)}.</div>
      </div>

      <div className="adm-card">
        <h3>배송비</h3>
        <div className="cols">
          <div className="field"><label htmlFor="sf">기본 배송비 (원)</label><AInput id="sf" type="number" min={0} step={100} value={f.shippingFee} onChange={set('shippingFee')} /></div>
          <div className="field"><label htmlFor="fo">이 금액 이상 구매하면 무료배송 (원)</label><AInput id="fo" type="number" min={0} step={1000} value={f.freeShippingOver} onChange={set('freeShippingOver')} />
            <div className="help">0 이면 항상 배송비를 받아요.</div></div>
        </div>
      </div>

      <div className="adm-card">
        <h3>사업자 정보 (쇼핑몰 맨 아래와 약관에 보여요)</h3>
        <div className="cols">
          {SHOP_FIELDS.map(([k, label, ph]) => (
            <div className="field" key={k} style={k === 'address' || k === 'hours' ? { gridColumn: '1 / -1' } : undefined}>
              <label htmlFor={`s-${k}`}>{label}</label>
              <AInput id={`s-${k}`} type="text" className={k !== 'name' && data.shopSample && f.shop[k] === data.shopSample[k] ? 'sample' : undefined} value={f.shop[k] || ''} onChange={setShop(k)} placeholder={ph} />
            </div>
          ))}
        </div>
        <div className="help">노랗게 칠해진 칸은 <b>샘플 값</b>이에요. 진짜 정보로 바꿔서 저장해 주세요.</div>
        <div className="help">전자상거래법에 따라 쇼핑몰에는 상호, 대표자, 사업자등록번호, 통신판매업 신고번호, 주소, 연락처를 보여줘야 해요.</div>
      </div>
      <button type="submit" className="primary" disabled={busy}>{busy ? '저장 중…' : '저장'}</button>
    </form>
  );
}
