import {NavLink, useNavigate} from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Calculator,
  Check,
  ChevronsUpDown,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Package,
  ReceiptText,
  Settings,
  SupportAgent,
  TrendingUp,
  X,
} from './Icons';
import {BrandLogo} from './BrandLogo';
import {Dropdown} from './Dropdown';
import {useWorkspace} from '../hooks/useWorkspace';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRIMARY_NAV = [
  {to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard},
  {to: '/finance', label: 'Finance & Invoices', icon: ReceiptText},
  {to: '/inventory', label: 'Inventory Management', icon: Package},
  {to: '/pricing', label: 'Pricing Calculator', icon: Calculator},
  {to: '/sales', label: 'Sales & Leads', icon: TrendingUp},
  {to: '/support', label: 'Customer Support', icon: SupportAgent},
];

export function Sidebar({isOpen, onClose}: SidebarProps) {
  const navigate = useNavigate();
  const {state, activeBusiness, selectBusiness, unreadCount, signOut} = useWorkspace();

  const handleLogout = () => {
    signOut();
    onClose();
    navigate('/login');
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-primary-text/30 z-30 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Workspace sidebar"
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen overflow-y-auto w-[256px] bg-card-bg border-r border-default-border flex flex-col justify-between shrink-0 transition-transform duration-200 ease-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand & Business Selector */}
          <div className="p-5 border-b border-default-border flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <NavLink
                to="/dashboard"
                onClick={onClose}
                className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue rounded-md"
              >
                <BrandLogo size="md" />
                <div className="flex flex-col">
                  <span className="text-[18px] font-bold leading-tight text-primary-text tracking-tight">
                    BizMate
                  </span>
                  <span className="text-[11px] font-medium text-secondary-text leading-tight">
                    Business Control
                  </span>
                </div>
              </NavLink>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md text-secondary-text hover:bg-secondary-bg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <Dropdown
              align="left"
              menuWidthClass="w-full"
              trigger={(open, toggle) => (
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={toggle}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-secondary-bg border border-light-blue-border hover:border-brand-blue transition-colors text-left"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-primary-text truncate">
                      {activeBusiness.name}
                    </p>
                    <p className="text-[12px] text-secondary-text truncate">
                      {activeBusiness.subtitle}
                    </p>
                  </div>
                  <ChevronsUpDown className="w-4 h-4 text-secondary-text shrink-0" />
                </button>
              )}
            >
              {(close) =>
                state.businesses.map((biz) => {
                  const selected = biz.id === activeBusiness.id;
                  return (
                    <button
                      key={biz.id}
                      type="button"
                      onClick={() => {
                        selectBusiness(biz.id);
                        close();
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-secondary-bg flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-[13px] font-medium truncate ${
                            selected ? 'text-primary-text' : 'text-secondary-text'
                          }`}
                        >
                          {biz.name}
                        </p>
                        <p className="text-[11px] text-muted-text truncate">{biz.subtitle}</p>
                      </div>
                      {selected && (
                        <Check className="w-4 h-4 text-light-on-primary-container shrink-0" />
                      )}
                    </button>
                  );
                })
              }
            </Dropdown>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Main navigation" className="p-3 flex flex-col gap-1">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  className={({isActive}) =>
                    `w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[14px] font-medium transition-colors ${
                      isActive
                        ? 'bg-light-primary-container text-light-on-primary-container'
                        : 'text-secondary-text hover:bg-secondary-bg hover:text-primary-text'
                    }`
                  }
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate whitespace-nowrap">{item.label}</span>
                </NavLink>
              );
            })}

            <NavLink
              to="/notifications"
              onClick={onClose}
              className={({isActive}) =>
                `w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-[14px] font-medium transition-colors ${
                  isActive
                    ? 'bg-light-primary-container text-light-on-primary-container'
                    : 'text-secondary-text hover:bg-secondary-bg hover:text-primary-text'
                }`
              }
            >
              <span className="flex items-center gap-3 min-w-0">
                <Bell className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate whitespace-nowrap">Notifications</span>
              </span>
              {unreadCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-light-primary text-white text-[12px] font-semibold tabular-nums shrink-0">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          </nav>
        </div>

        {/* Bottom Navigation */}
        <div className="p-3 border-t border-default-border flex flex-col gap-1">
          <NavLink
            to="/"
            onClick={onClose}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[14px] font-medium text-light-on-primary-container hover:bg-secondary-bg transition-colors"
          >
            <ArrowLeft className="w-[18px] h-[18px] shrink-0" />
            <span className="whitespace-nowrap">Public Website</span>
          </NavLink>

          <NavLink
            to="/settings"
            onClick={onClose}
            className={({isActive}) =>
              `w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors ${
                isActive
                  ? 'bg-light-primary-container text-light-on-primary-container'
                  : 'text-secondary-text hover:bg-secondary-bg hover:text-primary-text'
              }`
            }
          >
            <Settings className="w-[18px] h-[18px] shrink-0" />
            <span className="whitespace-nowrap">Settings</span>
          </NavLink>

          <NavLink
            to="/help"
            onClick={onClose}
            className={({isActive}) =>
              `w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[14px] font-medium transition-colors ${
                isActive
                  ? 'bg-light-primary-container text-light-on-primary-container'
                  : 'text-secondary-text hover:bg-secondary-bg hover:text-primary-text'
              }`
            }
          >
            <HelpCircle className="w-[18px] h-[18px] shrink-0" />
            <span className="whitespace-nowrap">Help &amp; Support</span>
          </NavLink>

          <div className="mt-1 pt-2.5 border-t border-default-border flex items-center justify-between gap-2 px-1.5">
            <button
              type="button"
              onClick={() => {
                navigate('/settings');
                onClose();
              }}
              className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-80 transition-opacity"
            >
              <div className="w-8 h-8 rounded-full bg-light-blue-surface text-light-on-primary-container flex items-center justify-center shrink-0 text-[12px] font-semibold">
                {state.preferences.ownerInitials}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-primary-text truncate">
                  {state.preferences.ownerName}
                </p>
                <p className="text-[12px] text-secondary-text truncate">
                  {state.preferences.ownerRole}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex items-center justify-center w-8 h-8 rounded-md text-secondary-text hover:bg-danger-surface hover:text-on-danger-surface transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
