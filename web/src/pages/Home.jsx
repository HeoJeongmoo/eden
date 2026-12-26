import { useMemo, useState } from 'react';
import { Site } from '../Chrome.jsx';
import * as D from '../gen/desktop.jsx';
import * as M from '../gen/mobile.jsx';
import { THEME } from '../Chrome.jsx';
import { ProductCard, cardsOf } from '../ProductCard.jsx';
import { useGet, useIsMobile, useTitle } from '../hooks.js';
import { useConfig } from '../store.jsx';
import { won } from '../format.js';
import { CloudDivider, RankEmpty, CREAM_T, SKY, PALE } from '../parts.jsx';

const bestPath = (gender, cat) => `/products?gender=${gender}&sort=best&limit=4${cat !== 'all' ? `&category=${cat}` : ''}`;

export default function Home() {
  useTitle('');
  const mobile = useIsMobile();
  const config = useConfig();
  const [boyCat, setBoyCat] = useState('all');
  const [girlCat, setGirlCat] = useState('all');
  const fresh = useGet('/products?sort=new&limit=4');
  const rank = useGet('/rank');
  const boy = useGet(bestPath('boy', boyCat));
  const girl = useGet(bestPath('girl', girlCat));

  const ranked = useMemo(() => (rank.data?.products || []).filter((p) => p.sold > 0), [rank.data]);
  const slots = {
    new: fresh.data ? cardsOf(fresh.data.products, { mobile, kind: 'new' }) : null,
    rank: ranked.length ? ranked.map((p, i) => <ProductCard key={p.id} p={p} mobile={mobile} kind="rank" rank={i + 1} />) : [<RankEmpty key="empty" />],
    boy: boy.data ? cardsOf(boy.data.products, { mobile, kind: 'best' }) : null,
    girl: girl.data ? cardsOf(girl.data.products, { mobile, kind: 'best' }) : null,
  };
  const p = {
    theme: THEME, slots, pill: { boy: boyCat, setBoy: setBoyCat, girl: girlCat, setGirl: setGirlCat },
    guide: {
      ship: `${won(config.shipping?.freeOver ?? 50000)} 이상 구매하면 무료배송이에요`,
      refund: '받은 날부터 7일 안에 1:1 문의로 알려 주세요',
      size: '상세 페이지에서 사이즈를 확인해 주세요',
    },
  };
  const S = mobile ? M : D;
  const pre = mobile ? 'M' : 'D';
  const SecNew = S[`${pre}SecNew`];
  const SecRank = S[`${pre}SecRank`];
  const SecBest = S[`${pre}SecBest`];
  const SecGuide = S[`${pre}SecGuide`];

  return (
    <Site kind="home">
      <SecNew {...p} />
      <CloudDivider above={CREAM_T} fill={SKY} variant="b" />
      <SecRank {...p} />
      <CloudDivider above={SKY} fill={PALE} variant="c" />
      <SecBest {...p} />
      <CloudDivider above={PALE} fill={CREAM_T} variant="a" />
      <SecGuide {...p} />
    </Site>
  );
}
