# SN STORE — System Architecture & Design System Specification

## 1. Brand & Design System ("Boutique Atelier")
- **Brand Name:** SN STORE
- **Tagline:** *Little Things. Beautiful Memories.*
- **Palette:**
  - Warm Ivory (`#FFF9F4`) — Primary canvas surface
  - Pure White (`#FFFFFF`) — Elevated product & admin cards
  - Soft Beige (`#EDE3DA`) — Secondary editorial surfaces & image placeholders
  - Blush Pink (`#F6DDE5`) — Collection bands, gift box studio accents, badges
  - Soft Lavender (`#E7DDF5`) — Atelier story & secondary accents
  - Dusty Rose (`#C985A0`) — Active states & editorial borders
  - Rose Gold (`#C99A83`) — Metallic highlights
  - Deep Berry (`#874C65`) — Primary WCAG AA interactive accent (`#FFFFFF` ink)
  - Deep Brown (`#403238`) — Primary ink & authoritative CTAs
  - Hairline Outline (`#E2D5CE`) — Tonal 1px card/section separation
- **Typography:**
  - `Playfair Display` — Display & Headline editorial headings
  - `Cormorant Garamond` — Calligraphic product names, quotes & gifting details
  - `DM Sans` — Navigation, tabular INR prices (`tabular-nums`), forms, filters, admin tables
- **Shapes & Motion:**
  - Tailored `4px` (`sm`) to `8px` (`md`) corners; `9999px` restricted to small status pills and icon buttons.
  - Micro-interactions: `150ms` state transitions, `400ms` subtle `scale(1.03)` image hover zoom, `280ms` slide-out drawer entry. Zero bouncing/looping clutter.

## 2. Full-Stack Architecture
- **Frontend & SSR:** Next.js 15 App Router (TypeScript, React 19, Tailwind CSS)
- **Backend API:** Next.js Route Handlers under `/api/*`
- **Database:** Embedded relational SQLite via Node.js native `node:sqlite` (`DatabaseSync`) in WAL mode with foreign keys enabled (`./data/snstore.db`).
- **Authentication & RBAC:**
  - Admin accounts stored in `admin_users` with `crypto.scryptSync` per-user salted password hashes.
  - Signed HTTP-only `SameSite=Lax` session cookie (`sn_admin_session`) authenticated with HMAC-SHA256 using `SESSION_SECRET`.
  - Role-based permissions enforced server-side on all `/api/admin/*` endpoints and `/admin/*` pages.
- **Payments Architecture:**
  - **COD First:** Native Cash on Delivery checkout (`cod_pending`) with atomic inventory deduction and configurable max COD cap / free shipping threshold.
  - **Razorpay Ready:** Pre-wired `src/lib/razorpay.ts` + `/api/payments/razorpay/create-order` and `/api/payments/razorpay/verify` validating HMAC-SHA256 signatures when `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are configured.

## 3. Route Map
- **Storefront:**
  - `/` — Editorial Homepage (Hero, Shop by Category, Bestsellers, Build Your Own Gift Box Band, Occasion Collections, New Arrivals & Atelier Story, Editorial Gallery, Newsletter)
  - `/shop` — Full Product Catalogue (search, category/price/highlight filters, sorting)
  - `/product/[slug]` — Product Detail Page (gallery, variants, personalisation note, PIN delivery check, specs/care, recommendations, verified reviews)
  - `/build-gift-box` — 8-Step Interactive Custom Gift Box Builder
  - `/wishlist` — Saved Keepsakes
  - `/cart` — Shopping Bag
  - `/checkout` — Indian Address, Coupon Validation, COD & Razorpay-Ready Checkout
  - `/order/[orderNumber]` — Printable Order Confirmation & Live Progress
  - `/track-order` — Public Order Lookup & Live 5-Stage Timeline
  - `/about`, `/contact`, `/faq`, `/policies/[slug]` — Editorial Brand & Policy Pages
- **Admin Console (Mobile, iPad & Desktop Responsive):**
  - `/admin/login` — Protected Sign-In
  - `/admin` — Sales Analytics, 8 KPIs, Revenue Chart, Low-Stock Alerts, Recent Orders
  - `/admin/products` — Product CRUD & Multipart Image Upload
  - `/admin/categories` — Category Management
  - `/admin/orders` — Order Fulfillment, Tracking Numbers & Status Timeline Updates
  - `/admin/customers` — Customer Directory & Purchase History
  - `/admin/inventory` — Stock Controls & Threshold Alerts
  - `/admin/coupons` — Coupon & Discount Rule Engine
  - `/admin/reports` — Revenue Reports & UTF-8 CSV Exports
  - `/admin/content` — Live Homepage Banner & Content CMS
  - `/admin/support` — Customer Inquiries & Review Moderation
  - `/admin/settings` — Store Config, Payment Readiness & Admin Permissions
