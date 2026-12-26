import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { CATS } from '../format.js';
import { useGet } from '../hooks.js';
import { AInput } from './fields.jsx';
import { optionText } from '../variants.js';

export default function StockPage({ onChange }) {
  const [q, setQ] = useState('');
  const { data, loading, error, reload } = useGet(`/admin/stock?q=${encodeURIComponent(q)}`);
  const [draft, setDraft] = useState({});
  const [msg, setMsg] = useState(null);
  const [only, setOnly] = useState(false);

  const call = async (variantId, body) => {
    setMsg(null);
    try { await api(`/admin/variants/${variantId}`, { method: 'PUT', body }); setDraft((d) => { const n = { ...d }; delete n[variantId]; return n; }); reload(); onChange?.(); }
    catch (e) { setMsg(e.message); }
  };
  const rows = (data?.rows || []).filter((r) => !only || r.stock <= 2);
  const byProduct = [];
  for (const r of rows) {
    const last = byProduct[byProduct.length - 1];
    if (last && last.productId === r.productId) last.rows.push(r); else byProduct.push({ productId: r.productId, name: r.name, category: r.category, active: r.active, image: r.image, rows: [r] });
  }
  return (
    <>
      <h2>재고 관리</h2>
      <p className="help" style={{ marginTop: -8 }}>숫자를 고치고 ‘저장’을 누르거나, +1 / −1 버튼으로 바로 조절해요. 손님이 결제를 마치면 자동으로 줄어요.</p>
      <div className="row" style={{ marginBottom: 14 }}>
        <AInput type="search" placeholder="상품명 검색" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 260 }} />
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 400, margin: 0 }}><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> 재고 2개 이하만 보기</label>
      </div>
      {msg && <div className="adm-banner err">{msg}</div>}
      {error && <div className="adm-banner err">{error.message}</div>}
      {loading && !data && <p>불러오는 중…</p>}
      {data && byProduct.length === 0 && <div className="adm-card"><p className="help">보여줄 상품이 없어요.</p></div>}
      {byProduct.map((p) => (
        <div className="adm-card" key={p.productId} style={{ padding: 0, overflow: 'hidden' }}>
          <div className="row" style={{ padding: '12px 16px', background: '#E4F3FF', borderBottom: '2px dotted rgba(59,47,99,.3)' }}>
            {p.image ? <img className="thumb" src={p.image} alt="" style={{ width: 40, height: 40 }} /> : <div className="thumb" style={{ width: 40, height: 40 }} />}
            <Link to={`/admin/products/${p.productId}`}><b>{p.name}</b></Link>
            <span className="tag">{CATS[p.category]?.label}</span>
            {!p.active && <span className="tag">숨김</span>}
          </div>
          <table>
            <tbody>
              {p.rows.map((r) => {
                const d = draft[r.variantId];
                const dirty = d !== undefined && Number(d) !== r.stock;
                return (
                  <tr key={r.variantId}>
                    <td style={{ width: 150 }}><b>{optionText(r)}</b></td>
                    <td style={{ width: 100 }}>
                      <span className={`tag ${r.stock === 0 ? 'bad' : r.stock <= 2 ? 'warn' : 'ok'}`}>{r.stock === 0 ? '품절' : `${r.stock}개`}</span>
                    </td>
                    <td>
                      <div className="row" style={{ gap: 6 }}>
                        <button type="button" onClick={() => call(r.variantId, { delta: -1 })} disabled={r.stock <= 0}>−1</button>
                        <button type="button" onClick={() => call(r.variantId, { delta: 1 })}>+1</button>
                        <button type="button" onClick={() => call(r.variantId, { delta: 10 })}>+10</button>
                        <AInput type="number" min={0} aria-label={`${p.name} ${optionText(r)} 재고`} value={d ?? r.stock} onChange={(e) => setDraft((x) => ({ ...x, [r.variantId]: e.target.value }))} style={{ width: 90 }} />
                        <button type="button" className={dirty ? 'primary' : ''} disabled={!dirty} onClick={() => call(r.variantId, { stock: Number(d) })}>저장</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
