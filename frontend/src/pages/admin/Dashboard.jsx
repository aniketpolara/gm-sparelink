import { Link } from 'react-router';
import { ArrowRight, CircleCheck, CircleOff, Eye, EyeOff, FolderTree, Link2, Package, Plus, Share2 } from 'lucide-react';
import { dashboardApi } from '../../services/api';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { ErrorBox, PageHeader, PageLoader, StatusBadge, Thumb } from '../../components/ui';
import { formatDate, formatPrice } from '../../utils/format';

const CARDS = [
  { key: 'totalProducts', label: 'Total Products', icon: Package, tone: 'bg-slate-900 text-white' },
  { key: 'activeProducts', label: 'Active Products', icon: CircleCheck, tone: 'bg-emerald-50 text-emerald-600' },
  { key: 'inactiveProducts', label: 'Inactive Products', icon: CircleOff, tone: 'bg-slate-100 text-slate-500' },
  { key: 'totalCategories', label: 'Categories', icon: FolderTree, tone: 'bg-brand-50 text-brand-600' },
  { key: 'visiblePrices', label: 'Visible Prices', icon: Eye, tone: 'bg-amber-50 text-amber-600' },
  { key: 'hiddenPrices', label: 'Hidden Prices', icon: EyeOff, tone: 'bg-slate-100 text-slate-500' },
];

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const { data, error, loading, reload } = useAsync(() => dashboardApi.stats(), []);

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const { stats, recentProducts } = data;

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user?.name?.split(' ')[0] || 'Admin'}`}
        description="Here's an overview of your catalogue."
        actions={
          <>
            {isAdmin && <Link to="/admin/share" className="btn btn-secondary"><Share2 className="size-4" /> Share</Link>}
            <Link to="/admin/products/new" className="btn btn-primary"><Plus className="size-4" /> Add Product</Link>
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        {CARDS.map(({ key, label, icon: Icon, tone }) => (
          <div key={key} className="card p-4 sm:p-5">
            <div className={`size-9 rounded-lg flex items-center justify-center ${tone}`}><Icon className="size-[18px]" /></div>
            <p className="mt-4 text-2xl sm:text-3xl font-bold font-display text-slate-900 tabular-nums">{stats[key]}</p>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6 mt-6">
        <div className="card lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-bold">Recently updated</h2>
            <Link to="/admin/products" className="text-sm font-medium text-brand-600 hover:text-brand-700 inline-flex items-center gap-1">All products <ArrowRight className="size-3.5" /></Link>
          </div>
          {recentProducts.length ? (
            <ul className="divide-y divide-slate-100">
              {recentProducts.map((p) => (
                <li key={p._id}>
                  <Link to={`/admin/products/${p._id}/edit`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                    <Thumb src={p.image?.url} className="size-11 rounded-lg shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate">{p.name}</p>
                      <p className="text-xs text-slate-500 truncate">{p.categoryId?.name || 'Uncategorised'} · {formatDate(p.updatedAt)}</p>
                    </div>
                    <span className="hidden sm:block text-sm font-medium tabular-nums text-slate-700">{formatPrice(p.rate)}</span>
                    <StatusBadge status={p.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-10 text-center text-sm text-slate-500">No products yet. <Link to="/admin/products/new" className="text-brand-600 font-medium">Add your first product</Link></div>
          )}
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-bold">Price visibility</h2>
            <p className="text-xs text-slate-500 mt-1">Share of products with "Show Price" on.</p>
            <div className="mt-4 h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full bg-brand-gradient" style={{ width: `${stats.totalProducts ? (stats.visiblePrices / stats.totalProducts) * 100 : 0}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs text-slate-500">
              <span>{stats.visiblePrices} visible</span><span>{stats.hiddenPrices} hidden</span>
            </div>
            <p className="mt-4 text-xs text-slate-500 leading-relaxed">Prices are never shown on the public link. They appear only on private client links with prices enabled.</p>
          </div>
          {isAdmin && (
            <Link to="/admin/client-links" className="card p-5 flex items-center gap-4 hover:border-slate-300 transition-colors">
              <div className="size-10 rounded-lg bg-brand-gradient text-white flex items-center justify-center"><Link2 className="size-5" /></div>
              <div className="flex-1">
                <p className="text-2xl font-bold font-display tabular-nums">{stats.activeClientLinks}</p>
                <p className="text-xs text-slate-500">Active client links</p>
              </div>
              <ArrowRight className="size-4 text-slate-400" />
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
