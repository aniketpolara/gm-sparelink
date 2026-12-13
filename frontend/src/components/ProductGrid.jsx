import { useEffect, useState } from 'react';
import { Loader2, PackageX } from 'lucide-react';
import { useCatalogue } from '../layouts/CatalogueLayout';
import ProductCard, { ProductCardSkeleton } from './ProductCard';
import { EmptyState, ErrorBox } from './ui';

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'name', label: 'Name: A to Z' },
  { value: 'name-desc', label: 'Name: Z to A' },
];

/** Product grid with "Load more" paging. `params` = { q, category, sort }. */
export default function ProductGrid({ params, search = false, onTotal, empty }) {
  const { api } = useCatalogue();
  const [state, setState] = useState({ items: [], page: 0, pages: 1, total: 0, loading: true, error: null });
  const key = JSON.stringify(params);

  const load = async (page, reset) => {
    setState((s) => ({ ...s, loading: true, error: null, ...(reset && { items: [] }) }));
    try {
      const fn = search ? api.search : api.products;
      const res = await fn({ ...params, page, limit: 24 });
      setState((s) => ({ items: reset ? res.products : [...s.items, ...res.products], page, pages: res.pagination.pages, total: res.pagination.total, loading: false, error: null }));
      onTotal?.(res.pagination.total);
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error }));
    }
  };

  useEffect(() => {
    load(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, api]);

  if (state.error && !state.items.length) return <ErrorBox error={state.error} onRetry={() => load(1, true)} />;
  if (!state.loading && !state.items.length) return empty || <EmptyState icon={PackageX} title="No products found" message="Try a different search or browse another category." />;

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
        {state.items.map((p) => <ProductCard key={p.slug} product={p} />)}
        {state.loading && !state.items.length && Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
      </div>
      {state.page < state.pages && state.items.length > 0 && (
        <div className="mt-10 flex flex-col items-center gap-2">
          <button className="btn btn-secondary px-8" onClick={() => load(state.page + 1)} disabled={state.loading}>{state.loading && <Loader2 className="size-4 animate-spin" />} Load more</button>
          <p className="text-xs text-slate-400">Showing {state.items.length} of {state.total}</p>
        </div>
      )}
    </>
  );
}
