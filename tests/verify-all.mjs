import test from "node:test";
import assert from "node:assert/strict";

const BASE = process.env.TEST_BASE_URL || "http://127.0.0.1:3099";

async function loginAs(email, password) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200, `Login failed for ${email}`);
  const setCookie = res.headers.get("set-cookie") || "";
  const cookie = setCookie.split(";")[0];
  assert.ok(cookie.includes("ipalace_session="), "Missing session cookie");
  return cookie;
}

test("1. Security Headers, Legal Pages, SEO & PWA Routes", async () => {
  const home = await fetch(`${BASE}/`);
  assert.equal(home.status, 200);
  assert.equal(home.headers.get("x-frame-options"), "SAMEORIGIN");
  assert.equal(home.headers.get("x-content-type-options"), "nosniff");

  for (const path of [
    "/privacy-policy",
    "/terms",
    "/warranty-policy",
    "/refund-policy",
    "/about",
    "/contact",
    "/faq",
    "/forgot-password",
    "/reset-password",
  ]) {
    const r = await fetch(`${BASE}${path}`);
    assert.equal(r.status, 200, `Expected 200 on ${path}`);
  }

  const sitemap = await fetch(`${BASE}/sitemap.xml`);
  assert.equal(sitemap.status, 200);
  const smText = await sitemap.text();
  assert.ok(smText.includes("/product/iphone-16-pro-max"), "Sitemap missing flagship iPhone");

  const robots = await fetch(`${BASE}/robots.txt`);
  assert.equal(robots.status, 200);
  const rbText = await robots.text();
  assert.ok(rbText.includes("/admin"), "robots.txt should disallow /admin");

  const manifest = await fetch(`${BASE}/manifest.webmanifest`);
  assert.equal(manifest.status, 200);
  const mf = await manifest.json();
  assert.equal(mf.short_name, "iPalace");

  const icon = await fetch(`${BASE}/icon`);
  assert.equal(icon.status, 200);
  assert.ok((icon.headers.get("content-type") || "").includes("image/png"));

  const prodPage = await fetch(`${BASE}/product/iphone-16-pro-max`);
  assert.equal(prodPage.status, 200);
  const prodHtml = await prodPage.text();
  assert.ok(prodHtml.includes("application/ld+json"), "Missing JSON-LD on product page");
  assert.ok(prodHtml.includes("og:image"), "Missing OpenGraph image on product page");
});

test("2. IDOR Protection & Upload Security", async () => {
  const unauth1 = await fetch(`${BASE}/api/orders/IP-2026-1001`);
  assert.equal(unauth1.status, 403, "Unauthenticated order read must be 403");

  const unauth2 = await fetch(`${BASE}/api/orders/IP-2026-1001?direct=1`);
  assert.equal(unauth2.status, 403, "direct=1 bypass must be 403");

  const unauthSlip = await fetch(`${BASE}/api/orders/IP-2026-1001`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "upload_slip", bank_reference: "FAKE" }),
  });
  assert.equal(unauthSlip.status, 403, "Unauthenticated slip upload must be 403");

  // Fake PNG bytes must be rejected by magic-bytes verifier
  const badFd = new FormData();
  badFd.append("file", new Blob(["not a real png file at all"], { type: "image/png" }), "fake.png");
  const badUp = await fetch(`${BASE}/api/upload`, { method: "POST", body: badFd });
  assert.equal(badUp.status, 400, "Fake file signature must be rejected");

  // Product upload unauthenticated must be rejected
  const prodFd = new FormData();
  const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0]);
  prodFd.append("file", new Blob([pngHeader], { type: "image/png" }), "prod.png");
  prodFd.append("purpose", "product");
  const unauthProdUp = await fetch(`${BASE}/api/upload`, { method: "POST", body: prodFd });
  assert.equal(unauthProdUp.status, 403, "Unauthenticated product upload must be 403");

  // Private slip upload succeeds and is access-gated on GET
  const slipFd = new FormData();
  slipFd.append("file", new Blob([pngHeader], { type: "image/png" }), "slip.png");
  const slipUp = await fetch(`${BASE}/api/upload`, { method: "POST", body: slipFd });
  assert.equal(slipUp.status, 200);
  const slipData = await slipUp.json();
  assert.equal(slipData.isPrivate, true);

  const publicReadSlip = await fetch(`${BASE}${slipData.url}`);
  assert.equal(publicReadSlip.status, 403, "Private bank slip must not be publicly readable");
});

test("3. Outstation COD Cap, Order Creation, Token Verification & Customer Cancel", async () => {
  const prodsRes = await fetch(`${BASE}/api/products`);
  const { products } = await prodsRes.json();
  const iphone = products.find((p) => p.min_price >= 200000 && p.variants[0]?.stock > 1);
  assert.ok(iphone, "Expected an in-stock high-value iPhone");
  const variant = iphone.variants[0];
  const initialStock = variant.stock;

  // Outstation COD > Rs. 150,000 must fail cleanly
  const blockedCod = await fetch(`${BASE}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer_name: "Test Outstation",
      customer_email: "outstation@example.lk",
      customer_phone: "0771234567",
      payment_method: "cod",
      delivery_address: "12 Main St",
      delivery_city: "Jaffna",
      delivery_district: "Jaffna",
      items: [{ variantId: variant.id, quantity: 1 }],
    }),
  });
  assert.equal(blockedCod.status, 400, "High-value outstation COD should be capped");

  // Place valid Store Pickup order
  const okOrderRes = await fetch(`${BASE}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer_name: "Test Pickup",
      customer_email: "pickup@example.lk",
      customer_phone: "0777654321",
      payment_method: "store_pickup",
      pickup_date: "2026-12-20",
      pickup_slot: "2:00 PM - 4:00 PM",
      items: [{ variantId: variant.id, quantity: 1 }],
    }),
  });
  assert.equal(okOrderRes.status, 201);
  const { order } = await okOrderRes.json();
  assert.ok(order.access_token, "Order must include secure access_token");

  // Token-authenticated read succeeds
  const tokRead = await fetch(
    `${BASE}/api/orders/${order.order_number}?token=${encodeURIComponent(order.access_token)}`
  );
  assert.equal(tokRead.status, 200);

  // Customer cancels pending order & stock restores
  const cancelRes = await fetch(`${BASE}/api/orders/${order.order_number}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "cancel_order",
      access_token: order.access_token,
      reason: "Automated test cleanup",
    }),
  });
  assert.equal(cancelRes.status, 200);
  const cancelled = await cancelRes.json();
  assert.equal(cancelled.order.order_status, "cancelled");

  const afterProd = await fetch(`${BASE}/api/products/${iphone.id}`).then((r) => r.json());
  const restoredVariant = afterProd.product.variants.find((v) => v.id === variant.id);
  assert.equal(restoredVariant.stock, initialStock, "Stock must be restored on customer cancel");
});

test("4. Customer Engagement APIs, Review Moderation, Password Reset & Synced Cart", async () => {
  const alertRes = await fetch(`${BASE}/api/stock-alerts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ product_id: 1, email: "alert@example.lk" }),
  });
  assert.equal(alertRes.status, 201);

  const subRes = await fetch(`${BASE}/api/subscribers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "vip@example.lk", source: "test" }),
  });
  assert.equal(subRes.status, 201);

  const qaRes = await fetch(`${BASE}/api/questions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ product_id: 1, author_name: "Nimal", question: "Is eSIM supported on Dialog?" }),
  });
  assert.equal(qaRes.status, 201);

  const tradeRes = await fetch(`${BASE}/api/trade-in`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer_name: "Dinesh",
      customer_phone: "0779998888",
      current_model: "iPhone 14 Pro",
      condition_grade: "mint",
      estimated_value: 195000,
    }),
  });
  assert.equal(tradeRes.status, 201);

  const contactRes = await fetch(`${BASE}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Saman",
      email: "saman@example.lk",
      subject: "Bulk Order",
      message: "Looking for 3 sealed iPhone 16 Pro units.",
    }),
  });
  assert.equal(contactRes.status, 201);

  // Guest review goes into moderation queue
  const revRes = await fetch(`${BASE}/api/products/1/reviews`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      author_name: "Guest Reviewer",
      rating: 5,
      title: "Great",
      comment: "Looks awesome",
    }),
  });
  assert.equal(revRes.status, 200);
  const revData = await revRes.json();
  assert.equal(revData.pendingModeration, true);

  // Forgot password endpoint works cleanly
  const forgotRes = await fetch(`${BASE}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "kasun@example.lk" }),
  });
  assert.equal(forgotRes.status, 200);

  // Cross-device cart sync for logged-in customer
  const custCookie = await loginAs("kasun@example.lk", "Customer@123");
  const putCart = await fetch(`${BASE}/api/cart`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: custCookie },
    body: JSON.stringify({ items: [{ variantId: 1, quantity: 2 }] }),
  });
  assert.equal(putCart.status, 200);
  const getCart = await fetch(`${BASE}/api/cart`, { headers: { Cookie: custCookie } });
  const cartData = await getCart.json();
  assert.equal(cartData.items.length, 1);
  // Clear synced cart after test
  await fetch(`${BASE}/api/cart`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: custCookie },
    body: JSON.stringify({ items: [] }),
  });
});

test("5. Admin Profit Analytics, Walk-In POS, IMEI/Courier, Exports, Backup, Staff & Isolation", async () => {
  const adminCookie = await loginAs("admin@ipalace.lk", "Admin@123");

  const ovRes = await fetch(`${BASE}/api/admin/overview`, { headers: { Cookie: adminCookie } });
  assert.equal(ovRes.status, 200);
  const ov = await ovRes.json();
  assert.equal(typeof ov.summary.net_profit, "number");
  assert.equal(typeof ov.summary.profit_margin_pct, "number");
  assert.ok(ov.summary.crm, "Missing CRM counts in overview");

  // CSV Accounting export
  const csvRes = await fetch(`${BASE}/api/admin/export?type=accounting`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(csvRes.status, 200);
  const csv = await csvRes.text();
  assert.ok(csv.includes("Est. Net Profit (LKR)"));

  // SQLite Backup download
  const bakRes = await fetch(`${BASE}/api/admin/export?type=backup`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(bakRes.status, 200);
  const bakBuf = Buffer.from(await bakRes.arrayBuffer());
  assert.equal(bakBuf.subarray(0, 15).toString("ascii"), "SQLite format 3");

  // Staff list & Audit/CRM bundle
  const staffRes = await fetch(`${BASE}/api/admin/staff`, { headers: { Cookie: adminCookie } });
  assert.equal(staffRes.status, 200);
  const auditRes = await fetch(`${BASE}/api/admin/audit`, { headers: { Cookie: adminCookie } });
  assert.equal(auditRes.status, 200);
  const audit = await auditRes.json();
  assert.ok(Array.isArray(audit.auditLogs));
  assert.ok(Array.isArray(audit.notifications));

  // Admin page strict isolation from customer chrome
  const adminHtml = await fetch(`${BASE}/admin`, { headers: { Cookie: adminCookie } }).then((r) =>
    r.text()
  );
  assert.ok(!adminHtml.includes("WhatsApp"), "Admin page must not render customer WhatsApp FAB");
  assert.ok(!adminHtml.includes("Open shopping bag"), "Admin page must not render customer cart");
});

test("6. AI Concierge (Zero-Token FAQ/Greeting, Scoped iPhone Recommendations & Secret Hygiene)", async () => {
  // Public storefront API must never expose ai_api_key
  const sf = await fetch(`${BASE}/api/storefront`).then((r) => r.json());
  assert.equal(sf.settings.ai_api_key, undefined, "Public storefront must strip ai_api_key");

  // Greeting must use 0 tokens and return no spammy product cards
  const hiRes = await fetch(`${BASE}/api/concierge`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "helloo" }),
  });
  assert.equal(hiRes.status, 200);
  const hiData = await hiRes.json();
  assert.equal(hiData.mode, "zero_token_faq");
  assert.equal(hiData.tokensUsed, 0);
  assert.equal(hiData.products.length, 0);

  // Zero-token FAQ test
  const faqRes = await fetch(`${BASE}/api/concierge`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "Where is your showroom located?" }),
  });
  assert.equal(faqRes.status, 200);
  const faqData = await faqRes.json();
  assert.equal(faqData.mode, "zero_token_faq");
  assert.equal(faqData.tokensUsed, 0);
  assert.ok(faqData.reply.includes("Kollupitiya"));

  // Scoped iPhone under 300k test — must NOT include speakers or >300k phones
  const aiRes = await fetch(`${BASE}/api/concierge`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "iPhone under Rs. 300,000?" }),
  });
  assert.equal(aiRes.status, 200);
  const aiData = await aiRes.json();
  assert.ok(aiData.reply && aiData.reply.length > 10);
  assert.ok(Array.isArray(aiData.products) && aiData.products.length > 0);
  for (const p of aiData.products) {
    assert.equal(p.category_name, "Brand New iPhones", `Unexpected category: ${p.category_name}`);
    assert.ok(p.min_price <= 300000, `Unexpected price > 300k: ${p.min_price}`);
  }
});

test("7. Admin Seasonal Studio (1-Click Switcher, Live Storefront Reflection & Admin Isolation)", async () => {
  const adminCookie = await loginAs("admin@ipalace.lk", "Admin@123");

  // Switch live storefront to Avurudu season via Admin Settings
  const patchAv = await fetch(`${BASE}/api/admin/settings`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({
      season_id: "avurudu",
      season_effects_enabled: "1",
      season_intensity: "subtle",
      season_badge_text: "Avurudu Special",
      season_banner_text: "Avurudu Sealed iPhone Offers Live Now!",
    }),
  });
  assert.equal(patchAv.status, 200);

  const homeHtml = await fetch(`${BASE}/`).then((r) => r.text());
  assert.ok(homeHtml.includes("Avurudu Sealed iPhone Offers Live Now!"), "Storefront should show active season banner");
  assert.ok(homeHtml.includes("Avurudu Special"), "Storefront product cards should show active seasonal badge");

  // Admin page must remain isolated from storefront seasonal overlays
  const adminHtml = await fetch(`${BASE}/admin`, { headers: { Cookie: adminCookie } }).then((r) =>
    r.text()
  );
  assert.ok(!adminHtml.includes("seasonal-particle-fall"), "Admin page must not render customer seasonal overlay");

  // Restore Christmas preset for current December season
  await fetch(`${BASE}/api/admin/settings`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({
      season_id: "christmas",
      season_effects_enabled: "1",
      season_intensity: "subtle",
      season_banner_text:
        "🎄 Season's Greetings from iPalace! Brand New Sealed iPhones & Festive Gift Bundles — Free Islandwide Delivery",
      season_cutoff_text: "Order before Dec 23 for Christmas Eve Delivery",
      season_badge_text: "🎄 Christmas Gift Pick",
      season_countdown_end: "2026-12-25T23:59:00",
      season_promo_code: "IPALACE5000",
      season_promo_label: "Rs. 5,000 Christmas Gift Savings (Min Rs. 150,000)",
      season_scratch_enabled: "1",
    }),
  });
});
