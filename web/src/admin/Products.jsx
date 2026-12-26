import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, qs } from '../api.js';
import { CAT_LIST, CATS, GENDER_LABEL, won } from '../format.js';
import { useGet } from '../hooks.js';
import { calc, priceFor } from './fee.js';
import { shrinkIfBig } from './shrink.js';
import { AInput, ASelect, ATextarea, Thumb } from './fields.jsx';

export function ProductList() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const { data, loading, error, reload } = useGet(`/admin/products${qs({ q, category: cat })}`);
  const [msg, setMsg] = useState('');
  const del = async (p) => {
    if (!window.confirm(`“${p.name}” 상품을 삭제할까요? 되돌릴 수 없어요.\n(이미 들어온 주문 기록은 그대로 남아요. 잠시 판매를 멈추려면 삭제 대신 ‘판매 중’ 체크를 풀어 주세요.)`)) return;
    try { await api(`/admin/products/${p.id}`, { method: 'DELETE' }); setMsg('삭제했어요.'); reload(); } catch (e) { setMsg(e.message); }
  };
  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <h2 style={{ margin: 0 }}>상품 관리</h2>
        <Link className="btn primary" to="/admin/products/new" style={{ textDecoration: 'none' }}>+ 상품 추가</Link>
      </div>
      <div className="row" style={{ marginBottom: 14 }}>
        <AInput type="search" placeholder="상품명 검색" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 260 }} />
        <ASelect value={cat} onChange={(e) => setCat(e.target.value)} style={{ maxWidth: 160 }}>
          <option value="">전체 카테고리</option>
          {CAT_LIST.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </ASelect>
      </div>
      {msg && <div className="adm-banner ok">{msg}</div>}
      {error && <div className="adm-banner err">{error.message}</div>}
      <div className="adm-tablewrap">
        <table>
          <thead><tr><th style={{ width: 70 }}>사진</th><th>상품명</th><th>분류</th><th>판매가</th><th>재고</th><th>상태</th><th /></tr></thead>
          <tbody>
            {loading && !data && <tr><td colSpan={7}>불러오는 중…</td></tr>}
            {data?.products.length === 0 && <tr><td colSpan={7} style={{ padding: 28, textAlign: 'center' }} className="help">아직 상품이 없어요. 오른쪽 위 ‘+ 상품 추가’로 첫 상품을 올려 보세요.</td></tr>}
            {data?.products.map((p) => (
              <tr key={p.id}>
                <td><Thumb src={p.images[0]} /></td>
                <td><Link to={`/admin/products/${p.id}`}><b>{p.name}</b></Link></td>
                <td>{CATS[p.category]?.label} · {GENDER_LABEL[p.gender]}</td>
                <td>{won(p.price)}</td>
                <td><span className={`tag ${p.totalStock === 0 ? 'bad' : p.totalStock <= 5 ? 'warn' : ''}`}>{p.totalStock}개</span></td>
                <td><span className={`tag ${p.active ? 'ok' : ''}`}>{p.active ? '판매 중' : '숨김'}</span></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <Link className="btn" to={`/admin/products/${p.id}`} style={{ textDecoration: 'none' }}>수정</Link>{' '}
                  <button type="button" className="danger" onClick={() => del(p)}>삭제</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

const EMPTY = { name: '', category: 'outer', gender: 'boy', price: '', listPrice: '', summary: '', detail: '', images: [], detailImages: [], active: true, variants: [{ size: 'FREE', stock: 0, loadedStock: null, id: null }] };
const PRESETS = [['FREE', ['FREE']], ['유아 80~120', ['80', '90', '100', '110', '120']], ['아동 100~140', ['100', '110', '120', '130', '140']], ['신발 mm', ['130', '140', '150', '160', '170', '180']]];

function ImagePicker({ label, urls, onChange, help }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const upload = async (files) => {
    setBusy(true); setErr('');
    const next = [...urls];
    for (const raw of files) {
      try {
        const f = await shrinkIfBig(raw); // 8MB 넘는 큰 사진은 JPG로 줄여서 올려요
        const r = await api('/admin/upload', { method: 'POST', body: f, headers: { 'Content-Type': f.type } });
        next.push(r.url);
      } catch (e) { setErr(`${raw.name}: ${e.message}`); }
    }
    onChange(next);
    setBusy(false);
    if (input.current) input.current.value = '';
  };
  const move = (i, d) => { const n = [...urls]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  return (
    <div className="field">
      <label>{label}</label>
      <div className="imgs">
        {urls.map((u, i) => (
          <div className="im" key={u}>
            <img src={u} alt="" />
            <button type="button" onClick={() => onChange(urls.filter((x) => x !== u))} aria-label="사진 지우기">✕</button>
            <div className="row" style={{ gap: 4, marginTop: 4 }}>
              <button type="button" className="mv" onClick={() => move(i, -1)} disabled={i === 0} aria-label="앞으로">◀</button>
              <button type="button" className="mv" onClick={() => move(i, 1)} disabled={i === urls.length - 1} aria-label="뒤로">▶</button>
            </div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 8 }}>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={(e) => e.target.files?.length && upload([...e.target.files])} />
        <button type="button" disabled={busy} onClick={() => input.current?.click()}>{busy ? '올리는 중…' : '+ 사진 올리기'}</button>
      </div>
      <div className="help">{help}</div>
      {err && <div className="help" style={{ color: '#c2255c' }}>{err}</div>}
    </div>
  );
}

export function ProductForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const editing = !!id;
  const { data, loading, error } = useGet(`/admin/products/${id}`, { skip: !editing });
  const settings = useGet('/admin/settings');
  const [f, setF] = useState(EMPTY);
  const [vat, setVat] = useState(true);
  const [want, setWant] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    const p = data?.product;
    if (!p) return;
    setF({
      name: p.name, category: p.category, gender: p.gender, price: String(p.price), listPrice: p.listPrice ? String(p.listPrice) : '',
      summary: p.summary || '', detail: p.detail || '', images: p.images || [], detailImages: p.detailImages || [], active: p.active,
      variants: p.variants.map((v) => ({ id: v.id, size: v.size, stock: v.stock, loadedStock: v.stock })),
    });
  }, [data]);

  const rate = settings.data?.feeRate ?? 3.5;
  const price = Number(f.price) || 0;
  const c = useMemo(() => calc(price, rate, vat), [price, rate, vat]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const setVar = (i, patch) => setF((x) => ({ ...x, variants: x.variants.map((v, k) => (k === i ? { ...v, ...patch } : v)) }));
  const addSizes = (list) => setF((x) => {
    const have = new Set(x.variants.map((v) => v.size.toLowerCase()));
    const add = list.filter((s) => !have.has(s.toLowerCase())).map((size) => ({ id: null, size, stock: 0, loadedStock: null }));
    const base = x.variants.length === 1 && x.variants[0].size === 'FREE' && !x.variants[0].id && x.variants[0].stock === 0 ? [] : x.variants;
    return { ...x, variants: [...base, ...add] };
  });
  const discount = f.listPrice && Number(f.listPrice) > price && price > 0 ? Math.round((1 - price / Number(f.listPrice)) * 100) : 0;

  const save = async (e) => {
    e.preventDefault(); setMsg(null);
    if (!f.name.trim()) return setMsg({ err: true, t: '상품명을 적어 주세요.' });
    if (price < 100) return setMsg({ err: true, t: '판매가는 100원 이상이어야 해요.' });
    setBusy(true);
    const body = {
      name: f.name, category: f.category, gender: f.gender, price, listPrice: f.listPrice === '' ? null : Number(f.listPrice), summary: f.summary, detail: f.detail,
      images: f.images, detailImages: f.detailImages, active: f.active,
      variants: f.variants.map((v) => ({ id: v.id || undefined, size: v.size, stock: Number(v.stock) || 0, loadedStock: v.loadedStock ?? undefined })),
    };
    try {
      if (editing) { await api(`/admin/products/${id}`, { method: 'PUT', body }); setMsg({ t: '저장했어요.' }); }
      else { const r = await api('/admin/products', { method: 'POST', body }); nav(`/admin/products/${r.id}`, { replace: true }); }
    } catch (e2) { setMsg({ err: true, t: e2.message }); }
    setBusy(false);
  };

  if (editing && loading && !data) return <p>불러오는 중…</p>;
  if (editing && error) return <div className="adm-banner err">{error.message}</div>;

  return (
    <form onSubmit={save}>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <h2 style={{ margin: 0 }}>{editing ? '상품 수정' : '상품 추가'}</h2>
        <div className="row">
          <Link className="btn" to="/admin/products" style={{ textDecoration: 'none' }}>목록으로</Link>
          {editing && <Link className="btn" to={`/p/${id}`} target="_blank" style={{ textDecoration: 'none' }}>쇼핑몰에서 보기</Link>}
          <button type="submit" className="primary" disabled={busy}>{busy ? '저장 중…' : '저장'}</button>
        </div>
      </div>
      {msg && <div className={`adm-banner ${msg.err ? 'err' : 'ok'}`}>{msg.t}</div>}

      <div className="adm-card">
        <h3>기본 정보</h3>
        <div className="field"><label htmlFor="name">상품명</label><AInput id="name" type="text" value={f.name} onChange={set('name')} maxLength={100} required /></div>
        <div className="cols">
          <div className="field"><label htmlFor="cat">카테고리</label>
            <ASelect id="cat" value={f.category} onChange={set('category')}>{CAT_LIST.map((c2) => <option key={c2.key} value={c2.key}>{c2.label}</option>)}</ASelect></div>
          <div className="field"><label htmlFor="gen">남아 / 여아</label>
            <ASelect id="gen" value={f.gender} onChange={set('gender')}><option value="boy">남아</option><option value="girl">여아</option><option value="all">공용 (남아·여아 둘 다 보임)</option></ASelect></div>
        </div>
        <div className="field"><label htmlFor="sum">한 줄 설명 (상품 상세 위쪽에 보여요)</label><AInput id="sum" type="text" value={f.summary} onChange={set('summary')} maxLength={200} /></div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 400 }}><input type="checkbox" checked={f.active} onChange={set('active')} /> 판매 중 (체크를 풀면 쇼핑몰에서 숨겨져요)</label>
      </div>

      <div className="adm-card">
        <h3>가격</h3>
        <div className="cols">
          <div className="field"><label htmlFor="price">판매가 (원)</label><AInput id="price" type="number" min={100} step={100} value={f.price} onChange={set('price')} required />
            <div className="help">손님이 결제하는 금액이에요. PG 수수료는 여기에 더해지지 않아요.</div></div>
          <div className="field"><label htmlFor="lp">정가 (원, 선택)</label><AInput id="lp" type="number" min={0} step={100} value={f.listPrice} onChange={set('listPrice')} />
            <div className="help">판매가보다 크면 할인율이 표시돼요{discount ? ` (지금 ${discount}% 할인)` : ''}.</div></div>
        </div>
        <div className="adm-banner" style={{ marginTop: 6, marginBottom: 0 }}>
          <b>KG이니시스 수수료 계산 (참고용)</b>
          <div style={{ marginTop: 6, lineHeight: 1.9 }}>
            수수료율 <b>{rate}%</b> (<Link to="/admin/settings">설정</Link>에서 계약서 값으로 수정) {vat && <>+ 수수료 부가세 10%</>}<br />
            판매가 {won(price)} − 수수료 {won(c.fee)}{vat ? ` − 부가세 ${won(c.vat)}` : ''} = <b>정산 예정 {won(c.settle)}</b>
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 400, marginTop: 8 }}><input type="checkbox" checked={vat} onChange={(e) => setVat(e.target.checked)} /> 수수료 부가세(10%) 별도로 계산</label>
          <div className="row" style={{ marginTop: 10, gap: 8 }}>
            <label htmlFor="want" style={{ margin: 0 }}>받고 싶은 정산 금액</label>
            <AInput id="want" type="number" min={0} step={100} value={want} onChange={(e) => setWant(e.target.value)} style={{ maxWidth: 140 }} />
            {Number(want) > 0 && <>→ 권장 판매가 <b>{won(priceFor(want, rate, vat))}</b> <button type="button" onClick={() => setF((x) => ({ ...x, price: String(priceFor(want, rate, vat)) }))}>이 가격으로 채우기</button></>}
          </div>
          <div className="help">카드 수수료를 손님에게 따로 청구하는 건 법으로 금지돼 있어요. 그래서 수수료는 이 계산으로 확인만 하고, 판매가에 미리 녹여서 정해요. (법률 자문이 아니에요)</div>
        </div>
      </div>

      <div className="adm-card">
        <h3>사이즈별 재고</h3>
        <div className="row" style={{ marginBottom: 10 }}>
          <span className="help" style={{ margin: 0 }}>빠르게 추가:</span>
          {PRESETS.map(([t, list]) => <button type="button" key={t} onClick={() => addSizes(list)}>{t}</button>)}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="sizes help" style={{ marginTop: 0 }}><span>사이즈 이름</span><span>재고(개)</span><span /></div>
          {f.variants.map((v, i) => (
            <div className="sizes" key={v.id || `n${i}`}>
              <AInput type="text" aria-label="사이즈" value={v.size} onChange={(e) => setVar(i, { size: e.target.value })} maxLength={20} />
              <AInput type="number" aria-label="재고" min={0} value={v.stock} onChange={(e) => setVar(i, { stock: e.target.value })} />
              <button type="button" className="danger" onClick={() => setF((x) => ({ ...x, variants: x.variants.filter((_, k) => k !== i) }))} disabled={f.variants.length <= 1}>지우기</button>
            </div>
          ))}
        </div>
        <button type="button" style={{ marginTop: 10 }} onClick={() => setF((x) => ({ ...x, variants: [...x.variants, { id: null, size: '', stock: 0, loadedStock: null }] }))}>+ 사이즈 추가</button>
        <div className="help">사이즈가 없는 상품은 FREE 로 두세요. 손님이 결제를 마치면 해당 사이즈 재고가 자동으로 줄어요. 결제가 취소되면 다시 늘어나요.{editing && ' 이 화면에서 재고를 고치는 동안 들어온 주문은 덮어쓰지 않고 차이만큼만 반영돼요.'}</div>
      </div>

      <div className="adm-card">
        <h3>사진과 상세 설명</h3>
        <ImagePicker label="대표 사진 (첫 번째 사진이 목록에 나와요)" urls={f.images} onChange={(images) => setF((x) => ({ ...x, images }))} help="JPG·PNG·WEBP·GIF, 한 장당 8MB 이하예요. 8MB가 넘는 사진은 자동으로 JPG로 줄여서 올려요. 세로로 긴 사진(3:4)이 가장 예뻐요." />
        <div className="field">
          <label htmlFor="detail">상세 설명</label>
          <ATextarea id="detail" value={f.detail} onChange={set('detail')} maxLength={20000} placeholder={'소재, 세탁 방법, 사이즈 안내 등을 자유롭게 적어 주세요.\n줄바꿈은 그대로 보여요.'} />
        </div>
        <ImagePicker label="상세 이미지 (설명 아래에 차례로 이어서 보여요)" urls={f.detailImages} onChange={(detailImages) => setF((x) => ({ ...x, detailImages }))} help="상세 페이지용 긴 이미지나 사이즈표 이미지를 올리세요. 8MB가 넘으면 자동으로 JPG로 줄여서 올려요." />
      </div>
      <div className="row"><button type="submit" className="primary" disabled={busy}>{busy ? '저장 중…' : '저장'}</button>{msg && <span className={msg.err ? '' : ''} style={{ color: msg.err ? '#b91c1c' : '#14532d' }}>{msg.t}</span>}</div>
    </form>
  );
}
