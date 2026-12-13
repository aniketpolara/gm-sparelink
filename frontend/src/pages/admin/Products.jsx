import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowDown, ArrowUp, ArrowUpDown, ExternalLink, Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { categoryApi, productApi } from '../../services/api';
import { useAsync, useDebounce } from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { ConfirmDialog, EmptyState, ErrorBox, PageHeader, PageLoader, Pagination, StatusBadge, Thumb, Toggle } from '../../components/ui';
import { formatPrice } from '../../utils/format';

export default function Products() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const get = (k, d = '') => params.get(k) || d;
  const update = (patch) => setParams((p) => {
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    if (!('page' in patch)) p.delete('page');
    return p;
  }, { replace: true });

  const [q, setQ] = useState(get('q'));
  const dq = useDebounce(q);
  const filters = { q: dq, category: get('category'), status: get('status'), price: get('price'), sort: get('sort', 'createdAt'), order: get('order', 'desc'), page: get('page', '1'), limit: 15 };
  const key = JSON.stringify(filters);

  const cats = useAsync(() => categoryApi.list(), []);
  const { data, error, loading, reload, setData } = useAsync(() => productApi.list(filters), [key]);
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const patchLocal = (id, patch) => setData((d) => ({ ...d, products: d.products.map((p) => (p._id === id ? { ...p, ...patch } : p)) }));

  const toggle = async (p, field) => {
    setBusyId(p._id + field);
    try {
      if (field === 'showPrice') {
        await productApi.setPriceVisibility(p._id, !p.showPrice);
        patchLocal(p._id, { showPrice: !p.showPrice });
        toast.success(`Price ${!p.showPrice ? 'visible' : 'hidden'} for ${p.name}`);
      } else {
        const status = p.status === 'active' ? 'inactive' : 'active';
        await productApi.setStatus(p._id, status);
        patchLocal(p._id, { status });
        toast.success(`${p.name} is now ${status}`);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    setBusyId('delete');
    try {
      await productApi.remove(deleting._id);
      toast.success('Product deleted');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const sortBy = (field) => update({ sort: field, order: filters.sort === field && filters.order === 'asc' ? 'desc' : 'asc' });
  const SortHead = ({ field, children, className = '' }) => (
    <th className={`th ${className}`}>
      <button onClick={() => sortBy(field)} className="inline-flex items-center gap-1 uppercase hover:text-slate-800">
        {children}
        {filters.sort === field ? (filters.order === 'asc' ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />) : <ArrowUpDown className="size-3 opacity-40" />}
      </button>
    </th>
  );

  const products = data?.products || [];
  const hasFilters = dq || filters.category || filters.status || filters.price;
  const viewUrl = (p) => `/preview/private/product/${p.slug}`;

  return (
    <>
      <PageHeader title="Products" description="Manage catalogue items, rates and price visibility." actions={<Link to="/admin/products/new" className="btn btn-primary"><Plus className="size-4" /> Add Product</Link>} />

      <div className="card">
        <div className="grid grid-cols-2 lg:grid-cols-[1fr_180px_150px_160px] gap-3 p-4 border-b border-slate-100">
          <div className="relative col-span-2 lg:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input className="input pl-9" placeholder="Search name, SKU, quality…" value={q} onChange={(e) => { setQ(e.target.value); update({ q: e.target.value }); }} />
          </div>
          <select className="input col-span-2 sm:col-span-1" value={filters.category} onChange={(e) => update({ category: e.target.value })}>
            <option value="">All categories</option>
            {cats.data?.categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
          <select className="input" value={filters.status} onChange={(e) => update({ status: e.target.value })}>
            <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
          </select>
          <select className="input" value={filters.price} onChange={(e) => update({ price: e.target.value })}>
            <option value="">All prices</option><option value="visible">Price visible</option><option value="hidden">Price hidden</option>
          </select>
        </div>

        {loading && !data ? <PageLoader /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : !products.length ? (
          <EmptyState icon={Package} title={hasFilters ? 'No products match your filters' : 'No products yet'} message={hasFilters ? 'Try a different search or clear the filters.' : 'Add your first product to start building the catalogue.'} action={!hasFilters && <Link to="/admin/products/new" className="btn btn-primary"><Plus className="size-4" /> Add Product</Link>} />
        ) : (
          <div className={loading ? 'opacity-60 transition-opacity' : ''}>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50/70 border-b border-slate-100">
                  <tr>
                    <SortHead field="name">Product</SortHead>
                    <th className="th">Category</th>
                    <SortHead field="quality">Quality</SortHead>
                    <SortHead field="rate" className="text-right">Rate</SortHead>
                    <th className="th">Show price</th>
                    <th className="th">Active</th>
                    <th className="th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/60">
                      <td className="td">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <Thumb src={p.thumb} className="size-11 rounded-lg shrink-0" />
                          <div className="min-w-0">
                            <Link to={`/admin/products/${p._id}/edit`} className="font-semibold text-slate-900 hover:text-brand-600 line-clamp-1">{p.name}</Link>
                            {p.sku && <p className="text-xs text-slate-500 font-mono">{p.sku}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="td text-slate-600">{p.categoryId?.name || '—'}</td>
                      <td className="td">{p.quality ? <span className="badge badge-brand">{p.quality}</span> : '—'}</td>
                      <td className="td text-right font-medium tabular-nums">{p.rate != null ? formatPrice(p.rate) : <span className="text-slate-400">—</span>}</td>
                      <td className="td"><Toggle size="sm" checked={p.showPrice} disabled={busyId === p._id + 'showPrice'} onChange={() => toggle(p, 'showPrice')} label={`Show price for ${p.name}`} /></td>
                      <td className="td"><div className="flex items-center gap-2"><Toggle size="sm" checked={p.status === 'active'} disabled={busyId === p._id + 'status'} onChange={() => toggle(p, 'status')} label={`${p.name} active`} /><StatusBadge status={p.status} /></div></td>
                      <td className="td">
                        <div className="flex justify-end gap-0.5">
                          <a href={viewUrl(p)} target="_blank" rel="noreferrer" className="icon-btn" title="View on catalogue"><ExternalLink className="size-4" /></a>
                          <Link to={`/admin/products/${p._id}/edit`} className="icon-btn" title="Edit"><Pencil className="size-4" /></Link>
                          <button className="icon-btn hover:text-red-600 hover:bg-red-50" onClick={() => setDeleting(p)} title="Delete"><Trash2 className="size-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="md:hidden divide-y divide-slate-100">
              {products.map((p) => (
                <li key={p._id} className="p-4">
                  <div className="flex gap-3">
                    <Thumb src={p.thumb} className="size-16 rounded-lg shrink-0" />
                    <div className="min-w-0 flex-1">
                      <Link to={`/admin/products/${p._id}/edit`} className="font-semibold text-slate-900 line-clamp-2 leading-snug">{p.name}</Link>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">{[p.categoryId?.name, p.quality, p.sku].filter(Boolean).join(' · ')}</p>
                      <p className="text-sm font-semibold mt-1 tabular-nums">{p.rate != null ? formatPrice(p.rate) : <span className="text-slate-400 font-normal">No rate</span>}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-3 gap-2">
                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      <label className="flex items-center gap-2"><Toggle size="sm" checked={p.showPrice} disabled={busyId === p._id + 'showPrice'} onChange={() => toggle(p, 'showPrice')} label="Show price" /> Price</label>
                      <label className="flex items-center gap-2"><Toggle size="sm" checked={p.status === 'active'} disabled={busyId === p._id + 'status'} onChange={() => toggle(p, 'status')} label="Active" /> Active</label>
                    </div>
                    <div className="flex">
                      <a href={viewUrl(p)} target="_blank" rel="noreferrer" className="icon-btn" aria-label="View"><ExternalLink className="size-4" /></a>
                      <Link to={`/admin/products/${p._id}/edit`} className="icon-btn" aria-label="Edit"><Pencil className="size-4" /></Link>
                      <button className="icon-btn text-red-500" onClick={() => setDeleting(p)} aria-label="Delete"><Trash2 className="size-4" /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        {data?.pagination && <div className="px-4 py-3 border-t border-slate-100"><Pagination {...data.pagination} label="products" onChange={(page) => update({ page: String(page) })} /></div>}
      </div>

      <ConfirmDialog open={!!deleting} title="Delete product?" message={`"${deleting?.name}" and its image will be permanently deleted. This cannot be undone.`} busy={busyId === 'delete'} onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />
    </>
  );
}
