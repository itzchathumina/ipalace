import crypto from "node:crypto";
import { hashPassword } from "./auth";
import { getRawDb } from "./db";
import type { DatabaseSync } from "node:sqlite";

function backfillDefaults(db: DatabaseSync) {
  // Ensure new settings exist on migrated databases
  const extraSettings: Record<string, string> = {
    shipping_colombo: "450",
    shipping_suburbs: "600",
    shipping_outstation: "950",
    cod_max_outstation: "150000",
    bank_expiry_hours: "48",
    ga4_id: "",
    meta_pixel_id: "",
    tiktok_pixel_id: "",
    koko_enabled: "0",
    mintpay_enabled: "0",
    payhere_enabled: "0",
    ai_enabled: "1",
    ai_model: "gemma-4-26b-a4b-it",
    ai_api_key: "",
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
  };
  const insertSetting = db.prepare(
    "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)"
  );
  for (const [k, v] of Object.entries(extraSettings)) {
    insertSetting.run(k, v);
  }

  // Backfill realistic cost_price for variants missing it
  db.exec(
    "UPDATE product_variants SET cost_price = CAST(ROUND(price * 0.84) AS INTEGER) WHERE cost_price = 0"
  );

  // Backfill unit_cost on existing order items
  db.exec(
    "UPDATE order_items SET unit_cost = CAST(ROUND(unit_price * 0.84) AS INTEGER) WHERE unit_cost = 0"
  );

  // Backfill region_spec & trcsl_approved for Apple iPhones
  db.exec(
    `UPDATE products
     SET region_spec = 'ZP/A · Dual SIM (Physical + eSIM)', trcsl_approved = 1
     WHERE region_spec = '' AND LOWER(name) LIKE '%iphone%'`
  );

  // Mark seeded admin/customer accounts verified
  db.exec(
    "UPDATE users SET email_verified = 1 WHERE email IN ('admin@ipalace.lk', 'kasun@example.lk')"
  );

  // Backfill secure access_token on any legacy orders
  const missingTokenOrders = db
    .prepare("SELECT id FROM orders WHERE access_token = ''")
    .all() as Array<{ id: number }>;
  const updTok = db.prepare("UPDATE orders SET access_token = ? WHERE id = ?");
  for (const row of missingTokenOrders) {
    updTok.run(crypto.randomBytes(16).toString("hex"), row.id);
  }

  // Backfill realistic IMEI on demo order items if blank
  db.exec(
    `UPDATE order_items
     SET imei_serial = '35489211' || printf('%07d', id * 13791 % 9999999)
     WHERE imei_serial = '' AND LOWER(product_name) LIKE '%iphone%'`
  );

  // Seed initial verified Q&A entries if empty
  const qCount = db
    .prepare("SELECT COUNT(*) as cnt FROM product_questions")
    .get() as { cnt: number };
  if (qCount.cnt === 0) {
    const firstIphone = db
      .prepare("SELECT id FROM products WHERE LOWER(name) LIKE '%iphone%' ORDER BY id ASC LIMIT 1")
      .get() as { id: number } | undefined;
    if (firstIphone) {
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO product_questions (product_id, author_name, question, answer, answered_by, is_public, created_at, answered_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
      ).run(
        firstIphone.id,
        "Tharindu P.",
        "Is this unit TRCSL approved and factory sealed with green Apple pull tabs?",
        "Yes! Every Brand New iPhone listed online at iPalace is 100% factory sealed with intact Apple pull tabs, unactivated, and TRCSL approved. You can verify the serial live at checkcoverage.apple.com before paying at Store Pickup.",
        "iPalace Specialist",
        now,
        now
      );
    }
  }
}

export function ensureSeeded() {
  const db = getRawDb();
  if (globalThis.__ipalaceSeeded) return db;

  const existingUsers = db
    .prepare("SELECT COUNT(*) as cnt FROM users")
    .get() as { cnt: number };

  if (existingUsers.cnt > 0) {
    backfillDefaults(db);
    globalThis.__ipalaceSeeded = true;
    return db;
  }

  const now = new Date().toISOString();

  // 1. Seed Default Settings
  const defaultSettings: Record<string, string> = {
    store_name: "iPalace",
    store_tagline: "Brand New Sealed iPhones & Genuine Mobile Accessories",
    store_phone: "+94 77 450 8800",
    store_whatsapp: "94774508800",
    store_email: "hello@ipalace.lk",
    store_address: "No. 248, Galle Road, Kollupitiya, Colombo 03, Sri Lanka",
    store_hours: "Mon - Sat: 10:00 AM - 8:00 PM | Sun: 11:00 AM - 6:00 PM",
    cod_fee: "600",
    free_shipping_threshold: "50000",
    bank_name: "Commercial Bank of Ceylon PLC",
    bank_branch: "Kollupitiya Branch",
    bank_account_name: "iPalace Mobile (Pvt) Ltd",
    bank_account_number: "1004 5892 3101",
    bank_secondary: "Sampath Bank (Bambalapitiya) · Acc: 0129 1000 8421 · iPalace Mobile (Pvt) Ltd",
    hero_badge: "100% Brand New Sealed Units Only",
    hero_title: "iPhone 16 Pro Max. Titanium Perfection.",
    hero_subtitle:
      "Factory-sealed Brand New iPhones with official warranty alongside genuine MagSafe power banks, GaN chargers, smart watches, speakers & sapphire protection. No used units—only pure brand-new excellence.",
    announcement_text:
      "Free Islandwide Delivery on orders over Rs. 50,000 • Store Pickup, COD & Bank Transfer available",
  };

  const insertSetting = db.prepare(
    "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)"
  );
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  // 2. Seed Users (Admin + Demo Customer)
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, phone, password_hash, role, default_address, default_city, default_district, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertUser.run(
    "iPalace Admin",
    "admin@ipalace.lk",
    "+94 77 450 8800",
    hashPassword("Admin@123"),
    "admin",
    "No. 248, Galle Road",
    "Colombo 03",
    "Colombo",
    now
  );

  const customerRes = insertUser.run(
    "Kasun Perera",
    "kasun@example.lk",
    "+94 71 234 5678",
    hashPassword("Customer@123"),
    "customer",
    "45/2 Lake Drive, Rajagiriya",
    "Rajagiriya",
    "Colombo",
    now
  );
  const demoCustomerId = Number(customerRes.lastInsertRowid);

  // 3. Seed Categories
  const categoriesData = [
    {
      name: "Brand New iPhones",
      slug: "brand-new-iphones",
      description: "Factory-sealed brand new Apple iPhones with official TRCSL & warranty support.",
      image: "/images/products/iphone-16-pro-max.jpg",
      sort_order: 1,
    },
    {
      name: "Power Banks",
      slug: "power-banks",
      description: "MagSafe wireless & high-speed PD fast charging power banks.",
      image: "/images/products/powerbank-magsafe.jpg",
      sort_order: 2,
    },
    {
      name: "Chargers",
      slug: "chargers",
      description: "Original Apple 20W/35W adapters and Anker/Baseus GaN fast chargers.",
      image: "/images/products/charger-gan.jpg",
      sort_order: 3,
    },
    {
      name: "Cables",
      slug: "cables",
      description: "Braided USB-C to USB-C, 240W PD & Apple MFi Lightning cables.",
      image: "/images/products/cable-braided.jpg",
      sort_order: 4,
    },
    {
      name: "Smart Watches",
      slug: "smart-watches",
      description: "Brand new Apple Watch Series, Ultra & flagship AMOLED smart watches.",
      image: "/images/products/smartwatch-ultra.jpg",
      sort_order: 5,
    },
    {
      name: "Speakers",
      slug: "speakers",
      description: "JBL, Marshall & premium wireless portable Bluetooth speakers.",
      image: "/images/products/speaker-bluetooth.jpg",
      sort_order: 6,
    },
    {
      name: "Phone & Camera Tempered",
      slug: "tempered-glass",
      description: "9H Sapphire phone screen tempered glass & individual camera lens tempered protectors.",
      image: "/images/products/camera-tempered.jpg",
      sort_order: 7,
    },
    {
      name: "Back Covers",
      slug: "back-covers",
      description: "MagSafe clear, liquid silicone, and shockproof aramid back covers.",
      image: "/images/products/back-cover-magsafe.jpg",
      sort_order: 8,
    },
  ];

  const insertCat = db.prepare(`
    INSERT INTO categories (name, slug, description, image, sort_order, is_active)
    VALUES (?, ?, ?, ?, ?, 1)
  `);
  const catIdBySlug: Record<string, number> = {};
  for (const cat of categoriesData) {
    const r = insertCat.run(cat.name, cat.slug, cat.description, cat.image, cat.sort_order);
    catIdBySlug[cat.slug] = Number(r.lastInsertRowid);
  }

  // 4. Seed Products & Variants
  const insertProduct = db.prepare(`
    INSERT INTO products (
      category_id, name, slug, brand, short_description, description,
      condition_label, warranty_info, images_json, specs_json,
      is_featured, is_flash_deal, is_active, rating_avg, review_count, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
  `);

  const insertVariant = db.prepare(`
    INSERT INTO product_variants (
      product_id, sku, title, storage, color_name, color_hex, price, compare_at_price, stock, is_default
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const productsSeed = [
    {
      category: "brand-new-iphones",
      name: "iPhone 16 Pro Max",
      slug: "iphone-16-pro-max",
      brand: "Apple",
      short_description: "6.9\" Super Retina XDR, A18 Pro chip, Camera Control & Grade 5 Titanium.",
      description:
        "Experience the pinnacle of Apple engineering. Every iPhone 16 Pro Max at iPalace is 100% factory-sealed, brand new, never activated, and verified for Sri Lankan networks with official AppleCare warranty support.",
      condition_label: "Brand New (Sealed Box)",
      warranty_info: "1 Year Official Apple International + iPalace Check Warranty",
      images: ["/images/products/iphone-16-pro-max.jpg", "/images/hero-iphone.jpg"],
      specs: [
        { label: "Display", value: "6.9\" LTPO Super Retina XDR OLED, 120Hz ProMotion" },
        { label: "Chipset", value: "Apple A18 Pro (3nm)" },
        { label: "Camera", value: "48MP Fusion + 48MP Ultra Wide + 12MP 5x Tetraprism Telephoto" },
        { label: "Connectivity", value: "5G, Wi-Fi 7, USB-C (USB 3 10Gb/s), MagSafe 25W" },
        { label: "SIM Status", value: "Factory Unlocked (Dual eSIM / Physical + eSIM)" },
      ],
      is_featured: 1,
      is_flash_deal: 1,
      rating_avg: 4.9,
      review_count: 2,
      variants: [
        { sku: "IP16PM-256-DT", title: "256GB · Desert Titanium", storage: "256GB", color_name: "Desert Titanium", color_hex: "#C5A888", price: 419000, compare_at_price: 445000, stock: 12, is_default: 1 },
        { sku: "IP16PM-256-BT", title: "256GB · Black Titanium", storage: "256GB", color_name: "Black Titanium", color_hex: "#2C2C2E", price: 419000, compare_at_price: 445000, stock: 9, is_default: 0 },
        { sku: "IP16PM-512-NT", title: "512GB · Natural Titanium", storage: "512GB", color_name: "Natural Titanium", color_hex: "#9B9890", price: 489000, compare_at_price: 515000, stock: 6, is_default: 0 },
        { sku: "IP16PM-1TB-WT", title: "1TB · White Titanium", storage: "1TB", color_name: "White Titanium", color_hex: "#F2F1ED", price: 565000, compare_at_price: 590000, stock: 3, is_default: 0 },
      ],
    },
    {
      category: "brand-new-iphones",
      name: "iPhone 16 Pro",
      slug: "iphone-16-pro",
      brand: "Apple",
      short_description: "6.3\" ProMotion OLED, A18 Pro chip, 4K 120fps Dolby Vision.",
      description:
        "Compact Pro powerhouse crafted in aerospace-grade titanium. Brand new sealed retail box with unactivated serial number verifiable on checkcoverage.apple.com prior to payment on Store Pickup.",
      condition_label: "Brand New (Sealed Box)",
      warranty_info: "1 Year Official Apple International Warranty",
      images: ["/images/products/iphone-16-pro-max.jpg"],
      specs: [
        { label: "Display", value: "6.3\" Super Retina XDR OLED, 120Hz" },
        { label: "Chipset", value: "Apple A18 Pro" },
        { label: "Video", value: "4K 120 fps Dolby Vision" },
        { label: "Build", value: "Grade 5 Titanium, Ceramic Shield" },
      ],
      is_featured: 1,
      is_flash_deal: 0,
      rating_avg: 5.0,
      review_count: 1,
      variants: [
        { sku: "IP16P-128-DT", title: "128GB · Desert Titanium", storage: "128GB", color_name: "Desert Titanium", color_hex: "#C5A888", price: 349000, compare_at_price: 369000, stock: 10, is_default: 1 },
        { sku: "IP16P-256-BT", title: "256GB · Black Titanium", storage: "256GB", color_name: "Black Titanium", color_hex: "#2C2C2E", price: 385000, compare_at_price: 405000, stock: 7, is_default: 0 },
      ],
    },
    {
      category: "brand-new-iphones",
      name: "iPhone 16",
      slug: "iphone-16",
      brand: "Apple",
      short_description: "A18 Chip, Action Button, Camera Control & Apple Intelligence ready.",
      description:
        "Built from the ground up for Apple Intelligence with a vibrant 48MP Fusion camera and aerospace-grade aluminum enclosure. Brand new sealed units ready for immediate pickup or islandwide delivery.",
      condition_label: "Brand New (Sealed Box)",
      warranty_info: "1 Year Official Apple Warranty",
      images: ["/images/products/iphone-16.jpg"],
      specs: [
        { label: "Display", value: "6.1\" Super Retina XDR OLED" },
        { label: "Chipset", value: "Apple A18 (3nm)" },
        { label: "Camera", value: "48MP Fusion + 12MP Ultra Wide Macro" },
        { label: "Charging", value: "USB-C & 25W MagSafe Wireless" },
      ],
      is_featured: 1,
      is_flash_deal: 0,
      rating_avg: 4.8,
      review_count: 1,
      variants: [
        { sku: "IP16-128-ULT", title: "128GB · Ultramarine", storage: "128GB", color_name: "Ultramarine", color_hex: "#3E5FD9", price: 279000, compare_at_price: 295000, stock: 15, is_default: 1 },
        { sku: "IP16-128-BLK", title: "128GB · Black", storage: "128GB", color_name: "Black", color_hex: "#1C1C1E", price: 279000, compare_at_price: 295000, stock: 11, is_default: 0 },
        { sku: "IP16-256-TL", title: "256GB · Teal", storage: "256GB", color_name: "Teal", color_hex: "#589B9B", price: 315000, compare_at_price: 332000, stock: 8, is_default: 0 },
      ],
    },
    {
      category: "brand-new-iphones",
      name: "iPhone 15",
      slug: "iphone-15",
      brand: "Apple",
      short_description: "Dynamic Island, 48MP Main camera, USB-C & all-day battery life.",
      description:
        "Best-selling brand new sealed iPhone 15 featuring Dynamic Island, color-infused glass back, and universal USB-C charging. Ideal entry into the modern iPhone lineup.",
      condition_label: "Brand New (Sealed Box)",
      warranty_info: "1 Year Official Apple Warranty",
      images: ["/images/products/iphone-15.jpg"],
      specs: [
        { label: "Display", value: "6.1\" Super Retina XDR with Dynamic Island" },
        { label: "Chipset", value: "Apple A16 Bionic" },
        { label: "Port", value: "USB-C" },
      ],
      is_featured: 0,
      is_flash_deal: 1,
      rating_avg: 4.9,
      review_count: 1,
      variants: [
        { sku: "IP15-128-BLK", title: "128GB · Black", storage: "128GB", color_name: "Black", color_hex: "#232325", price: 229000, compare_at_price: 249000, stock: 18, is_default: 1 },
        { sku: "IP15-128-BLU", title: "128GB · Blue", storage: "128GB", color_name: "Blue", color_hex: "#AFC4D6", price: 232000, compare_at_price: 249000, stock: 9, is_default: 0 },
        { sku: "IP15-256-PNK", title: "256GB · Pink", storage: "256GB", color_name: "Pink", color_hex: "#E8B7C2", price: 265000, compare_at_price: 280000, stock: 5, is_default: 0 },
      ],
    },
    {
      category: "power-banks",
      name: "Anker MagGo 10,000mAh Qi2 MagSafe Power Bank",
      slug: "anker-maggo-10000-magsafe-powerbank",
      brand: "Anker",
      short_description: "15W Ultra-fast Qi2 magnetic wireless charging with smart LED display & kickstand.",
      description:
        "Certified Qi2 15W magnetic wireless charging engineered specifically for iPhone 12–16 series. Features an integrated foldable kickstand, smart OLED remaining-time display, and 27W USB-C wired PD output.",
      condition_label: "Brand New (Sealed)",
      warranty_info: "18 Months Anker Replacement Warranty",
      images: ["/images/products/powerbank-magsafe.jpg"],
      specs: [
        { label: "Capacity", value: "10,000mAh" },
        { label: "Wireless Output", value: "15W Qi2 Certified MagSafe" },
        { label: "Wired Output", value: "27W USB-C PD" },
        { label: "Extras", value: "Smart Display + Aluminum Kickstand" },
      ],
      is_featured: 1,
      is_flash_deal: 1,
      rating_avg: 4.9,
      review_count: 1,
      variants: [
        { sku: "PB-ANK-10K-GRY", title: "10,000mAh · Titanium Gray", storage: "10,000mAh", color_name: "Titanium Gray", color_hex: "#505256", price: 21500, compare_at_price: 24900, stock: 24, is_default: 1 },
        { sku: "PB-ANK-10K-WHT", title: "10,000mAh · Glacier White", storage: "10,000mAh", color_name: "Glacier White", color_hex: "#E5E7EB", price: 21500, compare_at_price: 24900, stock: 14, is_default: 0 },
      ],
    },
    {
      category: "power-banks",
      name: "Baseus Blade 20,000mAh 100W PD Fast Power Bank",
      slug: "baseus-20000-100w-powerbank",
      brand: "Baseus",
      short_description: "Ultra-slim 20,000mAh dual USB-C PD power bank for iPhone, iPad & MacBook.",
      description:
        "High-density 20,000mAh portable power station with digital wattage meter, dual USB-C + dual USB-A ports, capable of fast-charging an iPhone 16 Pro Max 4 times over.",
      condition_label: "Brand New (Sealed)",
      warranty_info: "1 Year iPalace Warranty",
      images: ["/images/products/powerbank-magsafe.jpg"],
      specs: [
        { label: "Capacity", value: "20,000mAh" },
        { label: "Max Output", value: "100W Power Delivery" },
        { label: "Ports", value: "2x USB-C + 2x USB-A" },
      ],
      is_featured: 0,
      is_flash_deal: 0,
      rating_avg: 4.7,
      review_count: 0,
      variants: [
        { sku: "PB-BAS-20K-BLK", title: "20,000mAh · Stealth Black", storage: "20,000mAh", color_name: "Stealth Black", color_hex: "#18181B", price: 24500, compare_at_price: 28000, stock: 16, is_default: 1 },
      ],
    },
    {
      category: "chargers",
      name: "Apple 20W / 35W Dual USB-C GaN Fast Charger",
      slug: "apple-usb-c-fast-charger",
      brand: "Apple",
      short_description: "100% Genuine Apple UK 3-Pin & Dual USB-C power adapter for rapid iPhone charging.",
      description:
        "Protect your iPhone battery health with genuine Apple power adapters. Delivers 0 to 50% charge in 28 minutes without overheating or voltage spikes.",
      condition_label: "Brand New (Original Box)",
      warranty_info: "1 Year Official Replacement Warranty",
      images: ["/images/products/charger-gan.jpg"],
      specs: [
        { label: "Plug Type", value: "UK 3-Pin (Sri Lanka Standard)" },
        { label: "Safety", value: "Active Thermal & Surge Protection" },
        { label: "Compatibility", value: "All iPhones, iPads, AirPods & Watches" },
      ],
      is_featured: 1,
      is_flash_deal: 0,
      rating_avg: 5.0,
      review_count: 1,
      variants: [
        { sku: "CHG-APL-20W", title: "20W Single USB-C (UK Pin)", storage: "20W", color_name: "White", color_hex: "#F9FAFB", price: 7900, compare_at_price: 9500, stock: 45, is_default: 1 },
        { sku: "CHG-APL-35W-DUAL", title: "35W Dual USB-C Compact", storage: "35W Dual", color_name: "White", color_hex: "#F9FAFB", price: 18500, compare_at_price: 21000, stock: 22, is_default: 0 },
      ],
    },
    {
      category: "chargers",
      name: "UGREEN Nexode 65W 3-Port GaN Pro Charger",
      slug: "ugreen-nexode-65w-gan-charger",
      brand: "UGREEN",
      short_description: "Compact GaN II 3-port fast charger — charge iPhone, Watch & MacBook simultaneously.",
      description:
        "Powered by next-gen GaN II silicon for cooler, smaller, and faster charging across 3 devices at once.",
      condition_label: "Brand New (Sealed)",
      warranty_info: "1 Year Warranty",
      images: ["/images/products/charger-gan.jpg"],
      specs: [
        { label: "Ports", value: "2x USB-C + 1x USB-A" },
        { label: "Total Output", value: "65W Max" },
      ],
      is_featured: 0,
      is_flash_deal: 0,
      rating_avg: 4.8,
      review_count: 0,
      variants: [
        { sku: "CHG-UGR-65W", title: "65W · Space Gray", storage: "65W", color_name: "Space Gray", color_hex: "#6B7280", price: 13900, compare_at_price: 16500, stock: 19, is_default: 1 },
      ],
    },
    {
      category: "cables",
      name: "Anker PowerLine III Flow Braided USB-C Cable",
      slug: "anker-braided-usb-c-cable",
      brand: "Anker",
      short_description: "240W ultra-durable braided USB-C to USB-C / MFi Lightning fast charge & data cable.",
      description:
        "Tested to withstand 25,000+ bends with aerospace aluminum housings. Supports fast charging and high-speed ProRAW transfers on iPhone 15 & 16 series.",
      condition_label: "Brand New (Sealed)",
      warranty_info: "1 Year Warranty",
      images: ["/images/products/cable-braided.jpg"],
      specs: [
        { label: "Power Rating", value: "Up to 240W PD / 60W MFi" },
        { label: "Jacket", value: "Double-Braided Nylon" },
      ],
      is_featured: 0,
      is_flash_deal: 0,
      rating_avg: 4.9,
      review_count: 0,
      variants: [
        { sku: "CBL-ANK-USBC-1M", title: "USB-C to USB-C · 1m Titanium", storage: "1 Meter", color_name: "Titanium", color_hex: "#52525B", price: 4200, compare_at_price: 5000, stock: 50, is_default: 1 },
        { sku: "CBL-ANK-USBC-2M", title: "USB-C to USB-C · 2m Titanium", storage: "2 Meter", color_name: "Titanium", color_hex: "#52525B", price: 5400, compare_at_price: 6500, stock: 30, is_default: 0 },
        { sku: "CBL-ANK-LTG-1M", title: "USB-C to Lightning MFi · 1m", storage: "1 Meter MFi", color_name: "Silver", color_hex: "#D4D4D8", price: 4800, compare_at_price: 5500, stock: 28, is_default: 0 },
      ],
    },
    {
      category: "smart-watches",
      name: "Apple Watch Ultra 2 (Titanium / GPS + Cellular)",
      slug: "apple-watch-ultra-2",
      brand: "Apple",
      short_description: "49mm Grade 5 Titanium, 3000-nit Sapphire display, 36-hour battery & precision GPS.",
      description:
        "The ultimate rugged & luxury smartwatch. Brand new factory-sealed Apple Watch Ultra 2 with dual-frequency GPS, depth gauge, ECG, and seamless iPhone integration.",
      condition_label: "Brand New (Sealed Box)",
      warranty_info: "1 Year Official Apple Warranty",
      images: ["/images/products/smartwatch-ultra.jpg"],
      specs: [
        { label: "Case", value: "49mm Aerospace Titanium" },
        { label: "Water Resistance", value: "100m (EN13319 Dive Certified)" },
        { label: "Display", value: "3000 nits Always-On Retina" },
      ],
      is_featured: 1,
      is_flash_deal: 0,
      rating_avg: 5.0,
      review_count: 1,
      variants: [
        { sku: "AWU2-NAT-TRL", title: "Natural Titanium · Trail Loop", storage: "49mm", color_name: "Orange/Slate", color_hex: "#EA580C", price: 249000, compare_at_price: 269000, stock: 5, is_default: 1 },
        { sku: "AWU2-BLK-OCN", title: "Black Titanium · Ocean Band", storage: "49mm", color_name: "Black", color_hex: "#18181B", price: 255000, compare_at_price: 275000, stock: 4, is_default: 0 },
      ],
    },
    {
      category: "smart-watches",
      name: "Apple Watch Series 10 (GPS)",
      slug: "apple-watch-series-10",
      brand: "Apple",
      short_description: "Thinnest Apple Watch ever with wide-angle OLED & sleep apnea notifications.",
      description:
        "Sleek, featherlight, and faster charging than ever (80% in 30 minutes). Brand new sealed unit.",
      condition_label: "Brand New (Sealed Box)",
      warranty_info: "1 Year Official Apple Warranty",
      images: ["/images/products/smartwatch-ultra.jpg"],
      specs: [
        { label: "Sizes", value: "42mm / 46mm" },
        { label: "Chip", value: "S10 SiP" },
      ],
      is_featured: 0,
      is_flash_deal: 1,
      rating_avg: 4.9,
      review_count: 0,
      variants: [
        { sku: "AWS10-46-JET", title: "46mm · Jet Black Aluminum", storage: "46mm", color_name: "Jet Black", color_hex: "#111827", price: 145000, compare_at_price: 159000, stock: 9, is_default: 1 },
        { sku: "AWS10-42-SLV", title: "42mm · Silver Aluminum", storage: "42mm", color_name: "Silver", color_hex: "#E5E7EB", price: 135000, compare_at_price: 149000, stock: 7, is_default: 0 },
      ],
    },
    {
      category: "speakers",
      name: "JBL Charge 5 / Marshall Emberton II Portable Speaker",
      slug: "jbl-charge-5-portable-speaker",
      brand: "JBL",
      short_description: "IP67 waterproof deep-bass Bluetooth 5.3 speaker with 20-hour playtime & powerbank out.",
      description:
        "Room-filling signature sound in a rugged portable body. Pairs effortlessly with any iPhone via Bluetooth 5.3 and doubles as an emergency USB-C power bank.",
      condition_label: "Brand New (Sealed)",
      warranty_info: "1 Year Official Distributor Warranty",
      images: ["/images/products/speaker-bluetooth.jpg"],
      specs: [
        { label: "Output Power", value: "40W RMS" },
        { label: "Battery Life", value: "Up to 20 Hours" },
        { label: "Waterproof", value: "IP67 Dust & Water Resistant" },
      ],
      is_featured: 1,
      is_flash_deal: 0,
      rating_avg: 4.8,
      review_count: 0,
      variants: [
        { sku: "SPK-JBL-C5-BLK", title: "Obsidian Black", storage: "40W", color_name: "Black", color_hex: "#1F2937", price: 46500, compare_at_price: 52000, stock: 11, is_default: 1 },
        { sku: "SPK-JBL-C5-BRZ", title: "Bronze / Squad Edition", storage: "40W", color_name: "Bronze", color_hex: "#92400E", price: 48500, compare_at_price: 53500, stock: 6, is_default: 0 },
      ],
    },
    {
      category: "tempered-glass",
      name: "Sapphire Individual Camera Lens Tempered Rings",
      slug: "sapphire-camera-lens-tempered",
      brand: "Spigen",
      short_description: "9H Sapphire AR anti-reflection camera tempered protectors in matching Titanium colors.",
      description:
        "Ultra-clear optical glass with anti-reflective AR coating so night photos and 48MP shots stay crystal sharp without lens flare, while shielding each camera ring from scratches and drops.",
      condition_label: "Brand New",
      warranty_info: "Free Installation at Store Pickup",
      images: ["/images/products/camera-tempered.jpg"],
      specs: [
        { label: "Material", value: "9H Sapphire Tempered Glass + Titanium Alloy Bezel" },
        { label: "Light Transmittance", value: "99.9% AR Optical Coating" },
      ],
      is_featured: 0,
      is_flash_deal: 1,
      rating_avg: 4.9,
      review_count: 0,
      variants: [
        { sku: "CAM-TMP-16PM-DT", title: "iPhone 16 Pro / Pro Max · Desert Titanium", storage: "16 Pro / Max", color_name: "Desert Titanium", color_hex: "#C5A888", price: 2900, compare_at_price: 3800, stock: 40, is_default: 1 },
        { sku: "CAM-TMP-16PM-BLK", title: "iPhone 16 Pro / Pro Max · Black Titanium", storage: "16 Pro / Max", color_name: "Black", color_hex: "#18181B", price: 2900, compare_at_price: 3800, stock: 35, is_default: 0 },
        { sku: "CAM-TMP-15P-NAT", title: "iPhone 15 Pro / Pro Max · Natural", storage: "15 Pro / Max", color_name: "Natural", color_hex: "#9CA3AF", price: 2600, compare_at_price: 3500, stock: 25, is_default: 0 },
      ],
    },
    {
      category: "tempered-glass",
      name: "iPalace ProFit 9H Edge-to-Edge Phone Tempered Glass",
      slug: "profit-9h-phone-tempered-glass",
      brand: "Spigen",
      short_description: "Dust-free auto-alignment tray kit with oleophobic & privacy glass options.",
      description:
        "Zero-bubble installation in 30 seconds using the included auto-alignment applicator tray. Available in Crystal HD Clear and 28° Anti-Spy Privacy Glass.",
      condition_label: "Brand New",
      warranty_info: "Free Application at Store",
      images: ["/images/products/phone-tempered.jpg"],
      specs: [
        { label: "Hardness", value: "9H Aluminosilicate Glass" },
        { label: "Coating", value: "Anti-Fingerprint Oleophobic" },
      ],
      is_featured: 1,
      is_flash_deal: 0,
      rating_avg: 4.9,
      review_count: 0,
      variants: [
        { sku: "PHN-TMP-16PM-CLR", title: "iPhone 16 Pro Max · HD Clear", storage: "16 Pro Max", color_name: "Clear", color_hex: "#E2E8F0", price: 3500, compare_at_price: 4500, stock: 60, is_default: 1 },
        { sku: "PHN-TMP-16PM-PRV", title: "iPhone 16 Pro Max · Privacy", storage: "16 Pro Max", color_name: "Privacy Tint", color_hex: "#334155", price: 4200, compare_at_price: 5200, stock: 38, is_default: 0 },
        { sku: "PHN-TMP-16-CLR", title: "iPhone 16 / 15 · HD Clear", storage: "16 / 15", color_name: "Clear", color_hex: "#E2E8F0", price: 3200, compare_at_price: 4200, stock: 50, is_default: 0 },
      ],
    },
    {
      category: "back-covers",
      name: "MagSafe Matte Armor Back Cover",
      slug: "magsafe-matte-armor-back-cover",
      brand: "Spigen",
      short_description: "Strong N52 MagSafe ring, raised anodized camera lip & silky matte anti-yellow back.",
      description:
        "Precision-molded protective case with 38 N52 neodymium magnets for rock-solid MagSafe power bank and car mount hold, plus Air Cushion corners.",
      condition_label: "Brand New",
      warranty_info: "6 Months Anti-Yellow / Magnet Warranty",
      images: ["/images/products/back-cover-magsafe.jpg"],
      specs: [
        { label: "Magnets", value: "N52 Strong MagSafe Array" },
        { label: "Drop Protection", value: "MIL-STD 810G Certified" },
      ],
      is_featured: 0,
      is_flash_deal: 0,
      rating_avg: 4.8,
      review_count: 0,
      variants: [
        { sku: "COV-16PM-MATBLK", title: "iPhone 16 Pro Max · Matte Black", storage: "16 Pro Max", color_name: "Matte Black", color_hex: "#18181B", price: 4900, compare_at_price: 6200, stock: 32, is_default: 1 },
        { sku: "COV-16PM-FRST", title: "iPhone 16 Pro Max · Frosted Clear", storage: "16 Pro Max", color_name: "Frosted Clear", color_hex: "#CBD5E1", price: 4900, compare_at_price: 6200, stock: 26, is_default: 0 },
        { sku: "COV-16-MATBLK", title: "iPhone 16 / 15 · Matte Black", storage: "16 / 15", color_name: "Matte Black", color_hex: "#18181B", price: 4500, compare_at_price: 5800, stock: 29, is_default: 0 },
      ],
    },
  ];

  const productIdBySlug: Record<string, number> = {};
  for (const p of productsSeed) {
    const prodRes = insertProduct.run(
      catIdBySlug[p.category],
      p.name,
      p.slug,
      p.brand,
      p.short_description,
      p.description,
      p.condition_label,
      p.warranty_info,
      JSON.stringify(p.images),
      JSON.stringify(p.specs),
      p.is_featured,
      p.is_flash_deal,
      p.rating_avg,
      p.review_count,
      now,
      now
    );
    const pid = Number(prodRes.lastInsertRowid);
    productIdBySlug[p.slug] = pid;

    for (const v of p.variants) {
      insertVariant.run(
        pid,
        v.sku,
        v.title,
        v.storage,
        v.color_name,
        v.color_hex,
        v.price,
        v.compare_at_price,
        v.stock,
        v.is_default
      );
    }
  }

  // 5. Seed Reviews
  const insertReview = db.prepare(`
    INSERT INTO reviews (product_id, user_id, author_name, rating, title, comment, is_approved, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?)
  `);
  insertReview.run(
    productIdBySlug["iphone-16-pro-max"],
    demoCustomerId,
    "Kasun Perera",
    5,
    "100% Genuine Sealed Unit — Verified at Store Pickup",
    "Reserved online with Store Pickup, walked into Kollupitiya branch, checked the Apple serial before unboxing. Super clean service and got a camera tempered fitted on the spot!",
    now
  );
  insertReview.run(
    productIdBySlug["iphone-16-pro-max"],
    null,
    "Dineth Jayasinghe",
    5,
    "Same-day delivery to Kandy via Bank Transfer",
    "Uploaded my Commercial Bank slip at 11am, verified within 15 minutes and received my Desert Titanium 256GB sealed box next morning.",
    now
  );
  insertReview.run(
    productIdBySlug["anker-maggo-10000-magsafe-powerbank"],
    demoCustomerId,
    "Kasun Perera",
    5,
    "Strong magnet & display is super handy",
    "Charges my 16 Pro Max wirelessly fast and the kickstand holds steady on my desk.",
    now
  );

  // 6. Seed Coupons
  const insertCoupon = db.prepare(`
    INSERT INTO coupons (code, type, value, min_order, max_discount, usage_limit, used_count, expires_at, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  insertCoupon.run("IPALACE5000", "fixed", 5000, 150000, null, 100, 3, "2027-12-31", now);
  insertCoupon.run("ACCESSORY10", "percent", 10, 5000, 3500, 250, 7, "2027-12-31", now);
  insertCoupon.run("WELCOME1000", "fixed", 1000, 10000, null, 500, 12, "2027-12-31", now);

  // 7. Seed Realistic Sample Orders
  const insertOrder = db.prepare(`
    INSERT INTO orders (
      order_number, user_id, customer_name, customer_email, customer_phone,
      payment_method, payment_status, order_status,
      delivery_address, delivery_city, delivery_district,
      pickup_date, pickup_slot, bank_reference, bank_slip_url, bank_verified_note,
      subtotal, discount_amount, coupon_code, shipping_fee, total_amount,
      customer_notes, admin_notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (
      order_id, product_id, variant_id, product_name, variant_title, sku, image, unit_price, quantity, line_total
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const daysAgo = (d: number) =>
    new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString();

  // Order 1: Bank Transfer awaiting verification
  const o1 = insertOrder.run(
    "IP-2026-1001",
    demoCustomerId,
    "Kasun Perera",
    "kasun@example.lk",
    "+94 71 234 5678",
    "bank_transfer",
    "awaiting_verification",
    "pending",
    "45/2 Lake Drive, Rajagiriya",
    "Rajagiriya",
    "Colombo",
    "",
    "",
    "COMBANK-9948217",
    "/images/products/iphone-16-pro-max.jpg",
    "",
    423900,
    5000,
    "IPALACE5000",
    0,
    418900,
    "Please bubble wrap well before courier dispatch.",
    "Verify Combank ref COMBANK-9948217",
    daysAgo(0),
    daysAgo(0)
  );
  insertOrderItem.run(
    Number(o1.lastInsertRowid),
    productIdBySlug["iphone-16-pro-max"],
    1,
    "iPhone 16 Pro Max",
    "256GB · Desert Titanium",
    "IP16PM-256-DT",
    "/images/products/iphone-16-pro-max.jpg",
    419000,
    1,
    419000
  );
  insertOrderItem.run(
    Number(o1.lastInsertRowid),
    productIdBySlug["magsafe-matte-armor-back-cover"],
    28,
    "MagSafe Matte Armor Back Cover",
    "iPhone 16 Pro Max · Matte Black",
    "COV-16PM-MATBLK",
    "/images/products/back-cover-magsafe.jpg",
    4900,
    1,
    4900
  );

  // Order 2: Store Pickup ready
  const o2 = insertOrder.run(
    "IP-2026-1002",
    null,
    "Nethmi Silva",
    "nethmi.s@gmail.com",
    "+94 76 890 1122",
    "store_pickup",
    "pay_at_store",
    "ready_for_pickup",
    "",
    "",
    "Colombo",
    "2026-12-19",
    "2:00 PM - 4:00 PM",
    "",
    "",
    "",
    286900,
    0,
    "",
    0,
    286900,
    "Will inspect seal and pay via cash/card at Kollupitiya branch.",
    "Unit reserved in pickup locker B2",
    daysAgo(1),
    daysAgo(0)
  );
  insertOrderItem.run(
    Number(o2.lastInsertRowid),
    productIdBySlug["iphone-16"],
    7,
    "iPhone 16",
    "128GB · Ultramarine",
    "IP16-128-ULT",
    "/images/products/iphone-16.jpg",
    279000,
    1,
    279000
  );
  insertOrderItem.run(
    Number(o2.lastInsertRowid),
    productIdBySlug["apple-usb-c-fast-charger"],
    14,
    "Apple 20W / 35W Dual USB-C GaN Fast Charger",
    "20W Single USB-C (UK Pin)",
    "CHG-APL-20W",
    "/images/products/charger-gan.jpg",
    7900,
    1,
    7900
  );

  // Order 3: COD Out for Delivery
  const o3 = insertOrder.run(
    "IP-2026-1003",
    null,
    "Shehan Fernando",
    "shehan.f@outlook.com",
    "+94 77 331 4455",
    "cod",
    "pay_on_delivery",
    "out_for_delivery",
    "18 Temple Road, Kadawatha",
    "Kadawatha",
    "Gampaha",
    "",
    "",
    "",
    "",
    "",
    25700,
    2570,
    "ACCESSORY10",
    600,
    23730,
    "Call 15 mins before arriving.",
    "Dispatched via Domex Express #DMX-8821",
    daysAgo(2),
    daysAgo(1)
  );
  insertOrderItem.run(
    Number(o3.lastInsertRowid),
    productIdBySlug["anker-maggo-10000-magsafe-powerbank"],
    11,
    "Anker MagGo 10,000mAh Qi2 MagSafe Power Bank",
    "10,000mAh · Titanium Gray",
    "PB-ANK-10K-GRY",
    "/images/products/powerbank-magsafe.jpg",
    21500,
    1,
    21500
  );
  insertOrderItem.run(
    Number(o3.lastInsertRowid),
    productIdBySlug["anker-braided-usb-c-cable"],
    17,
    "Anker PowerLine III Flow Braided USB-C Cable",
    "USB-C to USB-C · 1m Titanium",
    "CBL-ANK-USBC-1M",
    "/images/products/cable-braided.jpg",
    4200,
    1,
    4200
  );

  // Order 4: Completed Bank Transfer
  const o4 = insertOrder.run(
    "IP-2026-1004",
    demoCustomerId,
    "Kasun Perera",
    "kasun@example.lk",
    "+94 71 234 5678",
    "bank_transfer",
    "paid",
    "completed",
    "45/2 Lake Drive, Rajagiriya",
    "Rajagiriya",
    "Colombo",
    "",
    "",
    "SAMPATH-441092",
    "",
    "Verified by finance team",
    249000,
    0,
    "",
    0,
    249000,
    "",
    "Delivered and signed",
    daysAgo(5),
    daysAgo(3)
  );
  insertOrderItem.run(
    Number(o4.lastInsertRowid),
    productIdBySlug["apple-watch-ultra-2"],
    20,
    "Apple Watch Ultra 2 (Titanium / GPS + Cellular)",
    "Natural Titanium · Trail Loop",
    "AWU2-NAT-TRL",
    "/images/products/smartwatch-ultra.jpg",
    249000,
    1,
    249000
  );

  backfillDefaults(db);
  globalThis.__ipalaceSeeded = true;
  return db;
}
