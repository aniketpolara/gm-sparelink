import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { ExternalLink, FolderTree, LayoutDashboard, Link2, LogOut, Menu, MonitorSmartphone, Package, Settings, Share2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo, PageLoader } from '../components/ui';
import { Suspense } from 'react';
import { cn } from '../utils/format';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/preview', label: 'Catalogue Preview', icon: MonitorSmartphone },
  { to: '/admin/share', label: 'Share Catalogue', icon: Share2, admin: true },
  { to: '/admin/client-links', label: 'Client Links', icon: Link2, admin: true },
  { to: '/admin/settings', label: 'Settings', icon: Settings, admin: true },
];

export default function AdminLayout() {
  const { user, logout, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  const sidebar = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-300">
      <div className="flex items-center justify-between h-16 px-5 border-b border-white/5">
        <Logo size={34} light sub="Catalogue Admin" />
        <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setOpen(false)} aria-label="Close menu"><X className="size-5" /></button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV.filter((n) => !n.admin || isAdmin).map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn('group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors', isActive ? 'bg-white/[0.08] text-white' : 'hover:bg-white/[0.04] hover:text-white')
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brand-gradient" />}
                <Icon className={cn('size-[18px]', isActive ? 'text-brand-400' : 'text-slate-500 group-hover:text-slate-300')} />
                {label}
              </>
            )}
          </NavLink>
        ))}
        <a href="/catalogue" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-white/[0.04] hover:text-white">
          <ExternalLink className="size-[18px] text-slate-500" /> View Website
        </a>
      </nav>
      <div className="border-t border-white/5 p-3">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="size-9 rounded-full bg-brand-gradient flex items-center justify-center text-white text-sm font-bold">{user?.name?.[0]?.toUpperCase()}</div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 truncate capitalize">{user?.role}</p>
          </div>
        </div>
        <button onClick={logout} className="mt-1 w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-white/[0.04] hover:text-white">
          <LogOut className="size-[18px] text-slate-500" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh">
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 z-30">{sidebar}</aside>
      {open && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-slate-900/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="lg:hidden sticky top-0 z-20 flex items-center gap-3 h-14 px-4 bg-white/90 backdrop-blur border-b border-slate-200">
          <button className="icon-btn -ml-2" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="size-5" /></button>
          <Logo size={28} />
        </header>
        <main className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1400px] mx-auto">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
