import express, { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from './config.js';
import { query, tx, getSettings, SAMPLE_SHOP } from './db.js';
import { requireAdmin } from './auth.js';
import { CATEGORIES, GENDERS, productQuery, shapeProduct } from './shop.js';
import { shapeOrder, loadOrderItems, cancelPaidOrder } from './orders.js';
import { shapeInquiry } from './inquiries.js';
import { shapeReview } from './reviews.js';
import { httpError, wrap, str, int, oneOf, imageUrls } from './util.js';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

// ---- 대시보드 --------------------------------------------------------------
adminRouter.get(
  '/summary',
  wrap(async (_req, res) => {
    const [orders, inq, rev, low, sales] = await Promise.all([
      query(`select count(*)::int as n from orders where status = 'paid'`),
      query(`select count(*)::int as n from inquiries where status = 'open'`),
      query(`select count(*)::int as n from reviews where status = 'visible' and reply = '' and created_at > now() - interval '14 days'`),
      query(
        `select p.id as product_id, p.name, v.id as variant_id, v.color, v.size, v.stock
           from product_variants v join products p on p.id = v.product_id
          where p.is_active and v.stock <= 2 order by v.stock, p.name limit 20`
      ),
      query(
        `select coalesce(sum(total),0)::int as total, count(*)::int as n from orders
          where status in ('paid','preparing','shipping','delivered') and paid_at >= date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul'`
      ),
    ]);
    res.json({
      newOrders: orders.rows[0].n,
      openInquiries: inq.rows[0].n,
      newReviews: rev.rows[0].n,
      lowStock: low.rows.map((r) => ({ productId: r.product_id, name: r.name, variantId: r.variant_id, color: r.color, size: r.size, stock: r.stock })),
      today: { count: sales.rows[0].n, total: sales.rows[0].total },
    });
  })
);

// ---- 상품 ------------------------------------------------------------------
function parseProduct(b) {
  const name = str(b.name, { min: 1, max: 100, name: '상품명' });
  const category = oneOf(b.category, CATEGORIES, '카테고리');
  const gender = oneOf(b.gender || 'all', GENDERS, '남아/여아');
  const price = int(b.price, { min: 100, max: 99999999, name: '판매가' });
  const listPrice = b.listPrice === null || b.listPrice === undefined || b.listPrice === '' ? null : int(b.listPrice, { min: 0, max: 99999999, name: '정가' });
  const summary = str(b.summary, { max: 200, name: '한 줄 설명' });
  const detail = str(b.detail, { max: 20000, name: '상세 설명', trim: false });
  const images = imageUrls(b.images, '대표 이미지');
  const detailImages = imageUrls(b.detailImages, '상세 이미지');
  const active = b.active === undefined ? true : !!b.active;

  const vs = Array.isArray(b.variants) ? b.variants : [];
  if (vs.length < 1 || vs.length > 100) throw httpError(400, '옵션(색상·사이즈)을 1개 이상 100개 이하로 입력해 주세요. 사이즈가 없는 상품은 FREE 로 적으세요.');
  const seen = new Set();
  const variants = vs.map((v, i) => {
    const color = str(v?.color ?? '', { max: 20, name: '색상' });
    const size = str(v?.size, { min: 1, max: 20, name: '사이즈' });
    const key = `${color.toLowerCase()}\u0000${size.toLowerCase()}`;
    if (seen.has(key)) throw httpError(400, `${color ? `"${color}" ` : ''}사이즈 "${size}" 가 중복되었어요.`);
    seen.add(key);
    return {
      id: v?.id ? int(v.id, { min: 1, name: '옵션 번호' }) : null,
      color,
      size,
      stock: int(v?.stock ?? 0, { min: 0, max: 99999, name: '재고' }),
      loaded: v?.loadedStock === undefined || v?.loadedStock === null ? null : int(v.loadedStock, { min: 0, max: 99999, name: '불러온 재고' }),
      sort: i,
    };
  });
  // 색상은 "전부 적거나, 전부 비우거나" 둘 중 하나예요. 일부만 적으면 손님 화면에서 어떤 색인지 알 수 없어요.
  const withColor = variants.filter((v) => v.color).length;
  if (withColor > 0 && withColor < variants.length) throw httpError(400, '색상을 쓰려면 모든 옵션 줄에 색상을 적어 주세요. 색상이 없는 상품은 색상 칸을 모두 비워 두세요.');
  return { name, category, gender, price, listPrice, summary, detail, images, detailImages, active, variants };
}

async function saveVariants(c, productId, variants) {
  const { rows: existing } = await c.query('select id from product_variants where product_id = $1', [productId]);
  const existingIds = new Set(existing.map((r) => r.id));
  const keep = new Set();
  const kept = variants.filter((v) => v.id && existingIds.has(v.id));
  // 색상·사이즈 이름을 서로 바꾸거나 밀어 쓰는 경우(예: 100→110, 110→120)에 이름이 잠깐 겹치지 않도록,
  // 남기는 옵션의 이름을 먼저 임시 값으로 비워 둡니다. 같은 트랜잭션 안이라 손님 눈에는 보이지 않아요.
  for (const v of kept) {
    await c.query(`update product_variants set color = '~', size = '~' || id::text where id = $1`, [v.id]);
  }
  for (const v of kept) {
    keep.add(v.id);
    // 폼을 열어 둔 사이에 팔린 수량이 덮어써지지 않도록, 바꾼 만큼(차이)만 더하고 뺍니다.
    if (v.loaded !== null) {
      await c.query(
        `update product_variants set color = $2, size = $3, sort = $4, stock = greatest(0, stock + ($5::int - $6::int)) where id = $1`,
        [v.id, v.color, v.size, v.sort, v.stock, v.loaded]
      );
    } else {
      await c.query('update product_variants set color = $2, size = $3, sort = $4, stock = $5 where id = $1', [v.id, v.color, v.size, v.sort, v.stock]);
    }
  }
  for (const v of variants) {
    if (!(v.id && existingIds.has(v.id))) {
      const r = await c.query(
        `insert into product_variants(product_id, color, size, stock, sort) values ($1,$2,$3,$4,$5)
         on conflict (product_id, color, size) do update set stock = excluded.stock, sort = excluded.sort returning id`,
        [productId, v.color, v.size, v.stock, v.sort]
      );
      keep.add(r.rows[0].id);
    }
  }
  const drop = [...existingIds].filter((id) => !keep.has(id));
  if (drop.length) await c.query('delete from product_variants where id = any($1)', [drop]);
}

adminRouter.get(
  '/products',
  wrap(async (req, res) => {
    const where = [];
    const params = [];
    if (req.query.q) {
      params.push(`%${String(req.query.q).slice(0, 40).replace(/[%_\\]/g, '')}%`);
      where.push(`p.name ilike $${params.length}`);
    }
    if (req.query.category) {
      params.push(oneOf(String(req.query.category), CATEGORIES, '카테고리'));
      where.push(`p.category = $${params.length}`);
    }
    const { sql, params: p } = productQuery(where.join(' and '), params, 'order by p.created_at desc, p.id desc limit 300');
    const { rows } = await query(sql, p);
    res.json({ products: rows.map((r) => shapeProduct(r, { admin: true })) });
  })
);

adminRouter.get(
  '/products/:id(\\d+)',
  wrap(async (req, res) => {
    const { sql, params } = productQuery('p.id = $1', [Number(req.params.id)]);
    const { rows } = await query(sql, params);
    if (!rows[0]) throw httpError(404, '상품을 찾을 수 없어요.');
    res.json({ product: shapeProduct(rows[0], { admin: true }) });
  })
);

adminRouter.post(
  '/products',
  wrap(async (req, res) => {
    const p = parseProduct(req.body || {});
    const id = await tx(async (c) => {
      const { rows } = await c.query(
        `insert into products(name, category, gender, price, list_price, summary, detail, images, detail_images, is_active)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`,
        [p.name, p.category, p.gender, p.price, p.listPrice, p.summary, p.detail, JSON.stringify(p.images), JSON.stringify(p.detailImages), p.active]
      );
      await saveVariants(c, rows[0].id, p.variants.map((v) => ({ ...v, id: null, loaded: null })));
      return rows[0].id;
    });
    res.status(201).json({ id });
  })
);

adminRouter.put(
  '/products/:id(\\d+)',
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    const p = parseProduct(req.body || {});
    await tx(async (c) => {
      const r = await c.query(
        `update products set name=$2, category=$3, gender=$4, price=$5, list_price=$6, summary=$7, detail=$8,
                images=$9, detail_images=$10, is_active=$11, updated_at=now()
          where id=$1 returning id`,
        [id, p.name, p.category, p.gender, p.price, p.listPrice, p.summary, p.detail, JSON.stringify(p.images), JSON.stringify(p.detailImages), p.active]
      );
      if (!r.rowCount) throw httpError(404, '상품을 찾을 수 없어요.');
      await saveVariants(c, id, p.variants);
    });
    res.json({ ok: true });
  })
);

adminRouter.delete(
  '/products/:id(\\d+)',
  wrap(async (req, res) => {
    const r = await query('delete from products where id = $1', [Number(req.params.id)]);
    if (!r.rowCount) throw httpError(404, '상품을 찾을 수 없어요.');
    res.json({ ok: true });
  })
);

// 재고 빠른 수정: 절대값(stock) 또는 증감(delta)
adminRouter.put(
  '/variants/:id(\\d+)',
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    let r;
    if (req.body?.delta !== undefined) {
      const delta = int(req.body.delta, { min: -99999, max: 99999, name: '증감' });
      r = await query('update product_variants set stock = greatest(0, stock + $2) where id = $1 returning id, stock', [id, delta]);
    } else {
      const stock = int(req.body?.stock, { min: 0, max: 99999, name: '재고' });
      r = await query('update product_variants set stock = $2 where id = $1 returning id, stock', [id, stock]);
    }
    if (!r.rows[0]) throw httpError(404, '옵션을 찾을 수 없어요.');
    res.json({ id: r.rows[0].id, stock: r.rows[0].stock });
  })
);

adminRouter.get(
  '/stock',
  wrap(async (req, res) => {
    const params = [];
    let where = '';
    if (req.query.q) {
      params.push(`%${String(req.query.q).slice(0, 40).replace(/[%_\\]/g, '')}%`);
      where = `where p.name ilike $1`;
    }
    const { rows } = await query(
      `select p.id as product_id, p.name, p.category, p.is_active, p.images, v.id as variant_id, v.color, v.size, v.stock
         from product_variants v join products p on p.id = v.product_id ${where}
        order by p.created_at desc, p.id desc, v.sort, v.id limit 1000`,
      params
    );
    res.json({
      rows: rows.map((r) => ({
        productId: r.product_id,
        name: r.name,
        category: r.category,
        active: r.is_active,
        image: r.images[0] || '',
        variantId: r.variant_id,
        color: r.color,
        size: r.size,
        stock: r.stock,
      })),
    });
  })
);

// ---- 이미지 업로드 ---------------------------------------------------------
function sniff(buf) {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp';
  if (buf.length > 6 && ['GIF87a', 'GIF89a'].includes(buf.subarray(0, 6).toString())) return 'gif';
  return null;
}

adminRouter.post(
  '/upload',
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], limit: '8mb' }),
  wrap(async (req, res) => {
    if (!Buffer.isBuffer(req.body) || !req.body.length) throw httpError(400, '이미지 파일(JPG, PNG, WEBP, GIF · 8MB 이하)만 올릴 수 있어요.');
    const ext = sniff(req.body);
    if (!ext) throw httpError(400, '이미지 파일이 아니에요.');
    await fs.promises.mkdir(config.uploadDir, { recursive: true });
    const name = `${Date.now().toString(36)}${crypto.randomBytes(8).toString('hex')}.${ext}`;
    await fs.promises.writeFile(path.join(config.uploadDir, name), req.body, { mode: 0o644 });
    res.status(201).json({ url: `/uploads/${name}` });
  })
);

// ---- 주문 ------------------------------------------------------------------
const ORDER_STATUSES = ['pending', 'paid', 'preparing', 'shipping', 'delivered', 'cancelled', 'failed', 'expired'];

adminRouter.get(
  '/orders',
  wrap(async (req, res) => {
    const where = [];
    const params = [];
    if (req.query.status) {
      const s = String(req.query.status);
      if (s === 'active') where.push(`o.status in ('paid','preparing','shipping','delivered')`);
      else {
        params.push(oneOf(s, ORDER_STATUSES, '상태'));
        where.push(`o.status = $${params.length}`);
      }
    } else {
      where.push(`o.status not in ('failed','expired')`);
    }
    if (req.query.q) {
      params.push(`%${String(req.query.q).slice(0, 40).replace(/[%_\\]/g, '')}%`);
      where.push(`(o.order_no ilike $${params.length} or o.recipient ilike $${params.length} or o.phone like $${params.length})`);
    }
    const { rows } = await query(
      `select o.*, u.name as user_name, u.email as user_email, u.provider as user_provider
         from orders o left join users u on u.id = o.user_id
        ${where.length ? 'where ' + where.join(' and ') : ''}
        order by o.created_at desc limit 200`,
      params
    );
    const items = await loadOrderItems(rows.map((r) => r.id));
    res.json({
      orders: rows.map((o) => ({
        ...shapeOrder(o, items.get(o.id) || []),
        user: { name: o.user_name || '', email: o.user_email || '', provider: o.user_provider || '' },
      })),
    });
  })
);

adminRouter.put(
  '/orders/:orderNo',
  wrap(async (req, res) => {
    const b = req.body || {};
    const status = oneOf(b.status, ['paid', 'preparing', 'shipping', 'delivered'], '상태');
    const company = str(b.trackingCompany, { max: 30, name: '택배사' });
    const no = str(b.trackingNo, { max: 40, name: '송장번호' });
    const r = await query(
      `update orders set status = $2, tracking_company = $3, tracking_no = $4, updated_at = now()
        where order_no = $1 and status in ('paid','preparing','shipping','delivered') returning order_no`,
      [req.params.orderNo, status, company, no]
    );
    if (!r.rowCount) throw httpError(409, '결제가 완료된 주문만 상태를 바꿀 수 있어요.');
    res.json({ ok: true });
  })
);

adminRouter.post(
  '/orders/:orderNo/cancel',
  wrap(async (req, res) => {
    const reason = str(req.body?.reason, { min: 1, max: 200, name: '취소 사유' });
    await cancelPaidOrder(req.params.orderNo, reason);
    res.json({ ok: true });
  })
);

// ---- 문의 ------------------------------------------------------------------
adminRouter.get(
  '/inquiries',
  wrap(async (req, res) => {
    const params = [];
    let where = '';
    if (req.query.status) {
      params.push(oneOf(String(req.query.status), ['open', 'answered', 'closed'], '상태'));
      where = 'where status = $1';
    }
    const { rows } = await query(`select * from inquiries ${where} order by (status = 'open') desc, created_at desc limit 200`, params);
    res.json({ inquiries: rows.map(shapeInquiry) });
  })
);

adminRouter.post(
  '/inquiries/:id(\\d+)/reply',
  wrap(async (req, res) => {
    const reply = str(req.body?.reply, { min: 1, max: 3000, name: '답변' });
    const r = await query(
      `update inquiries set reply = $2, status = 'answered', replied_at = now() where id = $1 returning *`,
      [Number(req.params.id), reply]
    );
    if (!r.rows[0]) throw httpError(404, '문의를 찾을 수 없어요.');
    res.json({ inquiry: shapeInquiry(r.rows[0]) });
  })
);

adminRouter.put(
  '/inquiries/:id(\\d+)/status',
  wrap(async (req, res) => {
    const status = oneOf(req.body?.status, ['open', 'answered', 'closed'], '상태');
    const r = await query('update inquiries set status = $2 where id = $1 returning *', [Number(req.params.id), status]);
    if (!r.rows[0]) throw httpError(404, '문의를 찾을 수 없어요.');
    res.json({ inquiry: shapeInquiry(r.rows[0]) });
  })
);

// ---- 후기 ------------------------------------------------------------------
const shapeAdminReview = (r) => ({
  ...shapeReview(r),
  fullName: r.user_name,
  status: r.status,
  productId: r.product_id,
  productName: r.product_name || '',
  orderNo: r.order_no || '',
});

adminRouter.get(
  '/reviews',
  wrap(async (req, res) => {
    const where = [];
    const params = [];
    if (req.query.status) {
      params.push(oneOf(String(req.query.status), ['visible', 'hidden'], '상태'));
      where.push(`r.status = $${params.length}`);
    }
    if (req.query.unreplied === '1') where.push(`r.reply = ''`);
    if (req.query.productId) {
      params.push(int(String(req.query.productId), { min: 1, name: '상품' }));
      where.push(`r.product_id = $${params.length}`);
    }
    if (req.query.rating) {
      params.push(int(String(req.query.rating), { min: 1, max: 5, name: '별점' }));
      where.push(`r.rating = $${params.length}`);
    }
    const { rows } = await query(
      `select r.*, p.name as product_name, o.order_no
         from reviews r join products p on p.id = r.product_id
         left join order_items oi on oi.id = r.order_item_id
         left join orders o on o.id = oi.order_id
        ${where.length ? 'where ' + where.join(' and ') : ''}
        order by r.created_at desc limit 200`,
      params
    );
    res.json({ reviews: rows.map(shapeAdminReview) });
  })
);

adminRouter.post(
  '/reviews/:id(\\d+)/reply',
  wrap(async (req, res) => {
    const reply = str(req.body?.reply, { max: 500, name: '답글' }); // 비우고 저장하면 답글이 지워져요
    const r = await query(
      `update reviews set reply = $2, replied_at = case when $2 = '' then null else now() end where id = $1 returning *`,
      [Number(req.params.id), reply]
    );
    if (!r.rows[0]) throw httpError(404, '후기를 찾을 수 없어요.');
    res.json({ review: shapeReview(r.rows[0]) });
  })
);

adminRouter.put(
  '/reviews/:id(\\d+)/status',
  wrap(async (req, res) => {
    const status = oneOf(req.body?.status, ['visible', 'hidden'], '상태');
    // (나중에 포인트를 넣는다면: 숨김·삭제 때 적립 회수 여부를 정하는 자리)
    const r = await query('update reviews set status = $2 where id = $1 returning *', [Number(req.params.id), status]);
    if (!r.rows[0]) throw httpError(404, '후기를 찾을 수 없어요.');
    res.json({ review: shapeReview(r.rows[0]) });
  })
);

adminRouter.delete(
  '/reviews/:id(\\d+)',
  wrap(async (req, res) => {
    const r = await query('delete from reviews where id = $1 returning id', [Number(req.params.id)]);
    if (!r.rowCount) throw httpError(404, '후기를 찾을 수 없어요.');
    res.json({ ok: true });
  })
);

// ---- 설정 ------------------------------------------------------------------
adminRouter.get(
  '/settings',
  wrap(async (_req, res) => {
    const s = await getSettings();
    // 샘플 값 그대로인 칸 (name 은 브랜드 이름이라 제외)
    const sampleKeys = Object.keys(SAMPLE_SHOP).filter((k) => k !== 'name' && (s.shop?.[k] ?? '').trim() === SAMPLE_SHOP[k]);
    res.json({ feeRate: s.fee_rate, shippingFee: s.shipping_fee, freeShippingOver: s.free_shipping_over, shop: s.shop, sampleKeys, shopSample: SAMPLE_SHOP, pgMode: config.inicis.mode });
  })
);

adminRouter.put(
  '/settings',
  wrap(async (req, res) => {
    const b = req.body || {};
    const feeRate = Number(b.feeRate);
    if (!Number.isFinite(feeRate) || feeRate < 0 || feeRate > 30) throw httpError(400, '수수료율은 0 ~ 30 사이 숫자(%)로 입력해 주세요.');
    const shippingFee = int(b.shippingFee, { min: 0, max: 100000, name: '배송비' });
    const freeShippingOver = int(b.freeShippingOver, { min: 0, max: 10000000, name: '무료배송 기준' });
    const sh = b.shop || {};
    const shop = {
      name: str(sh.name, { min: 1, max: 60, name: '상호명' }),
      ceo: str(sh.ceo, { max: 40, name: '대표자' }),
      bizNo: str(sh.bizNo, { max: 30, name: '사업자등록번호' }),
      mailOrderNo: str(sh.mailOrderNo, { max: 60, name: '통신판매업 신고번호' }),
      address: str(sh.address, { max: 200, name: '주소' }),
      privacyOfficer: str(sh.privacyOfficer, { max: 40, name: '개인정보보호책임자' }),
      email: str(sh.email, { max: 100, name: '이메일' }),
      phone: str(sh.phone, { max: 30, name: '고객센터 번호' }),
      hours: str(sh.hours, { max: 100, name: '운영 시간' }),
    };
    const put = (key, value) =>
      query('insert into settings(key, value) values ($1,$2) on conflict (key) do update set value = excluded.value', [key, JSON.stringify(value)]);
    await put('fee_rate', feeRate);
    await put('shipping_fee', shippingFee);
    await put('free_shipping_over', freeShippingOver);
    await put('shop', shop);
    res.json({ ok: true });
  })
);
