import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {createSeedState} from '../data/seedData';
import {
  deleteInvoiceRemote,
  deleteLeadRemote,
  deleteProductRemote,
  deleteSavedPricingRemote,
  fetchSupabaseWorkspace,
  generateRemoteInvoiceId,
  generateRemoteTicketId,
  getSupabaseClient,
  getSupabaseSession,
  insertActivityRemote,
  insertLeadRemote,
  insertNotificationRemote,
  insertSavedPricingRemote,
  isSupabaseConfigured,
  loadWorkspaceState,
  markAllNotificationsReadRemote,
  markNotificationReadRemote,
  saveWorkspaceState,
  signInWithSupabase,
  signOutFromSupabase,
  signUpWithSupabase,
  updateBusinessRemote,
  updateComplaintAnalysisRemote,
  updateComplaintStatusRemote,
  updateLeadStageRemote,
  updateProfileRemote,
  uploadProductImageIfNeeded,
  upsertComplaintRemote,
  upsertInvoiceRemote,
  upsertProductRemote,
} from '../services/supabaseService';
import {formatBDT, getInitials, getTodayISO, TODAY_ISO} from '../utils/formatters';
import {getInvoiceDetails} from '../utils/invoices';
import type {
  ActivityItem,
  AppState,
  AuthUser,
  BusinessPreferences,
  BusinessWorkspace,
  Complaint,
  ComplaintAnalysis,
  DateRangeKey,
  Invoice,
  InvoiceStatus,
  Lead,
  LeadStage,
  NotificationItem,
  Product,
  SavedPricing,
  ToastMessage,
} from '../types/business';

interface WorkspaceContextValue {
  state: AppState;
  activeBusiness: BusinessWorkspace;
  unreadCount: number;
  dateRange: DateRangeKey;
  setDateRange: (range: DateRangeKey) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  addToast: (message: string, variant?: ToastMessage['variant']) => void;
  selectBusiness: (id: string) => void;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signUp: (
    fullName: string,
    businessName: string,
    email: string,
    password: string,
  ) => Promise<{user: AuthUser | null; needsEmailConfirmation: boolean}>;
  signOut: () => void;
  addInvoice: (
    input: Omit<Invoice, 'id' | 'issuedAt' | 'paid' | 'status'> & {status: InvoiceStatus},
  ) => void;
  markInvoicePaid: (invoiceId: string) => void;
  recordInvoicePayment: (invoiceId: string, amount: number) => void;
  deleteInvoice: (invoiceId: string) => void;
  addProduct: (prod: Omit<Product, 'sku'>) => void;
  updateProductImage: (sku: string, imageUrl?: string) => void;
  restockProduct: (sku: string, delta: number) => void;
  deleteProduct: (sku: string) => void;
  savePricing: (scenario: Omit<SavedPricing, 'id' | 'savedAt'>) => void;
  deletePricing: (id: string) => void;
  addLead: (lead: Omit<Lead, 'id'>) => void;
  updateLeadStage: (leadId: number, stage: LeadStage) => void;
  deleteLead: (leadId: number) => void;
  addComplaint: (complaint: Omit<Complaint, 'id' | 'status' | 'createdAt'>) => string;
  resolveComplaint: (ticketId: string) => void;
  attachComplaintAnalysis: (ticketId: string, analysis: ComplaintAnalysis) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateBusinessAndProfile: (
    bizName: string,
    bizSubtitle: string,
    prefs: BusinessPreferences,
  ) => void;
  togglePreference: (
    key: keyof Pick<
      BusinessPreferences,
      'emailAlerts' | 'overdueReminders' | 'lowStockAlerts' | 'leadFollowupDigest'
    >,
  ) => void;
  resetDemoData: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({children}: {children: ReactNode}) {
  const [state, setState] = useState<AppState>(() => loadWorkspaceState(createSeedState()));
  const [dateRange, setDateRange] = useState<DateRangeKey>('30d');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const hydratedUserIdRef = useRef<string | null>(null);

  const isRemote = isSupabaseConfigured && state.user?.provider === 'supabase';

  useEffect(() => {
    if (state.user?.provider !== 'supabase') {
      saveWorkspaceState(state);
    }
  }, [state]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message: string, variant: ToastMessage['variant'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), {id, message, variant}]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const handleRemoteError = useCallback(
    (actionLabel: string, err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Unexpected database error.';
      addToast(`${actionLabel}: ${msg}`, 'error');
    },
    [addToast],
  );

  // Hydrate existing Supabase session on mount and subscribe to auth changes
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const client = getSupabaseClient();
    if (!client) return;

    let active = true;

    const hydrate = async (
      userId: string,
      meta: {name?: string; email?: string; businessName?: string},
    ) => {
      if (hydratedUserIdRef.current === userId) return;
      hydratedUserIdRef.current = userId;
      try {
        const remoteState = await fetchSupabaseWorkspace(userId, meta);
        if (active) {
          setState(remoteState);
        }
      } catch (err) {
        hydratedUserIdRef.current = null;
        if (active) {
          handleRemoteError('Could not load Supabase workspace', err);
        }
      }
    };

    getSupabaseSession().then((session) => {
      if (!active || !session?.user) return;
      const meta = session.user.user_metadata || {};
      void hydrate(session.user.id, {
        name: typeof meta.full_name === 'string' ? meta.full_name : undefined,
        email: session.user.email,
        businessName: typeof meta.business_name === 'string' ? meta.business_name : undefined,
      });
    });

    const {data: subscription} = client.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'SIGNED_OUT') {
        hydratedUserIdRef.current = null;
        setState((prev) => ({...prev, user: null}));
        return;
      }
      if ((event === 'SIGNED_IN' || event === 'USER_UPDATED') && session?.user) {
        const meta = session.user.user_metadata || {};
        void hydrate(session.user.id, {
          name: typeof meta.full_name === 'string' ? meta.full_name : undefined,
          email: session.user.email,
          businessName: typeof meta.business_name === 'string' ? meta.business_name : undefined,
        });
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [handleRemoteError]);

  const activeBusiness = useMemo<BusinessWorkspace>(
    () => state.businesses.find((b) => b.id === state.activeBusinessId) || state.businesses[0],
    [state.activeBusinessId, state.businesses],
  );

  const unreadCount = useMemo(
    () => activeBusiness.notifications.filter((n) => !n.read).length,
    [activeBusiness.notifications],
  );

  const updateActiveBusiness = useCallback(
    (updater: (biz: BusinessWorkspace) => BusinessWorkspace) => {
      setState((prev) => ({
        ...prev,
        businesses: prev.businesses.map((biz) =>
          biz.id === prev.activeBusinessId ? updater(biz) : biz,
        ),
      }));
    },
    [],
  );

  const pushActivity = (
    biz: BusinessWorkspace,
    item: Omit<ActivityItem, 'id' | 'timestamp'>,
  ): ActivityItem[] => [
    {
      ...item,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: 'Just now',
    },
    ...biz.activities,
  ];

  const pushNotification = (
    biz: BusinessWorkspace,
    item: Omit<NotificationItem, 'id' | 'time' | 'read'>,
    idOverride?: string,
  ): NotificationItem[] => [
    {
      ...item,
      id: idOverride || `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      time: 'Just now',
      read: false,
    },
    ...biz.notifications,
  ];

  const selectBusiness = useCallback(
    (id: string) => {
      setState((prev) => ({...prev, activeBusinessId: id}));
      const target = state.businesses.find((b) => b.id === id);
      if (target) addToast(`Switched to ${target.name}.`, 'info');
    },
    [addToast, state.businesses],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const user = await signInWithSupabase(email, password);
      if (user.provider === 'supabase') {
        hydratedUserIdRef.current = user.id;
        const remoteState = await fetchSupabaseWorkspace(user.id, {
          name: user.name,
          email: user.email,
          businessName: user.businessName,
        });
        setState(remoteState);
        addToast(`Welcome back, ${remoteState.preferences.ownerName}.`);
        return remoteState.user || user;
      }

      setState((prev) => ({
        ...prev,
        user,
        preferences: {
          ...prev.preferences,
          ownerName: user.name,
          ownerEmail: user.email,
          ownerInitials: getInitials(user.name),
        },
      }));
      addToast(`Welcome back, ${user.name}.`);
      return user;
    },
    [addToast],
  );

  const signUp = useCallback(
    async (fullName: string, businessName: string, email: string, password: string) => {
      const result = await signUpWithSupabase(fullName, businessName, email, password);

      if (result.needsEmailConfirmation) {
        addToast('Account created. Check your email to confirm before signing in.', 'info');
        return result;
      }

      if (result.user?.provider === 'supabase') {
        hydratedUserIdRef.current = result.user.id;
        const remoteState = await fetchSupabaseWorkspace(result.user.id, {
          name: fullName,
          email,
          businessName,
        });
        setState(remoteState);
        addToast(`Cloud workspace created for ${businessName}.`);
        return {user: remoteState.user || result.user, needsEmailConfirmation: false};
      }

      if (result.user) {
        setState((prev) => ({
          ...prev,
          user: result.user,
          preferences: {
            ...prev.preferences,
            ownerName: fullName,
            ownerEmail: email,
            ownerInitials: getInitials(fullName),
          },
          businesses: prev.businesses.map((biz, idx) =>
            idx === 0 ? {...biz, name: businessName} : biz,
          ),
        }));
        addToast(`Account created for ${businessName}.`);
      }

      return result;
    },
    [addToast],
  );

  const signOut = useCallback(() => {
    hydratedUserIdRef.current = null;
    if (isSupabaseConfigured) {
      void signOutFromSupabase();
    }
    setState((prev) => ({...prev, user: null}));
    addToast('Signed out of BizMate workspace.', 'info');
  }, [addToast]);

  const addInvoice = useCallback(
    (input: Omit<Invoice, 'id' | 'issuedAt' | 'paid' | 'status'> & {status: InvoiceStatus}) => {
      const bizId = activeBusiness.id;
      const newId = isRemote
        ? generateRemoteInvoiceId(bizId, activeBusiness.invoices.length)
        : `${bizId === 'dhaka-tech' ? 'INV' : 'CTG'}-2026-0${90 + activeBusiness.invoices.length}`;

      const newInvoice: Invoice = {
        ...input,
        id: newId,
        paid: 0,
        issuedAt: getTodayISO(),
        status: getInvoiceDetails({due: input.due, total: input.total, paid: 0}).dbStatus,
      };
      const activityItem: Omit<ActivityItem, 'id' | 'timestamp'> = {
        type: 'invoice',
        title: 'New invoice created',
        detail: `${newId} for ${input.customer} · ${formatBDT(input.total, activeBusiness.currencySymbol)}`,
      };

      updateActiveBusiness((biz) => ({
        ...biz,
        invoices: [newInvoice, ...biz.invoices],
        activities: pushActivity(biz, activityItem),
      }));
      addToast(`Created invoice ${newId}.`);

      if (isRemote) {
        void upsertInvoiceRemote(bizId, newInvoice).catch((err) =>
          handleRemoteError('Save invoice failed', err),
        );
        void insertActivityRemote(bizId, activityItem);
      }
    },
    [
      activeBusiness.currencySymbol,
      activeBusiness.id,
      activeBusiness.invoices.length,
      addToast,
      handleRemoteError,
      isRemote,
      updateActiveBusiness,
    ],
  );

  const markInvoicePaid = useCallback(
    (invoiceId: string) => {
      const bizId = activeBusiness.id;
      const target = activeBusiness.invoices.find((i) => i.id === invoiceId);
      if (!target) return;
      const collectedNow = Math.max(0, target.total - target.paid);
      const updatedInvoice: Invoice = {...target, paid: target.total, status: 'Paid'};
      const activityItem: Omit<ActivityItem, 'id' | 'timestamp'> = {
        type: 'payment',
        title: 'Payment received',
        detail: `${formatBDT(collectedNow, activeBusiness.currencySymbol)} from ${target.customer} (${target.id})`,
      };
      const notifItem: Omit<NotificationItem, 'id' | 'time' | 'read'> = {
        title: `Payment settled: ${target.id}`,
        description: `${target.customer} paid ${formatBDT(collectedNow, activeBusiness.currencySymbol)}.`,
        target: 'finance',
        severity: 'success',
      };

      updateActiveBusiness((biz) => ({
        ...biz,
        invoices: biz.invoices.map((inv) => (inv.id === invoiceId ? updatedInvoice : inv)),
        activities: pushActivity(biz, activityItem),
        notifications: pushNotification(biz, notifItem),
      }));
      addToast(`Invoice ${invoiceId} marked as paid.`);

      if (isRemote) {
        void upsertInvoiceRemote(bizId, updatedInvoice).catch((err) =>
          handleRemoteError('Update invoice failed', err),
        );
        void insertActivityRemote(bizId, activityItem);
        void insertNotificationRemote(bizId, notifItem);
      }
    },
    [
      activeBusiness.currencySymbol,
      activeBusiness.id,
      activeBusiness.invoices,
      addToast,
      handleRemoteError,
      isRemote,
      updateActiveBusiness,
    ],
  );

  const recordInvoicePayment = useCallback(
    (invoiceId: string, amount: number) => {
      const bizId = activeBusiness.id;
      const target = activeBusiness.invoices.find((i) => i.id === invoiceId);
      if (!target) return;
      const newPaid = Math.min(target.total, target.paid + amount);
      const updatedInfo = getInvoiceDetails({
        due: target.due,
        total: target.total,
        paid: newPaid,
      });
      const fullyPaid = updatedInfo.isPaid;
      const updatedInvoice: Invoice = {
        ...target,
        paid: newPaid,
        status: updatedInfo.dbStatus,
      };
      const activityItem: Omit<ActivityItem, 'id' | 'timestamp'> = {
        type: 'payment',
        title: fullyPaid ? 'Payment received' : 'Partial payment recorded',
        detail: `${formatBDT(amount, activeBusiness.currencySymbol)} from ${target.customer} (${target.id})`,
      };

      updateActiveBusiness((biz) => ({
        ...biz,
        invoices: biz.invoices.map((inv) => (inv.id === invoiceId ? updatedInvoice : inv)),
        activities: pushActivity(biz, activityItem),
      }));
      addToast(`Recorded ${formatBDT(amount, activeBusiness.currencySymbol)} on ${invoiceId}.`);

      if (isRemote) {
        void upsertInvoiceRemote(bizId, updatedInvoice).catch((err) =>
          handleRemoteError('Record payment failed', err),
        );
        void insertActivityRemote(bizId, activityItem);
      }
    },
    [
      activeBusiness.currencySymbol,
      activeBusiness.id,
      activeBusiness.invoices,
      addToast,
      handleRemoteError,
      isRemote,
      updateActiveBusiness,
    ],
  );

  const deleteInvoice = useCallback(
    (invoiceId: string) => {
      updateActiveBusiness((biz) => ({
        ...biz,
        invoices: biz.invoices.filter((inv) => inv.id !== invoiceId),
      }));
      addToast(`Deleted invoice ${invoiceId}.`, 'info');
      if (isRemote) {
        void deleteInvoiceRemote(invoiceId).catch((err) =>
          handleRemoteError('Delete invoice failed', err),
        );
      }
    },
    [addToast, handleRemoteError, isRemote, updateActiveBusiness],
  );

  const addProduct = useCallback(
    (prod: Omit<Product, 'sku'>) => {
      const bizId = activeBusiness.id;
      const code = prod.name.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X') || 'PRD';
      const sku = `SKU-${code}-${activeBusiness.products.length + 11}`;
      const newProduct: Product = {...prod, sku};
      const activityItem: Omit<ActivityItem, 'id' | 'timestamp'> = {
        type: 'inventory',
        title: 'Product added',
        detail: `${prod.name} (${sku}) · ${prod.qty} initial units`,
      };

      updateActiveBusiness((biz) => ({
        ...biz,
        products: [newProduct, ...biz.products],
        activities: pushActivity(biz, activityItem),
      }));
      addToast(`Added ${prod.name} to inventory.`);

      if (isRemote) {
        void (async () => {
          try {
            const uploadedUrl = await uploadProductImageIfNeeded(bizId, sku, prod.imageUrl);
            const finalProduct = {...newProduct, imageUrl: uploadedUrl};
            if (uploadedUrl !== prod.imageUrl) {
              updateActiveBusiness((biz) => ({
                ...biz,
                products: biz.products.map((p) => (p.sku === sku ? finalProduct : p)),
              }));
            }
            await upsertProductRemote(bizId, finalProduct);
            await insertActivityRemote(bizId, activityItem);
          } catch (err) {
            handleRemoteError('Save product failed', err);
          }
        })();
      }
    },
    [
      activeBusiness.id,
      activeBusiness.products.length,
      addToast,
      handleRemoteError,
      isRemote,
      updateActiveBusiness,
    ],
  );

  const updateProductImage = useCallback(
    (sku: string, imageUrl?: string) => {
      const bizId = activeBusiness.id;
      const target = activeBusiness.products.find((p) => p.sku === sku);
      updateActiveBusiness((biz) => ({
        ...biz,
        products: biz.products.map((p) => (p.sku === sku ? {...p, imageUrl} : p)),
      }));
      addToast(
        imageUrl ? `Updated product photo for ${sku}.` : `Removed product photo for ${sku}.`,
        'info',
      );

      if (isRemote && target) {
        void (async () => {
          try {
            const uploadedUrl = await uploadProductImageIfNeeded(bizId, sku, imageUrl);
            const finalProduct = {...target, imageUrl: uploadedUrl};
            if (uploadedUrl !== imageUrl) {
              updateActiveBusiness((biz) => ({
                ...biz,
                products: biz.products.map((p) => (p.sku === sku ? finalProduct : p)),
              }));
            }
            await upsertProductRemote(bizId, finalProduct);
          } catch (err) {
            handleRemoteError('Update product image failed', err);
          }
        })();
      }
    },
    [
      activeBusiness.id,
      activeBusiness.products,
      addToast,
      handleRemoteError,
      isRemote,
      updateActiveBusiness,
    ],
  );

  const restockProduct = useCallback(
    (sku: string, delta: number) => {
      const bizId = activeBusiness.id;
      const target = activeBusiness.products.find((p) => p.sku === sku);
      if (!target) return;
      const updatedProduct: Product = {...target, qty: target.qty + delta};
      const activityItem: Omit<ActivityItem, 'id' | 'timestamp'> = {
        type: 'inventory',
        title: 'Product restocked',
        detail: `${target.name} · +${delta} units added to warehouse`,
      };

      updateActiveBusiness((biz) => ({
        ...biz,
        products: biz.products.map((p) => (p.sku === sku ? updatedProduct : p)),
        activities: pushActivity(biz, activityItem),
      }));
      addToast(`Restocked +${delta} units for ${sku}.`);

      if (isRemote) {
        void upsertProductRemote(bizId, updatedProduct).catch((err) =>
          handleRemoteError('Restock failed', err),
        );
        void insertActivityRemote(bizId, activityItem);
      }
    },
    [
      activeBusiness.id,
      activeBusiness.products,
      addToast,
      handleRemoteError,
      isRemote,
      updateActiveBusiness,
    ],
  );

  const deleteProduct = useCallback(
    (sku: string) => {
      const bizId = activeBusiness.id;
      updateActiveBusiness((biz) => ({
        ...biz,
        products: biz.products.filter((p) => p.sku !== sku),
      }));
      addToast(`Removed SKU ${sku}.`, 'info');
      if (isRemote) {
        void deleteProductRemote(bizId, sku).catch((err) =>
          handleRemoteError('Delete product failed', err),
        );
      }
    },
    [activeBusiness.id, addToast, handleRemoteError, isRemote, updateActiveBusiness],
  );

  const savePricing = useCallback(
    (scenario: Omit<SavedPricing, 'id' | 'savedAt'>) => {
      const bizId = activeBusiness.id;
      const tempId = `prc-${Date.now()}`;
      const newScenario: SavedPricing = {...scenario, id: tempId, savedAt: TODAY_ISO};

      updateActiveBusiness((biz) => ({
        ...biz,
        savedPricings: [newScenario, ...biz.savedPricings],
      }));
      addToast(`Saved pricing calculation for ${scenario.productName}.`);

      if (isRemote) {
        void insertSavedPricingRemote(bizId, newScenario)
          .then((remoteId) => {
            if (remoteId) {
              updateActiveBusiness((biz) => ({
                ...biz,
                savedPricings: biz.savedPricings.map((s) =>
                  s.id === tempId ? {...s, id: remoteId} : s,
                ),
              }));
            }
          })
          .catch((err) => handleRemoteError('Save pricing scenario failed', err));
      }
    },
    [activeBusiness.id, addToast, handleRemoteError, isRemote, updateActiveBusiness],
  );

  const deletePricing = useCallback(
    (id: string) => {
      updateActiveBusiness((biz) => ({
        ...biz,
        savedPricings: biz.savedPricings.filter((s) => s.id !== id),
      }));
      addToast('Removed saved scenario.', 'info');
      if (isRemote) {
        void deleteSavedPricingRemote(id).catch((err) =>
          handleRemoteError('Delete pricing scenario failed', err),
        );
      }
    },
    [addToast, handleRemoteError, isRemote, updateActiveBusiness],
  );

  const addLead = useCallback(
    (lead: Omit<Lead, 'id'>) => {
      const bizId = activeBusiness.id;
      const tempId = Date.now();
      const newLead: Lead = {...lead, id: tempId};
      const activityItem: Omit<ActivityItem, 'id' | 'timestamp'> = {
        type: 'lead',
        title: 'New lead added',
        detail: `${lead.name} · Est. deal ${formatBDT(lead.value, activeBusiness.currencySymbol)}`,
      };

      updateActiveBusiness((biz) => ({
        ...biz,
        leads: [newLead, ...biz.leads],
        activities: pushActivity(biz, activityItem),
      }));
      addToast(`Added lead ${lead.name}.`);

      if (isRemote) {
        void insertLeadRemote(bizId, lead)
          .then((remoteId) => {
            if (remoteId) {
              updateActiveBusiness((biz) => ({
                ...biz,
                leads: biz.leads.map((l) => (l.id === tempId ? {...l, remoteId} : l)),
              }));
            }
          })
          .catch((err) => handleRemoteError('Save lead failed', err));
        void insertActivityRemote(bizId, activityItem);
      }
    },
    [
      activeBusiness.currencySymbol,
      activeBusiness.id,
      addToast,
      handleRemoteError,
      isRemote,
      updateActiveBusiness,
    ],
  );

  const updateLeadStage = useCallback(
    (leadId: number, stage: LeadStage) => {
      const bizId = activeBusiness.id;
      const target = activeBusiness.leads.find((l) => l.id === leadId);
      if (!target) return;

      const activityItem: Omit<ActivityItem, 'id' | 'timestamp'> | null =
        stage === 'Converted'
          ? {
              type: 'lead',
              title: 'Lead converted',
              detail: `${target.name} · ${formatBDT(target.value, activeBusiness.currencySymbol)}`,
            }
          : null;

      updateActiveBusiness((biz) => ({
        ...biz,
        leads: biz.leads.map((l) => (l.id === leadId ? {...l, stage} : l)),
        activities: activityItem ? pushActivity(biz, activityItem) : biz.activities,
      }));
      addToast(`Lead moved to ${stage}.`);

      if (isRemote) {
        void updateLeadStageRemote(target.remoteId, stage).catch((err) =>
          handleRemoteError('Update lead stage failed', err),
        );
        if (activityItem) void insertActivityRemote(bizId, activityItem);
      }
    },
    [
      activeBusiness.currencySymbol,
      activeBusiness.id,
      activeBusiness.leads,
      addToast,
      handleRemoteError,
      isRemote,
      updateActiveBusiness,
    ],
  );

  const deleteLead = useCallback(
    (leadId: number) => {
      const target = activeBusiness.leads.find((l) => l.id === leadId);
      updateActiveBusiness((biz) => ({
        ...biz,
        leads: biz.leads.filter((l) => l.id !== leadId),
      }));
      addToast('Lead removed.', 'info');
      if (isRemote && target?.remoteId) {
        void deleteLeadRemote(target.remoteId).catch((err) =>
          handleRemoteError('Delete lead failed', err),
        );
      }
    },
    [activeBusiness.leads, addToast, handleRemoteError, isRemote, updateActiveBusiness],
  );

  const addComplaint = useCallback(
    (complaint: Omit<Complaint, 'id' | 'status' | 'createdAt'>): string => {
      const bizId = activeBusiness.id;
      const newId = isRemote
        ? generateRemoteTicketId(bizId, activeBusiness.complaints.length)
        : `TKT-${1043 + activeBusiness.complaints.length}`;

      const newComplaint: Complaint = {
        ...complaint,
        id: newId,
        status: 'Open',
        createdAt: TODAY_ISO,
      };
      const activityItem: Omit<ActivityItem, 'id' | 'timestamp'> = {
        type: 'support',
        title: 'Customer complaint submitted',
        detail: `Ticket ${newId} · ${complaint.subject}`,
      };
      const notifItem: Omit<NotificationItem, 'id' | 'time' | 'read'> | null =
        complaint.priority === 'Urgent'
          ? {
              title: `Urgent ticket: ${newId}`,
              description: `${complaint.customer} — ${complaint.subject}`,
              target: 'support',
              severity: 'danger',
            }
          : null;

      updateActiveBusiness((biz) => ({
        ...biz,
        complaints: [newComplaint, ...biz.complaints],
        activities: pushActivity(biz, activityItem),
        notifications: notifItem ? pushNotification(biz, notifItem) : biz.notifications,
      }));
      addToast(`Logged ticket ${newId}.`);

      if (isRemote) {
        void upsertComplaintRemote(bizId, newComplaint).catch((err) =>
          handleRemoteError('Save complaint failed', err),
        );
        void insertActivityRemote(bizId, activityItem);
        if (notifItem) void insertNotificationRemote(bizId, notifItem);
      }
      return newId;
    },
    [
      activeBusiness.complaints.length,
      activeBusiness.id,
      addToast,
      handleRemoteError,
      isRemote,
      updateActiveBusiness,
    ],
  );

  const resolveComplaint = useCallback(
    (ticketId: string) => {
      const bizId = activeBusiness.id;
      const activityItem: Omit<ActivityItem, 'id' | 'timestamp'> = {
        type: 'support',
        title: 'Support ticket resolved',
        detail: `Marked ${ticketId} as resolved`,
      };

      updateActiveBusiness((biz) => ({
        ...biz,
        complaints: biz.complaints.map((c) => (c.id === ticketId ? {...c, status: 'Resolved'} : c)),
        activities: pushActivity(biz, activityItem),
      }));
      addToast(`Ticket ${ticketId} marked resolved.`);

      if (isRemote) {
        void updateComplaintStatusRemote(ticketId, 'Resolved').catch((err) =>
          handleRemoteError('Resolve ticket failed', err),
        );
        void insertActivityRemote(bizId, activityItem);
      }
    },
    [activeBusiness.id, addToast, handleRemoteError, isRemote, updateActiveBusiness],
  );

  const attachComplaintAnalysis = useCallback(
    (ticketId: string, analysis: ComplaintAnalysis) => {
      updateActiveBusiness((biz) => ({
        ...biz,
        complaints: biz.complaints.map((c) => (c.id === ticketId ? {...c, analysis} : c)),
      }));
      if (isRemote) {
        void updateComplaintAnalysisRemote(ticketId, analysis).catch((err) =>
          handleRemoteError('Save ticket analysis failed', err),
        );
      }
    },
    [handleRemoteError, isRemote, updateActiveBusiness],
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      updateActiveBusiness((biz) => ({
        ...biz,
        notifications: biz.notifications.map((n) => (n.id === id ? {...n, read: true} : n)),
      }));
      if (isRemote) {
        void markNotificationReadRemote(id);
      }
    },
    [isRemote, updateActiveBusiness],
  );

  const markAllNotificationsRead = useCallback(() => {
    const bizId = activeBusiness.id;
    updateActiveBusiness((biz) => ({
      ...biz,
      notifications: biz.notifications.map((n) => ({...n, read: true})),
    }));
    addToast('All notifications marked read.', 'info');
    if (isRemote) {
      void markAllNotificationsReadRemote(bizId);
    }
  }, [activeBusiness.id, addToast, isRemote, updateActiveBusiness]);

  const updateBusinessAndProfile = useCallback(
    (bizName: string, bizSubtitle: string, prefs: BusinessPreferences) => {
      const bizId = activeBusiness.id;
      const userId = state.user?.id;
      setState((prev) => ({
        ...prev,
        preferences: prefs,
        businesses: prev.businesses.map((biz) =>
          biz.id === prev.activeBusinessId ? {...biz, name: bizName, subtitle: bizSubtitle} : biz,
        ),
      }));
      addToast('Business profile saved.');

      if (isRemote && userId) {
        void Promise.all([
          updateProfileRemote(userId, prefs),
          updateBusinessRemote(bizId, bizName, bizSubtitle),
        ]).catch((err) => handleRemoteError('Save profile failed', err));
      }
    },
    [activeBusiness.id, addToast, handleRemoteError, isRemote, state.user?.id],
  );

  const togglePreference = useCallback(
    (
      key: keyof Pick<
        BusinessPreferences,
        'emailAlerts' | 'overdueReminders' | 'lowStockAlerts' | 'leadFollowupDigest'
      >,
    ) => {
      const nextPrefs: BusinessPreferences = {
        ...state.preferences,
        [key]: !state.preferences[key],
      };
      setState((prev) => ({
        ...prev,
        preferences: nextPrefs,
      }));
      if (isRemote && state.user?.id) {
        void updateProfileRemote(state.user.id, nextPrefs).catch((err) =>
          handleRemoteError('Save alert preference failed', err),
        );
      }
    },
    [handleRemoteError, isRemote, state.preferences, state.user?.id],
  );

  const resetDemoData = useCallback(() => {
    if (isRemote && state.user?.id) {
      void fetchSupabaseWorkspace(state.user.id, {
        name: state.user.name,
        email: state.user.email,
        businessName: activeBusiness.name,
      })
        .then((fresh) => {
          setState(fresh);
          addToast('Refreshed latest data from Supabase.', 'info');
        })
        .catch((err) => handleRemoteError('Refresh failed', err));
      return;
    }
    setState(createSeedState());
    addToast('Workspace restored to sample business data.', 'info');
  }, [activeBusiness.name, addToast, handleRemoteError, isRemote, state.user]);

  const value: WorkspaceContextValue = {
    state,
    activeBusiness,
    unreadCount,
    dateRange,
    setDateRange,
    toasts,
    dismissToast,
    addToast,
    selectBusiness,
    signIn,
    signUp,
    signOut,
    addInvoice,
    markInvoicePaid,
    recordInvoicePayment,
    deleteInvoice,
    addProduct,
    updateProductImage,
    restockProduct,
    deleteProduct,
    savePricing,
    deletePricing,
    addLead,
    updateLeadStage,
    deleteLead,
    addComplaint,
    resolveComplaint,
    attachComplaintAnalysis,
    markNotificationRead,
    markAllNotificationsRead,
    updateBusinessAndProfile,
    togglePreference,
    resetDemoData,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider.');
  return ctx;
}
