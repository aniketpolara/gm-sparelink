import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { useCatalogue } from '../../layouts/CatalogueLayout';
import { useAsync, useTitle } from '../../hooks/useAsync';
import ProductGrid, { SORT_OPTIONS } from '../../components/ProductGrid';
import { PageLoader } from '../../components/ui';
import { CategoryChips } from './Categories';
import NotFound from '../NotFound';

export default function CategoryProducts() {
  const { slug } = useParams();
  const { api, base } = useCatalogue();
  const [params, setParams] = useSearchParams();
  const sort = params.get('sort') || 'newest';
  const [total, setTotal] = useState(null);
  const { data, error, loading } = useAsync(() => api.category(slug), [api, slug]);
  useTitle(data?.category.name);

  if (loading && !data) return <PageLoader />;
  if (error) return error.status === 404 ? <NotFound embedded /> : null;
  const c = data.category;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <nav className="flex items-center gap-1 text-xs text-slate-500 mb-4" aria-label="Breadcrumb">
        <Link to={base} className="hover:text-slate-800">Catalogue</Link><ChevronRight className="size-3" />
        <Link to={`${base}/categories`} className="hover:text-slate-800">Categories</Link><ChevronRight className="size-3" />
        <span className="text-slate-800 font-medium truncate">{c.name}</span>
      </nav>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">{c.name}</h1>
          {c.description && <p className="mt-2 text-sm text-slate-500 max-w-2xl">{c.description}</p>}
          {total !== null && <p className="mt-2 text-xs font-medium text-slate-400">{total} product{total === 1 ? '' : 's'}</p>}
        </div>
        <select className="input h-9 w-full sm:w-48" value={sort} onChange={(e) => setParams({ sort: e.target.value }, { replace: true })} aria-label="Sort products">
          {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
      <CategoryChips active={slug} />
      <ProductGrid params={{ category: slug, sort }} onTotal={setTotal} />
    </div>
  );
}
