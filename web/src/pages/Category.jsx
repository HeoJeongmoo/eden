import { useParams, useSearchParams, Link } from 'react-router-dom';
import { Site, Body } from '../Chrome.jsx';
import * as D from '../gen/desktop.jsx';
import * as M from '../gen/mobile.jsx';
import { THEME } from '../Chrome.jsx';
import { ProductCard, cardsOf, EmptyNote } from '../ProductCard.jsx';
import { CATS } from '../format.js';
import { useGet, useIsMobile, useTitle } from '../hooks.js';
import { CChip, CSelect, Loading } from '../ui.jsx';
import { qs } from '../api.js';
import { CloudDivider, CREAM_T, PALE } from '../parts.jsx';

export default function Category() {
  const { cat: key } = useParams();
  if (key === 'all') return <AllProducts />;
  const cat = CATS[key];
  if (!cat) return <AllProducts notFound />;
  return <CategoryPage cat={cat} />;
}

function CategoryPage({ cat }) {
  useTitle(cat.label);
  const mobile = useIsMobile();
  const boy = useGet(`/products?category=${cat.key}&gender=boy`, { skip: !cat.split });
  const girl = useGet(`/products?category=${cat.key}&gender=girl`, { skip: !cat.split });
  const all = useGet(`/products?category=${cat.key}`, { skip: cat.split });
  const slots = {
    boy: boy.data ? cardsOf(boy.data.products, { mobile, kind: 'new' }) : null,
    girl: girl.data ? cardsOf(girl.data.products, { mobile, kind: 'new' }) : null,
    all: all.data ? cardsOf(all.data.products, { mobile, kind: 'new' }) : null,
  };
  const S = mobile ? M : D;
  const pre = mobile ? 'M' : 'D';
  const p = { theme: THEME, slots, cat, title: '전체 상품' };
  const SecBoy = S[`${pre}SecBoy`]; const SecGirl = S[`${pre}SecGirl`]; const SecAll = S[`${pre}SecAll`];
  return (
    <Site kind="cat" cat={cat} key={cat.key}>
      {cat.split ? (
        <>
          <SecBoy {...p} />
          <CloudDivider above={CREAM_T} fill={PALE} variant="b" />
          <SecGirl {...p} />
        </>
      ) : (
        <SecAll {...p} />
      )}
    </Site>
  );
}

const SORTS = [['new', '최신순'], ['best', '인기순'], ['priceAsc', '낮은 가격순'], ['priceDesc', '높은 가격순']];

function AllProducts({ notFound }) {
  const [sp, setSp] = useSearchParams();
  const gender = sp.get('gender') || '';
  const sort = sp.get('sort') || 'new';
  const q = sp.get('q') || '';
  const mobile = useIsMobile();
  const title = q ? '검색 결과' : '전체 상품';
  useTitle(title);
  const { data, loading, error } = useGet(`/products${qs({ gender, sort, q, limit: 60 })}`);
  const set = (k, v) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }); };
  return (
    <Site kind="page" title={title} titleColor="#FFD66B" titleSize={mobile ? undefined : '84px'}>
      <Body>
        {notFound && <p className="muted">없는 카테고리예요. 전체 상품을 보여드릴게요.</p>}
        {q && <p style={{ margin: 0, fontSize: 18 }}><b>“{q}”</b> 검색 결과 {data ? `${data.products.length}개` : ''}</p>}
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row" style={{ gap: 8 }} role="group" aria-label="성별">
            {[['', '전체'], ['boy', '남아'], ['girl', '여아']].map(([v, t]) => (
              <CChip key={t} on={gender === v} onClick={() => set('gender', v)} minHeight={44} padding="0 18px">{t}</CChip>
            ))}
          </div>
          <label className="row" style={{ gap: 8, fontSize: 15, fontWeight: 700 }}>
            정렬
            <CSelect value={sort} onChange={(e) => set('sort', e.target.value)}>
              {SORTS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </CSelect>
          </label>
        </div>
        {loading && !data ? <Loading /> : error ? <p role="alert">{error.message}</p> : data.products.length === 0 ? (
          <EmptyNote>{q ? '찾는 상품이 없어요. 다른 단어로 검색해 보세요.' : '아직 등록된 상품이 없어요. 곧 만나요!'}</EmptyNote>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${mobile ? 150 : 220}px, 1fr))`, gap: mobile ? '22px 14px' : 24 }}>
            {data.products.map((p) => <ProductCard key={p.id} p={p} mobile={mobile} kind="grid" />)}
          </div>
        )}
        <div className="row"><Link to="/" style={{ textDecoration: 'underline' }}>← 홈으로</Link></div>
      </Body>
    </Site>
  );
}
