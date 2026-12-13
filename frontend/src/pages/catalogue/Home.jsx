import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight, Search } from 'lucide-react';
import { useCatalogue } from '../../layouts/CatalogueLayout';
import { useTitle } from '../../hooks/useAsync';
import ProductGrid, { SORT_OPTIONS } from '../../components/ProductGrid';
import { CategoryAccordion, CategoryChips, CategoryTile } from './Categories';

export default function Home() {
  const { base, settings, categories, catalogue } = useCatalogue();
  const [params, setParams] = useSearchParams();
  const sort = params.get('sort') || 'newest';
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  useTitle(catalogue.client ? 'Your Catalogue' : 'Catalogue');
  const totalProducts = categories.reduce((n, c) => n + (c.productCount || 0), 0);

  return (
    <>
      <section className="relative overflow-hidden bg-slate-950">
        <div className="absolute -top-32 right-[-10%] size-[420px] rounded-full bg-brand-gradient opacity-25 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '44px 44px' }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-amber-brand">{catalogue.client ? 'Private catalogue' : 'Product catalogue'}</p>
          <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold text-white max-w-2xl leading-tight">
            {catalogue.client ? <>Welcome, {catalogue.client.name}</> : settings.businessName}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-400 max-w-xl">{settings.tagline}</p>
          <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) navigate(`${base}/search?q=${encodeURIComponent(q.trim())}`); }} className="mt-6 flex max-w-xl gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={100} placeholder="Search by part name, SKU or quality" className="w-full h-12 rounded-xl bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-brand-500/30" />
            </div>
            <button className="btn btn-primary h-12 px-5 rounded-xl">Search</button>
          </form>
          <dl className="mt-8 flex gap-8 text-sm">
            <div><dt className="text-slate-500">Products</dt><dd className="text-white text-xl font-bold font-display tabular-nums">{totalProducts}</dd></div>
            <div><dt className="text-slate-500">Categories</dt><dd className="text-white text-xl font-bold font-display tabular-nums">{categories.length}</dd></div>
          </dl>
        </div>
      </section>

      {/* Mobile: category list with expandable products */}
      <section className="md:hidden px-4 pt-8">
        <h2 className="text-lg font-bold mb-3">Browse by category</h2>
        <CategoryAccordion />
      </section>

      {/* Tablet/desktop: category tiles + full product grid */}
      <div className="hidden md:block max-w-7xl mx-auto px-4 sm:px-6">
        {categories.length > 0 && (
          <section className="pt-10">
            <div className="flex items-end justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-bold">Shop by category</h2>
              <Link to={`${base}/categories`} className="text-sm font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1">All categories <ArrowRight className="size-4" /></Link>
            </div>
            <div className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-none -mx-4 px-4 scroll-px-4 sm:mx-0 sm:px-0 sm:scroll-px-0 snap-x pb-1">
              {categories.slice(0, 8).map((c) => <div key={c.slug} className="snap-start shrink-0 w-40 sm:w-52"><CategoryTile category={c} /></div>)}
            </div>
          </section>
        )}

        <section className="pt-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <h2 className="text-lg sm:text-xl font-bold">All products</h2>
            <select className="input h-9 w-full sm:w-48" value={sort} onChange={(e) => setParams({ sort: e.target.value }, { replace: true })} aria-label="Sort products">
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <CategoryChips />
          <ProductGrid params={{ sort }} />
        </section>
      </div>
    </>
  );
}
