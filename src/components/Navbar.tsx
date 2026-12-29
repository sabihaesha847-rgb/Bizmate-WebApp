import {useEffect, useMemo, useRef, useState} from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  Headset,
  LogOut,
  Menu,
  PackagePlus,
  Plus,
  ReceiptText,
  Search,
  Settings,
  UserPlus,
} from './Icons';
import {Dropdown} from './Dropdown';
import {useWorkspace} from '../hooks/useWorkspace';
import {formatBDT} from '../utils/formatters';

interface NavbarProps {
  onOpenSidebar: () => void;
}

const ROUTE_TITLES: Record<string, [string, string]> = {
  '/dashboard': ['Dashboard', 'Business Overview'],
  '/finance': ['Finance', 'Finance & Invoices'],
  '/inventory': ['Inventory', 'Inventory Management'],
  '/pricing': ['Pricing', 'Pricing & Profitability'],
  '/sales': ['Sales', 'Sales & Leads'],
  '/support': ['Support', 'Customer Support'],
  '/notifications': ['Workspace', 'Notification Center'],
  '/settings': ['Workspace', 'Settings & Profile'],
  '/help': ['Workspace', 'Help & Support'],
};

interface SearchItem {
  id: string;
  label: string;
  sub: string;
  kind: 'Invoice' | 'SKU' | 'Lead' | 'Ticket';
  path: string;
}

export function Navbar({onOpenSidebar}: NavbarProps) {
  const {pathname} = useLocation();
  const navigate = useNavigate();
  const {activeBusiness, state, unreadCount, signOut} = useWorkspace();

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const results = useMemo<SearchItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const list: SearchItem[] = [];
    for (const inv of activeBusiness.invoices) {
      if (inv.id.toLowerCase().includes(q) || inv.customer.toLowerCase().includes(q)) {
        list.push({
          id: `inv-${inv.id}`,
          label: `${inv.id} — ${inv.customer}`,
          sub: `${formatBDT(inv.total, activeBusiness.currencySymbol)} · ${inv.status}`,
          kind: 'Invoice',
          path: '/finance',
        });
      }
    }
    for (const prod of activeBusiness.products) {
      if (prod.sku.toLowerCase().includes(q) || prod.name.toLowerCase().includes(q)) {
        list.push({
          id: `sku-${prod.sku}`,
          label: prod.name,
          sub: `${prod.sku} · ${prod.qty} units`,
          kind: 'SKU',
          path: '/inventory',
        });
      }
    }
    for (const lead of activeBusiness.leads) {
      if (lead.name.toLowerCase().includes(q) || lead.source.toLowerCase().includes(q)) {
        list.push({
          id: `lead-${lead.id}`,
          label: lead.name,
          sub: `${lead.stage} · ${formatBDT(lead.value, activeBusiness.currencySymbol)}`,
          kind: 'Lead',
          path: '/sales',
        });
      }
    }
    for (const tkt of activeBusiness.complaints) {
      if (
        tkt.id.toLowerCase().includes(q) ||
        tkt.customer.toLowerCase().includes(q) ||
        tkt.subject.toLowerCase().includes(q)
      ) {
        list.push({
          id: `tkt-${tkt.id}`,
          label: `${tkt.id} — ${tkt.customer}`,
          sub: `${tkt.subject} · ${tkt.priority}`,
          kind: 'Ticket',
          path: `/support?ticket=${encodeURIComponent(tkt.id)}`,
        });
      }
    }
    return list.slice(0, 8);
  }, [activeBusiness, query]);

  const [modLabel, pageLabel] = ROUTE_TITLES[pathname] ?? ['BizMate', 'Workspace'];

  return (
    <header className="sticky top-0 z-20 h-16 bg-card-bg border-b border-default-border px-4 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-default-border text-secondary-text hover:bg-secondary-bg shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0 text-[13px]">
          <span className="font-medium text-secondary-text hidden sm:inline whitespace-nowrap">
            {modLabel}
          </span>
          <span className="text-muted-text hidden sm:inline" aria-hidden="true">
            /
          </span>
          <span className="text-[15px] font-semibold text-primary-text truncate">{pageLabel}</span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {/* Global Search */}
        <div className="relative hidden md:block w-[270px] lg:w-[300px]" ref={searchWrapRef}>
          <label className="relative flex items-center">
            <span className="sr-only">Global Search</span>
            <Search className="w-4 h-4 text-secondary-text absolute left-3 pointer-events-none" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search invoices, SKUs, leads..."
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-secondary-bg border border-default-border text-[13px] text-primary-text placeholder:text-muted-text focus:bg-card-bg focus:border-brand-blue focus:ring-2 focus:ring-light-blue-surface focus:outline-none transition-colors"
            />
          </label>

          {searchOpen && query.trim().length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-card-bg border border-default-border rounded-lg shadow-lg py-1.5 z-50 max-h-[340px] overflow-y-auto">
              {results.length === 0 ? (
                <p className="px-3.5 py-3 text-[13px] text-secondary-text">
                  No matches for &ldquo;{query.trim()}&rdquo;.
                </p>
              ) : (
                results.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigate(item.path);
                      setQuery('');
                      setSearchOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-secondary-bg flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-primary-text truncate">
                        {item.label}
                      </p>
                      <p className="text-[12px] text-secondary-text truncate">{item.sub}</p>
                    </div>
                    <span className="text-[11px] font-semibold text-light-on-primary-container whitespace-nowrap shrink-0">
                      {item.kind}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Quick Add */}
        <Dropdown
          menuWidthClass="w-[212px]"
          trigger={(open, toggle) => (
            <button
              type="button"
              aria-expanded={open}
              onClick={toggle}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 sm:px-4 rounded-lg bg-light-primary text-white hover:bg-secondary-blue transition-colors text-[13px] font-semibold whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Quick Add</span>
            </button>
          )}
        >
          {(close) => (
            <>
              <button
                type="button"
                onClick={() => {
                  close();
                  navigate('/finance?new=1');
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-medium text-primary-text hover:bg-secondary-bg"
              >
                <ReceiptText className="w-4 h-4 text-light-on-primary-container shrink-0" />
                <span>Create Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  navigate('/inventory?new=1');
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-medium text-primary-text hover:bg-secondary-bg"
              >
                <PackagePlus className="w-4 h-4 text-light-on-primary-container shrink-0" />
                <span>Add Product</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  navigate('/sales?new=1');
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-medium text-primary-text hover:bg-secondary-bg"
              >
                <UserPlus className="w-4 h-4 text-light-on-primary-container shrink-0" />
                <span>Add Lead</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  navigate('/support?new=1');
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-medium text-primary-text hover:bg-secondary-bg"
              >
                <Headset className="w-4 h-4 text-light-on-primary-container shrink-0" />
                <span>Log Complaint</span>
              </button>
            </>
          )}
        </Dropdown>

        {/* Notifications */}
        <button
          type="button"
          onClick={() => navigate('/notifications')}
          aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
          className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg bg-card-bg border border-default-border text-secondary-text hover:bg-secondary-bg hover:text-primary-text hover:border-light-blue-border transition-colors shrink-0"
        >
          <Bell className="w-[18px] h-[18px]" />
          {unreadCount > 0 && (
            <span
              className="absolute top-2 right-2 w-2 h-2 rounded-full bg-brand-blue"
              aria-hidden="true"
            />
          )}
        </button>

        {/* Profile */}
        <div className="hidden sm:block">
          <Dropdown
            menuWidthClass="w-[216px]"
            trigger={(open, toggle) => (
              <button
                type="button"
                aria-expanded={open}
                aria-label="User profile menu"
                onClick={toggle}
                className="inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full border border-default-border hover:bg-secondary-bg transition-colors"
              >
                <span className="w-8 h-8 rounded-full bg-light-blue-surface text-light-on-primary-container flex items-center justify-center text-[12px] font-semibold">
                  {state.preferences.ownerInitials}
                </span>
                <ChevronDown className="w-4 h-4 text-secondary-text" />
              </button>
            )}
          >
            {(close) => (
              <>
                <div className="px-3.5 py-2 border-b border-default-border">
                  <p className="text-[13px] font-semibold text-primary-text truncate">
                    {state.preferences.ownerName}
                  </p>
                  <p className="text-[12px] text-secondary-text truncate">{activeBusiness.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    navigate('/settings');
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-[13px] text-primary-text hover:bg-secondary-bg"
                >
                  <Settings className="w-4 h-4 text-secondary-text" />
                  <span>Settings &amp; Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    signOut();
                    navigate('/login');
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-[13px] text-danger hover:bg-danger-surface/50"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </>
            )}
          </Dropdown>
        </div>
      </div>
    </header>
  );
}
