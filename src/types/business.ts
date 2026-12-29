export type ModuleView =
  | 'dashboard'
  | 'finance'
  | 'inventory'
  | 'pricing'
  | 'sales'
  | 'support'
  | 'notifications'
  | 'settings'
  | 'help';

export type DateRangeKey = '7d' | '30d' | '90d' | '1y';

export type InvoiceStatus = 'Paid' | 'Pending' | 'Overdue';
export type InvoiceDisplayStatus = 'Paid' | 'Partial' | 'Pending' | 'Overdue' | 'Overdue · Partial';
export type InvoiceFilterTab = 'All' | 'Overdue' | 'Partial' | 'Pending' | 'Paid';

export interface Invoice {
  id: string;
  customer: string;
  phone?: string;
  due: string;
  total: number;
  paid: number;
  status: InvoiceStatus;
  paymentMethod?: string;
  issuedAt: string;
}

export interface Product {
  sku: string;
  name: string;
  category: string;
  qty: number;
  min: number;
  cost: number;
  supplier?: string;
  imageUrl?: string;
}

export type LeadStage = 'New' | 'Interested' | 'Negotiation' | 'Converted';

export interface Lead {
  id: number;
  remoteId?: string;
  name: string;
  contact?: string;
  source: string;
  value: number;
  stage: LeadStage;
  followup: string;
  notes?: string;
}

export type TicketPriority = 'Urgent' | 'Medium' | 'Low';
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved';
export type ReplyTone = 'Empathetic' | 'Concise' | 'Formal';

export interface ComplaintAnalysis {
  sentiment: 'Frustrated' | 'Concerned' | 'Neutral' | 'Positive';
  urgencyLevel: 'Critical' | 'High' | 'Normal';
  summary: string;
  recommendedAction: string;
  suggestedCategory: string;
}

export interface Complaint {
  id: string;
  customer: string;
  subject: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  message: string;
  createdAt: string;
  analysis?: ComplaintAnalysis;
}

export type ActivityType = 'invoice' | 'payment' | 'inventory' | 'lead' | 'support';

export interface ActivityItem {
  id: string;
  type: ActivityType;
  title: string;
  detail: string;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  target: ModuleView;
  severity: 'info' | 'warning' | 'danger' | 'success';
}

export interface RevenuePoint {
  month: string;
  collected: number;
}

export interface SalesBarPoint {
  period: string;
  actual: number;
  target: number;
}

export interface SavedPricing {
  id: string;
  productName: string;
  fixedCost: number;
  variableCost: number;
  marginPct: number;
  expectedQty: number;
  sellingPrice: number;
  breakEvenQty: number;
  totalProfit: number;
  savedAt: string;
}

export interface BusinessPreferences {
  ownerName: string;
  ownerInitials: string;
  ownerRole: string;
  ownerEmail: string;
  phone: string;
  address: string;
  emailAlerts: boolean;
  overdueReminders: boolean;
  lowStockAlerts: boolean;
  leadFollowupDigest: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  businessName: string;
  role: string;
  provider: 'local' | 'supabase';
}

export interface BusinessWorkspace {
  id: string;
  name: string;
  subtitle: string;
  currencySymbol: string;
  baseMonthlyCollected: number;
  basePaidCount: number;
  basePendingCount: number;
  baseOverdueCount: number;
  baseCatalogSkus: number;
  baseInStockSkus: number;
  baseLowStockSkus: number;
  baseOutOfStockSkus: number;
  monthlyRevenue: RevenuePoint[];
  salesPerformance: SalesBarPoint[];
  invoices: Invoice[];
  products: Product[];
  leads: Lead[];
  complaints: Complaint[];
  activities: ActivityItem[];
  notifications: NotificationItem[];
  savedPricings: SavedPricing[];
}

export interface ToastMessage {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}

export interface AppState {
  activeBusinessId: string;
  businesses: BusinessWorkspace[];
  preferences: BusinessPreferences;
  user: AuthUser | null;
}
