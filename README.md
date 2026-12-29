# BizMate

**BizMate** is a single, unified business operations web application built for small and mid-sized retail and wholesale businesses in Bangladesh (in BDT `৳`). It solves all five critical business problems from the **Hackathon Week 1: Question and Rulebook** inside one connected dashboard.

- **Live Demo: https://untitled-966396241952.asia-south1.run.app
- **GitHub Repository: https://github.com/sabihaesha847-rgb/Bizmate-WebApp.

---

## 1. Who faces each of the five problems, and why is it critical?

| # | Problem | Who faces it | Why it is critical |
|---|---------|-------------|-------------------|
| 1 | **Cash flow: customers pay late** | Retail & wholesale shop owners, B2B suppliers, and small distributors who sell on credit or accept partial payments (bKash, Nagad, Bank Transfer). | Unpaid and overdue invoices lock up working capital. Without knowing who owes money and what is overdue, businesses struggle to pay suppliers, rent, or salaries even when sales look strong. |
| 2 | **Inventory: stock runs out** | Store managers, online sellers, and wholesalers managing dozens or hundreds of SKUs across multiple categories. | Stockouts on fast-moving items cause lost sales and push buyers to competitors. Manual tracking often detects low stock too late—after shelves are already empty. |
| 3 | **Pricing: sales do not cover costs** | Small founders, resellers, and gadget/retail traders setting selling prices informally without accounting for fixed overhead. | If selling prices only beat the product's purchase cost and ignore rent, packaging, courier, and marketing (fixed costs), higher sales volume can still result in a net loss. |
| 4 | **Sales: leads are forgotten** | Small business owners and sales teams receiving inquiries across Facebook Ads, WhatsApp, phone referrals, and walk-ins. | Without a central pipeline and follow-up dates, hot inquiries slip through the cracks, wasting ad spend and handing ready buyers to faster competitors. |
| 5 | **Customers: complaints are missed** | Customer support staff and owners juggling delivery delays, damaged boxes, payment mismatches, and warranty questions. | Slow or inconsistent replies turn minor courier or packaging mistakes into negative reviews, refund disputes, and permanent customer churn. |

---

## 2. How does BizMate solve each problem?

All five modules live in one connected application sharing realistic Bangladeshi business data in **BDT (`৳`)**, with live summary cards on the main **Dashboard** and alert indicators in the **Notification Center**:

1. **Finance & Invoices (`/finance`)**
   - Tracks all invoices with customer name, phone, issued date, due date, total amount, amount paid, payment method, and status (`Paid`, `Pending`, `Overdue`).
   - Automatically highlights overdue invoices and calculates **total outstanding balance**, **overdue amount**, and **collected revenue**.
   - Supports creating new invoices, recording **partial or full payments**, marking invoices paid, filtering/searching, and **CSV export**.

2. **Inventory Management (`/inventory`)**
   - Tracks every product SKU with category, supplier, unit cost, current stock quantity, minimum reorder level, and studio product thumbnail.
   - Automatically flags **Low Stock** and **Out of Stock** items with clear reorder warnings and suggested restock quantities.
   - Supports adding new products, **uploading/previewing/replacing/removing product photos**, quick restocking, and linking any SKU directly into the Pricing Calculator (`/pricing?sku=...`).

3. **Pricing & Profitability Calculator (`/pricing`)**
   - Takes fixed costs, variable cost per unit, target margin percentage, and expected sales volume.
   - Instantly computes **recommended selling price**, **break-even quantity**, **unit contribution**, and **projected net profit**, accompanied by an interactive **break-even Recharts visualization**.
   - Allows **loading unit cost directly from Inventory**, and saving/comparing/deleting pricing scenarios.

4. **Sales & Leads Pipeline (`/sales`)**
   - Records leads with contact details, acquisition source (`Facebook Ads`, `WhatsApp`, `Referral`, `Direct`, `Website`), estimated deal value, stage (`New`, `Interested`, `Negotiation`, `Converted`), follow-up date, and notes.
   - Highlights **overdue and due-today follow-ups** so no customer inquiry is forgotten.
   - Allows inline stage updates and **one-click conversion**: a `Converted` lead displays a **Create Invoice** button that jumps straight to Finance (`/finance`) with the customer and deal amount pre-filled.

5. **Customer Support & Complaints (`/support`)**
   - Logs, searches, and filters customer complaints by keyword, priority (`Urgent`, `Medium`, `Low`), category, and status (`Open`, `In Progress`, `Resolved`).
   - Includes a **Ticket Review & Summary** panel (sentiment, urgency level, summary, recommended action, suggested category) powered by a secure server-side endpoint (`/api/analyze-complaint`).
   - Includes a **Response Composer** (`/api/generate-reply`) that helps draft polite, ready-to-send replies in `Empathetic`, `Concise`, or `Formal` tones, plus one-click copy and ticket resolution.

---

## 3. Which stack and AI models or tools did you use, and for what?

### Tech Stack
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router DOM v7
- **UI & Data Libraries:** Lucide React (icons), Recharts (revenue, sales, and break-even charts), TanStack Table v8 (`8.21.3` for sortable/filterable/paginated tables), React Hook Form + Zod (form handling and validation), `date-fns` (date formatting/calculations)
- **Backend Server:** Node.js + Express (`server.ts`) hosting `/api/*` endpoints securely so API keys are never exposed in client code
- **Cloud Database, Auth & Storage:** Supabase (`@supabase/supabase-js`)
  - **Authentication:** Email/password sign-up and sign-in
  - **PostgreSQL Database (`supabase/schema.sql`):** 9 tables (`profiles`, `businesses`, `invoices`, `products`, `saved_pricings`, `leads`, `complaints`, `activities`, `notifications`) protected by **Row Level Security (RLS)** scoped to `auth.uid()`
  - **Storage:** `bizmate-documents` bucket for uploaded product images
  - **Offline / Fallback Mode:** Automatically falls back to `localStorage` when Supabase environment variables are not set, keeping the app runnable locally without cloud credentials

### AI Tools & Models Used (Rule 3 Disclosure)
- **Google AI Studio (Gemini):**
  - Assisted in building and structuring the modular React + TypeScript frontend, responsive layout, forms, validation schemas, and charts.
  - Wired Supabase Auth, PostgreSQL CRUD with RLS, and Storage image upload with safe environment-variable validation.
  - Helped debug build/type issues (e.g., pinning `@tanstack/react-table` to `8.21.3`, Tailwind custom theme tokens, and safe Supabase URL validation).
  - Assisted in writing and organizing documentation (`README.md`).
- **Gemini API (`@google/genai`, server-side only):**
  - Powers `/api/analyze-complaint` (structured ticket review: sentiment, urgency, summary, recommended action, suggested category) and `/api/generate-reply` (drafting customer responses in chosen tone) inside the **Customer Support** module.
- **Image Generation (AI Studio):**
  - Generated consistent, clean studio product thumbnails for the sample Inventory catalog.

> All secret keys (`GEMINI_API_KEY`) stay strictly on the server via environment variables, and only public client keys (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) are read by the browser. A runtime safety guard explicitly blocks `sb_secret_` keys from ever initializing in frontend code.

---

## 4. How is the website run and tested? (One example per problem)

### Option A: Live Demo (Fastest)
Open the live link: **https://untitled-966396241952.asia-south1.run.app**

Click **Launch App / Sign in** using the built-in sample workspace (or register a new account). No passwords or personal keys are stored in this README.

### Option B: Run Locally
```bash
# 1. Install dependencies
npm install

# 2. (Optional) Copy .env.example to .env and configure your own keys
#    - GEMINI_API_KEY (for server-side complaint analysis & reply drafting)
#    - VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (optional; uses localStorage if unset)

# 3. Start development server (Express + Vite on http://localhost:3000)
npm run dev

# 4. Type-check and build for production
npm run lint
npm run build
```

*(If connecting a fresh Supabase project, run `supabase/schema.sql` in the Supabase SQL Editor and create a public Storage bucket named `bizmate-documents`.)*

### Test Examples (One per Business Problem)

1. **Cash Flow / Finance (`/finance`)**
   - Filter or look for **Overdue** invoices in the table.
   - **Example:** `INV-2026-084` (**Rahman Electronics**) — Due `2026-12-10`, Total `৳34,200`, Paid `৳0` (`Overdue`), and `INV-2026-081` (**Mirpur Tech Bazar**) — Total `৳21,200`, Paid `৳5,000`, Remaining `৳16,200` (`Overdue`).
   - **Test:** Record a partial payment (e.g., `৳10,000`) or click **Mark Paid** and verify the outstanding total and status update immediately.

2. **Inventory (`/inventory`)**
   - Review the **Reorder Alerts** section and stock status badges.
   - **Example:** `SKU-LOG-M3` (**Logitech M331 Silent Mouse**) — Qty `0` / Min `10` (`Out of Stock`), and `SKU-BAS-20` (**Baseus 20W USB-C Adapter**) — Qty `6` / Min `15` (`Low Stock`).
   - **Test:** Click a product row to open its detail modal, upload/preview a new product image, or restock `+15` units and verify the warning clears.

3. **Pricing & Break-Even (`/pricing`)**
   - Check the saved scenario **Anker Soundcore R50i Earbuds** or select `SKU-ANK-50` from **Load Cost from Inventory**.
   - **Example:** Fixed Cost `৳45,000`, Variable Cost `৳1,450`, Target Margin `30%`, Expected Qty `200` → **Recommended Selling Price `৳2,071`**, **Break-even `73` units**, **Projected Profit `৳79,286`**.
   - **Test:** Change margin to `35%` or increase fixed cost and watch the selling price, break-even quantity, and chart update live. Save a new scenario to confirm persistence.

4. **Sales & Leads (`/sales`)**
   - Check the **Follow-ups Due** highlights and stage filters.
   - **Example:** **Narayanganj Mart** (`New`, `৳120,000`, follow-up `2026-12-22`) and **Mirpur Gadget Point** (`Negotiation`, `৳85,000`, follow-up `2026-12-23`).
   - **Test:** Change a lead's stage to `Converted` (or inspect **Rajshahi Electronics**, `৳42,000`) and click **Create Invoice** — it navigates to `/finance` with the customer and total pre-filled.

5. **Customer Support (`/support`)**
   - Search `"Sylhet"` or `"delay"` in the ticket search bar.
   - **Example:** `TKT-1042` (**Alif Traders (Sylhet)**) — *"Courier delay on 10-unit order"*, Priority `Urgent`, Status `Open`.
   - **Test:** Select `TKT-1042`, run **Review & Summary** to inspect urgency/recommended action, pick a tone (`Empathetic`, `Concise`, or `Formal`) in **Response Composer**, draft a reply, copy it, and click **Mark Resolved**.

---

## 5. Limitations & What We Would Build Next

### Current Limitations
- **Historical dashboard charts:** Monthly revenue and weekly sales comparison bars currently use baseline series alongside live totals from the active workspace rather than a dedicated multi-month ledger table.
- **No automated payment/courier gateways:** bKash, Nagad, bank EFT, and courier tracking (e.g., Steadfast/Pathao) are tracked manually; there are no live webhooks or SMS notifications yet.
- **No automated invoice PDF/email sending:** Invoices can be tracked and exported to CSV, but PDF generation and automatic email/WhatsApp reminders are not yet integrated.
- **Role-based team access:** The workspace currently targets a single business owner per account rather than multi-staff roles (cashier, warehouse manager, sales rep).
- **Manual/no external secret key bundling:** Features relying on `GEMINI_API_KEY` or Supabase require those environment variables to be configured by the deployer; without Supabase env vars, data is stored locally in `localStorage`.

### What We Would Build Next
- **Automated Reminders:** Scheduled SMS/WhatsApp/email reminders for overdue invoices and due lead follow-ups.
- **Real Payment & Courier Integrations:** bKash/Nagad merchant payment verification and Steadfast/Pathao tracking sync directly inside Finance and Support.
- **Branded PDF Invoices & Bangla Language Toggle:** One-click downloadable BDT VAT invoices and full English/Bangla UI switching for local retail teams.
- **Multi-User Roles & Audit Trail:** Staff logins with granular permissions (finance, inventory, sales, support) using Supabase RLS.
- **Barcode Scanning & Purchase Orders:** Mobile camera barcode scan for quick stock updates and automatic supplier purchase order drafts from reorder alerts.

---

## Credits & Data Notice (Rules 4 & 5)
- **Sample Data:** All customer names, phone numbers, invoice IDs, lead records, and complaint messages included in `src/data/seedData.ts` are **fictional sample data** created solely for demonstration. No real personal data, passwords, or API keys are committed to this repository.
- **Icons, Fonts & Open-Source Libraries:** Uses [Lucide Icons](https://lucide.dev), [Inter](https://fonts.google.com/specimen/Inter) font, React, Vite, Tailwind CSS, Recharts, TanStack Table, React Hook Form, Zod, `date-fns`, Express, Supabase JS, and `@google/genai`.
- **Product Thumbnails:** Sample studio product images in `src/assets/images/` were generated for demonstration using AI Studio image generation.
- **Initial Layout Reference:** Visual structure inspired by a custom SaaS dashboard design blueprint adapted and rebuilt into the **BizMate** web application.
