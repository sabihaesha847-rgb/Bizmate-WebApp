import {createClient, type Session, type SupabaseClient} from '@supabase/supabase-js';
import {createSeedState} from '../data/seedData';
import type {
  ActivityItem,
  ActivityType,
  AppState,
  AuthUser,
  BusinessPreferences,
  BusinessWorkspace,
  Complaint,
  ComplaintAnalysis,
  Invoice,
  InvoiceStatus,
  Lead,
  LeadStage,
  ModuleView,
  NotificationItem,
  Product,
  SavedPricing,
  TicketPriority,
  TicketStatus,
} from '../types/business';
import {getInitials, TODAY_ISO} from '../utils/formatters';
import {readLocalJSON, writeLocalJSON} from './storageService';

/**
 * Supabase Backend Service Layer
 *
 * Reads ONLY public client env vars:
 *  - VITE_SUPABASE_URL
 *  - VITE_SUPABASE_ANON_KEY
 *
 * When configured, BizMate uses real Supabase Auth, PostgreSQL CRUD (RLS-scoped),
 * and the `bizmate-documents` Storage bucket for uploaded product images.
 * When unset, BizMate seamlessly falls back to localStorage demo mode so the app
 * remains usable offline and prior to connecting credentials.
 */

export const STORAGE_KEY = 'bizmate_workspace_state_v2';
const LEGACY_STORAGE_KEY = 'bizpilot_workspace_state_v2';
export const STORAGE_BUCKET = 'bizmate-documents';
export const SUPABASE_TABLES = [
  'profiles',
  'businesses',
  'invoices',
  'products',
  'saved_pricings',
  'leads',
  'complaints',
  'activities',
  'notifications',
];

function stripWrappingQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function normalizeSupabaseUrl(raw: string): {url: string | null; error: string | null} {
  const cleaned = stripWrappingQuotes(raw);
  if (!cleaned) return {url: null, error: null};

  // Handle common mistake: pasting project host without https://
  const withScheme = /^[a-z0-9-]+\.supabase\.(co|in|red)(\/.*)?$/i.test(cleaned)
    ? `https://${cleaned}`
    : cleaned;

  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        url: null,
        error: 'VITE_SUPABASE_URL must start with https:// (e.g., https://your-project.supabase.co).',
      };
    }
    if (!parsed.hostname.includes('.')) {
      return {
        url: null,
        error: 'VITE_SUPABASE_URL is not a valid domain (expected https://your-project.supabase.co).',
      };
    }
    return {url: parsed.origin, error: null};
  } catch {
    return {
      url: null,
      error: 'VITE_SUPABASE_URL must be a valid HTTP or HTTPS URL (e.g., https://your-project.supabase.co).',
    };
  }
}

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
const rawSupabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';

const cleanedRawUrl = stripWrappingQuotes(rawSupabaseUrl);
const {url: supabaseUrl, error: supabaseUrlError} = normalizeSupabaseUrl(rawSupabaseUrl);
const supabaseAnonKey = stripWrappingQuotes(rawSupabaseAnonKey);

const isSecretKeyInFrontend = supabaseAnonKey.startsWith('sb_secret_');
const isApiKeyInUrl = /^sb_(publishable|secret)_/i.test(cleanedRawUrl);

const configError: string | null = isSecretKeyInFrontend
  ? 'Security warning: VITE_SUPABASE_ANON_KEY contains a secret key (sb_secret_...). Remove it and use your publishable/anon public key instead.'
  : isApiKeyInUrl
    ? 'VITE_SUPABASE_URL contains an API key instead of your Project URL (expected https://your-project-id.supabase.co).'
    : supabaseUrlError ||
      (Boolean(supabaseUrl) && !supabaseAnonKey
        ? 'VITE_SUPABASE_ANON_KEY is missing.'
        : Boolean(supabaseAnonKey) && !cleanedRawUrl
          ? 'VITE_SUPABASE_URL is missing.'
          : null);

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey && !isSecretKeyInFrontend);

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey || isSecretKeyInFrontend) return null;
  if (!cachedClient) {
    try {
      cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      });
    } catch {
      return null;
    }
  }
  return cachedClient;
}

export interface BackendConnectionStatus {
  mode: 'local-demo' | 'supabase-configured';
  authReady: boolean;
  databaseReady: boolean;
  storageReady: boolean;
  tables: string[];
  bucket: string;
  configError: string | null;
}

export function getSupabaseStatus(): BackendConnectionStatus {
  return {
    mode: isSupabaseConfigured ? 'supabase-configured' : 'local-demo',
    authReady: isSupabaseConfigured,
    databaseReady: isSupabaseConfigured,
    storageReady: isSupabaseConfigured,
    tables: SUPABASE_TABLES,
    bucket: STORAGE_BUCKET,
    configError,
  };
}

function isUuid(value: string | undefined): value is string {
  return Boolean(
    value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value),
  );
}

function shortBizPrefix(businessId: string): string {
  return businessId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'BIZ';
}

function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return 'Just now';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 172800) return 'Yesterday';
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function toNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toDateOnly(value: string | null | undefined): string {
  if (!value) return TODAY_ISO;
  return value.slice(0, 10);
}

function hashToNumber(str: string, index: number): number {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % 1000000000;
  }
  return hash > 0 ? hash : 1000 + index;
}

function dataUrlToBlob(dataUrl: string): {blob: Blob; ext: string} {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid image format. Please choose a JPG, PNG, or WebP file.');
  }
  const mime = match[1];
  const base64 = match[2];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const extRaw = mime.split('/')[1] || 'jpg';
  const ext = extRaw === 'jpeg' ? 'jpg' : extRaw.replace(/[^a-z0-9]/gi, '');
  return {blob: new Blob([bytes], {type: mime}), ext};
}

// ============================================================
// Local storage helpers (fallback & offline cache)
// ============================================================

export function loadWorkspaceState(fallback: AppState): AppState {
  const saved =
    readLocalJSON<AppState | null>(STORAGE_KEY, null) ??
    readLocalJSON<AppState | null>(LEGACY_STORAGE_KEY, null);
  if (!saved || !Array.isArray(saved.businesses) || saved.businesses.length === 0) {
    return fallback;
  }

  const imageBySku = new Map<string, string>();
  for (const biz of fallback.businesses) {
    for (const prod of biz.products) {
      if (prod.imageUrl) imageBySku.set(prod.sku, prod.imageUrl);
    }
  }

  const oldSharedCharger = '/src/assets/images/prod_charger_1798048368763.jpg';
  const uniqueChargerSkus = new Set(['SKU-SAM-25', 'SKU-REM-33', 'WH-OR-20W']);

  const isLegacyOwner =
    saved.preferences?.ownerName === 'Tanvir Ahmed' ||
    saved.preferences?.ownerEmail === 'tanvir@dhakatech.com.bd';

  return {
    ...saved,
    user:
      saved.user &&
      (saved.user.name === 'Tanvir Ahmed' || saved.user.email === 'tanvir@dhakatech.com.bd')
        ? {
            ...saved.user,
            name: 'Sabiha',
            email: 'demo@example.com',
          }
        : saved.user,
    preferences: isLegacyOwner
      ? {
          ...saved.preferences,
          ownerName: 'Sabiha',
          ownerInitials: 'S',
          ownerEmail: 'demo@example.com',
        }
      : saved.preferences,
    businesses: saved.businesses.map((biz) => ({
      ...biz,
      products: biz.products.map((prod) => {
        const defaultImg = imageBySku.get(prod.sku);
        if (
          defaultImg &&
          (prod.imageUrl === undefined ||
            (uniqueChargerSkus.has(prod.sku) && prod.imageUrl === oldSharedCharger))
        ) {
          return {...prod, imageUrl: defaultImg};
        }
        return prod;
      }),
    })),
  };
}

export function saveWorkspaceState(state: AppState): void {
  writeLocalJSON(STORAGE_KEY, state);
}

export async function authenticateUserLocal(email: string, password: string): Promise<AuthUser> {
  await new Promise((resolve) => setTimeout(resolve, 350));
  if (!email.includes('@') || password.length < 6) {
    throw new Error('Invalid email or password format.');
  }
  const nameFromEmail = email
    .split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());

  return {
    id: `usr-${Date.now()}`,
    name: email.toLowerCase() === 'demo@example.com' ? 'Sabiha' : nameFromEmail,
    email,
    businessName: 'Dhaka Tech & Mart',
    role: 'Owner',
    provider: 'local',
  };
}

export async function registerUserLocal(
  fullName: string,
  businessName: string,
  email: string,
): Promise<AuthUser> {
  await new Promise((resolve) => setTimeout(resolve, 400));
  return {
    id: `usr-${Date.now()}`,
    name: fullName,
    email,
    businessName,
    role: 'Owner',
    provider: 'local',
  };
}

// ============================================================
// Supabase Auth
// ============================================================

export interface SignUpResult {
  user: AuthUser | null;
  needsEmailConfirmation: boolean;
}

export async function getSupabaseSession(): Promise<Session | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const {data, error} = await client.auth.getSession();
  if (error) return null;
  return data.session;
}

export async function signInWithSupabase(email: string, password: string): Promise<AuthUser> {
  const client = getSupabaseClient();
  const isSampleDemoLogin =
    email.trim().toLowerCase() === 'demo@example.com' && password === 'demo-only-123';
  if (!client || isSampleDemoLogin) {
    return authenticateUserLocal(email, password);
  }
  const {data, error} = await client.auth.signInWithPassword({email, password});
  if (error || !data.user) {
    throw new Error(error?.message || 'Unable to sign in with Supabase.');
  }
  const meta = data.user.user_metadata || {};
  const fallbackName =
    typeof meta.full_name === 'string' && meta.full_name.trim()
      ? meta.full_name.trim()
      : email.split('@')[0].replace(/[._-]+/g, ' ');
  const fallbackBiz =
    typeof meta.business_name === 'string' && meta.business_name.trim()
      ? meta.business_name.trim()
      : 'My Business';

  return {
    id: data.user.id,
    name: fallbackName,
    email: data.user.email || email,
    businessName: fallbackBiz,
    role: 'Owner',
    provider: 'supabase',
  };
}

export async function signUpWithSupabase(
  fullName: string,
  businessName: string,
  email: string,
  password: string,
): Promise<SignUpResult> {
  const client = getSupabaseClient();
  if (!client) {
    const user = await registerUserLocal(fullName, businessName, email);
    return {user, needsEmailConfirmation: false};
  }

  const {data, error} = await client.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        business_name: businessName,
      },
    },
  });

  if (error) {
    throw new Error(error.message || 'Unable to create account.');
  }
  if (!data.user) {
    throw new Error('Account creation did not return a user record.');
  }

  if (!data.session) {
    return {user: null, needsEmailConfirmation: true};
  }

  return {
    user: {
      id: data.user.id,
      name: fullName,
      email: data.user.email || email,
      businessName,
      role: 'Owner',
      provider: 'supabase',
    },
    needsEmailConfirmation: false,
  };
}

export async function signOutFromSupabase(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}

// ============================================================
// Seed new business in Supabase (prevents PK collisions via short prefix)
// ============================================================

async function seedBusinessRowsInSupabase(
  client: SupabaseClient,
  businessId: string,
  template: BusinessWorkspace,
): Promise<void> {
  const prefix = shortBizPrefix(businessId);

  const invoiceRows = template.invoices.map((inv, idx) => ({
    id: `INV-${prefix}-${String(idx + 1).padStart(3, '0')}`,
    business_id: businessId,
    customer: inv.customer,
    phone: inv.phone ?? null,
    due_date: inv.due,
    issued_at: inv.issuedAt,
    total: inv.total,
    paid: inv.paid,
    status: inv.status,
    payment_method: inv.paymentMethod ?? 'bKash',
  }));

  const productRows = template.products.map((prod) => ({
    sku: prod.sku,
    business_id: businessId,
    name: prod.name,
    category: prod.category,
    supplier: prod.supplier ?? null,
    qty: prod.qty,
    min_level: prod.min,
    cost: prod.cost,
    image_url: prod.imageUrl ?? null,
  }));

  const pricingRows = template.savedPricings.map((p) => ({
    business_id: businessId,
    product_name: p.productName,
    fixed_cost: p.fixedCost,
    variable_cost: p.variableCost,
    margin_pct: p.marginPct,
    expected_qty: p.expectedQty,
    selling_price: p.sellingPrice,
    break_even_qty: p.breakEvenQty,
    total_profit: p.totalProfit,
    saved_at: p.savedAt,
  }));

  const leadRows = template.leads.map((l) => ({
    business_id: businessId,
    name: l.name,
    contact: l.contact ?? null,
    source: l.source,
    value: l.value,
    stage: l.stage,
    followup_date: l.followup,
    notes: l.notes ?? null,
  }));

  const complaintRows = template.complaints.map((c, idx) => ({
    id: `TKT-${prefix}-${1040 + idx}`,
    business_id: businessId,
    customer: c.customer,
    subject: c.subject,
    category: c.category,
    priority: c.priority,
    status: c.status,
    message: c.message,
    analysis: c.analysis ?? null,
    created_at: c.createdAt,
  }));

  const activityRows = template.activities.map((a) => ({
    business_id: businessId,
    type: a.type,
    title: a.title,
    detail: a.detail,
  }));

  const notificationRows = template.notifications.map((n) => ({
    business_id: businessId,
    title: n.title,
    description: n.description,
    target: n.target,
    severity: n.severity,
    read: n.read,
  }));

  await Promise.all([
    invoiceRows.length ? client.from('invoices').insert(invoiceRows) : Promise.resolve(),
    productRows.length ? client.from('products').insert(productRows) : Promise.resolve(),
    pricingRows.length ? client.from('saved_pricings').insert(pricingRows) : Promise.resolve(),
    leadRows.length ? client.from('leads').insert(leadRows) : Promise.resolve(),
    complaintRows.length ? client.from('complaints').insert(complaintRows) : Promise.resolve(),
    activityRows.length ? client.from('activities').insert(activityRows) : Promise.resolve(),
    notificationRows.length ? client.from('notifications').insert(notificationRows) : Promise.resolve(),
  ]);
}

// ============================================================
// Fetch full workspace from Supabase PostgreSQL
// ============================================================

export async function fetchSupabaseWorkspace(
  userId: string,
  meta: {name?: string; email?: string; businessName?: string} = {},
): Promise<AppState> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase is not configured.');
  }

  const seed = createSeedState();

  // 1. Load or create user profile
  const {data: existingProfile, error: profileErr} = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (profileErr) {
    throw new Error(`Failed to load profile: ${profileErr.message}`);
  }

  let profile = existingProfile;
  if (!profile) {
    const ownerName = meta.name?.trim() || seed.preferences.ownerName;
    const ownerEmail = meta.email?.trim() || '';
    const {data: insertedProfile, error: insertProfErr} = await client
      .from('profiles')
      .insert({
        id: userId,
        owner_name: ownerName,
        owner_role: 'Owner',
        owner_email: ownerEmail,
        phone: seed.preferences.phone,
        address: seed.preferences.address,
      })
      .select('*')
      .single();

    if (insertProfErr) {
      throw new Error(`Failed to initialize profile: ${insertProfErr.message}`);
    }
    profile = insertedProfile;
  }

  // 2. Load or create business row
  const {data: existingBusinesses, error: bizErr} = await client
    .from('businesses')
    .select('*')
    .eq('owner_id', userId)
    .order('created_at', {ascending: true});

  if (bizErr) {
    throw new Error(`Failed to load businesses: ${bizErr.message}`);
  }

  let businessRows = existingBusinesses || [];
  if (businessRows.length === 0) {
    const initialBizName = meta.businessName?.trim() || 'Dhaka Tech & Mart';
    const {data: createdBiz, error: createBizErr} = await client
      .from('businesses')
      .insert({
        owner_id: userId,
        name: initialBizName,
        subtitle: 'Retail · BDT (৳)',
        currency_symbol: '৳',
      })
      .select('*')
      .single();

    if (createBizErr || !createdBiz) {
      throw new Error(`Failed to create business workspace: ${createBizErr?.message || 'Unknown error'}`);
    }

    await seedBusinessRowsInSupabase(client, createdBiz.id, seed.businesses[0]);
    businessRows = [createdBiz];
  }

  const businessIds = businessRows.map((b) => b.id as string);

  // 3. Load all module tables in parallel
  const [
    invoicesRes,
    productsRes,
    pricingsRes,
    leadsRes,
    complaintsRes,
    activitiesRes,
    notificationsRes,
  ] = await Promise.all([
    client.from('invoices').select('*').in('business_id', businessIds).order('issued_at', {ascending: false}),
    client.from('products').select('*').in('business_id', businessIds).order('created_at', {ascending: false}),
    client.from('saved_pricings').select('*').in('business_id', businessIds).order('created_at', {ascending: false}),
    client.from('leads').select('*').in('business_id', businessIds).order('created_at', {ascending: false}),
    client.from('complaints').select('*').in('business_id', businessIds).order('created_at', {ascending: false}),
    client.from('activities').select('*').in('business_id', businessIds).order('created_at', {ascending: false}).limit(50),
    client.from('notifications').select('*').in('business_id', businessIds).order('created_at', {ascending: false}).limit(50),
  ]);

  const firstError =
    invoicesRes.error ||
    productsRes.error ||
    pricingsRes.error ||
    leadsRes.error ||
    complaintsRes.error ||
    activitiesRes.error ||
    notificationsRes.error;
  if (firstError) {
    throw new Error(`Failed to load workspace data: ${firstError.message}`);
  }

  const businesses: BusinessWorkspace[] = businessRows.map((row, idx) => {
    const bizId = row.id as string;
    const baseTemplate = seed.businesses[idx % seed.businesses.length];

    const invoices: Invoice[] = (invoicesRes.data || [])
      .filter((r) => r.business_id === bizId)
      .map((r) => ({
        id: String(r.id),
        customer: String(r.customer),
        phone: r.phone ? String(r.phone) : undefined,
        due: toDateOnly(r.due_date as string),
        issuedAt: toDateOnly(r.issued_at as string),
        total: toNumber(r.total),
        paid: toNumber(r.paid),
        status: (r.status as InvoiceStatus) || 'Pending',
        paymentMethod: r.payment_method ? String(r.payment_method) : undefined,
      }));

    const products: Product[] = (productsRes.data || [])
      .filter((r) => r.business_id === bizId)
      .map((r) => ({
        sku: String(r.sku),
        name: String(r.name),
        category: String(r.category),
        supplier: r.supplier ? String(r.supplier) : undefined,
        qty: toNumber(r.qty),
        min: toNumber(r.min_level, 5),
        cost: toNumber(r.cost),
        imageUrl: r.image_url ? String(r.image_url) : undefined,
      }));

    const savedPricings: SavedPricing[] = (pricingsRes.data || [])
      .filter((r) => r.business_id === bizId)
      .map((r) => ({
        id: String(r.id),
        productName: String(r.product_name),
        fixedCost: toNumber(r.fixed_cost),
        variableCost: toNumber(r.variable_cost),
        marginPct: toNumber(r.margin_pct),
        expectedQty: toNumber(r.expected_qty, 1),
        sellingPrice: toNumber(r.selling_price),
        breakEvenQty: toNumber(r.break_even_qty),
        totalProfit: toNumber(r.total_profit),
        savedAt: toDateOnly(r.saved_at as string),
      }));

    const leads: Lead[] = (leadsRes.data || [])
      .filter((r) => r.business_id === bizId)
      .map((r, leadIdx) => {
        const remoteId = String(r.id);
        return {
          id: hashToNumber(remoteId, leadIdx),
          remoteId,
          name: String(r.name),
          contact: r.contact ? String(r.contact) : undefined,
          source: String(r.source || 'Direct'),
          value: toNumber(r.value),
          stage: (r.stage as LeadStage) || 'New',
          followup: toDateOnly(r.followup_date as string),
          notes: r.notes ? String(r.notes) : undefined,
        };
      });

    const complaints: Complaint[] = (complaintsRes.data || [])
      .filter((r) => r.business_id === bizId)
      .map((r) => ({
        id: String(r.id),
        customer: String(r.customer),
        subject: String(r.subject),
        category: String(r.category || 'General'),
        priority: (r.priority as TicketPriority) || 'Medium',
        status: (r.status as TicketStatus) || 'Open',
        message: String(r.message),
        createdAt: toDateOnly(r.created_at as string),
        analysis: r.analysis ? (r.analysis as ComplaintAnalysis) : undefined,
      }));

    const activities: ActivityItem[] = (activitiesRes.data || [])
      .filter((r) => r.business_id === bizId)
      .map((r) => ({
        id: String(r.id),
        type: (r.type as ActivityType) || 'invoice',
        title: String(r.title),
        detail: String(r.detail),
        timestamp: formatRelativeTime(r.created_at as string | null),
      }));

    const notifications: NotificationItem[] = (notificationsRes.data || [])
      .filter((r) => r.business_id === bizId)
      .map((r) => ({
        id: String(r.id),
        title: String(r.title),
        description: String(r.description),
        time: formatRelativeTime(r.created_at as string | null),
        read: Boolean(r.read),
        target: (r.target as ModuleView) || 'dashboard',
        severity: (r.severity as NotificationItem['severity']) || 'info',
      }));

    return {
      id: bizId,
      name: String(row.name),
      subtitle: String(row.subtitle || 'Retail · BDT (৳)'),
      currencySymbol: String(row.currency_symbol || '৳'),
      baseMonthlyCollected: baseTemplate.baseMonthlyCollected,
      basePaidCount: baseTemplate.basePaidCount,
      basePendingCount: baseTemplate.basePendingCount,
      baseOverdueCount: baseTemplate.baseOverdueCount,
      baseCatalogSkus: baseTemplate.baseCatalogSkus,
      baseInStockSkus: baseTemplate.baseInStockSkus,
      baseLowStockSkus: baseTemplate.baseLowStockSkus,
      baseOutOfStockSkus: baseTemplate.baseOutOfStockSkus,
      monthlyRevenue: baseTemplate.monthlyRevenue,
      salesPerformance: baseTemplate.salesPerformance,
      invoices,
      products,
      leads,
      complaints,
      activities,
      notifications,
      savedPricings,
    };
  });

  const ownerName = String(profile.owner_name || meta.name || 'Owner');
  const ownerEmail = String(profile.owner_email || meta.email || '');

  const preferences: BusinessPreferences = {
    ownerName,
    ownerInitials: getInitials(ownerName),
    ownerRole: String(profile.owner_role || 'Owner'),
    ownerEmail,
    phone: String(profile.phone || ''),
    address: String(profile.address || ''),
    emailAlerts: Boolean(profile.email_alerts ?? true),
    overdueReminders: Boolean(profile.overdue_reminders ?? true),
    lowStockAlerts: Boolean(profile.low_stock_alerts ?? true),
    leadFollowupDigest: Boolean(profile.lead_followup_digest ?? true),
  };

  return {
    activeBusinessId: businesses[0].id,
    businesses,
    preferences,
    user: {
      id: userId,
      name: ownerName,
      email: ownerEmail,
      businessName: businesses[0].name,
      role: preferences.ownerRole,
      provider: 'supabase',
    },
  };
}

// ============================================================
// Supabase Storage (product images in `bizmate-documents`)
// ============================================================

export async function uploadProductImageIfNeeded(
  businessId: string,
  sku: string,
  imageUrl?: string,
): Promise<string | undefined> {
  if (!imageUrl || !imageUrl.startsWith('data:image/')) {
    return imageUrl;
  }
  const client = getSupabaseClient();
  if (!client || !isUuid(businessId)) {
    return imageUrl;
  }

  const {blob, ext} = dataUrlToBlob(imageUrl);
  const safeSku = sku.toLowerCase().replace(/[^a-z0-9-_]/g, '-') || 'product';
  const filePath = `${businessId}/${safeSku}-${Date.now()}.${ext}`;

  const {error: uploadErr} = await client.storage.from(STORAGE_BUCKET).upload(filePath, blob, {
    contentType: blob.type,
    upsert: true,
  });

  if (uploadErr) {
    throw new Error(`Image upload failed: ${uploadErr.message}`);
  }

  const {data} = client.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}

// ============================================================
// Remote PostgreSQL CRUD helpers
// ============================================================

export function generateRemoteInvoiceId(businessId: string, existingCount: number): string {
  const prefix = shortBizPrefix(businessId);
  const suffix = String(Date.now()).slice(-3);
  return `INV-${prefix}-${String(existingCount + 1).padStart(2, '0')}${suffix}`;
}

export function generateRemoteTicketId(businessId: string, existingCount: number): string {
  const prefix = shortBizPrefix(businessId);
  const suffix = String(Date.now()).slice(-3);
  return `TKT-${prefix}-${100 + existingCount}${suffix}`;
}

export async function upsertInvoiceRemote(businessId: string, invoice: Invoice): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !isUuid(businessId)) return;
  const {error} = await client.from('invoices').upsert({
    id: invoice.id,
    business_id: businessId,
    customer: invoice.customer,
    phone: invoice.phone ?? null,
    due_date: invoice.due,
    issued_at: invoice.issuedAt,
    total: invoice.total,
    paid: invoice.paid,
    status: invoice.status,
    payment_method: invoice.paymentMethod ?? 'bKash',
  });
  if (error) throw new Error(error.message);
}

export async function deleteInvoiceRemote(invoiceId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const {error} = await client.from('invoices').delete().eq('id', invoiceId);
  if (error) throw new Error(error.message);
}

export async function upsertProductRemote(businessId: string, product: Product): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !isUuid(businessId)) return;
  const {error} = await client.from('products').upsert(
    {
      business_id: businessId,
      sku: product.sku,
      name: product.name,
      category: product.category,
      supplier: product.supplier ?? null,
      qty: product.qty,
      min_level: product.min,
      cost: product.cost,
      image_url: product.imageUrl ?? null,
    },
    {onConflict: 'business_id,sku'},
  );
  if (error) throw new Error(error.message);
}

export async function deleteProductRemote(businessId: string, sku: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !isUuid(businessId)) return;
  const {error} = await client
    .from('products')
    .delete()
    .eq('business_id', businessId)
    .eq('sku', sku);
  if (error) throw new Error(error.message);
}

export async function insertSavedPricingRemote(
  businessId: string,
  scenario: SavedPricing,
): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client || !isUuid(businessId)) return null;
  const {data, error} = await client
    .from('saved_pricings')
    .insert({
      business_id: businessId,
      product_name: scenario.productName,
      fixed_cost: scenario.fixedCost,
      variable_cost: scenario.variableCost,
      margin_pct: scenario.marginPct,
      expected_qty: scenario.expectedQty,
      selling_price: scenario.sellingPrice,
      break_even_qty: scenario.breakEvenQty,
      total_profit: scenario.totalProfit,
      saved_at: scenario.savedAt,
    })
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  return data?.id ? String(data.id) : null;
}

export async function deleteSavedPricingRemote(id: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !isUuid(id)) return;
  const {error} = await client.from('saved_pricings').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function insertLeadRemote(
  businessId: string,
  lead: Omit<Lead, 'id' | 'remoteId'>,
): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client || !isUuid(businessId)) return null;
  const {data, error} = await client
    .from('leads')
    .insert({
      business_id: businessId,
      name: lead.name,
      contact: lead.contact ?? null,
      source: lead.source,
      value: lead.value,
      stage: lead.stage,
      followup_date: lead.followup,
      notes: lead.notes ?? null,
    })
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  return data?.id ? String(data.id) : null;
}

export async function updateLeadStageRemote(remoteId: string | undefined, stage: LeadStage): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !isUuid(remoteId)) return;
  const {error} = await client.from('leads').update({stage}).eq('id', remoteId);
  if (error) throw new Error(error.message);
}

export async function deleteLeadRemote(remoteId: string | undefined): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !isUuid(remoteId)) return;
  const {error} = await client.from('leads').delete().eq('id', remoteId);
  if (error) throw new Error(error.message);
}

export async function upsertComplaintRemote(businessId: string, complaint: Complaint): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !isUuid(businessId)) return;
  const {error} = await client.from('complaints').upsert({
    id: complaint.id,
    business_id: businessId,
    customer: complaint.customer,
    subject: complaint.subject,
    category: complaint.category,
    priority: complaint.priority,
    status: complaint.status,
    message: complaint.message,
    analysis: complaint.analysis ?? null,
    created_at: complaint.createdAt,
  });
  if (error) throw new Error(error.message);
}

export async function updateComplaintStatusRemote(ticketId: string, status: TicketStatus): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const {error} = await client.from('complaints').update({status}).eq('id', ticketId);
  if (error) throw new Error(error.message);
}

export async function updateComplaintAnalysisRemote(
  ticketId: string,
  analysis: ComplaintAnalysis,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const {error} = await client.from('complaints').update({analysis}).eq('id', ticketId);
  if (error) throw new Error(error.message);
}

export async function insertActivityRemote(
  businessId: string,
  item: Omit<ActivityItem, 'id' | 'timestamp'>,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !isUuid(businessId)) return;
  await client.from('activities').insert({
    business_id: businessId,
    type: item.type,
    title: item.title,
    detail: item.detail,
  });
}

export async function insertNotificationRemote(
  businessId: string,
  item: Omit<NotificationItem, 'id' | 'time' | 'read'>,
): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client || !isUuid(businessId)) return null;
  const {data} = await client
    .from('notifications')
    .insert({
      business_id: businessId,
      title: item.title,
      description: item.description,
      target: item.target,
      severity: item.severity,
      read: false,
    })
    .select('id')
    .single();
  return data?.id ? String(data.id) : null;
}

export async function markNotificationReadRemote(id: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !isUuid(id)) return;
  await client.from('notifications').update({read: true}).eq('id', id);
}

export async function markAllNotificationsReadRemote(businessId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !isUuid(businessId)) return;
  await client.from('notifications').update({read: true}).eq('business_id', businessId);
}

export async function updateProfileRemote(
  userId: string,
  prefs: BusinessPreferences,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !isUuid(userId)) return;
  const {error} = await client
    .from('profiles')
    .update({
      owner_name: prefs.ownerName,
      owner_role: prefs.ownerRole,
      owner_email: prefs.ownerEmail,
      phone: prefs.phone,
      address: prefs.address,
      email_alerts: prefs.emailAlerts,
      overdue_reminders: prefs.overdueReminders,
      low_stock_alerts: prefs.lowStockAlerts,
      lead_followup_digest: prefs.leadFollowupDigest,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);
  if (error) throw new Error(error.message);
}

export async function updateBusinessRemote(
  businessId: string,
  name: string,
  subtitle: string,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !isUuid(businessId)) return;
  const {error} = await client
    .from('businesses')
    .update({name, subtitle})
    .eq('id', businessId);
  if (error) throw new Error(error.message);
}
