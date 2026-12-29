import {useEffect, useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {FormField, INPUT_CLASS} from '../components/FormField';
import {
  CheckCircle2,
  Database,
  RotateCcw,
  ShieldCheck,
  User,
} from '../components/Icons';
import {Modal} from '../components/Modal';
import {StatusBadge} from '../components/StatusBadge';
import {useWorkspace} from '../hooks/useWorkspace';
import {getSupabaseStatus} from '../services/supabaseService';
import {getInitials} from '../utils/formatters';
import {settingsProfileSchema} from '../utils/validation';

type SettingsFormValues = z.infer<typeof settingsProfileSchema>;

export function SettingsPage() {
  const {state, activeBusiness, updateBusinessAndProfile, togglePreference, resetDemoData} =
    useWorkspace();
  const [showResetModal, setShowResetModal] = useState(false);

  const backendStatus = getSupabaseStatus();

  const {
    register,
    handleSubmit,
    reset,
    formState: {errors, isDirty},
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsProfileSchema) as never,
    defaultValues: {
      businessName: activeBusiness.name,
      businessSubtitle: activeBusiness.subtitle,
      ownerName: state.preferences.ownerName,
      ownerRole: state.preferences.ownerRole,
      ownerEmail: state.preferences.ownerEmail,
      phone: state.preferences.phone,
      address: state.preferences.address,
    },
  });

  useEffect(() => {
    reset({
      businessName: activeBusiness.name,
      businessSubtitle: activeBusiness.subtitle,
      ownerName: state.preferences.ownerName,
      ownerRole: state.preferences.ownerRole,
      ownerEmail: state.preferences.ownerEmail,
      phone: state.preferences.phone,
      address: state.preferences.address,
    });
  }, [activeBusiness.id, activeBusiness.name, activeBusiness.subtitle, reset, state.preferences]);

  const onSave = (values: SettingsFormValues) => {
    updateBusinessAndProfile(values.businessName, values.businessSubtitle, {
      ...state.preferences,
      ownerName: values.ownerName,
      ownerInitials: getInitials(values.ownerName),
      ownerRole: values.ownerRole,
      ownerEmail: values.ownerEmail,
      phone: values.phone,
      address: values.address,
    });
  };

  const preferenceItems = [
    {
      key: 'emailAlerts' as const,
      title: 'Daily Email Digest',
      description: 'Receive a morning summary of collections, sales pipeline, and urgent alerts.',
    },
    {
      key: 'overdueReminders' as const,
      title: 'Overdue Invoice Reminders',
      description: 'Highlight unpaid B2B invoices automatically when past their due date.',
    },
    {
      key: 'lowStockAlerts' as const,
      title: 'Low Stock Threshold Alerts',
      description: 'Surface reorder warnings whenever warehouse SKUs drop to minimum level.',
    },
    {
      key: 'leadFollowupDigest' as const,
      title: 'Lead Follow-Up Reminders',
      description: 'Notify sales managers when prospect follow-up dates are due today.',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] leading-[34px] font-bold tracking-tight text-primary-text">
          Settings &amp; Business Profile
        </h1>
        <p className="text-[14px] text-secondary-text mt-1">
          Manage business details, alert preferences, and cloud backend integration readiness for {activeBusiness.name}.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Profile Form */}
        <form
          onSubmit={handleSubmit(onSave)}
          className="xl:col-span-7 bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-default-border">
            <div className="w-9 h-9 rounded-lg bg-light-blue-surface text-light-on-primary-container flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[16px] font-semibold text-primary-text">
                Business &amp; Owner Profile
              </h2>
              <p className="text-[12px] text-secondary-text">
                Displayed across invoices, support replies, and workspace switcher
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Business Name" error={errors.businessName?.message}>
              <input type="text" className={INPUT_CLASS} {...register('businessName')} />
            </FormField>
            <FormField label="Business Label / Sector" error={errors.businessSubtitle?.message}>
              <input type="text" className={INPUT_CLASS} {...register('businessSubtitle')} />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Owner / Admin Name" error={errors.ownerName?.message}>
              <input type="text" className={INPUT_CLASS} {...register('ownerName')} />
            </FormField>
            <FormField label="Role / Title" error={errors.ownerRole?.message}>
              <input type="text" className={INPUT_CLASS} {...register('ownerRole')} />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Business Email" error={errors.ownerEmail?.message}>
              <input type="email" className={INPUT_CLASS} {...register('ownerEmail')} />
            </FormField>
            <FormField label="Phone Number" error={errors.phone?.message}>
              <input type="text" className={INPUT_CLASS} {...register('phone')} />
            </FormField>
          </div>

          <FormField label="Office / Warehouse Address" error={errors.address?.message}>
            <input type="text" className={INPUT_CLASS} {...register('address')} />
          </FormField>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={!isDirty}
              onClick={() => reset()}
              className="h-10 px-4 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[13px] font-medium text-primary-text disabled:opacity-50"
            >
              Discard
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[13px] font-semibold transition-colors"
            >
              Save Changes
            </button>
          </div>
        </form>

        {/* Right Column: Alerts + Supabase Readiness + Danger Zone */}
        <div className="xl:col-span-5 space-y-5">
          {/* Alert Preferences */}
          <section className="bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
            <h2 className="text-[16px] font-semibold text-primary-text">Alert Preferences</h2>
            <div className="divide-y divide-default-border">
              {preferenceItems.map((pref) => {
                const enabled = state.preferences[pref.key];
                return (
                  <div
                    key={pref.key}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-primary-text">{pref.title}</p>
                      <p className="text-[12px] text-secondary-text">{pref.description}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => togglePreference(pref.key)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        enabled ? 'bg-brand-blue' : 'bg-default-border'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                          enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Backend Integration Readiness */}
          <section className="bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-brand-blue" />
                <h2 className="text-[16px] font-semibold text-primary-text">
                  Backend Integration Readiness
                </h2>
              </div>
              <StatusBadge
                label={
                  backendStatus.mode === 'supabase-configured' ? 'Cloud Connected' : 'Local Workspace'
                }
                tone={backendStatus.mode === 'supabase-configured' ? 'success' : 'info'}
              />
            </div>

            <p className="text-[12px] text-secondary-text leading-relaxed">
              The frontend service layer is prepared for Supabase Authentication, PostgreSQL storage, and file uploads via server environment variables. No credentials are stored in client code.
            </p>

            {backendStatus.configError && (
              <div
                role="alert"
                className="rounded-lg border border-warning/40 bg-warning-surface px-3 py-2 text-[12px] text-warning font-medium"
              >
                {backendStatus.configError} Running in Local Workspace mode until fixed.
              </div>
            )}

            <div className="space-y-2 text-[12px]">
              <div className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-secondary-bg">
                <span className="font-medium text-primary-text inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-brand-blue" />
                  Supabase Auth
                </span>
                <span className="text-secondary-text">
                  {backendStatus.authReady ? 'Connected' : 'Ready to connect'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-secondary-bg">
                <span className="font-medium text-primary-text inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-brand-blue" />
                  PostgreSQL Schema
                </span>
                <span className="text-secondary-text tabular-nums">
                  {backendStatus.tables.length} tables mapped
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-secondary-bg">
                <span className="font-medium text-primary-text">Storage Bucket</span>
                <span className="font-mono text-[11px] text-secondary-text">
                  {backendStatus.bucket}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {backendStatus.tables.map((tbl) => (
                <span
                  key={tbl}
                  className="px-2 py-0.5 rounded bg-secondary-bg border border-default-border font-mono text-[11px] text-secondary-text"
                >
                  {tbl}
                </span>
              ))}
            </div>
          </section>

          {/* Reset Demo Data */}
          <section className="bg-card-bg border border-danger/25 rounded-xl p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h3 className="text-[14px] font-semibold text-primary-text">Reset Sample Data</h3>
              <p className="text-[12px] text-secondary-text mt-0.5">
                Restore initial Bangladeshi business records across all modules.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              className="shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-danger/30 bg-danger-surface/60 text-danger hover:bg-danger hover:text-white text-[12px] font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </section>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Modal
        open={showResetModal}
        onClose={() => setShowResetModal(false)}
        title="Restore Sample Workspace Data?"
        description="This will replace any invoices, products, leads, tickets, and pricing scenarios you created locally with the original Bangladeshi demo dataset."
        maxWidthClass="max-w-[440px]"
      >
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => setShowResetModal(false)}
            className="h-10 px-4 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[13px] font-medium text-primary-text"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              resetDemoData();
              setShowResetModal(false);
            }}
            className="h-10 px-4 rounded-lg bg-danger hover:bg-red-700 text-white text-[13px] font-semibold transition-colors"
          >
            Yes, Reset Data
          </button>
        </div>
      </Modal>
    </div>
  );
}
