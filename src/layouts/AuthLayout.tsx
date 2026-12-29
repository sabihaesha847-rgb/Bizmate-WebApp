import {Link, Outlet} from 'react-router-dom';
import {BrandLogo} from '../components/BrandLogo';

export function AuthLayout() {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-main-bg">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex lg:col-span-6 bg-secondary-bg border-r border-light-blue-border p-12 flex-col justify-between">
        <Link to="/" className="inline-flex items-center gap-3 w-fit">
          <BrandLogo size="lg" />
          <span className="text-[22px] font-bold tracking-tight text-primary-text">BizMate</span>
        </Link>

        <div className="max-w-[460px] flex flex-col gap-4">
          <h1 className="text-[36px] leading-[1.15] font-bold tracking-tight text-primary-text text-balance">
            Clear finances and organized daily operations for growing teams.
          </h1>
          <p className="text-[15px] leading-relaxed text-secondary-text">
            Manage BDT invoices, monitor stock thresholds, model profitable pricing, follow up on B2B leads, and handle customer support from one dependable workspace.
          </p>
        </div>

        <p className="text-[13px] text-secondary-text">
          © 2026 BizMate · Built for retail and wholesale teams in Bangladesh
        </p>
      </div>

      {/* Right Auth Form Outlet */}
      <div className="lg:col-span-6 flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[420px] flex flex-col gap-6">
          <Link to="/" className="lg:hidden inline-flex items-center gap-2.5 w-fit">
            <BrandLogo size="md" />
            <span className="text-[20px] font-bold tracking-tight text-primary-text">BizMate</span>
          </Link>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
