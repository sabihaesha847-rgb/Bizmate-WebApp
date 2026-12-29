-- ============================================================
-- BizMate — Supabase PostgreSQL Schema & Security Policies
-- ============================================================
-- Run this script once in your Supabase Dashboard -> SQL Editor.
-- It creates all tables required for BizMate's 5 core modules
-- (Finance, Inventory, Pricing, Sales, Customer Support) plus
-- notifications, activity logs, and user profiles.

-- 1. Enable UUID helper extension
create extension if not exists "pgcrypto";

-- 2. User Profiles (linked to Supabase Auth users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  owner_name text not null default '',
  owner_role text not null default 'Owner',
  owner_email text not null default '',
  phone text default '',
  address text default '',
  email_alerts boolean not null default true,
  overdue_reminders boolean not null default true,
  low_stock_alerts boolean not null default true,
  lead_followup_digest boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Businesses (supports multi-branch / multi-workspace)
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  subtitle text not null default 'Retail · BDT (৳)',
  currency_symbol text not null default '৳',
  created_at timestamptz not null default now()
);

-- 4. Finance & Invoices
create table if not exists public.invoices (
  id text primary key,
  business_id uuid not null references public.businesses (id) on delete cascade,
  customer text not null,
  phone text,
  due_date date not null,
  issued_at date not null default current_date,
  total numeric(12, 2) not null check (total > 0),
  paid numeric(12, 2) not null default 0 check (paid >= 0),
  status text not null check (status in ('Paid', 'Pending', 'Overdue')) default 'Pending',
  payment_method text default 'bKash',
  created_at timestamptz not null default now()
);

-- 5. Inventory & Products (with optional product image URL)
create table if not exists public.products (
  sku text not null,
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null,
  category text not null,
  supplier text,
  qty integer not null default 0 check (qty >= 0),
  min_level integer not null default 5 check (min_level >= 1),
  cost numeric(12, 2) not null check (cost > 0),
  image_url text,
  created_at timestamptz not null default now(),
  primary key (business_id, sku)
);

-- 6. Pricing & Profitability Scenarios
create table if not exists public.saved_pricings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  product_name text not null,
  fixed_cost numeric(12, 2) not null default 0,
  variable_cost numeric(12, 2) not null default 0,
  margin_pct numeric(5, 2) not null check (margin_pct >= 1 and margin_pct < 95),
  expected_qty integer not null check (expected_qty >= 1),
  selling_price numeric(12, 2) not null,
  break_even_qty integer not null,
  total_profit numeric(12, 2) not null,
  saved_at date not null default current_date,
  created_at timestamptz not null default now()
);

-- 7. Sales & Leads Pipeline
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null,
  contact text,
  source text not null default 'Facebook Ads',
  value numeric(12, 2) not null check (value > 0),
  stage text not null check (stage in ('New', 'Interested', 'Negotiation', 'Converted')) default 'New',
  followup_date date not null,
  notes text,
  created_at timestamptz not null default now()
);

-- 8. Customer Support & Complaints
create table if not exists public.complaints (
  id text primary key,
  business_id uuid not null references public.businesses (id) on delete cascade,
  customer text not null,
  subject text not null,
  category text not null default 'General',
  priority text not null check (priority in ('Urgent', 'Medium', 'Low')) default 'Medium',
  status text not null check (status in ('Open', 'In Progress', 'Resolved')) default 'Open',
  message text not null,
  analysis jsonb,
  created_at date not null default current_date
);

-- 9. Activity Log
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  type text not null check (type in ('invoice', 'payment', 'inventory', 'lead', 'support')),
  title text not null,
  detail text not null,
  created_at timestamptz not null default now()
);

-- 10. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  title text not null,
  description text not null,
  target text not null,
  severity text not null check (severity in ('info', 'warning', 'danger', 'success')) default 'info',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.invoices enable row level security;
alter table public.products enable row level security;
alter table public.saved_pricings enable row level security;
alter table public.leads enable row level security;
alter table public.complaints enable row level security;
alter table public.activities enable row level security;
alter table public.notifications enable row level security;

-- Profile policies
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- Business policies
create policy "Owners manage own businesses"
  on public.businesses for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Module policies (scoped to owner's businesses)
create policy "Owners manage invoices"
  on public.invoices for all
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()))
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

create policy "Owners manage products"
  on public.products for all
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()))
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

create policy "Owners manage saved pricings"
  on public.saved_pricings for all
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()))
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

create policy "Owners manage leads"
  on public.leads for all
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()))
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

create policy "Owners manage complaints"
  on public.complaints for all
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()))
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

create policy "Owners manage activities"
  on public.activities for all
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()))
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

create policy "Owners manage notifications"
  on public.notifications for all
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()))
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

-- ============================================================
-- Helpful Indexes
-- ============================================================
create index if not exists idx_invoices_business_status on public.invoices (business_id, status);
create index if not exists idx_products_business_qty on public.products (business_id, qty);
create index if not exists idx_leads_business_followup on public.leads (business_id, followup_date);
create index if not exists idx_complaints_business_status on public.complaints (business_id, status);
create index if not exists idx_notifications_business_read on public.notifications (business_id, read);

-- ============================================================
-- Storage Bucket (Optional — for product photos & invoice PDFs)
-- ============================================================
-- Create a bucket named `bizmate-documents` in Supabase Dashboard -> Storage
-- (set to Public read if you want direct product thumbnail URLs).
