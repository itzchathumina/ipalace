import { ensureSeeded } from "./seed";

export interface VariantDTO {
  id: number;
  product_id: number;
  sku: string;
  title: string;
  storage: string;
  color_name: string;
  color_hex: string;
  price: number;
  cost_price: number;
  compare_at_price: number | null;
  stock: number;
  is_default: boolean;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductDTO {
  id: number;
  category_id: number;
  category_name: string;
  category_slug: string;
  name: string;
  slug: string;
  brand: string;
  short_description: string;
  description: string;
  condition_label: string;
  warranty_info: string;
  trcsl_approved: boolean;
  region_spec: string;
  is_preorder: boolean;
  preorder_eta: string;
  images: string[];
  specs: ProductSpec[];
  is_featured: boolean;
  is_flash_deal: boolean;
  is_active: boolean;
  rating_avg: number;
  review_count: number;
  created_at: string;
  variants: VariantDTO[];
  min_price: number;
  max_price: number;
  total_stock: number;
}

export interface CategoryDTO {
  id: number;
  name: string;
  slug: string;
  description: string;
  image: string;
  sort_order: number;
  is_active: boolean;
  product_count: number;
}

export interface ReviewDTO {
  id: number;
  product_id: number;
  product_name?: string;
  product_slug?: string;
  user_id: number | null;
  author_name: string;
  rating: number;
  title: string;
  comment: string;
  verified_purchase: boolean;
  is_approved: boolean;
  created_at: string;
}

export interface ProductQuestionDTO {
  id: number;
  product_id: number;
  product_name?: string;
  author_name: string;
  question: string;
  answer: string;
  answered_by: string;
  is_public: boolean;
  created_at: string;
  answered_at: string;
}

export interface OrderItemDTO {
  id: number;
  order_id: number;
  product_id: number;
  variant_id: number;
  product_name: string;
  variant_title: string;
  sku: string;
  image: string;
  unit_price: number;
  unit_cost: number;
  quantity: number;
  line_total: number;
  imei_serial: string;
}

export interface OrderDTO {
  id: number;
  order_number: string;
  user_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  payment_method: "store_pickup" | "cod" | "bank_transfer";
  payment_status: string;
  order_status: string;
  delivery_address: string;
  delivery_city: string;
  delivery_district: string;
  pickup_date: string;
  pickup_slot: string;
  bank_reference: string;
  bank_slip_url: string;
  bank_verified_note: string;
  access_token: string;
  courier_name: string;
  tracking_number: string;
  order_source: string;
  expires_at: string;
  subtotal: number;
  discount_amount: number;
  coupon_code: string;
  shipping_fee: number;
  total_amount: number;
  customer_notes: string;
  admin_notes: string;
  created_at: string;
  updated_at: string;
  items: OrderItemDTO[];
}

export function getSettings(): Record<string, string> {
  const db = ensureSeeded();
  const rows = db.prepare("SELECT key, value FROM settings").all() as {
    key: string;
    value: string;
  }[];
  const out: Record<string, string> = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export function getPublicSettings(): Record<string, string> {
  const all = getSettings();
  const copy = { ...all };
  delete copy.ai_api_key;
  return copy;
}

export function updateSettings(updates: Record<string, string>) {
  const db = ensureSeeded();
  const stmt = db.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  );
  for (const [k, v] of Object.entries(updates)) {
    stmt.run(k, String(v ?? ""));
  }
}

export function calculateDistrictShipping(
  district: string,
  subtotalAfterDiscount: number,
  paymentMethod: "store_pickup" | "cod" | "bank_transfer",
  settings: Record<string, string>
): number {
  if (paymentMethod === "store_pickup") return 0;
  const freeThreshold = Number(settings.free_shipping_threshold ?? 50000);
  if (subtotalAfterDiscount >= freeThreshold) return 0;

  const d = district.trim().toLowerCase();
  if (d === "colombo") return Number(settings.shipping_colombo ?? 450);
  if (d === "gampaha" || d === "kalutara") {
    return Number(settings.shipping_suburbs ?? 600);
  }
  return Number(settings.shipping_outstation ?? 950);
}

/**
 * Automatically cancels unpaid pending bank-transfer orders past their expiry window and restores stock.
 */
export function expireStalePendingOrders(): number {
  const db = ensureSeeded();
  const now = new Date().toISOString();
  const stale = db
    .prepare(
      `SELECT id FROM orders
       WHERE order_status = 'pending'
         AND payment_method = 'bank_transfer'
         AND payment_status = 'pending'
         AND expires_at != ''
         AND expires_at < ?`
    )
    .all(now) as Array<{ id: number }>;

  if (stale.length === 0) return 0;

  db.exec("BEGIN");
  try {
    for (const row of stale) {
      const items = db
        .prepare("SELECT variant_id, quantity FROM order_items WHERE order_id = ?")
        .all(row.id) as Array<{ variant_id: number; quantity: number }>;
      for (const it of items) {
        db.prepare("UPDATE product_variants SET stock = stock + ? WHERE id = ?").run(
          it.quantity,
          it.variant_id
        );
      }
      db.prepare(
        `UPDATE orders
         SET order_status = 'cancelled',
             admin_notes = TRIM(admin_notes || ' [Auto-cancelled: Bank transfer window expired]'),
             updated_at = ?
         WHERE id = ?`
      ).run(now, row.id);
    }
    db.exec("COMMIT");
    return stale.length;
  } catch {
    db.exec("ROLLBACK");
    return 0;
  }
}

export function getCategories(includeInactive = false): CategoryDTO[] {
  const db = ensureSeeded();
  const where = includeInactive ? "" : "WHERE c.is_active = 1";
  const rows = db
    .prepare(
      `
      SELECT c.*, COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
      ${where}
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    slug: String(r.slug),
    description: String(r.description),
    image: String(r.image),
    sort_order: Number(r.sort_order),
    is_active: Boolean(r.is_active),
    product_count: Number(r.product_count ?? 0),
  }));
}

function hydrateProducts(rows: Array<Record<string, unknown>>): ProductDTO[] {
  if (rows.length === 0) return [];
  const db = ensureSeeded();
  const ids = rows.map((r) => Number(r.id));
  const placeholders = ids.map(() => "?").join(",");
  const variantRows = db
    .prepare(
      `SELECT * FROM product_variants WHERE product_id IN (${placeholders}) ORDER BY is_default DESC, price ASC, id ASC`
    )
    .all(...ids) as Array<Record<string, unknown>>;

  const variantsByProduct = new Map<number, VariantDTO[]>();
  for (const v of variantRows) {
    const pid = Number(v.product_id);
    const list = variantsByProduct.get(pid) ?? [];
    list.push({
      id: Number(v.id),
      product_id: pid,
      sku: String(v.sku),
      title: String(v.title),
      storage: String(v.storage ?? ""),
      color_name: String(v.color_name ?? ""),
      color_hex: String(v.color_hex ?? ""),
      price: Number(v.price),
      cost_price: Number(v.cost_price ?? 0),
      compare_at_price: v.compare_at_price !== null ? Number(v.compare_at_price) : null,
      stock: Number(v.stock),
      is_default: Boolean(v.is_default),
    });
    variantsByProduct.set(pid, list);
  }

  return rows.map((r) => {
    const id = Number(r.id);
    const variants = variantsByProduct.get(id) ?? [];
    const prices = variants.map((v) => v.price);
    const minPrice = prices.length ? Math.min(...prices) : 0;
    const maxPrice = prices.length ? Math.max(...prices) : 0;
    const totalStock = variants.reduce((acc, v) => acc + v.stock, 0);

    let images: string[] = [];
    let specs: ProductSpec[] = [];
    try {
      images = JSON.parse(String(r.images_json || "[]"));
    } catch {
      images = [];
    }
    try {
      specs = JSON.parse(String(r.specs_json || "[]"));
    } catch {
      specs = [];
    }

    return {
      id,
      category_id: Number(r.category_id),
      category_name: String(r.category_name ?? ""),
      category_slug: String(r.category_slug ?? ""),
      name: String(r.name),
      slug: String(r.slug),
      brand: String(r.brand),
      short_description: String(r.short_description),
      description: String(r.description),
      condition_label: String(r.condition_label),
      warranty_info: String(r.warranty_info),
      trcsl_approved: Boolean(r.trcsl_approved ?? 1),
      region_spec: String(r.region_spec ?? ""),
      is_preorder: Boolean(r.is_preorder ?? 0),
      preorder_eta: String(r.preorder_eta ?? ""),
      images,
      specs,
      is_featured: Boolean(r.is_featured),
      is_flash_deal: Boolean(r.is_flash_deal),
      is_active: Boolean(r.is_active),
      rating_avg: Number(r.rating_avg ?? 5),
      review_count: Number(r.review_count ?? 0),
      created_at: String(r.created_at),
      variants,
      min_price: minPrice,
      max_price: maxPrice,
      total_stock: totalStock,
    };
  });
}

export interface ProductFilter {
  category?: string;
  brand?: string;
  search?: string;
  featured?: boolean;
  flashDeal?: boolean;
  inStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort?: "featured" | "price_asc" | "price_desc" | "newest" | "rating";
  includeInactive?: boolean;
}

export function getProducts(filter: ProductFilter = {}): ProductDTO[] {
  const db = ensureSeeded();
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (!filter.includeInactive) {
    conditions.push("p.is_active = 1");
  }
  if (filter.category && filter.category !== "all") {
    conditions.push("c.slug = ?");
    params.push(filter.category);
  }
  if (filter.brand && filter.brand !== "all") {
    conditions.push("LOWER(p.brand) = LOWER(?)");
    params.push(filter.brand);
  }
  if (filter.search) {
    const q = `%${filter.search.trim()}%`;
    conditions.push(
      "(p.name LIKE ? OR p.brand LIKE ? OR p.short_description LIKE ? OR c.name LIKE ?)"
    );
    params.push(q, q, q, q);
  }
  if (filter.featured) {
    conditions.push("p.is_featured = 1");
  }
  if (filter.flashDeal) {
    conditions.push("p.is_flash_deal = 1");
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const rows = db
    .prepare(
      `
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      ${where}
      ORDER BY p.is_featured DESC, p.id DESC
    `
    )
    .all(...params) as Array<Record<string, unknown>>;

  let list = hydrateProducts(rows);

  if (filter.inStock) {
    list = list.filter((p) => p.total_stock > 0);
  }
  if (typeof filter.minPrice === "number" && !Number.isNaN(filter.minPrice)) {
    list = list.filter((p) => p.min_price >= filter.minPrice!);
  }
  if (typeof filter.maxPrice === "number" && !Number.isNaN(filter.maxPrice)) {
    list = list.filter((p) => p.min_price <= filter.maxPrice!);
  }

  switch (filter.sort) {
    case "price_asc":
      list.sort((a, b) => a.min_price - b.min_price);
      break;
    case "price_desc":
      list.sort((a, b) => b.min_price - a.min_price);
      break;
    case "rating":
      list.sort((a, b) => b.rating_avg - a.rating_avg);
      break;
    case "newest":
      list.sort((a, b) => b.id - a.id);
      break;
    default:
      list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.id - b.id);
  }

  return list;
}

export function getProductBySlug(slug: string): ProductDTO | null {
  const db = ensureSeeded();
  const row = db
    .prepare(
      `
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.slug = ?
    `
    )
    .get(slug) as Record<string, unknown> | undefined;

  if (!row) return null;
  return hydrateProducts([row])[0] ?? null;
}

export function getProductById(id: number): ProductDTO | null {
  const db = ensureSeeded();
  const row = db
    .prepare(
      `
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.id = ?
    `
    )
    .get(id) as Record<string, unknown> | undefined;

  if (!row) return null;
  return hydrateProducts([row])[0] ?? null;
}

export function getReviewsForProduct(productId: number, includeUnapproved = false): ReviewDTO[] {
  const db = ensureSeeded();
  const where = includeUnapproved
    ? "WHERE r.product_id = ?"
    : "WHERE r.product_id = ? AND r.is_approved = 1";
  const rows = db
    .prepare(`SELECT r.* FROM reviews r ${where} ORDER BY r.id DESC`)
    .all(productId) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: Number(r.id),
    product_id: Number(r.product_id),
    user_id: r.user_id !== null ? Number(r.user_id) : null,
    author_name: String(r.author_name),
    rating: Number(r.rating),
    title: String(r.title),
    comment: String(r.comment),
    verified_purchase: Boolean(r.verified_purchase ?? 0),
    is_approved: Boolean(r.is_approved),
    created_at: String(r.created_at),
  }));
}

export function getQuestionsForProduct(
  productId: number,
  includeUnanswered = false
): ProductQuestionDTO[] {
  const db = ensureSeeded();
  const where = includeUnanswered
    ? "WHERE q.product_id = ?"
    : "WHERE q.product_id = ? AND q.is_public = 1";
  const rows = db
    .prepare(`SELECT q.* FROM product_questions q ${where} ORDER BY q.id DESC`)
    .all(productId) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: Number(r.id),
    product_id: Number(r.product_id),
    author_name: String(r.author_name),
    question: String(r.question),
    answer: String(r.answer ?? ""),
    answered_by: String(r.answered_by ?? ""),
    is_public: Boolean(r.is_public),
    created_at: String(r.created_at),
    answered_at: String(r.answered_at ?? ""),
  }));
}

function hydrateOrders(rows: Array<Record<string, unknown>>): OrderDTO[] {
  if (rows.length === 0) return [];
  const db = ensureSeeded();
  const ids = rows.map((r) => Number(r.id));
  const placeholders = ids.map(() => "?").join(",");
  const itemRows = db
    .prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`)
    .all(...ids) as Array<Record<string, unknown>>;

  const itemsByOrder = new Map<number, OrderItemDTO[]>();
  for (const it of itemRows) {
    const oid = Number(it.order_id);
    const list = itemsByOrder.get(oid) ?? [];
    list.push({
      id: Number(it.id),
      order_id: oid,
      product_id: Number(it.product_id),
      variant_id: Number(it.variant_id),
      product_name: String(it.product_name),
      variant_title: String(it.variant_title),
      sku: String(it.sku),
      image: String(it.image),
      unit_price: Number(it.unit_price),
      unit_cost: Number(it.unit_cost ?? 0),
      quantity: Number(it.quantity),
      line_total: Number(it.line_total),
      imei_serial: String(it.imei_serial ?? ""),
    });
    itemsByOrder.set(oid, list);
  }

  return rows.map((r) => {
    const id = Number(r.id);
    return {
      id,
      order_number: String(r.order_number),
      user_id: r.user_id !== null ? Number(r.user_id) : null,
      customer_name: String(r.customer_name),
      customer_email: String(r.customer_email),
      customer_phone: String(r.customer_phone),
      payment_method: String(r.payment_method) as OrderDTO["payment_method"],
      payment_status: String(r.payment_status),
      order_status: String(r.order_status),
      delivery_address: String(r.delivery_address),
      delivery_city: String(r.delivery_city),
      delivery_district: String(r.delivery_district),
      pickup_date: String(r.pickup_date),
      pickup_slot: String(r.pickup_slot),
      bank_reference: String(r.bank_reference),
      bank_slip_url: String(r.bank_slip_url),
      bank_verified_note: String(r.bank_verified_note),
      access_token: String(r.access_token ?? ""),
      courier_name: String(r.courier_name ?? ""),
      tracking_number: String(r.tracking_number ?? ""),
      order_source: String(r.order_source ?? "online"),
      expires_at: String(r.expires_at ?? ""),
      subtotal: Number(r.subtotal),
      discount_amount: Number(r.discount_amount),
      coupon_code: String(r.coupon_code),
      shipping_fee: Number(r.shipping_fee),
      total_amount: Number(r.total_amount),
      customer_notes: String(r.customer_notes),
      admin_notes: String(r.admin_notes),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
      items: itemsByOrder.get(id) ?? [],
    };
  });
}

export function getOrderByNumber(orderNumber: string): OrderDTO | null {
  const db = ensureSeeded();
  const row = db
    .prepare("SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?)")
    .get(orderNumber.trim()) as Record<string, unknown> | undefined;
  if (!row) return null;
  return hydrateOrders([row])[0] ?? null;
}

export function getOrders(options: {
  userId?: number;
  status?: string;
  paymentMethod?: string;
  search?: string;
} = {}): OrderDTO[] {
  const db = ensureSeeded();
  expireStalePendingOrders();

  const conds: string[] = [];
  const params: (string | number)[] = [];

  if (options.userId) {
    conds.push("user_id = ?");
    params.push(options.userId);
  }
  if (options.status && options.status !== "all") {
    conds.push("order_status = ?");
    params.push(options.status);
  }
  if (options.paymentMethod && options.paymentMethod !== "all") {
    conds.push("payment_method = ?");
    params.push(options.paymentMethod);
  }
  if (options.search) {
    const q = `%${options.search.trim()}%`;
    conds.push(
      "(order_number LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ? OR customer_email LIKE ? OR tracking_number LIKE ?)"
    );
    params.push(q, q, q, q, q);
  }

  const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
  const rows = db
    .prepare(`SELECT * FROM orders ${where} ORDER BY id DESC`)
    .all(...params) as Array<Record<string, unknown>>;

  return hydrateOrders(rows);
}

export function getAnalyticsSummary() {
  const db = ensureSeeded();
  expireStalePendingOrders();

  const totals = db
    .prepare(
      `
      SELECT
        COUNT(*) as total_orders,
        COALESCE(SUM(CASE WHEN order_status != 'cancelled' THEN total_amount ELSE 0 END), 0) as total_revenue,
        COALESCE(SUM(CASE WHEN payment_method = 'bank_transfer' AND payment_status = 'awaiting_verification' THEN 1 ELSE 0 END), 0) as pending_bank_verifications,
        COALESCE(SUM(CASE WHEN order_status IN ('pending', 'confirmed', 'packed') THEN 1 ELSE 0 END), 0) as active_fulfillment
      FROM orders
    `
    )
    .get() as Record<string, unknown>;

  const costAgg = db
    .prepare(
      `
      SELECT COALESCE(SUM(oi.unit_cost * oi.quantity), 0) as total_cost
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.order_status != 'cancelled'
    `
    )
    .get() as { total_cost: number };

  const totalRevenue = Number(totals.total_revenue ?? 0);
  const totalCost = Number(costAgg.total_cost ?? 0);
  const netProfit = Math.max(0, totalRevenue - totalCost);
  const profitMarginPct =
    totalRevenue > 0 ? Number(((netProfit / totalRevenue) * 100).toFixed(1)) : 0;

  const customerCount = db
    .prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'customer'")
    .get() as { cnt: number };

  const productStats = db
    .prepare(
      `
      SELECT
        COUNT(DISTINCT p.id) as total_products,
        COALESCE(SUM(v.stock), 0) as total_units
      FROM products p
      LEFT JOIN product_variants v ON v.product_id = p.id
      WHERE p.is_active = 1
    `
    )
    .get() as { total_products: number; total_units: number };

  const crmCounts = {
    open_questions: Number(
      (db.prepare("SELECT COUNT(*) as cnt FROM product_questions WHERE answer = ''").get() as { cnt: number }).cnt
    ),
    pending_trade_ins: Number(
      (db.prepare("SELECT COUNT(*) as cnt FROM trade_in_leads WHERE status = 'new'").get() as { cnt: number }).cnt
    ),
    stock_alerts: Number(
      (db.prepare("SELECT COUNT(*) as cnt FROM stock_alerts WHERE notified = 0").get() as { cnt: number }).cnt
    ),
    unread_contacts: Number(
      (db.prepare("SELECT COUNT(*) as cnt FROM contact_messages WHERE status = 'unread'").get() as { cnt: number }).cnt
    ),
    subscribers: Number(
      (db.prepare("SELECT COUNT(*) as cnt FROM subscribers").get() as { cnt: number }).cnt
    ),
  };

  const lowStock = db
    .prepare(
      `
      SELECT v.id, v.sku, v.title, v.stock, v.price, p.name as product_name, p.slug as product_slug
      FROM product_variants v
      JOIN products p ON p.id = v.product_id
      WHERE v.stock <= 6 AND p.is_active = 1
      ORDER BY v.stock ASC
      LIMIT 8
    `
    )
    .all() as Array<Record<string, unknown>>;

  const paymentBreakdown = db
    .prepare(
      `
      SELECT payment_method, COUNT(*) as count, COALESCE(SUM(total_amount), 0) as revenue
      FROM orders
      WHERE order_status != 'cancelled'
      GROUP BY payment_method
    `
    )
    .all() as Array<{ payment_method: string; count: number; revenue: number }>;

  const categorySales = db
    .prepare(
      `
      SELECT c.name as category_name, COALESCE(SUM(oi.line_total), 0) as revenue, COALESCE(SUM(oi.quantity), 0) as units
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id AND o.order_status != 'cancelled'
      JOIN products p ON p.id = oi.product_id
      JOIN categories c ON c.id = p.category_id
      GROUP BY c.id
      ORDER BY revenue DESC
    `
    )
    .all() as Array<{ category_name: string; revenue: number; units: number }>;

  return {
    total_orders: Number(totals.total_orders ?? 0),
    total_revenue: totalRevenue,
    total_cost: totalCost,
    net_profit: netProfit,
    profit_margin_pct: profitMarginPct,
    pending_bank_verifications: Number(totals.pending_bank_verifications ?? 0),
    active_fulfillment: Number(totals.active_fulfillment ?? 0),
    total_customers: Number(customerCount.cnt ?? 0),
    total_products: Number(productStats.total_products ?? 0),
    total_units: Number(productStats.total_units ?? 0),
    crm: crmCounts,
    low_stock: lowStock.map((r) => ({
      id: Number(r.id),
      sku: String(r.sku),
      title: String(r.title),
      stock: Number(r.stock),
      price: Number(r.price),
      product_name: String(r.product_name),
      product_slug: String(r.product_slug),
    })),
    payment_breakdown: paymentBreakdown,
    category_sales: categorySales,
  };
}
