import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';

const { Pool, types } = pg;
// count(*) 등 bigint 를 숫자로 받습니다.
types.setTypeParser(20, (v) => Number(v));

export const pool = new Pool({ connectionString: config.databaseUrl, max: 10 });

export const query = (text, params) => pool.query(text, params);

export async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const result = await fn(client);
    await client.query('commit');
    return result;
  } catch (e) {
    try {
      await client.query('rollback');
    } catch {
      /* ignore */
    }
    throw e;
  } finally {
    client.release();
  }
}

// 푸터에 보이는 사업자 정보의 "샘플" 값 — 관리자 > 설정에서 진짜 정보로 바꿔야 해요.
// (샘플 그대로 두면 관리자 대시보드에 경고가 떠요)
export const SAMPLE_SHOP = {
  name: '에덴(EDEN)',
  ceo: '홍길동',
  bizNo: '000-00-00000',
  mailOrderNo: '제0000-서울00-0000호',
  address: '서울특별시 00구 00로 00, 0층',
  privacyOfficer: '홍길동',
  email: 'help@eden-kids.example',
  phone: '000-0000-0000',
  hours: '평일 10:00 – 17:00 · 점심 12:30 – 13:30 / 토·일·공휴일 휴무',
};

export async function migrate() {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const sql = fs.readFileSync(path.join(dir, '..', 'db', 'schema.sql'), 'utf8');
  await pool.query(sql);
  // 기본 설정 (이미 있으면 건드리지 않음)
  const defaults = {
    fee_rate: 3.5, // 관리자 계산 참고용 PG 수수료율(%) — 이니시스 계약서 값으로 수정하세요
    shipping_fee: 2500,
    free_shipping_over: 50000,
    shop: SAMPLE_SHOP,
  };
  for (const [key, value] of Object.entries(defaults)) {
    await pool.query('insert into settings(key, value) values ($1, $2) on conflict (key) do nothing', [
      key,
      JSON.stringify(value),
    ]);
  }
  // 기본 배송비를 3,000원 → 2,500원으로 바꿨어요. 예전 기본값(3,000원) 그대로인 DB 만 한 번 바꾸고,
  // 관리자 설정에서 다른 금액으로 고쳐 둔 곳은 건드리지 않아요.
  const fee2500 = await pool.query("select 1 from settings where key = 'shipping_fee_2500'");
  if (!fee2500.rowCount) {
    await pool.query("update settings set value = '2500' where key = 'shipping_fee' and value = '3000'");
    await pool.query("insert into settings(key, value) values ('shipping_fee_2500', 'true') on conflict (key) do nothing");
  }
  // 예전에 만든 DB: 비어 있는 사업자 정보 칸만 샘플로 채워요. 딱 한 번만 하고,
  // 그 뒤에 일부러 비운 칸은 다시 채우지 않아요.
  const seeded = await pool.query("select 1 from settings where key = 'shop_sample_seeded'");
  if (!seeded.rowCount) {
    const cur = await pool.query("select value from settings where key = 'shop'");
    const shop = { ...(cur.rows[0]?.value || {}) };
    // (예전 기본값이던 '평일 10:00 – 17:00' 도 안 건드린 것으로 보고 샘플로 바꿔요)
    for (const [k, v] of Object.entries(SAMPLE_SHOP)) {
      const cur = String(shop[k] ?? '').trim();
      if (!cur || (k === 'hours' && cur === '평일 10:00 – 17:00')) shop[k] = v;
    }
    await pool.query("insert into settings(key, value) values ('shop', $1) on conflict (key) do update set value = excluded.value", [JSON.stringify(shop)]);
    await pool.query("insert into settings(key, value) values ('shop_sample_seeded', 'true') on conflict (key) do nothing");
  }
}

export async function getSettings(client = pool) {
  const { rows } = await client.query('select key, value from settings');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
