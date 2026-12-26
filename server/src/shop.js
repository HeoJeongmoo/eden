import { Router } from 'express';
import { query, getSettings } from './db.js';
import { config } from './config.js';
import { providerStatus } from './auth.js';
import { httpError, wrap, int, oneOf, str } from './util.js';

export const CATEGORIES = ['outer', 'top', 'bottom', 'shoes', 'acc'];
export const GENDERS = ['boy', 'girl', 'all'];
export const PAID_STATUSES = ['paid', 'preparing', 'shipping', 'delivered'];

export const SELECT_PRODUCT = `
  select p.*,
         coalesce(s.sold, 0) as sold,
         coalesce(rv.cnt, 0) as review_count,
         rv.avg as rating_avg,
         coalesce(
           json_agg(json_build_object('id', v.id, 'color', v.color, 'size', v.size, 'stock', v.stock) order by v.sort, v.id)
             filter (where v.id is not null),
           '[]'::json
         ) as variants
    from products p
    left join product_variants v on v.product_id = p.id
    left join (
      select oi.product_id, sum(oi.qty)::int as sold
        from order_items oi join orders o on o.id = oi.order_id
       where o.status = any($PAID$) and o.paid_at > now() - interval '30 days'
       group by oi.product_id
    ) s on s.product_id = p.id
    left join (
      select product_id, count(*)::int as cnt, round(avg(rating)::numeric, 1)::float as avg
        from reviews where status = 'visible' group by product_id
    ) rv on rv.product_id = p.id
`;

export function shapeProduct(r, { admin = false } = {}) {
  const variants = r.variants || [];
  const out = {
    id: r.id,
    name: r.name,
    category: r.category,
    gender: r.gender,
    price: r.price,
    listPrice: r.list_price,
    discount: r.list_price && r.list_price > r.price ? Math.round((1 - r.price / r.list_price) * 100) : 0,
    summary: r.summary,
    detail: r.detail,
    images: r.images,
    detailImages: r.detail_images,
    variants,
    soldOut: variants.length === 0 || variants.every((v) => v.stock <= 0),
    sold: r.sold,
    reviewCount: r.review_count || 0,
    ratingAvg: r.rating_avg || 0,
    createdAt: r.created_at,
  };
  if (admin) {
    out.active = r.is_active;
    out.totalStock = variants.reduce((a, v) => a + v.stock, 0);
  }
  return out;
}

// $PAID$ 자리표시자를 파라미터 번호로 바꿔 줍니다.
export function productQuery(where, params, tail = '') {
  const idx = params.length + 1;
  const sql = SELECT_PRODUCT.replace('$PAID$', `$${idx}`) + (where ? ` where ${where}` : '') + ' group by p.id, s.sold, rv.cnt, rv.avg ' + tail;
  return { sql, params: [...params, PAID_STATUSES] };
}

export const shopRouter = Router();

shopRouter.get(
  '/config',
  wrap(async (_req, res) => {
    const s = await getSettings();
    res.json({
      pgMode: config.inicis.mode,
      providers: providerStatus(),
      kakaoChannelUrl: config.kakaoChannelUrl,
      shipping: { fee: s.shipping_fee, freeOver: s.free_shipping_over },
      shop: s.shop,
    });
  })
);

shopRouter.get(
  '/products',
  wrap(async (req, res) => {
    const where = ['p.is_active'];
    const params = [];
    const add = (cond, val) => {
      params.push(val);
      where.push(cond.replace('?', `$${params.length}`));
    };
    if (req.query.category) add('p.category = ?', oneOf(String(req.query.category), CATEGORIES, '카테고리'));
    if (req.query.gender) {
      const g = oneOf(String(req.query.gender), ['boy', 'girl'], '성별');
      add("(p.gender = ? or p.gender = 'all')", g);
    }
    if (req.query.q) {
      const q = str(String(req.query.q), { max: 40, name: '검색어' }).replace(/[%_\\]/g, '');
      if (q) add('p.name ilike ?', `%${q}%`);
    }
    if (req.query.ids) {
      const ids = String(req.query.ids)
        .split(',')
        .slice(0, 50)
        .map((n) => int(n, { min: 1, name: '상품 번호' }));
      add('p.id = any(?)', ids);
    }
    const sort = String(req.query.sort || 'new');
    const order =
      { new: 'p.created_at desc, p.id desc', best: 'coalesce(s.sold,0) desc, p.created_at desc', priceAsc: 'p.price asc, p.id desc', priceDesc: 'p.price desc, p.id desc' }[sort] ||
      'p.created_at desc, p.id desc';
    const limit = req.query.limit ? int(String(req.query.limit), { min: 1, max: 60, name: '개수' }) : 60;
    const { sql, params: p } = productQuery(where.join(' and '), params, `order by ${order} limit ${limit}`);
    const { rows } = await query(sql, p);
    res.json({ products: rows.map((r) => shapeProduct(r)) });
  })
);

shopRouter.get(
  '/rank',
  wrap(async (_req, res) => {
    const { sql, params } = productQuery('p.is_active', [], 'order by coalesce(s.sold,0) desc, p.created_at desc limit 5');
    const { rows } = await query(sql, params);
    res.json({ products: rows.map((r) => shapeProduct(r)) });
  })
);

shopRouter.get(
  '/products/:id(\\d+)',
  wrap(async (req, res) => {
    const { sql, params } = productQuery('p.id = $1 and p.is_active', [Number(req.params.id)]);
    const { rows } = await query(sql, params);
    if (!rows[0]) throw httpError(404, '상품을 찾을 수 없어요.');
    res.json({ product: shapeProduct(rows[0]) });
  })
);

// 장바구니: 브라우저가 가진 (옵션번호, 수량)을 현재 가격·재고와 함께 돌려줍니다.
shopRouter.post(
  '/cart/resolve',
  wrap(async (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 30) : [];
    const ids = items.map((i) => int(i?.variantId, { min: 1, name: '옵션' }));
    if (!ids.length) return res.json({ lines: [] });
    const { rows } = await query(
      `select v.id as variant_id, v.color, v.size, v.stock, p.id as product_id, p.name, p.price, p.list_price, p.images, p.is_active
         from product_variants v join products p on p.id = v.product_id
        where v.id = any($1)`,
      [ids]
    );
    const byId = new Map(rows.map((r) => [r.variant_id, r]));
    const lines = items.map((i) => {
      const r = byId.get(i.variantId);
      const qty = int(i.qty, { min: 1, max: 99, name: '수량' });
      if (!r || !r.is_active) return { variantId: i.variantId, gone: true, qty };
      return {
        variantId: r.variant_id,
        productId: r.product_id,
        name: r.name,
        color: r.color,
        size: r.size,
        price: r.price,
        listPrice: r.list_price,
        image: r.images[0] || '',
        stock: r.stock,
        qty,
      };
    });
    res.json({ lines });
  })
);
