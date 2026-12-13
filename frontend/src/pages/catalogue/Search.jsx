import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { SearchX } from 'lucide-react';
import { useCatalogue } from '../../layouts/CatalogueLayout';
import { useTitle } from '../../hooks/useAsync';
import ProductGrid from '../../components/ProductGrid';
import { EmptyState } from '../../components/ui';

export default function Search() {
  const [params] = useSearchParams();
  const q = (params.get('q') || '').trim();
  const { base } = useCatalogue();
  const [total, setTotal] = useState(null);
  useTitle(q ? `Search: ${q}` : 'Search');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Search results</p>
      <h1 className="mt-1 text-xl sm:text-2xl font-bold break-words">{q ? <>“{q}”</> : 'Search the catalogue'}</h1>
      {q && total !== null && <p className="mt-1 text-sm text-slate-500">{total} result{total === 1 ? '' : 's'}</p>}
      <div className="mt-6">
        {q ? (
          <ProductGrid search params={{ q }} onTotal={setTotal} empty={<EmptyState icon={SearchX} title="No matching products" message="Check the spelling or try a part name, SKU, quality or category." action={<Link to={base} className="btn btn-secondary">Browse all products</Link>} />} />
        ) : (
          <EmptyState icon={SearchX} title="Type something to search" message="Use the search bar above to find products by name, SKU, quality or category." />
        )}
      </div>
    </div>
  );
}
