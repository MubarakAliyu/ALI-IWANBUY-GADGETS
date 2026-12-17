# ALI IWANBUY Gadgets — Project Report

**Cloud-Based Web System Design · MERN E-Commerce Lab Project**
Aliyu Mubarak · MSc Software Engineering, GoMyCode × Woolf University · December 2026

| | |
|---|---|
| **Live demo** | <https://ali-iwanbuy-gadgets.vercel.app> |
| **Admin dashboard** | <https://ali-iwanbuy-gadgets.vercel.app/admin/login> |
| **API health check** | <https://aib-api-1o9v.onrender.com/api/health> |
| **Source code** | <https://github.com/MubarakAliyu/ALI-IWANBUY-GADGETS> |
| **Presentation (PDF)** | [`ALI-IWANBUY-Gadgets-Presentation.pdf`](ALI-IWANBUY-Gadgets-Presentation.pdf) |
| **Screenshots** | [`Screenshots/`](Screenshots/) |

> Demo login details for the admin dashboard are provided to the instructor separately and are not stored in
> this public repository. The API runs on a free plan that sleeps when idle, so the first visit can take
> 30–50 seconds.

---

## 1. Introduction

ALI IWANBUY Gadgets is a full-stack e-commerce web application built with the **MERN stack** (MongoDB, Express,
React, Node.js) for **ALI_IWANBUY Integrated Service Ltd**, a real phones and gadgets retailer at Bindawa Plaza,
Ahmadu Bello Way, Birnin Kebbi, Kebbi State, Nigeria. It has two parts:

- a **storefront** where customers browse products, filter and search, view details, add to cart, keep a
  wishlist, create an account, check out and track their orders; and
- an **admin dashboard** where the owner and staff manage products and stock, process orders, confirm payments,
  issue invoices, read financial KPIs, manage admin users and review an audit trail.

The application is deployed to the cloud on **Vercel** (frontend), **Render** (API) and **MongoDB Atlas**
(database).

## 2. Problem statement

The store sells mainly through WhatsApp flyers and one-to-one chats, which is common for small Nigerian
retailers. This has clear limits:

- every price and stock enquiry is answered by hand, one customer at a time;
- nothing can be sold outside opening hours;
- there is no record of orders, quotes or payments;
- stock is tracked informally, so the last unit can be promised to two people;
- customers outside the owner's contact list never find the shop.

The goal was to give the business its own online shop and a back office that matches how it actually works,
including **bank-transfer payments**, which is how most of its sales are settled.

## 3. Objectives

1. Let a customer go from the home page to a placed order in under two minutes on a phone.
2. Give the owner one screen showing what was sold, paid, pending and running low.
3. Ensure no payment is marked "paid" without a named admin entering their personal PIN.
4. Make it impossible to oversell stock or to tamper with prices from the browser.
5. Record every administrative action in an audit trail that cannot be edited.
6. Deploy the system to the cloud, accessible and responsive on all devices.

## 4. Features

### 4.1 Storefront (customers)

| Feature | Description |
|---|---|
| Home page | Brand hero, shop-by-category, featured products, new arrivals, shop by brand |
| Catalogue | Filter by category, brand, price range, condition and stock; sort; pagination; all filters kept in the URL |
| Search | Live suggestions from two characters |
| Product details | Image gallery, storage/colour variants with live price and stock, specifications, WhatsApp enquiry link |
| Cart | Persists across reloads; prices and stock re-validated by the server; guest cart merges at sign-in |
| Wishlist | Heart toggle on product cards and pages |
| Accounts | One-screen registration and sign-in; profile, phone, up to five addresses, password change; email locked once created |
| Checkout | Pickup, Birnin Kebbi delivery or nationwide delivery; bank transfer or pay on delivery |
| Orders | "My orders" list with status filters, order detail with a status timeline, cancel before payment, invoice download |

### 4.2 Admin dashboard (owner and staff)

| Feature | Description |
|---|---|
| Overview | Eight KPIs (revenue, orders, average order, awaiting confirmation, refunds, new customers, to fulfil, low stock) compared with the previous period; revenue-by-day chart, payment-method split, orders by status, best sellers |
| Orders | Search, filters, CSV export; advance status, cancel, refund |
| Payments | Queue of transfers awaiting confirmation; full payment history; confirmation requires the admin's PIN |
| Invoices | Branded PDF invoices generated on payment; download, send to the customer, void |
| Catalogue | Products with variants, images and stock adjustments; categories and brands |
| People | Customers; admin users with roles (Owner, Manager, Staff) |
| Settings | Store details, bank details, delivery fees, opening hours, own password and payment PIN |
| Audit trail | Every admin action with before/after values; read-only |

## 5. System architecture

```
Browser ──▶ Next.js 15 / React 19 (Vercel) ──rewrites /api/*──▶ Express 5 / Node 22 (Render) ──▶ MongoDB Atlas
```

- **Frontend:** Next.js 15 (a React framework) with React 19, Tailwind CSS 4, TanStack Query and Zustand. Public
  catalogue pages are rendered on the server for speed; cart, checkout and the dashboard are interactive client
  components.
- **Backend:** Express 5 on Node.js 22, written in TypeScript. Request flow:
  **route → controller → service → Mongoose model**. All business rules live in services.
- **Database:** MongoDB Atlas (replica set) through Mongoose 8. Multi-document operations (placing an order,
  confirming a payment, cancelling, refunding) run in **transactions**.
- **Shared package:** Zod validation schemas, types and money helpers used by both frontend and backend, so both
  validate data identically.
- The browser only talks to the Vercel domain. Next.js forwards `/api/*` to Render, so the login cookies are
  first-party and there is no cross-origin preflight on every request.

### Repository layout

```
client/   Next.js storefront and admin dashboard (React)
server/   Express REST API, Mongoose models, services, tests, seed
shared/   Zod schemas, types and money helpers used by both
docs/     Specification, API reference, deployment runbook, decisions, pitch
brand/    Logos, fonts and approved images
Screenshots/   Screenshots of the running application
```

## 6. Data model (MongoDB)

| Collection | Main contents |
|---|---|
| Product | Name, slug, brand, category, description, specs, images, status, **variants** (SKU, label, price, compare-at price, stock, low-stock threshold) |
| Category, Brand | Two-level categories; brands |
| Customer | First/last name, unique immutable email, bcrypt password hash, addresses, wishlist |
| Cart | Server-side cart for signed-in customers |
| Order | Order number, item and address snapshots, totals, delivery and payment method, status and status history |
| Payment | Amount, method, reference, the admin who confirmed it and when |
| Invoice | Invoice number, order, totals, PDF, send history |
| Admin | Role, bcrypt password hash, bcrypt payment-PIN hash, lockout fields |
| AuditLog | Actor, action, entity, before/after diff — append-only |
| Setting, Counter | Store details, bank, delivery fees, hours; atomic monthly numbering |

All money is stored as **integer kobo** and calculated with `bigint`, so totals never suffer floating-point
rounding errors.

## 7. REST API (`/api/v1`)

| Area | Endpoints (examples) |
|---|---|
| Authentication | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`; `POST /admin/auth/login` |
| Products | `GET /products` (filters, sort, page), `GET /products/:slug`; admin `POST /admin/products`, `PATCH /admin/products/:id`, archive (soft delete), images, stock adjustment |
| Cart | `GET /me/cart`, `PUT /me/cart`, `POST /me/cart/merge`, `POST /cart/validate` |
| Orders | `POST /orders`, `GET /orders`, `GET /orders/:number`, `POST /orders/:number/cancel`, `POST /orders/:number/transfer-made`, `GET /orders/:number/invoice.pdf` |
| Admin | `GET /admin/dashboard`, order status, confirm payment (PIN), refunds, invoices, customers, admin users, settings, audit |

The full reference is in [`docs/API.md`](docs/API.md).

## 8. Security

- **Authentication:** JSON Web Tokens in `httpOnly` cookies, with separate customer and admin realms and signing
  keys. A token version is checked on every request, so a password change or suspension takes effect immediately.
- **Passwords:** bcrypt (cost 12); 8 failed logins lock an account for 30 minutes; login routes are rate-limited.
- **Payment PIN:** confirming a payment, refunding, or cancelling a paid order requires the admin's own PIN;
  5 wrong attempts lock it for 15 minutes.
- **Authorisation:** one permission matrix enforced on the server for every admin route; refusals are audited.
  Staff never receive financial figures from the server.
- **Input:** every request body validated with Zod; MongoDB operator keys stripped; Helmet security headers; CORS
  restricted to the site's own domain.
- **Secrets:** stored only as environment variables in the hosting dashboards. Demo passwords and PINs are
  supplied at seed time and are not in the public code.

## 9. Key engineering decisions

- **Atomic stock:** stock is reduced with a conditional update (`stock >= quantity`) inside the order
  transaction. When ten customers race for the last unit, exactly one order succeeds and the others get a clear
  "out of stock" response.
- **Server-side pricing:** the browser sends only product, variant and quantity; prices and totals always come
  from the database, so prices cannot be tampered with.
- **Order lifecycle:** a single transition table defines which status changes are allowed and by whom; unpaid
  bank-transfer orders auto-cancel and restock after a set time.
- **Append-only audit:** there is no route or service that edits an audit record, and the model rejects updates
  and deletes.

## 10. Cloud deployment

| Layer | Service | Configuration |
|---|---|---|
| Frontend | **Vercel** | Root `client/`; builds the shared package, then Next.js; `API_ORIGIN` points to the API; auto-deploys from `main` |
| API | **Render** web service (Frankfurt) | Defined in `render.yaml`; Node 22; health check `/api/health`; auto-deploys from `main` |
| Database | **MongoDB Atlas** | Replica-set cluster; dedicated read/write database user; network access for the hosted API |
| Secrets | Hosting dashboards | `MONGODB_URI`, JWT keys, `CLIENT_ORIGIN`, `API_ORIGIN` — never committed |

**Problems solved during deployment**

1. Render's build failed because `corepack enable` tries to write to a read-only system folder → the build now
   runs pnpm through `npx pnpm@10.34.5`.
2. Render picked Node 26 → Node 22 pinned (`.node-version`, `engines`, `NODE_VERSION`).
3. `NODE_ENV=production` made pnpm skip build tools such as TypeScript → install with `--prod=false`.
4. Demo passwords and PINs were constants in the public code → moved to seed-time environment variables.
5. Vercel needed the shared package built first → custom build command.

**Production verification:** `/api/health` returns `{"ok":true,"db":"up"}`; the storefront loads products from
the live API; customer sign-in and "My orders" work; the owner's dashboard shows live KPIs and charts.

The step-by-step runbook is in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## 11. Testing

| Type | Count | Tools |
|---|---|---|
| Unit and integration | 254 | Vitest, Supertest, in-memory MongoDB replica set |
| End-to-end | 66 | Playwright on desktop and Pixel 7, with axe accessibility checks |
| Lighthouse | Accessibility 100, Best practices 100, SEO 100, Performance 81–85 | Lighthouse |

Tests cover registration and the immutable email, login lockout, the role-permission matrix for every admin
endpoint group, the last-unit race, price tampering, illegal order transitions, double payment confirmation, PIN
lockout, refunds restocking, audit immutability, dashboard figures against hand-calculated values and invoice
PDF generation. Type-checking, linting and production builds all pass.

## 12. Screenshots

| | |
|---|---|
| ![Home](Screenshots/home-desktop.png) **Home page** | ![Shop](Screenshots/shop-filters-desktop.png) **Catalogue with filters** |
| ![Product](Screenshots/product-desktop.png) **Product details** | ![Cart](Screenshots/cart-desktop.png) **Cart** |
| ![My orders](Screenshots/account-orders-desktop.png) **My orders** | ![Settings](Screenshots/account-settings-desktop.png) **Account settings** |
| ![Overview](Screenshots/admin-overview-desktop.png) **Admin overview** | ![Orders](Screenshots/admin-orders-desktop.png) **Admin orders** |
| ![Payments](Screenshots/admin-payments-desktop.png) **Payments** | ![PIN](Screenshots/admin-pin-modal-desktop.png) **PIN-confirmed payment** |
| ![Products](Screenshots/admin-products-desktop.png) **Product management** | ![Audit](Screenshots/admin-audit-desktop.png) **Audit trail** |

Mobile versions of every page are in [`Screenshots/`](Screenshots/) (files ending `-mobile.png`).

## 13. How to run locally

Prerequisites: Node 22 and pnpm 10.

```bash
pnpm install
cp server/.env.example server/.env
cp client/.env.example client/.env.local
pnpm db:local      # terminal 1: local MongoDB replica set, no install needed
pnpm seed          # terminal 2: demo catalogue, accounts and orders
pnpm dev           # storefront http://localhost:3000 · API http://localhost:4000
```

Local demo accounts are written to `docs/DEMO-ACCOUNTS.md` by the seed (not committed).

## 14. Lessons learned

- Planning with a written specification and three build batches kept a large project manageable and every lab
  requirement covered.
- Correctness matters most where money moves: database transactions and server-side checks prevented overselling
  and price tampering.
- Production differs from a laptop: read-only file systems, Node versions, build tools in production mode and
  keeping secrets out of a public repository all needed deliberate handling.
- Free hosting has limits: the API sleeps when idle and its disk is cleared on every redeploy, which is why cloud
  image storage is the next step.

## 15. Future work

- Cloud image storage (Cloudinary) for uploaded product photos
- Online card and USSD payments with Paystack
- WhatsApp / SMS order notifications
- Stock synchronisation with the store's inventory management system
- A performance budget in continuous integration
