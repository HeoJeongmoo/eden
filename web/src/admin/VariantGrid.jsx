import { useState } from 'react';
import { AInput } from './fields.jsx';
import { colorsOf, hasColors, sizesOf } from '../variants.js';

export const PRESETS = [['FREE', ['FREE']], ['유아 80~120', ['80', '90', '100', '110', '120']], ['아동 100~140', ['100', '110', '120', '130', '140']], ['신발 mm', ['130', '140', '150', '160', '170', '180']]];
const MAX = 100;

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const split = (text) => text.split(/[,\n，、]/).map((s) => s.trim()).filter(Boolean);

// 이름을 고치는 칸: 입력하는 동안은 임시로 두고, 칸을 벗어날 때 한 번에 반영해요.
function NameInput({ value, label, onCommit, onError }) {
  const [draft, setDraft] = useState(null);
  const shown = draft ?? value;
  const commit = () => {
    if (draft === null) return;
    const next = draft.trim();
    setDraft(null);
    if (next === value) return;
    const err = onCommit(next);
    onError(err || '');
  };
  return (
    <AInput
      type="text"
      aria-label={label}
      value={shown}
      maxLength={20}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
      style={{ minWidth: 84 }}
    />
  );
}

// 색상(줄) × 사이즈(칸) 표로 재고를 입력해요. 색상이 없는 상품은 한 줄짜리 표가 돼요.
export default function VariantGrid({ variants, onChange, editing }) {
  const [colorText, setColorText] = useState('');
  const [sizeText, setSizeText] = useState('');
  const [err, setErr] = useState('');

  const colored = hasColors(variants);
  const colors = colored ? colorsOf(variants) : [''];
  const sizes = sizesOf(variants);
  const find = (color, size) => variants.find((v) => v.color === color && v.size === size);
  const isDefaultFree = variants.length === 1 && variants[0].size === 'FREE' && !variants[0].id && !variants[0].color && Number(variants[0].stock) === 0;
  const blank = (color, size) => ({ id: null, color, size, stock: 0, loadedStock: null });

  const addSizes = (list) => {
    setErr('');
    const base = isDefaultFree && !list.some((s) => same(s, 'FREE')) ? [] : variants;
    const have = sizesOf(base);
    const fresh = list.filter((s, i) => s.length <= 20 && !have.some((h) => same(h, s)) && list.findIndex((t) => same(t, s)) === i);
    if (!fresh.length) return;
    const cols = hasColors(base) ? colorsOf(base) : [''];
    const next = [...base, ...cols.flatMap((c) => fresh.map((s) => blank(c, s)))];
    if (next.length > MAX) { setErr(`옵션은 모두 ${MAX}개까지예요. (색상 수 × 사이즈 수)`); return; }
    onChange(next);
  };

  const addColors = (list) => {
    setErr('');
    const fresh = list.filter((c, i) => c.length <= 20 && !colors.some((h) => h && same(h, c)) && list.findIndex((t) => same(t, c)) === i);
    if (!fresh.length) return;
    if (!colored) {
      // 처음 색상을 넣으면, 지금 입력해 둔 재고가 첫 색상으로 이어져요.
      const [first, ...rest] = fresh;
      const next = [...variants.map((v) => ({ ...v, color: first })), ...rest.flatMap((c) => sizes.map((s) => blank(c, s)))];
      if (next.length > MAX) { setErr(`옵션은 모두 ${MAX}개까지예요. (색상 수 × 사이즈 수)`); return; }
      onChange(next);
      return;
    }
    const next = [...variants, ...fresh.flatMap((c) => sizes.map((s) => blank(c, s)))];
    if (next.length > MAX) { setErr(`옵션은 모두 ${MAX}개까지예요. (색상 수 × 사이즈 수)`); return; }
    onChange(next);
  };

  const removeColor = (color) => {
    const rows = variants.filter((v) => v.color === color);
    if (editing && rows.some((v) => v.id) && !window.confirm(`“${color}” 색상을 지울까요? 저장하면 이 색상의 재고 기록도 같이 사라져요.\n(들어온 주문 기록은 그대로 남아요.)`)) return;
    setErr('');
    if (colors.length <= 1) onChange(variants.map((v) => ({ ...v, color: '' }))); // 마지막 색상이면 색상 없는 상품으로 돌아가요
    else onChange(variants.filter((v) => v.color !== color));
  };

  const removeSize = (size) => {
    const rows = variants.filter((v) => v.size === size);
    if (editing && rows.some((v) => v.id) && !window.confirm(`사이즈 “${size}” 를 지울까요? 저장하면 이 사이즈의 재고 기록도 같이 사라져요.\n(들어온 주문 기록은 그대로 남아요.)`)) return;
    setErr('');
    onChange(variants.filter((v) => v.size !== size));
  };

  const renameColor = (from) => (to) => {
    if (!to) return '색상 이름은 비울 수 없어요. 색상을 없애려면 “지우기”를 눌러 주세요.';
    if (colors.some((c) => c !== from && same(c, to))) return `“${to}” 색상이 이미 있어요.`;
    onChange(variants.map((v) => (v.color === from ? { ...v, color: to } : v)));
    return '';
  };
  const renameSize = (from) => (to) => {
    if (!to) return '사이즈 이름은 비울 수 없어요.';
    if (sizes.some((s) => s !== from && same(s, to))) return `사이즈 “${to}” 가 이미 있어요.`;
    onChange(variants.map((v) => (v.size === from ? { ...v, size: to } : v)));
    return '';
  };

  const setStock = (color, size, value) => {
    const cur = find(color, size);
    if (cur) onChange(variants.map((v) => (v === cur ? { ...v, stock: value } : v)));
    else onChange([...variants, { ...blank(color, size), stock: value }]);
  };

  const total = (color) => sizes.reduce((a, s) => a + (Number(find(color, s)?.stock) || 0), 0);

  return (
    <div>
      <div className="row" style={{ marginBottom: 10 }}>
        <span className="help" style={{ margin: 0 }}>사이즈 빠르게 추가:</span>
        {PRESETS.map(([t, list]) => <button type="button" key={t} onClick={() => addSizes(list)}>{t}</button>)}
      </div>

      <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
        <table style={{ width: 'auto', minWidth: 360 }}>
          <thead>
            <tr>
              <th>{colored ? '색상' : ''}</th>
              {sizes.map((s) => (
                <th key={s} style={{ minWidth: 96 }}>
                  <NameInput value={s} label={`사이즈 ${s} 이름`} onCommit={renameSize(s)} onError={setErr} />
                  <button type="button" className="danger" style={{ marginTop: 6, minHeight: 30, padding: '0 10px', fontSize: 13, whiteSpace: 'nowrap' }} onClick={() => removeSize(s)} disabled={sizes.length <= 1} aria-label={`사이즈 ${s} 지우기`}>지우기</button>
                </th>
              ))}
              <th>합계</th>
              {colored && <th />}
            </tr>
          </thead>
          <tbody>
            {colors.map((c) => (
              <tr key={c || 'none'}>
                <td style={{ minWidth: colored ? 130 : 70 }}>
                  {colored ? <NameInput value={c} label={`색상 ${c} 이름`} onCommit={renameColor(c)} onError={setErr} /> : <b>재고(개)</b>}
                </td>
                {sizes.map((s) => {
                  const v = find(c, s);
                  return (
                    <td key={s}>
                      <AInput type="number" min={0} aria-label={`${c ? `${c} ` : ''}${s} 재고`} placeholder="–" value={v ? v.stock : ''} onChange={(e) => setStock(c, s, e.target.value)} style={{ width: 84 }} />
                    </td>
                  );
                })}
                <td><b>{total(c)}</b></td>
                {colored && <td><button type="button" className="danger" style={{ minHeight: 34, padding: '0 12px', fontSize: 14, whiteSpace: 'nowrap' }} onClick={() => removeColor(c)} aria-label={`색상 ${c} 지우기`}>지우기</button></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {err && <div className="help" role="alert" style={{ color: '#c2255c' }}>{err}</div>}

      <div className="row" style={{ marginTop: 14, alignItems: 'flex-end' }}>
        <div style={{ flex: '1 1 220px', maxWidth: 360 }}>
          <label className="help" style={{ margin: '0 0 4px', display: 'block' }} htmlFor="adm-add-color">색상 추가 (여러 개는 쉼표로)</label>
          <AInput id="adm-add-color" type="text" placeholder="예: 블루, 핑크, 크림" value={colorText} maxLength={200} onChange={(e) => setColorText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addColors(split(colorText)); setColorText(''); } }} />
        </div>
        <button type="button" onClick={() => { addColors(split(colorText)); setColorText(''); }} disabled={!colorText.trim()}>+ 색상 추가</button>
      </div>
      <div className="row" style={{ marginTop: 10, alignItems: 'flex-end' }}>
        <div style={{ flex: '1 1 220px', maxWidth: 360 }}>
          <label className="help" style={{ margin: '0 0 4px', display: 'block' }} htmlFor="adm-add-size">사이즈 추가 (여러 개는 쉼표로)</label>
          <AInput id="adm-add-size" type="text" placeholder="예: 100, 110" value={sizeText} maxLength={200} onChange={(e) => setSizeText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSizes(split(sizeText)); setSizeText(''); } }} />
        </div>
        <button type="button" onClick={() => { addSizes(split(sizeText)); setSizeText(''); }} disabled={!sizeText.trim()}>+ 사이즈 추가</button>
      </div>

      <div className="help">
        색상이 없는 상품은 색상을 추가하지 말고 사이즈만 쓰세요. 사이즈가 없는 상품은 FREE 로 두세요.
        {!colored && ' 처음 색상을 추가하면, 지금 입력한 재고가 그 색상으로 이어져요.'}
        {' '}칸이 “–”이면 그 조합은 팔지 않는 거예요. 0을 적으면 품절로 보여요.
        {' '}손님이 결제를 마치면 고른 색상·사이즈의 재고가 자동으로 줄고, 결제가 취소되면 다시 늘어나요.
        {editing && ' 이 화면에서 재고를 고치는 동안 들어온 주문은 덮어쓰지 않고 차이만큼만 반영돼요.'}
      </div>
    </div>
  );
}
